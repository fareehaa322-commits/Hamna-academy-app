"use strict";
/* Phase 18C (2026-12-17): security signals admin page + login hook
   (migration 0066, checklist rows 132/134/136).
   - Route /admin/security-signals: admin / super-admin / CEO view
     duplicate-contact, suspicious-login and rate-limit flags and
     dismiss them with a mandatory reason. Flags are review-only:
     nothing here bans, suspends or locks anyone automatically.
   - Admin/super-admin can change the server rate limits
     (search per user/anon, chat, contact-unlock, login flag).
   - After sign-in the client records one login event per browser
     session (tuvio_record_login_event); the server stores only a
     salted hash of network/device, never a raw IP or user-agent.
   Leresta is an independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex unchanged. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isReviewer = () => ["admin", "super_admin", "ceo"].includes(role());
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;

  function kindLabel(kind) {
    return {
      duplicate_contact: tt("Same contact number on multiple accounts", "ایک ہی رابطہ نمبر کئی اکاؤنٹس پر"),
      suspicious_login: tt("Suspicious login pattern", "مشکوک لاگ اِن انداز"),
      rate_limit_reached: tt("Rate limit reached", "حد پوری ہو گئی"),
    }[kind] || kind;
  }

  /* Pure renderers (node-testable). */
  function signalHtml(s) {
    const d = s.detail || {};
    const people = (s.related && s.related.length ? s.related
      : (s.subject ? [s.subject] : []))
      .map((p) => `${esc(p.display_name)} (${esc(p.role)}, ${esc(p.status)})`).join(", ");
    const facts = [];
    if (d.account_count) facts.push(`${tt("accounts", "اکاؤنٹس")}: ${esc(d.account_count)}`);
    if (d.bucket) facts.push(`${tt("action", "عمل")}: ${esc(String(d.bucket).replace(/_/g, " "))} · ${esc(d.hit_count)}/${esc(d.limit)} ${tt("in", "میں")} ${esc(d.window_seconds)}s`);
    if (Array.isArray(d.reasons) && d.reasons.length)
      facts.push(d.reasons.map((r) => r === "new_actor"
        ? tt("new network/device for this account", "اس اکاؤنٹ کے لیے نیا نیٹ ورک/ڈیوائس")
        : tt("many logins in one hour", "ایک گھنٹے میں کئی لاگ اِن")).join(", "));
    if (d.events_last_hour != null)
      facts.push(`${tt("logins last hour", "پچھلے گھنٹے کے لاگ اِن")}: ${esc(d.events_last_hour)}`);
    if (s.contact_hash_prefix)
      facts.push(`${tt("contact fingerprint", "رابطہ فنگر پرنٹ")}: ${esc(s.contact_hash_prefix)}…`);
    return `<article class="card" style="margin-top:12px">
      <h3>${esc(kindLabel(s.kind))} <span class="badge">${esc(s.status)}</span></h3>
      <p class="fn-meta">${esc(when(s.first_seen_at))} → ${esc(when(s.last_seen_at))}
        · ${tt("seen", "دیکھا گیا")} ${esc(s.occurrence_count)}×</p>
      ${people ? `<p>${esc(tt("Accounts", "اکاؤنٹس"))}: ${people}</p>` : ""}
      ${facts.length ? `<p>${facts.join(" · ")}</p>` : ""}
      <p class="fn-meta">${esc(tt("Review flag only — no account has been banned, suspended or locked automatically.",
        "صرف جائزے کا نشان ہے — کوئی اکاؤنٹ خودکار طور پر بند نہیں ہوا۔"))}</p>
      ${s.status === "dismissed"
        ? `<p class="fn-meta">${esc(tt("Dismissed", "خارج کیا گیا"))}: ${esc(s.dismissed_reason || "")} · ${esc(when(s.dismissed_at))}</p>`
        : `<p style="display:flex;gap:8px;flex-wrap:wrap">
             <input type="text" data-p18c-reason="${esc(s.id)}" maxlength="300"
               placeholder="${esc(tt("Reason for dismissing (required)", "خارج کرنے کی وجہ (لازمی)"))}"
               aria-label="${esc(tt("Reason for dismissing", "خارج کرنے کی وجہ"))}" style="flex:1;min-width:220px">
             <button class="btn btn-ghost" type="button" data-p18c-dismiss="${esc(s.id)}">${esc(tt("Dismiss flag", "نشان خارج کریں"))}</button>
           </p>`}
    </article>`;
  }

  function limitsFormHtml(limits, canChange) {
    const L = limits || {};
    const row = (key, label) => `<label style="display:block;margin-top:10px">${esc(label)}<br>
      <input type="number" min="1" max="100000" required name="${key}_limit"
        value="${esc(L[key]?.limit ?? "")}" ${canChange ? "" : "disabled"} style="width:110px">
      ${esc(tt("per", "ہر"))}
      <input type="number" min="10" max="86400" required name="${key}_window"
        value="${esc(L[key]?.window_seconds ?? "")}" ${canChange ? "" : "disabled"} style="width:110px">
      ${esc(tt("seconds", "سیکنڈ"))}</label>`;
    return `<form id="p18c-limits" class="card" style="margin-top:16px">
      <h3>${esc(tt("Server rate limits", "سرور کی حدیں"))}</h3>
      <p class="fn-meta">${esc(tt("Enforced on the server for search, chat and contact-unlock. Admin accounts are exempt. Anonymous visitors are counted by a hashed network/device fingerprint — no raw IP address is stored.",
        "تلاش، چیٹ اور رابطہ کھولنے پر سرور نافذ کرتا ہے۔ ایڈمن مستثنیٰ ہے۔ مہمانوں کا خام IP محفوظ نہیں ہوتا۔"))}</p>
      <label style="display:block;margin-top:10px"><input type="checkbox" name="enabled"
        ${L.enabled !== false ? "checked" : ""} ${canChange ? "" : "disabled"}>
        ${esc(tt("Rate limiting switched on", "حد بندی آن ہے"))}</label>
      ${row("search", tt("Tutor search (signed-in, per user)", "استاد تلاش (لاگ اِن، فی صارف)"))}
      ${row("search_anon", tt("Tutor search (visitor, per network/device)", "استاد تلاش (مہمان، فی نیٹ ورک/ڈیوائس)"))}
      ${row("search_anon_global", tt("Tutor search (all visitors together)", "استاد تلاش (تمام مہمان مل کر)"))}
      ${row("chat", tt("Chat messages (per user)", "چیٹ پیغامات (فی صارف)"))}
      ${row("contact_unlock", tt("Contact unlocks (per user)", "رابطہ کھولنا (فی صارف)"))}
      <label style="display:block;margin-top:10px">${esc(tt("Flag suspicious login at this many logins per hour", "اتنے لاگ اِن فی گھنٹہ پر مشکوک نشان"))}<br>
        <input type="number" min="1" max="1000" required name="login_flag_per_hour"
          value="${esc(L.login_flag_per_hour ?? 10)}" ${canChange ? "" : "disabled"} style="width:110px"></label>
      <label style="display:block;margin-top:10px"><input type="checkbox" name="login_new_actor_flag"
        ${L.login_new_actor_flag !== false ? "checked" : ""} ${canChange ? "" : "disabled"}>
        ${esc(tt("Flag login from a new network/device", "نئے نیٹ ورک/ڈیوائس سے لاگ اِن پر نشان"))}</label>
      ${canChange
        ? `<p style="margin-top:12px"><button class="btn btn-primary" type="submit">${esc(tt("Save limits", "حدیں محفوظ کریں"))}</button></p>`
        : `<p class="fn-meta">${esc(tt("CEO can view and dismiss flags; changing limits needs an admin account.",
            "CEO نشان دیکھ اور خارج کر سکتا ہے؛ حد بدلنے کے لیے ایڈمن اکاؤنٹ چاہیے۔"))}</p>`}
      <div data-p18c-limits-status aria-live="polite"></div>
    </form>`;
  }

  function pageHtml(data, status) {
    const signals = data?.signals || [];
    return `<p class="lead">${esc(tt("Open flags", "کھلے نشان"))}: <b>${esc(data?.open_count ?? 0)}</b>
        · ${esc(tt("login events in 24 hours", "24 گھنٹوں میں لاگ اِن"))}: ${esc(data?.login_events_24h ?? 0)}</p>
      <p style="display:flex;gap:8px;flex-wrap:wrap">
        ${["open", "dismissed", "all"].map((s) =>
          `<button class="btn ${s === status ? "btn-primary" : "btn-ghost"}" type="button" data-p18c-filter="${s}">${esc(s)}</button>`).join("")}
        <button class="btn btn-ghost" type="button" data-p18c-scan>${esc(tt("Scan again", "دوبارہ جانچیں"))}</button>
      </p>
      <div data-p18c-status aria-live="polite"></div>
      ${signals.length ? signals.map(signalHtml).join("")
        : `<p class="note">${esc(tt("No security flags in this list.", "اس فہرست میں کوئی حفاظتی نشان نہیں۔"))}</p>`}
      ${(data?.counters_at_limit || []).length ? `<article class="card" style="margin-top:16px">
        <h3>${esc(tt("Recent windows that reached a limit", "حالیہ حد پوری کرنے والے وقفے"))}</h3>
        ${data.counters_at_limit.map((c) => `<p class="fn-meta">${esc(when(c.window_start))} ·
          ${esc(String(c.bucket).replace(/_/g, " "))} · ${esc(c.actor_kind)} ·
          ${esc(c.hit_count)}/${esc(c.limit_value)}${c.subject_name ? " · " + esc(c.subject_name) : ""}</p>`).join("")}
      </article>` : ""}
      ${limitsFormHtml(data?.limits, !!data?.can_change_limits)}`;
  }

  async function mountSecuritySignals(el, status) {
    status = status || "open";
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    if (!isReviewer()) {
      el.innerHTML = `<p class="note amber" role="alert">${esc(tt("This page is for admin and CEO accounts only.",
        "یہ صفحہ صرف ایڈمن اور CEO اکاؤنٹس کے لیے ہے۔"))}</p>`;
      return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading security flags…", "حفاظتی نشان لوڈ ہو رہے ہیں…"))}</p>`;
    try {
      const data = await rpc("tuvio_admin_security_signals",
        { p_status: status, p_limit: 100 });
      el.innerHTML = pageHtml(data, status);
      el.querySelectorAll("[data-p18c-filter]").forEach((b) =>
        b.addEventListener("click", () => mountSecuritySignals(el, b.dataset.p18cFilter)));
      el.querySelector("[data-p18c-scan]")?.addEventListener("click", async (ev) => {
        ev.target.disabled = true;
        try {
          await rpc("tuvio_admin_scan_security_signals");
          mountSecuritySignals(el, status);
        } catch (e) {
          el.querySelector("[data-p18c-status]").innerHTML = errHtml(e);
          ev.target.disabled = false;
        }
      });
      el.querySelectorAll("[data-p18c-dismiss]").forEach((b) =>
        b.addEventListener("click", async () => {
          const input = el.querySelector(`[data-p18c-reason="${b.dataset.p18cDismiss}"]`);
          const reason = (input?.value || "").trim();
          const box = el.querySelector("[data-p18c-status]");
          if (reason.length < 5) {
            box.innerHTML = errHtml(new Error(tt(
              "Write a dismissal reason of at least 5 characters first.",
              "پہلے کم از کم 5 حروف کی وجہ لکھیں۔")));
            input?.focus();
            return;
          }
          b.disabled = true;
          try {
            await rpc("tuvio_admin_dismiss_security_signal",
              { p_signal_id: b.dataset.p18cDismiss, p_reason: reason });
            mountSecuritySignals(el, status);
          } catch (e) { box.innerHTML = errHtml(e); b.disabled = false; }
        }));
      el.querySelector("#p18c-limits")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        const bucket = (k) => ({ limit: Number(fd.get(k + "_limit")),
                                 window_seconds: Number(fd.get(k + "_window")) });
        const box = el.querySelector("[data-p18c-limits-status]");
        try {
          await rpc("tuvio_admin_set_security_limits", { p_patch: {
            enabled: fd.get("enabled") === "on",
            search: bucket("search"), search_anon: bucket("search_anon"),
            search_anon_global: bucket("search_anon_global"),
            chat: bucket("chat"), contact_unlock: bucket("contact_unlock"),
            login_flag_per_hour: Number(fd.get("login_flag_per_hour")),
            login_new_actor_flag: fd.get("login_new_actor_flag") === "on",
          }});
          box.innerHTML = `<p class="note" role="status">${esc(tt("Limits saved on the server.", "حدیں سرور پر محفوظ ہو گئیں۔"))}</p>`;
        } catch (e) { box.innerHTML = errHtml(e); }
      });
    } catch (e) { el.innerHTML = errHtml(e); }
  }

  /* Login-event hook: once per browser session per account. The
     server decides whether it looks suspicious; the client learns
     nothing beyond "recorded". Failures are silent (never block UI). */
  let loginHookTried = false;
  async function recordLoginOnce() {
    const uid = state().user?.id;
    if (!uid || loginHookTried) return;
    loginHookTried = true;
    try {
      const key = "leresta-login-recorded-" + uid;
      if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(key)) return;
      await rpc("tuvio_record_login_event", { p_event: "login" });
      if (typeof sessionStorage !== "undefined") sessionStorage.setItem(key, "1");
    } catch { /* recording must never break sign-in */ }
  }

  /* Route registration, same pattern as phase13. */
  const P18C = {
    "admin/security-signals": [
      tt("Security signals", "حفاظتی نشان"),
      tt("Duplicate-account, suspicious-login and rate-limit flags for admin review. Flags only — no automatic bans.",
         "ایڈمن جائزے کے لیے نقل اکاؤنٹ، مشکوک لاگ اِن اور حد کے نشان۔ صرف نشان — خودکار پابندی نہیں۔"),
      mountSecuritySignals],
  };
  if (typeof document !== "undefined") {
    if (typeof PAGES !== "undefined") {
      Object.entries(P18C).forEach(([name, [title, lead]]) => {
        PAGES[name] = () =>
          `<section class="page-head"><div class="wrap"><p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`
          + `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
      });
    }
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p18cWrapped) {
      window.TuvioFunctional.__p18cWrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        recordLoginOnce();
        if (P18C[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await P18C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
        }
        tick();
      };
    }
    function navAdditions() {
      const nav = document.querySelector(".side nav");
      if (!nav || !state().user || !isReviewer()) return;
      if (nav.querySelector('a[href="/admin/security-signals"]')) return;
      const a = document.createElement("a");
      a.href = "/admin/security-signals";
      a.textContent = tt("Security signals", "حفاظتی نشان");
      nav.appendChild(a);
    }
    function tick() { navAdditions(); recordLoginOnce(); }
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p18cT);
        window.__p18cT = setTimeout(tick, 180);
      }).observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(tick, 400); setTimeout(tick, 1500);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P18C[startPage]) render(false);
  }

  const api = { signalHtml, limitsFormHtml, pageHtml, kindLabel,
    routes: Object.keys(P18C),
    rpcs: ["tuvio_admin_security_signals",
           "tuvio_admin_dismiss_security_signal",
           "tuvio_admin_scan_security_signals",
           "tuvio_admin_set_security_limits",
           "tuvio_record_login_event"] };
  if (typeof window !== "undefined") window.LerestaPhase18C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
