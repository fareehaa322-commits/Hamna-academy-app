"use strict";
/* Google Authenticator (TOTP) MFA — shared by ChooseMyTutor (Tuvio Supabase
 * project) and the HAMNA panel (HAMNA Supabase project).
 *
 * Security rules baked in here:
 * - TOTP secrets are NEVER copied or moved between accounts/projects. Each
 *   account enrolls its own factor through Supabase Auth MFA
 *   (auth.mfa.enroll / challenge / verify / listFactors / unenroll) on the
 *   SAME supabase-js client the page already uses for its session.
 * - The enrollment secret/QR is shown only to the enrolling user, in their
 *   own signed-in session, during enrollment — standard TOTP setup.
 * - Login challenge is enforced only when Supabase says the session is
 *   aal1 with nextLevel aal2, i.e. only for users who already have a
 *   VERIFIED factor. Nobody without a factor is ever locked out.
 * - Change/remove requires a current 6-digit code first, then unenroll,
 *   then (for change) a fresh enrollment.
 * - If TOTP MFA is disabled in the Supabase project, the UI says
 *   opening soon honestly instead of pretending MFA is on.
 * - Lost authenticator recovery is an admin reset (documented in the UI):
 *   an admin removes the factor in the Supabase dashboard
 *   (Authentication -> Users -> user -> MFA factors) or via the service-role
 *   Admin API, then the user enrolls again. No bypass is faked here. */
