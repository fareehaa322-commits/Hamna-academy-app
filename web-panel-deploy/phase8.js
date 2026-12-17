"use strict";
/* Phase 8 (2026-12-17): synonym/curriculum search (/find), learner
   calendar + billing (record-only invoices, localized templates),
   tutor curricula, admin matching/audit/file-scans/auth-removals/
   launch-gates. Payments OFF, home OFF, verification fee OFF.
   Email is queued only until owner SMTP; file scan hook has no
   provider yet — both labelled honestly in UI. */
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
  const isAdmin = () => ["admin", "super_admin"].includes(state().profile?.role);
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
  const needAdmin = (el) => {
    if (needLogin(el)) return true;
    if (isAdmin()) return false;
    el.innerHTML = `<p class="note amber">${esc(tt("Admin only. Your account does not have admin access.", "صرف ایڈمن۔ آپ کے اکاؤنٹ کو ایڈمن رسائی نہیں۔"))}</p>`;
    return true;
  };
  const card = (inner) => `<article class="card">${inner}</article>`;

  /* ---------- /find : synonym + curriculum search ---------- */
  async function mountFind(el) {
    const curricula = unwrap(await db().from("tuvio_curricula")
      .select("code,name,region,levels").eq("active", true).order("name")) || [];
    el.innerHTML = `
      <form id="p8-find" class="card">
        <label>${esc(tt("Subject, synonym or tutor name (try: maths, koran, coding)", "مضمون، مترادف یا استاد نام"))}
          <input name="q" type="search" autocomplete="off" placeholder="maths / koran / coding"></label>
        <div id="p8-suggest" aria-live="polite"></div>
        <label>${esc(tt("Curriculum", "نصاب"))}
          <select name="curriculum"><option value="">${esc(tt("Any curriculum", "کوئی بھی نصاب"))}</option>
          ${curricula.map((c) => `<option value="${esc(c.code)}">${esc(c.name)}</option>`).join("")}</select></label>
        <label>${esc(tt("Level (optional, exact)", "درجہ (اختیاری)"))}
          <input name="level" type="text" placeholder="IGCSE / GCSE / Hifz"></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Search tutors", "اساتذہ تلاش کریں"))}</button>
        <p class="note">${esc(tt("Ranking is relevance only: exact subject, then synonym, then text. Promoted/Premium is labelled, never ranked first. Home tuition is OFF — online only.", "درجہ بندی صرف مطابقت پر ہے۔ ہوم ٹیوشن بند ہے — صرف آن لائن۔"))}</p>
      </form>
      <div id="p8-results" aria-live="polite"></div>`;
    const form = el.querySelector("#p8-find");
    const qInput = form.querySelector("[name=q]");
    let timer;
    qInput.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = qInput.value.trim();
        const box = el.querySelector("#p8-suggest");
        if (!box || q.length < 2) { if (box) box.innerHTML = ""; return; }
        try {
          const rows = await rpc("tuvio_expand_subject_search", { p_query: q });
          box.innerHTML = (rows || []).slice(0, 8).map((r) =>
            `<button type="button" class="chip" data-subject="${esc(r.name)}">${esc(r.name)} <small>(${esc(r.matched)})</small></button>`).join(" ");
          box.querySelectorAll("[data-subject]").forEach((b) =>
            b.addEventListener("click", () => { qInput.value = b.dataset.subject; form.requestSubmit(); }));
        } catch { box.innerHTML = ""; }
      }, 250);
    });
    const run = async () => {
      const out = el.querySelector("#p8-results");
      out.innerHTML = `<p class="lead">${esc(tt("Searching…", "تلاش جاری…"))}</p>`;
      const fd = new FormData(form);
      try {
        const res = await rpc("tuvio_search_tutors_v2", {
          p_query: String(fd.get("q") || "").trim() || null,
          p_curriculum: String(fd.get("curriculum") || "") || null,
          p_level: String(fd.get("level") || "").trim() || null,
          p_limit: 24, p_offset: 0 });
        const rows = res?.rows || [];
        out.innerHTML = `<p>${esc(tt("Results", "نتائج"))}: <b>${esc(res?.total ?? 0)}</b></p>` +
          (rows.length ? rows.map((r) => card(`
            <h3>${esc(r.display_name)} ${r.verified_badge ? `<span class="badge">✓ ${esc(tt("Verified", "تصدیق شدہ"))}</span>` : ""}
            ${r.is_promoted ? `<span class="badge">${esc(tt("Featured — sponsored", "Featured — اشتہاری"))}</span>` : ""}${r.is_premium ? `<span class="badge">${esc(tt("Premium (paid plan)", "Premium (ادائیگی والا پلان)"))}</span>` : ""}</h3>
            <p>${esc(r.headline || "")}</p>
            <p>${esc((r.subjects || []).join(", "))} · ${esc(r.city || r.country || "")} ·
               ${esc(r.hourly_rate ?? "")} ${esc(r.currency || "")}</p>
            <p>${(r.curricula || []).map((c) => `<span class="chip">${esc(c.code)}${c.level ? " · " + esc(c.level) : ""}</span>`).join(" ")}</p>
            <p><a class="btn" href="/tutor/${encodeURIComponent(r.slug || r.public_id || "")}">${esc(tt("View profile", "پروفائل دیکھیں"))}</a></p>`)).join("")
          : `<p class="note">${esc(tt("No approved tutor matches yet. Post a requirement and tutors can offer.", "ابھی کوئی منظور استاد نہیں ملا۔ ضرورت پوسٹ کریں۔"))}
             <a href="/post">${esc(tt("Post a requirement", "ضرورت پوسٹ کریں"))}</a></p>`);
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    form.addEventListener("submit", (ev) => { ev.preventDefault(); run(); });
    const params = new URLSearchParams(location.search);
    if (params.get("q")) qInput.value = params.get("q");
    if (params.get("curriculum")) form.querySelector("[name=curriculum]").value = params.get("curriculum");
    run();
  }

  /* ---------- learner calendar ---------- */
  async function mountCalendar(el) {
    if (needLogin(el)) return;
    const rows = await rpc("tuvio_my_calendar", {});
    el.innerHTML = (rows && rows.length)
      ? rows.map((b) => card(`
          <h3>${esc(b.subject || tt("Lesson", "کلاس"))} <span class="badge">${esc(b.status)}</span></h3>
          <p>${esc(when(b.starts_at))} – ${esc(when(b.ends_at))} (${esc(b.timezone || "")})</p>
          <p>${esc(tt("With", "ساتھ"))}: ${esc(b.other_name || "")} · ${esc(tt("You are", "آپ"))}: ${esc(b.role)}
             ${b.attendance ? " · " + esc(tt("Attendance", "حاضری")) + ": " + esc(b.attendance) : ""}
             ${b.child_id ? " · " + esc(tt("Child lesson (guardian visible)", "بچے کی کلاس")) : ""}</p>
          <p>${b.join_window_open
            ? `<a class="btn btn-primary" href="/bookings">${esc(tt("Join window open — go to bookings", "شامل ہونے کا وقت کھلا ہے"))}</a>`
            : esc(tt("Join link opens 15 minutes before the lesson.", "لنک کلاس سے 15 منٹ پہلے کھلتا ہے۔"))}</p>`)).join("")
      : `<p class="note">${esc(tt("No lessons in the next 60 days yet.", "اگلے 60 دن میں کوئی کلاس نہیں۔"))}
         <a href="/find">${esc(tt("Find a tutor", "استاد تلاش کریں"))}</a></p>`;
  }

  /* ---------- learner billing: record-only invoices + templates ---------- */
  async function mountBilling(el) {
    if (needLogin(el)) return;
    const invoices = unwrap(await db().from("tuvio_invoices")
      .select("*").order("created_at", { ascending: false }).limit(50)) || [];
    el.innerHTML = `
      <p class="note amber">${esc(tt("Payments are OFF. Invoices here are records only — no money is taken, no card is asked for, and there is no “paid” status until payments open with owner approval.", "ادائیگیاں بند ہیں۔ یہاں انوائس صرف ریکارڈ ہیں — کوئی رقم نہیں لی جاتی۔"))}</p>
      <form id="p8-inv" class="card">
        <h3>${esc(tt("Create invoice draft (record only)", "انوائس مسودہ بنائیں"))}</h3>
        <label>${esc(tt("Description", "تفصیل"))}<input name="description" required maxlength="300"></label>
        <label>${esc(tt("Amount (minor units, e.g. 4900 = 49.00)", "رقم (چھوٹی اکائی)"))}
          <input name="amount_minor" type="number" min="0" step="1" required></label>
        <label>${esc(tt("Currency", "کرنسی"))}<input name="currency" value="USD" maxlength="3"></label>
        <label>${esc(tt("Invoice language", "انوائس زبان"))}
          <select name="locale">${["en", "ur", "ar", "zh", "ms"].map((l) =>
            `<option value="${l}"${l === uiLang() ? " selected" : ""}>${l.toUpperCase()}</option>`).join("")}</select></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Save draft", "مسودہ محفوظ کریں"))}</button>
        <div id="p8-inv-msg" aria-live="polite"></div>
      </form>
      <div id="p8-inv-list">${invoices.length ? invoices.map((i) => card(`
        <h3>${esc(i.invoice_no)} <span class="badge">${esc(i.status)}</span></h3>
        <p>${esc(i.description)} · ${(Number(i.amount_minor) / 100).toFixed(2)} ${esc(i.currency)} · ${esc(i.locale.toUpperCase())}</p>
        <button type="button" class="btn" data-preview="${esc(i.id)}">${esc(tt("Preview localized invoice text", "مقامی زبان میں متن دیکھیں"))}</button>
        <div id="prev-${esc(i.id)}"></div>`)).join("")
        : `<p class="note">${esc(tt("No invoices yet.", "ابھی کوئی انوائس نہیں۔"))}</p>`}</div>`;
    el.querySelector("#p8-inv").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      try {
        await rpc("tuvio_create_invoice_draft", {
          p_description: String(fd.get("description") || ""),
          p_amount_minor: Number(fd.get("amount_minor") || 0),
          p_currency: String(fd.get("currency") || "USD"),
          p_locale: String(fd.get("locale") || "en"), p_kind: "lesson" });
        mountBilling(el);
      } catch (e) { el.querySelector("#p8-inv-msg").innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-preview]").forEach((b) => b.addEventListener("click", async () => {
      const inv = invoices.find((i) => i.id === b.dataset.preview);
      const box = el.querySelector("#prev-" + CSS.escape(inv.id));
      try {
        const r = await rpc("tuvio_render_template", {
          p_key: "invoice_issued", p_locale: inv.locale, p_channel: "invoice",
          p_vars: { invoice_no: inv.invoice_no,
                    name: state().profile?.display_name || "",
                    amount: (Number(inv.amount_minor) / 100).toFixed(2),
                    currency: inv.currency, description: inv.description } });
        box.innerHTML = `<p class="note"><b>${esc(r.subject)}</b><br>${esc(r.body)}</p>`;
      } catch (e) { box.innerHTML = errHtml(e); }
    }));
  }

  /* ---------- tutor curricula ---------- */
  async function mountTutorCurricula(el) {
    if (needLogin(el)) return;
    const curricula = unwrap(await db().from("tuvio_curricula")
      .select("code,name,levels").eq("active", true).order("name")) || [];
    const mine = unwrap(await db().from("tuvio_tutor_curricula")
      .select("curriculum_code,level").eq("tutor_id", state().user.id)) || [];
    const has = (code, level) => mine.some((m) => m.curriculum_code === code && (m.level || "") === (level || ""));
    el.innerHTML = `<form id="p8-cur" class="card">
      <p>${esc(tt("Tick the curricula you teach. Learners can filter search by curriculum and level.", "جو نصاب پڑھاتے ہیں منتخب کریں۔"))}</p>
      ${curricula.map((c) => `<fieldset><legend>${esc(c.name)}</legend>
        ${(c.levels && c.levels.length ? c.levels : [""]).map((lv) =>
          `<label><input type="checkbox" name="cur" value="${esc(c.code)}|${esc(lv)}"${has(c.code, lv) ? " checked" : ""}>
           ${esc(lv || c.name)}</label>`).join("")}</fieldset>`).join("")}
      <button class="btn btn-primary" type="submit">${esc(tt("Save curricula", "نصاب محفوظ کریں"))}</button>
      <div id="p8-cur-msg" aria-live="polite"></div></form>`;
    el.querySelector("#p8-cur").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const items = [...ev.target.querySelectorAll("[name=cur]:checked")].map((i) => {
        const [code, level] = i.value.split("|");
        return { code, level: level || null };
      });
      try {
        const n = await rpc("tuvio_set_my_curricula", { p_items: items });
        el.querySelector("#p8-cur-msg").innerHTML =
          `<p class="note">${esc(tt("Saved", "محفوظ"))}: ${esc(n)}</p>`;
      } catch (e) { el.querySelector("#p8-cur-msg").innerHTML = errHtml(e); }
    });
  }

  /* ---------- admin depth ---------- */
  async function mountAdminMatching(el) {
    if (needAdmin(el)) return;
    const rows = await rpc("tuvio_admin_matching_queue", { p_limit: 50 });
    el.innerHTML = (rows && rows.length) ? rows.map((r) => card(`
      <h3>${esc(r.subject_text || "")} <span class="badge">${esc(r.status)}</span></h3>
      <p>${esc(r.level || "")} · ${esc(r.mode || "")} · ${esc(tt("open offers", "کھلی آفرز"))}: <b>${esc(r.open_offers)}</b>
         · ${esc(tt("age hours", "عمر گھنٹے"))}: ${esc(Math.round(Number(r.age_hours || 0)))}
         ${r.for_child ? " · " + esc(tt("for a child", "بچے کے لیے")) : ""}</p>
      <p>${esc(tt("Posted", "پوسٹ"))}: ${esc(when(r.created_at))}${r.expires_at ? " · " + esc(tt("expires", "ختم")) + ": " + esc(when(r.expires_at)) : ""}</p>`)).join("")
      : `<p class="note">${esc(tt("No open requirements waiting for matching.", "کوئی کھلی ضرورت نہیں۔"))}</p>`;
  }

  async function mountAdminAudit(el) {
    if (needAdmin(el)) return;
    let offset = 0; const limit = 25;
    const draw = async () => {
      const res = await rpc("tuvio_admin_audit_page", { p_limit: limit, p_offset: offset, p_action: null });
      el.innerHTML = `<p>${esc(tt("Total audit rows", "کل آڈٹ قطاریں"))}: <b>${esc(res.total)}</b>
        (${esc(offset + 1)}–${esc(offset + (res.rows || []).length)})</p>` +
        (res.rows || []).map((r) => card(
          `<p><b>${esc(r.action)}</b> · ${esc(r.entity || "")} ${esc(r.entity_id || "")}<br>
           <small>${esc(when(r.created_at))} · actor ${esc(r.actor_id || "—")}</small></p>`)).join("") +
        `<p><button class="btn" id="p8-audit-prev" ${offset === 0 ? "disabled" : ""}>${esc(tt("Previous", "پچھلا"))}</button>
            <button class="btn" id="p8-audit-next" ${offset + limit >= res.total ? "disabled" : ""}>${esc(tt("Next", "اگلا"))}</button>
            <button class="btn" id="p8-audit-csv">${esc(tt("Export this page (CSV)", "CSV برآمد"))}</button></p>`;
      el.querySelector("#p8-audit-prev")?.addEventListener("click", () => { offset = Math.max(0, offset - limit); draw(); });
      el.querySelector("#p8-audit-next")?.addEventListener("click", () => { offset += limit; draw(); });
      el.querySelector("#p8-audit-csv")?.addEventListener("click", () => {
        const csv = "created_at,action,entity,entity_id,actor_id\n" + (res.rows || [])
          .map((r) => [r.created_at, r.action, r.entity, r.entity_id, r.actor_id]
            .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = "leresta-audit-page.csv"; a.click();
        URL.revokeObjectURL(a.href);
      });
    };
    await draw();
  }

  async function mountAdminFileScans(el) {
    if (needAdmin(el)) return;
    const rows = unwrap(await db().from("tuvio_file_scans")
      .select("*").order("created_at", { ascending: false }).limit(100)) || [];
    el.innerHTML = `<p class="note amber">${esc(tt("File-scanning hook is ready but no scanner provider is connected yet (setup_required). Files stay in private buckets with short signed URLs; rows stay “hook_not_configured” until a real scanner reports. A clean verdict needs the scanner provider name — it cannot be invented here.", "فائل اسکینر ابھی منسلک نہیں۔ فائلیں نجی ہیں۔"))}</p>` +
      (rows.length ? rows.map((r) => card(
        `<p><b>${esc(r.bucket)}</b> / ${esc(r.path)} <span class="badge">${esc(r.status)}</span><br>
         <small>${esc(when(r.created_at))}${r.scanner ? " · " + esc(r.scanner) : ""}</small></p>`)).join("")
        : `<p class="note">${esc(tt("No files queued for scanning yet.", "ابھی کوئی فائل قطار میں نہیں۔"))}</p>`);
  }

  async function mountAdminAuthRemovals(el) {
    if (needAdmin(el)) return;
    const rows = unwrap(await db().from("tuvio_auth_removal_queue")
      .select("*").order("queued_at", { ascending: false }).limit(100)) || [];
    el.innerHTML = `<p class="note amber">${esc(tt("After account deletion is anonymized, the login (auth user) still needs the owner step: Supabase Dashboard → Tuvio project → Authentication → Users → delete that user, then mark done here. This page never deletes logins itself.", "حذف کے بعد لاگ ان مالک کو Supabase سے حذف کرنا ہے، پھر یہاں done کریں۔"))}</p>` +
      (rows.length ? rows.map((r) => card(`
        <p><b>${esc(r.user_id)}</b> <span class="badge">${esc(r.status)}</span><br>
        <small>${esc(tt("Queued", "قطار"))}: ${esc(when(r.queued_at))}${r.done_at ? " · done " + esc(when(r.done_at)) : ""}</small></p>
        ${r.status === "owner_action_required"
          ? `<button class="btn" data-done="${esc(r.id)}">${esc(tt("I deleted this login in Supabase — mark done", "لاگ ان حذف کر دیا — done کریں"))}</button>` : ""}`)).join("")
        : `<p class="note">${esc(tt("No auth-user removals waiting.", "کوئی لاگ ان حذف باقی نہیں۔"))}</p>`);
    el.querySelectorAll("[data-done]").forEach((b) => b.addEventListener("click", async () => {
      try { await rpc("tuvio_admin_mark_auth_removal_done", { p_id: b.dataset.done }); mountAdminAuthRemovals(el); }
      catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); }
    }));
  }

  async function mountAdminLaunchGates(el) {
    if (needAdmin(el)) return;
    const g = await rpc("tuvio_admin_launch_gates", {});
    const row = (k, v) => `<p><b>${esc(k)}:</b> ${esc(typeof v === "boolean" ? (v ? "ON" : "OFF") : v)}</p>`;
    el.innerHTML = card(`
      <h3>${esc(tt("Launch gates (live)", "لانچ گیٹس"))}</h3>
      ${row("Payments", g.payments_enabled)}${row("Home tuition", g.home_tuition_enabled)}
      ${row("Verification fee", g.verification_fee_enabled)}${row("Staff MFA enforced", g.staff_mfa_enforced)}
      ${row("Public tutors", g.public_tutors)}${row("Payment rows", g.payments_rows)}
      ${row("Email templates", g.templates)}${row("Subject synonyms", g.synonyms)}
      ${row("Curricula", g.curricula)}${row("Emails queued (SMTP blocked)", g.email_outbox_queued)}
      ${row("Files awaiting scanner", g.file_scans_pending)}
      ${row("Auth removals pending", g.auth_removals_pending)}
      <p><b>SMTP:</b> ${esc(g.smtp)}</p>
      <p><b>${esc(tt("File scan", "فائل اسکین"))}:</b> ${esc(g.file_scan_hook)}</p>
      <p><b>Staging:</b> ${esc(g.staging)}</p>
      <p class="note">${esc(tt("Site stays noindex until the owner launch decision. Staging setup steps are documented in staging-config-2026-12-17.md (goal files) — no separate staging project exists yet, and no secrets belong in that document.", "مالک کے فیصلے تک noindex رہے گا۔"))}</p>`);
  }

  /* ---------- routes / nav ---------- */
  const P8 = {
    "find": [tt("Find tutors — smart search", "اساتذہ تلاش — اسمارٹ سرچ"),
      tt("Search by subject synonym and curriculum. Online only; home tuition is OFF.", "مترادف اور نصاب سے تلاش کریں۔ صرف آن لائن۔"), mountFind],
    "learner/calendar": [tt("My calendar", "میرا کیلنڈر"),
      tt("Your lessons, join window and attendance.", "آپ کی کلاسز، شامل ہونے کا وقت اور حاضری۔"), mountCalendar],
    "learner/billing": [tt("Billing & invoices", "بلنگ اور انوائس"),
      tt("Record-only invoices while payments are OFF. No money is taken.", "ادائیگیاں بند ہونے تک صرف ریکارڈ انوائس۔"), mountBilling],
    "tutor/curricula": [tt("Curricula I teach", "میرے نصاب"),
      tt("Cambridge, IB, boards, Quran and more — learners filter by these.", "کیمبرج، IB، بورڈ، قرآن وغیرہ۔"), mountTutorCurricula],
    "admin/matching": [tt("Matching queue", "میچنگ قطار"),
      tt("Open requirements waiting for tutor offers.", "استاد آفرز کی منتظر کھلی ضرورتیں۔"), mountAdminMatching],
    "admin/audit": [tt("Audit log", "آڈٹ لاگ"),
      tt("Server-paginated audit trail with CSV export.", "سرور صفحہ بندی آڈٹ اور CSV۔"), mountAdminAudit],
    "admin/file-scans": [tt("File scans", "فائل اسکین"),
      tt("Malware-scan hook queue. Provider not connected yet.", "اسکین قطار۔ فراہم کنندہ ابھی نہیں۔"), mountAdminFileScans],
    "admin/auth-removals": [tt("Auth-user removals", "لاگ ان حذف"),
      tt("Owner console step after account deletion.", "اکاؤنٹ حذف کے بعد مالک کا مرحلہ۔"), mountAdminAuthRemovals],
    "admin/launch-gates": [tt("Launch gates & staging", "لانچ گیٹس و اسٹیجنگ"),
      tt("Payments/home/fee OFF proof, SMTP, scanner, staging status.", "بند گیٹس، SMTP، اسکینر، اسٹیجنگ حالت۔"), mountAdminLaunchGates]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P8).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p8Wrapped) {
    window.TuvioFunctional.__p8Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P8[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P8[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (nav) {
      const add = (href, label) => {
        if (nav.querySelector(`a[href="/${href}"]`)) return;
        const a = document.createElement("a");
        a.href = "/" + href; a.textContent = label; nav.appendChild(a);
      };
      add("find", tt("Smart search", "اسمارٹ سرچ"));
      if (["learner", "guardian", "student", "parent"].includes(role)) {
        add("learner/calendar", tt("My calendar", "میرا کیلنڈر"));
        add("learner/billing", tt("Billing & invoices", "بلنگ و انوائس"));
      }
      if (role === "tutor") {
        add("learner/calendar", tt("My calendar", "میرا کیلنڈر"));
        add("tutor/curricula", tt("Curricula I teach", "میرے نصاب"));
      }
      if (isAdmin()) {
        add("admin/matching", tt("Matching queue", "میچنگ قطار"));
        add("admin/audit", tt("Audit log", "آڈٹ لاگ"));
        add("admin/file-scans", tt("File scans", "فائل اسکین"));
        add("admin/auth-removals", tt("Auth-user removals", "لاگ ان حذف"));
        add("admin/launch-gates", tt("Launch gates & staging", "لانچ گیٹس"));
      }
    }
    // Tutors page: point to smart search once.
    if (location.pathname.replace(/^\/+|\/+$/g, "") === "tutors") {
      const main = document.querySelector("#main");
      if (main && !main.querySelector("#p8-find-link")) {
        const p = document.createElement("p");
        p.id = "p8-find-link"; p.className = "wrap note";
        p.innerHTML = `${esc(tt("Try smart search: synonyms (maths, koran, coding) and curriculum filters.", "اسمارٹ سرچ آزمائیں۔"))}
          <a href="/find">${esc(tt("Open smart search", "اسمارٹ سرچ کھولیں"))}</a>`;
        main.prepend(p);
      }
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p8T); window.__p8T = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P8[startPage]) render(false);
  window.LerestaPhase8 = { routes: Object.keys(P8) };
})();

/* phase8 deploy retrigger 2026-12-17 */
