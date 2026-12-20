/* ChooseMyTutor staff management + staff dashboards (2026-12-19).
   Standalone last script: registers PAGES routes, wraps afterRender,
   never edits bundles. Backend: migration 0124 RPCs (staff, invites,
   custom roles, security policy, CEO overview) + existing support /
   moderation / document queues. Server RPC/RLS is the real gate;
   every refusal message is shown as-is. EN labels; Urdu via t() where
   provided, other languages fall back to English until dictionaries add
   these strings. */
(function () {
  "use strict";
  if (window.__cmtStaffLoaded) return;
  window.__cmtStaffLoaded = true;

  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var tt = function (en, ur) { return typeof t === "function" ? t(en, ur || en) : en; };
  var db = function () { return (window.TuvioAPI && window.TuvioAPI.browserClient && window.TuvioAPI.browserClient()) || null; };
  var rpc = async function (name, args) {
    var c = db(); if (!c) throw new Error(tt("Site is not configured yet.", "سائٹ ابھی ترتیب شدہ نہیں۔"));
    var r = await c.rpc(name, args || {});
    if (r && r.error) throw new Error(r.error.message || "Request failed");
    return r ? r.data : null;
  };
  var state = function () { return (window.TuvioFunctional && window.TuvioFunctional.state) || {}; };
  var role = function () { var p = state().profile; return (p && p.role) || ""; };
  var errHtml = function (e) { return '<p class="note amber" role="alert">' + esc(e && e.message ? e.message : String(e)) + "</p>"; };
  var pill = function (s) { return '<span class="status-pill">' + esc(s || "—") + "</span>"; };
  var fmtDate = function (v) { if (!v) return "—"; var d = new Date(v); return isNaN(d) ? esc(v) : d.toLocaleString(); };
  var asArr = function (v) { return Array.isArray(v) ? v : (v == null ? [] : [v]); };

  var STAFF_ROLES = ["ceo", "super_admin", "admin", "hr", "finance", "support_manager", "content_moderator", "verification_officer"];
  var ROLE_LABEL = { ceo: "CEO", super_admin: "Super Admin", admin: "Admin", hr: "HR", finance: "Finance",
    support_manager: "Support Manager", content_moderator: "Content Moderator", verification_officer: "Verification Officer" };
  var HOME = { ceo: "ceo", super_admin: "super-admin", admin: "admin", hr: "hr", finance: "finance",
    support_manager: "support-manager", content_moderator: "moderator", verification_officer: "verification" };

  /* Effective permissions (module.action) cached once per sign-in. */
  var permCache = null, permFor = null;
  async function myPerms() {
    var u = state().user; if (!u) return [];
    if (permCache && permFor === u.id) return permCache;
    try { permCache = asArr(await rpc("tuvio_my_effective_permissions")); }
    catch (e) { permCache = []; }
    permFor = u.id; return permCache;
  }
  async function can(perm) {
    if (role() === "ceo") return true;
    var p = await myPerms();
    if (p.indexOf(perm) >= 0) return true;
    var legacy = state().permissions || [];
    return legacy.indexOf("*") >= 0;
  }
  /* Session carry-over: arriving from the CEO portal (or any signed-in
     page) must not bounce to a second sign-in just because the app is
     still restoring its session. Wait for restore, then fall back to
     the persisted Supabase session + profile before deciding. */
  async function ensureSession() {
    var st = state();
    if (st.user && st.profile) return true;
    try {
      if (st.ready) await Promise.race([st.ready,
        new Promise(function (r) { setTimeout(r, 8000); })]);
    } catch (e) { /* fall through to direct session check */ }
    st = state();
    if (st.user && st.profile) return true;
    try {
      var c = db(); if (!c) return !!st.user;
      var sess = await c.auth.getSession();
      var u = sess && sess.data && sess.data.session && sess.data.session.user;
      if (!u) return false;
      if (!st.user) st.user = u;
      if (!st.profile) {
        var q = await c.from("tuvio_profiles").select("*").eq("id", u.id).maybeSingle();
        if (q && q.data) st.profile = q.data;
      }
      return true;
    } catch (e) { return !!state().user; }
  }
  function needLogin(el) {
    if (state().user) return false;
    el.innerHTML = '<div class="list-card"><h3>' + esc(tt("Please sign in", "براہ کرم سائن ان کریں")) + '</h3><p>' +
      esc(tt("This is a staff area. Sign in with your own staff account.", "یہ اسٹاف ایریا ہے۔ اپنے اسٹاف اکاؤنٹ سے سائن ان کریں۔")) +
      '</p><p><a class="btn btn-primary" href="/login">' + esc(tt("Sign in", "سائن ان")) + '</a> <a class="btn" href="/register">' +
      esc(tt("Register", "رجسٹر")) + "</a></p></div>";
    return true;
  }
  function denied(el, what) {
    el.innerHTML = '<p class="note amber">' + esc(tt("Your account does not have access to ", "آپ کے اکاؤنٹ کو رسائی نہیں: ") + what + ".") + "</p>";
  }

  var style = "<style>" +
    ".st-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:14px 0}" +
    ".st-card{border:1px solid var(--border,#8884);border-radius:14px;padding:14px;background:var(--surface,transparent)}" +
    ".st-card b{font-size:1.5rem;display:block}.st-card span{opacity:.75;font-size:.85rem}" +
    ".st-form{display:grid;gap:10px}.st-form label{display:grid;gap:4px;font-weight:600}" +
    ".st-form input,.st-form select,.st-form textarea{padding:10px;border-radius:10px;border:1px solid var(--border,#8886);background:var(--surface,transparent);color:inherit;width:100%;box-sizing:border-box}" +
    ".st-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.st-row>*{flex:1 1 160px}" +
    ".st-perms{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;max-height:340px;overflow:auto;padding:6px}" +
    ".st-perms fieldset{border:1px solid var(--border,#8884);border-radius:12px;padding:8px 12px}" +
    ".st-perms label{display:flex;gap:6px;font-weight:400;align-items:center;padding:2px 0}" +
    ".st-table{width:100%;border-collapse:collapse}.st-table th,.st-table td{text-align:start;padding:8px;border-bottom:1px solid var(--border,#8883);vertical-align:top}" +
    ".st-scroll{overflow-x:auto}.st-bars{display:flex;align-items:flex-end;gap:3px;height:110px;padding:8px 0}" +
    ".st-bar{flex:1;min-width:4px;background:var(--accent,#7c5cff);border-radius:3px 3px 0 0}" +
    ".st-token{word-break:break-all;font-family:monospace;padding:10px;border:1px dashed var(--accent,#7c5cff);border-radius:10px}" +
    "@media(max-width:640px){.st-table th,.st-table td{padding:6px;font-size:.9rem}}" +
    "</style>";

  /* ---------- permission catalogue checkboxes ---------- */
  var catalogueCache = null;
  async function catalogue() {
    if (catalogueCache) return catalogueCache;
    var rows = asArr(await rpc("tuvio_permission_catalogue_list"));
    var mods = {};
    rows.forEach(function (r) {
      var key = typeof r === "string" ? r : (r.permission || r.key || ((r.module || "") + "." + (r.action || "")));
      if (!key || key.indexOf(".") < 0) return;
      var m = key.split(".")[0];
      (mods[m] = mods[m] || []).push({ key: key, label: (r && (r.label || r.description)) || key });
    });
    catalogueCache = mods; return mods;
  }
  function permCheckboxes(mods, prefix, selected) {
    var sel = {}; asArr(selected).forEach(function (p) { sel[p] = 1; });
    return '<div class="st-perms">' + Object.keys(mods).sort().map(function (m) {
      return "<fieldset><legend>" + esc(m) + "</legend>" + mods[m].map(function (p) {
        return '<label><input type="checkbox" name="' + prefix + '" value="' + esc(p.key) + '"' +
          (sel[p.key] ? " checked" : "") + "> " + esc(p.label) + "</label>";
      }).join("") + "</fieldset>";
    }).join("") + "</div>";
  }
  var checkedVals = function (form, name) {
    return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value; });
  };

  /* ================= /staff ================= */
  async function mountStaff(el) {
    if (needLogin(el)) return;
    var r = role();
    if (!(r === "ceo" || r === "super_admin" || r === "admin" || await can("staff.view"))) return denied(el, tt("Staff Management", "اسٹاف مینجمنٹ"));
    var mods = {};
    try { mods = await catalogue(); } catch (e) { /* form still works without catalogue */ }
    var isCeo = r === "ceo";
    var fromCeo = false;
    try { fromCeo = sessionStorage.getItem("cmt-from-ceo") === "1"; } catch (e) {}
    el.innerHTML = style +
      (fromCeo || isCeo
        ? '<p><a class="btn btn-ghost btn-sm" href="/ceo">← ' +
          esc(tt("Back to CEO Portal", "CEO پورٹل پر واپس")) + "</a> " +
          '<span class="fn-meta">' + esc(tt("Signed in as ", "سائن ان: ") +
            ((state().profile && (state().profile.display_name || state().profile.email)) ||
             (state().user && state().user.email) || "")) + "</span></p>"
        : "") +
      '<div id="st-msg" aria-live="polite"></div>' +
      '<div class="list-card"><h3>' + esc(tt("Staff members", "اسٹاف ممبرز")) + '</h3><div id="st-list">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div></div>" +
      '<div class="list-card"><h3>' + esc(tt("Invite staff member", "اسٹاف ممبر کو دعوت دیں")) + "</h3>" +
      '<p class="fn-meta">' + esc(tt("The invite link is shown once. Send it to the person yourself — invite email is not sent automatically yet. They must register/sign in with the same email, then open the link. The link works only once.",
        "دعوتی لنک صرف ایک بار دکھایا جاتا ہے۔ خود بھیجیں — ای میل خودکار نہیں جاتی۔ وہ اسی ای میل سے رجسٹر/سائن ان کر کے لنک کھولیں۔ لنک صرف ایک بار چلتا ہے۔")) + "</p>" +
      '<form id="st-invite" class="st-form"><div class="st-row">' +
      '<label>' + esc(tt("Email", "ای میل")) + '<input name="email" type="email" required autocomplete="off"></label>' +
      '<label>' + esc(tt("Role", "کردار")) + '<select name="role">' + STAFF_ROLES.map(function (x) {
        return '<option value="' + x + '">' + esc(ROLE_LABEL[x]) + "</option>"; }).join("") + "</select></label>" +
      '<label>' + esc(tt("Department", "شعبہ")) + '<input name="department" placeholder="e.g. Support"></label></div>' +
      '<div class="st-row"><label>' + esc(tt("Invite expires in (days)", "دعوت ختم (دن)")) + '<input name="expires_days" type="number" min="1" max="30" value="7"></label>' +
      '<label>' + esc(tt("Staff access expires (optional)", "اسٹاف رسائی ختم (اختیاری)")) + '<input name="staff_expires_at" type="datetime-local"></label>' +
      '<label>' + esc(tt("Reason / note", "وجہ / نوٹ")) + '<input name="reason"></label></div>' +
      '<fieldset style="border:1px solid var(--border,#8884);border-radius:12px;padding:10px"><legend><b>' +
      esc(tt("Permission checklist — tick what to assign", "اجازتوں کی فہرست — جو دینا ہے ٹک کریں")) + "</b></legend>" +
      '<p class="fn-meta">' + esc(tt("The selected role's default permissions are already ticked. Tick more to give extra, untick to remove. Only ticked permissions are assigned.", "منتخب کردار کی طے شدہ اجازتیں پہلے سے ٹک ہیں۔ مزید دینے کے لیے ٹک کریں، ہٹانے کے لیے ان ٹک کریں۔ صرف ٹک شدہ اجازتیں ملیں گی۔")) + "</p>" +
      '<div id="st-perm-list">' + permCheckboxes(mods, "perm", []) + "</div></fieldset>" +
      '<button class="btn btn-primary" type="submit">' + esc(tt("Create invite", "دعوت بنائیں")) + "</button>" +
      '<div id="st-token"></div></form></div>' +
      '<div class="list-card"><h3>' + esc(tt("Custom roles", "کسٹم کردار")) + '</h3><div id="st-roles">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div>" +
      '<form id="st-role-form" class="st-form"><input type="hidden" name="role_id">' +
      '<div class="st-row"><label>' + esc(tt("Role name", "کردار کا نام")) + '<input name="name" required></label>' +
      '<label>' + esc(tt("Description", "تفصیل")) + '<input name="description"></label></div>' +
      "<details><summary>" + esc(tt("Permissions for this role", "اس کردار کی اجازتیں")) + "</summary>" +
      permCheckboxes(mods, "roleperm", []) + "</details>" +
      '<div class="st-row"><button class="btn btn-primary" type="submit">' + esc(tt("Save custom role", "کسٹم کردار محفوظ کریں")) +
      '</button><button class="btn" type="button" id="st-role-reset">' + esc(tt("New role", "نیا کردار")) + "</button></div></form></div>" +
      (isCeo ? '<div class="list-card"><h3>' + esc(tt("Security policy (CEO only)", "سیکیورٹی پالیسی (صرف CEO)")) +
        '</h3><div id="st-policy">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div></div>" : "") +
      '<div class="list-card"><h3>' + esc(tt("Audit log", "آڈٹ لاگ")) + '</h3><div id="st-audit">' +
      esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div></div>";

    var msg = function (html) { el.querySelector("#st-msg").innerHTML = html; };
    var ok = function (text) { msg('<p class="note">' + esc(text) + "</p>"); };

    async function loadList() {
      var box = el.querySelector("#st-list");
      try {
        var data = await rpc("tuvio_staff_list", { p_limit: 100 });
        var staff = asArr(data && data.staff), pending = asArr(data && data.pending_invites);
        var counts = (data && data.counts) || {};
        box.innerHTML =
          '<p class="fn-meta">' + Object.keys(counts).map(function (k) { return esc(k) + ": <b>" + esc(counts[k]) + "</b>"; }).join(" · ") + "</p>" +
          '<div class="st-scroll"><table class="st-table"><thead><tr><th>' + esc(tt("Staff", "اسٹاف")) + "</th><th>" +
          esc(tt("Role / Department", "کردار / شعبہ")) + "</th><th>" + esc(tt("Status", "حالت")) + "</th><th>" +
          esc(tt("Expires", "ختم")) + "</th><th>" + esc(tt("Permissions", "اجازتیں")) + "</th><th>" +
          esc(tt("Actions", "کارروائی")) + "</th></tr></thead><tbody>" +
          staff.map(function (s) {
            return "<tr><td><b>" + esc(s.display_name || s.email || s.user_id) + "</b><br><span class=\"fn-meta\">" +
              esc(s.staff_id || "") + " · " + esc(s.email || "") + "</span></td><td>" +
              esc(ROLE_LABEL[s.staff_role] || s.staff_role) + "<br><span class=\"fn-meta\">" + esc(s.department || "—") + "</span></td><td>" +
              pill(s.status) + (s.status_reason ? '<br><span class="fn-meta">' + esc(s.status_reason) + "</span>" : "") + "</td><td>" +
              fmtDate(s.expires_at) + "</td><td>" + esc(asArr(s.effective_permissions).length) + " " + esc(tt("effective", "مؤثر")) +
              (asArr(s.custom_roles).length ? '<br><span class="fn-meta">' + esc(asArr(s.custom_roles).map(function (c) { return c.name || c; }).join(", ")) + "</span>" : "") +
              '</td><td><div class="st-row" style="min-width:220px">' +
              '<select data-st-status="' + esc(s.user_id) + '"><option value="">' + esc(tt("Change status…", "حالت بدلیں…")) + '</option>' +
              ["active", "suspended", "deactivated", "expired"].map(function (x) { return '<option value="' + x + '">' + x + "</option>"; }).join("") + "</select>" +
              '<button class="btn btn-sm" data-st-revoke="' + esc(s.user_id) + '">' + esc(tt("Revoke sessions", "سیشن ختم کریں")) + "</button>" +
              '<button class="btn btn-sm" data-st-perms="' + esc(s.user_id) + '">' + esc(tt("Set permissions", "اجازتیں مقرر کریں")) + "</button>" +
              '<button class="btn btn-sm" data-st-assign="' + esc(s.user_id) + '">' + esc(tt("Assign custom role", "کسٹم کردار دیں")) + "</button>" +
              "</div><div data-st-editor=\"" + esc(s.user_id) + '"></div></td></tr>';
          }).join("") + "</tbody></table></div>" +
          (pending.length ? "<h4>" + esc(tt("Pending invites", "زیر التواء دعوتیں")) + '</h4><div class="st-scroll"><table class="st-table"><tbody>' +
            pending.map(function (p) {
              return "<tr><td>" + esc(p.invited_email || p.email) + "</td><td>" + esc(ROLE_LABEL[p.role] || p.role) +
                "</td><td>" + esc(p.department || "—") + "</td><td>" + pill(p.status) + "</td><td>" + fmtDate(p.expires_at) + "</td></tr>";
            }).join("") + "</tbody></table></div>" : "");
        bindList(staff);
      } catch (e) { box.innerHTML = errHtml(e); }
    }
    function bindList(staff) {
      el.querySelectorAll("[data-st-status]").forEach(function (sel) {
        sel.addEventListener("change", async function () {
          if (!sel.value) return;
          var reason = sel.value === "active" ? null : window.prompt(tt("Reason (required):", "وجہ (لازمی):"));
          if (sel.value !== "active" && !reason) { sel.value = ""; return; }
          try { await rpc("tuvio_staff_set_status", { p_user_id: sel.dataset.stStatus, p_status: sel.value, p_reason: reason });
            ok(tt("Status updated.", "حالت اپڈیٹ ہو گئی۔")); loadList(); }
          catch (e) { msg(errHtml(e)); sel.value = ""; }
        });
      });
      el.querySelectorAll("[data-st-revoke]").forEach(function (b) {
        b.addEventListener("click", async function () {
          if (!window.confirm(tt("Sign this staff member out everywhere?", "اس اسٹاف کو ہر جگہ سے سائن آؤٹ کریں؟"))) return;
          try { await rpc("tuvio_staff_revoke_sessions", { p_user_id: b.dataset.stRevoke, p_reason: "revoked from /staff" });
            ok(tt("Sessions revoked.", "سیشن ختم ہو گئے۔")); loadList(); }
          catch (e) { msg(errHtml(e)); }
        });
      });
      el.querySelectorAll("[data-st-perms]").forEach(function (b) {
        b.addEventListener("click", function () {
          var s = staff.filter(function (x) { return x.user_id === b.dataset.stPerms; })[0] || {};
          var box = el.querySelector('[data-st-editor="' + b.dataset.stPerms + '"]');
          box.innerHTML = '<form class="st-form" data-st-perm-form><p class="fn-meta">' +
            esc(tt("Ticked = granted to this person. Deny list below overrides grants.", "ٹک = اس شخص کو دی گئی۔ نیچے انکار فہرست غالب ہے۔")) + "</p>" +
            permCheckboxes(mods, "grant", s.permissions) +
            '<label>' + esc(tt("Denied permissions (comma separated)", "منع اجازتیں (کوما سے الگ)")) +
            '<input name="denied" value="' + esc(asArr(s.denied_permissions).join(", ")) + '"></label>' +
            '<label>' + esc(tt("Reason", "وجہ")) + '<input name="reason"></label>' +
            '<button class="btn btn-primary btn-sm" type="submit">' + esc(tt("Save permissions", "اجازتیں محفوظ کریں")) + "</button></form>";
          box.querySelector("form").addEventListener("submit", async function (ev) {
            ev.preventDefault(); var f = ev.target;
            try {
              await rpc("tuvio_staff_set_permissions", { p_user_id: b.dataset.stPerms,
                p_permissions: checkedVals(f, "grant"),
                p_denied_permissions: f.denied.value.split(",").map(function (x) { return x.trim(); }).filter(Boolean),
                p_reason: f.reason.value || null });
              ok(tt("Permissions saved.", "اجازتیں محفوظ ہو گئیں۔")); loadList();
            } catch (e) { msg(errHtml(e)); }
          });
        });
      });
      el.querySelectorAll("[data-st-assign]").forEach(function (b) {
        b.addEventListener("click", async function () {
          var box = el.querySelector('[data-st-editor="' + b.dataset.stAssign + '"]');
          try {
            var roles = await loadRoles();
            box.innerHTML = '<form class="st-form" data-st-assign-form><label>' + esc(tt("Custom role", "کسٹم کردار")) +
              '<select name="role_id">' + roles.filter(function (x) { return !x.system_key; }).map(function (x) {
                return '<option value="' + esc(x.id) + '">' + esc(x.name) + "</option>"; }).join("") + "</select></label>" +
              '<label><input type="checkbox" name="assign" checked> ' + esc(tt("Assign (untick to remove)", "دیں (ہٹانے کے لیے ان ٹک)")) + "</label>" +
              '<button class="btn btn-primary btn-sm" type="submit">' + esc(tt("Save", "محفوظ کریں")) + "</button></form>";
            box.querySelector("form").addEventListener("submit", async function (ev) {
              ev.preventDefault(); var f = ev.target;
              try { await rpc("tuvio_custom_role_assign", { p_user_id: b.dataset.stAssign, p_role_id: f.role_id.value,
                  p_assign: f.assign.checked, p_reason: "from /staff" });
                ok(tt("Custom role updated.", "کسٹم کردار اپڈیٹ ہو گیا۔")); loadList(); }
              catch (e) { msg(errHtml(e)); }
            });
          } catch (e) { box.innerHTML = errHtml(e); }
        });
      });
    }

    var roleDefaults = {};
    async function applyRoleDefaults() {
      var f = el.querySelector("#st-invite"); if (!f) return;
      if (!Object.keys(roleDefaults).length) {
        try { (await loadRoles()).forEach(function (x) {
          if (x.system_key && x.system_key.indexOf("staff_default:") === 0)
            roleDefaults[x.system_key.slice(14)] = asArr(x.permissions);
        }); } catch (e) { /* checklist still usable manually */ }
      }
      var defs = roleDefaults[f.role.value] || [];
      el.querySelector("#st-perm-list").innerHTML = permCheckboxes(mods, "perm", defs);
      var dept = { finance: "Finance", hr: "HR", support_manager: "Support", content_moderator: "Moderation", verification_officer: "Verification" }[f.role.value];
      if (dept && !f.department.value) f.department.value = dept;
    }
    el.querySelector('#st-invite select[name="role"]').addEventListener("change", applyRoleDefaults);
    try {
      var wantRole = new URLSearchParams(location.search).get("role");
      if (wantRole && STAFF_ROLES.indexOf(wantRole) >= 0)
        el.querySelector('#st-invite select[name="role"]').value = wantRole;
    } catch (e) {}
    applyRoleDefaults();

    el.querySelector("#st-invite").addEventListener("submit", async function (ev) {
      ev.preventDefault(); var f = ev.target, out = el.querySelector("#st-token");
      out.innerHTML = esc(tt("Creating…", "بن رہا ہے…"));
      try {
        var ticked = checkedVals(f, "perm"), defs = roleDefaults[f.role.value] || [];
        var res = await rpc("tuvio_staff_create_invite", {
          p_email: f.email.value.trim(), p_role: f.role.value,
          p_department: f.department.value.trim() || null,
          p_permissions: ticked.filter(function (x) { return defs.indexOf(x) < 0; }),
          p_denied_permissions: defs.filter(function (x) { return ticked.indexOf(x) < 0; }),
          p_expires_days: Number(f.expires_days.value) || 7,
          p_reason: f.reason.value || null,
          p_staff_expires_at: f.staff_expires_at.value ? new Date(f.staff_expires_at.value).toISOString() : null });
        var link = location.origin + "/staff-accept?token=" + encodeURIComponent(res.token || "");
        out.innerHTML = '<p class="note">' + esc(tt("Invite created for ", "دعوت بن گئی: ") + (res.email || "") +
          " (" + esc(ROLE_LABEL[res.role] || res.role) + ", " + esc(res.staff_id || "") + "). " +
          tt("Copy this link now — it is shown only once and works only once. Send it to the person yourself.",
             "یہ لنک ابھی کاپی کریں — صرف ایک بار دکھتا اور چلتا ہے۔ خود بھیجیں۔")) + '</p>' +
          '<p class="st-token">' + esc(link) + '</p><button class="btn btn-primary btn-sm" type="button" id="st-copy">' +
          esc(tt("Copy invite link", "دعوتی لنک کاپی کریں")) + "</button>";
        out.querySelector("#st-copy").addEventListener("click", function () {
          if (navigator.clipboard) navigator.clipboard.writeText(link);
          this.textContent = tt("Copied ✓", "کاپی ہو گیا ✓");
        });
        loadList();
      } catch (e) { out.innerHTML = errHtml(e); }
    });

    async function loadRoles() {
      var c = db(); if (!c) return [];
      var r = await c.from("tuvio_custom_roles").select("*").order("created_at");
      if (r.error) throw new Error(r.error.message);
      return r.data || [];
    }
    async function renderRoles() {
      var box = el.querySelector("#st-roles");
      try {
        var roles = await loadRoles();
        box.innerHTML = roles.length ? '<div class="st-scroll"><table class="st-table"><tbody>' + roles.map(function (x) {
          return "<tr><td><b>" + esc(x.name) + "</b>" + (x.system_key ? ' <span class="fn-meta">(system default)</span>' : "") +
            '<br><span class="fn-meta">' + esc(x.description || "") + "</span></td><td>" +
            esc(asArr(x.permissions).length) + " " + esc(tt("permissions", "اجازتیں")) + "</td><td>" +
            (x.system_key && !isCeo ? "" : '<button class="btn btn-sm" data-st-role-edit="' + esc(x.id) + '">' + esc(tt("Edit", "ترمیم")) + "</button>") +
            "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<p class="fn-meta">' + esc(tt("No custom roles yet.", "ابھی کوئی کسٹم کردار نہیں۔")) + "</p>";
        box.querySelectorAll("[data-st-role-edit]").forEach(function (b) {
          b.addEventListener("click", function () {
            var x = roles.filter(function (y) { return y.id === b.dataset.stRoleEdit; })[0]; if (!x) return;
            var f = el.querySelector("#st-role-form");
            f.role_id.value = x.id; f.name.value = x.name || ""; f.description.value = x.description || "";
            var sel = {}; asArr(x.permissions).forEach(function (p) { sel[p] = 1; });
            f.querySelectorAll('input[name="roleperm"]').forEach(function (i) { i.checked = !!sel[i.value]; });
            f.scrollIntoView({ behavior: "smooth" });
          });
        });
      } catch (e) { box.innerHTML = errHtml(e); }
    }
    el.querySelector("#st-role-reset").addEventListener("click", function () {
      var f = el.querySelector("#st-role-form"); f.reset(); f.role_id.value = "";
    });
    el.querySelector("#st-role-form").addEventListener("submit", async function (ev) {
      ev.preventDefault(); var f = ev.target;
      try {
        await rpc("tuvio_custom_role_save", { p_role_id: f.role_id.value || null, p_name: f.name.value.trim(),
          p_description: f.description.value.trim() || null, p_permissions: checkedVals(f, "roleperm"), p_reason: "from /staff" });
        ok(tt("Custom role saved.", "کسٹم کردار محفوظ ہو گیا۔")); f.reset(); f.role_id.value = ""; renderRoles();
      } catch (e) { msg(errHtml(e)); }
    });

    if (isCeo) (async function () {
      var box = el.querySelector("#st-policy");
      try {
        var pol = await rpc("tuvio_security_policy_get") || {};
        var p = pol.policy || pol;
        box.innerHTML = '<form id="st-policy-form" class="st-form">' +
          '<label><input type="checkbox" name="mfa_mandatory"' + (p.mfa_mandatory ? " checked" : "") + "> " +
          esc(tt("MFA mandatory for staff", "اسٹاف کے لیے MFA لازمی")) + "</label>" +
          '<div class="st-row">' +
          '<label>' + esc(tt("Code validity (seconds)", "کوڈ مدت (سیکنڈ)")) + '<input name="mfa_code_validity_seconds" type="number" value="' + esc(p.mfa_code_validity_seconds ?? "") + '"></label>' +
          '<label>' + esc(tt("Max failed attempts", "زیادہ سے زیادہ ناکام کوششیں")) + '<input name="max_failed_attempts" type="number" value="' + esc(p.max_failed_attempts ?? "") + '"></label>' +
          '<label>' + esc(tt("Lockout (minutes)", "لاک آؤٹ (منٹ)")) + '<input name="lockout_minutes" type="number" value="' + esc(p.lockout_minutes ?? "") + '"></label></div>' +
          '<div class="st-row"><label>' + esc(tt("Session duration (minutes)", "سیشن مدت (منٹ)")) + '<input name="session_duration_minutes" type="number" value="' + esc(p.session_duration_minutes ?? "") + '"></label>' +
          '<label>' + esc(tt("Password min length", "پاس ورڈ کم از کم لمبائی")) + '<input name="password_min_length" type="number" value="' + esc(p.password_min_length ?? "") + '"></label></div>' +
          (pol.note ? '<p class="fn-meta">' + esc(pol.note) + "</p>" : "") +
          '<button class="btn btn-primary" type="submit">' + esc(tt("Save security policy", "سیکیورٹی پالیسی محفوظ کریں")) + "</button></form>";
        box.querySelector("form").addEventListener("submit", async function (ev) {
          ev.preventDefault(); var f = ev.target, patch = { mfa_mandatory: f.mfa_mandatory.checked };
          ["mfa_code_validity_seconds", "max_failed_attempts", "lockout_minutes", "session_duration_minutes", "password_min_length"]
            .forEach(function (k) { if (f[k].value !== "") patch[k] = Number(f[k].value); });
          try { await rpc("tuvio_security_policy_set", { p_patch: patch, p_reason: "from /staff" });
            ok(tt("Security policy saved.", "سیکیورٹی پالیسی محفوظ ہو گئی۔")); }
          catch (e) { msg(errHtml(e)); }
        });
      } catch (e) { box.innerHTML = errHtml(e); }
    })();

    (async function () {
      var box = el.querySelector("#st-audit");
      if (!(await can("audit.view")) && r !== "ceo" && r !== "super_admin") {
        box.innerHTML = '<p class="fn-meta">' + esc(tt("You do not have audit.view permission.", "آپ کے پاس audit.view اجازت نہیں۔")) + "</p>"; return;
      }
      try {
        var page = await rpc("tuvio_audit_log_page", { p_limit: 50, p_offset: 0 });
        var rows = asArr(page && page.rows);
        box.innerHTML = rows.length ? '<div class="st-scroll"><table class="st-table"><thead><tr><th>' +
          esc(tt("When", "وقت")) + "</th><th>" + esc(tt("Action", "کارروائی")) + "</th><th>" +
          esc(tt("Actor / target", "کرنے والا / ہدف")) + "</th><th>" + esc(tt("Detail", "تفصیل")) + "</th></tr></thead><tbody>" +
          rows.map(function (x) {
            return "<tr><td>" + fmtDate(x.created_at) + "</td><td>" + esc(x.action || x.event || "") + "</td><td>" +
              esc(x.actor_id || x.user_id || "") + "<br><span class=\"fn-meta\">" + esc(x.target_id || x.entity_id || "") + "</span></td><td>" +
              esc(typeof x.detail === "string" ? x.detail : JSON.stringify(x.detail || x.metadata || {}).slice(0, 220)) + "</td></tr>";
          }).join("") + "</tbody></table></div>"
          : '<p class="fn-meta">' + esc(tt("No audit entries.", "کوئی آڈٹ اندراج نہیں۔")) + "</p>";
      } catch (e) { box.innerHTML = errHtml(e); }
    })();

    loadList(); renderRoles();
  }

  /* ================= /staff-accept ================= */
  async function mountAccept(el) {
    var token = new URLSearchParams(location.search).get("token") || "";
    if (!state().user) {
      el.innerHTML = style + '<div class="list-card"><h3>' + esc(tt("Accept staff invite", "اسٹاف دعوت قبول کریں")) + "</h3><p>" +
        esc(tt("Sign in or register with the exact email the invite was sent to, then open this invite link again. Use your own password — never share it.",
          "اسی ای میل سے سائن ان/رجسٹر کریں جس پر دعوت آئی، پھر یہ لنک دوبارہ کھولیں۔ اپنا پاس ورڈ استعمال کریں — کسی کو نہ دیں۔")) +
        '</p><p><a class="btn btn-primary" href="/login">' + esc(tt("Sign in", "سائن ان")) + '</a> <a class="btn" href="/register">' +
        esc(tt("Register", "رجسٹر")) + "</a></p></div>";
      return;
    }
    el.innerHTML = style + '<div class="list-card"><h3>' + esc(tt("Accept staff invite", "اسٹاف دعوت قبول کریں")) + "</h3>" +
      '<p>' + esc(tt("Signed in as ", "سائن ان: ") + ((state().user && state().user.email) || "")) + ". " +
      esc(tt("This invite link works only once and only for the invited email.", "یہ لنک صرف ایک بار اور صرف مدعو ای میل کے لیے چلتا ہے۔")) + "</p>" +
      (token ? '<button class="btn btn-primary" id="st-accept-btn">' + esc(tt("Accept invite", "دعوت قبول کریں")) + "</button>"
             : '<p class="note amber">' + esc(tt("No invite token in this link. Open the full link you were sent.", "اس لنک میں ٹوکن نہیں۔ مکمل لنک کھولیں جو بھیجا گیا تھا۔")) + "</p>") +
      '<div id="st-accept-out" aria-live="polite"></div></div>';
    var btn = el.querySelector("#st-accept-btn");
    if (btn) btn.addEventListener("click", async function () {
      btn.disabled = true;
      var out = el.querySelector("#st-accept-out");
      try {
        var res = await rpc("tuvio_staff_accept_invite", { p_token: token });
        permCache = null;
        var home = HOME[res.role] || "staff";
        out.innerHTML = '<p class="note">' + esc(tt("Welcome! Your staff role is ", "خوش آمدید! آپ کا اسٹاف کردار: ") +
          (ROLE_LABEL[res.role] || res.role) + " (" + esc(res.staff_id || "") + ").") + "</p>" +
          '<p><a class="btn btn-primary" href="/' + esc(home) + '">' + esc(tt("Go to my dashboard", "میرے ڈیش بورڈ پر جائیں")) + "</a></p>";
      } catch (e) { out.innerHTML = errHtml(e); btn.disabled = false; }
    });
  }

  /* ================= /ceo overview section ================= */
  function money(v) { return v == null ? "—" : "$" + Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 }); }
  async function ceoOverviewHtml(days) {
    var d = await rpc("tuvio_ceo_overview", { p_days: days }) || {};
    var reg = d.registrations || {}, users = d.users || {}, tutors = d.tutors || {},
        orgs = d.organisations || d.organizations || {}, courses = d.courses || {},
        fin = d.financial || {}, staff = d.staff || {};
    var card = function (label, val, sub) {
      return '<div class="st-card"><span>' + esc(label) + "</span><b>" + esc(val == null ? "—" : val) + "</b>" +
        (sub ? '<span>' + esc(sub) + "</span>" : "") + "</div>";
    };
    var daily = asArr(d.daily_activity);
    var max = Math.max(1, Math.max.apply(null, daily.map(function (x) {
      return (x.registrations || 0) + (x.logins || 0) + (x.bookings || 0) + (x.tickets || 0); }).concat([1])));
    var bars = daily.length ? '<div class="st-bars">' + daily.map(function (x) {
      var total = (x.registrations || 0) + (x.logins || 0) + (x.bookings || 0) + (x.tickets || 0);
      return '<div class="st-bar" style="height:' + Math.max(3, Math.round(total / max * 100)) + '%" title="' +
        esc((x.day || x.date || "") + " · reg " + (x.registrations || 0) + " · logins " + (x.logins || 0) +
            " · bookings " + (x.bookings || 0) + " · tickets " + (x.tickets || 0)) + '"></div>';
    }).join("") + "</div>" : "";
    var countries = users.by_country || {};
    var countryRows = Array.isArray(countries)
      ? countries.map(function (c) { return [c.country_code || c.country || "—", c.count || c.users || 0]; })
      : Object.keys(countries).map(function (k) { return [k, countries[k]]; });
    return "<h3>" + esc(tt("Business overview", "کاروباری جائزہ")) + " (" + esc(days) + " " + esc(tt("days", "دن")) + ")</h3>" +
      '<div class="st-grid">' +
      card(tt("Registrations (period)", "رجسٹریشن (مدت)"), reg.period_total ?? reg.period ?? reg.total_period, tt("total ", "کل ") + (reg.total ?? "—")) +
      card(tt("Active users", "فعال صارفین"), users.active, tt("suspended ", "معطل ") + (users.suspended ?? "—")) +
      card(tt("Logins (30d)", "لاگ ان (30 دن)"), users.logins_30d, tt("inactive ", "غیر فعال ") + (users.inactive ?? "—")) +
      card(tt("Tutors approved", "منظور اساتذہ"), tutors.approved, tt("pending ", "زیر التواء ") + (tutors.pending ?? "—")) +
      card(tt("Organisations", "تنظیمیں"), orgs.total ?? orgs.approved, tt("pending ", "زیر التواء ") + (orgs.pending ?? "—")) +
      card(tt("Courses", "کورسز"), courses.total ?? courses.published) +
      card(tt("Enrollments", "داخلے"), (d.enrollments || {}).period ?? (d.enrollments || {}).total) +
      card(tt("Bookings completed", "مکمل بکنگز"), (d.bookings || {}).completed, tt("cancelled ", "منسوخ ") + ((d.bookings || {}).cancelled ?? "—")) +
      card(tt("Staff", "اسٹاف"), staff.total ?? staff.active) +
      "</div>" + bars +
      (countryRows.length ? "<h4>" + esc(tt("Users by country", "ملک کے لحاظ سے صارفین")) + '</h4><p>' +
        countryRows.slice(0, 15).map(function (c) { return esc(c[0]) + ": <b>" + esc(c[1]) + "</b>"; }).join(" · ") + "</p>" : "") +
      "<h4>" + esc(tt("Financial overview", "مالی جائزہ")) + "</h4>" +
      '<p class="note amber">' + esc(tt("Payments are OFF. “Collected” = real succeeded charges only. Everything else below is record-only (invoices/listed prices), not money received.",
        "ادائیگیاں بند ہیں۔ ”وصول شدہ“ = صرف اصل کامیاب چارجز۔ باقی سب ریکارڈ ہے، وصول شدہ رقم نہیں۔")) + "</p>" +
      '<div class="st-grid">' +
      card(tt("Collected (succeeded)", "وصول شدہ"), money(fin.collected_succeeded)) +
      card(tt("Pending payments", "زیر التواء ادائیگیاں"), money(fin.pending_payments)) +
      card(tt("Commission collected", "وصول شدہ کمیشن"), money(fin.commission_succeeded), tt("pending ", "زیر التواء ") + money(fin.commission_pending)) +
      card(tt("Subscriptions collected", "وصول شدہ سبسکرپشن"), money(fin.subscription_collected)) +
      card(tt("Refunds", "ریفنڈ"), money(fin.refunds_succeeded ?? fin.refunds_total)) +
      card(tt("Payouts paid", "ادا شدہ پے آؤٹ"), money(fin.payouts_paid), tt("pending ", "زیر التواء ") + money(fin.payouts_pending)) +
      card(tt("Record-only invoices", "ریکارڈ انوائسز"), money(fin.record_only_revenue_invoices)) +
      card(tt("Course listed price (record-only)", "کورس درج قیمت (ریکارڈ)"), money(fin.course_listed_price_record_only)) +
      card(tt("Expenses (record-only)", "اخراجات (ریکارڈ)"), money(fin.expenses_record_only)) +
      "</div>" +
      (asArr(fin.net_monthly).length ? "<h4>" + esc(tt("Net by month (record)", "ماہانہ نیٹ (ریکارڈ)")) + '</h4><div class="st-scroll"><table class="st-table"><tbody>' +
        asArr(fin.net_monthly).map(function (m) {
          return "<tr><td>" + esc(m.month || m.period || "") + "</td><td>" + money(m.net ?? m.amount) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : "");
  }
  async function mountCeoExtra() {
    if (document.querySelector("#st-ceo-overview")) return;
    var main = document.querySelector("#fn-main") || document.querySelector("#main");
    if (!main || !state().user) return;
    if (!(role() === "ceo" || role() === "super_admin")) return;
    var box = document.createElement("section");
    box.className = "list-card"; box.id = "st-ceo-overview";
    box.innerHTML = style + '<div class="st-row" style="align-items:center"><span><b>' +
      esc(tt("CEO overview", "CEO جائزہ")) + '</b></span><span><button class="btn btn-sm" data-st-days="7">7d</button> ' +
      '<button class="btn btn-sm" data-st-days="30">30d</button> <button class="btn btn-sm" data-st-days="90">90d</button></span></div>' +
      '<div id="st-ceo-body">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div>";
    main.appendChild(box);
    var load = async function (days) {
      var body = box.querySelector("#st-ceo-body");
      body.innerHTML = esc(tt("Loading…", "لوڈ ہو رہا ہے…"));
      try { body.innerHTML = await ceoOverviewHtml(days); }
      catch (e) { body.innerHTML = errHtml(e); }
    };
    var staffBox = document.createElement("section");
    staffBox.className = "list-card"; staffBox.id = "st-ceo-staff";
    staffBox.innerHTML = style + "<h3>" + esc(tt("Staff & roles — assign Admin, Finance and all staff", "اسٹاف اور کردار — Admin، Finance اور تمام اسٹاف مقرر کریں")) + "</h3>" +
      '<p class="fn-meta">' + esc(tt("Every staff role is listed below. Create a person, choose the role, then tick the permissions to assign from the checklist.", "تمام اسٹاف کردار نیچے ہیں۔ بندہ بنائیں، کردار چنیں، پھر فہرست سے اجازتیں ٹک کر کے دیں۔")) + "</p>" +
      '<div class="st-row">' + ["admin", "finance", "hr", "support_manager", "content_moderator", "verification_officer", "super_admin"].map(function (x) {
        return '<a class="btn btn-sm" href="/staff?role=' + x + '">' + esc(tt("Create ", "بنائیں ") + ROLE_LABEL[x]) + "</a>";
      }).join("") + '<a class="btn btn-primary btn-sm" href="/staff">' + esc(tt("Manage all staff", "تمام اسٹاف سنبھالیں")) + '</a></div><div id="st-ceo-staff-body">' +
      esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div>";
    main.appendChild(staffBox);
    (async function () {
      var body = staffBox.querySelector("#st-ceo-staff-body");
      try {
        var data = await rpc("tuvio_staff_list", { p_limit: 100 });
        var staff = asArr(data && data.staff), pending = asArr(data && data.pending_invites);
        body.innerHTML = '<div class="st-grid">' + STAFF_ROLES.map(function (x) {
          var n = staff.filter(function (y) { return y.staff_role === x; }).length;
          return '<div class="st-card"><span>' + esc(ROLE_LABEL[x]) + "</span><b>" + n + "</b></div>";
        }).join("") + "</div>" +
        (staff.length ? '<div class="st-scroll"><table class="st-table"><thead><tr><th>' + esc(tt("Staff", "اسٹاف")) + "</th><th>" +
          esc(tt("Role", "کردار")) + "</th><th>" + esc(tt("Department", "شعبہ")) + "</th><th>" + esc(tt("Status", "حالت")) +
          "</th></tr></thead><tbody>" + staff.map(function (y) {
            return "<tr><td><b>" + esc(y.display_name || y.email || "") + '</b><br><span class="fn-meta">' + esc(y.email || "") +
              "</span></td><td>" + esc(ROLE_LABEL[y.staff_role] || y.staff_role) + "</td><td>" + esc(y.department || "—") +
              "</td><td>" + pill(y.status) + "</td></tr>";
          }).join("") + "</tbody></table></div>" : '<p class="fn-meta">' + esc(tt("No staff yet beyond the owner.", "مالک کے علاوہ ابھی کوئی اسٹاف نہیں۔")) + "</p>") +
        (pending.length ? '<p class="fn-meta">' + esc(tt("Pending invites: ", "زیر التواء دعوتیں: ")) +
          pending.map(function (y) { return esc(y.invited_email || y.email) + " (" + esc(ROLE_LABEL[y.role] || y.role) + ")"; }).join(" · ") + "</p>" : "");
      } catch (e) { body.innerHTML = errHtml(e); }
    })();
    box.querySelectorAll("[data-st-days]").forEach(function (b) {
      b.addEventListener("click", function () { load(Number(b.dataset.stDays)); });
    });
    load(30);
  }

  /* ================= /support-manager ================= */
  async function mountSupport(el) {
    if (needLogin(el)) return;
    if (!(role() === "support_manager" || role() === "admin" || role() === "super_admin" || await can("support.view")))
      return denied(el, tt("Support Manager", "سپورٹ مینیجر"));
    el.innerHTML = style + '<div id="st-msg" aria-live="polite"></div><div id="st-queue">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div>";
    var msg = function (h) { el.querySelector("#st-msg").innerHTML = h; };
    async function load() {
      var box = el.querySelector("#st-queue"), rows = null;
      try { rows = asArr(await rpc("tuvio_support_sla_queue", { p_limit: 100 })); }
      catch (e1) {
        try {
          var c = db();
          var res = await c.from("tuvio_support_tickets").select("*").order("created_at", { ascending: false }).limit(100);
          if (res.error) throw new Error(res.error.message);
          rows = res.data || [];
        } catch (e2) { box.innerHTML = errHtml(e2); return; }
      }
      var staff = [];
      try { var sl = await rpc("tuvio_staff_list", { p_limit: 100 }); staff = asArr(sl && sl.staff); } catch (e) {}
      box.innerHTML = rows.length ? rows.map(function (q) {
        var id = q.id || q.ticket_id;
        return '<div class="list-card"><h3>' + esc(q.subject || ("#" + (q.ticket_number || id))) + " " + pill(q.status) +
          " " + pill(q.priority || "normal") + (q.escalated ? " " + pill("ESCALATED") : "") + "</h3>" +
          '<p class="fn-meta">' + esc(q.kind || q.category || "") + " · " + fmtDate(q.created_at) +
          (q.assignee_name || q.assigned_to ? " · " + esc(tt("assigned: ", "تفویض: ") + (q.assignee_name || q.assigned_to)) : "") + "</p>" +
          "<p>" + esc(q.body || "") + "</p>" +
          '<div class="st-row"><label>' + esc(tt("Priority", "ترجیح")) + '<select data-sup-priority="' + esc(id) + '">' +
          ["low", "normal", "high", "urgent"].map(function (p) {
            return '<option value="' + p + '"' + (q.priority === p ? " selected" : "") + ">" + p + "</option>"; }).join("") + "</select></label>" +
          '<label>' + esc(tt("Assign to", "تفویض کریں")) + '<select data-sup-assign="' + esc(id) + '"><option value="">—</option>' +
          staff.map(function (s) { return '<option value="' + esc(s.user_id) + '">' + esc(s.display_name || s.email) + "</option>"; }).join("") +
          "</select></label>" +
          '<label>' + esc(tt("Status", "حالت")) + '<select data-sup-status="' + esc(id) + '"><option value="">' +
          esc(tt("Change…", "بدلیں…")) + '</option>' + ["open", "in_progress", "resolved", "closed"].map(function (s) {
            return '<option value="' + s + '">' + s + "</option>"; }).join("") + "</select></label></div>" +
          '<form class="st-form" data-sup-reply="' + esc(id) + '"><label>' + esc(tt("Reply / note to user", "جواب / نوٹ")) +
          '<textarea name="note" rows="2" required></textarea></label>' +
          '<div class="st-row"><button class="btn btn-primary btn-sm" type="submit">' + esc(tt("Send reply", "جواب بھیجیں")) + "</button>" +
          '<button class="btn btn-sm" type="button" data-sup-escalate="' + esc(id) + '">' + esc(tt("Escalate", "ایسکلیٹ کریں")) + "</button></div></form></div>";
      }).join("") : '<p class="note">' + esc(tt("No support tickets in the queue.", "قطار میں کوئی ٹکٹ نہیں۔")) + "</p>";
      box.querySelectorAll("[data-sup-priority]").forEach(function (sel) {
        sel.addEventListener("change", async function () {
          try { await rpc("tuvio_set_ticket_priority", { p_ticket_id: sel.dataset.supPriority, p_priority: sel.value });
            msg('<p class="note">' + esc(tt("Priority saved.", "ترجیح محفوظ ہو گئی۔")) + "</p>"); }
          catch (e) { msg(errHtml(e)); }
        });
      });
      box.querySelectorAll("[data-sup-assign]").forEach(function (sel) {
        sel.addEventListener("change", async function () {
          try {
            await rpc("tuvio_support_assign_ticket",
              { p_ticket_id: sel.dataset.supAssign, p_assignee: sel.value || null });
            msg('<p class="note">' + esc(tt("Assigned.", "تفویض ہو گیا۔")) + "</p>"); load();
          } catch (e) { msg(errHtml(e)); }
        });
      });
      box.querySelectorAll("[data-sup-status]").forEach(function (sel) {
        sel.addEventListener("change", async function () {
          if (!sel.value) return;
          var reason = null;
          if (sel.value === "resolved" || sel.value === "closed") {
            reason = window.prompt(tt("Reason (required):", "وجہ (لازمی):"));
            if (!reason || reason.trim().length < 3) { sel.value = ""; return; }
          }
          try {
            await rpc("tuvio_support_set_ticket_status",
              { p_ticket_id: sel.dataset.supStatus, p_status: sel.value, p_reason: reason });
            msg('<p class="note">' + esc(tt("Status saved.", "حالت محفوظ ہو گئی۔")) + "</p>"); load();
          } catch (e) { msg(errHtml(e)); }
        });
      });
      box.querySelectorAll("[data-sup-reply]").forEach(function (f) {
        f.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          try { await rpc("tuvio_respond_ticket", { p_ticket_id: f.dataset.supReply, p_note: f.note.value });
            msg('<p class="note">' + esc(tt("Reply sent.", "جواب بھیج دیا گیا۔")) + "</p>"); load(); }
          catch (e) { msg(errHtml(e)); }
        });
      });
      box.querySelectorAll("[data-sup-escalate]").forEach(function (b) {
        b.addEventListener("click", async function () {
          var reason = window.prompt(tt("Escalation reason:", "ایسکلیشن وجہ:")); if (!reason) return;
          try { await rpc("tuvio_escalate_ticket", { p_ticket_id: b.dataset.supEscalate, p_reason: reason });
            msg('<p class="note">' + esc(tt("Escalated.", "ایسکلیٹ ہو گیا۔")) + "</p>"); load(); }
          catch (e) { msg(errHtml(e)); }
        });
      });
    }
    load();
  }

  /* ================= /moderator ================= */
  async function mountModerator(el) {
    if (needLogin(el)) return;
    if (!(role() === "content_moderator" || role() === "admin" || role() === "super_admin" || await can("posts.view") || await can("reports.view")))
      return denied(el, tt("Moderator", "ماڈریٹر"));
    el.innerHTML = style + '<div id="st-msg" aria-live="polite"></div>' +
      '<div class="list-card"><h3>' + esc(tt("Moderation queue (reports, posts, courses)", "ماڈریشن قطار (رپورٹس، پوسٹس، کورسز)")) +
      '</h3><div class="st-row"><label>' + esc(tt("Kind", "قسم")) + '<select id="mod-kind"><option value="">' +
      esc(tt("All", "تمام")) + '</option><option value="report">report</option><option value="ticket">ticket</option></select></label>' +
      '<label><input type="checkbox" id="mod-closed"> ' + esc(tt("Include closed", "بند شامل کریں")) + "</label></div>" +
      '<div id="mod-queue">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div></div>" +
      '<div class="list-card"><h3>' + esc(tt("Recent posts", "حالیہ پوسٹس")) + '</h3><div id="mod-posts">' +
      esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div></div>";
    var msg = function (h) { el.querySelector("#st-msg").innerHTML = h; };
    async function load() {
      var box = el.querySelector("#mod-queue");
      try {
        var kind = el.querySelector("#mod-kind").value || null;
        var rows = asArr(await rpc("tuvio_moderation_queue",
          { p_limit: 100, p_case_kind: kind, p_include_closed: el.querySelector("#mod-closed").checked }));
        var staff = asArr(await rpc("tuvio_moderation_staff").catch(function () { return []; }));
        box.innerHTML = rows.length ? rows.map(function (c) {
          return '<div class="list-card"><h3>' + esc(c.title || c.subject || c.case_kind || "case") + " " + pill(c.case_kind) +
            " " + pill(c.status) + " " + pill(c.priority || "normal") + "</h3>" +
            '<p class="fn-meta">' + fmtDate(c.created_at) + (c.reason ? " · " + esc(c.reason) : "") + "</p>" +
            "<p>" + esc(c.body || c.detail || c.description || "") + "</p>" +
            '<div class="st-row"><label>' + esc(tt("Assign", "تفویض")) + '<select data-mod-assign data-kind="' + esc(c.case_kind) +
            '" data-id="' + esc(c.id) + '"><option value="">—</option>' + staff.map(function (s) {
              return '<option value="' + esc(s.user_id || s.id) + '">' + esc(s.display_name || s.email || s.user_id || s.id) + "</option>";
            }).join("") + "</select></label>" +
            '<label>' + esc(tt("Priority", "ترجیح")) + '<select data-mod-priority data-kind="' + esc(c.case_kind) + '" data-id="' + esc(c.id) + '">' +
            ["low", "normal", "high", "urgent"].map(function (p) {
              return '<option value="' + p + '"' + (c.priority === p ? " selected" : "") + ">" + p + "</option>"; }).join("") +
            "</select></label></div>" +
            '<form class="st-form" data-mod-resolve data-kind="' + esc(c.case_kind) + '" data-id="' + esc(c.id) + '">' +
            '<div class="st-row"><label>' + esc(tt("Outcome", "نتیجہ")) + '<select name="outcome">' +
            ["dismissed", "warned", "removed", "suspended", "resolved"].map(function (o) {
              return '<option value="' + o + '">' + o + "</option>"; }).join("") + "</select></label>" +
            '<label>' + esc(tt("Reason", "وجہ")) + '<input name="reason" required></label></div>' +
            '<div class="st-row"><button class="btn btn-primary btn-sm" type="submit">' + esc(tt("Resolve case", "کیس حل کریں")) + "</button>" +
            '<button class="btn btn-sm" type="button" data-mod-escalate data-kind="' + esc(c.case_kind) + '" data-id="' + esc(c.id) + '">' +
            esc(tt("Escalate", "ایسکلیٹ کریں")) + "</button></div></form></div>";
        }).join("") : '<p class="note">' + esc(tt("Queue is empty.", "قطار خالی ہے۔")) + "</p>";
        box.querySelectorAll("[data-mod-assign]").forEach(function (sel) {
          sel.addEventListener("change", async function () {
            try { await rpc("tuvio_assign_moderation", { p_case_kind: sel.dataset.kind, p_case_id: sel.dataset.id, p_assignee: sel.value || null });
              msg('<p class="note">' + esc(tt("Assignment saved.", "تفویض محفوظ ہو گئی۔")) + "</p>"); }
            catch (e) { msg(errHtml(e)); }
          });
        });
        box.querySelectorAll("[data-mod-priority]").forEach(function (sel) {
          sel.addEventListener("change", async function () {
            try { await rpc("tuvio_set_moderation_priority", { p_case_kind: sel.dataset.kind, p_case_id: sel.dataset.id, p_priority: sel.value });
              msg('<p class="note">' + esc(tt("Priority saved.", "ترجیح محفوظ ہو گئی۔")) + "</p>"); }
            catch (e) { msg(errHtml(e)); }
          });
        });
        box.querySelectorAll("[data-mod-resolve]").forEach(function (f) {
          f.addEventListener("submit", async function (ev) {
            ev.preventDefault();
            try { await rpc("tuvio_resolve_moderation", { p_case_kind: f.dataset.kind, p_case_id: f.dataset.id,
                p_outcome: f.outcome.value, p_reason: f.reason.value });
              msg('<p class="note">' + esc(tt("Case resolved.", "کیس حل ہو گیا۔")) + "</p>"); load(); }
            catch (e) { msg(errHtml(e)); }
          });
        });
        box.querySelectorAll("[data-mod-escalate]").forEach(function (b) {
          b.addEventListener("click", async function () {
            var reason = window.prompt(tt("Escalation reason:", "ایسکلیشن وجہ:")); if (!reason) return;
            try { await rpc("tuvio_escalate_moderation", { p_case_kind: b.dataset.kind, p_case_id: b.dataset.id, p_reason: reason });
              msg('<p class="note">' + esc(tt("Escalated.", "ایسکلیٹ ہو گیا۔")) + "</p>"); load(); }
            catch (e) { msg(errHtml(e)); }
          });
        });
      } catch (e) { box.innerHTML = errHtml(e); }
      try {
        var c = db();
        var res = await c.from("tuvio_posts").select("*").order("created_at", { ascending: false }).limit(30);
        if (res.error) throw new Error(res.error.message);
        el.querySelector("#mod-posts").innerHTML = (res.data || []).length
          ? '<div class="st-scroll"><table class="st-table"><tbody>' + res.data.map(function (p) {
              return "<tr><td><b>" + esc(p.title) + '</b><br><span class="fn-meta">' + fmtDate(p.created_at) + "</span></td><td>" +
                pill(p.status) + "</td></tr>"; }).join("") + "</tbody></table></div>"
          : '<p class="fn-meta">' + esc(tt("No posts.", "کوئی پوسٹ نہیں۔")) + "</p>";
      } catch (e) { el.querySelector("#mod-posts").innerHTML = errHtml(e); }
    }
    el.querySelector("#mod-kind").addEventListener("change", load);
    el.querySelector("#mod-closed").addEventListener("change", load);
    load();
  }

  /* ================= /verification ================= */
  async function mountVerification(el) {
    if (needLogin(el)) return;
    if (!(role() === "verification_officer" || role() === "admin" || role() === "super_admin" || await can("documents.view")))
      return denied(el, tt("Verification", "تصدیق"));
    el.innerHTML = style + '<div id="st-msg" aria-live="polite"></div><div id="ver-queue">' + esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</div>";
    var msg = function (h) { el.querySelector("#st-msg").innerHTML = h; };
    var groupOf = function (kind) {
      kind = String(kind || "").toLowerCase();
      if (/id|passport|identity|nic|cnic/.test(kind)) return tt("Identity documents", "شناختی دستاویزات");
      if (/qual|degree|certificate|ijaza|diploma/.test(kind)) return tt("Qualification documents", "قابلیت دستاویزات");
      if (/org|institute|company|registration|license|licence/.test(kind)) return tt("Organisation documents", "تنظیمی دستاویزات");
      return tt("Other documents", "دیگر دستاویزات");
    };
    async function load() {
      var box = el.querySelector("#ver-queue");
      try {
        var rows = asArr(await rpc("tuvio_documents_queue", { p_limit: 200 }));
        var groups = {};
        rows.forEach(function (d) { var g = groupOf(d.kind); (groups[g] = groups[g] || []).push(d); });
        box.innerHTML = rows.length ? Object.keys(groups).map(function (g) {
          return '<div class="list-card"><h3>' + esc(g) + " (" + groups[g].length + ")</h3>" + groups[g].map(function (d) {
            return '<div class="list-card"><h4>' + esc(d.kind || "document") + " " + pill(d.status) + "</h4>" +
              '<p class="fn-meta">' + esc(tt("User ", "صارف ") + (d.user_id || "")) + " · " + fmtDate(d.created_at) +
              (d.review_reason ? " · " + esc(d.review_reason) : "") + "</p>" +
              '<form class="st-form" data-ver-doc="' + esc(d.id) + '"><div class="st-row">' +
              '<label>' + esc(tt("Decision", "فیصلہ")) + '<select name="status">' +
              '<option value="approved">' + esc(tt("Approve", "منظور کریں")) + '</option>' +
              '<option value="rejected">' + esc(tt("Reject", "مسترد کریں")) + '</option>' +
              '<option value="changes_required">' + esc(tt("Request more evidence", "مزید ثبوت مانگیں")) + "</option></select></label>" +
              '<label>' + esc(tt("Reason (shown to user)", "وجہ (صارف کو دکھے گی)")) + '<input name="reason"></label></div>' +
              '<button class="btn btn-primary btn-sm" type="submit">' + esc(tt("Save decision", "فیصلہ محفوظ کریں")) + "</button></form></div>";
          }).join("") + "</div>";
        }).join("") : '<p class="note">' + esc(tt("No documents waiting.", "کوئی دستاویز زیر التواء نہیں۔")) + "</p>";
        box.querySelectorAll("[data-ver-doc]").forEach(function (f) {
          f.addEventListener("submit", async function (ev) {
            ev.preventDefault();
            if (f.status.value !== "approved" && !f.reason.value.trim()) {
              msg(errHtml(new Error(tt("A reason is required to reject or request evidence.", "مسترد/ثبوت کے لیے وجہ لازمی ہے۔")))); return;
            }
            try {
              await rpc("tuvio_document_decision",
                { p_document_id: f.dataset.verDoc, p_decision: f.status.value,
                  p_reason: f.reason.value.trim() || null });
              msg('<p class="note">' + esc(tt("Decision saved.", "فیصلہ محفوظ ہو گیا۔")) + "</p>"); load();
            } catch (e) { msg(errHtml(e)); }
          });
        });
      } catch (e) { box.innerHTML = errHtml(e); }
    }
    load();
  }

  /* ================= routing / nav ================= */
  var ROUTES = {
    "staff": [tt("Staff Management", "اسٹاف مینجمنٹ"),
      tt("Invite staff, set roles and permissions, suspend access, custom roles, security policy and audit log.",
         "اسٹاف کو دعوت دیں، کردار و اجازتیں مقرر کریں، رسائی معطل کریں، کسٹم کردار، سیکیورٹی پالیسی اور آڈٹ لاگ۔"), mountStaff],
    "staff-accept": [tt("Accept staff invite", "اسٹاف دعوت قبول کریں"),
      tt("Accept your staff invite with your own account.", "اپنے اکاؤنٹ سے اسٹاف دعوت قبول کریں۔"), mountAccept],
    "support-manager": [tt("Support Manager", "سپورٹ مینیجر"),
      tt("Support tickets queue: assign, priority, status and replies.", "سپورٹ ٹکٹ قطار: تفویض، ترجیح، حالت اور جوابات۔"), mountSupport],
    "moderator": [tt("Moderator", "ماڈریٹر"),
      tt("Reports, posts and courses moderation queue.", "رپورٹس، پوسٹس اور کورسز ماڈریشن قطار۔"), mountModerator],
    "verification": [tt("Verification", "تصدیق"),
      tt("Identity, qualification and organisation documents queue.", "شناخت، قابلیت اور تنظیم دستاویزات قطار۔"), mountVerification]
  };
  if (typeof PAGES !== "undefined") {
    Object.keys(ROUTES).forEach(function (name) {
      if (!PAGES[name]) PAGES[name] = function () {
        return (typeof pageHead === "function" ? pageHead(ROUTES[name][0], ROUTES[name][0], ROUTES[name][1]) : "") +
          '<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">' +
          esc(tt("Loading…", "لوڈ ہو رہا ہے…")) + "</p></div></div></section>";
      };
    });
  }

  var NAV = [
    ["staff", tt("Staff Management", "اسٹاف مینجمنٹ"), ["ceo", "super_admin", "admin"], "staff.view"],
    ["support-manager", tt("Support Manager", "سپورٹ مینیجر"), ["support_manager", "admin", "super_admin"], "support.view"],
    ["moderator", tt("Moderator", "ماڈریٹر"), ["content_moderator", "admin", "super_admin"], "posts.view"],
    ["verification", tt("Verification", "تصدیق"), ["verification_officer", "admin", "super_admin"], "documents.view"]
  ];
  var navBusy = false;
  async function tick() {
    if (navBusy || !state().user) return;
    navBusy = true;
    try {
      await state().ready;
      if (!state().user) return;
      var r = role(), perms = await myPerms();
      var allowed = NAV.filter(function (n) {
        return n[2].indexOf(r) >= 0 || perms.indexOf(n[3]) >= 0;
      });
      if (!allowed.length) return;
      [".side nav", "#drawer-links"].forEach(function (sel) {
        var nav = document.querySelector(sel); if (!nav) return;
        allowed.forEach(function (n) {
          if (nav.querySelector('a[href="/' + n[0] + '"]')) return; /* dedupe */
          var a = document.createElement("a");
          a.href = "/" + n[0]; a.textContent = n[1]; a.dataset.staffNav = "1";
          nav.appendChild(a);
        });
      });
      /* dedupe any pre-existing duplicate nav links (same href twice) */
      document.querySelectorAll(".side nav, #drawer-links").forEach(function (nav) {
        var seen = {};
        nav.querySelectorAll("a[href]").forEach(function (a) {
          var h = a.getAttribute("href");
          if (seen[h]) a.remove(); else seen[h] = 1;
        });
      });
    } catch (e) { /* nav is best-effort */ }
    navBusy = false;
  }

  /* Staff landing: new staff roles fall through core dashRoute to
     learner/overview — intercept once per session when they land there. */
  var landed = false;
  async function staffLanding(page) {
    if (landed || !state().user) return;
    var home = HOME[role()];
    if (!home || ["ceo", "super_admin", "admin", "tutor", "institute"].indexOf(role()) >= 0) return;
    if (page !== "learner/overview" && page !== "dashboard" && page !== "home") return;
    if (sessionStorage.getItem("cmt-staff-landed")) return;
    landed = true;
    try { sessionStorage.setItem("cmt-staff-landed", "1"); } catch (e) {}
    location.replace("/" + home);
  }

  var origAfter = window.TuvioFunctional && window.TuvioFunctional.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__staffWrapped) {
    window.TuvioFunctional.__staffWrapped = true;
    window.TuvioFunctional.afterRender = async function (page) {
      await origAfter(page);
      tick();
      staffLanding(page);
      /* The new CEO portal (ceo-portal.js) owns /ceo entirely; the old
         overview/staff boxes are no longer injected beside it. */
      if (!ROUTES[page]) return;
      var el = document.querySelector("#fn-main"); if (!el) return;
      await ensureSession();
      try { await ROUTES[page][2](el); } catch (e) { el.innerHTML = errHtml(e); }
    };
  }
  var debounce = null;
  new MutationObserver(function () {
    clearTimeout(debounce); debounce = setTimeout(tick, 200);
  }).observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 400); setTimeout(tick, 1500);

  var start = typeof route === "function" ? route().page : "";
  if (ROUTES[start] && typeof render === "function") render(false);
  window.CMTStaff = { routes: Object.keys(ROUTES) };
})();