(function () {
  const mfaEsc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function isSetupRequired(err) {
    const s = `${err?.code || ""} ${err?.message || err || ""}`.toLowerCase();
    return /mfa.*(not enabled|disabled|not configured)|totp.*(not enabled|disabled)|factor.*disabled|mfa_not_enabled|not_configured|service is not configured/.test(s);
  }
  function qrSrc(qr) {
    const v = String(qr || "");
    if (!v) return "";
    if (v.startsWith("data:")) return v;
    if (v.includes("<svg")) return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(v);
    return v;
  }

  function create(opts) {
    const o = opts || {};
    const client = o.client || null;
    const brand = o.brand || "Account";
    const tr = typeof o.t === "function" ? o.t : (en) => en;
    const cls = Object.assign({
      primary: "btn btn-primary btn-sm", ghost: "btn btn-ghost btn-sm",
      muted: "fn-meta", note: "note", error: "note amber", ok: "note",
      actions: "fn-actions", pill: "status-pill"
    }, o.classes || {});
    const separateNote = o.separateNote || "";

    const recoveryHtml = () => `<p class="${cls.muted}"><b>${mfaEsc(tr(
      "Lost your phone / authenticator?",
      "فون / authenticator کھو گیا؟"))}</b> ${mfaEsc(tr(
      "There is no code we can give you and support must never ask for your secret or a 6-digit code. Ask an admin to reset MFA for your account: the admin removes your authenticator factor in the Supabase dashboard (Authentication → Users → your user → MFA factors) or with the service-role Admin API, after checking your identity. Then you log in with your password and set up a new authenticator here.",
      "ہم آپ کو کوئی کوڈ نہیں دے سکتے اور support کو آپ کا secret یا 6 ہندسوں کا کوڈ کبھی نہیں مانگنا چاہیے۔ ایڈمن سے اپنے اکاؤنٹ کا MFA reset کروائیں: ایڈمن آپ کی شناخت جانچ کر Supabase dashboard (Authentication → Users → آپ کا user → MFA factors) یا service-role Admin API سے آپ کا authenticator factor ہٹا دے گا۔ پھر آپ پاس ورڈ سے لاگ اِن کر کے یہاں نیا authenticator لگا لیں۔"))}</p>`;

    async function assurance() {
      if (!client?.auth?.mfa?.getAuthenticatorAssuranceLevel) return null;
      const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      return error ? null : data;
    }
    /* True only when a verified factor exists and this session has not
       passed it yet (aal1 -> aal2). Any error means "do not gate". */
    async function needsChallenge() {
      try {
        if (!client?.auth?.mfa) return false;
        const { data: { session } } = await client.auth.getSession();
        if (!session) return false;
        const a = await assurance();
        return Boolean(a && a.currentLevel === "aal1" && a.nextLevel === "aal2");
      } catch { return false; }
    }
    async function listFactors() {
      if (!client?.auth?.mfa) {
        const e = new Error("Service is not configured yet."); e.code = "not_configured"; throw e;
      }
      const { data, error } = await client.auth.mfa.listFactors();
      if (error) throw error;
      const all = data?.all || data?.totp || [];
      const isTotp = (f) => !f.factor_type || f.factor_type === "totp";
      return {
        all,
        verified: all.filter((f) => isTotp(f) && f.status === "verified"),
        unverified: all.filter((f) => isTotp(f) && f.status !== "verified")
      };
    }
    async function verifyCode(factorId, code) {
      const clean = String(code || "").replace(/\s+/g, "");
      if (!/^\d{6}$/.test(clean)) throw new Error(tr(
        "Enter the 6-digit code from your authenticator app.",
        "اپنی authenticator app کا 6 ہندسوں کا کوڈ لکھیں۔"));
      const { data: ch, error: ce } = await client.auth.mfa.challenge({ factorId });
      if (ce) throw ce;
      const { error } = await client.auth.mfa.verify({ factorId, challengeId: ch.id, code: clean });
      if (error) {
        if (/invalid|verification.*fail|mfa_verification/i.test(`${error.code || ""} ${error.message || ""}`))
          throw new Error(tr(
            "That code did not match. Wait for a fresh code in the app and try again — check the phone clock is set automatically.",
            "یہ کوڈ نہیں ملا۔ app میں نیا کوڈ آنے کا انتظار کر کے دوبارہ کوشش کریں — فون کی گھڑی automatic پر ہونی چاہیے۔"));
        throw error;
      }
    }
    const codeInput = (id) => `<input id="${id}" name="code" type="text" inputmode="numeric"
      autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required dir="ltr"
      placeholder="123456" aria-label="${mfaEsc(tr("6-digit authenticator code", "6 ہندسوں کا authenticator کوڈ"))}"
      style="letter-spacing:.35em;text-align:center;font-size:1.25rem;max-width:220px;padding:11px 12px">`;
    const setupRequiredHtml = () => `<span class="${cls.pill}">opening soon</span>
      <p><b>${mfaEsc(tr("Authenticator (MFA) is not enabled for this service yet.",
        "اس سروس کے لیے Authenticator (MFA) ابھی فعال نہیں ہے۔"))}</b></p>
      <p class="${cls.muted}">${mfaEsc(tr(
        "The owner/admin must first enable TOTP MFA in this Supabase project's Authentication settings. Until then no authenticator can be added here and MFA is OFF — this page will start working once it is enabled, with no change needed from you.",
        "مالک/ایڈمن کو پہلے اس Supabase project کی Authentication settings میں TOTP MFA فعال کرنا ہوگا۔ تب تک یہاں کوئی authenticator نہیں لگ سکتا اور MFA بند ہے — فعال ہوتے ہی یہ صفحہ خود کام شروع کر دے گا، آپ کو کچھ بدلنے کی ضرورت نہیں۔"))}</p>`;

    /* ---------- settings / security section ---------- */
    function mountSettings(el, mountOpts) {
      if (!el) return;
      const mo = mountOpts || {};
      let pendingFactorId = null;
      const heading = mo.heading
        ? `<h3>${mfaEsc(tr("Security — Google Authenticator (MFA)", "سیکیورٹی — Google Authenticator (MFA)"))}</h3>` : "";
      const intro = `<p class="${cls.muted}">${mfaEsc(tr(
        `Protect your ${brand} account with Google Authenticator (or Microsoft Authenticator / any TOTP app). After setup, log in asks for your password and then a 6-digit code from the app.`,
        `Google Authenticator (یا Microsoft Authenticator / کوئی بھی TOTP app) سے اپنے ${brand} اکاؤنٹ کی حفاظت کریں۔ ترتیب کے بعد لاگ اِن پر پاس ورڈ کے بعد app کا 6 ہندسوں کا کوڈ بھی مانگا جائے گا۔`))}</p>
        ${(typeof separateNote === "function" ? separateNote() : separateNote)
          ? `<p class="${cls.muted}">${mfaEsc(typeof separateNote === "function" ? separateNote() : separateNote)}</p>` : ""}`;
      const msg = (text, ok) => text
        ? `<p class="${ok ? cls.ok : cls.error}" role="${ok ? "status" : "alert"}">${mfaEsc(text)}</p>` : "";
      const setBusy = (busy) => el.querySelectorAll("button,input,select")
        .forEach((n) => { n.disabled = busy; });

      async function renderList(notice, ok) {
        pendingFactorId = null;
        el.innerHTML = heading + intro + `<p class="${cls.muted}">${mfaEsc(tr("Checking authenticator status…", "authenticator کی حالت جانچی جا رہی ہے…"))}</p>`;
        let factors;
        try { factors = await listFactors(); }
        catch (e) {
          el.innerHTML = heading + intro + (isSetupRequired(e) ? setupRequiredHtml()
            : msg(tr("Authenticator status could not be checked: ", "authenticator کی حالت نہیں جانچی جا سکی: ") + (e.message || e)));
          return;
        }
        if (mo.eligible === false) {
          el.innerHTML = heading + intro + `<p class="${cls.muted}">${mfaEsc(tr(
            "Authenticator setup is for tutor, institute and staff/admin accounts. Your account does not need it today; if that changes, it will be set up here.",
            "Authenticator کی ترتیب استاد، ادارے اور عملے/ایڈمن اکاؤنٹس کے لیے ہے۔ آپ کے اکاؤنٹ کو آج اس کی ضرورت نہیں؛ ضرورت پڑی تو یہیں سے ترتیب ہوگی۔"))}</p>`;
          return;
        }
        if (!factors.verified.length) {
          el.innerHTML = heading + intro + msg(notice, ok) + `
            <p><b>${mfaEsc(tr("Authenticator is OFF.", "Authenticator بند ہے۔"))}</b>
            ${mfaEsc(tr("Step 1: tap Set up. Step 2: scan the QR code with Google Authenticator. Step 3: enter the 6-digit code from the app to confirm.",
              "مرحلہ 1: Set up دبائیں۔ مرحلہ 2: Google Authenticator سے QR code scan کریں۔ مرحلہ 3: تصدیق کے لیے app کا 6 ہندسوں کا کوڈ لکھیں۔"))}</p>
            <div class="${cls.actions}"><button type="button" class="${cls.primary}" data-mfa-setup>${mfaEsc(tr("Set up Authenticator", "Authenticator لگائیں"))}</button></div>
            ${recoveryHtml()}`;
          el.querySelector("[data-mfa-setup]").onclick = () => startEnroll();
          return;
        }
        el.innerHTML = heading + intro + msg(notice, ok) + `
          <p><b>${mfaEsc(tr("Authenticator is ON.", "Authenticator چالو ہے۔"))}</b>
          ${mfaEsc(tr("Log in asks for a 6-digit code after your password.", "لاگ اِن پر پاس ورڈ کے بعد 6 ہندسوں کا کوڈ مانگا جاتا ہے۔"))}</p>
          ${factors.verified.map((f) => `<div class="${cls.actions}" style="align-items:center">
            <span><b>${mfaEsc(f.friendly_name || tr("Authenticator", "Authenticator"))}</b>
            ${f.created_at ? `<small class="${cls.muted}"> · ${mfaEsc(new Date(f.created_at).toLocaleDateString())}</small>` : ""}</span>
            <button type="button" class="${cls.primary}" data-mfa-change="${mfaEsc(f.id)}">${mfaEsc(tr("Change authenticator", "Authenticator بدلیں"))}</button>
            <button type="button" class="${cls.ghost}" data-mfa-remove="${mfaEsc(f.id)}">${mfaEsc(tr("Remove", "ہٹائیں"))}</button>
          </div>`).join("")}
          <p class="${cls.muted}">${mfaEsc(tr(
            "Change = enter a code from the current authenticator, the old one is removed, then scan a new QR code. Complete it in one sitting: between removing the old and confirming the new, MFA is off.",
            "بدلنا = موجودہ authenticator کا کوڈ لکھیں، پرانا ہٹ جائے گا، پھر نیا QR code scan کریں۔ ایک ہی نشست میں مکمل کریں: پرانا ہٹانے اور نیا تصدیق کرنے کے درمیان MFA بند رہتا ہے۔"))}</p>
          ${recoveryHtml()}`;
        el.querySelectorAll("[data-mfa-change]").forEach((b) => b.onclick = () =>
          renderConfirm(factors.verified.find((f) => f.id === b.dataset.mfaChange), "change"));
        el.querySelectorAll("[data-mfa-remove]").forEach((b) => b.onclick = () =>
          renderConfirm(factors.verified.find((f) => f.id === b.dataset.mfaRemove), "remove"));
      }

      function renderConfirm(factor, mode) {
        if (!factor) return renderList();
        const isChange = mode === "change";
        el.innerHTML = heading + intro + `
          <p><b>${mfaEsc(isChange
            ? tr("Change authenticator — first prove the current one", "Authenticator بدلیں — پہلے موجودہ ثابت کریں")
            : tr("Remove authenticator — first prove the current one", "Authenticator ہٹائیں — پہلے موجودہ ثابت کریں"))}</b></p>
          <p class="${cls.muted}">${mfaEsc(isChange
            ? tr("Enter a 6-digit code from your current authenticator. It will then be removed and a new QR code shown for your new phone/app.",
                 "موجودہ authenticator کا 6 ہندسوں کا کوڈ لکھیں۔ پھر وہ ہٹ جائے گا اور نئے فون/app کے لیے نیا QR code آئے گا۔")
            : tr("Enter a 6-digit code from your current authenticator. After removal, log in will ask for your password only — set up a new authenticator straight away if you still want MFA.",
                 "موجودہ authenticator کا 6 ہندسوں کا کوڈ لکھیں۔ ہٹانے کے بعد لاگ اِن پر صرف پاس ورڈ مانگا جائے گا — MFA چاہیے تو فوراً نیا authenticator لگا لیں۔"))}</p>
          <form data-mfa-confirm><div class="${cls.actions}" style="align-items:center">
            ${codeInput("mfa-current-code")}
            <button type="submit" class="${cls.primary}">${mfaEsc(isChange
              ? tr("Verify & continue", "تصدیق کر کے آگے بڑھیں") : tr("Verify & remove", "تصدیق کر کے ہٹائیں"))}</button>
            <button type="button" class="${cls.ghost}" data-mfa-cancel>${mfaEsc(tr("Cancel", "منسوخ"))}</button>
          </div><div data-mfa-err></div></form>`;
        el.querySelector("[data-mfa-cancel]").onclick = () => renderList();
        el.querySelector("[data-mfa-confirm]").onsubmit = async (ev) => {
          ev.preventDefault(); setBusy(true);
          try {
            await verifyCode(factor.id, el.querySelector("#mfa-current-code").value);
            const { error } = await client.auth.mfa.unenroll({ factorId: factor.id });
            if (error) throw error;
            if (isChange) return startEnroll();
            return renderList(tr("Authenticator removed. MFA is now OFF for this account.",
              "Authenticator ہٹ گیا۔ اس اکاؤنٹ پر MFA اب بند ہے۔"), true);
          } catch (e) {
            setBusy(false);
            el.querySelector("[data-mfa-err]").innerHTML = msg(e.message || String(e));
          }
        };
        el.querySelector("#mfa-current-code")?.focus();
      }

      async function startEnroll() {
        el.innerHTML = heading + intro + `<p class="${cls.muted}">${mfaEsc(tr("Preparing your QR code…", "آپ کا QR code تیار ہو رہا ہے…"))}</p>`;
        try {
          /* Abandoned unverified enrollments can never be used; clear them
             so they do not pile up or clash with the new factor name. */
          const before = await listFactors().catch(() => ({ unverified: [] }));
          for (const f of before.unverified) {
            try { await client.auth.mfa.unenroll({ factorId: f.id }); } catch { /* best effort */ }
          }
          const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
          const friendlyName = `${brand} Authenticator ${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
          const { data, error } = await client.auth.mfa.enroll({ factorType: "totp", friendlyName });
          if (error) throw error;
          pendingFactorId = data.id;
          const secret = data.totp?.secret || "";
          el.innerHTML = heading + intro + `
            <p><b>${mfaEsc(tr("Scan this QR code with Google Authenticator", "یہ QR code Google Authenticator سے scan کریں"))}</b>
            ${mfaEsc(tr("(tap + in the app, then “Scan a QR code”). Then enter the 6-digit code the app shows.",
              "(app میں + دبائیں، پھر “Scan a QR code”)۔ پھر app کا دکھایا 6 ہندسوں کا کوڈ لکھیں۔"))}</p>
            ${data.totp?.qr_code ? `<p><img src="${mfaEsc(qrSrc(data.totp.qr_code))}" alt="${mfaEsc(tr("Authenticator QR code", "Authenticator QR code"))}"
              style="width:220px;height:220px;max-width:80vw;background:#fff;border-radius:12px;padding:8px"></p>` : ""}
            ${secret ? `<p class="${cls.muted}">${mfaEsc(tr(
              "Cannot scan? In the app choose “Enter a setup key”, account name",
              "Scan نہیں ہوتا؟ app میں “Enter a setup key” چنیں، اکاؤنٹ نام"))}
              <b dir="ltr">${mfaEsc(brand)}</b> ${mfaEsc(tr("and type this secret key (shown only to you, only now — never share it):",
              "اور یہ secret key لکھیں (صرف آپ کو، صرف ابھی دکھائی جا رہی ہے — کبھی کسی کو نہ دیں):"))}<br>
              <b dir="ltr" style="word-break:break-all;user-select:all">${mfaEsc(secret)}</b></p>` : ""}
            <form data-mfa-enroll-verify><div class="${cls.actions}" style="align-items:center">
              ${codeInput("mfa-new-code")}
              <button type="submit" class="${cls.primary}">${mfaEsc(tr("Confirm & turn ON", "تصدیق کر کے چالو کریں"))}</button>
              <button type="button" class="${cls.ghost}" data-mfa-cancel>${mfaEsc(tr("Cancel setup", "ترتیب منسوخ"))}</button>
            </div><div data-mfa-err></div></form>
            <p class="${cls.muted}">${mfaEsc(tr(
              "MFA turns on only after the code is confirmed. Cancelling deletes this half-finished setup.",
              "MFA کوڈ کی تصدیق کے بعد ہی چالو ہوگا۔ منسوخ کرنے سے یہ ادھوری ترتیب حذف ہو جائے گی۔"))}</p>`;
          el.querySelector("[data-mfa-cancel]").onclick = async () => {
            const id = pendingFactorId; pendingFactorId = null;
            if (id) { try { await client.auth.mfa.unenroll({ factorId: id }); } catch { /* stale factor is unverified and unusable */ } }
            renderList(tr("Setup cancelled. MFA is still OFF.", "ترتیب منسوخ۔ MFA اب بھی بند ہے۔"), true);
          };
          el.querySelector("[data-mfa-enroll-verify]").onsubmit = async (ev) => {
            ev.preventDefault(); setBusy(true);
            try {
              await verifyCode(pendingFactorId, el.querySelector("#mfa-new-code").value);
              pendingFactorId = null;
              return renderList(tr(
                "Authenticator is ON. Next log in will ask for the 6-digit code after your password. Keep the app safe — see the lost-phone note below.",
                "Authenticator چالو ہے۔ اگلے لاگ اِن پر پاس ورڈ کے بعد 6 ہندسوں کا کوڈ مانگا جائے گا۔ app محفوظ رکھیں — نیچے فون کھونے کی ہدایت دیکھیں۔"), true);
            } catch (e) {
              setBusy(false);
              el.querySelector("[data-mfa-err]").innerHTML = msg(e.message || String(e));
            }
          };
          el.querySelector("#mfa-new-code")?.focus();
        } catch (e) {
          if (isSetupRequired(e)) { el.innerHTML = heading + intro + setupRequiredHtml() + recoveryHtml(); return; }
          el.innerHTML = heading + intro + msg(tr("Authenticator setup could not start: ",
            "Authenticator کی ترتیب شروع نہیں ہو سکی: ") + (e.message || e)) +
            `<div class="${cls.actions}"><button type="button" class="${cls.ghost}" data-mfa-back>${mfaEsc(tr("Back", "واپس"))}</button></div>`;
          el.querySelector("[data-mfa-back]").onclick = () => renderList();
        }
      }

      renderList(mo.notice || "", true);
    }

    /* ---------- login challenge (aal1 -> aal2) ---------- */
    function mountChallenge(el, mountOpts) {
      if (!el) return;
      const mo = mountOpts || {};
      const setBusy = (busy) => el.querySelectorAll("button,input,select")
        .forEach((n) => { n.disabled = busy; });
      el.innerHTML = `<p class="${cls.muted}">${mfaEsc(tr("Checking your authenticator…", "آپ کا authenticator جانچا جا رہا ہے…"))}</p>`;
      (async () => {
        let factors;
        try { factors = await listFactors(); }
        catch (e) {
          el.innerHTML = `<p class="${cls.error}" role="alert">${mfaEsc(tr(
            "Your authenticator could not be checked: ", "آپ کا authenticator نہیں جانچا جا سکا: ") + (e.message || e))}</p>
            ${mo.onSignOut ? `<div class="${cls.actions}"><button type="button" class="${cls.ghost}" data-mfa-signout>${mfaEsc(tr("Sign out", "لاگ آؤٹ"))}</button></div>` : ""}`;
          wireSignOut(); return;
        }
        if (!factors.verified.length) {
          /* AAL said aal2 is next but no verified factor is visible: do not
             invent a bypass — sign out / admin reset is the honest path. */
          el.innerHTML = `<p class="${cls.error}" role="alert">${mfaEsc(tr(
            "This account needs an authenticator code, but no authenticator was found for it. Sign out and ask an admin to reset MFA for your account (see below), then set up a new authenticator in Settings.",
            "اس اکاؤنٹ کو authenticator کوڈ چاہیے، مگر اس کا کوئی authenticator نہیں ملا۔ لاگ آؤٹ کر کے ایڈمن سے اپنے اکاؤنٹ کا MFA reset کروائیں (نیچے دیکھیں)، پھر Settings میں نیا authenticator لگائیں۔"))}</p>
            ${mo.onSignOut ? `<div class="${cls.actions}"><button type="button" class="${cls.ghost}" data-mfa-signout>${mfaEsc(tr("Sign out", "لاگ آؤٹ"))}</button></div>` : ""}
            ${recoveryHtml()}`;
          wireSignOut(); return;
        }
        el.innerHTML = `
          <p><b>${mfaEsc(tr("Authenticator code", "Authenticator کوڈ"))}</b></p>
          <p class="${cls.muted}">${mfaEsc(tr(
            `Enter the 6-digit code from Google Authenticator for your ${brand} account. Your dashboard opens after this check.`,
            `اپنے ${brand} اکاؤنٹ کے لیے Google Authenticator کا 6 ہندسوں کا کوڈ لکھیں۔ اس جانچ کے بعد ڈیش بورڈ کھلے گا۔`))}</p>
          <form data-mfa-challenge>
            ${factors.verified.length > 1 ? `<p><label>${mfaEsc(tr("Authenticator", "Authenticator"))}
              <select id="mfa-factor">${factors.verified.map((f) =>
                `<option value="${mfaEsc(f.id)}">${mfaEsc(f.friendly_name || tr("Authenticator", "Authenticator"))}</option>`).join("")}</select></label></p>` : ""}
            <div class="${cls.actions}" style="align-items:center">
              ${codeInput("mfa-login-code")}
              <button type="submit" class="${cls.primary}">${mfaEsc(tr("Verify & continue", "تصدیق کر کے آگے بڑھیں"))}</button>
              ${mo.onSignOut ? `<button type="button" class="${cls.ghost}" data-mfa-signout>${mfaEsc(tr("Sign out", "لاگ آؤٹ"))}</button>` : ""}
            </div><div data-mfa-err></div>
          </form>${recoveryHtml()}`;
        wireSignOut();
        el.querySelector("[data-mfa-challenge]").onsubmit = async (ev) => {
          ev.preventDefault(); setBusy(true);
          const factorId = el.querySelector("#mfa-factor")?.value || factors.verified[0].id;
          try {
            await verifyCode(factorId, el.querySelector("#mfa-login-code").value);
            if (typeof mo.onSuccess === "function") mo.onSuccess();
          } catch (e) {
            setBusy(false);
            el.querySelector("[data-mfa-err]").innerHTML =
              `<p class="${cls.error}" role="alert">${mfaEsc(e.message || String(e))}</p>`;
          }
        };
        el.querySelector("#mfa-login-code")?.focus();
      })();
      function wireSignOut() {
        const b = el.querySelector("[data-mfa-signout]");
        if (b && typeof mo.onSignOut === "function") b.onclick = () => mo.onSignOut();
      }
    }

    return { needsChallenge, mountSettings, mountChallenge, listFactors, assurance };
  }

  window.SiteMFA = { create, isSetupRequired };
})();
