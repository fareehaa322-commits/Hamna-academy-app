"use strict";
/* Phase 25B (2026-12-17): content/taxonomy management (migration 0086),
   route /admin/taxonomy. Rows 89/130. Subjects (263, 12 categories --
   Quran is only a subject category) and languages (85) are managed
   through permission-gated, audit-logged RPCs (taxonomy_manage or
   platform_settings; CEO/stranger refused by the server): create/edit
   label + category, synonyms (existing tuvio_subject_synonyms store,
   "synonym" or "ur:synonym" per line), sort order / move up-down,
   activate/deactivate, and delete only when inactive + unused +
   typed slug/code confirmation. Deactivated rows disappear from
   public lists and are refused for NEW requirement/tutor selection
   server-side; existing tutor/requirement records are never touched.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex (coordinator
   adds the /admin/taxonomy header). Coordinator wires the script tag
   after phase24c.js (index + SEO shells) -- see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined"
    ? window.TuvioFunctional?.state || {} : {});
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status">${esc(m)}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;

  /* Synonyms textarea: one per line, "synonym" or "locale:synonym".
     The server re-validates (max 20, 1-80 chars, dedupe, != label). */
  function parseSynonyms(text) {
    return String(text || "").split(/\r?\n/).map((s) => s.trim())
      .filter(Boolean);
  }
  const synonymsToText = (list) => (list || []).join("\n");
  const usageTotal = (u) => Number(u?.tutors || 0)
    + Number(u?.requirements || 0)
    + Number(u?.coordinator_assignments || 0);
  const usageLabel = (u) => tt(
    `${Number(u?.tutors || 0)} tutors · ${Number(u?.requirements || 0)} requirements`,
    `${Number(u?.tutors || 0)} اساتذہ · ${Number(u?.requirements || 0)} تقاضے`);
  /* Move one id up/down inside its ordered group; returns the full
     id list for the reorder RPC, or null when already at the edge. */
  function moveItem(ids, id, dir) {
    const list = [...(ids || [])];
    const i = list.indexOf(id);
    const j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= list.length) return null;
    [list[i], list[j]] = [list[j], list[i]];
    return list;
  }
  const activeBadge = (active) => active
    ? `<span class="badge">${esc(tt("Active", "فعال"))}</span>`
    : `<span class="badge">${esc(tt("Inactive", "غیر فعال"))}</span>`;
  function rowHtml(item, kind, canReorder) {
    const isSubject = kind === "subjects";
    const key = isSubject ? item.id : item.code;
    const inUse = usageTotal(item.usage) > 0;
    return `<tr data-p25b-row="${esc(key)}">
      <td><b>${esc(item.name)}</b> ${activeBadge(item.active)}<br>
        <span class="fn-meta">${esc(isSubject ? item.slug : item.code)}${
          isSubject ? " · " + esc(item.category) : ""} · ${esc(tt(
          "sort", "ترتیب"))} ${esc(item.sort_order)}</span>
        ${(item.synonyms || []).length ? `<br><span class="fn-meta">${esc(
          tt("Also:", "مترادف:"))} ${esc(item.synonyms.join(", "))}</span>` : ""}
      </td>
      <td><span class="fn-meta">${esc(usageLabel(item.usage))}</span></td>
      <td>
        ${canReorder ? `<button class="btn" type="button" data-p25b-up="${esc(key)}" aria-label="${esc(tt("Move up", "اوپر"))}">↑</button>
        <button class="btn" type="button" data-p25b-down="${esc(key)}" aria-label="${esc(tt("Move down", "نیچے"))}">↓</button>` : ""}
        <button class="btn" type="button" data-p25b-edit="${esc(key)}">${esc(tt("Edit", "ترمیم"))}</button>
        <button class="btn" type="button" data-p25b-toggle="${esc(key)}">${esc(item.active
          ? tt("Deactivate", "غیر فعال کریں") : tt("Activate", "فعال کریں"))}</button>
        ${!item.active && !inUse ? `<button class="btn" type="button" data-p25b-delete="${esc(key)}">${esc(tt("Delete", "حذف"))}</button>` : ""}
        ${!item.active && inUse ? `<br><span class="fn-meta">${esc(tt(
          "In use — cannot delete, deactivation hides it from new selection.",
          "استعمال میں ہے — حذف نہیں ہو سکتا۔"))}</span>` : ""}
      </td></tr>`;
  }
  function tableHtml(items, kind, canReorder) {
    if (!items?.length) return `<p class="note">${esc(tt(
      "Nothing matches. Clear the search, or create the first entry above.",
      "کچھ نہیں ملا۔ تلاش صاف کریں یا اوپر نیا شامل کریں۔"))}</p>`;
    return `<div style="overflow-x:auto"><table><thead><tr>
      <th>${esc(kind === "subjects" ? tt("Subject", "مضمون") : tt("Language", "زبان"))}</th>
      <th>${esc(tt("Usage", "استعمال"))}</th>
      <th>${esc(tt("Actions", "عمل"))}</th></tr></thead>
      <tbody>${items.map((i) => rowHtml(i, kind, canReorder)).join("")}</tbody></table></div>`;
  }

  async function mountTaxonomy(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt(
        "Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let kind = "subjects";
    let data;
    try {
      data = await rpc("tuvio_admin_taxonomy_list",
        { p_kind: kind, p_limit: 500, p_include_inactive: true });
    } catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "Taxonomy management needs the taxonomy_manage (or platform_settings) permission. The server refused this account:",
        "ٹیکسونومی کے لیے taxonomy_manage اجازت چاہیے۔ سرور نے اس اکاؤنٹ کو رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    el.innerHTML = `
      <p class="note">${esc(tt(
        "Subjects and languages shown in search, tutor profiles and requirement forms. Deactivating hides an entry from the public and blocks it for new tutor/requirement selection, but never changes existing tutor profiles or requirements. In-use entries cannot be deleted. Every change is audit-logged. Quran is a subject category here, like Maths or Programming.",
        "مضامین اور زبانیں جو تلاش اور پروفائلز میں دکھتی ہیں۔ غیر فعال کرنے سے نئی پسند رک جاتی ہے، پرانے ریکارڈ نہیں بدلتے۔ ہر تبدیلی آڈٹ میں درج ہوتی ہے۔"))}</p>
      <div class="form-actions" role="tablist">
        <button class="btn btn-primary" type="button" id="p25b-tab-subjects">${esc(tt("Subjects", "مضامین"))}</button>
        <button class="btn" type="button" id="p25b-tab-languages">${esc(tt("Languages", "زبانیں"))}</button>
      </div>
      <div class="card"><h3 id="p25b-form-title"></h3>
        <form id="p25b-form">
          <input type="hidden" name="id">
          <label>${esc(tt("Name", "نام"))}<input name="name" required maxlength="120"></label>
          <label id="p25b-category-wrap">${esc(tt("Category", "زمرہ"))}
            <input name="category" maxlength="80" list="p25b-categories">
            <datalist id="p25b-categories"></datalist></label>
          <label id="p25b-key-wrap"><span id="p25b-key-label"></span>
            <input name="key" maxlength="80"></label>
          <label>${esc(tt("Synonyms (one per line; ur:… for Urdu, ar:… for Arabic)",
            "مترادف (ہر سطر میں ایک)"))}
            <textarea name="synonyms" rows="3" maxlength="2000"
              placeholder="maths&#10;ur:ریاضی"></textarea></label>
          <label>${esc(tt("Sort order (lower first)", "ترتیب"))}
            <input name="sort_order" type="number" min="-9999" max="9999" step="1"></label>
          <label><input type="checkbox" name="active" checked> ${esc(tt(
            "Active (visible and selectable)", "فعال"))}</label>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit" id="p25b-save"></button>
            <button class="btn" type="button" id="p25b-reset">${esc(tt(
              "Clear / new", "نیا"))}</button>
          </div>
          <div aria-live="polite" id="p25b-form-out"></div>
        </form></div>
      <div class="card"><h3 id="p25b-list-title"></h3>
        <label>${esc(tt("Search name, slug/code, category or synonym", "تلاش"))}
          <input id="p25b-search" maxlength="200"></label>
        <label id="p25b-filter-wrap">${esc(tt("Category filter", "زمرہ فلٹر"))}
          <select id="p25b-category-filter"><option value="">${esc(tt(
            "All categories", "تمام زمرے"))}</option></select></label>
        <label><input type="checkbox" id="p25b-include-inactive" checked> ${esc(tt(
          "Show inactive", "غیر فعال بھی دکھائیں"))}</label>
        <div id="p25b-list" aria-live="polite"></div>
        <div aria-live="polite" id="p25b-list-out"></div>
      </div>`;

    const $ = (s) => el.querySelector(s);
    const form = $("#p25b-form");
    const listOut = $("#p25b-list-out");
    const formOut = $("#p25b-form-out");
    let items = data.items || [];
    let categories = data.categories || [];

    const keyOf = (i) => (kind === "subjects" ? i.id : i.code);
    const searching = () => !!$("#p25b-search").value.trim();
    function resetForm() {
      form.reset();
      form.elements.id.value = "";
      form.elements.active.checked = true;
      form.elements.key.disabled = false;
      $("#p25b-form-title").textContent = kind === "subjects"
        ? tt("New subject", "نیا مضمون") : tt("New language", "نئی زبان");
      $("#p25b-save").textContent = tt("Create", "بنائیں");
      formOut.innerHTML = "";
    }
    function paintChrome() {
      $("#p25b-tab-subjects").className =
        "btn" + (kind === "subjects" ? " btn-primary" : "");
      $("#p25b-tab-languages").className =
        "btn" + (kind === "languages" ? " btn-primary" : "");
      $("#p25b-category-wrap").style.display =
        kind === "subjects" ? "" : "none";
      $("#p25b-filter-wrap").style.display =
        kind === "subjects" ? "" : "none";
      $("#p25b-key-label").textContent = kind === "subjects"
        ? tt("Slug (optional when creating; fixed afterwards)",
             "سلگ (بناتے وقت اختیاری؛ بعد میں ثابت)")
        : tt("Language code (e.g. en, ur, zh-Hans; fixed afterwards)",
             "زبان کوڈ");
      $("#p25b-list-title").textContent = kind === "subjects"
        ? tt("Subjects", "مضامین") : tt("Languages", "زبانیں");
      $("#p25b-categories").innerHTML = categories.map((c) =>
        `<option value="${esc(c)}">`).join("");
      const sel = $("#p25b-category-filter");
      const keep = sel.value;
      sel.innerHTML = `<option value="">${esc(tt(
        "All categories", "تمام زمرے"))}</option>` + categories.map((c) =>
        `<option value="${esc(c)}">${esc(c)}</option>`).join("");
      sel.value = categories.includes(keep) ? keep : "";
    }
    function renderList() {
      $("#p25b-list").innerHTML =
        `<p class="fn-meta">${esc(items.length)} ${esc(tt(
          "shown", "دکھائے گئے"))}</p>`
        + tableHtml(items, kind, !searching());
      wireRows();
    }
    async function refresh() {
      try {
        const r = await rpc("tuvio_admin_taxonomy_list", {
          p_kind: kind, p_limit: 500,
          p_search: $("#p25b-search").value.trim() || null,
          p_category: kind === "subjects"
            ? ($("#p25b-category-filter").value || null) : null,
          p_include_inactive: $("#p25b-include-inactive").checked
        });
        items = r.items || [];
        if (kind === "subjects") categories = r.categories || categories;
        paintChrome(); renderList();
      } catch (e) { listOut.innerHTML = errHtml(e); }
    }
    async function reorder(key, dir) {
      const item = items.find((i) => keyOf(i) === key);
      if (!item) return;
      const group = kind === "subjects"
        ? items.filter((i) => i.category === item.category) : items;
      const ids = moveItem(group.map(keyOf), key, dir);
      if (!ids) return;
      await rpc("tuvio_admin_taxonomy_reorder",
        { p_kind: kind, p_ids: ids });
      listOut.innerHTML = okHtml(tt("Order saved.", "ترتیب محفوظ ہو گئی۔"));
      await refresh();
    }
    function wireRows() {
      const byKey = Object.fromEntries(items.map((i) => [keyOf(i), i]));
      const on = (attr, fn) => el.querySelectorAll(`[data-p25b-${attr}]`)
        .forEach((b) => b.addEventListener("click", async () => {
          b.disabled = true;
          try { await fn(byKey[b.dataset[`p25b${attr[0].toUpperCase()}${attr.slice(1)}`]]); }
          catch (e) { listOut.innerHTML = errHtml(e); b.disabled = false; }
        }));
      on("edit", async (item) => {
        if (!item) return;
        form.elements.id.value = kind === "subjects" ? item.id : "";
        form.elements.name.value = item.name || "";
        form.elements.category.value = item.category || "";
        form.elements.key.value = kind === "subjects" ? item.slug : item.code;
        form.elements.key.disabled = true;
        form.elements.synonyms.value = synonymsToText(item.synonyms);
        form.elements.sort_order.value = item.sort_order ?? "";
        form.elements.active.checked = !!item.active;
        $("#p25b-form-title").textContent = tt(
          `Edit: ${item.name}`, `ترمیم: ${item.name}`);
        $("#p25b-save").textContent = tt("Save changes", "محفوظ کریں");
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      on("toggle", async (item) => {
        if (!item) return;
        const next = !item.active;
        if (!next && usageTotal(item.usage) > 0 && !window.confirm(tt(
          `"${item.name}" is in use (${usageLabel(item.usage)}). Deactivating hides it from new selection but keeps existing records. Continue?`,
          `"${item.name}" استعمال میں ہے۔ غیر فعال کریں؟`))) return;
        const r = kind === "subjects"
          ? await rpc("tuvio_admin_subject_set_active",
              { p_id: item.id, p_active: next })
          : await rpc("tuvio_admin_language_set_active",
              { p_code: item.code, p_active: next });
        listOut.innerHTML = okHtml(next
          ? tt(`"${r.name}" is active again.`, `"${r.name}" فعال ہو گیا۔`)
          : tt(`"${r.name}" deactivated: hidden from public lists and new selection; existing records unchanged.`,
               `"${r.name}" غیر فعال ہو گیا۔`));
        await refresh();
      });
      on("delete", async (item) => {
        if (!item) return;
        const confirmKey = kind === "subjects" ? item.slug : item.code;
        const typed = window.prompt(tt(
          `Delete "${item.name}" permanently? Type ${confirmKey} to confirm.`,
          `حذف کے لیے ${confirmKey} لکھیں۔`));
        if (typed === null) return;
        const r = kind === "subjects"
          ? await rpc("tuvio_admin_subject_delete",
              { p_id: item.id, p_confirm: typed })
          : await rpc("tuvio_admin_language_delete",
              { p_code: item.code, p_confirm: typed });
        listOut.innerHTML = okHtml(tt(
          `Deleted "${r.name}".`, `"${r.name}" حذف ہو گیا۔`));
        resetForm(); await refresh();
      });
      on("up", async (item) => { if (item) await reorder(keyOf(item), -1); });
      on("down", async (item) => { if (item) await reorder(keyOf(item), 1); });
    }

    const switchKind = async (next) => {
      kind = next;
      $("#p25b-search").value = "";
      resetForm(); paintChrome(); await refresh();
    };
    $("#p25b-tab-subjects").addEventListener("click",
      () => switchKind("subjects"));
    $("#p25b-tab-languages").addEventListener("click",
      () => switchKind("languages"));
    $("#p25b-reset").addEventListener("click", resetForm);
    let searchTimer = null;
    $("#p25b-search").addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(refresh, 300);
    });
    $("#p25b-category-filter").addEventListener("change", refresh);
    $("#p25b-include-inactive").addEventListener("change", refresh);
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const sortRaw = form.elements.sort_order.value;
      const payload = {
        p_name: form.elements.name.value.trim(),
        p_synonyms: parseSynonyms(form.elements.synonyms.value),
        p_sort_order: sortRaw === "" ? null : Number(sortRaw),
        p_active: form.elements.active.checked
      };
      try {
        const r = kind === "subjects"
          ? await rpc("tuvio_admin_subject_save", {
              ...payload,
              p_id: form.elements.id.value || null,
              p_category: form.elements.category.value.trim(),
              p_slug: form.elements.key.value.trim() || null
            })
          : await rpc("tuvio_admin_language_save", {
              ...payload, p_code: form.elements.key.value.trim()
            });
        formOut.innerHTML = okHtml(tt(
          `Saved "${r.name}" (${kind === "subjects" ? r.slug : r.code}).`,
          `"${r.name}" محفوظ ہو گیا۔`));
        resetForm(); await refresh();
      } catch (e) { formOut.innerHTML = errHtml(e); }
    });

    paintChrome(); resetForm(); renderList();
  }

  /* ================= routes / nav (phase24a pattern) ================= */
  const P25B = {
    "admin/taxonomy": [tt("Taxonomy", "ٹیکسونومی"),
      tt("Subjects and languages: labels, categories, synonyms, order and activation — permission-gated and audit-logged.",
         "مضامین اور زبانیں: نام، زمرے، مترادف، ترتیب اور فعال/غیر فعال۔"),
      mountTaxonomy]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P25B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p25bWrapped) {
    window.TuvioFunctional.__p25bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P25B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P25B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user || !isAdmin()) return;
    if (nav.querySelector('a[href="/admin/taxonomy"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/taxonomy";
    a.textContent = tt("Taxonomy", "ٹیکسونومی");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p25bT);
      window.__p25bT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P25B[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { parseSynonyms, synonymsToText, usageTotal, usageLabel,
    moveItem, rowHtml, tableHtml, routes: Object.keys(P25B),
    rpcs: ["tuvio_admin_taxonomy_list", "tuvio_admin_subject_save",
      "tuvio_admin_subject_set_active", "tuvio_admin_subject_delete",
      "tuvio_admin_language_save", "tuvio_admin_language_set_active",
      "tuvio_admin_language_delete", "tuvio_admin_taxonomy_reorder"] };
  if (typeof window !== "undefined") window.LerestaPhase25B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
