"use strict";
/* ChooseMyTutor CEO Portal (2026-12-20) — standalone last script.
   Activates ONLY on /ceo and /ceo/* : waits for the existing app to load,
   then replaces #main content with the CEO portal. No other route is
   touched. Backend: tuvio_ceo_* RPCs (server RPC/RLS + MFA is the real
   gate; refusals are shown as-is, no privileged data is fetched or shown
   before sign-in + CEO/Super-Admin role is confirmed).
   Supabase client: window.TuvioAPI.browserClient() (same pattern as
   staff.js), falling back to a client built from TUVIO_CONFIG which
   shares the persisted session in localStorage.
   Labels are English for now — i18n for this portal is incomplete.
   Action verbs sent to RPCs (backend must accept these):
     tuvio_ceo_user_action: suspend | restore | approve | reject |
       blue_tick_grant | blue_tick_remove | edit (p_reason = JSON {name,country})
     tuvio_ceo_document_decide: approve | reject | resubmit            */
(function () {
  if (window.__cmtCeoPortalLoaded) return;
  window.__cmtCeoPortalLoaded = true;

  /* ---------------- route guard ---------------- */
  function isCeoRoute() {
    var p = location.pathname.replace(/\/+$/, "") || "/";
    return p === "/ceo" || p.indexOf("/ceo/") === 0;
  }
  if (!isCeoRoute()) return;

  /* ---------------- utils ---------------- */
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var asArr = function (v) { return Array.isArray(v) ? v : (v == null ? [] : [v]); };
  var isObj = function (v) { return v && typeof v === "object" && !Array.isArray(v); };
  function pick(o, keys) {
    if (!isObj(o)) return undefined;
    for (var i = 0; i < keys.length; i++) if (o[keys[i]] != null) return o[keys[i]];
    return undefined;
  }
  function fmtDate(v) {
    if (!v) return "—";
    var d = new Date(v);
    return isNaN(d) ? String(v) : d.toLocaleString();
  }
  function fmtVal(v) {
    if (v == null || v === "") return "—";
    if (typeof v === "boolean") return v ? "Yes" : "No";
    if (typeof v === "number") return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    if (Array.isArray(v)) return v.map(fmtVal).join(", ") || "—";
    if (typeof v === "object") return JSON.stringify(v);
    var s = String(v);
    if (/^\d{4}-\d{2}-\d{2}[T ]/.test(s)) return fmtDate(s);
    return s;
  }
  function money(v) {
    return v == null || v === "" ? "—" : "$" + Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  function label(k) {
    return String(k).replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  /* First array found under any of `keys` (top level or one level deep),
     else every array-valued section of the object as {name, rows}. */
  function findRows(data, keys) {
    if (Array.isArray(data)) return data;
    if (!isObj(data)) return [];
    for (var i = 0; i < keys.length; i++) if (Array.isArray(data[keys[i]])) return data[keys[i]];
    var names = Object.keys(data);
    for (var j = 0; j < names.length; j++) {
      if (isObj(data[names[j]])) {
        for (var k = 0; k < keys.length; k++)
          if (Array.isArray(data[names[j]][keys[k]])) return data[names[j]][keys[k]];
      }
    }
    return [];
  }
  function arraySections(data) {
    if (Array.isArray(data)) return [{ name: "Records", rows: data }];
    if (!isObj(data)) return [];
    var out = [];
    Object.keys(data).forEach(function (k) {
      if (Array.isArray(data[k]) && data[k].length) out.push({ name: label(k), rows: data[k] });
      else if (isObj(data[k])) Object.keys(data[k]).forEach(function (k2) {
        if (Array.isArray(data[k][k2]) && data[k][k2].length)
          out.push({ name: label(k) + " — " + label(k2), rows: data[k][k2] });
      });
    });
    return out;
  }
  /* Numeric leaves of summary-like objects, for stat cards. */
  function statLeaves(data, max) {
    var out = [], seen = {};
    function walk(o, prefix, depth) {
      if (!isObj(o) || depth > 2 || out.length >= (max || 12)) return;
      Object.keys(o).forEach(function (k) {
        var v = o[k], name = prefix ? prefix + " " + k : k;
        if (typeof v === "number" && !seen[name]) { seen[name] = 1; out.push({ label: label(name), value: v, key: k }); }
        else if (isObj(v) && /summary|total|count|stat|overview|financial|finance/i.test(k)) walk(v, k, depth + 1);
      });
    }
    walk(data, "", 0);
    return out;
  }

  /* ---------------- supabase ---------------- */
  function client() {
    try {
      if (window.TuvioAPI && window.TuvioAPI.browserClient) {
        var c = window.TuvioAPI.browserClient();
        if (c) return c;
      }
    } catch (e) { /* fall through */ }
    try {
      if (window.__cmtSb) return window.__cmtSb;
      var cfg = window.TUVIO_CONFIG;
      if (window.supabase && cfg && cfg.supabaseUrl && cfg.supabaseAnonKey) {
        window.__cmtSb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        return window.__cmtSb;
      }
    } catch (e) { /* not configured */ }
    return null;
  }
  async function rpc(name, args) {
    var c = client();
    if (!c) throw new Error("Site is not configured yet.");
    var r = await c.rpc(name, args || {});
    if (r && r.error) throw new Error(r.error.message || "Request failed");
    return r ? r.data : null;
  }
  function isMfaError(e) {
    return /mfa|aal2|authenticator|two.factor|2fa/i.test(String(e && e.message || e || ""));
  }

  /* ---------------- sections ---------------- */
  var SECTIONS = [
    ["dashboard", "Dashboard"],
    ["approvals", "Approvals & Verification"],
    ["students", "Students"],
    ["teachers", "Teachers"],
    ["academies", "Academies"],
    ["companies", "Companies"],
    ["staff", "Staff & Permissions"],
    ["requirements", "Student Requirements"],
    ["courses", "Courses"],
    ["classes", "Classes & Bookings"],
    ["finance", "Finance"],
    ["support", "Live Support"],
    ["complaints", "Complaints & Disputes"],
    ["suspensions", "Suspensions & Appeals"],
    ["marketing", "Marketing & Ads"],
    ["reports", "Reports & Analytics"],
    ["audit", "Audit Logs"],
    ["settings", "Platform Settings"]
  ];
  var USER_KIND = { students: "student", teachers: "teacher", academies: "academy", companies: "company" };
  var KIND_FALLBACKS = {
    student: ["students", "learner"], teacher: ["tutor", "teachers", "tutors"],
    academy: ["academies", "institute", "institutes"], company: ["companies", "organisation", "organization"]
  };

  var S = {
    section: "dashboard", days: 30, user: null, profile: null, role: "",
    viewAs: null, /* {session, userId, name} while read-only view-as is on */
    notifications: [], currentRows: [], busy: false
  };
  function sectionFromPath() {
    var slug = location.pathname.replace(/^\/ceo\/?/, "").replace(/\/+$/, "").split("/")[0];
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i][0] === slug) return slug;
    return "dashboard";
  }

  /* ---------------- styles (inherit Orbital dark/light vars) ---------------- */
  var CSS = "<style>" +
    "#cp-root{--cp-line:var(--border,rgba(140,170,255,.32));--cp-surface:var(--surface,rgba(16,24,56,.78));" +
    "--cp-ink:var(--ink,inherit);--cp-muted:var(--muted,#a9baf0);--cp-accent:var(--orb-accent,#6ee7ff);" +
    "--cp-on-accent:var(--orb-on-accent,#03222e);--cp-amber:var(--orb-amber,#ffb86b);color:var(--cp-ink);max-width:1440px;margin:0 auto;padding:14px}" +
    ".cp-layout{display:grid;grid-template-columns:248px 1fr;gap:16px;align-items:start}" +
    ".cp-side{border:1px solid var(--cp-line);border-radius:16px;background:var(--cp-surface);padding:10px;position:sticky;top:12px}" +
    ".cp-side h2{font-size:1rem;margin:4px 8px 10px}.cp-side .cp-sub{margin:0 8px 10px;font-size:.8rem;color:var(--cp-muted)}" +
    ".cp-nav{display:flex;flex-direction:column;gap:2px}" +
    ".cp-nav button{text-align:start;background:none;border:0;color:inherit;padding:9px 10px;border-radius:10px;cursor:pointer;font:inherit;font-size:.93rem}" +
    ".cp-nav button:hover{background:rgba(140,170,255,.14)}" +
    ".cp-nav button[aria-current=page]{background:var(--cp-accent);color:var(--cp-on-accent);font-weight:700}" +
    ".cp-burger{display:none;width:100%;margin-bottom:8px}" +
    ".cp-main{min-width:0}.cp-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px}" +
    ".cp-top h1{font-size:1.45rem;margin:0}.cp-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}" +
    ".cp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:12px;margin:12px 0}" +
    ".cp-card{border:1px solid var(--cp-line);border-radius:14px;padding:14px;background:var(--cp-surface);text-align:start;color:inherit;font:inherit}" +
    "button.cp-card{cursor:pointer;width:100%}button.cp-card:hover{border-color:var(--cp-accent)}" +
    ".cp-card b{font-size:1.55rem;display:block;line-height:1.15}.cp-card span{color:var(--cp-muted);font-size:.85rem}" +
    ".cp-panel{border:1px solid var(--cp-line);border-radius:14px;padding:14px;background:var(--cp-surface);margin:12px 0}" +
    ".cp-panel h3{margin:0 0 10px}.cp-muted{color:var(--cp-muted)}.cp-small{font-size:.85rem}" +
    ".cp-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cp-row>*{flex:1 1 150px}.cp-row .cp-narrow{flex:0 1 auto}" +
    ".cp-input,.cp-select,.cp-textarea{padding:10px;border-radius:10px;border:1px solid var(--cp-line);background:transparent;color:inherit;width:100%;box-sizing:border-box;font:inherit}" +
    ".cp-select option{color:#111}.cp-textarea{font-family:monospace;font-size:.85rem;min-height:74px}" +
    ".cp-btn{padding:9px 16px;border-radius:999px;border:1px solid var(--cp-line);background:transparent;color:inherit;cursor:pointer;font:inherit;font-weight:600}" +
    ".cp-btn:hover{border-color:var(--cp-accent)}.cp-btn[disabled]{opacity:.5;cursor:not-allowed}" +
    ".cp-btn-primary{background:var(--cp-accent);color:var(--cp-on-accent);border-color:transparent}" +
    ".cp-btn-danger{border-color:var(--orb-error,#ffa4b0);color:var(--orb-error,#ffa4b0)}" +
    ".cp-btn-sm{padding:5px 11px;font-size:.85rem}" +
    ".cp-scroll{overflow-x:auto}.cp-table{width:100%;border-collapse:collapse;font-size:.92rem}" +
    ".cp-table th,.cp-table td{text-align:start;padding:8px;border-bottom:1px solid var(--cp-line);vertical-align:top;max-width:340px;word-break:break-word}" +
    ".cp-pill{display:inline-block;padding:2px 10px;border:1px solid var(--cp-line);border-radius:999px;font-size:.8rem;white-space:nowrap}" +
    ".cp-note{border:1px solid var(--cp-amber);border-radius:12px;padding:12px;margin:12px 0}" +
    ".cp-banner{position:sticky;top:0;z-index:60;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;" +
    "background:var(--cp-amber);color:#231400;border-radius:12px;padding:10px 14px;margin-bottom:12px;font-weight:700}" +
    ".cp-banner .cp-btn{border-color:#231400;color:#231400}" +
    ".cp-overlay{position:fixed;inset:0;background:rgba(2,6,20,.66);z-index:200;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 12px}" +
    ".cp-modal{background:var(--orb-glass-strong,#0a1028);color:var(--cp-ink);border:1px solid var(--cp-line);border-radius:16px;" +
    "max-width:760px;width:100%;padding:18px;box-sizing:border-box}.cp-modal h3{margin:0 0 12px}" +
    ".cp-kv{display:grid;grid-template-columns:minmax(130px,220px) 1fr;gap:6px 14px}.cp-kv dt{color:var(--cp-muted)}.cp-kv dd{margin:0;word-break:break-word}" +
    ".cp-msg{margin:10px 0}.cp-msg:empty{display:none}" +
    ".cp-chart{width:100%;height:auto;display:block}.cp-chart text{fill:var(--cp-muted);font-size:11px}" +
    "@media(max-width:860px){.cp-layout{grid-template-columns:1fr}.cp-side{position:static}" +
    ".cp-burger{display:block}.cp-nav{display:none}.cp-side.cp-open .cp-nav{display:flex}" +
    ".cp-kv{grid-template-columns:1fr}.cp-table th,.cp-table td{padding:6px;font-size:.88rem}}" +
    "@media print{header,footer,.cp-side,.cp-tools,.cp-burger,.cp-banner,.wa-float,#bottom-nav-root{display:none!important}" +
    "#cp-root{max-width:none}.cp-layout{grid-template-columns:1fr}.cp-panel,.cp-card{break-inside:avoid}}" +
    "</style>";

  /* ---------------- shell ---------------- */
  function root() { return document.getElementById("cp-root"); }
  function bodyEl() { return document.getElementById("cp-body"); }
  function msg(html) { var m = document.getElementById("cp-msg"); if (m) m.innerHTML = html || ""; }
  function okMsg(t) { msg('<p class="cp-note" role="status">' + esc(t) + "</p>"); }
  function errMsg(e) {
    if (isMfaError(e)) { renderMfa(e); return; }
    msg('<p class="cp-note" role="alert">' + esc(e && e.message ? e.message : String(e)) + "</p>");
  }
  function shellHtml(inner) {
    return CSS + '<div id="cp-viewas"></div><div class="cp-layout">' +
      '<div class="cp-side" id="cp-side"><button class="cp-btn cp-burger" id="cp-burger" aria-expanded="false">☰ CEO menu</button>' +
      "<h2>CEO Portal</h2><p class=\"cp-sub\">ChooseMyTutor control room</p>" +
      '<div class="cp-nav" role="navigation" aria-label="CEO portal">' +
      SECTIONS.map(function (s) {
        return '<button type="button" data-cp-section="' + s[0] + '"' +
          (S.section === s[0] ? ' aria-current="page"' : "") + ">" + esc(s[1]) + "</button>";
      }).join("") + "</div>" +
      '<p class="cp-sub" style="margin-top:12px">Labels are English for now; portal translations are incomplete.</p></div>' +
      '<div class="cp-main"><div id="cp-msg" class="cp-msg" aria-live="polite"></div>' +
      '<div id="cp-body">' + inner + "</div></div></div>" +
      '<div id="cp-modal-root"></div>';
  }
  function paintShell(inner) {
    var main = document.getElementById("main");
    if (!main) return false;
    main.innerHTML = '<div id="cp-root">' + shellHtml(inner) + "</div>";
    bindShell();
    paintViewAs();
    return true;
  }
  function bindShell() {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-section]").forEach(function (b) {
      b.addEventListener("click", function () { go(b.dataset.cpSection); });
    });
    var burger = document.getElementById("cp-burger");
    if (burger) burger.addEventListener("click", function () {
      var side = document.getElementById("cp-side");
      var open = side.classList.toggle("cp-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  function markNav() {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-section]").forEach(function (b) {
      if (b.dataset.cpSection === S.section) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    var side = document.getElementById("cp-side");
    if (side) side.classList.remove("cp-open");
  }
  function go(section) {
    S.section = section;
    var path = section === "dashboard" ? "/ceo" : "/ceo/" + section;
    if (location.pathname !== path) { try { history.pushState({ cp: section }, "", path); } catch (e) {} }
    markNav();
    loadSection();
  }
  function topBar(title, toolsHtml) {
    return '<div class="cp-top"><h1>' + esc(title) + '</h1><div class="cp-tools">' +
      (toolsHtml || "") +
      '<button class="cp-btn cp-btn-sm" id="cp-bell" type="button">Notifications' +
      (S.notifications.length ? " (" + S.notifications.length + ")" : "") + "</button>" +
      '<button class="cp-btn cp-btn-sm" id="cp-refresh" type="button">Refresh</button></div></div>' +
      '<div id="cp-notif"></div>';
  }
  function bindTopBar() {
    var bell = document.getElementById("cp-bell");
    if (bell) bell.addEventListener("click", toggleNotifications);
    var ref = document.getElementById("cp-refresh");
    if (ref) ref.addEventListener("click", loadSection);
  }
  async function toggleNotifications() {
    var box = document.getElementById("cp-notif"); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="cp-panel">Loading notifications…</div>';
    try {
      var data = await rpc("tuvio_ceo_notifications");
      S.notifications = findRows(data, ["notifications", "items", "alerts", "rows"]);
      box.innerHTML = '<div class="cp-panel"><h3>Notifications</h3>' +
        (S.notifications.length ? genericTable(S.notifications) : '<p class="cp-muted">No notifications.</p>') + "</div>";
      var b = document.getElementById("cp-bell");
      if (b) b.textContent = "Notifications" + (S.notifications.length ? " (" + S.notifications.length + ")" : "");
    } catch (e) { box.innerHTML = ""; errMsg(e); }
  }
  function exportTools(name) {
    return '<button class="cp-btn cp-btn-sm" type="button" data-cp-csv="' + esc(name) + '">Export CSV</button>' +
      '<button class="cp-btn cp-btn-sm" type="button" data-cp-print="1">Print / PDF</button>';
  }
  function bindExports(rows, name) {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-csv]").forEach(function (b) {
      b.addEventListener("click", function () { downloadCsv(name || b.dataset.cpCsv, rows); });
    });
    r.querySelectorAll("[data-cp-print]").forEach(function (b) {
      b.addEventListener("click", function () { window.print(); });
    });
  }
  function downloadCsv(name, rows) {
    rows = asArr(rows);
    var cols = [];
    rows.forEach(function (row) {
      if (isObj(row)) Object.keys(row).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); });
    });
    if (!cols.length) cols = ["value"];
    var q = function (v) {
      var s = v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var csv = cols.map(q).join(",") + "\n" + rows.map(function (row) {
      return cols.map(function (c) { return q(isObj(row) ? row[c] : row); }).join(",");
    }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "ceo-" + String(name || "export").replace(/[^a-z0-9-]+/gi, "-") + "-" +
      new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------------- generic table / detail ---------------- */
  var HIDE_COLS = /^(id|user_id|profile_id|auth_id|password|token|secret)$/i;
  var FIRST_COLS = ["display_name", "full_name", "name", "title", "subject", "email", "reference",
    "ticket_number", "complaint_number", "status", "role", "kind", "country", "country_code",
    "created_at", "updated_at", "amount", "total"];
  function columnsFor(rows, max) {
    var cols = [];
    rows.forEach(function (row) {
      if (isObj(row)) Object.keys(row).forEach(function (k) {
        if (!HIDE_COLS.test(k) && cols.indexOf(k) < 0) cols.push(k);
      });
    });
    cols.sort(function (a, b) {
      var ia = FIRST_COLS.indexOf(a), ib = FIRST_COLS.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return cols.slice(0, max || 8);
  }
  function genericTable(rows, opts) {
    opts = opts || {};
    rows = asArr(rows);
    if (!rows.length) return '<p class="cp-muted">' + esc(opts.empty || "No records.") + "</p>";
    if (!isObj(rows[0])) {
      return '<div class="cp-scroll"><table class="cp-table"><tbody>' + rows.map(function (r) {
        return "<tr><td>" + esc(fmtVal(r)) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    }
    var cols = columnsFor(rows, opts.maxCols);
    return '<div class="cp-scroll"><table class="cp-table"><thead><tr>' +
      cols.map(function (c) { return "<th>" + esc(label(c)) + "</th>"; }).join("") +
      (opts.actions ? "<th>Actions</th>" : "") + "</tr></thead><tbody>" +
      rows.map(function (row, i) {
        return "<tr>" + cols.map(function (c) {
          var v = row[c];
          if (/status|state|decision/i.test(c) && v != null && typeof v !== "object")
            return '<td><span class="cp-pill">' + esc(fmtVal(v)) + "</span></td>";
          if (/amount|price|fee|total|revenue|commission|payout|refund|balance/i.test(c) && typeof v === "number")
            return "<td>" + esc(money(v)) + "</td>";
          return "<td>" + esc(fmtVal(v)) + "</td>";
        }).join("") + (opts.actions ? '<td><div class="cp-row">' + opts.actions(row, i) + "</div></td>" : "") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function kvHtml(obj) {
    if (!isObj(obj)) return "<p>" + esc(fmtVal(obj)) + "</p>";
    return '<dl class="cp-kv">' + Object.keys(obj).filter(function (k) {
      return !Array.isArray(obj[k]) && !isObj(obj[k]);
    }).map(function (k) {
      return "<dt>" + esc(label(k)) + "</dt><dd>" + esc(fmtVal(obj[k])) + "</dd>";
    }).join("") + "</dl>";
  }
  function sectionsHtml(data, skipNames) {
    var secs = arraySections(data).filter(function (s) {
      return !skipNames || skipNames.indexOf(s.name) < 0;
    });
    return secs.map(function (s) {
      return '<div class="cp-panel"><h3>' + esc(s.name) + ' <span class="cp-muted cp-small">(' +
        s.rows.length + ")</span></h3>" + genericTable(s.rows) + "</div>";
    }).join("");
  }
  function statCards(data, linkFor) {
    var stats = statLeaves(data, 12);
    if (!stats.length) return "";
    return '<div class="cp-grid">' + stats.map(function (s) {
      var target = linkFor && linkFor(s);
      var inner = "<span>" + esc(s.label) + "</span><b>" +
        esc(/amount|revenue|commission|payout|refund|collected|pending|balance/i.test(s.label) ? money(s.value) : fmtVal(s.value)) + "</b>";
      return target
        ? '<button type="button" class="cp-card" data-cp-goto="' + esc(target) + '">' + inner + "</button>"
        : '<div class="cp-card">' + inner + "</div>";
    }).join("") + "</div>";
  }
  function bindGoto() {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-goto]").forEach(function (b) {
      b.addEventListener("click", function () { go(b.dataset.cpGoto); });
    });
  }

  /* ---------------- modal ---------------- */
  function openModal(title, html) {
    var host = document.getElementById("cp-modal-root"); if (!host) return null;
    host.innerHTML = '<div class="cp-overlay" id="cp-overlay"><div class="cp-modal" role="dialog" aria-modal="true" aria-label="' +
      esc(title) + '"><div class="cp-row" style="justify-content:space-between"><h3 class="cp-narrow">' + esc(title) +
      '</h3><button class="cp-btn cp-btn-sm cp-narrow" id="cp-modal-close" type="button">Close</button></div>' +
      '<div id="cp-modal-body">' + html + "</div></div></div>";
    var close = function () { host.innerHTML = ""; document.removeEventListener("keydown", onKey); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    document.getElementById("cp-modal-close").addEventListener("click", close);
    document.getElementById("cp-overlay").addEventListener("click", function (e) {
      if (e.target.id === "cp-overlay") close();
    });
    return { body: document.getElementById("cp-modal-body"), close: close };
  }
  /* Reason prompt modal; resolves to the reason string or null if cancelled. */
  function askReason(title, hint, requireReason) {
    return new Promise(function (resolve) {
      var m = openModal(title,
        (hint ? '<p class="cp-muted">' + esc(hint) + "</p>" : "") +
        '<label>Reason' + (requireReason ? " (required, recorded in audit log)" : " (optional)") +
        '<textarea class="cp-textarea" id="cp-reason" style="font-family:inherit"></textarea></label>' +
        '<p id="cp-reason-err" class="cp-muted"></p>' +
        '<div class="cp-row" style="margin-top:12px"><button class="cp-btn cp-btn-primary" id="cp-reason-ok" type="button">Confirm</button>' +
        '<button class="cp-btn" id="cp-reason-cancel" type="button">Cancel</button></div>');
      if (!m) { resolve(null); return; }
      document.getElementById("cp-reason-cancel").addEventListener("click", function () { m.close(); resolve(null); });
      document.getElementById("cp-reason-ok").addEventListener("click", function () {
        var v = document.getElementById("cp-reason").value.trim();
        if (requireReason && !v) {
          document.getElementById("cp-reason-err").textContent = "Please write a reason first.";
          return;
        }
        m.close(); resolve(v);
      });
      var ta = document.getElementById("cp-reason"); if (ta) ta.focus();
    });
  }
  function guardViewAs() {
    if (!S.viewAs) return false;
    errMsg(new Error("View-as is read-only. Exit view-as before making changes."));
    return true;
  }

  /* ---------------- auth gates (no data before these pass) ---------------- */
  function renderSignIn() {
    paintShell('<div class="cp-panel"><h3>Please sign in</h3>' +
      "<p>This is the CEO area. Sign in with the CEO account to continue. " +
      "No portal data is shown before sign-in.</p>" +
      '<p><a class="cp-btn cp-btn-primary" href="/login">Sign in</a></p></div>');
  }
  function renderDenied(role) {
    paintShell('<div class="cp-panel"><h3>No access</h3>' +
      "<p>Your account" + (role ? " (" + esc(label(role)) + ")" : "") +
      " does not have CEO portal access. Only the CEO (and Super Admin) can open this area.</p>" +
      '<p><a class="cp-btn" href="/dashboard">Go to my dashboard</a></p></div>');
  }
  function renderMfa(e) {
    var b = bodyEl(); if (!b) return;
    b.innerHTML = '<div class="cp-panel"><h3>Authenticator (MFA) required</h3>' +
      "<p>CEO approvals and portal data stay locked until an authenticator app is " +
      "enrolled and verified for this account. This is a security rule — nothing is broken.</p>" +
      (e ? '<p class="cp-muted cp-small">' + esc(e.message || String(e)) + "</p>" : "") +
      "<p><strong>Next step:</strong> open Settings, enrol the authenticator, enter the " +
      "6-digit code, then come back here and press Refresh.</p>" +
      '<p><a class="cp-btn cp-btn-primary" href="/settings">Open Settings to enrol authenticator</a> ' +
      '<button class="cp-btn" id="cp-mfa-retry" type="button">I have verified — Refresh</button></p></div>';
    var r = document.getElementById("cp-mfa-retry");
    if (r) r.addEventListener("click", loadSection);
  }
  async function checkAuth() {
    var c = client();
    if (!c) { renderSignIn(); return false; }
    /* Let the existing app finish restoring its session first. */
    try {
      var st = window.TuvioFunctional && window.TuvioFunctional.state;
      if (st && st.ready) await Promise.race([st.ready, new Promise(function (r) { setTimeout(r, 5000); })]);
    } catch (e) { /* continue with direct session check */ }
    var user = null;
    try {
      var s = await c.auth.getSession();
      user = s && s.data && s.data.session && s.data.session.user;
    } catch (e) { user = null; }
    if (!user) {
      var st2 = window.TuvioFunctional && window.TuvioFunctional.state;
      user = (st2 && st2.user) || null;
    }
    if (!user) { renderSignIn(); return false; }
    S.user = user;
    var profile = (window.TuvioFunctional && window.TuvioFunctional.state &&
      window.TuvioFunctional.state.profile) || null;
    if (!profile || !profile.role) {
      try {
        var q = await c.from("tuvio_profiles").select("id,role,display_name,email")
          .eq("id", user.id).maybeSingle();
        if (q && q.data) profile = q.data;
      } catch (e) { profile = null; }
    }
    S.profile = profile;
    S.role = (profile && profile.role) || "";
    if (S.role !== "ceo" && S.role !== "super_admin") { renderDenied(S.role); return false; }
    return true;
  }

  /* ---------------- view-as (read-only) ---------------- */
  function paintViewAs() {
    var host = document.getElementById("cp-viewas"); if (!host) return;
    if (!S.viewAs) { host.innerHTML = ""; return; }
    host.innerHTML = '<div class="cp-banner" role="alert"><span>Viewing as ' +
      esc(S.viewAs.name || S.viewAs.userId) + " — read-only. Changes are disabled.</span>" +
      '<button class="cp-btn cp-btn-sm" id="cp-viewas-exit" type="button">Exit view-as</button></div>';
    document.getElementById("cp-viewas-exit").addEventListener("click", exitViewAs);
  }
  async function startViewAs(row) {
    if (S.viewAs) { errMsg(new Error("Exit the current view-as session first.")); return; }
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    var reason = await askReason("View as " + name,
      "You will see a read-only summary of this account. The session and reason are recorded in the audit log.", true);
    if (reason == null) return;
    try {
      var res = await rpc("tuvio_ceo_view_as_start", { p_user_id: uid, p_reason: reason });
      var session = isObj(res) ? pick(res, ["session", "session_id", "id", "view_as_session"]) : res;
      S.viewAs = { session: session, userId: uid, name: name };
      paintViewAs();
      okMsg("View-as started for " + name + " (read-only).");
      await showUserDetail(row, true);
    } catch (e) { errMsg(e); }
  }
  async function exitViewAs() {
    if (!S.viewAs) return;
    var session = S.viewAs.session;
    S.viewAs = null; paintViewAs();
    try {
      if (session != null) await rpc("tuvio_ceo_view_as_end", { p_session: session });
      okMsg("View-as ended.");
    } catch (e) { errMsg(e); }
  }

  /* ---------------- dashboard ---------------- */
  function chartSvg(series) {
    var pts = series.map(function (x) {
      if (typeof x === "number") return { v: x, t: "" };
      var v = pick(x, ["total", "count", "value", "registrations", "users", "bookings", "amount"]);
      if (v == null) { /* sum numeric fields except ids */
        v = 0; Object.keys(x).forEach(function (k) {
          if (typeof x[k] === "number" && !/id|year/i.test(k)) v += x[k];
        });
      }
      return { v: Number(v) || 0, t: String(pick(x, ["day", "date", "label", "month"]) || "") };
    });
    if (!pts.length) return "";
    var W = 720, H = 190, pad = 28;
    var max = Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([1]));
    var bw = (W - pad * 2) / pts.length;
    var bars = pts.map(function (p, i) {
      var h = Math.max(2, (H - pad * 2) * p.v / max);
      return '<rect x="' + (pad + i * bw + 1).toFixed(1) + '" y="' + (H - pad - h).toFixed(1) +
        '" width="' + Math.max(2, bw - 2).toFixed(1) + '" height="' + h.toFixed(1) +
        '" rx="3" fill="var(--cp-accent)"><title>' + esc(p.t + " · " + p.v) + "</title></rect>";
    }).join("");
    var line = pts.map(function (p, i) {
      return (pad + i * bw + bw / 2).toFixed(1) + "," + (H - pad - (H - pad * 2) * p.v / max).toFixed(1);
    }).join(" ");
    return '<svg class="cp-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Activity chart">' +
      bars + '<polyline points="' + line + '" fill="none" stroke="var(--cp-amber)" stroke-width="2.5"/>' +
      '<text x="' + pad + '" y="16">peak ' + esc(max) + "</text>" +
      '<text x="' + pad + '" y="' + (H - 6) + '">' + esc(pts[0].t) + "</text>" +
      '<text x="' + (W - pad) + '" y="' + (H - 6) + '" text-anchor="end">' + esc(pts[pts.length - 1].t) + "</text></svg>";
  }
  var CARD_LINKS = [
    [/student|learner/i, "students"], [/teacher|tutor/i, "teachers"],
    [/academ|institute/i, "academies"], [/compan|organisation|organization/i, "companies"],
    [/approval|pending.*(document|verification)|document/i, "approvals"],
    [/requirement|job/i, "requirements"], [/course/i, "courses"],
    [/booking|class|enrol/i, "classes"], [/ticket|support/i, "support"],
    [/complaint|dispute/i, "complaints"], [/suspend/i, "suspensions"],
    [/staff/i, "staff"], [/revenue|commission|payout|refund|collected|payment|finance/i, "finance"],
    [/ad|marketing|campaign/i, "marketing"]
  ];
  function cardLink(s) {
    for (var i = 0; i < CARD_LINKS.length; i++)
      if (CARD_LINKS[i][0].test(s.label)) return CARD_LINKS[i][1];
    return null;
  }
  async function loadDashboard() {
    var b = bodyEl();
    b.innerHTML = topBar("Dashboard",
      '<label class="cp-small">Period <select class="cp-select" id="cp-days" style="width:auto;display:inline-block">' +
      [7, 30, 90, 365].map(function (d) {
        return '<option value="' + d + '"' + (S.days === d ? " selected" : "") + ">Last " + d + " days</option>";
      }).join("") + "</select></label>" + exportTools("dashboard")) +
      '<div id="cp-dash"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    document.getElementById("cp-days").addEventListener("change", function (e) {
      S.days = Number(e.target.value); loadDashboard();
    });
    var data;
    try { data = await rpc("tuvio_ceo_portal_overview", { p_days: S.days }); }
    catch (e) { document.getElementById("cp-dash").innerHTML = ""; errMsg(e); return; }
    data = data || {};
    /* Notifications power the urgent list too (best effort). */
    try {
      var nd = await rpc("tuvio_ceo_notifications");
      S.notifications = findRows(nd, ["notifications", "items", "alerts", "rows"]);
    } catch (e) { if (isMfaError(e)) { renderMfa(e); return; } }
    var urgent = findRows(data, ["urgent", "alerts", "attention", "needs_attention"]);
    var recent = findRows(data, ["recent", "recent_activity", "activity", "latest", "recent_users"]);
    var series = findRows(data, ["daily", "daily_activity", "series", "trend", "by_day", "registrations_by_day"]);
    var html = "";
    if (S.profile) html += '<p class="cp-muted">Signed in as ' +
      esc(S.profile.display_name || S.profile.email || S.user.email || "") +
      " (" + esc(label(S.role)) + ") · last " + S.days + " days. Click a card to open that section.</p>";
    html += statCards(data, cardLink) ||
      '<p class="cp-muted">No headline numbers returned yet.</p>';
    if (series.length) html += '<div class="cp-panel"><h3>Activity</h3>' + chartSvg(series) + "</div>";
    html += '<div class="cp-panel"><h3>Urgent — needs attention</h3>' +
      (urgent.length ? genericTable(urgent)
        : S.notifications.length ? genericTable(S.notifications.slice(0, 10))
        : '<p class="cp-muted">Nothing urgent right now.</p>') + "</div>";
    html += '<div class="cp-panel"><h3>Recent activity</h3>' +
      (recent.length ? genericTable(recent) : '<p class="cp-muted">No recent activity returned.</p>') + "</div>";
    html += sectionsHtml(data, ["Urgent", "Alerts", "Recent", "Recent Activity", "Activity",
      "Daily", "Daily Activity", "Series", "Trend", "By Day", "Notifications"]);
    document.getElementById("cp-dash").innerHTML = html;
    bindGoto();
    var bell = document.getElementById("cp-bell");
    if (bell) bell.textContent = "Notifications" + (S.notifications.length ? " (" + S.notifications.length + ")" : "");
    bindExports(recent.length ? recent : urgent, "dashboard");
  }

  /* ---------------- users (students/teachers/academies/companies) ---------------- */
  async function fetchUsers(kind, search, status, country) {
    var kinds = [kind].concat(KIND_FALLBACKS[kind] || []);
    var lastErr = null;
    for (var i = 0; i < kinds.length; i++) {
      try {
        var data = await rpc("tuvio_ceo_users", {
          p_kind: kinds[i], p_search: search || null,
          p_status: status || null, p_country: country || null
        });
        return findRows(data, ["users", "rows", "items", "results", "people", "accounts"]);
      } catch (e) {
        lastErr = e;
        /* Only retry another kind spelling for a kind-validation error. */
        if (!/kind|type|invalid|check constraint|enum/i.test(e.message || "")) throw e;
      }
    }
    throw lastErr;
  }
  function userActions(row, i) {
    var dis = S.viewAs ? " disabled" : "";
    var btn = function (act, txt, cls) {
      return '<button type="button" class="cp-btn cp-btn-sm ' + (cls || "") + '" data-cp-user="' +
        act + '" data-idx="' + i + '"' + dis + ">" + txt + "</button>";
    };
    var status = String(row.status || row.account_status || "").toLowerCase();
    var tick = row.blue_tick || row.is_blue_tick || row.verified_blue_tick;
    return btn("view", "View") +
      (status === "suspended" || status === "banned" ? btn("restore", "Restore")
        : btn("suspend", "Suspend", "cp-btn-danger")) +
      (status === "pending" ? btn("approve", "Approve") + btn("reject", "Reject", "cp-btn-danger") : "") +
      btn(tick ? "blue_tick_remove" : "blue_tick_grant", tick ? "Remove blue tick" : "Blue tick") +
      btn("view_as", "View as") + btn("password_reset", "Password reset");
  }
  async function loadUsers(section) {
    var kind = USER_KIND[section];
    var title = SECTIONS.filter(function (s) { return s[0] === section; })[0][1];
    var b = bodyEl();
    b.innerHTML = topBar(title, exportTools(section)) +
      '<div class="cp-panel"><div class="cp-row">' +
      '<span><label class="cp-small">Search name / email / ID<input class="cp-input" id="cp-q" type="search" placeholder="Search…"></label></span>' +
      '<span><label class="cp-small">Status<select class="cp-select" id="cp-status">' +
      '<option value="">All statuses</option><option>active</option><option>pending</option>' +
      "<option>approved</option><option>suspended</option><option>rejected</option></select></label></span>" +
      '<span><label class="cp-small">Country<input class="cp-input" id="cp-country" placeholder="e.g. PK, GB, US"></label></span>' +
      '<span class="cp-narrow"><button class="cp-btn cp-btn-primary" id="cp-apply" type="button">Apply</button></span>' +
      '</div></div><div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">Loading…</p>';
      try {
        var rows = await fetchUsers(kind,
          document.getElementById("cp-q").value.trim(),
          document.getElementById("cp-status").value,
          document.getElementById("cp-country").value.trim());
        S.currentRows = rows;
        list.innerHTML = '<div class="cp-panel"><h3>' + esc(title) +
          ' <span class="cp-muted cp-small">(' + rows.length + ")</span></h3>" +
          genericTable(rows, { actions: userActions, empty: "No " + title.toLowerCase() + " match." }) + "</div>";
        bindUserActions(rows, run);
        bindExports(rows, section);
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    document.getElementById("cp-apply").addEventListener("click", run);
    var debounce = null;
    document.getElementById("cp-q").addEventListener("input", function () {
      clearTimeout(debounce); debounce = setTimeout(run, 450);
    });
    ["cp-status"].forEach(function (id) {
      document.getElementById(id).addEventListener("change", run);
    });
    run();
  }
  function bindUserActions(rows, reload) {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-user]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        handleUserAction(btn.dataset.cpUser, rows[Number(btn.dataset.idx)], reload);
      });
    });
  }
  async function handleUserAction(action, row, reload) {
    if (!row) return;
    if (action === "view") { showUserDetail(row, false); return; }
    if (guardViewAs()) return;
    if (action === "view_as") { startViewAs(row); return; }
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    if (action === "password_reset") {
      if (!row.email) { errMsg(new Error("No email on this record — cannot send a reset link.")); return; }
      var reason = await askReason("Send password reset to " + name,
        "A reset link will be emailed to " + row.email + ". You never see or set their password. The request is audit-logged.", true);
      if (reason == null) return;
      try {
        await rpc("tuvio_ceo_password_reset_log", { p_user_id: uid, p_reason: reason });
        var c = client();
        var res = await c.auth.resetPasswordForEmail(row.email,
          { redirectTo: location.origin + "/login" });
        if (res && res.error) throw new Error(res.error.message);
        okMsg("Password reset email sent to " + row.email + ".");
      } catch (e) { errMsg(e); }
      return;
    }
    var titles = {
      suspend: "Suspend " + name, restore: "Restore " + name,
      approve: "Approve " + name, reject: "Reject " + name,
      blue_tick_grant: "Give blue tick to " + name,
      blue_tick_remove: "Remove blue tick from " + name
    };
    var hints = {
      suspend: "They will lose access until restored.",
      blue_tick_grant: "Blue tick is completely free and means identity/qualification verified by Admin/Super Admin/CEO.",
      blue_tick_remove: "The verified blue tick will be removed."
    };
    var reason2 = await askReason(titles[action] || action, hints[action] || "",
      action === "suspend" || action === "reject");
    if (reason2 == null) return;
    try {
      await rpc("tuvio_ceo_user_action", { p_user_id: uid, p_action: action, p_reason: reason2 || null });
      okMsg("Done: " + (titles[action] || action) + ".");
      if (reload) reload();
    } catch (e) { errMsg(e); }
  }
  async function showUserDetail(row, readOnly) {
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    var m = openModal((readOnly ? "Viewing as (read-only): " : "") + name,
      '<p class="cp-muted">Loading full record…</p>');
    if (!m) return;
    var detail = row;
    try {
      var data = await rpc("tuvio_ceo_user_detail", { p_user_id: uid });
      detail = isObj(data) ? (pick(data, ["user", "profile", "detail", "account"]) || data) : row;
      if (isObj(data) && detail !== data) detail = Object.assign({}, detail, {});
      var extra = isObj(data) ? data : {};
      m.body.innerHTML =
        (readOnly ? '<p class="cp-note">Read-only view-as summary. No changes can be made here.</p>' : "") +
        kvHtml(detail) +
        sectionsHtml(extra, []) +
        (readOnly ? "" :
          '<div class="cp-panel"><h3>Edit basic details</h3><div class="cp-row">' +
          '<span><label class="cp-small">Name<input class="cp-input" id="cp-edit-name" value="' +
          esc(detail.display_name || detail.full_name || detail.name || "") + '"></label></span>' +
          '<span><label class="cp-small">Country<input class="cp-input" id="cp-edit-country" value="' +
          esc(detail.country || detail.country_code || "") + '"></label></span>' +
          '<span class="cp-narrow"><button class="cp-btn cp-btn-primary" id="cp-edit-save" type="button">Save edit</button></span>' +
          "</div><p class=\"cp-muted cp-small\">Saved through the CEO user-action RPC and audit-logged.</p></div>" +
          '<div class="cp-row">' + userActions(Object.assign({}, row, detail), 0) + "</div>");
      if (!readOnly) {
        m.body.querySelectorAll("[data-cp-user]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (btn.dataset.cpUser === "view") return;
            m.close();
            handleUserAction(btn.dataset.cpUser, Object.assign({}, row, detail), loadSection);
          });
        });
        var save = document.getElementById("cp-edit-save");
        if (save) save.addEventListener("click", async function () {
          if (guardViewAs()) return;
          save.disabled = true;
          try {
            await rpc("tuvio_ceo_user_action", {
              p_user_id: uid, p_action: "edit",
              p_reason: JSON.stringify({
                name: document.getElementById("cp-edit-name").value.trim(),
                country: document.getElementById("cp-edit-country").value.trim()
              })
            });
            m.close(); okMsg("Details updated for " + name + "."); loadSection();
          } catch (e) { save.disabled = false; errMsg(e); }
        });
      }
    } catch (e) {
      m.body.innerHTML = kvHtml(row);
      errMsg(e);
    }
  }

  /* ---------------- approvals & verification ---------------- */
  async function loadApprovals() {
    var b = bodyEl();
    b.innerHTML = topBar("Approvals & Verification", exportTools("approvals")) +
      '<p class="cp-muted">Documents and providers waiting for a decision. ' +
      "Approve, reject, or ask for resubmission — every decision needs a reason and is audit-logged. " +
      "Blue tick is free; verification is by Admin/Super Admin/CEO only.</p>" +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">Loading…</p>';
      try {
        var data = await rpc("tuvio_ceo_approvals");
        var rows = findRows(data, ["documents", "pending_documents", "approvals", "queue", "items", "rows", "providers"]);
        var extraHtml = "";
        if (!rows.length) {
          /* Existing provider queue as a fallback display. */
          try {
            var q = await rpc("tuvio_ceo_provider_approval_queue");
            rows = findRows(q, ["providers", "queue", "items", "rows", "pending"]);
            if (rows.length) extraHtml = '<p class="cp-muted cp-small">Showing the provider approval queue.</p>';
          } catch (e) { if (isMfaError(e)) throw e; }
        }
        S.currentRows = rows;
        list.innerHTML = extraHtml + statCards(data) +
          '<div class="cp-panel"><h3>Waiting for decision <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" +
          genericTable(rows, {
            empty: "Nothing waiting for approval.",
            actions: function (row, i) {
              var dis = S.viewAs ? " disabled" : "";
              return ["approved", "rejected", "changes_required"].map(function (d) {
                return '<button type="button" class="cp-btn cp-btn-sm' +
                  (d === "reject" ? " cp-btn-danger" : d === "approve" ? " cp-btn-primary" : "") +
                  '" data-cp-doc="' + d + '" data-idx="' + i + '"' + dis + ">" +
                  (d === "changes_required" ? "Ask resubmit" : label(d)) + "</button>";
              }).join("");
            }
          }) + "</div>" + sectionsHtml(data, ["Documents", "Pending Documents", "Approvals", "Queue", "Items", "Rows", "Providers"]);
        list.querySelectorAll("[data-cp-doc]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            if (guardViewAs()) return;
            var row = rows[Number(btn.dataset.idx)];
            var decision = btn.dataset.cpDoc;
            var docId = row.document_id || row.id || row.document;
            var who = row.display_name || row.full_name || row.name || row.email ||
              row.document_type || row.type || docId;
            var reason = await askReason(label(decision) + " — " + who,
              decision === "changes_required" ? "They will be asked to upload this document again." : "",
              decision !== "approve");
            if (reason == null) return;
            try {
              await rpc("tuvio_ceo_document_decide", {
                p_document: docId, p_decision: decision, p_reason: reason || null
              });
              okMsg("Decision saved: " + decision + " for " + who + ".");
              run();
            } catch (e) { errMsg(e); }
          });
        });
        bindExports(rows, "approvals");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- staff & permissions ---------------- */
  async function loadStaff() {
    var b = bodyEl();
    b.innerHTML = topBar("Staff & Permissions", exportTools("staff")) +
      '<p class="cp-muted">Create staff, tick permissions and manage roles in ' +
      '<a href="/staff">Staff Management</a>. Assign and track staff tasks below.</p>' +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var staffData = await rpc("tuvio_staff_list", { p_limit: 100 });
        var staff = findRows(staffData, ["staff", "rows", "items"]);
        var invites = findRows(staffData, ["pending_invites", "invites"]);
        var tasks = [];
        try {
          var td = await rpc("tuvio_ceo_staff_tasks_list");
          tasks = findRows(td, ["tasks", "items", "rows"]);
        } catch (e) { if (isMfaError(e)) throw e; }
        S.currentRows = staff;
        var assignees = staff.map(function (s) {
          var id = s.id || s.user_id || s.profile_id || s.email;
          return '<option value="' + esc(id) + '">' +
            esc((s.display_name || s.email || id) + " (" + label(s.staff_role || s.role || "staff") + ")") + "</option>";
        }).join("");
        list.innerHTML =
          '<div class="cp-panel"><h3>Staff <span class="cp-muted cp-small">(' + staff.length + ")</span></h3>" +
          genericTable(staff, { empty: "No staff yet beyond the owner." }) +
          (invites.length ? "<h3 style=\"margin-top:14px\">Pending invites</h3>" + genericTable(invites) : "") +
          '<p style="margin-top:12px"><a class="cp-btn cp-btn-primary" href="/staff">Manage staff &amp; permissions</a></p></div>' +
          '<div class="cp-panel"><h3>Assign a task</h3><div class="cp-row">' +
          '<span><label class="cp-small">Assignee<select class="cp-select" id="cp-task-assignee">' +
          (assignees || '<option value="">No staff to assign yet</option>') + "</select></label></span>" +
          '<span><label class="cp-small">Title<input class="cp-input" id="cp-task-title" placeholder="Task title"></label></span>' +
          "</div><label class=\"cp-small\">Detail<textarea class=\"cp-textarea\" id=\"cp-task-detail\" style=\"font-family:inherit\" placeholder=\"What needs doing?\"></textarea></label>" +
          '<p><button class="cp-btn cp-btn-primary" id="cp-task-create" type="button"' +
          (S.viewAs || !staff.length ? " disabled" : "") + ">Create task</button></p></div>" +
          '<div class="cp-panel"><h3>Staff tasks <span class="cp-muted cp-small">(' + tasks.length + ")</span></h3>" +
          genericTable(tasks, { empty: "No staff tasks yet." }) + "</div>";
        var create = document.getElementById("cp-task-create");
        if (create) create.addEventListener("click", async function () {
          if (guardViewAs()) return;
          var title = document.getElementById("cp-task-title").value.trim();
          if (!title) { errMsg(new Error("Write a task title first.")); return; }
          create.disabled = true;
          try {
            await rpc("tuvio_ceo_staff_task_create", {
              p_assignee: document.getElementById("cp-task-assignee").value,
              p_title: title,
              p_detail: document.getElementById("cp-task-detail").value.trim() || null
            });
            okMsg("Task created."); run();
          } catch (e) { create.disabled = false; errMsg(e); }
        });
        bindExports(staff, "staff");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- generic RPC sections ---------------- */
  var GENERIC = {
    support: { title: "Live Support", rpc: "tuvio_ceo_support",
      keys: ["tickets", "support", "items", "rows", "queue"],
      note: "Support tickets queue. Ticket replies and assignment live in Support Manager (/support-manager)." },
    complaints: { title: "Complaints & Disputes", rpc: "tuvio_ceo_complaints",
      keys: ["complaints", "disputes", "items", "rows"],
      note: "Complaints and disputes. Complaint numbers start at 101; acknowledgement target 24–48 hours." },
    finance: { title: "Finance", rpc: "tuvio_ceo_finance",
      keys: ["transactions", "payments", "invoices", "payouts", "items", "rows"],
      note: "Payments are OFF until Stripe verification and final approval. Only succeeded charges count as collected; listed prices and invoices are record-only, not money received. Teacher sets own fee; platform commission is 15%." },
    marketing: { title: "Marketing & Ads", rpc: "tuvio_ceo_marketing",
      keys: ["campaigns", "ads", "items", "rows", "channels"],
      note: "Marketing and advertising overview." },
    reports: { title: "Reports & Analytics", rpc: "tuvio_ceo_reports", days: true,
      keys: ["rows", "items", "report", "breakdown"],
      note: "Platform reports for the selected period. Export CSV or Print / PDF for sharing." }
  };
  async function loadGeneric(section) {
    var cfg = GENERIC[section];
    var b = bodyEl();
    b.innerHTML = topBar(cfg.title,
      (cfg.days ? '<label class="cp-small">Period <select class="cp-select" id="cp-days" style="width:auto;display:inline-block">' +
        [7, 30, 90, 365].map(function (d) {
          return '<option value="' + d + '"' + (S.days === d ? " selected" : "") + ">Last " + d + " days</option>";
        }).join("") + "</select></label>" : "") + exportTools(section)) +
      '<p class="cp-muted">' + esc(cfg.note) + '</p><div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var daysSel = document.getElementById("cp-days");
    if (daysSel) daysSel.addEventListener("change", function (e) {
      S.days = Number(e.target.value); loadGeneric(section);
    });
    try {
      var data = await rpc(cfg.rpc, cfg.days ? { p_days: S.days } : {});
      data = data || {};
      var rows = findRows(data, cfg.keys);
      S.currentRows = rows;
      var series = findRows(data, ["daily", "daily_activity", "series", "trend", "by_day", "by_month", "monthly"]);
      document.getElementById("cp-list").innerHTML =
        statCards(data, cardLink) +
        (series.length ? '<div class="cp-panel"><h3>Trend</h3>' + chartSvg(series) + "</div>" : "") +
        (rows.length ? '<div class="cp-panel"><h3>Records <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" + genericTable(rows) + "</div>" : "") +
        sectionsHtml(data, []) ||
        '<p class="cp-muted">No records returned yet.</p>';
      bindGoto();
      bindExports(rows.length ? rows : statLeaves(data, 50), section);
    } catch (e) {
      var list = document.getElementById("cp-list"); if (list) list.innerHTML = "";
      errMsg(e);
    }
  }

  /* Requirements / courses / classes have no dedicated CEO RPC yet:
     surface the matching slices of reports + overview, honestly. */
  var DERIVED = {
    requirements: { title: "Student Requirements",
      keys: ["requirements", "student_requirements", "jobs", "posts", "open_requirements"],
      note: "Student requirements posted on the platform (from reports/overview data)." },
    courses: { title: "Courses", keys: ["courses", "published_courses", "course_list"],
      note: "Courses listed by teachers and institutes (from reports/overview data)." },
    classes: { title: "Classes & Bookings",
      keys: ["bookings", "classes", "enrollments", "lessons", "sessions"],
      note: "Classes, bookings and enrollments (from reports/overview data)." }
  };
  async function loadDerived(section) {
    var cfg = DERIVED[section];
    var b = bodyEl();
    b.innerHTML = topBar(cfg.title, exportTools(section)) +
      '<p class="cp-muted">' + esc(cfg.note) + '</p><div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    try {
      var rows = [], data = null;
      try {
        data = await rpc("tuvio_ceo_reports", { p_days: S.days });
        rows = findRows(data, cfg.keys);
      } catch (e) { if (isMfaError(e)) throw e; }
      if (!rows.length) {
        data = await rpc("tuvio_ceo_portal_overview", { p_days: S.days });
        rows = findRows(data, cfg.keys);
      }
      S.currentRows = rows;
      document.getElementById("cp-list").innerHTML =
        statCards(data, cardLink) +
        '<div class="cp-panel"><h3>' + esc(cfg.title) +
        ' <span class="cp-muted cp-small">(' + rows.length + ")</span></h3>" +
        genericTable(rows, { empty: "No " + cfg.title.toLowerCase() + " rows returned yet — counts above are from the overview." }) +
        "</div>";
      bindGoto();
      bindExports(rows, section);
    } catch (e) {
      var list = document.getElementById("cp-list"); if (list) list.innerHTML = "";
      errMsg(e);
    }
  }

  /* ---------------- suspensions & appeals ---------------- */
  async function loadSuspensions() {
    var b = bodyEl();
    b.innerHTML = topBar("Suspensions & Appeals", exportTools("suspensions")) +
      '<p class="cp-muted">Suspended accounts across all kinds, plus appeals from complaints data. ' +
      "Restore reinstates access and is audit-logged.</p>" +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var kinds = ["student", "teacher", "academy", "company"];
        var all = [];
        for (var i = 0; i < kinds.length; i++) {
          try {
            var rows = await fetchUsers(kinds[i], "", "suspended", "");
            rows.forEach(function (r) { all.push(Object.assign({ kind: kinds[i] }, r)); });
          } catch (e) { if (isMfaError(e)) throw e; }
        }
        var appeals = [];
        try {
          var cd = await rpc("tuvio_ceo_complaints");
          appeals = findRows(cd, ["appeals", "suspension_appeals", "suspensions"]);
        } catch (e) { if (isMfaError(e)) throw e; }
        S.currentRows = all;
        list.innerHTML =
          '<div class="cp-panel"><h3>Suspended accounts <span class="cp-muted cp-small">(' +
          all.length + ")</span></h3>" +
          genericTable(all, { actions: userActions, empty: "No suspended accounts." }) + "</div>" +
          '<div class="cp-panel"><h3>Appeals <span class="cp-muted cp-small">(' + appeals.length + ")</span></h3>" +
          genericTable(appeals, { empty: "No appeals returned." }) + "</div>";
        bindUserActions(all, run);
        bindExports(all, "suspensions");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- audit logs ---------------- */
  async function loadAudit() {
    var b = bodyEl();
    b.innerHTML = topBar("Audit Logs",
      '<label class="cp-small">Show <select class="cp-select" id="cp-limit" style="width:auto;display:inline-block">' +
      [50, 100, 250, 500].map(function (n) {
        return '<option value="' + n + '"' + (n === 100 ? " selected" : "") + ">" + n + "</option>";
      }).join("") + "</select></label>" + exportTools("audit-logs")) +
      '<p class="cp-muted">Immutable record of staff and CEO actions, including view-as sessions and password-reset requests.</p>' +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">Loading…</p>';
      try {
        var data = await rpc("tuvio_ceo_audit_list",
          { p_limit: Number(document.getElementById("cp-limit").value) });
        var rows = findRows(data, ["logs", "audit", "entries", "items", "rows"]);
        S.currentRows = rows;
        list.innerHTML = '<div class="cp-panel"><h3>Audit entries <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" +
          genericTable(rows, { maxCols: 9, empty: "No audit entries returned." }) + "</div>";
        bindExports(rows, "audit-logs");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    document.getElementById("cp-limit").addEventListener("change", run);
    run();
  }

  /* ---------------- platform settings ---------------- */
  function settingRows(data) {
    var rows = findRows(data, ["settings", "items", "rows"]);
    if (rows.length) return rows;
    if (isObj(data)) {
      var src = isObj(data.settings) ? data.settings : data;
      return Object.keys(src).filter(function (k) {
        return !Array.isArray(src[k]);
      }).map(function (k) { return { key: k, value: src[k] }; });
    }
    return [];
  }
  async function loadSettings() {
    var b = bodyEl();
    b.innerHTML = topBar("Platform Settings", exportTools("settings")) +
      '<p class="cp-muted">Grouped platform settings. Values are JSON — edit carefully, ' +
      "then Save. Every save is audit-logged. Money/pricing changes should be confirmed before saving.</p>" +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var data = await rpc("tuvio_ceo_settings_list");
        var rows = settingRows(data);
        S.currentRows = rows;
        if (!rows.length) {
          list.innerHTML = '<div class="cp-panel"><p class="cp-muted">No settings returned yet.</p></div>';
          return;
        }
        var groups = {};
        rows.forEach(function (r, i) {
          var key = String(r.key || r.name || r.setting_key || ("setting_" + i));
          var group = r.group || r.category || r.section ||
            (key.indexOf(".") > 0 ? key.split(".")[0] : key.split("_")[0]);
          (groups[group] = groups[group] || []).push({ row: r, key: key, idx: i });
        });
        list.innerHTML = Object.keys(groups).sort().map(function (g) {
          return '<div class="cp-panel"><h3>' + esc(label(g)) + "</h3>" +
            groups[g].map(function (item) {
              var v = pick(item.row, ["value", "setting_value", "val"]);
              var text = typeof v === "string" ? v : JSON.stringify(v, null, 2);
              return '<div style="margin-bottom:14px"><label class="cp-small"><strong>' + esc(item.key) + "</strong>" +
                (item.row.description ? ' <span class="cp-muted">— ' + esc(item.row.description) + "</span>" : "") +
                '<textarea class="cp-textarea" id="cp-setting-' + item.idx + '">' + esc(text == null ? "" : text) +
                '</textarea></label><p><button class="cp-btn cp-btn-primary cp-btn-sm" type="button" data-cp-save-setting="' +
                item.idx + '" data-key="' + esc(item.key) + '"' + (S.viewAs ? " disabled" : "") +
                ">Save " + esc(item.key) + "</button></p></div>";
            }).join("") + "</div>";
        }).join("");
        list.querySelectorAll("[data-cp-save-setting]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            if (guardViewAs()) return;
            var ta = document.getElementById("cp-setting-" + btn.dataset.cpSaveSetting);
            var raw = ta.value.trim(), value;
            try { value = JSON.parse(raw); }
            catch (e) { value = raw; /* plain string value */ }
            var reason = await askReason("Save setting " + btn.dataset.key,
              "New value: " + (typeof value === "string" ? value : JSON.stringify(value)), false);
            if (reason == null) return;
            btn.disabled = true;
            try {
              await rpc("tuvio_ceo_settings_save", { p_key: btn.dataset.key, p_value: value });
              okMsg("Setting saved: " + btn.dataset.key + ".");
              run();
            } catch (e) { btn.disabled = false; errMsg(e); }
          });
        });
        bindExports(rows, "settings");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- dispatcher + boot ---------------- */
  function loadSection() {
    if (!root() || !S.user) return;
    msg("");
    var s = S.section;
    if (s === "dashboard") loadDashboard();
    else if (s === "approvals") loadApprovals();
    else if (USER_KIND[s]) loadUsers(s);
    else if (s === "staff") loadStaff();
    else if (GENERIC[s]) loadGeneric(s);
    else if (DERIVED[s]) loadDerived(s);
    else if (s === "suspensions") loadSuspensions();
    else if (s === "audit") loadAudit();
    else if (s === "settings") loadSettings();
    else loadDashboard();
  }
  var booting = false;
  async function boot() {
    if (booting || !isCeoRoute()) return;
    var main = document.getElementById("main");
    if (!main) return;
    if (document.getElementById("cp-root")) { cleanupStrays(); return; }
    booting = true;
    S.section = sectionFromPath();
    paintShell('<p class="cp-muted">Checking sign-in…</p>');
    try {
      if (await checkAuth()) {
        /* Re-paint so nav reflects the section, then load it. */
        if (!document.getElementById("cp-body")) paintShell("");
        markNav();
        loadSection();
      }
    } catch (e) {
      paintShell('<div class="cp-panel"><h3>Could not open CEO portal</h3><p>' +
        esc(e && e.message ? e.message : String(e)) + "</p></div>");
    }
    booting = false;
  }
  /* The existing app (staff.js etc.) may append its own CEO boxes into
     #main after we replace it — remove anything that is not the portal. */
  function cleanupStrays() {
    var main = document.getElementById("main");
    if (!main || !document.getElementById("cp-root")) return;
    Array.prototype.slice.call(main.children).forEach(function (child) {
      if (child.id !== "cp-root") child.remove();
    });
  }
  /* Wait for the existing app to load/render, then take over #main.
     Poll briefly + observe for SPA re-renders that replace #main. */
  var tries = 0;
  var poll = setInterval(function () {
    tries++;
    if (!isCeoRoute() || tries > 60) { clearInterval(poll); return; }
    if (document.getElementById("cp-root")) { cleanupStrays(); return; }
    var main = document.getElementById("main");
    var appReady = window.TuvioFunctional || (main && main.textContent.trim().length > 0 && tries > 4);
    if (main && appReady) boot();
  }, 400);
  var debounce = null;
  new MutationObserver(function () {
    clearTimeout(debounce);
    debounce = setTimeout(function () {
      if (!isCeoRoute()) return;
      if (document.getElementById("cp-root")) cleanupStrays();
      else boot();
    }, 250);
  }).observe(document.body, { childList: true, subtree: false });
  window.addEventListener("popstate", function () {
    if (!isCeoRoute()) return;
    S.section = sectionFromPath();
    if (document.getElementById("cp-root") && S.user) { markNav(); loadSection(); }
    else boot();
  });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.CMTCeoPortal = { sections: SECTIONS.map(function (s) { return s[0]; }) };
})();
