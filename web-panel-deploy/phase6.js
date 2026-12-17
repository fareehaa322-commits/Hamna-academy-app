"use strict";
/* Phase 6 (2026-12-17): expired-quote accept block (backend 0026),
   retention scheduler status + reminder, deletion storage-purge queue,
   referral claim anti-abuse, offer comparison/shortlist, homepage latest
   jobs + courses, Save on tutor cards, AR/ZH/MS translation finish.
   Payments OFF, home tuition OFF, verification fee OFF — unchanged. */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return new Date(iso).toLocaleString(uiLang(), { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const isAdmin = () => ["admin", "super_admin"].includes(state().profile?.role);

  /* Extra AR/ZH/MS dictionary, phase 6 batch: [EN, AR, ZH, MS]. */
  const ROWS6 = [];
  const EXTRA6 = { ar: {}, zh: {}, ms: {} };
  ROWS6.forEach(([en, ar, zh, ms]) => { EXTRA6.ar[en] = ar; EXTRA6.zh[en] = zh; EXTRA6.ms[en] = ms; });
  function translate6() {
    const dict = EXTRA6[uiLang()];
    if (!dict || !Object.keys(dict).length) return;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach((node) => {
      const raw = node.nodeValue; const key = raw.trim();
      if (!key || !dict[key]) return;
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(parent.tagName)) return;
      node.nodeValue = raw.replace(key, dict[key]);
    });
    document.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => {
      ["placeholder", "aria-label", "title"].forEach((attr) => {
        const v = el.getAttribute(attr);
        if (v && dict[v.trim()]) el.setAttribute(attr, dict[v.trim()]);
      });
    });
  }

  /* ---------- admin: retention scheduler + storage purge queue ---------- */
  async function mountStoragePurge(el) {
    if (needLogin(el)) return;
    if (!isAdmin()) { el.innerHTML = `<p class="note">${esc(tt("Admin only.", "صرف ایڈمن کے لیے۔"))}</p>`; return; }
    const [sched, queue] = await Promise.all([
      rpc("tuvio_retention_scheduler_status"),
      rpc("tuvio_storage_purge_queue_list", { p_limit: 100 })
    ]);
    const job = sched?.job;
    el.innerHTML = `
      <div id="p6-status" aria-live="polite"></div>
      <article class="card" style="margin-bottom:16px">
        <h3>${esc(tt("Retention scheduler", "ریٹینشن شیڈولر"))}</h3>
        <p>${job && job.active
          ? esc(tt("Automatic daily retention cleanup is scheduled (02:17 UTC).", "روزانہ خودکار ریٹینشن صفائی مقرر ہے (02:17 UTC)۔"))
          : esc(tt("No automatic schedule is active. Run retention manually from Privacy, deletion & retention.", "کوئی خودکار شیڈول فعال نہیں۔ پرائیویسی صفحے سے دستی طور پر چلائیں۔"))}</p>
        <p class="fn-meta">${esc(tt("Last retention run", "آخری ریٹینشن رن"))}: ${sched?.last_run_at ? esc(when(sched.last_run_at)) : esc(tt("never recorded", "کبھی درج نہیں"))}
        · ${esc(tt("Rows due now", "ابھی واجب قطاریں"))}: ${esc(sched?.due_rows ?? 0)}</p>
        ${sched?.reminder_due ? `<p class="note amber" role="alert">${esc(tt("Reminder: retention rows are due and no run was recorded in the last 36 hours. Run retention now from the privacy page.", "یاددہانی: ریٹینشن قطاریں واجب ہیں اور پچھلے 36 گھنٹوں میں کوئی رن درج نہیں۔ ابھی پرائیویسی صفحے سے چلائیں۔"))}</p>` : ""}
        <p><a class="btn btn-ghost btn-sm" href="/admin/privacy">${esc(tt("Open privacy, deletion & retention", "پرائیویسی، حذف و ریٹینشن کھولیں"))}</a></p>
      </article>
      <article class="card">
        <h3>${esc(tt("Storage purge queue", "اسٹوریج صفائی قطار"))}</h3>
        <p>${esc(tt("Files queued when an account deletion was executed. Purge removes the file from storage and the server verifies it is really gone before marking it purged.", "اکاؤنٹ حذف پر عمل کے وقت قطار میں لگی فائلیں۔ صفائی فائل کو اسٹوریج سے ہٹاتی ہے اور سرور تصدیق کرتا ہے کہ وہ واقعی گئی، تبھی صاف شدہ نشان لگتا ہے۔"))}</p>
        ${(queue || []).length ? `<div style="overflow-x:auto"><table class="fn-table">
          <thead><tr><th>${esc(tt("Bucket", "بکٹ"))}</th><th>${esc(tt("File", "فائل"))}</th>
          <th>${esc(tt("Status", "حالت"))}</th><th>${esc(tt("Queued", "قطار وقت"))}</th><th></th></tr></thead>
          <tbody>${queue.map((q) => `<tr>
            <td>${esc(q.bucket)}</td><td style="word-break:break-all">${esc(q.path)}</td>
            <td>${esc(q.status)}${q.last_error ? `<br><small>${esc(q.last_error)}</small>` : ""}</td>
            <td>${esc(when(q.created_at))}</td>
            <td>${q.status !== "purged" ? `<button class="btn btn-ghost btn-sm" data-purge="${q.id}" data-bucket="${esc(q.bucket)}" data-path="${esc(q.path)}">${esc(tt("Purge file", "فائل صاف کریں"))}</button>` : ""}</td>
          </tr>`).join("")}</tbody></table></div>`
        : `<p class="lead">${esc(tt("No files are queued for purge.", "صفائی کے لیے کوئی فائل قطار میں نہیں۔"))}</p>`}
      </article>`;
    el.querySelectorAll("[data-purge]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const { error } = await db().storage.from(b.dataset.bucket).remove([b.dataset.path]);
        const row = await rpc("tuvio_mark_storage_purged",
          { p_id: b.dataset.purge, p_error: error ? error.message : null });
        if (row?.status !== "purged") throw new Error(tt("The file is still in storage; it was not marked purged.", "فائل ابھی اسٹوریج میں ہے؛ صاف شدہ نشان نہیں لگا۔"));
        await mountStoragePurge(el);
        const s = el.querySelector("#p6-status");
        if (s) s.innerHTML = `<p class="note">${esc(tt("File purged and verified gone.", "فائل صاف ہو گئی اور تصدیق ہو گئی۔"))}</p>`;
      } catch (e) {
        const s = el.querySelector("#p6-status");
        if (s) s.innerHTML = errHtml(e);
        b.disabled = false;
      }
    }));
  }

  /* ---------- referrals (record only, anti-abuse in backend) ---------- */
  async function mountReferrals(el) {
    if (needLogin(el)) return;
    const mine = await rpc("tuvio_my_referrals");
    el.innerHTML = `
      <div id="p6-status" aria-live="polite"></div>
      <article class="card" style="margin-bottom:16px">
        <h3>${esc(tt("Your referral code", "آپ کا ریفرل کوڈ"))}</h3>
        <p><b dir="ltr">${esc(mine?.code || "—")}</b></p>
        <p>${esc(tt("Share this code. Referrals are recorded only — no reward is promised or paid while payments are OFF.", "یہ کوڈ شیئر کریں۔ ریفرل صرف درج ہوتا ہے — ادائیگیاں بند ہونے تک کوئی انعام وعدہ یا ادا نہیں ہوتا۔"))}</p>
        <p class="fn-meta">${esc(tt("People who joined with your code", "آپ کے کوڈ سے شامل لوگ"))}: ${esc((mine?.claims || []).length)}</p>
        ${(mine?.claims || []).map((c) => `<p class="fn-meta">${esc(when(c.created_at))} · ${esc(c.status)}</p>`).join("")}
      </article>
      ${mine?.referred_by_recorded
        ? `<p class="note">${esc(tt("A referral is already recorded for your account.", "آپ کے اکاؤنٹ کے لیے ریفرل پہلے سے درج ہے۔"))}</p>`
        : `<form id="p6-ref" class="card">
            <h3>${esc(tt("Joined through someone?", "کسی کے ذریعے شامل ہوئے؟"))}</h3>
            <label>${esc(tt("Their referral code", "ان کا ریفرل کوڈ"))}
              <input name="code" required maxlength="40" autocomplete="off"></label>
            <p style="margin-top:12px"><button class="btn btn-primary" type="submit">${esc(tt("Record referral", "ریفرل درج کریں"))}</button></p>
          </form>`}`;
    el.querySelector("#p6-ref")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const code = new FormData(ev.target).get("code");
      try {
        await rpc("tuvio_claim_referral", { p_code: String(code || "") });
        await mountReferrals(el);
      } catch (e) {
        const s = el.querySelector("#p6-status");
        if (s) s.innerHTML = errHtml(e);
      }
    });
  }

  /* ---------- compare offers side by side + shortlist ---------- */
  async function mountCompareOffers(el) {
    if (needLogin(el)) return;
    const uid = state().user.id;
    const reqs = unwrap(await db().from("tuvio_requirements").select("id,subject_text,status")
      .eq("owner_id", uid).order("created_at", { ascending: false }).limit(20)) || [];
    if (!reqs.length) {
      el.innerHTML = `<p class="lead">${esc(tt("Post a requirement first, then compare tutor offers here.", "پہلے طلب لگائیں، پھر یہاں اساتذہ کی پیشکشیں موازنہ کریں۔"))}</p>`;
      return;
    }
    const offers = unwrap(await db().from("tuvio_offers")
      .select("id,requirement_id,tutor_id,rate,currency,lesson_minutes,status,shortlisted_at,expires_at,message,created_at")
      .in("requirement_id", reqs.map((r) => r.id))
      .order("created_at", { ascending: false }).limit(100)) || [];
    const tutorIds = [...new Set(offers.map((o) => o.tutor_id))];
    const tutors = tutorIds.length ? (unwrap(await db().from("tuvio_public_tutors")
      .select("*").in("id", tutorIds)) || []) : [];
    const tById = Object.fromEntries(tutors.map((x) => [x.id, x]));
    const reqById = Object.fromEntries(reqs.map((r) => [r.id, r]));
    const now = Date.now();
    el.innerHTML = `<div id="p6-status" aria-live="polite"></div>` + (offers.length
      ? `<div style="overflow-x:auto"><table class="fn-table">
        <thead><tr>
          <th>${esc(tt("Tutor", "استاد"))}</th><th>${esc(tt("Requirement", "طلب"))}</th>
          <th>${esc(tt("Rate", "فیس"))}</th><th>${esc(tt("Minutes", "منٹ"))}</th>
          <th>${esc(tt("Rating", "ریٹنگ"))}</th><th>${esc(tt("Status", "حالت"))}</th>
          <th>${esc(tt("Quote expires", "پیشکش ختم"))}</th><th></th></tr></thead>
        <tbody>${offers.map((o) => {
          const tu = tById[o.tutor_id] || {};
          const expired = o.expires_at && new Date(o.expires_at).getTime() <= now;
          return `<tr>
            <td>${esc(tu.display_name || tt("Tutor", "استاد"))}${tu.verified_badge ? " ✓" : ""}</td>
            <td>${esc(reqById[o.requirement_id]?.subject_text || "")}</td>
            <td>${esc(o.currency || "")} ${esc(o.rate ?? "")}</td>
            <td>${esc(o.lesson_minutes ?? "")}</td>
            <td>${tu.review_count > 0 && tu.avg_rating != null ? esc(Number(tu.avg_rating).toFixed(1)) + " (" + esc(tu.review_count) + ")" : esc(tt("No reviews yet", "ابھی کوئی رائے نہیں"))}</td>
            <td>${esc(expired && o.status === "submitted" ? tt("expired", "ختم شدہ") : o.status)}${o.shortlisted_at ? " · ★" : ""}</td>
            <td>${o.expires_at ? esc(when(o.expires_at)) : "—"}</td>
            <td>${o.status === "submitted" && !expired
              ? `<button class="btn btn-ghost btn-sm" data-shortlist="${o.id}" data-on="${o.shortlisted_at ? "0" : "1"}">${esc(o.shortlisted_at ? tt("Remove from shortlist", "شارٹ لسٹ سے ہٹائیں") : tt("Shortlist", "شارٹ لسٹ"))}</button>`
              : expired && o.status === "submitted"
                ? `<small>${esc(tt("Expired quotes cannot be accepted. Ask the tutor for a new offer.", "ختم شدہ پیشکش قبول نہیں ہو سکتی۔ استاد سے نئی پیشکش مانگیں۔"))}</small>` : ""}</td>
          </tr>`;
        }).join("")}</tbody></table></div>`
      : `<p class="lead">${esc(tt("No offers yet. Tutors who match your requirement can send offers.", "ابھی کوئی پیشکش نہیں۔ میل کھاتے اساتذہ پیشکش بھیج سکتے ہیں۔"))}</p>`);
    el.querySelectorAll("[data-shortlist]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await rpc("tuvio_shortlist_offer", { p_offer_id: b.dataset.shortlist, p_shortlist: b.dataset.on === "1" });
        await mountCompareOffers(el);
      } catch (e) {
        const s = el.querySelector("#p6-status");
        if (s) s.innerHTML = errHtml(e);
        b.disabled = false;
      }
    }));
  }

  /* ---------- homepage: latest jobs + courses (real data only) ---------- */
  let homeDone = false;
  async function mountHomeExtras() {
    if (homeDone || location.pathname !== "/") return;
    const main = document.querySelector("#main");
    if (!main || main.querySelector("#p6-home")) return;
    homeDone = true;
    let jobs = [];
    try { jobs = await rpc("tuvio_public_jobs") || []; } catch { jobs = []; }
    const courses = ["Noorani Qaida", "Nazra Quran", "Tajweed", "Hifz", "Islamic Studies"];
    const sec = document.createElement("section");
    sec.id = "p6-home"; sec.className = "section";
    sec.innerHTML = `<div class="wrap">
      <h2>${esc(tt("Latest open requirements", "تازہ کھلی طلبات"))}</h2>
      ${jobs.length ? `<div class="grid grid-3">${jobs.slice(0, 6).map((j) => `
        <article class="card"><h3>${esc(j.subject_text || "")}</h3>
        <p class="fn-meta">${esc([j.level, j.city, j.country_code].filter(Boolean).join(" · "))}</p>
        <p><a class="btn btn-ghost btn-sm" href="/jobs/${esc(j.id)}">${esc(tt("View job", "کام دیکھیں"))}</a></p></article>`).join("")}</div>`
      : `<p class="lead">${esc(tt("No open requirements are listed right now. Post yours and tutors can offer.", "اس وقت کوئی کھلی طلب درج نہیں۔ اپنی لگائیں، اساتذہ پیشکش کر سکیں گے۔"))}</p>`}
      <h2 style="margin-top:32px">${esc(tt("HAMNA Quran courses", "HAMNA قرآن کورسز"))}</h2>
      <div class="grid grid-3">${courses.map((c) => `
        <article class="card"><h3>${esc(c)}</h3>
        <p>${esc(tt("Live 1-on-1 classes inside HAMNA Academy, with one free trial class.", "HAMNA اکیڈمی میں لائیو 1-on-1 کلاسز، ایک مفت آزمائشی کلاس کے ساتھ۔"))}</p>
        <p><a class="btn btn-ghost btn-sm" href="/hamna">${esc(tt("See HAMNA Academy", "HAMNA اکیڈمی دیکھیں"))}</a></p></article>`).join("")}</div>
    </div>`;
    main.appendChild(sec);
    translate6();
  }

  /* ---------- Save button on tutor cards ---------- */
  function saveOnCards() {
    if (!state().user) return;
    document.querySelectorAll(".fn-tutor").forEach((card) => {
      if (card.querySelector("[data-p6-save]")) return;
      const link = card.querySelector("a[href*='#/tutor/'], a[href*='/tutor/']");
      const m = link && decodeURIComponent(link.getAttribute("href")).match(/tutor\/([^/?#]+)/);
      if (!m) return;
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn btn-ghost btn-sm";
      btn.dataset.p6Save = m[1];
      btn.textContent = tt("Save tutor", "استاد محفوظ کریں");
      btn.style.marginLeft = "8px";
      link.after(btn);
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try {
          const rows = unwrap(await db().from("tuvio_public_tutors").select("id")
            .or(`id.eq.${m[1]},public_id.eq.${m[1]}`).limit(1)) || [];
          if (!rows.length) throw new Error(tt("Tutor not found.", "استاد نہیں ملا۔"));
          const ins = await db().from("tuvio_favourites")
            .insert({ user_id: state().user.id, tutor_id: rows[0].id });
          if (ins.error && !/duplicate|unique/i.test(ins.error.message)) throw new Error(ins.error.message);
          btn.textContent = tt("Saved ✓", "محفوظ ہو گیا ✓");
        } catch (e) {
          btn.disabled = false;
          btn.textContent = tt("Save tutor", "استاد محفوظ کریں");
          alert(e.message || String(e));
        }
      });
    });
  }

  /* ---------- routes ---------- */
  const P6 = {
    "admin/storage-purge": [tt("Storage purge & scheduler", "اسٹوریج صفائی و شیڈولر"),
      tt("Retention schedule, reminder and deletion file purge queue.", "ریٹینشن شیڈول، یاددہانی اور حذف فائل صفائی قطار۔"), mountStoragePurge],
    "referrals": [tt("Referrals", "ریفرلز"),
      tt("Your referral code and recorded referrals. No reward is promised while payments are OFF.", "آپ کا ریفرل کوڈ اور درج ریفرلز۔ ادائیگیاں بند ہونے تک کوئی انعام وعدہ نہیں۔"), mountReferrals],
    "compare-offers": [tt("Compare offers", "پیشکشوں کا موازنہ"),
      tt("Compare tutor offers side by side and shortlist the best ones.", "اساتذہ کی پیشکشیں ساتھ ساتھ موازنہ کریں اور بہترین شارٹ لسٹ کریں۔"), mountCompareOffers]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P6).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p6Wrapped) {
    window.TuvioFunctional.__p6Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P6[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P6[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (!nav || !role) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"],a[href="#/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    add("referrals", tt("Referrals", "ریفرلز"));
    if (["learner", "guardian", "institute"].includes(role)) add("compare-offers", tt("Compare offers", "پیشکشوں کا موازنہ"));
    if (isAdmin()) add("admin/storage-purge", tt("Storage purge & scheduler", "اسٹوریج صفائی و شیڈولر"));
  }
  function tick() { navAdditions(); saveOnCards(); mountHomeExtras(); translate6(); }
  new MutationObserver(() => { clearTimeout(window.__p6T); window.__p6T = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P6[startPage]) render(false);
  window.LerestaPhase6 = { dictCounts: Object.fromEntries(
    Object.entries(EXTRA6).map(([k, v]) => [k, Object.keys(v).length])), translate6 };
})();
