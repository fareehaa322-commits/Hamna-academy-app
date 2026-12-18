"use strict";
/* Phase 38C (2026-12-18): DSA search / ranking / caching layer.
   Owner order: OOP + DSA, no rebuild. Loads AFTER phase37c.js, wraps
   afterRender outermost (guard __p38cWrapped) and touches ONE real
   surface only: instant taxonomy autocomplete on the phase34A unified
   search (/tutors + /find). It renders its own #p38c-suggest box next
   to #p34-suggest with the SAME chip contract
   (data-p34-suggest="subject|language|country" data-value="..."), so
   phase34A's existing root click handler applies the pick; phase34A's
   250 ms server suggest (tuvio_expand_subject_search) is untouched and
   still refines #p34-suggest. Nothing else in the UI is modified, the
   search RPC call in phase34A run() is NOT intercepted (its closure is
   private; result caching is shipped as a tested library + wiring plan
   in report.md, not forced in).
 *
 * Data structures (all pure / unit-tested in Node):
 *   Trie            prefix search O(k + m), k = query length,
 *                   m = nodes visited under the prefix (bounded by
 *                   limit). Replaces a server round-trip per keystroke
 *                   for taxonomy suggestions and the O(n) datalist scan
 *                   the browser does today.
 *   InvertedIndex   term -> Set(tutorId) postings; intersection starts
 *                   from the smallest posting list: O(min |posting|).
 *                   Instant facet/filter counts over rows already on
 *                   the client; never a source of truth (public tutors
 *                   are 0 today, so it is fed only real RPC rows).
 *   LRUCache        Map insertion order = recency; get/set/evict O(1)
 *                   amortised; per-entry TTL, bounded capacity.
 *   RequestDeduper  hash map key -> in-flight Promise; identical
 *                   concurrent searches share one network call.
 *   TaxonomyStore   hash-map dedup + one Trie per kind
 *                   (subject/language/country/city) + TTL refresh.
 * Ranking comparator mirrors tuvio_search_tutors_v3 (migration 0101)
 * exactly, including paid/promoted weight 0: is_premium / is_promoted
 * are never read by any comparator. Sponsored stays a separate
 * labelled block (partitionSponsored), never interleaved by rank.
 * Payments/home-tuition/verification-fee OFF; HAMNA untouched and
 * unlinked; Quran is only a subject category. Noindex unchanged.
 * No fake data: suggestions come from the live taxonomy tables, with
 * the already-bundled SUBJECTS/LANGUAGES/COUNTRIES lists only as an
 * offline fallback (same lists phase34A datalists use). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };

  /* ================= pure helpers ================= */

  /* Normalise for keys/search: NFKD + strip Latin combining marks
     (Côte -> cote), lower-case, drop apostrophes (qur'an -> quran,
     matching how people type), collapse whitespace. Non-Latin scripts
     (Urdu/Arabic synonyms) pass through apart from case/space. */
  function normalize(value) {
    return String(value ?? "")
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/['’`]/g, "")
      .replace(/\s+/g, " ").trim();
  }
  const wordsOf = (term) => normalize(term).split(/[\s\-/(),]+/)
    .filter((w) => w.length >= 2);

  /* FNV-1a 32-bit: tiny, deterministic, good enough for cache keys
     when paired with the canonical string length (collision would
     only ever serve a wrong cached page, so SearchCache also stores
     and verifies the canonical form). */
  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }

  /* Canonical form of a filter object: sorted keys, normalised
     strings, set-like arrays sorted+deduped, empty values dropped.
     {subjects:["Maths"," maths "]} and {subjects:["maths"]} hash the
     same; page/cursor/sort stay significant. O(f log f), f = fields. */
  function canonicalFilters(filters) {
    const out = {};
    for (const key of Object.keys(filters || {}).sort()) {
      let v = filters[key];
      if (v == null || v === "" || v === false) continue;
      if (Array.isArray(v)) {
        v = [...new Set(v.map((x) => normalize(x)).filter(Boolean))].sort();
        if (!v.length) continue;
      } else if (typeof v === "string") {
        v = normalize(v);
        if (!v) continue;
      }
      out[key] = v;
    }
    return JSON.stringify(out);
  }
  const filterHash = (filters) => {
    const c = canonicalFilters(filters);
    return fnv1a(c) + ":" + c.length;
  };

  function debounce(fn, ms) {
    let timer = null, lastArgs = null;
    const wrapped = (...args) => {
      lastArgs = args;
      clearTimeout(timer);
      timer = setTimeout(() => { timer = null; fn(...lastArgs); }, ms);
    };
    wrapped.cancel = () => { clearTimeout(timer); timer = null; };
    wrapped.flush = () => {
      if (timer == null) return;
      clearTimeout(timer); timer = null; fn(...lastArgs);
    };
    wrapped.pending = () => timer != null;
    return wrapped;
  }

  /* ================= Trie =================
     Node = { children: Map<char,Node>, entries: Map<entryKey,entry> }.
     insert O(L) per term (L = term length); prefixSearch O(k + m);
     delete O(L) with pruning of childless, entryless nodes.
     Each entry is indexed under its full normalised term AND each
     word of the term (so "science" finds "Computer Science"), tagged
     viaWord so full-term matches rank above word matches. */
  class TrieNode {
    constructor() { this.children = new Map(); this.entries = new Map(); }
  }
  class Trie {
    constructor() { this.root = new TrieNode(); this.entryKeys = new Set(); this.nodes = 1; }
    get size() { return this.entryKeys.size; }
    _walk(key, create) {
      let node = this.root;
      for (const ch of key) {
        let next = node.children.get(ch);
        if (!next) {
          if (!create) return null;
          next = new TrieNode();
          node.children.set(ch, next);
          this.nodes++;
        }
        node = next;
      }
      return node;
    }
    /* entry: {id, name, kind, term, viaWord} — term is the indexed
       string (subject name, synonym, language, ...). */
    insert(entry) {
      const term = normalize(entry.term ?? entry.name);
      if (!term) return false;
      const keys = [[term, false],
        ...wordsOf(term).filter((w) => w !== term).map((w) => [w, true])];
      let added = false;
      for (const [key, viaWord] of keys) {
        const node = this._walk(key, true);
        const ek = entry.kind + "|" + entry.id + "|" + key;
        if (!node.entries.has(ek)) {
          node.entries.set(ek, { ...entry, term, key, viaWord });
          added = true;
        }
      }
      if (added) this.entryKeys.add(entry.kind + "|" + entry.id);
      return added;
    }
    /* Remove every index key for one entry id+kind. O(total key len). */
    delete(kind, id, term) {
      const t = normalize(term);
      const keys = [t, ...wordsOf(t).filter((w) => w !== t)];
      let removed = false;
      for (const key of keys) {
        const path = [];
        let node = this.root;
        for (const ch of key) {
          node = node.children.get(ch);
          if (!node) break;
          path.push([node, ch]);
        }
        if (!node) continue;
        if (node.entries.delete(kind + "|" + id + "|" + key)) removed = true;
        /* Prune leaf nodes that no longer lead anywhere. */
        for (let i = path.length - 1; i >= 0; i--) {
          const [n] = path[i];
          if (n.entries.size || n.children.size) break;
          const parent = i === 0 ? this.root : path[i - 1][0];
          parent.children.delete(path[i][1]);
          this.nodes--;
        }
      }
      if (removed) this.entryKeys.delete(kind + "|" + id);
      return removed;
    }
    has(term) {
      const node = this._walk(normalize(term), false);
      return Boolean(node && [...node.entries.values()]
        .some((e) => !e.viaWord && e.term === normalize(term)));
    }
    /* All entries under prefix, best-first: exact term, then full-term
       prefix, then word prefix; ties by name. Bounded DFS: stops
       collecting at limit*4 raw hits so a 1-letter prefix over a huge
       taxonomy cannot walk the whole trie. */
    prefixSearch(prefix, limit = 8) {
      const q = normalize(prefix);
      if (!q) return [];
      const start = this._walk(q, false);
      if (!start) return [];
      const rawCap = Math.max(limit * 4, limit);
      const found = [];
      const stack = [start];
      while (stack.length && found.length < rawCap) {
        const node = stack.pop();
        for (const e of node.entries.values()) found.push(e);
        /* Push children in reverse so traversal is alphabetical. */
        const kids = [...node.children.entries()]
          .sort((a, b) => (a[0] < b[0] ? 1 : -1));
        for (const [, child] of kids) stack.push(child);
      }
      const rank = (e) => (e.term === q ? 0 : e.viaWord ? 2 : 1);
      const best = new Map(); /* dedup same entry via several keys */
      for (const e of found) {
        const k = e.kind + "|" + e.id;
        if (!best.has(k) || rank(e) < rank(best.get(k))) best.set(k, e);
      }
      return [...best.values()]
        .sort((a, b) => rank(a) - rank(b)
          || String(a.name).localeCompare(String(b.name)))
        .slice(0, limit)
        .map((e) => ({ ...e, rank: rank(e) }));
    }
    clear() { this.root = new TrieNode(); this.entryKeys.clear(); this.nodes = 1; }
  }

  /* Phase43A: Verified decision for index/ranking via LerestaBadges seam
     (VerificationPolicy; partial checks suppress, paid never counts).
     Seam absent -> exact legacy truthiness. Lazy lookup at call time:
     phase40c loads after phase38c in the old graph, before bundles in
     the 43A graph; either way calls happen after both. sortKey below
     is NOT delegated (SQL cursor mirror). */
  let __badges43a = null, __badgesSrc43a = null;
  const badgeDecide43a = (row) => {
    const B = (typeof window !== "undefined" ? window : globalThis).LerestaBadges;
    if (!B) return !!(row && row.verified_badge);
    if (__badgesSrc43a !== B) { __badgesSrc43a = B; __badges43a = B.createBadges({}); }
    return __badges43a.decide(row);
  };

  /* ================= Inverted index =================
     postings: Map<term, Set<id>>; docs: Map<id, Set<term>> so a
     tutor can be removed/updated in O(terms of that tutor).
     Intersection iterates the smallest posting list first. */
  class InvertedIndex {
    constructor() { this.postings = new Map(); this.docs = new Map(); }
    static tutorTerms(row) {
      const terms = new Set();
      const add = (kind, values) => {
        for (const v of [].concat(values ?? [])) {
          const n = normalize(v);
          if (n) terms.add(kind + ":" + n);
        }
      };
      add("subject", row.subjects);
      add("subject", row.subject_slugs);
      add("language", row.languages);
      add("language", row.language_codes);
      add("country", row.country);
      add("country", row.countries_taught);
      add("city", row.city);
      if (badgeDecide43a(row)) terms.add("verified:yes");
      if (row.trial_offered) terms.add("trial:yes");
      return terms;
    }
    add(id, terms) {
      this.remove(id);
      const set = new Set(terms);
      this.docs.set(id, set);
      for (const term of set) {
        if (!this.postings.has(term)) this.postings.set(term, new Set());
        this.postings.get(term).add(id);
      }
    }
    addTutor(row) { if (row?.id != null) this.add(row.id, InvertedIndex.tutorTerms(row)); }
    remove(id) {
      const terms = this.docs.get(id);
      if (!terms) return false;
      for (const term of terms) {
        const set = this.postings.get(term);
        if (set) { set.delete(id); if (!set.size) this.postings.delete(term); }
      }
      this.docs.delete(id);
      return true;
    }
    count(term) { return this.postings.get(term)?.size ?? 0; }
    /* AND of terms -> Set of ids. O(min posting * terms). */
    intersect(terms) {
      const lists = terms.map((t) => this.postings.get(t))
        .filter(Boolean).sort((a, b) => a.size - b.size);
      if (lists.length !== terms.length) return new Set();
      if (!lists.length) return new Set(this.docs.keys());
      const out = new Set();
      outer: for (const id of lists[0]) {
        for (let i = 1; i < lists.length; i++)
          if (!lists[i].has(id)) continue outer;
        out.add(id);
      }
      return out;
    }
    /* OR of terms -> Set of ids. O(total posting sizes). */
    union(terms) {
      const out = new Set();
      for (const t of terms)
        for (const id of this.postings.get(t) ?? []) out.add(id);
      return out;
    }
    /* Facet counts for one kind, optionally within a candidate id set
       (instant "Mathematics (12)" style counts). O(postings of kind). */
    facetCounts(kind, withinIds = null) {
      const prefix = kind + ":";
      const out = [];
      for (const [term, set] of this.postings) {
        if (!term.startsWith(prefix)) continue;
        let n = set.size;
        if (withinIds) {
          n = 0;
          for (const id of set) if (withinIds.has(id)) n++;
        }
        if (n) out.push({ value: term.slice(prefix.length), count: n });
      }
      return out.sort((a, b) => b.count - a.count
        || a.value.localeCompare(b.value));
    }
    get size() { return this.docs.size; }
    clear() { this.postings.clear(); this.docs.clear(); }
  }

  /* ================= LRU cache with TTL =================
     Map preserves insertion order; delete+set on access moves an
     entry to most-recent. Eviction removes the first (oldest) key.
     get/set O(1) amortised. now() injectable for tests. */
  class LRUCache {
    constructor({ capacity = 50, ttlMs = 60000, now = () => Date.now() } = {}) {
      this.capacity = Math.max(1, capacity);
      this.ttlMs = ttlMs;
      this.now = now;
      this.map = new Map();
      this.stats = { hits: 0, misses: 0, evictions: 0, expirations: 0 };
    }
    get(key) {
      const hit = this.map.get(key);
      if (!hit) { this.stats.misses++; return undefined; }
      if (this.ttlMs > 0 && this.now() - hit.at > this.ttlMs) {
        this.map.delete(key);
        this.stats.expirations++; this.stats.misses++;
        return undefined;
      }
      this.map.delete(key);
      this.map.set(key, hit); /* promote to most-recent */
      this.stats.hits++;
      return hit.value;
    }
    set(key, value) {
      if (this.map.has(key)) this.map.delete(key);
      this.map.set(key, { value, at: this.now() });
      while (this.map.size > this.capacity) {
        this.map.delete(this.map.keys().next().value);
        this.stats.evictions++;
      }
      return value;
    }
    has(key) { return this.get(key) !== undefined; }
    delete(key) { return this.map.delete(key); }
    clear() { this.map.clear(); }
    get size() { return this.map.size; }
    keys() { return [...this.map.keys()]; } /* oldest -> newest */
  }

  /* ================= Request dedup =================
     Hash map of in-flight promises. Same key while pending = same
     promise, one network call; entry removed on settle so a later
     identical search re-fetches (or hits the LRU above it). */
  class RequestDeduper {
    constructor() { this.inFlight = new Map(); this.shared = 0; }
    run(key, factory) {
      const existing = this.inFlight.get(key);
      if (existing) { this.shared++; return existing; }
      const p = Promise.resolve().then(factory);
      this.inFlight.set(key, p);
      const done = () => {
        if (this.inFlight.get(key) === p) this.inFlight.delete(key);
      };
      p.then(done, done);
      return p;
    }
    get pending() { return this.inFlight.size; }
  }

  /* Search result cache = LRU(TTL) in front of deduped fetch.
     Key is the normalised filter hash; the canonical string is stored
     and verified so a hash collision can never serve a wrong page. */
  class SearchCache {
    constructor({ capacity = 50, ttlMs = 60000, now } = {}) {
      this.lru = new LRUCache({ capacity, ttlMs, now });
      this.deduper = new RequestDeduper();
    }
    async getOrFetch(filters, fetcher) {
      const canonical = canonicalFilters(filters);
      const key = fnv1a(canonical) + ":" + canonical.length;
      const hit = this.lru.get(key);
      if (hit && hit.canonical === canonical) return hit.value;
      return this.deduper.run(key, async () => {
        const value = await fetcher(filters);
        this.lru.set(key, { canonical, value });
        return value;
      });
    }
    invalidate() { this.lru.clear(); }
  }

  /* ================= Ranking (mirrors migration 0101) =================
     Server relevance buckets: 0 exact subject/slug/public-id,
     1 exact synonym of a taught subject, 2 substring of
     name/headline/city/country/subject, 3 empty query, 9 no match
     (excluded). Paid/promoted weight 0 in EVERY sort — comparators
     below never read is_premium / is_promoted. */
  function relevanceBucket(row, q, synonymToSlugs = null) {
    const query = normalize(q);
    if (!query) return 3;
    const subjects = (row.subjects ?? []).map(normalize);
    const slugs = (row.subject_slugs ?? []).map(normalize);
    if (normalize(row.public_id) === query
        || normalize(row.slug) === query
        || subjects.includes(query) || slugs.includes(query)) return 0;
    if (synonymToSlugs) {
      const targets = synonymToSlugs.get(query);
      if (targets && slugs.some((s) => targets.has(s))) return 1;
    }
    const hay = [row.display_name, row.headline, row.city, row.country,
      ...(row.subjects ?? [])].map(normalize);
    return hay.some((h) => h && h.includes(query)) ? 2 : 9;
  }
  const numDescNullsLast = (a, b) =>
    (a == null && b == null) ? 0 : a == null ? 1 : b == null ? -1 : b - a;
  const nameId = (a, b) =>
    String(a.display_name ?? "").toLowerCase()
      .localeCompare(String(b.display_name ?? "").toLowerCase())
    || String(a.id ?? "").localeCompare(String(b.id ?? ""));
  const SORTS = ["relevance", "rating", "price_low", "price_high",
    "experience", "newest"];
  const sanitizeSort = (v) => {
    const s = String(v || "relevance").toLowerCase().replace("-", "_");
    return SORTS.includes(s) ? s : "relevance"; /* premium etc refused */
  };
  function rankingComparator(sort, q = "", synonymToSlugs = null) {
    const s = sanitizeSort(sort);
    return (a, b) => {
      let d = 0;
      if (s === "rating") {
        d = numDescNullsLast(a.avg_rating, b.avg_rating)
          || ((b.review_count ?? 0) - (a.review_count ?? 0));
      } else if (s === "price_low" || s === "price_high") {
        /* Currency groups first, never converted (server rule). */
        d = String(a.currency ?? "ZZZ").localeCompare(String(b.currency ?? "ZZZ"));
        if (!d) {
          const ra = a.hourly_rate, rb = b.hourly_rate;
          d = (ra == null && rb == null) ? 0
            : ra == null ? 1 : rb == null ? -1
            : s === "price_low" ? ra - rb : rb - ra;
        }
      } else if (s === "experience") {
        d = ((b.experience_years ?? 0) - (a.experience_years ?? 0))
          || numDescNullsLast(a.avg_rating, b.avg_rating);
      } else if (s === "newest") {
        d = String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""));
      } else { /* relevance: bucket, verified, rating, experience */
        d = (relevanceBucket(a, q, synonymToSlugs)
              - relevanceBucket(b, q, synonymToSlugs))
          || ((badgeDecide43a(b) ? 1 : 0) - (badgeDecide43a(a) ? 1 : 0))
          || numDescNullsLast(a.avg_rating, b.avg_rating)
          || ((b.experience_years ?? 0) - (a.experience_years ?? 0));
      }
      return d || nameId(a, b);
    };
  }
  /* Stable sort (explicit index decoration, O(n log n)) + bucket-9
     exclusion for a non-empty query, exactly like the RPC. */
  function rankTutors(rows, { sort = "relevance", q = "", synonymToSlugs = null } = {}) {
    const cmp = rankingComparator(sort, q, synonymToSlugs);
    return (rows ?? [])
      .filter((r) => relevanceBucket(r, q, synonymToSlugs) < 9)
      .map((row, i) => [row, i])
      .sort((x, y) => cmp(x[0], y[0]) || x[1] - y[1])
      .map(([row]) => row);
  }
  /* Sponsored/Featured is a separate labelled block, never a rank
     input: partition preserves organic order untouched. */
  function partitionSponsored(rows) {
    const organic = [], sponsored = [];
    for (const r of rows ?? [])
      (r.is_promoted ? sponsored : organic).push(r);
    return { organic, sponsored };
  }

  /* ================= Cursor pagination =================
     sortKey mirrors the SQL string key in migration 0101 so a client
     cursor is byte-compatible with the server's opaque cursor
     (base64 of sort + \x01 + sort_key). Keyset seek is a binary
     search upper-bound: O(log n) vs O(offset) rows scanned/discarded
     by OFFSET pagination on deep pages. */
  const pad = (n, w) => String(Math.max(0, Math.trunc(n))).padStart(w, "0");
  const ratingKey = (r) => r.avg_rating == null ? "9999"
    : pad(500 - Math.min(500, Math.max(0, Math.round(r.avg_rating * 100))), 4);
  const expKey = (r) => pad(999 - Math.min(999, r.experience_years ?? 0), 3);
  function sortKey(row, sort, q = "", synonymToSlugs = null) {
    const s = sanitizeSort(sort);
    let head;
    if (s === "rating") {
      head = ratingKey(row)
        + pad(9999 - Math.min(9999, row.review_count ?? 0), 4);
    } else if (s === "price_low" || s === "price_high") {
      const cents = row.hourly_rate == null ? null
        : Math.min(999999999999, Math.max(0, Math.round(row.hourly_rate * 100)));
      head = (row.currency ?? "ZZZ") + "\u0001"
        + (cents == null ? "999999999999"
          : pad(s === "price_low" ? cents
              : Math.min(999999999998, 999999999999 - cents), 12));
    } else if (s === "experience") {
      head = expKey(row) + ratingKey(row);
    } else if (s === "newest") {
      const epoch = Math.floor(Date.parse(row.created_at ?? "") / 1000) || 0;
      head = pad(Math.max(0, 4102444800 - epoch), 12);
    } else {
      head = pad(relevanceBucket(row, q, synonymToSlugs), 2)
        + (row.verified_badge ? "0" : "1") + ratingKey(row) + expKey(row);
    }
    return head + String(row.display_name ?? "").toLowerCase()
      + "\u0001" + String(row.id ?? "");
  }
  const b64encode = (str) => typeof Buffer !== "undefined"
    ? Buffer.from(str, "utf8").toString("base64")
    : btoa(unescape(encodeURIComponent(str)));
  const b64decode = (str) => typeof Buffer !== "undefined"
    ? Buffer.from(str, "base64").toString("utf8")
    : decodeURIComponent(escape(atob(str)));
  const encodeCursor = (sort, key) =>
    b64encode(sanitizeSort(sort) + "\u0001" + key).replace(/\n/g, "");
  function decodeCursor(cursor, sort) {
    let raw;
    try { raw = b64decode(String(cursor ?? "")); }
    catch { throw new Error("invalid_cursor"); }
    const prefix = sanitizeSort(sort) + "\u0001";
    if (!raw.startsWith(prefix)) throw new Error("cursor_sort_mismatch");
    return raw.slice(prefix.length);
  }
  /* One keyset page over an already-fetched row set (e.g. inverted-
     index candidates). Sort O(n log n) once per call; seek O(log n). */
  function cursorPage(rows, { sort = "relevance", q = "", synonymToSlugs = null,
                              cursor = null, pageSize = 12 } = {}) {
    const size = Math.min(50, Math.max(1, pageSize | 0 || 12));
    const keyed = rankTutors(rows, { sort, q, synonymToSlugs })
      .map((row) => ({ row, key: sortKey(row, sort, q, synonymToSlugs) }))
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    let start = 0;
    if (cursor) {
      const after = decodeCursor(cursor, sort);
      let lo = 0, hi = keyed.length; /* upper bound of `after` */
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (keyed[mid].key <= after) lo = mid + 1; else hi = mid;
      }
      start = lo;
    }
    const page = keyed.slice(start, start + size);
    const hasMore = start + size < keyed.length;
    return {
      rows: page.map((p) => p.row),
      total: keyed.length,
      has_more: hasMore,
      next_cursor: hasMore && page.length
        ? encodeCursor(sort, page[page.length - 1].key) : null,
    };
  }

  /* ================= Taxonomy store =================
     Hash-map dedup by kind+normalised name (first writer wins, so a
     DB row beats a bundled fallback of the same name), one Trie per
     kind, TTL refresh through a deduped loader. Synonyms index to
     their subject entry with matched='synonym'. */
  const KIND_ORDER = { subject: 0, language: 1, country: 2, city: 3 };
  class TaxonomyStore {
    constructor({ ttlMs = 30 * 60 * 1000, now = () => Date.now() } = {}) {
      this.ttlMs = ttlMs; this.now = now;
      this.tries = { subject: new Trie(), language: new Trie(),
                     country: new Trie(), city: new Trie() };
      this.byKey = new Map();       /* kind|normName -> entry */
      this.synonymToSlugs = new Map(); /* normSynonym -> Set<slug> */
      this.loadedAt = null;
      this.deduper = new RequestDeduper();
      this.source = "empty";
    }
    add(kind, name, extra = {}) {
      const n = normalize(name);
      if (!n || !this.tries[kind]) return null;
      const key = kind + "|" + n;
      if (this.byKey.has(key)) return this.byKey.get(key);
      const entry = { id: extra.id ?? key, kind, name: String(name),
                      slug: extra.slug ?? null, code: extra.code ?? null,
                      term: String(name), matched: "name" };
      this.byKey.set(key, entry);
      this.tries[kind].insert(entry);
      return entry;
    }
    addSynonym(subjectEntry, synonym) {
      if (!subjectEntry || !normalize(synonym)) return;
      this.tries.subject.insert({ ...subjectEntry, term: String(synonym),
                                  matched: "synonym" });
      if (subjectEntry.slug) {
        const k = normalize(synonym);
        if (!this.synonymToSlugs.has(k)) this.synonymToSlugs.set(k, new Set());
        this.synonymToSlugs.get(k).add(normalize(subjectEntry.slug));
      }
    }
    /* rows: {subjects:[{id,name,slug}], languages:[{code,name}],
       countries:[{code,name}], cities:[name],
       synonyms:[{subject_id|slug, synonym}]} */
    ingest(rows, source) {
      const subjectById = new Map(), subjectBySlug = new Map();
      for (const s of rows.subjects ?? []) {
        const e = this.add("subject", s.name, { id: s.id, slug: s.slug });
        if (e) { subjectById.set(s.id, e);
                 if (s.slug) subjectBySlug.set(normalize(s.slug), e); }
      }
      for (const l of rows.languages ?? [])
        this.add("language", l.name, { id: l.code, code: l.code });
      for (const c of rows.countries ?? [])
        this.add("country", c.name, { id: c.code, code: c.code });
      for (const city of rows.cities ?? []) this.add("city", city);
      for (const syn of rows.synonyms ?? []) {
        const e = subjectById.get(syn.subject_id)
          ?? subjectBySlug.get(normalize(syn.slug ?? ""));
        if (e) this.addSynonym(e, syn.synonym);
      }
      this.loadedAt = this.now();
      this.source = source;
      return this.stats();
    }
    get fresh() {
      return this.loadedAt != null && this.now() - this.loadedAt <= this.ttlMs;
    }
    /* loader() -> rows for ingest(). Concurrent calls share one load;
       a fresh store is not reloaded unless force. */
    async load(loader, { force = false } = {}) {
      if (!force && this.fresh) return this.stats();
      return this.deduper.run("taxonomy", async () => {
        const rows = await loader();
        return this.ingest(rows, rows.source ?? "db");
      });
    }
    /* Merged suggestions across kinds: exact/prefix/word rank, then
       kind order, then name. O(k + m) per kind trie. */
    suggest(q, { kinds = ["subject", "language", "country"], limit = 8 } = {}) {
      if (normalize(q).length < 2) return [];
      const merged = [];
      for (const kind of kinds)
        merged.push(...this.tries[kind].prefixSearch(q, limit));
      return merged
        .sort((a, b) => a.rank - b.rank
          || KIND_ORDER[a.kind] - KIND_ORDER[b.kind]
          || String(a.name).localeCompare(String(b.name)))
        .slice(0, limit);
    }
    stats() {
      return { source: this.source, entries: this.byKey.size,
        subjects: this.tries.subject.size,
        languages: this.tries.language.size,
        countries: this.tries.country.size,
        cities: this.tries.city.size,
        synonyms: this.synonymToSlugs.size,
        trieNodes: Object.values(this.tries)
          .reduce((n, t) => n + t.nodes, 0) };
    }
  }

  /* Bundled fallback lists (same lexical globals phase34A reads).
     Used synchronously so autocomplete works before/without the DB
     load; DB ingest then dedups over them by name. */
  function bundledTaxonomy() {
    const listOf = (name) => {
      try {
        const v = { SUBJECTS, LANGUAGES, COUNTRIES }[name];
        return Array.isArray(v) ? v : [];
      } catch { return []; }
    };
    return {
      source: "bundled",
      subjects: listOf("SUBJECTS").map((name) => ({ name })),
      languages: listOf("LANGUAGES").map((r) =>
        ({ name: Array.isArray(r) ? r[0] : r })),
      countries: listOf("COUNTRIES").map((name) => ({ name })),
      cities: [], synonyms: [],
    };
  }
  async function dbTaxonomy() {
    const client = db();
    if (!client) throw new Error("no_client");
    const [subjects, languages, countries, synonyms] = await Promise.all([
      client.from("tuvio_subjects").select("id,name,slug")
        .eq("active", true).order("name").then(unwrap),
      client.from("tuvio_languages").select("code,name")
        .order("name").then(unwrap),
      client.from("tuvio_countries").select("code,name")
        .order("name").then(unwrap),
      client.from("tuvio_subject_synonyms").select("subject_id,synonym")
        .then(unwrap),
    ]);
    return { source: "db", subjects: subjects ?? [],
             languages: languages ?? [], countries: countries ?? [],
             cities: [], synonyms: synonyms ?? [] };
  }

  /* ================= Wiring: ONE surface =================
     /tutors + /find unified search box (#p34-q). Instant local chips
     in our own #p38c-suggest box; chip click is handled by phase34A's
     existing delegated handler (same data contract). If the local
     trie has no hit we render nothing and phase34A's server suggest
     proceeds exactly as before. */
  const store = new TaxonomyStore();
  const searchCache = new SearchCache({ capacity: 50, ttlMs: 60000 });
  const tutorIndex = new InvertedIndex();
  let taxonomyKickoff = false;
  function ensureTaxonomy() {
    if (taxonomyKickoff) return;
    taxonomyKickoff = true;
    try { store.ingest(bundledTaxonomy(), "bundled"); } catch { /* noop */ }
    store.load(dbTaxonomy, { force: true }).catch(() => {
      /* DB unavailable: bundled lists stay; loadedAt untouched by the
         failed load, so a later ensureTaxonomy retry is possible. */
      taxonomyKickoff = false;
    });
  }
  function suggestHtml(hits) {
    if (!hits.length) return "";
    return `<span class="note">${esc(tt("Quick matches", "فوری نتائج"))}: </span>`
      + hits.map((h) =>
        `<button type="button" class="chip" data-p34-suggest="${esc(h.kind)}"
          data-value="${esc(h.name)}">${esc(h.name)} <small>(${esc(
            h.matched === "synonym" ? tt("synonym", "مترادف") : h.kind)})</small></button>`)
        .join(" ");
  }
  function attachAutocomplete(root) {
    const input = root.querySelector("#p34-q");
    const anchor = root.querySelector("#p34-suggest");
    if (!input || !anchor || input.dataset.p38c) return false;
    input.dataset.p38c = "1";
    ensureTaxonomy();
    let box = root.querySelector("#p38c-suggest");
    if (!box) {
      box = document.createElement("div");
      box.id = "p38c-suggest";
      box.setAttribute("aria-live", "polite");
      anchor.insertAdjacentElement("afterend", box);
    }
    const render = () => {
      const q = input.value.trim();
      box.innerHTML = q.length >= 2 ? suggestHtml(store.suggest(q)) : "";
    };
    /* Instant (no debounce): trie lookup is O(k+m), sub-millisecond
       for this taxonomy size; phase34A keeps its own 250 ms server
       suggest + 300 ms search debounce untouched. */
    input.addEventListener("input", render);
    if (input.value.trim().length >= 2) render();
    return true;
  }

  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p38cWrapped) {
    window.TuvioFunctional.__p38cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      try {
        if (page === "tutors" || page === "find") {
          const root = document.querySelector("#p34-root") || document;
          attachAutocomplete(root);
        }
      } catch (e) { /* additive; page already rendered */ }
    };
    if (typeof render === "function"
        && ["tutors", "find"].includes(
             typeof route === "function" ? route().page : "")) {
      render(false);
    }
  }

  const api = {
    normalize, fnv1a, canonicalFilters, filterHash, debounce,
    Trie, InvertedIndex, LRUCache, RequestDeduper, SearchCache,
    TaxonomyStore, relevanceBucket, rankingComparator, rankTutors,
    partitionSponsored, sanitizeSort, SORTS, sortKey,
    encodeCursor, decodeCursor, cursorPage,
    store, searchCache, tutorIndex, ensureTaxonomy, suggestHtml,
    attachAutocomplete,
    routes: ["tutors", "find"],
    tables: ["tuvio_subjects", "tuvio_languages", "tuvio_countries",
             "tuvio_subject_synonyms"],
    rpcs: [],
  };
  if (typeof window !== "undefined") window.LerestaPhase38C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
