"use strict";
/* ChooseMyTutor CEO Portal (2026-12-20) — standalone last script.
   Dormant off the CEO route; boots on /ceo, /ceo/* and the SPA hash
   route #/ceo the moment login navigates there (no refresh needed),
   then replaces #main content with the CEO portal. No other route is
   touched. Backend: tuvio_ceo_* RPCs (server RPC/RLS + MFA is the real
   gate; refusals are shown as-is, no privileged data is fetched or shown
   before sign-in + CEO/Super-Admin role is confirmed).
   Supabase client: window.TuvioAPI.browserClient() (same pattern as
   staff.js), falling back to a client built from TUVIO_CONFIG which
   shares the persisted session in localStorage.
   Language: CEO portal is English only, permanently (owner order
   2026-12-20). It ignores the site language selection; the stored
   site language is never changed, so every other page/user keeps
   their selected language. index.html also forces English for the
   site chrome on /ceo only.
   Plain language: Reports/Audit/Settings (and every generic table)
   show plain English labels only — no raw keys, JSON or IDs.
   Blue Tick: Verified/Unverified status, Assign/Remove with a
   required reason, history and Review Documents on the Teacher,
   Student, Academy and Company management pages. Free; assigned
   only by Admin/Super Admin/CEO after document review.
   Exports: CSV, Excel (.xls SpreadsheetML, client-side, no CDN), Print/PDF.
   Action verbs sent to RPCs (backend must accept these):
     tuvio_ceo_user_action: suspend | restore | approve | reject |
       blue_tick_grant | blue_tick_remove | edit (p_reason = JSON {name,country})
     tuvio_ceo_document_decide: approved | rejected | changes_required
     (backend also accepts approve/reject/changes_requested aliases).
     Modals STACK (confirm opens above review/viewer, never replaces
     them) so a decision returns to the same list with the new badge. */
(function () {
  if (window.__cmtCeoPortalLoaded) return;
  window.__cmtCeoPortalLoaded = true;

  /* ---------------- route guard ---------------- */
  function isCeoRoute() {
    var p = location.pathname.replace(/\/+$/, "") || "/";
    if (p === "/ceo" || p.indexOf("/ceo/") === 0) return true;
    /* Login navigates in the SPA via hash (#/ceo) without a page reload:
       treat that as the CEO route too, so the new portal opens at once
       with no manual refresh. */
    var h = (location.hash || "").replace(/^#\/?/, "").replace(/\/+$/, "");
    return h === "ceo" || h.indexOf("ceo/") === 0;
  }
  function normalizeCeoUrl() {
    var h = (location.hash || "").replace(/^#\/?/, "").replace(/\/+$/, "");
    if ((h === "ceo" || h.indexOf("ceo/") === 0) &&
        location.pathname.replace(/\/+$/, "") !== "/" + h) {
      try { history.replaceState({ cp: h }, "", "/" + h); } catch (e) { /* keep hash route */ }
    }
  }
  /* NOTE: no early return on non-CEO routes. The script is loaded on the
     login page too; it stays dormant there and boots the moment login
     navigates to /ceo (see the route watcher at the bottom). */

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
    return isNaN(d) ? String(v) : d.toLocaleString(CP_LOCALE);
  }
  function fmtVal(v, key) { return plainValue(v, key); }
  function money(v) {
    return v == null || v === "" ? "—" : "$" + Number(v).toLocaleString(CP_LOCALE, { maximumFractionDigits: 2 });
  }
  function isTestRow(row) {
    if (!isObj(row)) return false;
    if (typeof row.is_test === "boolean") return row.is_test;
    if (typeof row.owner_is_test === "boolean") return row.owner_is_test;
    if (typeof row.target_is_test === "boolean") return row.target_is_test;
    var hay = [row.email, row.display_name, row.full_name, row.name, row.owner_email]
      .filter(Boolean).join(" ").toLowerCase();
    return /(^|[^a-z])(test|demo|sample|fake|dummy)([^a-z]|$)/.test(hay) ||
      /@(example|test|demo)\./.test(hay) || /\.(test|example|invalid)$/.test(hay.trim());
  }
  function isMoneyLabel(text) {
    return /revenue|commission|amount|balance|collected|payout|refund|price|fee|earnings|income/i.test(text) &&
      !/count|pending|number|total users|registrations/i.test(text);
  }
  function label(k) {
    return String(k).replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  /* ---------- plain language (no raw keys / JSON / IDs visible) ---------- */
  var PLAIN_LABELS = {
    commission_percent: "Marketplace Commission",
    payments_enabled: "Payment Status",
    verification_fee_enabled: "Verification Fee",
    "teacher_onboarding.submit": "Teacher Application Submitted",
    "ceo.view_as_start": "Account Preview Opened",
    business_settings: "Business Settings",
    staff_mfa_enforced: "Staff Two-Factor Authentication",
    payouts_enabled: "Payout Status",
    blue_tick_fee_enabled: "Blue Tick Fee",
    blue_tick_fee_collection: "Blue Tick Fee Collection",
    blue_tick: "Blue Tick",
    blue_tick_grant: "Blue Tick Assigned",
    blue_tick_remove: "Blue Tick Removed",
    "ceo.user_action": "Account Action",
    "ceo.settings_save": "Setting Changed",
    "ceo.view_as_end": "Account Preview Closed",
    "ceo.set_test_flag": "Test Account Flag Changed",
    "ceo.password_reset_log": "Password Reset Requested",
    "ceo.password_reset_confirm": "Password Reset Updated",
    "ceo.final_approval": "Final Approval Decision",
    "ceo.document_decide": "Document Decision",
    "ceo.document_view": "Document Viewed",
    "ceo.support_assign": "Support Ticket Assigned",
    "ceo.marketing_control": "Marketing Controls Changed",
    "ceo.ad_action": "Advert Action",
    tuvio_profiles: "Account", tuvio_settings: "Settings",
    tuvio_documents: "Document", tuvio_blue_tick_applications: "Blue Tick",
    tuvio_institutes: "Academy / Company", tuvio_tutor_profiles: "Teacher Profile",
    tuvio_courses: "Course", tuvio_bookings: "Booking",
    tuvio_payments: "Payment", tuvio_support_tickets: "Support Ticket",
    tuvio_complaints: "Complaint", tuvio_audit_logs: "Audit Log",
    c: "Count", cnt: "Count", revenue_succeeded: "Revenue Received",
    commission_succeeded: "Commission Received",
    users_by_country: "Users by Country",
    requirements_by_subject: "Requirements by Subject",
    bookings_by_status_in_period: "Bookings by Status",
    pending_documents: "Documents Waiting",
    approved_documents: "Documents Approved",
    identity_check: "Identity Check", qualification_check: "Qualification Check",
    tutor_approval_status: "Teacher Approval", institute_approval_status: "Academy / Company Approval",
    institute_verified: "Academy / Company Verified",
    actor_name: "Done By", actor_role: "Role", actor_email: "Email",
    entity: "Area", action: "Action", detail: "Details",
    created_at: "Date", updated_at: "Last Updated", decided_at: "Decided On",
    expires_at: "Expires", display_name: "Name", full_name: "Name",
    government_id: "Government ID", national_id: "Government ID",
    identity_document: "Government ID",
    id_front: "Government ID (Front)", id_back: "Government ID (Back)",
    owner_id_front: "Owner Government ID (Front)",
    owner_id_back: "Owner Government ID (Back)",
    selfie: "Live Selfie", liveness: "Live Selfie",
    certificate: "Qualification Certificate", cv: "CV",
    intro_video: "Intro Video", profile_photo: "Profile Photo",
    qualification_certificate: "Qualification Certificate",
    changes_required: "Resubmission Asked", changes_requested: "Changes Asked",
    under_review: "Under Review", staff_only: "Staff Only",
    super_admin: "Super Admin", support_manager: "Support Manager",
    content_moderator: "Content Moderator", verification_officer: "Verification Officer",
    learner: "Student", tutor: "Teacher", institute: "Academy / Company",
    teacher: "Teacher", student: "Student", academy: "Academy", company: "Company",
    active: "Active", pending: "Pending", approved: "Approved", suspended: "Suspended",
    rejected: "Rejected", submitted: "Submitted", revoked: "Revoked", checked: "Checked",
    organisation: "Academy / Company", organization: "Academy / Company"
  };
  var PLAIN_TOKENS = { mfa: "Two-Factor Authentication", ceo: "CEO", cv: "CV",
    id: "", uuid: "", rpc: "", json: "", tuvio: "", percent: "(%)",
    pct: "(%)", amt: "Amount", qty: "Quantity" };
  function isIdKey(k) {
    return /^(id|uuid|uid|public_id|password|token|secret|storage_path|bucket)$/i.test(String(k)) ||
      /(_id|_uuid|_uid)$/i.test(String(k));
  }
  function isUuid(v) {
    return typeof v === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v.trim());
  }
  function plainLabel(k) {
    if (k == null) return "";
    var key = String(k).trim();
    if (PLAIN_LABELS[key]) return PLAIN_LABELS[key];
    var leaf = key.split(".").pop();
    if (PLAIN_LABELS[leaf]) return PLAIN_LABELS[leaf];
    /* dotted action like teacher_onboarding.submit -> plain words */
    return key.split(".").map(function (part) {
      if (PLAIN_LABELS[part]) return PLAIN_LABELS[part];
      return part.split("_").map(function (w) {
        var lw = w.toLowerCase();
        if (PLAIN_TOKENS[lw] != null) return PLAIN_TOKENS[lw];
        return w.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      }).filter(Boolean).join(" ");
    }).filter(Boolean).join(" — ");
  }
  function plainValue(v, key) {
    if (v == null || v === "") return "—";
    if (key === "blue_tick" || key === "is_blue_tick" || key === "verified_blue_tick")
      return v ? "Verified" : "Unverified";
    if (typeof v === "boolean") {
      if (/payments_enabled|payouts_enabled/.test(String(key || ""))) return v ? "On" : "Off";
      return v ? "Yes" : "No";
    }
    if (typeof v === "number")
      return v.toLocaleString("en", { maximumFractionDigits: 2 }) +
        (/_percent$|_pct$/.test(String(key || "")) ? "%" : "");
    if (Array.isArray(v))
      return v.map(function (x) { return plainValue(x, key); })
        .filter(function (x) { return x !== "—"; }).join(", ") || "—";
    if (typeof v === "object") {
      var parts = Object.keys(v).filter(function (k) {
        return !isIdKey(k) && !isUuid(v[k]) && v[k] != null && v[k] !== "";
      }).map(function (k) { return plainLabel(k) + ": " + plainValue(v[k], k); });
      return parts.join(" · ") || "—";
    }
    var str = String(v);
    if (isUuid(str)) return "—";
    if (PLAIN_LABELS[str]) return PLAIN_LABELS[str];
    if (/^\d{4}-\d{2}-\d{2}[T ]/.test(str)) return fmtDate(str);
    /* raw key / action / entity / enum values -> plain words */
    if (/^[a-z0-9]+([._][a-z0-9]+)+$/i.test(str) || /^tuvio_[a-z_]+$/i.test(str))
      return plainLabel(str);
    return str;
  }
  /* Backend errors -> plain English (strip technical codes). */
  function plainError(e) {
    var m = String(e && e.message ? e.message : e || "Request failed");
    if (/identity_not_verified/i.test(m))
      return "Blue Tick cannot be assigned yet: an approved government ID is required first. Open Review Documents, approve the ID, then assign.";
    if (/qualification_not_verified/i.test(m))
      return "Blue Tick cannot be assigned yet: an approved qualification certificate or CV is required first. Open Review Documents, approve it, then assign.";
    if (/payments_enable_refused|payments.*stay OFF/i.test(m))
      return "Payments stay OFF until Stripe verification, testing and final owner approval. This cannot be switched on here.";
    if (/reason required/i.test(m)) return "Please write a reason first (at least 3 characters).";
    if (/ceo_self_action_denied|own account/i.test(m))
      return "You cannot do this action on your own CEO account.";
    if (/last_ceo_protected/i.test(m)) return "The last active CEO account cannot be suspended or banned.";
    if (/ceo_portal_denied/i.test(m)) return "Your role does not allow this action.";
    if (/final_approval_not_ready/i.test(m))
      return "Final approval is blocked until the missing items are complete. Decide the documents first, or ask for changes.";
    /* drop a leading technical_code: prefix, humanise snake_case words */
    m = m.replace(/^[a-z][a-z0-9_]*:\s*/i, "");
    m = m.replace(/\b[a-z]+(_[a-z]+)+\b/g, function (w) { return plainLabel(w); });
    return m;
  }
  function blueTickPill(row) {
    var on = !!(row && (row.blue_tick || row.is_blue_tick || row.verified_blue_tick));
    return '<span class="cp-pill ' + (on ? "cp-pill-verified" : "cp-pill-unverified") + '">' +
      (on ? "✔ Verified" : "Unverified") + "</span>";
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
      if (Array.isArray(data[k]) && data[k].length) out.push({ name: plainLabel(k), rows: data[k] });
      else if (isObj(data[k])) Object.keys(data[k]).forEach(function (k2) {
        if (Array.isArray(data[k][k2]) && data[k][k2].length)
          out.push({ name: plainLabel(k) + " — " + plainLabel(k2), rows: data[k][k2] });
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
        if (typeof v === "number" && !seen[name] && k !== "days") { seen[name] = 1; out.push({ label: plainLabel(k), value: v, key: k }); }
        else if (isObj(v) && !/_test$|counts_total|urgent_pending/.test(k) &&
          /summary|total|count|stat|overview|financial|finance/i.test(k)) walk(v, k, depth + 1);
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
    if (!c) throw new Error(T("Site is not configured yet."));
    var r = await c.rpc(name, args || {});
    if (r && r.error) throw new Error(r.error.message || T("Request failed"));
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

  /* ---------------- language: English only, permanently ----------------
     Owner order 2026-12-20: the CEO portal is always English, whatever
     language is selected on the site. The stored site language
     (leresta-ui-lang / tuvio-lang) is never read for the portal and
     never changed, so other pages and other users keep their language.
     index.html forces English for the site chrome on /ceo only.
     User/DB content (names, emails, stored text) is shown as entered. */
  var CP_LANGS = ["en", "ur", "ar", "zh", "ms"];
  var CP_LANG = "en";
  var CP_LOCALE = "en";
  var CP_ROWS = [
    /* sidebar sections (18) */
    ["Dashboard", "ڈیش بورڈ", "لوحة التحكم", "仪表盘", "Papan pemuka"],
    ["Approvals & Verification", "منظوریاں اور تصدیق", "الموافقات والتحقق", "审批与验证", "Kelulusan & Pengesahan"],
    ["Students", "طلبہ", "الطلاب", "学生", "Pelajar"],
    ["Teachers", "اساتذہ", "المعلمون", "教师", "Guru"],
    ["Academies", "اکیڈمیاں", "الأكاديميات", "学院", "Akademi"],
    ["Companies", "کمپنیاں", "الشركات", "公司", "Syarikat"],
    ["Staff & Permissions", "عملہ اور اجازتیں", "الموظفون والأذونات", "员工与权限", "Kakitangan & Kebenaran"],
    ["Student Requirements", "طلبہ کی ضروریات", "متطلبات الطلاب", "学生需求", "Keperluan Pelajar"],
    ["Courses", "کورسز", "الدورات", "课程", "Kursus"],
    ["Classes & Bookings", "کلاسز اور بکنگز", "الحصص والحجوزات", "课程与预订", "Kelas & Tempahan"],
    ["Finance", "مالیات", "المالية", "财务", "Kewangan"],
    ["Live Support", "لائیو سپورٹ", "الدعم المباشر", "在线支持", "Sokongan Langsung"],
    ["Complaints & Disputes", "شکایات اور تنازعات", "الشكاوى والنزاعات", "投诉与纠纷", "Aduan & Pertikaian"],
    ["Suspensions & Appeals", "معطلیاں اور اپیلیں", "الإيقافات والطعون", "停用与申诉", "Penggantungan & Rayuan"],
    ["Marketing & Ads", "مارکیٹنگ اور اشتہارات", "التسويق والإعلانات", "营销与广告", "Pemasaran & Iklan"],
    ["Reports & Analytics", "رپورٹس اور تجزیات", "التقارير والتحليلات", "报告与分析", "Laporan & Analitik"],
    ["Audit Logs", "آڈٹ لاگز", "سجلات التدقيق", "审计日志", "Log Audit"],
    ["Platform Settings", "پلیٹ فارم ترتیبات", "إعدادات المنصة", "平台设置", "Tetapan Platform"],
    /* shell / top bar / exports */
    ["CEO menu", "CEO مینیو", "قائمة الرئيس التنفيذي", "CEO 菜单", "Menu CEO"],
    ["CEO Portal", "CEO پورٹل", "بوابة الرئيس التنفيذي", "CEO 门户", "Portal CEO"],
    ["ChooseMyTutor control room", "ChooseMyTutor کنٹرول روم", "غرفة تحكم ChooseMyTutor", "ChooseMyTutor 控制室", "Bilik kawalan ChooseMyTutor"],
    ["CEO portal", "CEO پورٹل", "بوابة الرئيس التنفيذي", "CEO 门户", "Portal CEO"],
    ["Notifications", "اطلاعات", "الإشعارات", "通知", "Pemberitahuan"],
    ["Refresh", "تازہ کریں", "تحديث", "刷新", "Muat semula"],
    ["Export CSV", "CSV برآمد کریں", "تصدير CSV", "导出 CSV", "Eksport CSV"],
    ["Export Excel", "Excel برآمد کریں", "تصدير Excel", "导出 Excel", "Eksport Excel"],
    ["Print / PDF", "پرنٹ / PDF", "طباعة / PDF", "打印 / PDF", "Cetak / PDF"],
    ["Loading notifications…", "اطلاعات لوڈ ہو رہی ہیں…", "جارٍ تحميل الإشعارات…", "正在加载通知…", "Memuatkan pemberitahuan…"],
    ["No notifications.", "کوئی اطلاع نہیں۔", "لا توجد إشعارات.", "没有通知。", "Tiada pemberitahuan."],
    ["Loading…", "لوڈ ہو رہا ہے…", "جارٍ التحميل…", "加载中…", "Memuatkan…"],
    ["No records.", "کوئی ریکارڈ نہیں۔", "لا توجد سجلات.", "没有记录。", "Tiada rekod."],
    ["Records", "ریکارڈز", "السجلات", "记录", "Rekod"],
    ["Actions", "اقدامات", "الإجراءات", "操作", "Tindakan"],
    ["Yes", "ہاں", "نعم", "是", "Ya"],
    ["No", "نہیں", "لا", "否", "Tidak"],
    ["Close", "بند کریں", "إغلاق", "关闭", "Tutup"],
    ["Confirm", "تصدیق کریں", "تأكيد", "确认", "Sahkan"],
    ["Cancel", "منسوخ کریں", "إلغاء", "取消", "Batal"],
    ["Apply", "لاگو کریں", "تطبيق", "应用", "Guna"],
    ["Save", "محفوظ کریں", "حفظ", "保存", "Simpan"],
    ["Reason", "وجہ", "السبب", "原因", "Sebab"],
    ["(required, recorded in audit log)", "(لازمی، آڈٹ لاگ میں درج ہوگی)", "(مطلوب، يُسجَّل في سجل التدقيق)", "（必填，将记入审计日志）", "(wajib, direkod dalam log audit)"],
    ["(optional)", "(اختیاری)", "(اختياري)", "（可选）", "(pilihan)"],
    ["Please write a reason first.", "پہلے وجہ لکھیں۔", "يرجى كتابة السبب أولاً.", "请先填写原因。", "Sila tulis sebab dahulu."],
    /* auth gates */
    ["Please sign in", "براہ کرم سائن ان کریں", "يرجى تسجيل الدخول", "请登录", "Sila log masuk"],
    ["This is the CEO area. Sign in with the CEO account to continue. No portal data is shown before sign-in.",
      "یہ CEO کا حصہ ہے۔ جاری رکھنے کے لیے CEO اکاؤنٹ سے سائن ان کریں۔ سائن ان سے پہلے پورٹل کا کوئی ڈیٹا نہیں دکھایا جاتا۔",
      "هذه منطقة الرئيس التنفيذي. سجّل الدخول بحساب الرئيس التنفيذي للمتابعة. لا تُعرض أي بيانات للبوابة قبل تسجيل الدخول.",
      "这是 CEO 区域。请使用 CEO 账户登录后继续。登录前不显示任何门户数据。",
      "Ini kawasan CEO. Log masuk dengan akaun CEO untuk meneruskan. Tiada data portal ditunjukkan sebelum log masuk."],
    ["Sign in", "سائن ان کریں", "تسجيل الدخول", "登录", "Log masuk"],
    ["No access", "رسائی نہیں", "لا يوجد وصول", "无访问权限", "Tiada akses"],
    ["Your account{role} does not have CEO portal access. Only the CEO (and Super Admin) can open this area.",
      "آپ کے اکاؤنٹ{role} کو CEO پورٹل تک رسائی نہیں۔ صرف CEO (اور Super Admin) یہ حصہ کھول سکتے ہیں۔",
      "حسابك{role} ليس له وصول إلى بوابة الرئيس التنفيذي. الرئيس التنفيذي فقط (والمشرف الأعلى) يمكنه فتح هذه المنطقة.",
      "您的账户{role}没有 CEO 门户访问权限。只有 CEO（和超级管理员）可以打开此区域。",
      "Akaun anda{role} tiada akses portal CEO. Hanya CEO (dan Super Admin) boleh membuka kawasan ini."],
    ["Go to my dashboard", "میرے ڈیش بورڈ پر جائیں", "الانتقال إلى لوحة التحكم الخاصة بي", "前往我的仪表盘", "Pergi ke papan pemuka saya"],
    ["Authenticator (MFA) required", "Authenticator (MFA) درکار ہے", "المصادقة (MFA) مطلوبة", "需要身份验证器 (MFA)", "Pengesah (MFA) diperlukan"],
    ["CEO approvals and portal data stay locked until an authenticator app is enrolled and verified for this account. This is a security rule — nothing is broken.",
      "CEO منظوریاں اور پورٹل ڈیٹا اس وقت تک بند رہیں گے جب تک اس اکاؤنٹ کے لیے authenticator ایپ درج اور تصدیق شدہ نہ ہو۔ یہ حفاظتی اصول ہے — کچھ خراب نہیں۔",
      "تبقى موافقات الرئيس التنفيذي وبيانات البوابة مقفلة حتى يتم تسجيل تطبيق مصادقة والتحقق منه لهذا الحساب. هذه قاعدة أمنية — لا شيء معطّل.",
      "在为此账户注册并验证身份验证器应用之前，CEO 审批和门户数据将保持锁定。这是安全规则——并非故障。",
      "Kelulusan CEO dan data portal kekal dikunci sehingga aplikasi pengesah didaftarkan dan disahkan untuk akaun ini. Ini peraturan keselamatan — tiada apa yang rosak."],
    ["Next step:", "اگلا قدم:", "الخطوة التالية:", "下一步：", "Langkah seterusnya:"],
    ["open Settings, enrol the authenticator, enter the 6-digit code, then come back here and press Refresh.",
      "ترتیبات کھولیں، authenticator درج کریں، 6 ہندسوں کا کوڈ درج کریں، پھر یہاں واپس آ کر تازہ کریں دبائیں۔",
      "افتح الإعدادات، سجّل المصادقة، أدخل الرمز المكوّن من 6 أرقام، ثم عد إلى هنا واضغط تحديث.",
      "打开设置，注册身份验证器，输入 6 位验证码，然后回到此处点击刷新。",
      "buka Tetapan, daftarkan pengesah, masukkan kod 6 digit, kemudian kembali ke sini dan tekan Muat semula."],
    ["Open Settings to enrol authenticator", "authenticator درج کرنے کے لیے ترتیبات کھولیں", "افتح الإعدادات لتسجيل المصادقة", "打开设置注册身份验证器", "Buka Tetapan untuk mendaftar pengesah"],
    ["I have verified — Refresh", "میں نے تصدیق کر لی — تازہ کریں", "لقد تحققت — تحديث", "我已验证 — 刷新", "Saya telah sahkan — Muat semula"],
    ["Checking sign-in…", "سائن ان جانچا جا رہا ہے…", "جارٍ التحقق من تسجيل الدخول…", "正在检查登录…", "Menyemak log masuk…"],
    ["Could not open CEO portal", "CEO پورٹل نہیں کھل سکا", "تعذر فتح بوابة الرئيس التنفيذي", "无法打开 CEO 门户", "Tidak dapat membuka portal CEO"],
    ["Site is not configured yet.", "سائٹ ابھی ترتیب نہیں دی گئی۔", "لم يتم تكوين الموقع بعد.", "网站尚未配置。", "Tapak belum dikonfigurasikan."],
    ["Request failed", "درخواست ناکام ہوئی", "فشل الطلب", "请求失败", "Permintaan gagal"],
    /* dashboard */
    ["Period", "مدت", "الفترة", "期间", "Tempoh"],
    ["Last {days} days", "پچھلے {days} دن", "آخر {days} يومًا", "最近 {days} 天", "{days} hari lepas"],
    ["Signed in as {who} ({role}) · last {days} days. Click a card to open that section.",
      "{who} ({role}) کے طور پر سائن ان · پچھلے {days} دن۔ سیکشن کھولنے کے لیے کارڈ پر کلک کریں۔",
      "تم تسجيل الدخول باسم {who} ({role}) · آخر {days} يومًا. انقر على بطاقة لفتح ذلك القسم.",
      "已以 {who} ({role}) 登录 · 最近 {days} 天。点击卡片打开该部分。",
      "Log masuk sebagai {who} ({role}) · {days} hari lepas. Klik kad untuk membuka bahagian itu."],
    ["No headline numbers returned yet.", "ابھی کوئی اہم اعداد واپس نہیں آئے۔", "لم تُرجع أي أرقام رئيسية بعد.", "尚未返回主要数据。", "Tiada angka utama dipulangkan lagi."],
    ["Activity", "سرگرمی", "النشاط", "活动", "Aktiviti"],
    ["Activity chart", "سرگرمی چارٹ", "مخطط النشاط", "活动图表", "Carta aktiviti"],
    ["peak", "زیادہ سے زیادہ", "الذروة", "峰值", "puncak"],
    ["Urgent — needs attention", "فوری — توجہ درکار ہے", "عاجل — يحتاج إلى انتباه", "紧急 — 需要关注", "Segera — perlu perhatian"],
    ["Nothing urgent right now.", "اس وقت کچھ فوری نہیں۔", "لا شيء عاجل الآن.", "目前没有紧急事项。", "Tiada perkara segera sekarang."],
    ["Recent activity", "حالیہ سرگرمی", "النشاط الأخير", "最近活动", "Aktiviti terkini"],
    ["No recent activity returned.", "کوئی حالیہ سرگرمی واپس نہیں آئی۔", "لم يُرجع أي نشاط أخير.", "未返回最近活动。", "Tiada aktiviti terkini dipulangkan."],
    /* users list + actions */
    ["Search name / email / ID", "نام / ای میل / ID تلاش کریں", "ابحث بالاسم / البريد / الرقم", "搜索姓名 / 邮箱 / ID", "Cari nama / e-mel / ID"],
    ["Search…", "تلاش کریں…", "ابحث…", "搜索…", "Cari…"],
    ["Status", "حیثیت", "الحالة", "状态", "Status"],
    ["All statuses", "تمام حیثیتیں", "كل الحالات", "所有状态", "Semua status"],
    ["Country", "ملک", "الدولة", "国家", "Negara"],
    ["No matching records.", "کوئی ملتا جلتا ریکارڈ نہیں۔", "لا توجد سجلات مطابقة.", "没有匹配的记录。", "Tiada rekod sepadan."],
    ["View", "دیکھیں", "عرض", "查看", "Lihat"],
    ["Restore", "بحال کریں", "استعادة", "恢复", "Pulihkan"],
    ["Suspend", "معطل کریں", "إيقاف", "停用", "Gantung"],
    ["Approve", "منظور کریں", "موافقة", "批准", "Luluskan"],
    ["Reject", "مسترد کریں", "رفض", "拒绝", "Tolak"],
    ["Blue tick", "نیلا ٹک", "العلامة الزرقاء", "蓝色认证标记", "Tanda biru"],
    ["Remove blue tick", "نیلا ٹک ہٹائیں", "إزالة العلامة الزرقاء", "移除蓝色认证标记", "Buang tanda biru"],
    ["View as", "اس کے طور پر دیکھیں", "العرض باسم", "以此身份查看", "Lihat sebagai"],
    ["Password reset", "پاس ورڈ دوبارہ ترتیب", "إعادة تعيين كلمة المرور", "重置密码", "Set semula kata laluan"],
    ["Suspend {name}", "{name} کو معطل کریں", "إيقاف {name}", "停用 {name}", "Gantung {name}"],
    ["Restore {name}", "{name} کو بحال کریں", "استعادة {name}", "恢复 {name}", "Pulihkan {name}"],
    ["Approve {name}", "{name} کو منظور کریں", "الموافقة على {name}", "批准 {name}", "Luluskan {name}"],
    ["Reject {name}", "{name} کو مسترد کریں", "رفض {name}", "拒绝 {name}", "Tolak {name}"],
    ["Give blue tick to {name}", "{name} کو نیلا ٹک دیں", "منح العلامة الزرقاء لـ {name}", "为 {name} 授予蓝色认证标记", "Beri tanda biru kepada {name}"],
    ["Remove blue tick from {name}", "{name} سے نیلا ٹک ہٹائیں", "إزالة العلامة الزرقاء من {name}", "移除 {name} 的蓝色认证标记", "Buang tanda biru daripada {name}"],
    ["They will lose access until restored.", "بحالی تک ان کی رسائی ختم رہے گی۔", "سيفقدون الوصول حتى تتم استعادتهم.", "在恢复之前他们将失去访问权限。", "Mereka akan kehilangan akses sehingga dipulihkan."],
    ["Blue tick is completely free and means identity/qualification verified by Admin/Super Admin/CEO.",
      "نیلا ٹک مکمل مفت ہے اور اس کا مطلب ہے شناخت/اہلیت Admin/Super Admin/CEO سے تصدیق شدہ ہے۔",
      "العلامة الزرقاء مجانية تمامًا وتعني أن الهوية/المؤهلات موثقة من المشرف/المشرف الأعلى/الرئيس التنفيذي.",
      "蓝色认证标记完全免费，表示身份/资质已由管理员/超级管理员/CEO 验证。",
      "Tanda biru adalah percuma sepenuhnya dan bermakna identiti/kelayakan disahkan oleh Admin/Super Admin/CEO."],
    ["The verified blue tick will be removed.", "تصدیق شدہ نیلا ٹک ہٹا دیا جائے گا۔", "ستتم إزالة العلامة الزرقاء الموثقة.", "已验证的蓝色认证标记将被移除。", "Tanda biru yang disahkan akan dibuang."],
    ["Done: {title}.", "ہو گیا: {title}۔", "تم: {title}.", "完成：{title}。", "Selesai: {title}."],
    ["Send password reset to {name}", "{name} کو پاس ورڈ دوبارہ ترتیب بھیجیں", "إرسال إعادة تعيين كلمة المرور إلى {name}", "向 {name} 发送密码重置", "Hantar set semula kata laluan kepada {name}"],
    ["A reset link will be emailed to {email}. You never see or set their password. The request is audit-logged.",
      "دوبارہ ترتیب کا لنک {email} پر ای میل کیا جائے گا۔ آپ ان کا پاس ورڈ کبھی نہیں دیکھتے یا مقرر کرتے۔ درخواست آڈٹ لاگ میں درج ہوتی ہے۔",
      "سيُرسل رابط إعادة التعيين إلى {email}. أنت لا ترى كلمة مرورهم أو تعيّنها أبدًا. الطلب مسجل في سجل التدقيق.",
      "重置链接将发送到 {email}。您永远不会看到或设置他们的密码。该请求会记入审计日志。",
      "Pautan set semula akan diemelkan ke {email}. Anda tidak pernah melihat atau menetapkan kata laluan mereka. Permintaan direkod dalam log audit."],
    ["No email on this record — cannot send a reset link.", "اس ریکارڈ پر ای میل نہیں — دوبارہ ترتیب کا لنک نہیں بھیجا جا سکتا۔", "لا يوجد بريد في هذا السجل — لا يمكن إرسال رابط إعادة التعيين.", "此记录没有邮箱——无法发送重置链接。", "Tiada e-mel pada rekod ini — tidak dapat menghantar pautan set semula."],
    ["Password reset email sent to {email}.", "پاس ورڈ دوبارہ ترتیب کی ای میل {email} پر بھیج دی گئی۔", "تم إرسال بريد إعادة تعيين كلمة المرور إلى {email}.", "密码重置邮件已发送至 {email}。", "E-mel set semula kata laluan dihantar ke {email}."],
    /* user detail / edit */
    ["Viewing as (read-only): {name}", "اس کے طور پر دیکھ رہے ہیں (صرف پڑھنا): {name}", "العرض باسم (للقراءة فقط): {name}", "以此身份查看（只读）：{name}", "Melihat sebagai (baca sahaja): {name}"],
    ["Loading full record…", "مکمل ریکارڈ لوڈ ہو رہا ہے…", "جارٍ تحميل السجل الكامل…", "正在加载完整记录…", "Memuatkan rekod penuh…"],
    ["Read-only view-as summary. No changes can be made here.", "صرف پڑھنے والا خلاصہ۔ یہاں کوئی تبدیلی نہیں کی جا سکتی۔", "ملخص العرض باسم للقراءة فقط. لا يمكن إجراء تغييرات هنا.", "只读查看摘要。此处无法进行更改。", "Ringkasan lihat-sebagai baca sahaja. Tiada perubahan boleh dibuat di sini."],
    ["Edit basic details", "بنیادی تفصیلات میں ترمیم", "تعديل التفاصيل الأساسية", "编辑基本信息", "Sunting butiran asas"],
    ["Name", "نام", "الاسم", "姓名", "Nama"],
    ["Save edit", "ترمیم محفوظ کریں", "حفظ التعديل", "保存修改", "Simpan suntingan"],
    ["Saved through the CEO user-action RPC and audit-logged.", "CEO صارف اقدام RPC کے ذریعے محفوظ اور آڈٹ لاگ میں درج۔", "يُحفظ عبر RPC إجراء مستخدم الرئيس التنفيذي ويُسجل في التدقيق.", "通过 CEO 用户操作 RPC 保存并记入审计日志。", "Disimpan melalui RPC tindakan pengguna CEO dan direkod dalam audit."],
    ["Details updated for {name}.", "{name} کی تفصیلات تازہ ہو گئیں۔", "تم تحديث تفاصيل {name}.", "已更新 {name} 的信息。", "Butiran dikemas kini untuk {name}."],
    /* view-as */
    ["Viewing as {name} — read-only. Changes are disabled.", "{name} کے طور پر دیکھ رہے ہیں — صرف پڑھنا۔ تبدیلیاں بند ہیں۔", "العرض باسم {name} — للقراءة فقط. التغييرات معطلة.", "以 {name} 身份查看 — 只读。更改已禁用。", "Melihat sebagai {name} — baca sahaja. Perubahan dilumpuhkan."],
    ["Exit view-as", "دیکھنا ختم کریں", "الخروج من العرض باسم", "退出以此身份查看", "Keluar lihat-sebagai"],
    ["View as {name}", "{name} کے طور پر دیکھیں", "العرض باسم {name}", "以 {name} 身份查看", "Lihat sebagai {name}"],
    ["You will see a read-only summary of this account. The session and reason are recorded in the audit log.",
      "آپ اس اکاؤنٹ کا صرف پڑھنے والا خلاصہ دیکھیں گے۔ سیشن اور وجہ آڈٹ لاگ میں درج ہوتے ہیں۔",
      "سترى ملخصًا للقراءة فقط لهذا الحساب. تُسجل الجلسة والسبب في سجل التدقيق.",
      "您将看到此账户的只读摘要。会话和原因会记入审计日志。",
      "Anda akan melihat ringkasan baca sahaja akaun ini. Sesi dan sebab direkod dalam log audit."],
    ["View-as started for {name} (read-only).", "{name} کے لیے دیکھنا شروع (صرف پڑھنا)۔", "بدأ العرض باسم {name} (للقراءة فقط).", "已开始以 {name} 身份查看（只读）。", "Lihat-sebagai dimulakan untuk {name} (baca sahaja)."],
    ["View-as ended.", "دیکھنا ختم ہو گیا۔", "انتهى العرض باسم.", "已结束以此身份查看。", "Lihat-sebagai tamat."],
    ["Exit the current view-as session first.", "پہلے موجودہ دیکھنے کا سیشن ختم کریں۔", "اخرج من جلسة العرض باسم الحالية أولاً.", "请先退出当前的以此身份查看会话。", "Keluar sesi lihat-sebagai semasa dahulu."],
    ["View-as is read-only. Exit view-as before making changes.", "دیکھنا صرف پڑھنے کے لیے ہے۔ تبدیلی سے پہلے دیکھنا ختم کریں۔", "العرض باسم للقراءة فقط. اخرج منه قبل إجراء تغييرات.", "以此身份查看为只读。进行更改前请先退出。", "Lihat-sebagai adalah baca sahaja. Keluar sebelum membuat perubahan."],
    /* approvals */
    ["Documents and providers waiting for a decision. Approve, reject, or ask for resubmission — every decision needs a reason and is audit-logged. Blue tick is free; verification is by Admin/Super Admin/CEO only.",
      "فیصلے کے منتظر دستاویزات اور فراہم کنندگان۔ منظور کریں، مسترد کریں یا دوبارہ جمع کرانے کو کہیں — ہر فیصلے کے لیے وجہ لازم اور آڈٹ لاگ میں درج ہوتی ہے۔ نیلا ٹک مفت ہے؛ تصدیق صرف Admin/Super Admin/CEO کرتے ہیں۔",
      "المستندات ومقدمو الخدمة بانتظار قرار. وافق أو ارفض أو اطلب إعادة الإرسال — كل قرار يحتاج إلى سبب ويُسجل في التدقيق. العلامة الزرقاء مجانية؛ التحقق من المشرف/المشرف الأعلى/الرئيس التنفيذي فقط.",
      "等待决定的文件和提供者。批准、拒绝或要求重新提交——每个决定都需要原因并记入审计日志。蓝色认证标记免费；仅由管理员/超级管理员/CEO 验证。",
      "Dokumen dan penyedia menunggu keputusan. Luluskan, tolak, atau minta penghantaran semula — setiap keputusan memerlukan sebab dan direkod dalam audit. Tanda biru percuma; pengesahan oleh Admin/Super Admin/CEO sahaja."],
    ["Waiting for decision", "فیصلے کے منتظر", "بانتظار القرار", "等待决定", "Menunggu keputusan"],
    ["Nothing waiting for approval.", "منظوری کے لیے کچھ منتظر نہیں۔", "لا شيء بانتظار الموافقة.", "没有等待审批的事项。", "Tiada apa menunggu kelulusan."],
    ["Showing the provider approval queue.", "فراہم کنندہ منظوری قطار دکھائی جا رہی ہے۔", "عرض قائمة موافقة مقدمي الخدمة.", "正在显示提供者审批队列。", "Menunjukkan barisan kelulusan penyedia."],
    ["Ask resubmit", "دوبارہ جمع کرانے کو کہیں", "طلب إعادة الإرسال", "要求重新提交", "Minta hantar semula"],
    ["They will be asked to upload this document again.", "ان سے یہ دستاویز دوبارہ اپ لوڈ کرنے کو کہا جائے گا۔", "سيُطلب منهم رفع هذا المستند مرة أخرى.", "将要求他们重新上传此文件。", "Mereka akan diminta memuat naik dokumen ini semula."],
    ["Decision saved: {decision} for {who}.", "فیصلہ محفوظ: {who} کے لیے {decision}۔", "تم حفظ القرار: {decision} لـ {who}.", "决定已保存：{who} — {decision}。", "Keputusan disimpan: {decision} untuk {who}."],
    /* staff */
    ["Create staff, tick permissions and manage roles in", "عملہ بنائیں، اجازتوں پر نشان لگائیں اور کردار سنبھالیں:", "أنشئ الموظفين وحدد الأذونات وأدر الأدوار في", "创建员工、勾选权限并管理角色：", "Cipta kakitangan, tanda kebenaran dan urus peranan di"],
    ["Staff Management", "عملہ انتظام", "إدارة الموظفين", "员工管理", "Pengurusan Kakitangan"],
    ["Assign and track staff tasks below.", "نیچے عملے کے کام تفویض کریں اور نگرانی کریں۔", "عيّن مهام الموظفين وتتبعها أدناه.", "在下方分配和跟踪员工任务。", "Tugaskan dan jejak tugasan kakitangan di bawah."],
    ["Staff", "عملہ", "الموظفون", "员工", "Kakitangan"],
    ["Pending invites", "زیر التوا دعوتیں", "الدعوات المعلقة", "待处理邀请", "Jemputan belum selesai"],
    ["No staff yet beyond the owner.", "مالک کے علاوہ ابھی کوئی عملہ نہیں۔", "لا يوجد موظفون بعد بخلاف المالك.", "除所有者外尚无员工。", "Tiada kakitangan lagi selain pemilik."],
    ["Manage staff & permissions", "عملہ اور اجازتیں سنبھالیں", "إدارة الموظفين والأذونات", "管理员工与权限", "Urus kakitangan & kebenaran"],
    ["Assign a task", "کام تفویض کریں", "تعيين مهمة", "分配任务", "Tugaskan tugasan"],
    ["Assignee", "تفویض شدہ", "المُسند إليه", "受派人", "Penerima tugasan"],
    ["No staff to assign yet", "ابھی تفویض کے لیے عملہ نہیں", "لا يوجد موظفون للإسناد بعد", "尚无可分配的员工", "Tiada kakitangan untuk ditugaskan lagi"],
    ["Title", "عنوان", "العنوان", "标题", "Tajuk"],
    ["Task title", "کام کا عنوان", "عنوان المهمة", "任务标题", "Tajuk tugasan"],
    ["Detail", "تفصیل", "التفاصيل", "详情", "Butiran"],
    ["What needs doing?", "کیا کرنا ہے؟", "ما الذي يجب فعله؟", "需要做什么？", "Apa yang perlu dibuat?"],
    ["Create task", "کام بنائیں", "إنشاء مهمة", "创建任务", "Cipta tugasan"],
    ["Staff tasks", "عملے کے کام", "مهام الموظفين", "员工任务", "Tugasan kakitangan"],
    ["No staff tasks yet.", "ابھی عملے کے کام نہیں۔", "لا توجد مهام موظفين بعد.", "尚无员工任务。", "Tiada tugasan kakitangan lagi."],
    ["Write a task title first.", "پہلے کام کا عنوان لکھیں۔", "اكتب عنوان المهمة أولاً.", "请先填写任务标题。", "Tulis tajuk tugasan dahulu."],
    ["Task created.", "کام بن گیا۔", "تم إنشاء المهمة.", "任务已创建。", "Tugasan dicipta."],
    /* generic / derived section notes */
    ["Support tickets queue. Ticket replies and assignment live in Support Manager (/support-manager).",
      "سپورٹ ٹکٹ قطار۔ ٹکٹ جوابات اور تفویض Support Manager (/support-manager) میں ہیں۔",
      "قائمة تذاكر الدعم. ردود التذاكر والإسناد في مدير الدعم (/support-manager).",
      "支持工单队列。工单回复和分配在支持经理 (/support-manager) 中。",
      "Barisan tiket sokongan. Balasan tiket dan tugasan berada di Pengurus Sokongan (/support-manager)."],
    ["Complaints and disputes. Complaint numbers start at 101; acknowledgement target 24–48 hours.",
      "شکایات اور تنازعات۔ شکایت نمبر 101 سے شروع؛ رسید کا ہدف 24–48 گھنٹے۔",
      "الشكاوى والنزاعات. تبدأ أرقام الشكاوى من 101؛ هدف الإقرار 24–48 ساعة.",
      "投诉与纠纷。投诉编号从 101 开始；确认目标为 24–48 小时。",
      "Aduan dan pertikaian. Nombor aduan bermula 101; sasaran pengakuan 24–48 jam."],
    ["Payments are OFF until Stripe verification and final approval. Only succeeded charges count as collected; listed prices and invoices are record-only, not money received. Teacher sets own fee; platform commission is 15%.",
      "Stripe تصدیق اور حتمی منظوری تک ادائیگیاں بند ہیں۔ صرف کامیاب چارجز وصول شدہ شمار ہوتے ہیں؛ درج قیمتیں اور رسیدیں صرف ریکارڈ ہیں، موصول رقم نہیں۔ استاد اپنی فیس مقرر کرتا ہے؛ پلیٹ فارم کمیشن 15% ہے۔",
      "المدفوعات متوقفة حتى تحقق Stripe والموافقة النهائية. الرسوم الناجحة فقط تُحسب محصلة؛ الأسعار والفواتير المدرجة للسجل فقط، ليست مالاً مستلمًا. المعلم يحدد رسومه؛ عمولة المنصة 15%.",
      "在 Stripe 验证和最终批准之前，付款处于关闭状态。只有成功的收费才算已收取；所列价格和发票仅为记录，并非已收到的款项。教师自定费用；平台佣金为 15%。",
      "Pembayaran DIMATIKAN sehingga pengesahan Stripe dan kelulusan akhir. Hanya caj berjaya dikira dikutip; harga dan invois tersenarai adalah rekod sahaja, bukan wang diterima. Guru menetapkan yuran sendiri; komisen platform 15%."],
    ["Marketing and advertising overview.", "مارکیٹنگ اور اشتہارات کا جائزہ۔", "نظرة عامة على التسويق والإعلانات.", "营销与广告概览。", "Gambaran keseluruhan pemasaran dan pengiklanan."],
    ["Platform reports for the selected period. Export CSV, Excel or Print / PDF for sharing.",
      "منتخب مدت کی پلیٹ فارم رپورٹس۔ اشتراک کے لیے CSV، Excel برآمد کریں یا پرنٹ / PDF کریں۔",
      "تقارير المنصة للفترة المحددة. صدّر CSV أو Excel أو اطبع / PDF للمشاركة.",
      "所选期间的平台报告。导出 CSV、Excel 或打印 / PDF 以便分享。",
      "Laporan platform untuk tempoh dipilih. Eksport CSV, Excel atau Cetak / PDF untuk perkongsian."],
    ["Student requirements posted on the platform (from reports/overview data).",
      "پلیٹ فارم پر درج طلبہ کی ضروریات (رپورٹس/جائزہ ڈیٹا سے)۔",
      "متطلبات الطلاب المنشورة على المنصة (من بيانات التقارير/النظرة العامة).",
      "平台上发布的学生需求（来自报告/概览数据）。",
      "Keperluan pelajar disiarkan di platform (daripada data laporan/gambaran)."],
    ["Courses listed by teachers and institutes (from reports/overview data).",
      "اساتذہ اور اداروں کے درج کورسز (رپورٹس/جائزہ ڈیٹا سے)۔",
      "الدورات المدرجة من المعلمين والمعاهد (من بيانات التقارير/النظرة العامة).",
      "教师和机构列出的课程（来自报告/概览数据）。",
      "Kursus disenaraikan oleh guru dan institut (daripada data laporan/gambaran)."],
    ["Classes, bookings and enrollments (from reports/overview data).",
      "کلاسز، بکنگز اور داخلے (رپورٹس/جائزہ ڈیٹا سے)۔",
      "الحصص والحجوزات والتسجيلات (من بيانات التقارير/النظرة العامة).",
      "课程、预订和报名（来自报告/概览数据）。",
      "Kelas, tempahan dan pendaftaran (daripada data laporan/gambaran)."],
    ["Trend", "رجحان", "الاتجاه", "趋势", "Trend"],
    ["No records returned yet.", "ابھی کوئی ریکارڈ واپس نہیں آیا۔", "لم تُرجع أي سجلات بعد.", "尚未返回记录。", "Tiada rekod dipulangkan lagi."],
    ["No {title} rows returned yet — counts above are from the overview.",
      "ابھی {title} کی کوئی قطار واپس نہیں آئی — اوپر کے اعداد جائزے سے ہیں۔",
      "لم تُرجع أي صفوف {title} بعد — الأعداد أعلاه من النظرة العامة.",
      "尚未返回 {title} 行 — 上方数字来自概览。",
      "Tiada baris {title} dipulangkan lagi — kiraan di atas daripada gambaran keseluruhan."],
    /* suspensions / audit / settings */
    ["Suspended accounts across all kinds, plus appeals from complaints data. Restore reinstates access and is audit-logged.",
      "تمام اقسام کے معطل اکاؤنٹس، نیز شکایات ڈیٹا سے اپیلیں۔ بحالی سے رسائی واپس ملتی ہے اور آڈٹ لاگ میں درج ہوتی ہے۔",
      "الحسابات الموقوفة من كل الأنواع، إضافة إلى الطعون من بيانات الشكاوى. الاستعادة تعيد الوصول وتُسجل في التدقيق.",
      "所有类型的停用账户，以及来自投诉数据的申诉。恢复将重新授予访问权限并记入审计日志。",
      "Akaun digantung merentas semua jenis, serta rayuan daripada data aduan. Pulihkan mengembalikan akses dan direkod dalam audit."],
    ["Suspended accounts", "معطل اکاؤنٹس", "الحسابات الموقوفة", "已停用账户", "Akaun digantung"],
    ["No suspended accounts.", "کوئی معطل اکاؤنٹ نہیں۔", "لا توجد حسابات موقوفة.", "没有已停用账户。", "Tiada akaun digantung."],
    ["Appeals", "اپیلیں", "الطعون", "申诉", "Rayuan"],
    ["No appeals returned.", "کوئی اپیل واپس نہیں آئی۔", "لم تُرجع أي طعون.", "未返回申诉。", "Tiada rayuan dipulangkan."],
    ["Show", "دکھائیں", "عرض", "显示", "Tunjuk"],
    ["Permanent record of staff and CEO actions in plain words, including account previews and password-reset requests.",
      "عملے اور CEO اقدامات کا ناقابل تبدیل ریکارڈ، بشمول دیکھنے کے سیشن اور پاس ورڈ دوبارہ ترتیب درخواستیں۔",
      "سجل غير قابل للتغيير لإجراءات الموظفين والرئيس التنفيذي، بما في ذلك جلسات العرض باسم وطلبات إعادة تعيين كلمة المرور.",
      "员工和 CEO 操作的不可变记录，包括以此身份查看会话和密码重置请求。",
      "Rekod tidak boleh ubah tindakan kakitangan dan CEO, termasuk sesi lihat-sebagai dan permintaan set semula kata laluan."],
    ["Audit entries", "آڈٹ اندراجات", "إدخالات التدقيق", "审计条目", "Entri audit"],
    ["No audit entries returned.", "کوئی آڈٹ اندراج واپس نہیں آیا۔", "لم تُرجع أي إدخالات تدقيق.", "未返回审计条目。", "Tiada entri audit dipulangkan."],
    ["No settings returned yet.", "ابھی کوئی ترتیبات واپس نہیں آئیں۔", "لم تُرجع أي إعدادات بعد.", "尚未返回设置。", "Tiada tetapan dipulangkan lagi."],
    ["Save {key}", "{key} محفوظ کریں", "حفظ {key}", "保存 {key}", "Simpan {key}"],
    ["Save setting {key}", "ترتیب {key} محفوظ کریں", "حفظ الإعداد {key}", "保存设置 {key}", "Simpan tetapan {key}"],
    ["New value: {value}", "نئی قدر: {value}", "القيمة الجديدة: {value}", "新值：{value}", "Nilai baharu: {value}"],
    ["Setting saved: {key}.", "ترتیب محفوظ: {key}۔", "تم حفظ الإعداد: {key}.", "设置已保存：{key}。", "Tetapan disimpan: {key}."],
    /* statuses / roles / enum values */
    ["Active", "فعال", "نشط", "活跃", "Aktif"],
    ["Pending", "زیر التوا", "قيد الانتظار", "待处理", "Belum selesai"],
    ["Approved", "منظور شدہ", "تمت الموافقة", "已批准", "Diluluskan"],
    ["Suspended", "معطل", "موقوف", "已停用", "Digantung"],
    ["Rejected", "مسترد", "مرفوض", "已拒绝", "Ditolak"],
    ["Banned", "پابندی شدہ", "محظور", "已封禁", "Disekat"],
    ["Changes Required", "تبدیلیاں درکار", "التغييرات مطلوبة", "需要修改", "Perubahan diperlukan"],
    ["Open", "کھلا", "مفتوح", "开放", "Terbuka"],
    ["Closed", "بند", "مغلق", "已关闭", "Ditutup"],
    ["In Progress", "جاری", "قيد التنفيذ", "进行中", "Dalam proses"],
    ["Resolved", "حل شدہ", "تم الحل", "已解决", "Diselesaikan"],
    ["Completed", "مکمل", "مكتمل", "已完成", "Selesai"],
    ["Cancelled", "منسوخ", "ملغي", "已取消", "Dibatalkan"],
    ["Canceled", "منسوخ", "ملغي", "已取消", "Dibatalkan"],
    ["Paid", "ادا شدہ", "مدفوع", "已付款", "Dibayar"],
    ["Unpaid", "غیر ادا شدہ", "غير مدفوع", "未付款", "Belum dibayar"],
    ["Failed", "ناکام", "فشل", "失败", "Gagal"],
    ["Succeeded", "کامیاب", "نجح", "成功", "Berjaya"],
    ["Refunded", "واپس شدہ", "تم الاسترداد", "已退款", "Dibayar balik"],
    ["Draft", "مسودہ", "مسودة", "草稿", "Draf"],
    ["Published", "شائع شدہ", "منشور", "已发布", "Disiarkan"],
    ["Verified", "تصدیق شدہ", "موثق", "已验证", "Disahkan"],
    ["Unverified", "غیر تصدیق شدہ", "غير موثق", "未验证", "Belum disahkan"],
    ["Expired", "ختم شدہ", "منتهي", "已过期", "Tamat tempoh"],
    ["Trial", "آزمائشی", "تجريبي", "试用", "Percubaan"],
    ["Free", "مفت", "مجاني", "免费", "Percuma"],
    ["Premium", "پریمیم", "المميز", "高级", "Premium"],
    ["New", "نیا", "جديد", "新建", "Baharu"],
    ["Student", "طالب علم", "طالب", "学生", "Pelajar"],
    ["Teacher", "استاد", "معلم", "教师", "Guru"],
    ["Academy", "اکیڈمی", "أكاديمية", "学院", "Akademi"],
    ["Company", "کمپنی", "شركة", "公司", "Syarikat"],
    ["Ceo", "CEO", "الرئيس التنفيذي", "CEO", "CEO"],
    ["Super Admin", "Super Admin", "المشرف الأعلى", "超级管理员", "Super Admin"],
    ["Admin", "Admin", "المشرف", "管理员", "Admin"],
    /* common column / stat labels */
    ["Email", "ای میل", "البريد الإلكتروني", "邮箱", "E-mel"],
    ["Role", "کردار", "الدور", "角色", "Peranan"],
    ["Kind", "قسم", "النوع", "类型", "Jenis"],
    ["Type", "قسم", "النوع", "类型", "Jenis"],
    ["Subject", "مضمون", "المادة", "科目", "Subjek"],
    ["Reference", "حوالہ", "المرجع", "参考编号", "Rujukan"],
    ["Ticket Number", "ٹکٹ نمبر", "رقم التذكرة", "工单编号", "Nombor tiket"],
    ["Complaint Number", "شکایت نمبر", "رقم الشكوى", "投诉编号", "Nombor aduan"],
    ["Display Name", "ظاہری نام", "اسم العرض", "显示名称", "Nama paparan"],
    ["Full Name", "مکمل نام", "الاسم الكامل", "全名", "Nama penuh"],
    ["Country Code", "ملک کوڈ", "رمز الدولة", "国家代码", "Kod negara"],
    ["Created At", "بنایا گیا", "تاريخ الإنشاء", "创建时间", "Dicipta pada"],
    ["Updated At", "تازہ کیا گیا", "تاريخ التحديث", "更新时间", "Dikemas kini pada"],
    ["Date", "تاریخ", "التاريخ", "日期", "Tarikh"],
    ["Amount", "رقم", "المبلغ", "金额", "Jumlah"],
    ["Total", "کل", "المجموع", "总计", "Jumlah keseluruhan"],
    ["Description", "تفصیل", "الوصف", "描述", "Penerangan"],
    ["Action", "اقدام", "الإجراء", "操作", "Tindakan"],
    ["Decision", "فیصلہ", "القرار", "决定", "Keputusan"],
    ["Document Type", "دستاویز کی قسم", "نوع المستند", "文件类型", "Jenis dokumen"],
    ["Document", "دستاویز", "المستند", "文件", "Dokumen"],
    ["Documents", "دستاویزات", "المستندات", "文件", "Dokumen"],
    ["Providers", "فراہم کنندگان", "مقدمو الخدمة", "提供者", "Penyedia"],
    ["Queue", "قطار", "القائمة", "队列", "Barisan"],
    ["Items", "اشیاء", "العناصر", "项目", "Item"],
    ["Rows", "قطاریں", "الصفوف", "行", "Baris"],
    ["Users", "صارفین", "المستخدمون", "用户", "Pengguna"],
    ["Tutors", "استاد", "المعلمون", "导师", "Tutor"],
    ["Institutes", "ادارے", "المعاهد", "机构", "Institut"],
    ["Requirements", "ضروریات", "المتطلبات", "需求", "Keperluan"],
    ["Bookings", "بکنگز", "الحجوزات", "预订", "Tempahan"],
    ["Classes", "کلاسز", "الحصص", "课程", "Kelas"],
    ["Complaints", "شکایات", "الشكاوى", "投诉", "Aduan"],
    ["Tickets", "ٹکٹ", "التذاكر", "工单", "Tiket"],
    ["Campaigns", "مہمات", "الحملات", "活动", "Kempen"],
    ["Transactions", "لین دین", "المعاملات", "交易", "Transaksi"],
    ["Payments", "ادائیگیاں", "المدفوعات", "付款", "Pembayaran"],
    ["Invoices", "رسیدیں", "الفواتير", "发票", "Invois"],
    ["Payouts", "ادائیگیاں", "المدفوعات الصادرة", "支出", "Bayaran keluar"],
    ["Revenue", "آمدنی", "الإيرادات", "收入", "Hasil"],
    ["Commission", "کمیشن", "العمولة", "佣金", "Komisen"],
    ["Refund", "واپسی", "الاسترداد", "退款", "Bayaran balik"],
    ["Refunds", "واپسیاں", "المبالغ المستردة", "退款", "Bayaran balik"],
    ["Balance", "بیلنس", "الرصيد", "余额", "Baki"],
    ["Count", "تعداد", "العدد", "数量", "Bilangan"],
    ["Summary", "خلاصہ", "الملخص", "摘要", "Ringkasan"],
    ["Key", "کلید", "المفتاح", "键", "Kunci"],
    ["Value", "قدر", "القيمة", "值", "Nilai"],
    ["Group", "گروپ", "المجموعة", "组", "Kumpulan"],
    ["Category", "زمرہ", "الفئة", "类别", "Kategori"],
    ["Section", "سیکشن", "القسم", "部分", "Bahagian"],
    ["Setting", "ترتیب", "الإعداد", "设置", "Tetapan"],
    ["Settings", "ترتیبات", "الإعدادات", "设置", "Tetapan"],
    ["Priority", "ترجیح", "الأولوية", "优先级", "Keutamaan"],
    ["Urgent", "فوری", "عاجل", "紧急", "Segera"],
    ["Alerts", "انتباہات", "التنبيهات", "提醒", "Amaran"],
    ["Recent", "حالیہ", "الأخير", "最近", "Terkini"],
    ["Daily", "روزانہ", "يومي", "每日", "Harian"],
    ["Monthly", "ماہانہ", "شهري", "每月", "Bulanan"],
    ["Series", "سلسلہ", "السلسلة", "系列", "Siri"],
    ["By Day", "دن کے مطابق", "حسب اليوم", "按天", "Mengikut hari"],
    ["By Month", "مہینے کے مطابق", "حسب الشهر", "按月", "Mengikut bulan"],
    ["Mark all read","سب پڑھا ہوا نشان لگائیں","وضع علامة مقروء على الكل","全部标为已读","Tandai semua dibaca"],
    ["Document row exists but the file is missing in storage. Ask the user to re-upload it.","دستاویز کا ریکارڈ موجود ہے لیکن فائل اسٹوریج میں نہیں ملی۔ صارف سے دوبارہ اپ لوڈ کرنے کو کہیں۔","سجل المستند موجود لكن الملف مفقود في التخزين. اطلب من المستخدم إعادة رفعه.","文档记录存在，但存储中缺少文件。请让用户重新上传。","Rekod dokumen wujud tetapi fail tiada dalam storan. Minta pengguna muat naik semula."],
    ["Ready for final approval","حتمی منظوری کے لیے تیار","جاهز للموافقة النهائية","已准备好最终批准","Sedia untuk kelulusan akhir"],
    ["Not ready","تیار نہیں","غير جاهز","未准备好","Belum sedia"],
    ["Missing","باقی","ناقص","缺少","Tiada"],
    ["Final approval is blocked until these are complete: {missing}. Decide the documents first, or ask for changes.","جب تک یہ مکمل نہ ہوں حتمی منظوری رکھی ہوئی ہے: {missing}۔ پہلے دستاویزات کا فیصلہ کریں یا تبدیلی مانگیں۔","الموافقة النهائية محظورة حتى تكتمل هذه: {missing}. قرر بشأن المستندات أولاً أو اطلب تغييرات.","在这些完成之前最终批准被阻止：{missing}。请先处理文档或要求修改。","Kelulusan akhir disekat sehingga ini lengkap: {missing}. Putuskan dokumen dahulu atau minta perubahan."],
    ["Ads controls","اشتہارات کنٹرول","عناصر التحكم في الإعلانات","广告控制","Kawalan iklan"],
    ["Ads enabled","اشتہارات فعال","الإعلانات مفعلة","广告已启用","Iklan didayakan"],
    ["Ranking weight stays 0 and payments stay OFF.","رینکنگ وزن 0 رہے گا اور ادائیگیاں بند رہیں گی۔","يبقى وزن الترتيب 0 وتبقى المدفوعات معطلة.","排名权重保持 0，付款保持关闭。","Berat kedudukan kekal 0 dan pembayaran kekal MATI."],
    ["Ad label","اشتہار لیبل","تسمية الإعلان","广告标签","Label iklan"],
    ["Ads {state}, label “{label}”. Ranking weight stays 0 and payments stay OFF.","اشتہارات {state}، لیبل ”{label}“۔ رینکنگ وزن 0 رہے گا اور ادائیگیاں بند رہیں گی۔","الإعلانات {state}، التسمية «{label}». يبقى وزن الترتيب 0 وتبقى المدفوعات معطلة.","广告 {state}，标签“{label}”。排名权重保持 0，付款保持关闭。","Iklan {state}, label “{label}”. Berat kedudukan kekal 0 dan pembayaran kekal MATI."],
    ["Real campaigns: {real} · Test campaigns: {test} · Pending real: {pending}","اصل مہمات: {real} · ٹیسٹ مہمات: {test} · زیر التوا اصل: {pending}","الحملات الحقيقية: {real} · حملات الاختبار: {test} · المعلقة الحقيقية: {pending}","真实活动：{real} · 测试活动：{test} · 待处理真实：{pending}","Kempen sebenar: {real} · Kempen ujian: {test} · Sebenar tertunda: {pending}"],
    ["Real courses","اصل کورسز","الدورات الحقيقية","真实课程","Kursus sebenar"],
    ["Real approved","اصل منظور شدہ","المعتمدة الحقيقية","真实已批准","Sebenar diluluskan"],
    ["Test courses","ٹیسٹ کورسز","دورات الاختبار","测试课程","Kursus ujian"],
    ["Include test courses","ٹیسٹ کورسز شامل کریں","تضمين دورات الاختبار","包含测试课程","Sertakan kursus ujian"],
    ["No courses found.","کوئی کورس نہیں ملا۔","لم يتم العثور على دورات.","未找到课程。","Tiada kursus ditemui."],
    ["One definition everywhere: account suspension, listing suspension, or either. Real and test accounts are shown separately. Restore reinstates access and is audit-logged.","ہر جگہ ایک ہی تعریف: اکاؤنٹ معطلی، لسٹنگ معطلی، یا دونوں میں سے کوئی۔ اصل اور ٹیسٹ اکاؤنٹس الگ دکھائے جاتے ہیں۔ بحالی رسائی واپس دیتی ہے اور آڈٹ میں درج ہوتی ہے۔","تعريف واحد في كل مكان: تعليق الحساب أو تعليق القائمة أو أي منهما. تظهر الحسابات الحقيقية والاختبارية منفصلة. الاستعادة تعيد الوصول وتسجل في التدقيق.","处处一个定义：账户暂停、列表暂停或任一。真实和测试账户分开显示。恢复将恢复访问并记录审计。","Satu definisi di mana-mana: penggantungan akaun, penggantungan penyenaraian, atau mana-mana. Akaun sebenar dan ujian ditunjukkan berasingan. Pulihkan mengembalikan akses dan direkod audit."],
    ["Real — account","اصل — اکاؤنٹ","حقيقي — حساب","真实 — 账户","Sebenar — akaun"],
    ["Real — any","اصل — کوئی بھی","حقيقي — أي","真实 — 任意","Sebenar — mana-mana"],
    ["Test — account","ٹیسٹ — اکاؤنٹ","اختبار — حساب","测试 — 账户","Ujian — akaun"],
    ["Test — any","ٹیسٹ — کوئی بھی","اختبار — أي","测试 — 任意","Ujian — mana-mana"],
    ["Suspended accounts","معطل اکاؤنٹس","الحسابات المعلقة","已暂停账户","Akaun digantung"],
    ["No suspended accounts.","کوئی معطل اکاؤنٹ نہیں۔","لا توجد حسابات معلقة.","没有已暂停的账户。","Tiada akaun digantung."],
    ["Suspension actions history","معطلی اقدامات کی تاریخ","سجل إجراءات التعليق","暂停操作历史","Sejarah tindakan penggantungan"],
    ["Assigned","تفویض شدہ","معيّن","已分配","Ditugaskan"],
    ["Urgent unassigned","فوری غیر تفویض شدہ","عاجل غير معيّن","紧急未分配","Segera belum ditugaskan"],
    ["Audit entries","آڈٹ اندراجات","إدخالات التدقيق","审计条目","Entri audit"],
    ["Role dashboard (read-only)","کردار ڈیش بورڈ (صرف پڑھنے کے لیے)","لوحة تحكم الدور (للقراءة فقط)","角色仪表板（只读）","Papan pemuka peranan (baca sahaja)"],
    ["Approval readiness","منظوری کی تیاری","جاهزية الموافقة","批准准备情况","Kesediaan kelulusan"],
    ["Open tasks","کھلے کام","المهام المفتوحة","未完成任务","Tugasan terbuka"],
    ["Request","درخواست","الطلب","请求","Permintaan"],
    ["Real: {real} · Test/demo: {test}. Test accounts are listed separately and are not counted as real users here.","اصل: {real} · ٹیسٹ/ڈیمو: {test}۔ ٹیسٹ اکاؤنٹس الگ درج ہیں اور یہاں اصل صارفین میں شمار نہیں ہوتے۔","حقيقي: {real} · اختبار/تجريبي: {test}. تدرج حسابات الاختبار منفصلة ولا تحسب كمستخدمين حقيقيين هنا.","真实：{real} · 测试/演示：{test}。测试账户单独列出，不计为真实用户。","Sebenar: {real} · Ujian/demo: {test}. Akaun ujian disenaraikan berasingan dan tidak dikira sebagai pengguna sebenar di sini."],
    /* CEO audit frontend additions (2026-12-20) */
    ["Academies & companies — final approval", "اکیڈمیاں اور کمپنیاں — حتمی منظوری", "الأكاديميات والشركات — الموافقة النهائية", "学院与公司——最终审批", "Akademi & syarikat — kelulusan akhir"],
    ["Account", "اکاؤنٹ", "الحساب", "账户", "Akaun"],
    ["Active restrictions", "فعال پابندیاں", "القيود النشطة", "有效限制", "Sekatan aktif"],
    ["Ad campaigns", "اشتہاری مہمات", "الحملات الإعلانية", "广告活动", "Kempen iklan"],
    ["Ad campaigns are record-only while payments are OFF: budgets are credits, ranking weight is 0, and a paid placement never counts as Verified. Approve or reject pending campaigns, pause/resume/end live ones, and read real metrics.", "ادائیگیاں بند ہونے تک اشتہاری مہمات صرف ریکارڈ ہیں: بجٹ کریڈٹ ہیں، درجہ بندی کا وزن 0 ہے، اور ادا شدہ جگہ کبھی تصدیق شدہ نہیں گنی جاتی۔ زیر التواء مہمات منظور یا مسترد کریں، جاری مہمات روکیں/جاری کریں/ختم کریں، اور اصل اعداد دیکھیں۔", "الحملات الإعلانية للسجل فقط أثناء إيقاف المدفوعات: الميزانيات أرصدة، ووزن الترتيب 0، والموضع المدفوع لا يُعد موثّقًا أبدًا. وافق على الحملات المعلقة أو ارفضها، وأوقف الجارية أو استأنفها أو أنهها، واقرأ المقاييس الحقيقية.", "付款关闭期间广告活动仅作记录：预算为积分，排名权重为0，付费展示永不算作已验证。批准或拒绝待审活动，暂停/恢复/结束进行中的活动，并查看真实数据。", "Kempen iklan hanya rekod semasa pembayaran OFF: bajet ialah kredit, pemberat ranking 0, dan penempatan berbayar tidak pernah dikira Disahkan. Luluskan atau tolak kempen tertunda, jeda/sambung/tamatkan yang aktif, dan baca metrik sebenar."],
    ["All", "تمام", "الكل", "全部", "Semua"],
    ["All tickets", "تمام ٹکٹ", "كل التذاكر", "全部工单", "Semua tiket"],
    ["Ask changes", "تبدیلی مانگیں", "طلب تغييرات", "要求修改", "Minta perubahan"],
    ["Assign to", "تفویض کریں", "إسناد إلى", "分配给", "Tugaskan kepada"],
    ["Assigned to", "تفویض شدہ", "مُسند إلى", "已分配给", "Ditugaskan kepada"],
    ["Assignment & escalation history", "تفویض اور بڑھوتری کی تاریخ", "سجل الإسناد والتصعيد", "分配与升级历史", "Sejarah tugasan & eskalasi"],
    ["Assignment saved.", "تفویض محفوظ ہو گئی۔", "تم حفظ الإسناد.", "分配已保存。", "Tugasan disimpan."],
    ["Avg first response (hours)", "اوسط پہلا جواب (گھنٹے)", "متوسط أول رد (ساعات)", "平均首次响应（小时）", "Purata respons pertama (jam)"],
    ["Blue tick requests (free)", "نیلے ٹک کی درخواستیں (مفت)", "طلبات العلامة الزرقاء (مجانية)", "蓝标申请（免费）", "Permintaan tanda biru (percuma)"],
    ["Budget (credits)", "بجٹ (کریڈٹ)", "الميزانية (أرصدة)", "预算（积分）", "Bajet (kredit)"],
    ["By assignee", "تفویض شدہ کے حساب سے", "حسب المُسند إليه", "按处理人", "Mengikut penerima tugasan"],
    ["By priority", "ترجیح کے حساب سے", "حسب الأولوية", "按优先级", "Mengikut keutamaan"],
    ["By queue", "قطار کے حساب سے", "حسب القائمة", "按队列", "Mengikut barisan"],
    ["By status", "حالت کے حساب سے", "حسب الحالة", "按状态", "Mengikut status"],
    ["CEO actions history", "CEO اقدامات کی تاریخ", "سجل إجراءات الرئيس التنفيذي", "CEO 操作历史", "Sejarah tindakan CEO"],
    ["CEO support report", "CEO سپورٹ رپورٹ", "تقرير دعم الرئيس التنفيذي", "CEO 支持报告", "Laporan sokongan CEO"],
    ["Campaigns past their end date are marked expired.", "ختم تاریخ گزرنے والی مہمات ختم شدہ نشان زد ہو جائیں گی۔", "تُعلَّم الحملات التي تجاوزت تاريخ انتهائها كمنتهية.", "超过结束日期的活动将被标记为已过期。", "Kempen melepasi tarikh tamat ditanda luput."],
    ["Change…", "بدلیں…", "تغيير…", "更改…", "Tukar…"],
    ["Current status", "موجودہ حالت", "الحالة الحالية", "当前状态", "Status semasa"],
    ["Document link did not open.", "دستاویز کا لنک نہیں کھلا۔", "لم يفتح رابط المستند.", "文档链接未能打开。", "Pautan dokumen tidak dibuka."],
    ["Document viewer", "دستاویز دیکھنے والا", "عارض المستندات", "文档查看器", "Penonton dokumen"],
    ["Document: {kind}. This decision is audit-logged and the user is notified.", "دستاویز: {kind}۔ یہ فیصلہ آڈٹ لاگ میں درج ہوگا اور صارف کو اطلاع ملے گی۔", "المستند: {kind}. يُسجَّل هذا القرار في التدقيق ويُبلَّغ المستخدم.", "文档：{kind}。此决定将记入审计日志并通知用户。", "Dokumen: {kind}. Keputusan ini direkod dalam audit dan pengguna dimaklumkan."],
    ["Documents approved", "منظور شدہ دستاویزات", "المستندات المعتمدة", "已批准文档", "Dokumen diluluskan"],
    ["Documents waiting", "منتظر دستاویزات", "المستندات المنتظرة", "等待中的文档", "Dokumen menunggu"],
    ["Done", "ہو گیا", "تم", "完成", "Selesai"],
    ["Done.", "ہو گیا۔", "تم.", "完成。", "Selesai."],
    ["Edit was not saved — the database refused it.", "ترمیم محفوظ نہیں ہوئی — ڈیٹا بیس نے رد کر دیا۔", "لم يُحفظ التعديل — رفضته قاعدة البيانات.", "编辑未保存——数据库拒绝了。", "Suntingan tidak disimpan — pangkalan data menolaknya."],
    ["End campaign", "مہم ختم کریں", "إنهاء الحملة", "结束活动", "Tamatkan kempen"],
    ["Escalate", "بڑھائیں", "تصعيد", "升级", "Eskalasi"],
    ["Escalate to Admin", "ایڈمن کو بڑھائیں", "تصعيد إلى المشرف", "升级给管理员", "Eskalasi kepada Admin"],
    ["Escalate to Super Admin", "سپر ایڈمن کو بڑھائیں", "تصعيد إلى المشرف الأعلى", "升级给超级管理员", "Eskalasi kepada Super Admin"],
    ["Escalated.", "بڑھا دیا گیا۔", "تم التصعيد.", "已升级。", "Dieskalasi."],
    ["Expire finished campaigns", "ختم شدہ مہمات ختم کریں", "إنهاء الحملات المنتهية", "过期已结束活动", "Luputkan kempen tamat"],
    ["Final approval is separate from document decisions: check each document in the viewer, decide the documents, then give the final approval. Every decision needs a reason where shown and is audit-logged. Blue tick is free; verification is by Admin/Super Admin/CEO only.", "حتمی منظوری دستاویز فیصلوں سے الگ ہے: ہر دستاویز دیکھنے والے میں جانچیں، دستاویزات کا فیصلہ کریں، پھر حتمی منظوری دیں۔ ہر فیصلہ جہاں دکھایا گیا ہے وجہ چاہتا ہے اور آڈٹ لاگ میں درج ہوتا ہے۔ نیلا ٹک مفت ہے؛ تصدیق صرف ایڈمن/سپر ایڈمن/CEO کرتے ہیں۔", "الموافقة النهائية منفصلة عن قرارات المستندات: افحص كل مستند في العارض، وقرر بشأن المستندات، ثم امنح الموافقة النهائية. كل قرار يحتاج سببًا حيث يُطلب ويُسجَّل في التدقيق. العلامة الزرقاء مجانية؛ والتحقق من المشرف/المشرف الأعلى/الرئيس التنفيذي فقط.", "最终审批与文档决定分开：在查看器中检查每份文档，决定文档，然后给予最终批准。每个决定在需要时须填写原因并记入审计日志。蓝标免费；验证仅由管理员/超级管理员/CEO进行。", "Kelulusan akhir berasingan daripada keputusan dokumen: semak setiap dokumen dalam penonton, putuskan dokumen, kemudian beri kelulusan akhir. Setiap keputusan memerlukan sebab di mana ditunjukkan dan direkod dalam audit. Tanda biru percuma; pengesahan hanya oleh Admin/Super Admin/CEO."],
    ["Final approval makes this account public and bookable. Check the documents first — approval is audit-logged and the user is notified.", "حتمی منظوری سے یہ اکاؤنٹ عوامی اور بکنگ کے قابل ہو جائے گا۔ پہلے دستاویزات جانچیں — منظوری آڈٹ لاگ میں درج ہوگی اور صارف کو اطلاع ملے گی۔", "الموافقة النهائية تجعل هذا الحساب عامًا وقابلًا للحجز. افحص المستندات أولًا — تُسجَّل الموافقة في التدقيق ويُبلَّغ المستخدم.", "最终批准将使此账户公开并可预订。请先检查文档——批准将记入审计日志并通知用户。", "Kelulusan akhir menjadikan akaun ini awam dan boleh ditempah. Semak dokumen dahulu — kelulusan direkod dalam audit dan pengguna dimaklumkan."],
    ["Final approve", "حتمی منظوری دیں", "موافقة نهائية", "最终批准", "Lulus akhir"],
    ["First response", "پہلا جواب", "أول رد", "首次响应", "Respons pertama"],
    ["Give blue tick", "نیلا ٹک دیں", "منح العلامة الزرقاء", "给予蓝标", "Beri tanda biru"],
    ["HR inbox", "HR ان باکس", "صندوق الموارد البشرية", "HR 收件箱", "Peti masuk HR"],
    ["History", "تاریخ", "السجل", "历史", "Sejarah"],
    ["I confirm: send the password reset email to {email} now.", "میں تصدیق کرتا ہوں: پاس ورڈ ری سیٹ ای میل ابھی {email} پر بھیجیں۔", "أؤكد: أرسل بريد إعادة تعيين كلمة المرور إلى {email} الآن.", "我确认：立即将密码重置邮件发送到 {email}。", "Saya sahkan: hantar e-mel set semula kata laluan ke {email} sekarang."],
    ["Identity check", "شناخت کی جانچ", "فحص الهوية", "身份核查", "Semakan identiti"],
    ["Kept separate from real accounts and real totals.", "اصل اکاؤنٹس اور اصل مجموعوں سے الگ رکھے گئے ہیں۔", "تُحفظ منفصلة عن الحسابات الحقيقية والمجاميع الحقيقية.", "与真实账户和真实总数分开。", "Disimpan berasingan daripada akaun sebenar dan jumlah sebenar."],
    ["Metrics", "اعداد", "المقاييس", "数据", "Metrik"],
    ["New status: {status}", "نئی حالت: {status}", "الحالة الجديدة: {status}", "新状态：{status}", "Status baharu: {status}"],
    ["New tickets land in the HR inbox first. HR solves them or escalates to Admin / Super Admin. As CEO you can assign, reprioritise, reply, escalate and read the full history here.", "نئے ٹکٹ پہلے HR ان باکس میں آتے ہیں۔ HR انہیں حل کرتا ہے یا ایڈمن/سپر ایڈمن کو بڑھاتا ہے۔ CEO کے طور پر آپ یہاں تفویض، ترجیح، جواب، بڑھوتری اور پوری تاریخ دیکھ سکتے ہیں۔", "تصل التذاكر الجديدة إلى صندوق الموارد البشرية أولًا. تحلها الموارد البشرية أو تصعّدها إلى المشرف/المشرف الأعلى. بصفتك الرئيس التنفيذي يمكنك الإسناد وتغيير الأولوية والرد والتصعيد وقراءة السجل الكامل هنا.", "新工单先进入 HR 收件箱。HR 解决或升级给管理员/超级管理员。作为 CEO，您可在此分配、调整优先级、回复、升级并查看完整历史。", "Tiket baharu masuk ke peti masuk HR dahulu. HR menyelesaikannya atau eskalasi kepada Admin/Super Admin. Sebagai CEO anda boleh tugaskan, ubah keutamaan, balas, eskalasi dan baca sejarah penuh di sini."],
    ["Next", "اگلا", "التالي", "下一个", "Seterusnya"],
    ["No activity counts returned.", "کوئی سرگرمی گنتی نہیں ملی۔", "لم تُرجع أعداد نشاط.", "未返回活动计数。", "Tiada kiraan aktiviti dipulangkan."],
    ["No assignment changes recorded yet.", "ابھی تفویض کی کوئی تبدیلی درج نہیں۔", "لا تغييرات إسناد مسجلة بعد.", "尚无分配变更记录。", "Tiada perubahan tugasan direkodkan lagi."],
    ["No blue-tick requests waiting.", "نیلے ٹک کی کوئی درخواست منتظر نہیں۔", "لا طلبات علامة زرقاء منتظرة.", "没有等待中的蓝标申请。", "Tiada permintaan tanda biru menunggu."],
    ["No campaigns in this status.", "اس حالت میں کوئی مہم نہیں۔", "لا حملات في هذه الحالة.", "此状态下没有活动。", "Tiada kempen dalam status ini."],
    ["No documents uploaded yet.", "ابھی کوئی دستاویز اپ لوڈ نہیں ہوئی۔", "لا مستندات مرفوعة بعد.", "尚未上传文档。", "Tiada dokumen dimuat naik lagi."],
    ["No file is attached to this document record yet.", "اس دستاویز ریکارڈ کے ساتھ ابھی کوئی فائل منسلک نہیں۔", "لا ملف مرفق بسجل المستند هذا بعد.", "此文档记录尚未附带文件。", "Tiada fail dilampirkan pada rekod dokumen ini lagi."],
    ["No replies yet.", "ابھی کوئی جواب نہیں۔", "لا ردود بعد.", "尚无回复。", "Tiada balasan lagi."],
    ["No test accounts found.", "کوئی ٹیسٹ اکاؤنٹ نہیں ملا۔", "لم تُوجد حسابات اختبار.", "未找到测试账户。", "Tiada akaun ujian ditemui."],
    ["No tickets in this inbox.", "اس ان باکس میں کوئی ٹکٹ نہیں۔", "لا تذاكر في هذا الصندوق.", "此收件箱中没有工单。", "Tiada tiket dalam peti masuk ini."],
    ["OFF", "بند", "إيقاف", "关闭", "OFF"],
    ["OFF — locked", "بند — مقفل", "إيقاف — مقفل", "关闭——已锁定", "OFF — dikunci"],
    ["Off", "بند", "إيقاف", "关", "Off"],
    ["On", "چالو", "تشغيل", "开", "On"],
    ["One value per line.", "ہر سطر میں ایک قدر۔", "قيمة واحدة في كل سطر.", "每行一个值。", "Satu nilai setiap baris."],
    ["Open document", "دستاویز کھولیں", "فتح المستند", "打开文档", "Buka dokumen"],
    ["Open tickets", "کھلے ٹکٹ", "التذاكر المفتوحة", "开放工单", "Tiket terbuka"],
    ["Opened", "کھلا", "فُتح", "已打开", "Dibuka"],
    ["Overview", "جائزہ", "نظرة عامة", "概览", "Gambaran keseluruhan"],
    ["Password reset email sent", "پاس ورڈ ری سیٹ ای میل بھیج دی گئی", "تم إرسال بريد إعادة تعيين كلمة المرور", "密码重置邮件已发送", "E-mel set semula kata laluan dihantar"],
    ["Password reset email was NOT sent.", "پاس ورڈ ری سیٹ ای میل نہیں بھیجی گئی۔", "لم يُرسل بريد إعادة تعيين كلمة المرور.", "密码重置邮件未发送。", "E-mel set semula kata laluan TIDAK dihantar."],
    ["Pause", "روکیں", "إيقاف مؤقت", "暂停", "Jeda"],
    ["Payment", "ادائیگی", "الدفع", "付款", "Pembayaran"],
    ["Payments stay OFF until Stripe verification, testing and final owner approval.", "ادائیگیاں Stripe تصدیق، ٹیسٹنگ اور مالک کی حتمی منظوری تک بند رہیں گی۔", "تبقى المدفوعات متوقفة حتى تحقق Stripe والاختبار وموافقة المالك النهائية.", "付款在 Stripe 验证、测试和所有者最终批准之前保持关闭。", "Pembayaran kekal OFF sehingga pengesahan Stripe, ujian dan kelulusan akhir pemilik."],
    ["Payments stay OFF until Stripe verification, testing and final owner approval. No setting here can switch payments on.", "ادائیگیاں Stripe تصدیق، ٹیسٹنگ اور مالک کی حتمی منظوری تک بند رہیں گی۔ یہاں کی کوئی ترتیب ادائیگیاں چالو نہیں کر سکتی۔", "تبقى المدفوعات متوقفة حتى تحقق Stripe والاختبار وموافقة المالك النهائية. لا إعداد هنا يمكنه تشغيل المدفوعات.", "付款在 Stripe 验证、测试和所有者最终批准之前保持关闭。此处任何设置都不能开启付款。", "Pembayaran kekal OFF sehingga pengesahan Stripe, ujian dan kelulusan akhir pemilik. Tiada tetapan di sini boleh menghidupkan pembayaran."],
    ["Payments stay OFF. This only changes the campaign record and visibility.", "ادائیگیاں بند رہیں گی۔ اس سے صرف مہم کا ریکارڈ اور نمائش بدلتی ہے۔", "تبقى المدفوعات متوقفة. هذا يغيّر سجل الحملة وظهورها فقط.", "付款保持关闭。此操作仅更改活动记录和可见性。", "Pembayaran kekal OFF. Ini hanya mengubah rekod dan keterlihatan kempen."],
    ["Permissions", "اجازتیں", "الأذونات", "权限", "Kebenaran"],
    ["Previous", "پچھلا", "السابق", "上一个", "Sebelumnya"],
    ["Priority saved.", "ترجیح محفوظ ہو گئی۔", "تم حفظ الأولوية.", "优先级已保存。", "Keutamaan disimpan."],
    ["Qualification check", "قابلیت کی جانچ", "فحص المؤهلات", "资格核查", "Semakan kelayakan"],
    ["Real accounts (test accounts separate)", "اصل اکاؤنٹس (ٹیسٹ اکاؤنٹس الگ)", "الحسابات الحقيقية (حسابات الاختبار منفصلة)", "真实账户（测试账户分开）", "Akaun sebenar (akaun ujian berasingan)"],
    ["Real: {real} · Test/demo: {test}. Test accounts are listed separately and are not counted as real users here.", "اصل: {real} · ٹیسٹ/ڈیمو: {test}۔ ٹیسٹ اکاؤنٹس الگ درج ہیں اور یہاں اصل صارفین میں نہیں گنے جاتے۔", "الحقيقية: {real} · الاختبار/التجريبية: {test}. حسابات الاختبار مدرجة منفصلة ولا تُحسب مستخدمين حقيقيين هنا.", "真实：{real} · 测试/演示：{test}。测试账户单独列出，不计入此处真实用户。", "Sebenar: {real} · Ujian/demo: {test}. Akaun ujian disenaraikan berasingan dan tidak dikira pengguna sebenar di sini."],
    ["Referral / affiliate / promotion settings", "حوالہ / ملحق / پروموشن ترتیبات", "إعدادات الإحالة/التسويق بالعمولة/الترويج", "推荐/联盟/推广设置", "Tetapan rujukan / afiliasi / promosi"],
    ["Rejection closes this application. Write the reason the user will read.", "مسترد کرنے سے یہ درخواست بند ہو جائے گی۔ وہ وجہ لکھیں جو صارف پڑھے گا۔", "الرفض يغلق هذا الطلب. اكتب السبب الذي سيقرأه المستخدم.", "拒绝将关闭此申请。请填写用户将看到的原因。", "Penolakan menutup permohonan ini. Tulis sebab yang akan dibaca pengguna."],
    ["Replies", "جوابات", "الردود", "回复", "Balasan"],
    ["Reply sent.", "جواب بھیج دیا گیا۔", "تم إرسال الرد.", "回复已发送。", "Balasan dihantar."],
    ["Reply to user", "صارف کو جواب دیں", "الرد على المستخدم", "回复用户", "Balas kepada pengguna"],
    ["Resume", "جاری کریں", "استئناف", "恢复", "Sambung"],
    ["Send reply", "جواب بھیجیں", "إرسال الرد", "发送回复", "Hantar balasan"],
    ["Send reset email", "ری سیٹ ای میل بھیجیں", "إرسال بريد إعادة التعيين", "发送重置邮件", "Hantar e-mel set semula"],
    ["Sending…", "بھیجا جا رہا ہے…", "جارٍ الإرسال…", "发送中…", "Menghantar…"],
    ["Sent", "بھیج دیا گیا", "تم الإرسال", "已发送", "Dihantar"],
    ["Sent at", "بھیجا گیا وقت", "أُرسل في", "发送时间", "Dihantar pada"],
    ["Share this ticket with {role}. HR history stays attached.", "یہ ٹکٹ {role} کے ساتھ بانٹیں۔ HR تاریخ ساتھ رہے گی۔", "شارك هذه التذكرة مع {role}. يبقى سجل الموارد البشرية مرفقًا.", "将此工单共享给 {role}。HR 历史将保留。", "Kongsi tiket ini dengan {role}. Sejarah HR kekal dilampirkan."],
    ["Spent (credits)", "خرچ (کریڈٹ)", "المنفق (أرصدة)", "已花费（积分）", "Dibelanjakan (kredit)"],
    ["Staff account", "عملہ اکاؤنٹ", "حساب الموظفين", "员工账户", "Akaun kakitangan"],
    ["Status saved.", "حالت محفوظ ہو گئی۔", "تم حفظ الحالة.", "状态已保存。", "Status disimpan."],
    ["Subscriptions", "سبسکرپشنز", "الاشتراكات", "订阅", "Langganan"],
    ["Switches, dropdowns and number boxes only — no raw code to edit. Every save asks for confirmation and is audit-logged. Money/pricing changes should be confirmed before saving.", "صرف سوئچ، ڈراپ ڈاؤن اور نمبر خانے — کوئی خام کوڈ نہیں۔ ہر محفوظ تصدیق مانگتا ہے اور آڈٹ لاگ میں درج ہوتا ہے۔ رقم/قیمت تبدیلیاں محفوظ کرنے سے پہلے تصدیق کریں۔", "مفاتيح وقوائم منسدلة وخانات أرقام فقط — لا كود خام للتحرير. كل حفظ يطلب تأكيدًا ويُسجَّل في التدقيق. يجب تأكيد تغييرات المال/التسعير قبل الحفظ.", "只有开关、下拉菜单和数字框——无需编辑原始代码。每次保存都会要求确认并记入审计日志。金额/价格更改应在保存前确认。", "Suis, menu lungsur dan kotak nombor sahaja — tiada kod mentah untuk disunting. Setiap simpan meminta pengesahan dan direkod dalam audit. Perubahan wang/harga patut disahkan sebelum menyimpan."],
    ["Teacher profile", "استاد پروفائل", "ملف المعلم", "教师资料", "Profil guru"],
    ["Teachers — final approval", "اساتذہ — حتمی منظوری", "المعلمون — الموافقة النهائية", "教师——最终审批", "Guru — kelulusan akhir"],
    ["Test / demo account — kept separate from real totals.", "ٹیسٹ/ڈیمو اکاؤنٹ — اصل مجموعوں سے الگ رکھا گیا ہے۔", "حساب اختبار/تجريبي — يُحفظ منفصلًا عن المجاميع الحقيقية.", "测试/演示账户——与真实总数分开。", "Akaun ujian/demo — disimpan berasingan daripada jumlah sebenar."],
    ["Test / demo accounts", "ٹیسٹ/ڈیمو اکاؤنٹس", "حسابات الاختبار/التجريبية", "测试/演示账户", "Akaun ujian/demo"],
    ["They open the link in that email and set their own new password. You never see it. This request is in the audit log. If the email does not arrive, ask them to check spam, then send again.", "وہ اس ای میل کا لنک کھول کر اپنا نیا پاس ورڈ خود مقرر کریں گے۔ آپ اسے کبھی نہیں دیکھتے۔ یہ درخواست آڈٹ لاگ میں ہے۔ ای میل نہ پہنچے تو اسپام دیکھنے کو کہیں، پھر دوبارہ بھیجیں۔", "يفتحون الرابط في ذلك البريد ويعيّنون كلمة مرورهم الجديدة بأنفسهم. لا تراها أبدًا. هذا الطلب في سجل التدقيق. إذا لم يصل البريد، اطلب منهم فحص البريد المزعج ثم أرسل مجددًا.", "他们打开邮件中的链接并自行设置新密码。您永远看不到它。此请求在审计日志中。如果邮件未到达，请他们检查垃圾邮件，然后重新发送。", "Mereka membuka pautan dalam e-mel itu dan menetapkan kata laluan baharu sendiri. Anda tidak pernah melihatnya. Permintaan ini dalam log audit. Jika e-mel tidak tiba, minta mereka semak spam, kemudian hantar semula."],
    ["They will be asked to fix and resubmit. Write exactly what must change.", "ان سے درست کر کے دوبارہ جمع کرانے کو کہا جائے گا۔ بالکل لکھیں کیا بدلنا ہے۔", "سيُطلب منهم الإصلاح وإعادة الإرسال. اكتب بالضبط ما يجب تغييره.", "将要求他们修正并重新提交。请准确写明必须更改的内容。", "Mereka akan diminta membaiki dan hantar semula. Tulis tepat apa yang mesti diubah."],
    ["This is the {role} dashboard preview for {name}. It is read-only: buttons that would change anything are disabled, and the session is audit-logged. Exit view-as to return to the CEO portal.", "یہ {name} کے لیے {role} ڈیش بورڈ کا پیش منظر ہے۔ یہ صرف پڑھنے کے لیے ہے: تبدیلی والے بٹن بند ہیں، اور سیشن آڈٹ لاگ میں درج ہے۔ CEO پورٹل پر واپسی کے لیے view-as سے نکلیں۔", "هذه معاينة لوحة {role} لـ {name}. إنها للقراءة فقط: أزرار التغيير معطلة، والجلسة مسجلة في التدقيق. اخرج من العرض كـ للعودة إلى بوابة الرئيس التنفيذي.", "这是 {name} 的 {role} 仪表盘预览。仅供查看：会更改任何内容的按钮均已禁用，会话记入审计日志。退出以他人身份查看以返回 CEO 门户。", "Ini pratonton papan pemuka {role} untuk {name}. Ia baca sahaja: butang yang mengubah apa-apa dilumpuhkan, dan sesi direkod dalam audit. Keluar lihat-sebagai untuk kembali ke portal CEO."],
    ["Unassigned", "غیر تفویض شدہ", "غير مُسند", "未分配", "Belum ditugaskan"],
    ["Unread", "نہ پڑھا گیا", "غير مقروء", "未读", "Belum dibaca"],
    ["Urgent / high", "فوری/اعلیٰ", "عاجل/عالي", "紧急/高", "Segera/tinggi"],
    ["Urgent count includes urgent tickets, documents waiting over 24 hours, finance approvals and blue-tick requests.", "فوری گنتی میں فوری ٹکٹ، 24 گھنٹے سے زیادہ منتظر دستاویزات، مالی منظوریاں اور نیلے ٹک درخواستیں شامل ہیں۔", "يشمل عدد العاجل التذاكر العاجلة والمستندات المنتظرة أكثر من 24 ساعة والموافقات المالية وطلبات العلامة الزرقاء.", "紧急计数包括紧急工单、等待超过24小时的文档、财务审批和蓝标申请。", "Kiraan segera termasuk tiket segera, dokumen menunggu lebih 24 jam, kelulusan kewangan dan permintaan tanda biru."],
    ["View document", "دستاویز دیکھیں", "عرض المستند", "查看文档", "Lihat dokumen"],
    ["View documents", "دستاویزات دیکھیں", "عرض المستندات", "查看文档", "Lihat dokumen"],
    ["View only — download is not available.", "صرف دیکھیں — ڈاؤن لوڈ دستیاب نہیں۔", "عرض فقط — التنزيل غير متاح.", "仅供查看——不可下载。", "Lihat sahaja — muat turun tidak tersedia."],
    ["Viewing as {name} — read-only", "{name} کے طور پر دیکھ رہے ہیں — صرف پڑھیں", "العرض كـ {name} — للقراءة فقط", "以 {name} 身份查看——只读", "Melihat sebagai {name} — baca sahaja"],
    ["Write a reply first.", "پہلے جواب لکھیں۔", "اكتب ردًا أولًا.", "请先填写回复。", "Tulis balasan dahulu."],
    ["You will see this account's full role dashboard as a read-only preview. The session and reason are recorded in the audit log.", "آپ اس اکاؤنٹ کا مکمل کردار ڈیش بورڈ صرف پڑھنے کے پیش منظر کے طور پر دیکھیں گے۔ سیشن اور وجہ آڈٹ لاگ میں درج ہوں گے۔", "سترى لوحة دور هذا الحساب كاملة كمعاينة للقراءة فقط. تُسجَّل الجلسة والسبب في سجل التدقيق.", "您将以只读预览查看此账户的完整角色仪表盘。会话和原因将记入审计日志。", "Anda akan melihat papan pemuka peranan penuh akaun ini sebagai pratonton baca sahaja. Sesi dan sebab direkod dalam log audit."],
    ["Your CEO sign-in carries over — no second sign-in.", "آپ کا CEO سائن ان ساتھ چلے گا — دوسرا سائن ان نہیں۔", "يستمر تسجيل دخولك كرئيس تنفيذي — لا تسجيل ثانٍ.", "您的 CEO 登录将延续——无需二次登录。", "Log masuk CEO anda dibawa bersama — tiada log masuk kedua."],
    ["Basic details only. Role, status and approvals change through their own guarded actions.", "صرف بنیادی تفصیلات۔ کردار، حالت اور منظوریاں اپنے محفوظ اقدامات سے بدلتی ہیں۔", "التفاصيل الأساسية فقط. يتغير الدور والحالة والموافقات عبر إجراءاتها المحمية.", "仅基本信息。角色、状态和审批通过各自的受保护操作更改。", "Butiran asas sahaja. Peranan, status dan kelulusan berubah melalui tindakan terlindungnya sendiri."],
    ["Find tutors", "اساتذہ تلاش کریں", "ابحث عن معلمين", "查找教师", "Cari guru"],
    ["My requirements", "میری ضروریات", "متطلباتي", "我的需求", "Keperluan saya"],
    ["My bookings", "میری بکنگز", "حجوزاتي", "我的预订", "Tempahan saya"],
    ["Messages", "پیغامات", "الرسائل", "消息", "Mesej"],
    ["Credits", "کریڈٹ", "الأرصدة", "积分", "Kredit"],
    ["Find students", "طلبہ تلاش کریں", "ابحث عن طلاب", "查找学生", "Cari pelajar"],
    ["My offers", "میری پیشکشیں", "عروضي", "我的报价", "Tawaran saya"],
  ];
  var CP_DICT = {};
  CP_ROWS.forEach(function (r) { CP_DICT[r[0]] = r; });
  function T(en) {
    if (CP_LANG === "en" || en == null) return en;
    var r = CP_DICT[en];
    return r ? r[CP_LANGS.indexOf(CP_LANG)] : en;
  }
  function TF(en, vars) {
    var s = T(en);
    Object.keys(vars || {}).forEach(function (k) {
      s = s.split("{" + k + "}").join(vars[k] == null ? "" : String(vars[k]));
    });
    return s;
  }
  /* DB status/role/enum value -> selected language (unknown values as-is). */
  function TStatus(v) {
    if (v == null || typeof v === "object") return v;
    return plainLabel(String(v));
  }
  /* Column/stat label from a snake_case key, translated when known;
     unknown DB-derived labels fall back to word-by-word, then English. */
  function tLabel(k) { return plainLabel(k); }
  function tSection(slug) {
    for (var i = 0; i < SECTIONS.length; i++)
      if (SECTIONS[i][0] === slug) return T(SECTIONS[i][1]);
    return T(slug);
  }

  var S = {
    section: "dashboard", days: 30, user: null, profile: null, role: "",
    viewAs: null, navOpen: null, bareShell: false, /* hamburger sidebar state; null = by screen width */
    notifications: [], urgentPending: [], urgentCount: 0, unreadCount: 0, currentRows: [], busy: false,
    decidedDocs: [] /* documents decided this session: stay visible with badge + View */
  };
  function sectionFromPath() {
    var path = location.pathname;
    if (!/^\/ceo(\/|$)/.test(path)) {
      var h = (location.hash || "").replace(/^#\/?/, "");
      if (/^ceo(\/|$)/.test(h)) path = "/" + h;
    }
    var slug = path.replace(/^\/ceo\/?/, "").replace(/\/+$/, "").split("/")[0];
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
    ".cp-burger{display:inline-block}" +
    ".cp-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}" +
    ".cp-toolbar h2{font-size:1.05rem;margin:0}" +
    ".cp-layout.cp-nav-closed{grid-template-columns:1fr}" +
    ".cp-layout.cp-nav-closed .cp-side{display:none}" +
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
    ".cp-scroll{overflow-x:auto}.cp-table{width:100%;min-width:780px;border-collapse:collapse;font-size:.92rem}" +
    ".cp-table th,.cp-table td{text-align:start;padding:8px;border-bottom:1px solid var(--cp-line);vertical-align:top;min-width:70px;max-width:300px;word-break:break-word}" +
    ".cp-table td .cp-row>*{flex:0 1 auto}" +
    ".cp-modal .cp-table{min-width:0;font-size:.88rem}" +
    ".cp-pill{display:inline-block;padding:2px 10px;border:1px solid var(--cp-line);border-radius:999px;font-size:.8rem;white-space:nowrap}" +
    ".cp-pill-verified{background:#1d9bf0;border-color:#1d9bf0;color:#fff;font-weight:700}" +
    ".cp-pill-unverified{color:var(--cp-muted)}" +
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
    ".cp-nav-backdrop{display:none}" +
    "@media(max-width:1024px){" +
    "#cp-root{padding:10px;max-width:100%}#cp-root *{box-sizing:border-box}" +
    ".cp-layout,.cp-layout.cp-nav-closed,.cp-layout.cp-nav-open{grid-template-columns:1fr}" +
    ".cp-main{width:100%;min-width:0}.cp-panel{padding:12px}.cp-grid{grid-template-columns:repeat(auto-fit,minmax(148px,1fr))}" +
    /* Sidebar = slide-over drawer on mobile, hidden by default: it must
       never sit beside (and squeeze) the content like a desktop column. */
    ".cp-side{position:fixed;top:0;bottom:0;inset-inline-start:0;width:min(300px,86vw);z-index:320;" +
    "overflow-y:auto;border-radius:0 16px 16px 0;transform:translateX(-106%);transition:transform .22s ease;" +
    "background:var(--orb-glass-strong,#0d1533);box-shadow:0 0 40px rgba(0,0,0,.5)}" +
    "[dir=rtl] .cp-side{transform:translateX(106%);border-radius:16px 0 0 16px}" +
    ".cp-layout.cp-nav-open .cp-side{transform:translateX(0)}" +
    ".cp-layout.cp-nav-closed .cp-side{display:block;visibility:hidden}" +
    ".cp-layout.cp-nav-open .cp-side{visibility:visible}" +
    ".cp-nav-backdrop:not([hidden]){display:block;position:fixed;inset:0;z-index:310;background:rgba(2,6,20,.6)}" +
    ".cp-nav button{padding:12px 10px;font-size:1rem}" +
    ".cp-kv{grid-template-columns:1fr}" +
    /* No wide tables on mobile: every row becomes a stacked card,
       label on the left, full value on the right, nothing cut off. */
    ".cp-scroll{overflow:visible}.cp-table,.cp-modal .cp-table{display:block;width:100%;min-width:0}" +
    ".cp-table thead{display:none}.cp-table tbody{display:block}" +
    ".cp-table tr{display:block;border:1px solid var(--cp-line);border-radius:12px;padding:8px 10px;margin:0 0 10px}" +
    ".cp-table td{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;" +
    "min-width:0;max-width:none;padding:5px 0;border-bottom:1px solid var(--cp-line);font-size:.92rem;" +
    "word-break:break-word;overflow-wrap:anywhere;text-align:end}" +
    ".cp-table td:last-child{border-bottom:0}" +
    ".cp-table td::before{content:attr(data-label);flex:0 0 34%;text-align:start;" +
    "color:var(--cp-muted);font-size:.8rem;font-weight:700;padding-top:2px}" +
    ".cp-table td:not([data-label])::before{content:none}" +
    ".cp-table td.cp-actions-cell{display:block;text-align:start}" +
    ".cp-table td.cp-actions-cell::before{display:block;margin-bottom:6px}" +
    ".cp-table td .cp-row{display:flex;flex-wrap:wrap;gap:6px}" +
    ".cp-table td .cp-row>*{flex:0 1 auto}" +
    ".cp-tools .cp-btn{padding:8px 12px}.cp-top h1{font-size:1.25rem}" +
    "}" +
    ".cp-badge-urgent{background:#e11d48;color:#fff;border-radius:999px;padding:1px 8px;font-size:.78rem;font-weight:800}" +
    ".cp-badge-test{background:var(--cp-amber);color:#231400;border-radius:999px;padding:1px 8px;font-size:.75rem;font-weight:800}" +
    ".cp-urgent-panel{border-color:#e11d48}" +
    ".cp-switch{position:relative;display:inline-block;width:52px;height:28px;flex:0 0 auto}" +
    ".cp-switch input{opacity:0;width:0;height:0;position:absolute}" +
    ".cp-switch span{position:absolute;inset:0;border-radius:999px;background:rgba(140,170,255,.35);transition:.2s;cursor:pointer}" +
    ".cp-switch span:before{content:'';position:absolute;width:22px;height:22px;border-radius:50%;background:#fff;top:3px;inset-inline-start:3px;transition:.2s}" +
    ".cp-switch input:checked+span{background:#16a34a}.cp-switch input:checked+span:before{transform:translateX(24px)}" +
    "[dir=rtl] .cp-switch input:checked+span:before{transform:translateX(-24px)}" +
    ".cp-switch input:disabled+span{opacity:.45;cursor:not-allowed}" +
    ".cp-setting{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--cp-line)}" +
    ".cp-setting .cp-setting-name{flex:1 1 220px}.cp-setting .cp-setting-ctl{flex:1 1 220px;max-width:420px}" +
    ".cp-doc-stage{background:rgba(2,6,20,.55);border:1px solid var(--cp-line);border-radius:12px;padding:10px;text-align:center;overflow:auto;max-height:70vh}" +
    ".cp-doc-stage img{max-width:100%;height:auto;border-radius:8px}.cp-doc-stage iframe{width:100%;height:62vh;border:0;background:#fff}" +
    ".cp-doc-stage video{max-width:100%}" +
    ".cp-pill-approved{background:#16a34a;border-color:#16a34a;color:#fff;font-weight:700}" +
    ".cp-pill-rejected{background:#e11d48;border-color:#e11d48;color:#fff;font-weight:700}" +
    ".cp-compact{border-bottom:1px solid var(--cp-line);padding:8px 0}" +
    ".cp-person{border:1px solid var(--cp-line);border-radius:14px;padding:12px;margin:0 0 12px}" +
    ".cp-person .cp-docline{border-top:1px solid var(--cp-line);padding:8px 0}" +
    ".cp-inline-doc{flex:1 1 100%;margin-top:8px}" +
    ".cp-inline-doc img{max-width:100%;height:auto;border-radius:10px}" +
    ".cp-inline-doc iframe{width:100%;height:60vh;border:0;background:#fff;border-radius:10px}" +
    ".cp-inline-doc video{max-width:100%;border-radius:10px}" +
    ".cp-approve-all{margin:8px 0}" +
    ".cp-compact-head{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}" +
    ".cp-compact-head b{font-size:.98rem}.cp-compact-head .cp-mail{color:var(--cp-muted);font-size:.85rem;word-break:break-all}" +
    ".cp-docline{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px}" +
    ".cp-docline .cp-doc-kind{font-weight:600;font-size:.92rem}" +
    ".cp-docline .cp-btn{flex:0 1 auto;padding:4px 12px}" +
    ".cp-toast{position:fixed;left:12px;right:12px;bottom:14px;z-index:400;max-width:560px;margin:0 auto;" +
    "background:#14532d;color:#fff;border-radius:12px;padding:12px 16px;font-weight:700;box-shadow:0 8px 30px rgba(0,0,0,.45)}" +
    ".cp-toast.cp-toast-err{background:#7f1d1d}" +
    ".cp-va-layout{display:grid;grid-template-columns:220px 1fr;gap:14px;align-items:start}" +
    ".cp-va-side{border:1px solid var(--cp-line);border-radius:14px;padding:12px;background:var(--cp-surface)}" +
    ".cp-va-side div{padding:8px 10px;border-radius:10px}.cp-va-side div[aria-current=page]{background:var(--cp-accent);color:var(--cp-on-accent);font-weight:700}" +
    "@media(max-width:860px){.cp-va-layout{grid-template-columns:1fr}}" +
    ".cp-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}" +
    ".cp-tabs button[aria-selected=true]{background:var(--cp-accent);color:var(--cp-on-accent)}" +
    "@media print{header,footer,.cp-side,.cp-tools,.cp-burger,.cp-banner,.wa-float,#bottom-nav-root{display:none!important}" +
    "#cp-root{max-width:none}.cp-layout{grid-template-columns:1fr}.cp-panel,.cp-card{break-inside:avoid}}" +
    "</style>";

  /* ---------------- shell ---------------- */
  function root() { return document.getElementById("cp-root"); }
  function bodyEl() { return document.getElementById("cp-body"); }
  function msg(html) { var m = document.getElementById("cp-msg"); if (m) m.innerHTML = html || ""; }
  /* Fixed toast: visible wherever the CEO is scrolled / inside a modal.
     The old top-of-page note was off-screen on phones, so a saved (or
     failed) decision looked like nothing had happened. */
  function toast(t, isErr) {
    var old = document.getElementById("cp-toast"); if (old) old.remove();
    var el = document.createElement("div");
    el.id = "cp-toast"; el.className = "cp-toast" + (isErr ? " cp-toast-err" : "");
    el.setAttribute("role", isErr ? "alert" : "status");
    el.textContent = t;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, isErr ? 9000 : 6500);
    el.addEventListener("click", function () { el.remove(); });
  }
  function okMsg(t) { msg('<p class="cp-note" role="status">' + esc(t) + "</p>"); toast(t, false); }
  function errMsg(e) {
    if (isMfaError(e)) { renderMfa(e); return; }
    var t = plainError(e);
    msg('<p class="cp-note" role="alert">' + esc(t) + "</p>"); toast(t, true);
  }
  /* Status badge: Approved gets a clear green tick, Rejected red. */
  function statusPill(status) {
    var st = String(status || "");
    var cls = st === "approved" ? " cp-pill-approved" : st === "rejected" ? " cp-pill-rejected" : "";
    var label = st === "approved" ? "Approved \u2713" : TStatus(st);
    return '<span class="cp-pill' + cls + '">' + esc(label) + "</span>";
  }
  function navIsOpen() {
    if (S.navOpen != null) return S.navOpen;
    return !(window.matchMedia && window.matchMedia("(max-width:1024px)").matches);
  }
  function shellHtml(inner) {
    /* ONE unified dashboard nav: this sidebar is the only CEO menu.
       Old site/drawer CEO links are removed by ceo-clean.js. */
    if (S.bareShell)
      return CSS + '<div id="cp-viewas"></div><div class="cp-main">' +
        '<div id="cp-msg" class="cp-msg" aria-live="polite"></div>' +
        '<div id="cp-body">' + inner + "</div></div>" +
        '<div id="cp-modal-root"></div>';
    return CSS + '<div id="cp-viewas"></div>' +
      '<div class="cp-toolbar"><button class="cp-btn cp-burger" id="cp-burger" type="button" ' +
      'aria-expanded="' + (navIsOpen() ? "true" : "false") + '" aria-controls="cp-side" ' +
      'aria-label="Open or close the CEO menu">☰ ' + esc(T("CEO menu")) + "</button>" +
      "<h2>" + esc(T("CEO Portal")) + '</h2><span class="cp-muted cp-small">' +
      esc(T("ChooseMyTutor control room")) + "</span></div>" +
      '<div class="cp-nav-backdrop" id="cp-nav-backdrop" hidden></div>' +
      '<div class="cp-layout' + (navIsOpen() ? " cp-nav-open" : " cp-nav-closed") + '" id="cp-layout">' +
      '<div class="cp-side" id="cp-side">' +
      "<h2>" + esc(T("CEO Portal")) + "</h2><p class=\"cp-sub\">" + esc(T("ChooseMyTutor control room")) + "</p>" +
      '<div class="cp-nav" role="navigation" aria-label="' + esc(T("CEO portal")) + '">' +
      SECTIONS.map(function (s) {
        return '<button type="button" data-cp-section="' + s[0] + '"' +
          (S.section === s[0] ? ' aria-current="page"' : "") + ">" + esc(T(s[1])) + "</button>";
      }).join("") + "</div>" +
      "</div>" +
      '<div class="cp-main"><div id="cp-msg" class="cp-msg" aria-live="polite"></div>' +
      '<div id="cp-body">' + inner + "</div></div></div>" +
      '<div id="cp-modal-root"></div>';
  }
  function paintShell(inner) {
    var main = document.getElementById("main");
    if (!main) return false;
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
    main.innerHTML = '<div id="cp-root" lang="en" dir="ltr">' + shellHtml(inner) + "</div>";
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
    var setNav = function (open) {
      S.navOpen = open;
      var layout = document.getElementById("cp-layout");
      if (layout) {
        layout.classList.toggle("cp-nav-closed", !open);
        layout.classList.toggle("cp-nav-open", open);
      }
      var bd = document.getElementById("cp-nav-backdrop");
      if (bd) bd.hidden = !(open && window.matchMedia && window.matchMedia("(max-width:1024px)").matches);
      if (burger) burger.setAttribute("aria-expanded", open ? "true" : "false");
    };
    S._setNav = setNav;
    if (burger) burger.addEventListener("click", function () { setNav(!navIsOpen()); });
    var backdrop = document.getElementById("cp-nav-backdrop");
    if (backdrop) backdrop.addEventListener("click", function () { setNav(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navIsOpen() && window.matchMedia && window.matchMedia("(max-width:1024px)").matches) setNav(false);
    });
  }
  function markNav() {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-section]").forEach(function (b) {
      if (b.dataset.cpSection === S.section) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    /* On a phone, choosing a section closes the hamburger sidebar. */
    if (window.matchMedia && window.matchMedia("(max-width:1024px)").matches) {
      if (S._setNav) S._setNav(false); else S.navOpen = false;
    }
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
      '<button class="cp-btn cp-btn-sm" id="cp-bell" type="button">' + esc(T("Notifications")) +
      (S.unreadCount ? " (" + S.unreadCount + ")" : "") +
      (S.urgentCount ? ' <span class="cp-badge-urgent">' + esc(T("Urgent")) + " " + S.urgentCount + "</span>" : "") +
      "</button>" +
      '<button class="cp-btn cp-btn-sm" id="cp-refresh" type="button">' + esc(T("Refresh")) + "</button></div></div>" +
      '<div id="cp-notif"></div>';
  }
  function bindTopBar() {
    var bell = document.getElementById("cp-bell");
    if (bell) bell.addEventListener("click", toggleNotifications);
    var ref = document.getElementById("cp-refresh");
    if (ref) ref.addEventListener("click", loadSection);
  }
  function isUrgentNotif(n) {
    return /urgent|high|overdue|escalat|complaint|suspend|appeal/i.test(
      [n.kind, n.title, n.priority, n.body].filter(Boolean).join(" "));
  }
  async function fetchNotifications() {
    var data = await rpc("tuvio_ceo_notifications");
    S.notifications = findRows(data, ["notifications", "items", "alerts", "rows"]);
    var uc = isObj(data) && isObj(data.urgent_counts) ? data.urgent_counts : {};
    var pending = isObj(data) && isObj(data.urgent_pending) ? data.urgent_pending : null;
    S.urgentPending = pending ? asArr(pending.items).filter(function (i) { return !i.is_test; }) : [];
    S.urgentCount = isObj(data) && typeof data.attention_count === "number"
      ? data.attention_count
      : pending && typeof pending.real === "number" ? pending.real
      : Object.keys(uc).reduce(function (a, k) {
          return a + (typeof uc[k] === "number" ? uc[k] : 0);
        }, 0);
    S.unreadCount = isObj(data) && typeof data.unread_count === "number"
      ? data.unread_count
      : S.notifications.filter(function (n) { return !n.read_at; }).length;
    return data;
  }
  function bellLabel() {
    var b = document.getElementById("cp-bell"); if (!b) return;
    b.innerHTML = esc(T("Notifications")) +
      (S.unreadCount ? " (" + S.unreadCount + ")" : "") +
      (S.urgentCount ? ' <span class="cp-badge-urgent">' + esc(T("Urgent")) + " " + S.urgentCount + "</span>" : "");
  }
  function notifRowsHtml(rows) {
    if (!rows.length) return '<p class="cp-muted">' + esc(T("No notifications.")) + "</p>";
    return rows.map(function (n) {
      var urgent = isUrgentNotif(n);
      return '<div class="cp-setting"><div class="cp-setting-name">' +
        (urgent ? '<span class="cp-badge-urgent">' + esc(T("Urgent")) + "</span> " : "") +
        "<strong>" + esc(n.title || n.kind || T("Notifications")) + "</strong>" +
        (n.read_at ? "" : ' <span class="cp-pill">' + esc(T("Unread")) + "</span>") +
        '<div class="cp-muted cp-small">' + esc(n.body || "") + "</div>" +
        '<div class="cp-muted cp-small">' + esc(fmtDate(n.created_at)) + "</div></div>" +
        (n.link_hash ? '<a class="cp-btn cp-btn-sm" href="' + esc(n.link_hash) + '">' + esc(T("Open")) + "</a>" : "") +
        "</div>";
    }).join("");
  }
  async function toggleNotifications() {
    var box = document.getElementById("cp-notif"); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="cp-panel">' + esc(T("Loading notifications…")) + "</div>";
    try {
      await fetchNotifications();
      var urgent = S.notifications.filter(isUrgentNotif);
      var pendingHtml = S.urgentPending.length
        ? "<h3>" + esc(T("Urgent — needs attention")) + "</h3>" + S.urgentPending.map(function (i) {
            return '<div class="cp-setting"><span class="cp-setting-name">' +
              (i.priority === "urgent" ? '<span class="cp-badge-urgent">' + esc(T("Urgent")) + "</span> " : "") +
              "<strong>" + esc(i.title || tLabel(i.kind || "")) + "</strong>" +
              '<div class="cp-muted cp-small">' + esc(fmtDate(i.created_at)) +
              (i.waiting_hours != null ? " · " + Math.round(i.waiting_hours) + "h" : "") + "</div></span>" +
              (i.link ? '<a class="cp-btn cp-btn-sm" href="' + esc(String(i.link).replace(/^#/, "")) + '">' +
                esc(T("Open")) + "</a>" : "") + "</div>";
          }).join("")
        : "";
      var unread = S.notifications.filter(function (n) { return !n.read_at; });
      var render = function (mode) {
        var rows = mode === "urgent" ? urgent : mode === "unread" ? unread : S.notifications;
        box.innerHTML = '<div class="cp-panel' + (S.urgentCount ? " cp-urgent-panel" : "") + '">' +
          "<h3>" + esc(T("Notifications")) +
          (S.urgentCount ? ' <span class="cp-badge-urgent">' + esc(T("Urgent")) + " " + S.urgentCount + "</span>" : "") +
          '</h3><div class="cp-tabs" role="tablist">' +
          [["urgent", T("Urgent") + " (" + urgent.length + ")"],
           ["unread", T("Unread") + " (" + unread.length + ")"],
           ["all", T("All") + " (" + S.notifications.length + ")"]].map(function (t) {
            return '<button type="button" class="cp-btn cp-btn-sm" role="tab" data-cp-notif-tab="' + t[0] +
              '" aria-selected="' + (mode === t[0]) + '">' + esc(t[1]) + "</button>";
          }).join("") + "</div>" +
          (S.urgentCount ? '<p class="cp-muted cp-small">' + esc(T("Urgent count includes urgent tickets, documents waiting over 24 hours, finance approvals and blue-tick requests.")) + "</p>" : "") +
          (mode === "urgent" ? pendingHtml : "") +
          notifRowsHtml(rows) +
          (S.unreadCount ? '<p><button type="button" class="cp-btn cp-btn-sm" id="cp-notif-read">' +
            esc(T("Mark all read")) + "</button></p>" : "") + "</div>";
        var readBtn = document.getElementById("cp-notif-read");
        if (readBtn) readBtn.addEventListener("click", async function () {
          readBtn.disabled = true;
          try {
            await rpc("tuvio_ceo_notifications_mark_read", { p_ids: null });
            await fetchNotifications(); bellLabel(); render(mode);
          } catch (e) { readBtn.disabled = false; errMsg(e); }
        });
        box.querySelectorAll("[data-cp-notif-tab]").forEach(function (b) {
          b.addEventListener("click", function () { render(b.dataset.cpNotifTab); });
        });
      };
      render(S.urgentCount || urgent.length ? "urgent" : "all");
      bellLabel();
    } catch (e) { box.innerHTML = ""; errMsg(e); }
  }
  function exportTools(name) {
    return '<button class="cp-btn cp-btn-sm" type="button" data-cp-csv="' + esc(name) + '">' + esc(T("Export CSV")) + "</button>" +
      '<button class="cp-btn cp-btn-sm" type="button" data-cp-excel="' + esc(name) + '">' + esc(T("Export Excel")) + "</button>" +
      '<button class="cp-btn cp-btn-sm" type="button" data-cp-print="1">' + esc(T("Print / PDF")) + "</button>";
  }
  function bindExports(rows, name) {
    var r = root(); if (!r) return;
    r.querySelectorAll("[data-cp-csv]").forEach(function (b) {
      b.addEventListener("click", function () { downloadCsv(name || b.dataset.cpCsv, rows); });
    });
    r.querySelectorAll("[data-cp-excel]").forEach(function (b) {
      b.addEventListener("click", function () { downloadExcel(name || b.dataset.cpExcel, rows); });
    });
    r.querySelectorAll("[data-cp-print]").forEach(function (b) {
      b.addEventListener("click", function () { window.print(); });
    });
  }
  function exportCols(rows) {
    var cols = [];
    rows.forEach(function (row) {
      if (isObj(row)) Object.keys(row).forEach(function (k) {
        if (!isIdKey(k) && cols.indexOf(k) < 0) cols.push(k);
      });
    });
    return cols.length ? cols : ["value"];
  }
  function downloadBlob(name, ext, content, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: type }));
    a.download = "ceo-" + String(name || "export").replace(/[^a-z0-9-]+/gi, "-") + "-" +
      new Date().toISOString().slice(0, 10) + ext;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function downloadCsv(name, rows) {
    rows = asArr(rows);
    var cols = exportCols(rows);
    var q = function (v, k) {
      var s = v == null ? "" : plainValue(v, k);
      if (s === "—") s = "";
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var csv = cols.map(function (c) { return q(plainLabel(c)); }).join(",") + "\n" + rows.map(function (row) {
      return cols.map(function (c) { return q(isObj(row) ? row[c] : row, c); }).join(",");
    }).join("\n");
    downloadBlob(name, ".csv", "\ufeff" + csv, "text/csv;charset=utf-8");
  }
  /* Real Excel file, generated client-side with no external library/CDN:
     SpreadsheetML 2003 (.xls) — Excel/LibreOffice/Sheets open it natively
     with typed cells (Number/Boolean/DateTime/String), a bold header row
     and frozen panes. String cells are typed String (never formulas);
     a leading =/+/-/@ is additionally apostrophe-guarded. */
  function excelCell(v) {
    if (v == null || v === "") return "<Cell><Data ss:Type=\"String\"></Data></Cell>";
    if (typeof v === "number" && isFinite(v))
      return '<Cell><Data ss:Type="Number">' + v + "</Data></Cell>";
    if (typeof v === "boolean")
      return '<Cell><Data ss:Type="Boolean">' + (v ? 1 : 0) + "</Data></Cell>";
    var s = plainValue(v); if (s === "—") s = "";
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) {
      var d = new Date(s);
      if (!isNaN(d)) return '<Cell ss:StyleID="cpDate"><Data ss:Type="DateTime">' +
        d.toISOString().replace(/\.\d{3}Z$/, "") + "</Data></Cell>";
    }
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '<Cell><Data ss:Type="String">' + esc(s) + "</Data></Cell>";
  }
  function buildExcelXml(name, rows) {
    rows = asArr(rows);
    var cols = exportCols(rows);
    var sheet = String(name || "Export").replace(/[\\/?*\[\]:]/g, " ").slice(0, 31) || "Export";
    var head = "<Row>" + cols.map(function (c) {
      return '<Cell ss:StyleID="cpHead"><Data ss:Type="String">' + esc(tLabel(c)) + "</Data></Cell>";
    }).join("") + "</Row>";
    var body = rows.map(function (row) {
      return "<Row>" + cols.map(function (c) {
        return excelCell(isObj(row) ? row[c] : row);
      }).join("") + "</Row>";
    }).join("");
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ' +
      'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
      "<Styles>" +
      '<Style ss:ID="cpHead"><Font ss:Bold="1"/><Interior ss:Color="#D9E2F3" ss:Pattern="Solid"/></Style>' +
      '<Style ss:ID="cpDate"><NumberFormat ss:Format="yyyy-mm-dd hh:mm"/></Style>' +
      "</Styles>" +
      '<Worksheet ss:Name="' + esc(sheet) + '"><Table>' + head + body + "</Table>" +
      '<WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">' +
      "<FreezePanes/><FrozenNoSplit/><SplitHorizontal>1</SplitHorizontal>" +
      "<TopRowBottomPane>1</TopRowBottomPane><ActivePane>2</ActivePane>" +
      "</WorksheetOptions></Worksheet></Workbook>";
  }
  function downloadExcel(name, rows) {
    downloadBlob(name, ".xls", "\ufeff" + buildExcelXml(name, rows),
      "application/vnd.ms-excel;charset=utf-8");
  }

  /* ---------------- generic table / detail ---------------- */
  var HIDE_COLS = null; /* isIdKey() decides */
  var FIRST_COLS = ["display_name", "full_name", "name", "title", "subject", "email", "reference",
    "ticket_number", "complaint_number", "kind", "role", "status", "blue_tick",
    "pending_documents", "country", "country_code",
    "created_at", "updated_at", "amount", "total"];
  function columnsFor(rows, max) {
    var cols = [];
    rows.forEach(function (row) {
      if (isObj(row)) Object.keys(row).forEach(function (k) {
        if (!isIdKey(k) && cols.indexOf(k) < 0) cols.push(k);
      });
    });
    if (cols.indexOf("kind") >= 0) cols = cols.filter(function (c) { return c !== "role"; });
    if (cols.indexOf("country") >= 0) cols = cols.filter(function (c) { return c !== "country_code"; });
    cols.sort(function (a, b) {
      var ia = FIRST_COLS.indexOf(a), ib = FIRST_COLS.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return cols.slice(0, max || 8);
  }
  function genericTable(rows, opts) {
    opts = opts || {};
    rows = asArr(rows);
    if (!rows.length) return '<p class="cp-muted">' + esc(opts.empty || T("No records.")) + "</p>";
    if (!isObj(rows[0])) {
      return '<div class="cp-scroll"><table class="cp-table"><tbody>' + rows.map(function (r) {
        return "<tr><td>" + esc(fmtVal(r)) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    }
    var cols = columnsFor(rows, opts.maxCols);
    return '<div class="cp-scroll"><table class="cp-table"><thead><tr>' +
      cols.map(function (c) { return "<th>" + esc(tLabel(c)) + "</th>"; }).join("") +
      (opts.actions ? "<th>" + esc(T("Actions")) + "</th>" : "") + "</tr></thead><tbody>" +
      rows.map(function (row, i) {
        return "<tr>" + cols.map(function (c) {
          var v = row[c];
          var dl = ' data-label="' + esc(tLabel(c)) + '"';
          if (c === "blue_tick" || c === "is_blue_tick" || c === "verified_blue_tick")
            return "<td" + dl + ">" + blueTickPill(row) + "</td>";
          if (/status|state|decision/i.test(c) && v != null && typeof v !== "object")
            return '<td' + dl + '><span class="cp-pill">' + esc(TStatus(v)) + "</span></td>";
          if (isMoneyLabel(c) && typeof v === "number")
            return "<td" + dl + ">" + esc(money(v)) + "</td>";
          return "<td" + dl + ">" + esc(fmtVal(v, c)) + "</td>";
        }).join("") + (opts.actions ? '<td class="cp-actions-cell" data-label="' + esc(T("Actions")) + '"><div class="cp-row">' + opts.actions(row, i) + "</div></td>" : "") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function kvHtml(obj) {
    if (!isObj(obj)) return "<p>" + esc(fmtVal(obj)) + "</p>";
    return '<dl class="cp-kv">' + Object.keys(obj).filter(function (k) {
      return !isIdKey(k) && !Array.isArray(obj[k]) && !isObj(obj[k]) && !isUuid(obj[k]);
    }).map(function (k) {
      if (k === "blue_tick" || k === "is_blue_tick" || k === "verified_blue_tick")
        return "<dt>" + esc(tLabel(k)) + "</dt><dd>" + blueTickPill(obj) + "</dd>";
      return "<dt>" + esc(tLabel(k)) + "</dt><dd>" +
        esc(/status|state|decision|role|kind|type/i.test(k) && obj[k] != null
          ? TStatus(obj[k]) : fmtVal(obj[k], k)) + "</dd>";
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
        esc(isMoneyLabel(s.label) ? money(s.value) : fmtVal(s.value, s.key)) + "</b>";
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
  /* Modals STACK: a confirm dialog opens ABOVE the Review Documents /
     viewer modal and closing it returns to that same modal. The old
     single-host replace destroyed the review list on Approve, so the
     CEO landed back on the page with no sign the decision had saved. */
  var modalSeq = 0;
  function openModal(title, html) {
    var host = document.getElementById("cp-modal-root"); if (!host) return null;
    var wrap = document.createElement("div");
    wrap.innerHTML = '<div class="cp-overlay"><div class="cp-modal" role="dialog" aria-modal="true" aria-label="' +
      esc(title) + '"><div class="cp-row" style="justify-content:space-between"><h3 class="cp-narrow">' + esc(title) +
      '</h3><button class="cp-btn cp-btn-sm cp-narrow" data-cp-modal-close="1" type="button">' + esc(T("Close")) + "</button></div>" +
      '<div class="cp-modal-body">' + html + "</div></div></div>";
    var overlay = wrap.firstChild;
    overlay.style.zIndex = String(200 + (++modalSeq) * 10);
    host.appendChild(overlay);
    var closed = false;
    var close = function () {
      if (closed) return; closed = true;
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.removeEventListener("keydown", onKey);
    };
    var onKey = function (e) {
      if (e.key !== "Escape") return;
      /* only the top-most modal answers Escape */
      var all = host.querySelectorAll(".cp-overlay");
      if (all.length && all[all.length - 1] === overlay) close();
    };
    document.addEventListener("keydown", onKey);
    overlay.querySelector("[data-cp-modal-close]").addEventListener("click", close);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    return { body: overlay.querySelector(".cp-modal-body"), close: close, overlay: overlay };
  }
  /* Reason prompt modal; resolves to the reason string or null if cancelled. */
  function askReason(title, hint, requireReason) {
    return new Promise(function (resolve) {
      var m = openModal(title,
        (hint ? '<p class="cp-muted">' + esc(hint) + "</p>" : "") +
        "<label>" + esc(T("Reason")) + esc(T(requireReason ? " (required, recorded in audit log)" : " (optional)")) +
        '<textarea class="cp-textarea" id="cp-reason" style="font-family:inherit"></textarea></label>' +
        '<p id="cp-reason-err" class="cp-muted"></p>' +
        '<div class="cp-row" style="margin-top:12px"><button class="cp-btn cp-btn-primary" id="cp-reason-ok" type="button">' + esc(T("Confirm")) + "</button>" +
        '<button class="cp-btn" id="cp-reason-cancel" type="button">' + esc(T("Cancel")) + "</button></div>");
      if (!m) { resolve(null); return; }
      m.body.querySelector("#cp-reason-cancel").addEventListener("click", function () { m.close(); resolve(null); });
      m.body.querySelector("#cp-reason-ok").addEventListener("click", function () {
        var v = m.body.querySelector("#cp-reason").value.trim();
        if (requireReason && !v) {
          m.body.querySelector("#cp-reason-err").textContent = T("Please write a reason first.");
          return;
        }
        m.close(); resolve(v);
      });
      var ta = m.body.querySelector("#cp-reason"); if (ta) ta.focus();
    });
  }
  function guardViewAs() {
    if (!S.viewAs) return false;
    errMsg(new Error(T("View-as is read-only. Exit view-as before making changes.")));
    return true;
  }

  /* ---------------- auth gates (no data before these pass) ---------------- */
  function renderSignIn() {
    S.bareShell = true;
    paintShell('<div class="cp-panel"><h3>' + esc(T("Please sign in")) + "</h3><p>" +
      esc(T("This is the CEO area. Sign in with the CEO account to continue. No portal data is shown before sign-in.")) + "</p>" +
      '<p><a class="cp-btn cp-btn-primary" href="/login">' + esc(T("Sign in")) + "</a></p></div>");
  }
  function renderDenied(role) {
    S.bareShell = true;
    paintShell('<div class="cp-panel"><h3>' + esc(T("No access")) + "</h3><p>" +
      esc(TF("Your account{role} does not have CEO portal access. Only the CEO (and Super Admin) can open this area.",
        { role: role ? " (" + TStatus(role) + ")" : "" })) + "</p>" +
      '<p><a class="cp-btn" href="/dashboard">' + esc(T("Go to my dashboard")) + "</a></p></div>");
  }
  function renderMfa(e) {
    var b = bodyEl(); if (!b) return;
    b.innerHTML = '<div class="cp-panel"><h3>' + esc(T("Authenticator (MFA) required")) + "</h3><p>" +
      esc(T("CEO approvals and portal data stay locked until an authenticator app is enrolled and verified for this account. This is a security rule — nothing is broken.")) + "</p>" +
      (e ? '<p class="cp-muted cp-small">' + esc(plainError(e)) + "</p>" : "") +
      "<p><strong>" + esc(T("Next step:")) + "</strong> " +
      esc(T("open Settings, enrol the authenticator, enter the 6-digit code, then come back here and press Refresh.")) + "</p>" +
      '<p><a class="cp-btn cp-btn-primary" href="/settings?authenticator=1">' + esc(T("Open Settings to enrol authenticator")) + "</a> " +
      '<button class="cp-btn" id="cp-mfa-retry" type="button">' + esc(T("I have verified — Refresh")) + "</button></p></div>";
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
    S.bareShell = false;
    return true;
  }

  /* ---------------- view-as (read-only) ---------------- */
  function paintViewAs() {
    var host = document.getElementById("cp-viewas"); if (!host) return;
    if (!S.viewAs) { host.innerHTML = ""; return; }
    host.innerHTML = '<div class="cp-banner" role="alert"><span>' +
      esc(TF("Viewing as {name} — read-only. Changes are disabled.",
        { name: S.viewAs.name || S.viewAs.userId })) + "</span>" +
      '<button class="cp-btn cp-btn-sm" id="cp-viewas-exit" type="button">' + esc(T("Exit view-as")) + "</button></div>";
    document.getElementById("cp-viewas-exit").addEventListener("click", exitViewAs);
  }
  var ROLE_MENUS = {
    learner: ["Overview", "Find tutors", "My requirements", "My bookings", "Messages", "Notifications", "Credits", "Settings"],
    guardian: ["Overview", "Find tutors", "My requirements", "My bookings", "Messages", "Notifications", "Settings"],
    tutor: ["Overview", "Find students", "My offers", "Classes & Bookings", "Courses", "Documents", "Messages", "Notifications", "Settings"],
    institute: ["Overview", "Teachers", "Courses", "Classes & Bookings", "Documents", "Messages", "Notifications", "Settings"],
    ceo: ["Dashboard", "Approvals & Verification", "Staff & Permissions", "Live Support", "Finance", "Platform Settings"],
    super_admin: ["Dashboard", "Staff & Permissions", "Approvals & Verification", "Audit Logs", "Settings"],
    admin: ["Overview", "Approvals & Verification", "Live Support", "Staff & Permissions", "Settings"],
    hr: ["Overview", "Live Support", "Staff & Permissions", "Settings"],
    finance: ["Overview", "Finance", "Reports & Analytics", "Settings"],
    support_manager: ["Live Support", "Notifications", "Settings"],
    content_moderator: ["Overview", "Complaints & Disputes", "Settings"],
    verification_officer: ["Approvals & Verification", "Documents", "Settings"]
  };
  /* Full role-dashboard preview (read-only): the same menu, header and
     panels that role sees, filled with this account's real record.
     No impersonation of the auth session; every change control is off. */
  function viewAsDashboardPanels(d) {
    if (!isObj(d)) return "";
    var u = isObj(d.user) ? d.user : {};
    var counts = isObj(d.counts) ? d.counts : {};
    var readiness = isObj(d.teacher_readiness) ? d.teacher_readiness
      : isObj(d.org_readiness) ? d.org_readiness : null;
    var panel = function (title, inner) {
      return inner ? '<div class="cp-panel"><h3>' + esc(title) + "</h3>" + inner + "</div>" : "";
    };
    var kv = function (obj, keys) {
      var rows = keys.filter(function (k) { return obj[k] != null && obj[k] !== ""; })
        .map(function (k) {
          return "<dt>" + esc(tLabel(k)) + "</dt><dd>" + esc(fmtVal(obj[k])) + "</dd>";
        }).join("");
      return rows ? '<dl class="cp-kv">' + rows + "</dl>" : "";
    };
    return panel(T("Role dashboard (read-only)"),
        kv(u, ["display_name", "role", "kind", "org_type", "status", "country", "email", "created_at"]) +
        (Object.keys(counts).length
          ? '<div class="cp-grid">' + Object.keys(counts).map(function (k) {
              return '<div class="cp-card"><span>' + esc(tLabel(k)) + "</span><b>" +
                esc(fmtVal(counts[k])) + "</b></div>";
            }).join("") + "</div>" : "")) +
      (readiness
        ? panel(T("Approval readiness"),
            "<p>" + (readiness.ready
              ? '<span class="cp-pill">' + esc(T("Ready for final approval")) + "</span>"
              : '<span class="cp-badge-urgent">' + esc(T("Not ready")) + "</span> " +
                esc(T("Missing")) + ": " +
                esc(asArr(readiness.missing).map(function (m) { return tLabel(m); }).join(", "))) + "</p>")
        : "") +
      panel(T("Courses"), asArr(d.courses).length
        ? genericTable(asArr(d.courses), { maxCols: 6 }) : "") +
      panel(T("Requirements"), asArr(d.recent_requirements).length
        ? genericTable(asArr(d.recent_requirements), { maxCols: 5 }) : "") +
      panel(T("Bookings"), asArr(d.recent_bookings).length
        ? genericTable(asArr(d.recent_bookings), { maxCols: 6 }) : "") +
      panel(T("Notifications"), asArr(d.recent_notifications).length
        ? genericTable(asArr(d.recent_notifications), { maxCols: 5 }) : "") +
      panel(T("Open tasks"), isObj(d.staff) && asArr(d.staff.open_tasks).length
        ? genericTable(asArr(d.staff.open_tasks), { maxCols: 5 }) : "");
  }

  async function renderViewAsPreview(row, dash) {
    var b = bodyEl(); if (!b) return;
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    b.innerHTML = topBar(TF("Viewing as {name} — read-only", { name: name })) +
      '<p class="cp-muted">' + esc(T("Loading full record…")) + "</p>";
    bindTopBar();
    var data;
    try { data = await rpc("tuvio_ceo_user_detail", { p_user_id: uid }); }
    catch (e) { errMsg(e); return; }
    data = isObj(data) ? data : {};
    var profile = isObj(data.profile) ? data.profile : row;
    var role = profile.role || row.role || "";
    var menu = ROLE_MENUS[role] || ROLE_MENUS.learner;
    var counts = isObj(data.counts) ? data.counts : {};
    var docs = asArr(data.documents);
    var restrictions = asArr(data.active_restrictions);
    b.innerHTML = topBar(TF("Viewing as {name} — read-only", { name: name }),
        '<button class="cp-btn cp-btn-primary cp-btn-sm" id="cp-va-exit" type="button">' +
        esc(T("Exit view-as")) + "</button>") +
      '<p class="cp-note">' + esc(TF("This is the {role} dashboard preview for {name}. It is read-only: buttons that would change anything are disabled, and the session is audit-logged. Exit view-as to return to the CEO portal.",
        { role: TStatus(role), name: name })) + "</p>" +
      (isTestRow(row) ? '<p><span class="cp-badge-test">TEST</span> ' +
        esc(T("Test / demo account — kept separate from real totals.")) + "</p>" : "") +
      (restrictions.length ? '<p class="cp-note">' + esc(T("Active restrictions")) + ": " +
        esc(restrictions.map(TStatus).join(", ")) + "</p>" : "") +
      '<div class="cp-va-layout"><div class="cp-va-side"><h3>' + esc(name) + "</h3>" +
      '<p class="cp-muted cp-small">' + esc(TStatus(role)) +
      (data.email ? " · " + esc(data.email) : "") + "</p>" +
      menu.map(function (item, i) {
        return "<div" + (i === 0 ? ' aria-current="page"' : "") + ">" + esc(T(item)) + "</div>";
      }).join("") + "</div>" +
      '<div class="cp-main">' +
      '<div class="cp-panel"><h3>' + esc(T("Overview")) + "</h3>" +
      (Object.keys(counts).length
        ? '<div class="cp-grid">' + Object.keys(counts).map(function (k) {
            return '<div class="cp-card"><span>' + esc(tLabel(k)) + "</span><b>" + esc(fmtVal(counts[k])) + "</b></div>";
          }).join("") + "</div>"
        : '<p class="cp-muted">' + esc(T("No activity counts returned.")) + "</p>") +
      kvHtml(profile) + "</div>" +
      (isObj(data.tutor) ? '<div class="cp-panel"><h3>' + esc(T("Teacher profile")) + "</h3>" + kvHtml(data.tutor) + "</div>" : "") +
      (asArr(data.institutes).length ? '<div class="cp-panel"><h3>' + esc(T("Institutes")) + "</h3>" +
        genericTable(data.institutes, { maxCols: 6 }) + "</div>" : "") +
      (isObj(data.staff_account) ? '<div class="cp-panel"><h3>' + esc(T("Staff account")) + "</h3>" +
        kvHtml(data.staff_account) +
        (asArr(data.effective_permissions).length
          ? "<h3>" + esc(T("Permissions")) + '</h3><p>' +
            asArr(data.effective_permissions).map(function (x) {
              return '<span class="cp-pill">' + esc(x) + "</span>";
            }).join(" ") + "</p>" : "") + "</div>" : "") +
      '<div class="cp-panel"><h3>' + esc(T("Documents")) + ' <span class="cp-muted cp-small">(' + docs.length + ")</span></h3>" +
      (docs.length ? docs.map(function (d, di) {
        return '<div class="cp-setting"><span class="cp-setting-name"><strong>' +
          esc(tLabel(d.kind || "document")) + '</strong> <span class="cp-pill">' + esc(TStatus(d.status || "")) +
          '</span><div class="cp-muted cp-small">' + esc(fmtDate(d.created_at)) + "</div></span>" +
          '<button type="button" class="cp-btn cp-btn-sm" data-cp-va-doc="' + di + '">' +
          esc(T("View document")) + "</button></div>";
      }).join("") : '<p class="cp-muted">' + esc(T("No documents uploaded yet.")) + "</p>") + "</div>" +
      (asArr(data.subscriptions).length ? '<div class="cp-panel"><h3>' + esc(T("Subscriptions")) + "</h3>" +
        genericTable(data.subscriptions, { maxCols: 6 }) + "</div>" : "") +
      (asArr(data.blue_tick).length ? '<div class="cp-panel"><h3>' + esc(T("Blue tick")) + "</h3>" +
        genericTable(data.blue_tick, { maxCols: 6 }) + "</div>" : "") +
      (asArr(data.ceo_actions).length ? '<div class="cp-panel"><h3>' + esc(T("CEO actions history")) + "</h3>" +
        genericTable(data.ceo_actions, { maxCols: 6 }) + "</div>" : "") +
      viewAsDashboardPanels(dash) +
      "</div></div>";
    bindTopBar();
    var exit = document.getElementById("cp-va-exit");
    if (exit) exit.addEventListener("click", exitViewAs);
    b.querySelectorAll("[data-cp-va-doc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openDocViewer(docs[Number(btn.dataset.cpVaDoc)], docs, null);
      });
    });
  }
  async function startViewAs(row) {
    if (S.viewAs) { errMsg(new Error(T("Exit the current view-as session first."))); return; }
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    var reason = await askReason(TF("View as {name}", { name: name }),
      T("You will see this account's full role dashboard as a read-only preview. The session and reason are recorded in the audit log."), true);
    if (reason == null) return;
    try {
      var res = await rpc("tuvio_ceo_view_as_start", { p_user_id: uid, p_reason: reason });
      var session = isObj(res) ? pick(res, ["session", "session_id", "id", "view_as_session"]) : res;
      S.viewAs = { session: session, userId: uid, name: name, prevSection: S.section };
      paintViewAs();
      okMsg(TF("View-as started for {name} (read-only).", { name: name }));
      var dash = isObj(res) && isObj(res.dashboard) ? res.dashboard : null;
      if (!dash && session && typeof session === "string") {
        try {
          var dr = await rpc("tuvio_ceo_view_as_dashboard", { p_session: session });
          if (isObj(dr) && isObj(dr.dashboard)) dash = dr.dashboard;
        } catch (e) { if (isMfaError(e)) throw e; }
      }
      await renderViewAsPreview(row, dash);
    } catch (e) { errMsg(e); }
  }
  async function exitViewAs() {
    if (!S.viewAs) return;
    var session = S.viewAs.session;
    var back = S.viewAs.prevSection || "dashboard";
    S.viewAs = null; paintViewAs();
    try {
      if (session != null) await rpc("tuvio_ceo_view_as_end", { p_session: session });
      okMsg(T("View-as ended."));
    } catch (e) { errMsg(e); }
    go(back);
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
    return '<svg class="cp-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(T("Activity chart")) + '">' +
      bars + '<polyline points="' + line + '" fill="none" stroke="var(--cp-amber)" stroke-width="2.5"/>' +
      '<text x="' + pad + '" y="16">' + esc(T("peak")) + " " + esc(max) + "</text>" +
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
    b.innerHTML = topBar(T("Dashboard"),
      '<label class="cp-small">' + esc(T("Period")) + ' <select class="cp-select" id="cp-days" style="width:auto;display:inline-block">' +
      [7, 30, 90, 365].map(function (d) {
        return '<option value="' + d + '"' + (S.days === d ? " selected" : "") + ">" +
          esc(TF("Last {days} days", { days: d })) + "</option>";
      }).join("") + "</select></label>" + exportTools("dashboard")) +
      '<div id="cp-dash"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    document.getElementById("cp-days").addEventListener("change", function (e) {
      S.days = Number(e.target.value); loadDashboard();
    });
    var data;
    try { data = await rpc("tuvio_ceo_portal_overview", { p_days: S.days }); }
    catch (e) { document.getElementById("cp-dash").innerHTML = ""; errMsg(e); return; }
    data = data || {};
    /* Notifications power the urgent badge/list too (best effort). */
    try { await fetchNotifications(); }
    catch (e) { if (isMfaError(e)) { renderMfa(e); return; } }
    var urgentObj = isObj(data.urgent) ? data.urgent : {};
    var pendingObj = isObj(data.urgent_pending) ? data.urgent_pending : null;
    var urgent = pendingObj ? asArr(pendingObj.items).filter(function (i) { return !i.is_test; })
      : asArr(urgentObj.recent_urgent_tickets).concat(asArr(urgentObj.recent_reports));
    if (!urgent.length) urgent = findRows(data, ["alerts", "attention", "needs_attention"]);
    var urgentCounts = pendingObj && isObj(pendingObj.by_kind)
      ? Object.keys(pendingObj.by_kind).map(function (k) {
          return { label: label(k), value: pendingObj.by_kind[k], key: k };
        })
      : ["urgent_tickets", "urgent_reports", "documents_over_24h", "finance_approvals_pending"]
        .filter(function (k) { return typeof urgentObj[k] === "number"; })
        .map(function (k) { return { label: label(k), value: urgentObj[k], key: k }; });
    var recent = findRows(data, ["recent", "recent_activity", "activity", "latest", "recent_users"]);
    var series = findRows(data, ["daily", "daily_activity", "series", "trend", "by_day", "registrations_by_day"]);
    var html = "";
    if (S.profile) html += '<p class="cp-muted">' + esc(TF(
      "Signed in as {who} ({role}) · last {days} days. Click a card to open that section.",
      { who: S.profile.display_name || S.profile.email || S.user.email || "",
        role: TStatus(S.role), days: S.days })) + "</p>";
    html += statCards(data, cardLink) ||
      '<p class="cp-muted">' + esc(T("No headline numbers returned yet.")) + "</p>";
    if (series.length) html += '<div class="cp-panel"><h3>' + esc(T("Activity")) + "</h3>" + chartSvg(series) + "</div>";
    html += '<div class="cp-panel' + (S.urgentCount ? " cp-urgent-panel" : "") + '"><h3>' +
      esc(T("Urgent — needs attention")) +
      (S.urgentCount ? ' <span class="cp-badge-urgent">' + S.urgentCount + "</span>" : "") + "</h3>" +
      (urgentCounts.length ? '<div class="cp-grid">' + urgentCounts.map(function (c) {
        return '<div class="cp-card"><span>' + esc(tLabel(c.label)) + "</span><b>" + esc(fmtVal(c.value)) + "</b></div>";
      }).join("") + "</div>" : "") +
      (urgent.length ? genericTable(urgent)
        : S.notifications.filter(isUrgentNotif).length
          ? notifRowsHtml(S.notifications.filter(isUrgentNotif).slice(0, 10))
          : '<p class="cp-muted">' + esc(T("Nothing urgent right now.")) + "</p>") + "</div>" +
      '<div id="cp-test-split"></div>';
    html += '<div class="cp-panel"><h3>' + esc(T("Recent activity")) + "</h3>" +
      (recent.length ? genericTable(recent) : '<p class="cp-muted">' + esc(T("No recent activity returned.")) + "</p>") + "</div>";
    html += sectionsHtml(data, ["Urgent", "Alerts", "Recent", "Recent Activity", "Activity",
      "Daily", "Daily Activity", "Series", "Trend", "By Day", "Notifications"]);
    document.getElementById("cp-dash").innerHTML = html;
    bindGoto();
    bellLabel();
    bindExports(recent.length ? recent : urgent, "dashboard");
    /* Headline counts are REAL only (backend 0135); test counts are a
       separate labelled line from counts_test, never mixed in. */
    (function () {
      var host = document.getElementById("cp-test-split");
      if (!host) return;
      var real = isObj(data.counts) ? data.counts : {};
      var test = isObj(data.counts_test) ? data.counts_test : null;
      var testUsers = asArr(data.recent_test_users);
      if (!test) { host.innerHTML = ""; return; }
      var cards = function (obj) {
        return ["students", "teachers", "academies", "companies", "staff", "courses", "users_total"]
          .filter(function (k) { return typeof obj[k] === "number"; })
          .map(function (k) {
            return '<div class="cp-card"><span>' + esc(tLabel(k)) + "</span><b>" + obj[k] + "</b></div>";
          }).join("");
      };
      host.innerHTML = '<div class="cp-panel"><h3>' + esc(T("Real accounts (test accounts separate)")) + "</h3>" +
        '<p class="cp-muted cp-small">' + esc(TF("Real: {real} · Test/demo: {test}. Test accounts are listed separately and are not counted as real users here.",
          { real: real.users_total != null ? real.users_total : "—",
            test: test.users_total != null ? test.users_total : "—" })) + "</p>" +
        '<div class="cp-grid">' + cards(real) + "</div>" +
        "<h3>" + esc(T("Test / demo accounts")) + ' <span class="cp-badge-test">TEST</span></h3>' +
        '<div class="cp-grid">' + cards(test) + "</div>" +
        (testUsers.length ? genericTable(testUsers, { maxCols: 5 }) : "") + "</div>";
    })();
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
    var btn = function (act, txt, cls, always) {
      return '<button type="button" class="cp-btn cp-btn-sm ' + (cls || "") + '" data-cp-user="' +
        act + '" data-idx="' + i + '"' + (always ? "" : dis) + ">" + txt + "</button>";
    };
    var status = String(row.status || row.account_status || "").toLowerCase();
    var tick = row.blue_tick || row.is_blue_tick || row.verified_blue_tick;
    var approval = String(row.tutor_approval_status || row.institute_approval_status || "").toLowerCase();
    var awaiting = ["submitted", "pending", "draft", "changes_requested", "changes_required"].indexOf(approval) >= 0;
    var waiting = Number(row.pending_documents || 0);
    return btn("view", esc(T("View")), "", true) +
      btn("review_documents",
        esc(T("Review Documents")) + (waiting ? " (" + waiting + " waiting)" : ""), "", true) +
      btn(tick ? "blue_tick_remove" : "blue_tick_grant",
        esc(tick ? "Remove Blue Tick" : "Assign Blue Tick"),
        tick ? "cp-btn-danger" : "cp-btn-primary") +
      btn("blue_tick_history", esc(T("Blue Tick History")), "", true) +
      (status === "suspended" || status === "banned" ? btn("restore", esc(T("Restore")))
        : btn("suspend", esc(T("Suspend")), "cp-btn-danger")) +
      (awaiting ? btn("final_approve", esc(T("Final approve")), "cp-btn-primary") +
        btn("final_changes", esc(T("Ask changes"))) +
        btn("final_reject", esc(T("Reject")), "cp-btn-danger") : "") +
      btn("view_as", esc(T("View as"))) + btn("password_reset", esc(T("Password reset")));
  }
  async function loadUsers(section) {
    var kind = USER_KIND[section];
    var title = tSection(section);
    var b = bodyEl();
    b.innerHTML = topBar(title, exportTools(section)) +
      '<div class="cp-panel"><div class="cp-row">' +
      '<span><label class="cp-small">' + esc(T("Search name / email / ID")) + '<input class="cp-input" id="cp-q" type="search" placeholder="' + esc(T("Search…")) + '"></label></span>' +
      '<span><label class="cp-small">' + esc(T("Status")) + '<select class="cp-select" id="cp-status">' +
      '<option value="">' + esc(T("All statuses")) + "</option>" +
      ["active", "pending", "approved", "suspended", "rejected"].map(function (st) {
        return '<option value="' + st + '">' + esc(TStatus(st)) + "</option>";
      }).join("") + "</select></label></span>" +
      '<span><label class="cp-small">' + esc(T("Country")) + '<input class="cp-input" id="cp-country" placeholder="e.g. PK, GB, US"></label></span>' +
      '<span><label class="cp-small">Blue Tick<select class="cp-select" id="cp-tick">' +
      '<option value="">All — Verified and Unverified</option>' +
      '<option value="verified">Verified only</option>' +
      '<option value="unverified">Unverified only</option></select></label></span>' +
      '<span class="cp-narrow"><button class="cp-btn cp-btn-primary" id="cp-apply" type="button">' + esc(T("Apply")) + "</button></span>" +
      '</div></div><div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">' + esc(T("Loading…")) + "</p>";
      try {
        var rows = await fetchUsers(kind,
          document.getElementById("cp-q").value.trim(),
          document.getElementById("cp-status").value,
          document.getElementById("cp-country").value.trim());
        S.currentRows = rows;
        var tickFilter = document.getElementById("cp-tick").value;
        var tickOk = function (r) {
          var on = !!(r.blue_tick || r.is_blue_tick || r.verified_blue_tick);
          return !tickFilter || (tickFilter === "verified") === on;
        };
        var realRows = rows.filter(function (r) { return !isTestRow(r) && tickOk(r); });
        var testRows = rows.filter(function (r) { return isTestRow(r) && tickOk(r); });
        var realAll = rows.filter(function (r) { return !isTestRow(r); });
        var verifiedCount = realAll.filter(function (r) {
          return !!(r.blue_tick || r.is_blue_tick || r.verified_blue_tick);
        }).length;
        list.innerHTML = '<div class="cp-panel"><h3>' + esc(title) +
          ' <span class="cp-muted cp-small">(' + realRows.length + ")</span></h3>" +
          '<p class="cp-muted">Blue Tick: <strong>' + verifiedCount + " Verified</strong> · <strong>" +
          (realAll.length - verifiedCount) + " Unverified</strong>. " +
          "Blue Tick is completely free. It is assigned or removed only by Admin, Super Admin or CEO, " +
          "with a reason, after reviewing documents.</p>" +
          genericTable(realRows, { maxCols: 8,
            actions: function (row) { return userActions(row, rows.indexOf(row)); },
            empty: T("No matching records.") }) + "</div>" +
          (testRows.length
            ? '<div class="cp-panel"><h3>' + esc(T("Test / demo accounts")) +
              ' <span class="cp-badge-test">TEST</span> <span class="cp-muted cp-small">(' + testRows.length + ")</span></h3>" +
              '<p class="cp-muted cp-small">' + esc(T("Kept separate from real accounts and real totals.")) + "</p>" +
              genericTable(testRows, { maxCols: 8, actions: function (row) { return userActions(row, rows.indexOf(row)); } }) + "</div>"
            : "");
        bindUserActions(rows, run);
        bindExports(rows, section);
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    document.getElementById("cp-apply").addEventListener("click", run);
    var debounce = null;
    document.getElementById("cp-q").addEventListener("input", function () {
      clearTimeout(debounce); debounce = setTimeout(run, 450);
    });
    ["cp-status", "cp-tick"].forEach(function (id) {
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
    if (action === "review_documents") { reviewDocuments(row, reload); return; }
    if (action === "blue_tick_history") { showBlueTickHistory(row); return; }
    if (guardViewAs()) return;
    if (action === "view_as") { startViewAs(row); return; }
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    if (action.indexOf("final_") === 0) {
      var decision = action === "final_approve" ? "approved"
        : action === "final_changes" ? "changes_requested" : "rejected";
      if (row.tutor_approval_status != null || row.role === "tutor")
        finalDecision("teacher", uid, row, decision, reload);
      else
        finalDecision("institute", row.institute_id || uid, row, decision, reload);
      return;
    }
    if (action === "password_reset") {
      if (!row.email) { errMsg(new Error(T("No email on this record — cannot send a reset link."))); return; }
      /* Step 1: explicit confirmation. Nothing is sent before this. */
      var confirmed = await new Promise(function (resolve) {
        var m = openModal(TF("Send password reset to {name}", { name: name }),
          '<dl class="cp-kv"><dt>' + esc(T("Account")) + "</dt><dd>" + esc(name) + "</dd>" +
          "<dt>" + esc(T("Email")) + "</dt><dd>" + esc(row.email) + "</dd></dl>" +
          '<p class="cp-muted">' + esc(TF("A reset link will be emailed to {email}. You never see or set their password. The request is audit-logged.", { email: row.email })) + "</p>" +
          "<label>" + esc(T("Reason")) + esc(T(" (required, recorded in audit log)")) +
          '<textarea class="cp-textarea" id="cp-reset-reason" style="font-family:inherit"></textarea></label>' +
          '<p><label><input type="checkbox" id="cp-reset-confirm"> ' +
          esc(TF("I confirm: send the password reset email to {email} now.", { email: row.email })) + "</label></p>" +
          '<p id="cp-reset-err" class="cp-muted"></p>' +
          '<div class="cp-row"><button class="cp-btn cp-btn-primary" id="cp-reset-send" type="button" disabled>' +
          esc(T("Send reset email")) + '</button>' +
          '<button class="cp-btn" id="cp-reset-cancel" type="button">' + esc(T("Cancel")) + "</button></div>");
        if (!m) { resolve(null); return; }
        var box = document.getElementById("cp-reset-confirm");
        var send = document.getElementById("cp-reset-send");
        box.addEventListener("change", function () { send.disabled = !box.checked; });
        document.getElementById("cp-reset-cancel").addEventListener("click", function () { m.close(); resolve(null); });
        send.addEventListener("click", function () {
          var reason = document.getElementById("cp-reset-reason").value.trim();
          if (!reason) {
            document.getElementById("cp-reset-err").textContent = T("Please write a reason first.");
            return;
          }
          send.disabled = true;
          send.textContent = T("Sending…");
          resolve({ reason: reason, modal: m });
        });
      });
      if (!confirmed) return;
      var resetReq = null;
      try {
        resetReq = await rpc("tuvio_ceo_password_reset_log",
          { p_user_id: uid, p_reason: confirmed.reason });
        var targetEmail = (isObj(resetReq) && resetReq.target_email) || row.email;
        var c = client();
        var res = await c.auth.resetPasswordForEmail(targetEmail,
          { redirectTo: location.origin + "/login" });
        if (res && res.error) throw new Error(res.error.message);
        if (isObj(resetReq) && resetReq.request_id) {
          try {
            resetReq = await rpc("tuvio_ceo_password_reset_confirm", {
              p_request_id: resetReq.request_id, p_status: "sent",
              p_detail: "Reset email sent from CEO portal"
            });
          } catch (e2) { /* email sent; confirmation is best effort */ }
        }
        /* Step 2: confirmation screen — only after the email call succeeds. */
        confirmed.modal.body.innerHTML =
          '<p><span class="cp-pill">' + esc(T("Sent")) + "</span></p>" +
          "<h3>" + esc(T("Password reset email sent")) + "</h3>" +
          '<dl class="cp-kv"><dt>' + esc(T("Account")) + "</dt><dd>" + esc(name) + "</dd>" +
          "<dt>" + esc(T("Email")) + "</dt><dd>" + esc(row.email) + "</dd>" +
          "<dt>" + esc(T("Sent at")) + "</dt><dd>" + esc(new Date().toLocaleString(CP_LOCALE)) + "</dd>" +
          (isObj(resetReq) && resetReq.request_id
            ? "<dt>" + esc(T("Request")) + "</dt><dd>" + esc(resetReq.request_id) +
              " · " + esc(TStatus(resetReq.status || "sent")) + "</dd>" : "") + "</dl>" +
          '<p class="cp-muted">' + esc(T("They open the link in that email and set their own new password. You never see it. This request is in the audit log. If the email does not arrive, ask them to check spam, then send again.")) + "</p>" +
          '<p><button class="cp-btn cp-btn-primary" id="cp-reset-done" type="button">' + esc(T("Done")) + "</button></p>";
        document.getElementById("cp-reset-done").addEventListener("click", confirmed.modal.close);
        okMsg(TF("Password reset email sent to {email}.", { email: row.email }));
      } catch (e) {
        if (isObj(resetReq) && resetReq.request_id) {
          try {
            await rpc("tuvio_ceo_password_reset_confirm", {
              p_request_id: resetReq.request_id, p_status: "failed",
              p_detail: String(e && e.message || e)
            });
          } catch (e3) { /* keep original error */ }
        }
        confirmed.modal.body.innerHTML =
          '<p class="cp-note" role="alert">' + esc(T("Password reset email was NOT sent.")) + " " +
          esc(plainError(e)) + "</p>" +
          '<p><button class="cp-btn" id="cp-reset-done" type="button">' + esc(T("Close")) + "</button></p>";
        document.getElementById("cp-reset-done").addEventListener("click", confirmed.modal.close);
      }
      return;
    }
    var titles = {
      suspend: TF("Suspend {name}", { name: name }), restore: TF("Restore {name}", { name: name }),
      approve: TF("Approve {name}", { name: name }), reject: TF("Reject {name}", { name: name }),
      blue_tick_grant: TF("Assign Blue Tick to {name}", { name: name }),
      blue_tick_remove: TF("Remove Blue Tick from {name}", { name: name })
    };
    var hints = {
      suspend: T("They will lose access until restored."),
      blue_tick_grant: T("Blue Tick is completely free and means identity and qualification were verified by Admin, Super Admin or CEO. An approved government ID and an approved qualification certificate or CV are required first — check Review Documents. Write the reason; it is saved in the Blue Tick history."),
      blue_tick_remove: T("The Verified Blue Tick will be removed and the account will show Unverified. Write the reason; it is saved in the Blue Tick history.")
    };
    var reason2 = await askReason(titles[action] || action, hints[action] || "",
      ["suspend", "reject", "blue_tick_grant", "blue_tick_remove"].indexOf(action) >= 0);
    if (reason2 == null) return;
    try {
      await rpc("tuvio_ceo_user_action", { p_user_id: uid, p_action: action, p_reason: reason2 || null });
      okMsg(action === "blue_tick_grant" ? TF("{name} is now Verified (Blue Tick assigned).", { name: name })
        : action === "blue_tick_remove" ? TF("{name} is now Unverified (Blue Tick removed).", { name: name })
        : TF("Done: {title}.", { title: titles[action] || action }));
      if (reload) reload();
    } catch (e) { errMsg(e); }
  }
  function blueTickHistoryHtml(data, row) {
    var apps = asArr(data && data.blue_tick);
    var actions = asArr(data && data.ceo_actions).filter(function (a) {
      return a.action === "blue_tick_grant" || a.action === "blue_tick_remove";
    });
    var current = apps.filter(function (a) { return a.status === "approved"; })[0] || apps[0];
    var on = !!(row && (row.blue_tick || row.is_blue_tick || row.verified_blue_tick)) ||
      !!(current && current.status === "approved" &&
        (!current.expires_at || new Date(current.expires_at) > new Date()));
    var events = actions.map(function (a) {
      return { when: a.created_at, what: plainLabel(a.action), reason: a.reason };
    });
    apps.forEach(function (a) {
      events.push({ when: a.decided_at || a.updated_at || a.created_at,
        what: "Blue Tick application — " + plainLabel(a.status || "pending"),
        reason: a.reason });
    });
    events.sort(function (x, y) { return String(y.when || "").localeCompare(String(x.when || "")); });
    return '<p>Current status: ' + blueTickPill({ blue_tick: on }) + "</p>" +
      (current && current.expires_at
        ? '<p class="cp-muted cp-small">Verified until ' + esc(fmtDate(current.expires_at)) + ".</p>" : "") +
      (events.length
        ? '<div class="cp-scroll"><table class="cp-table"><thead><tr><th>Date</th><th>Change</th><th>Reason</th></tr></thead><tbody>' +
          events.map(function (e) {
            return '<tr><td data-label="Date">' + esc(fmtDate(e.when)) + '</td><td data-label="Change">' + esc(e.what) +
              '</td><td data-label="Reason">' + esc(e.reason || "—") + "</td></tr>";
          }).join("") + "</tbody></table></div>"
        : '<p class="cp-muted">No Blue Tick history yet. Assign or remove actions, with their reasons, will appear here.</p>');
  }
  async function showBlueTickHistory(row) {
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || "Account";
    var m = openModal("Blue Tick History — " + name,
      '<p class="cp-muted">' + esc(T("Loading…")) + "</p>");
    if (!m) return;
    try {
      var data = await rpc("tuvio_ceo_user_detail", { p_user_id: uid });
      m.body.innerHTML = blueTickHistoryHtml(isObj(data) ? data : {}, row);
    } catch (e) {
      m.body.innerHTML = '<p class="cp-note" role="alert">' + esc(plainError(e)) + "</p>";
    }
  }
  /* Review Documents for one Teacher/Student/Academy/Company account:
     every submitted document, view in the viewer, approve / ask
     resubmit / reject with a reason (existing guarded RPC). */
  /* Compact document line: kind + status badge, then small actions.
     View is ALWAYS shown (approved documents stay re-checkable);
     Approve disappears once approved, Reject once rejected. */
  function docLineHtml(d, viewAttr, decideAttr, idx) {
    var hist = "Submitted " + fmtDate(d.created_at) +
      (d.updated_at && d.updated_at !== d.created_at ? " \u00b7 Decided " + fmtDate(d.updated_at) : "") +
      (d.review_reason ? " \u00b7 " + d.review_reason : "");
    return '<div class="cp-docline"><span class="cp-doc-kind">' +
      esc(plainLabel(d.kind || "document")) + "</span>" + statusPill(d.status || "") +
      '<button type="button" class="cp-btn cp-btn-sm" ' + viewAttr + '="' + idx + '">View document</button>' +
      (S.viewAs ? "" :
        (d.status !== "approved"
          ? '<button type="button" class="cp-btn cp-btn-sm cp-btn-primary" ' + decideAttr + '="approved" data-idx="' + idx + '">Approve</button>' : "") +
        (d.status !== "changes_required"
          ? '<button type="button" class="cp-btn cp-btn-sm" ' + decideAttr + '="changes_required" data-idx="' + idx + '">Ask resubmit</button>' : "") +
        (d.status !== "rejected"
          ? '<button type="button" class="cp-btn cp-btn-sm cp-btn-danger" ' + decideAttr + '="rejected" data-idx="' + idx + '">Reject</button>' : "")) +
      '<span class="cp-muted cp-small" style="flex:1 1 100%">' + esc(hist) + "</span></div>";
  }
  async function reviewDocuments(row, reload) {
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || "Account";
    var m = openModal("Review Documents — " + name,
      '<p class="cp-muted">' + esc(T("Loading…")) + "</p>");
    if (!m) return;
    var render = async function () {
      try {
        var data = await rpc("tuvio_ceo_user_detail", { p_user_id: uid });
        var docs = asArr(isObj(data) ? data.documents : []);
        if (!docs.length) {
          m.body.innerHTML = '<p>Blue Tick status: ' + blueTickPill(row) + "</p>" +
            '<p class="cp-muted">No documents submitted yet. Blue Tick can be assigned only after an approved government ID and an approved qualification certificate or CV.</p>';
          return;
        }
        m.body.innerHTML =
          '<div class="cp-compact-head"><b>' + esc(name) + "</b>" +
          (row.email ? '<span class="cp-mail">' + esc(row.email) + "</span>" : "") +
          "<span>Blue Tick: " + blueTickPill(row) + "</span></div>" +
          '<p class="cp-muted cp-small">View each document, then Approve, Ask resubmit or Reject. ' +
          "Approved documents stay here with an Approved \u2713 badge and can be viewed again any time. " +
          "After the government ID and qualification/CV are approved, use Assign Blue Tick on the management page.</p>" +
          (function () {
            var waiting = docs.filter(function (d) { return d.status !== "approved" && d.status !== "rejected" && d.status !== "changes_required"; });
            return (waiting.length >= 1 && !S.viewAs
              ? '<div class="cp-approve-all"><button type="button" class="cp-btn cp-btn-primary" data-cp-rd-approve-all="1">Approve all ' + waiting.length + " waiting documents</button></div>"
              : "") +
              docs.map(function (d, di) { return docLineHtml(d, "data-cp-rd-view", "data-cp-rd", di); }).join("");
          })();
        m.body.querySelectorAll("[data-cp-rd-view]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            openDocViewer(docs[Number(btn.dataset.cpRdView)], docs,
              S.viewAs ? null : function (d, dec) {
                return decideDocument(d, dec, function () { render(); if (reload) reload(); });
              });
          });
        });
        m.body.querySelectorAll("[data-cp-rd]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            btn.disabled = true;
            var done = await decideDocument(docs[Number(btn.dataset.idx)], btn.dataset.cpRd, null,
              btn.dataset.cpRd === "approved" ? { skipConfirm: true } : null);
            if (done) { render(); if (reload) reload(); } else btn.disabled = false;
          });
        });
        var allBtn = m.body.querySelector("[data-cp-rd-approve-all]");
        if (allBtn) allBtn.addEventListener("click", async function () {
          var waiting = docs.filter(function (d) { return d.status !== "approved" && d.status !== "rejected" && d.status !== "changes_required"; });
          var reason = await confirmModal("Approve all documents \u2014 " + name,
            "<p class=\"cp-muted\">Approve all " + waiting.length + " waiting documents for " + esc(name) +
            " in one go? Each decision is saved and recorded.</p>", "Yes, approve all", false);
          if (reason == null) return;
          allBtn.disabled = true; allBtn.textContent = "Approving\u2026";
          var ok = 0, fail = 0;
          for (var i = 0; i < waiting.length; i++) {
            var done = await decideDocument(waiting[i], "approved", null, { skipConfirm: true, silent: true, reason: reason });
            if (done) ok++; else fail++;
          }
          okMsg("Approved \u2713 \u2014 " + ok + " document(s) for " + name + " approved and saved." +
            (fail ? " " + fail + " could not be saved." : ""));
          render(); if (reload) reload();
        });
      } catch (e) {
        m.body.innerHTML = '<p class="cp-note" role="alert">' + esc(plainError(e)) + "</p>";
      }
    };
    render();
  }
  async function showUserDetail(row, readOnly) {
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    var m = openModal(readOnly ? TF("Viewing as (read-only): {name}", { name: name }) : name,
      '<p class="cp-muted">' + esc(T("Loading full record…")) + "</p>");
    if (!m) return;
    var detail = row;
    try {
      var data = await rpc("tuvio_ceo_user_detail", { p_user_id: uid });
      detail = isObj(data) ? (pick(data, ["user", "profile", "detail", "account"]) || data) : row;
      if (isObj(data) && detail !== data) detail = Object.assign({}, detail, {});
      var extra = isObj(data) ? data : {};
      m.body.innerHTML =
        (readOnly ? '<p class="cp-note">' + esc(T("Read-only view-as summary. No changes can be made here.")) + "</p>" : "") +
        kvHtml(detail) +
        (asArr(extra.documents).length
          ? '<div class="cp-panel"><h3>' + esc(T("Documents")) + "</h3>" +
            asArr(extra.documents).map(function (d, di) {
              return '<div class="cp-setting"><span class="cp-setting-name"><strong>' +
                esc(tLabel(d.kind || "document")) + "</strong> " + statusPill(d.status || "") +
                '<div class="cp-muted cp-small">' +
                esc(fmtDate(d.created_at)) + "</div></span>" +
                '<button type="button" class="cp-btn cp-btn-sm" data-cp-detail-doc="' + di + '">' +
                esc(T("View document")) + "</button></div>";
            }).join("") + "</div>"
          : "") +
        '<div class="cp-panel"><h3>Blue Tick</h3>' + blueTickHistoryHtml(extra, row) + "</div>" +
        sectionsHtml(extra, ["Documents", "Blue Tick", "Ceo Actions", "Documents Viewer",
          "Password Reset Requests", "Effective Permissions"]) +
        (readOnly ? "" :
          '<div class="cp-panel"><h3>' + esc(T("Edit basic details")) + '</h3><div class="cp-row">' +
          '<span><label class="cp-small">' + esc(T("Name")) + '<input class="cp-input" id="cp-edit-name" value="' +
          esc(detail.display_name || detail.full_name || detail.name || "") + '"></label></span>' +
          '<span><label class="cp-small">' + esc(T("Country")) + '<input class="cp-input" id="cp-edit-country" value="' +
          esc(detail.country || detail.country_code || "") + '"></label></span>' +
          '<span class="cp-narrow"><button class="cp-btn cp-btn-primary" id="cp-edit-save" type="button">' + esc(T("Save edit")) + "</button></span>" +
          '</div><p class="cp-muted cp-small">' + esc(T("Basic details only. Role, status and approvals change through their own guarded actions.")) + "</p></div>" +
          '<div class="cp-row">' + userActions(Object.assign({}, row, detail), 0) + "</div>");
      m.body.querySelectorAll("[data-cp-detail-doc]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var docs = asArr(extra.documents);
          openDocViewer(docs[Number(btn.dataset.cpDetailDoc)], docs,
            readOnly ? null : function (d, dec) { return decideDocument(d, dec, loadSection); });
        });
      });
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
            var c2 = client();
            var upd = await c2.from("tuvio_profiles").update({
              display_name: document.getElementById("cp-edit-name").value.trim(),
              country: document.getElementById("cp-edit-country").value.trim()
            }).eq("id", uid).select("id");
            if (upd && upd.error) throw new Error(upd.error.message);
            if (!upd || !upd.data || !upd.data.length)
              throw new Error(T("Edit was not saved — the database refused it."));
            m.close(); okMsg(TF("Details updated for {name}.", { name: name })); loadSection();
          } catch (e) { save.disabled = false; errMsg(e); }
        });
      }
    } catch (e) {
      m.body.innerHTML = kvHtml(row);
      errMsg(e);
    }
  }


  /* ---------------- confirmation + documents viewer + final approval ---------------- */
  function confirmModal(title, bodyHtml, confirmText, requireReason) {
    return new Promise(function (resolve) {
      var m = openModal(title, bodyHtml +
        "<label>" + esc(T("Reason")) + esc(T(requireReason ? " (required, recorded in audit log)" : " (optional)")) +
        '<textarea class="cp-textarea" id="cp-confirm-reason" style="font-family:inherit"></textarea></label>' +
        '<p id="cp-confirm-err" class="cp-muted"></p>' +
        '<div class="cp-row" style="margin-top:12px"><button class="cp-btn cp-btn-primary" id="cp-confirm-ok" type="button">' +
        esc(confirmText || T("Confirm")) + '</button>' +
        '<button class="cp-btn" id="cp-confirm-cancel" type="button">' + esc(T("Cancel")) + "</button></div>");
      if (!m) { resolve(null); return; }
      m.body.querySelector("#cp-confirm-cancel").addEventListener("click", function () { m.close(); resolve(null); });
      m.body.querySelector("#cp-confirm-ok").addEventListener("click", function () {
        var v = m.body.querySelector("#cp-confirm-reason").value.trim();
        var sel = m.body.querySelector("#cp-reason-select");
        if (sel && sel.value) v = sel.value + (v ? " \u2014 " + v : "");
        if (requireReason && !v) {
          m.body.querySelector("#cp-confirm-err").textContent = T("Please write a reason first.");
          return;
        }
        m.close(); resolve(v);
      });
    });
  }
  async function fetchUserDocuments(userId) {
    var c = client(); if (!c || !userId) return [];
    var q = await c.from("tuvio_documents")
      .select("id,user_id,kind,status,review_reason,storage_path,created_at,updated_at")
      .eq("user_id", userId).order("created_at", { ascending: false });
    if (q && q.error) throw new Error(q.error.message);
    return (q && q.data) || [];
  }
  async function docSignedUrl(doc) {
    var c = client(); if (!c) throw new Error(T("Site is not configured yet."));
    if (doc.object_exists === false)
      throw new Error(T("Document row exists but the file is missing in storage. Ask the user to re-upload it."));
    var bucket = doc.bucket || "tuvio-verification";
    var path = doc.storage_path, expires = 900;
    if (doc.id) {
      /* Backend authorises + audit-logs the view and returns the exact
         bucket/path/expiry for storage.createSignedUrl. */
      var auth = await rpc("tuvio_ceo_document_signed_url",
        { p_document: doc.id, p_expires_seconds: 900 });
      if (isObj(auth)) {
        if (auth.object_exists === false)
          throw new Error(T("Document row exists but the file is missing in storage. Ask the user to re-upload it."));
        bucket = auth.bucket || bucket;
        path = auth.storage_path || path;
        expires = auth.expires_in || expires;
        doc.mime_type = auth.mime_type || doc.mime_type;
      }
    }
    if (!path) throw new Error(T("No file is attached to this document record yet."));
    path = String(path).replace(/^tuvio-verification\//, "");
    var r = await c.storage.from(bucket).createSignedUrl(path, expires);
    if (r && r.error) throw new Error(r.error.message);
    var url = r && r.data && r.data.signedUrl;
    if (!url) throw new Error(T("Document link did not open."));
    return { url: url, path: path };
  }
  /* View-only document viewer: image / PDF / video, zoom, prev-next,
     and the decision buttons when the caller allows deciding. */
  async function openDocViewer(doc, siblings, onDecide) {
    siblings = asArr(siblings).length ? siblings : [doc];
    var idx = Math.max(0, siblings.indexOf(doc));
    var m = openModal(T("Document viewer"), '<p class="cp-muted">' + esc(T("Loading…")) + "</p>");
    if (!m) return;
    var zoom = 100;
    var render = async function () {
      var d = siblings[idx];
      m.body.innerHTML =
        '<div class="cp-row" style="justify-content:space-between"><span class="cp-narrow"><strong>' +
        esc(tLabel(d.kind || "document")) + "</strong> " + statusPill(d.status || "") + "</span>" +
        '<span class="cp-narrow cp-muted cp-small">' + (idx + 1) + " / " + siblings.length + " · " +
        esc(fmtDate(d.created_at)) + "</span></div>" +
        (d.display_name || d.owner_name ? '<p class="cp-muted cp-small">' + esc(d.display_name || d.owner_name) +
          (d.email ? " · " + esc(d.email) : "") + "</p>" : "") +
        (d.object_exists === false ? '<p class="cp-note" role="alert">' +
          esc(T("Document row exists but the file is missing in storage. Ask the user to re-upload it.")) + "</p>" : "") +
        (d.review_reason ? '<p class="cp-note">' + esc(d.review_reason) + "</p>" : "") +
        '<div class="cp-doc-stage" id="cp-doc-stage"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>" +
        '<div class="cp-row" style="margin-top:10px">' +
        '<button class="cp-btn cp-btn-sm cp-narrow" id="cp-doc-prev" type="button"' + (idx === 0 ? " disabled" : "") + ">" + esc(T("Previous")) + "</button>" +
        '<button class="cp-btn cp-btn-sm cp-narrow" id="cp-doc-next" type="button"' + (idx >= siblings.length - 1 ? " disabled" : "") + ">" + esc(T("Next")) + "</button>" +
        '<button class="cp-btn cp-btn-sm cp-narrow" id="cp-doc-zout" type="button">−</button>' +
        '<button class="cp-btn cp-btn-sm cp-narrow" id="cp-doc-zin" type="button">+</button>' +
        '<span class="cp-narrow cp-muted cp-small">' + esc(T("View only — download is not available.")) + "</span></div>" +
        (d.status === "approved"
          ? '<p class="cp-note" role="status">Approved \u2713 — this document is approved. You can view it again any time from Review Documents.</p>' : "") +
        (onDecide && !S.viewAs
          ? '<div class="cp-docline" style="margin-top:10px">' +
            (d.status !== "approved" ? '<button class="cp-btn cp-btn-sm cp-btn-primary" data-cp-viewer-decide="approved" type="button">Approve</button>' : "") +
            (d.status !== "changes_required" ? '<button class="cp-btn cp-btn-sm" data-cp-viewer-decide="changes_required" type="button">Ask resubmit</button>' : "") +
            (d.status !== "rejected" ? '<button class="cp-btn cp-btn-sm cp-btn-danger" data-cp-viewer-decide="rejected" type="button">Reject</button>' : "") +
            "</div>"
          : "");
      var prev = m.body.querySelector("#cp-doc-prev"), next = m.body.querySelector("#cp-doc-next");
      if (prev) prev.addEventListener("click", function () { idx--; zoom = 100; render(); });
      if (next) next.addEventListener("click", function () { idx++; zoom = 100; render(); });
      var zin = m.body.querySelector("#cp-doc-zin"), zout = m.body.querySelector("#cp-doc-zout");
      var applyZoom = function () {
        var img = m.body.querySelector("#cp-doc-img");
        if (img) img.style.width = zoom + "%";
      };
      if (zin) zin.addEventListener("click", function () { zoom = Math.min(300, zoom + 25); applyZoom(); });
      if (zout) zout.addEventListener("click", function () { zoom = Math.max(40, zoom - 25); applyZoom(); });
      m.body.querySelectorAll("[data-cp-viewer-decide]").forEach(function (b) {
        b.addEventListener("click", async function () {
          b.disabled = true;
          var done = await onDecide(d, b.dataset.cpViewerDecide);
          /* Stay in the viewer and show the new badge in place — the old
             code closed everything, so approval looked like it vanished. */
          if (done) render(); else b.disabled = false;
        });
      });
      var stage = m.body.querySelector("#cp-doc-stage");
      try {
        var got = await docSignedUrl(d);
        var path = got.path.toLowerCase();
        if (/\.(png|jpe?g|webp|gif|bmp)$/.test(path) || /selfie|photo|image/.test(String(d.kind || "")))
          stage.innerHTML = '<img id="cp-doc-img" alt="' + esc(tLabel(d.kind || "document")) + '" src="' + esc(got.url) + '">';
        else if (/\.pdf$/.test(path))
          stage.innerHTML = '<iframe title="' + esc(T("Document viewer")) + '" src="' + esc(got.url) + '"></iframe>';
        else if (/\.(mp4|webm|mov)$/.test(path) || /video/.test(String(d.kind || "")))
          stage.innerHTML = '<video controls playsinline src="' + esc(got.url) + '"></video>';
        else
          stage.innerHTML = '<p><a class="cp-btn cp-btn-primary" target="_blank" rel="noopener" href="' +
            esc(got.url) + '">' + esc(T("Open document")) + "</a></p>";
      } catch (e) {
        stage.innerHTML = '<p class="cp-note" role="alert">' + esc(plainError(e)) + "</p>";
      }
    };
    render();
  }
  async function decideDocument(doc, decision, reload, opts) {
    opts = opts || {};
    if (guardViewAs()) return false;
    if (!doc || !doc.id) { errMsg(new Error("This document record is missing its reference. Refresh the page and try again.")); return false; }
    var who = doc.display_name || doc.owner_name || doc.email || tLabel(doc.kind || "document");
    var kind = plainLabel(doc.kind || "document");
    var verb = decision === "approved" ? "Approve" : decision === "rejected" ? "Reject" : "Ask resubmit";
    var reasonOptions = decision === "approved" ? "" :
      '<label>Reason (choose one)<select class="cp-select" id="cp-reason-select">' +
      '<option value="">\u2014 Choose a clear reason \u2014</option>' +
      ["Blurry or not readable \u2014 please upload a clear copy",
       "Wrong document uploaded \u2014 please upload the correct document",
       "Document is expired \u2014 please upload a valid document",
       "Name on document does not match the account name",
       "Photo / face is not clear \u2014 please retake in good light",
       "Document is incomplete or cropped \u2014 please upload the full document",
       "Information does not match \u2014 please check and resubmit",
       "Other \u2014 written below"].map(function (r) {
        return '<option value="' + esc(r) + '">' + esc(r) + "</option>";
      }).join("") + "</select></label>" +
      '<p class="cp-muted cp-small">The teacher is notified automatically by email and dashboard notification with this reason.</p>';
    var reason = opts.skipConfirm ? (opts.reason || "") : await confirmModal(verb + " document \u2014 " + who,
      '<p class="cp-muted">Document: ' + esc(kind) + " for " + esc(who) +
      ". This decision is saved, recorded, and the user is notified by email and dashboard notification.</p>" + reasonOptions,
      decision === "approved" ? "Yes, approve" : decision === "rejected" ? "Yes, reject" : "Yes, ask resubmit",
      decision !== "approved");
    if (reason == null) return false;
    try {
      var saved = await rpc("tuvio_ceo_document_decide", {
        p_document: doc.id, p_decision: decision, p_reason: reason || null
      });
      /* Verify the backend really saved the status we asked for before
         telling the CEO it worked. */
      if (isObj(saved) && saved.status && saved.status !== decision)
        throw new Error("The decision did not save (status is still " + plainLabel(saved.status) + "). Please try again.");
      doc.status = decision;
      if (isObj(saved)) {
        if (saved.review_reason != null) doc.review_reason = saved.review_reason;
        if (saved.updated_at) doc.updated_at = saved.updated_at;
      }
      if (reason) doc.review_reason = reason;
      /* Keep it visible in Approvals with its badge + View button. */
      S.decidedDocs = S.decidedDocs.filter(function (x) { return x.id !== doc.id; });
      S.decidedDocs.unshift(Object.assign({}, doc));
      if (!opts.silent) okMsg(decision === "approved"
        ? "Approved \u2713 \u2014 " + kind + " for " + who + " is approved and saved."
        : decision === "rejected"
          ? "Rejected \u2014 " + kind + " for " + who + " is saved as rejected."
          : "Saved \u2014 " + who + " was asked to resubmit the " + kind + ".");
      if (reload) { try { reload(); } catch (e2) { /* decision already saved */ } }
      return true;
    } catch (e) {
      errMsg(new Error("Not saved: " + plainError(e)));
      return false;
    }
  }
  /* Final approval for a teacher or academy/company. CEO uses the
     CEO-only provider decision RPC; Super Admin uses the admin review
     RPCs. A confirmation checklist is shown before anything is saved. */
  async function finalDecision(kind, targetId, row, decision, reload) {
    if (guardViewAs()) return false;
    var name = row.display_name || row.name || row.owner_name || row.email || targetId;
    var readiness = isObj(row.readiness) ? row.readiness : null;
    var missing = readiness ? asArr(readiness.missing) : [];
    var notReady = decision === "approved" && readiness && readiness.ready === false;
    var checklist =
      (readiness
        ? '<p>' + (readiness.ready
            ? '<span class="cp-pill">' + esc(T("Ready for final approval")) + "</span>"
            : '<span class="cp-badge-urgent">' + esc(T("Not ready")) + "</span> " +
              esc(T("Missing")) + ": " + esc(missing.map(function (m) { return tLabel(m); }).join(", "))) + "</p>"
        : "") +
      '<dl class="cp-kv">' +
      "<dt>" + esc(T("Account")) + "</dt><dd>" + esc(name) + (row.email || row.owner_email ? " · " + esc(row.email || row.owner_email) : "") + "</dd>" +
      "<dt>" + esc(T("Type")) + "</dt><dd>" + esc(TStatus(kind)) + "</dd>" +
      "<dt>" + esc(T("Current status")) + "</dt><dd>" + esc(TStatus(row.approval_status || row.tutor_approval_status || row.institute_approval_status || "pending")) + "</dd>" +
      (row.identity_check ? "<dt>" + esc(T("Identity check")) + "</dt><dd>" + esc(TStatus(row.identity_check)) + "</dd>" : "") +
      (row.qualification_check ? "<dt>" + esc(T("Qualification check")) + "</dt><dd>" + esc(TStatus(row.qualification_check)) + "</dd>" : "") +
      (row.pending_documents != null ? "<dt>" + esc(T("Documents waiting")) + "</dt><dd>" + esc(row.pending_documents) + "</dd>" : "") +
      (row.approved_documents != null ? "<dt>" + esc(T("Documents approved")) + "</dt><dd>" + esc(row.approved_documents) + "</dd>" : "") +
      "</dl>" +
      '<p class="cp-muted">' + esc(decision === "approved"
        ? T("Final approval makes this account public and bookable. Check the documents first — approval is audit-logged and the user is notified.")
        : decision === "changes_requested"
          ? T("They will be asked to fix and resubmit. Write exactly what must change.")
          : T("Rejection closes this application. Write the reason the user will read.")) + "</p>";
    if (notReady) {
      errMsg(new Error(TF("Final approval is blocked until these are complete: {missing}. Decide the documents first, or ask for changes.",
        { missing: missing.map(function (m) { return tLabel(m); }).join(", ") })));
      return false;
    }
    var reason = await confirmModal(
      TF(decision === "approved" ? "Final approval — {name}" : decision === "rejected" ? "Reject — {name}" : "Ask changes — {name}",
        { name: name }),
      checklist, decision === "approved" ? "Yes, final approve" : decision === "rejected" ? "Yes, reject" : "Yes, ask changes", decision !== "approved");
    if (reason == null) return false;
    try {
      if (S.role === "ceo") {
        await rpc("tuvio_ceo_final_approval", {
          p_kind: kind === "teacher" ? "teacher" : "organisation",
          p_target: targetId,
          p_decision: decision, p_reason: reason || null
        });
      } else if (kind === "teacher") {
        await rpc("tuvio_admin_review_tutor", {
          p_tutor_id: targetId, p_decision: decision, p_reason: reason || null,
          p_identity_check: row.identity_check || "pending",
          p_qualification_check: row.qualification_check || "pending"
        });
      } else {
        await rpc("tuvio_admin_review_institute", {
          p_institute_id: targetId, p_decision: decision, p_reason: reason || null,
          p_verified: false
        });
      }
      okMsg(TF("Decision saved: {decision} for {who}.", { decision: TStatus(decision), who: name }));
      if (reload) reload();
      return true;
    } catch (e) { errMsg(e); return false; }
  }

  /* ---------------- approvals & verification ---------------- */
  async function loadApprovals() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Approvals & Verification"), exportTools("approvals")) +
      '<p class="cp-muted cp-small">All documents for each teacher are in one card below \u2014 view, approve all, then final approve on the same screen. Blue Tick is free.</p>' +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">' + esc(T("Loading…")) + "</p>";
      try {
        var data = await rpc("tuvio_ceo_approvals");
        data = data || {};
        var teachers = asArr(data.teachers), orgs = asArr(data.organisations),
          docs = asArr(data.documents), ticks = asArr(data.blue_tick);
        if (!teachers.length && !orgs.length) {
          try {
            var qd = await rpc("tuvio_ceo_provider_approval_queue");
            var q = asArr(isObj(qd) ? qd.queue : qd);
            teachers = q.filter(function (x) { return x.kind === "teacher" || x.kind === "tutor"; })
              .map(function (x) { return Object.assign({}, x, { user_id: x.target, display_name: x.name }); });
            orgs = q.filter(function (x) { return x.kind === "organisation" || x.kind === "institute"; })
              .map(function (x) { return Object.assign({}, x, { id: x.target }); });
          } catch (e) { if (isMfaError(e)) throw e; }
        }
        S.currentRows = docs;
        var dis = S.viewAs ? " disabled" : "";
        var readinessHtml = function (row) {
          var r = isObj(row.readiness) ? row.readiness : null;
          if (!r) return "";
          return r.ready
            ? ' <span class="cp-pill">' + esc(T("Ready for final approval")) + "</span>"
            : ' <span class="cp-badge-urgent">' + esc(T("Not ready")) + "</span> " +
              '<span class="cp-small">' + esc(T("Missing")) + ": " +
              esc(asArr(r.missing).map(function (m) { return tLabel(m); }).join(", ")) + "</span>";
        };
        var finalBtns = function (kind, i, row) {
          var notReady = isObj(row.readiness) && row.readiness.ready === false;
          return ["approved", "changes_requested", "rejected"].map(function (d) {
            var blocked = d === "approved" && notReady;
            return '<button type="button" class="cp-btn cp-btn-sm' +
              (d === "approved" ? " cp-btn-primary" : d === "rejected" ? " cp-btn-danger" : "") +
              '" data-cp-final="' + kind + ":" + d + '" data-idx="' + i + '"' +
              (blocked ? ' disabled title="' + esc(T("Missing")) + ": " +
                esc(asArr(row.readiness.missing).join(", ")) + '"' : dis) + ">" +
              esc(d === "approved" ? T("Final approve") : d === "changes_requested" ? T("Ask changes") : T("Reject")) +
              "</button>";
          }).join("") + readinessHtml(row) +
            (isTestRow(row) ? ' <span class="cp-badge-test">TEST</span>' : "");
        };
        /* Compact rows (owner order): line 1 name + email, line 2
           documents / actions. No wide tables, no big blocks. */
        var decided = S.decidedDocs.filter(function (d) {
          return !docs.some(function (x) { return x.id === d.id; });
        });
        var allDocs = docs.concat(decided);
        var headHtml = function (name, email, extra) {
          return '<div class="cp-compact-head"><b>' + esc(name || "Account") + "</b>" +
            (email ? '<span class="cp-mail">' + esc(email) + "</span>" : "") + (extra || "") + "</div>";
        };
        /* ONE SCREEN per teacher/organisation (owner order): every
           document (all statuses) in one card, inline view, Approve
           all, and final approval in the same card. No repeated
           navigation between panels/modals to decide documents. */
        var persons = [];
        teachers.forEach(function (row, i) {
          persons.push({ kind: "teacher", row: row, idx: i, uid: row.user_id || row.target,
            name: row.display_name || row.name || row.email, email: row.email });
        });
        orgs.forEach(function (row, i) {
          persons.push({ kind: "institute", row: row, idx: i, uid: row.owner_id || row.user_id || row.id,
            name: row.display_name || row.name || row.owner_name || row.email,
            email: row.email || row.owner_email });
        });
        var covered = {};
        persons.forEach(function (pp) { if (pp.uid) covered[pp.uid] = true; });
        allDocs.forEach(function (d) {
          if (d.user_id && !covered[d.user_id]) {
            covered[d.user_id] = true;
            persons.push({ kind: "teacher", row: { approval_status: "pending" }, idx: -1,
              uid: d.user_id, name: d.display_name || d.owner_name || d.email, email: d.email });
          }
        });
        /* Fetch ALL documents per person (not only waiting) in parallel. */
        await Promise.all(persons.map(async function (pp) {
          var mine = allDocs.filter(function (d) { return d.user_id === pp.uid; });
          try {
            var detail = await rpc("tuvio_ceo_user_detail", { p_user_id: pp.uid });
            var all = asArr(isObj(detail) ? detail.documents : []);
            if (all.length) {
              var byId = {};
              all.forEach(function (d) { byId[d.id] = d; });
              mine.forEach(function (d) { if (!byId[d.id]) all.push(d); });
              pp.docs = all;
            } else pp.docs = mine;
          } catch (e) { pp.docs = mine; }
          pp.docs.forEach(function (d) {
            if (!d.display_name) d.display_name = pp.name;
            if (!d.email) d.email = pp.email;
          });
        }));
        var flatDocs = [];
        persons.forEach(function (pp) {
          pp.docIdx = pp.docs.map(function (d) { flatDocs.push(d); return flatDocs.length - 1; });
        });
        var waitingOf = function (pp) {
          return pp.docs.filter(function (d) {
            return d.status !== "approved" && d.status !== "rejected" && d.status !== "changes_required";
          });
        };
        var personCard = function (pp, pi) {
          var waiting = waitingOf(pp);
          var approvedN = pp.docs.filter(function (d) { return d.status === "approved"; }).length;
          return '<div class="cp-person" data-cp-person="' + pi + '">' +
            headHtml(pp.name, pp.email, statusPill(pp.row.approval_status || "pending") +
              '<span class="cp-muted cp-small">' + esc(pp.kind === "teacher" ? "Teacher" : "Academy / Company") +
              " \u00b7 Documents: " + pp.docs.length + " (" + approvedN + " approved \u00b7 " +
              waiting.length + " waiting)</span>" +
              (isTestRow(pp.row) ? ' <span class="cp-badge-test">TEST</span>' : "")) +
            (pp.docs.length
              ? pp.docs.map(function (d, di) {
                  return docLineHtml(d, "data-cp-doc-view", "data-cp-doc", pp.docIdx[di]) +
                    '<div class="cp-inline-doc" id="cp-inline-' + pp.docIdx[di] + '" hidden></div>';
                }).join("")
              : '<p class="cp-muted">No documents submitted yet.</p>') +
            '<div class="cp-docline cp-approve-all">' +
            (waiting.length >= 1 && !S.viewAs
              ? '<button type="button" class="cp-btn cp-btn-primary" data-cp-approve-all="' + pi +
                '">Approve all ' + waiting.length + " waiting documents</button>"
              : "") +
            (pp.idx >= 0 ? finalBtns(pp.kind, pp.idx, pp.row) : "") +
            "</div></div>";
        };
        list.innerHTML = statCards(data) +
          '<div class="cp-panel"><h3>Teachers &amp; organisations — all documents in one place' +
          ' <span class="cp-muted cp-small">(' + persons.length + ")</span></h3>" +
          '<p class="cp-muted cp-small">Each card has every document for that person. View opens inside the card, ' +
          "Approve saves at once, Approve all decides every waiting document, and final approval is in the same card. " +
          "Reject / Ask resubmit asks for a clear reason and emails the teacher automatically.</p>" +
          (persons.length ? persons.map(personCard).join("")
            : '<p class="cp-muted">Nothing waiting for approval.</p>') +
          "</div>" +
          '<div class="cp-panel"><h3>' + esc(T("Blue tick requests (free)")) +
          ' <span class="cp-muted cp-small">(' + ticks.length + ")</span></h3>" +
          (ticks.length ? ticks.map(function (row, i) {
            return '<div class="cp-compact">' +
              headHtml(row.display_name || row.email, row.email, statusPill(row.status || "pending")) +
              '<div class="cp-docline">' +
              '<button type="button" class="cp-btn cp-btn-sm" data-cp-tick-docs="' + i + '">View documents</button>' +
              '<button type="button" class="cp-btn cp-btn-sm cp-btn-primary" data-cp-tick="grant" data-idx="' + i + '"' + dis + ">Assign Blue Tick</button>" +
              '<button type="button" class="cp-btn cp-btn-sm cp-btn-danger" data-cp-tick="remove" data-idx="' + i + '"' + dis + ">Reject</button>" +
              "</div></div>";
          }).join("") : '<p class="cp-muted">' + esc(T("No blue-tick requests waiting.")) + "</p>") +
          "</div>";
        var openUserDocs = async function (userId, decide) {
          try {
            var userDocs = await fetchUserDocuments(userId);
            if (!userDocs.length) { errMsg(new Error(T("No documents uploaded yet."))); return; }
            openDocViewer(userDocs[0], userDocs,
              decide ? function (d, dec) { return decideDocument(d, dec, run); } : null);
          } catch (e) { errMsg(e); }
        };
        list.querySelectorAll("[data-cp-final]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var parts = btn.dataset.cpFinal.split(":");
            var row = (parts[0] === "teacher" ? teachers : orgs)[Number(btn.dataset.idx)];
            var target = parts[0] === "teacher" ? (row.user_id || row.target) : (row.id || row.target);
            finalDecision(parts[0], target, row, parts[1], run);
          });
        });
        var rerunKeepScroll = async function () {
          var y = window.scrollY || 0;
          await run();
          window.scrollTo(0, y);
        };
        list.querySelectorAll("[data-cp-doc-view]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            var gi = Number(btn.dataset.cpDocView);
            var doc = flatDocs[gi];
            var stage = document.getElementById("cp-inline-" + gi);
            if (!stage) return;
            if (!stage.hidden) { stage.hidden = true; btn.textContent = "View document"; return; }
            stage.hidden = false; btn.textContent = "Hide document";
            if (stage.dataset.loaded) return;
            stage.innerHTML = '<p class="cp-muted">Loading\u2026</p>';
            try {
              var got = await docSignedUrl(doc);
              var path = got.path.toLowerCase();
              if (/\.(png|jpe?g|webp|gif|bmp)$/.test(path) || /selfie|photo|image/.test(String(doc.kind || "")))
                stage.innerHTML = '<img alt="' + esc(tLabel(doc.kind || "document")) + '" src="' + esc(got.url) + '">';
              else if (/\.pdf$/.test(path))
                stage.innerHTML = '<iframe title="Document" src="' + esc(got.url) + '"></iframe>';
              else if (/\.(mp4|webm|mov)$/.test(path) || /video/.test(String(doc.kind || "")))
                stage.innerHTML = '<video controls playsinline src="' + esc(got.url) + '"></video>';
              else
                stage.innerHTML = '<p><a class="cp-btn cp-btn-primary" target="_blank" rel="noopener" href="' +
                  esc(got.url) + '">Open document</a></p>';
              stage.dataset.loaded = "1";
            } catch (e) {
              stage.innerHTML = '<p class="cp-note" role="alert">' + esc(plainError(e)) + "</p>";
            }
          });
        });
        list.querySelectorAll("[data-cp-doc]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            btn.disabled = true;
            var done = await decideDocument(flatDocs[Number(btn.dataset.idx)], btn.dataset.cpDoc, null,
              btn.dataset.cpDoc === "approved" ? { skipConfirm: true } : null);
            if (done) rerunKeepScroll(); else btn.disabled = false;
          });
        });
        list.querySelectorAll("[data-cp-approve-all]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            var pp = persons[Number(btn.dataset.cpApproveAll)];
            var waiting = waitingOf(pp);
            if (!waiting.length) return;
            var reason = await confirmModal("Approve all documents \u2014 " + (pp.name || "Account"),
              "<p class=\"cp-muted\">Approve all " + waiting.length + " waiting documents for " +
              esc(pp.name || "this account") + " in one go? Each decision is saved, recorded, " +
              "and the teacher is notified by email and dashboard notification.</p>",
              "Yes, approve all", false);
            if (reason == null) return;
            btn.disabled = true; btn.textContent = "Approving\u2026";
            var ok = 0, fail = 0;
            for (var i = 0; i < waiting.length; i++) {
              var done = await decideDocument(waiting[i], "approved", null,
                { skipConfirm: true, silent: true, reason: reason });
              if (done) ok++; else fail++;
            }
            okMsg("Approved \u2713 \u2014 " + ok + " document(s) for " + (pp.name || "account") +
              " approved and saved." + (fail ? " " + fail + " could not be saved." : ""));
            rerunKeepScroll();
          });
        });
        list.querySelectorAll("[data-cp-tick-docs]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            openUserDocs(ticks[Number(btn.dataset.cpTickDocs)].user_id, false);
          });
        });
        list.querySelectorAll("[data-cp-tick]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            if (guardViewAs()) return;
            var row = ticks[Number(btn.dataset.idx)];
            var grant = btn.dataset.cpTick === "grant";
            var reason = await confirmModal(
              TF(grant ? "Assign Blue Tick to {name}" : "Reject Blue Tick — {name}",
                { name: row.display_name || row.email || row.user_id }),
              '<p class="cp-muted">' + esc(T("Blue Tick is completely free and means identity and qualification were verified by Admin, Super Admin or CEO. Write the reason; it is saved in the Blue Tick history.")) + "</p>",
              grant ? T("Assign Blue Tick") : T("Reject"), true);
            if (reason == null) return;
            try {
              await rpc("tuvio_ceo_user_action", {
                p_user_id: row.user_id,
                p_action: grant ? "blue_tick_grant" : "blue_tick_remove",
                p_reason: reason || null
              });
              okMsg(grant ? T("Blue Tick assigned — account is now Verified.") : T("Blue Tick request rejected.")); run();
            } catch (e) { errMsg(e); }
          });
        });
        bindExports(docs, "approvals");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- staff & permissions ---------------- */
  async function loadStaff() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Staff & Permissions"), exportTools("staff")) +
      '<p class="cp-muted">' + esc(T("Create staff, tick permissions and manage roles in")) + " " +
      '<a href="/staff" data-cp-staff-link="1">' + esc(T("Staff Management")) + "</a>. " +
      esc(T("Your CEO sign-in carries over — no second sign-in.")) + " " +
      esc(T("Assign and track staff tasks below.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    b.querySelectorAll("[data-cp-staff-link]").forEach(function (a) {
      a.addEventListener("click", function () {
        try { sessionStorage.setItem("cmt-from-ceo", "1"); } catch (e) {}
      });
    });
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
            esc((s.display_name || s.email || id) + " (" + TStatus(s.staff_role || s.role || "staff") + ")") + "</option>";
        }).join("");
        list.innerHTML =
          '<div class="cp-panel"><h3>' + esc(T("Staff")) + ' <span class="cp-muted cp-small">(' + staff.length + ")</span></h3>" +
          genericTable(staff, { empty: T("No staff yet beyond the owner.") }) +
          (invites.length ? '<h3 style="margin-top:14px">' + esc(T("Pending invites")) + "</h3>" + genericTable(invites) : "") +
          '<p style="margin-top:12px"><a class="cp-btn cp-btn-primary" href="/staff" data-cp-staff-link="1">' + esc(T("Manage staff & permissions")) + "</a></p></div>" +
          '<div class="cp-panel"><h3>' + esc(T("Assign a task")) + '</h3><div class="cp-row">' +
          '<span><label class="cp-small">' + esc(T("Assignee")) + '<select class="cp-select" id="cp-task-assignee">' +
          (assignees || '<option value="">' + esc(T("No staff to assign yet")) + "</option>") + "</select></label></span>" +
          '<span><label class="cp-small">' + esc(T("Title")) + '<input class="cp-input" id="cp-task-title" placeholder="' + esc(T("Task title")) + '"></label></span>' +
          '</div><label class="cp-small">' + esc(T("Detail")) + '<textarea class="cp-textarea" id="cp-task-detail" style="font-family:inherit" placeholder="' + esc(T("What needs doing?")) + '"></textarea></label>' +
          '<p><button class="cp-btn cp-btn-primary" id="cp-task-create" type="button"' +
          (S.viewAs || !staff.length ? " disabled" : "") + ">" + esc(T("Create task")) + "</button></p></div>" +
          '<div class="cp-panel"><h3>' + esc(T("Staff tasks")) + ' <span class="cp-muted cp-small">(' + tasks.length + ")</span></h3>" +
          genericTable(tasks, { empty: T("No staff tasks yet.") }) + "</div>";
        var create = document.getElementById("cp-task-create");
        if (create) create.addEventListener("click", async function () {
          if (guardViewAs()) return;
          var title = document.getElementById("cp-task-title").value.trim();
          if (!title) { errMsg(new Error(T("Write a task title first."))); return; }
          create.disabled = true;
          try {
            await rpc("tuvio_ceo_staff_task_create", {
              p_assignee: document.getElementById("cp-task-assignee").value,
              p_title: title,
              p_detail: document.getElementById("cp-task-detail").value.trim() || null
            });
            okMsg(T("Task created.")); run();
          } catch (e) { create.disabled = false; errMsg(e); }
        });
        bindExports(staff, "staff");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- courses (dedicated RPC, real/test separate) ---------------- */
  async function loadCourses() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Courses"), exportTools("courses")) +
      '<div class="cp-panel"><div class="cp-row">' +
      '<span><label class="cp-small">' + esc(T("Search")) +
      '<input class="cp-input" id="cp-course-q" type="search" placeholder="' + esc(T("Search…")) + '"></label></span>' +
      '<span><label class="cp-small">' + esc(T("Status")) + '<select class="cp-select" id="cp-course-status">' +
      '<option value="">' + esc(T("All statuses")) + "</option>" +
      ["approved", "submitted", "pending", "draft", "rejected", "published"].map(function (st) {
        return '<option value="' + st + '">' + esc(TStatus(st)) + "</option>";
      }).join("") + "</select></label></span>" +
      '<span class="cp-narrow"><label class="cp-small"><input type="checkbox" id="cp-course-test"> ' +
      esc(T("Include test courses")) + "</label></span>" +
      '<span class="cp-narrow"><button class="cp-btn cp-btn-primary" id="cp-course-apply" type="button">' +
      esc(T("Apply")) + "</button></span></div></div>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">' + esc(T("Loading…")) + "</p>";
      try {
        var data = await rpc("tuvio_ceo_courses", {
          p_status: document.getElementById("cp-course-status").value || null,
          p_search: document.getElementById("cp-course-q").value.trim() || null,
          p_include_test: document.getElementById("cp-course-test").checked
        }) || {};
        var courses = asArr(data.courses);
        var counts = isObj(data.counts) ? data.counts : {};
        S.currentRows = courses;
        var real = courses.filter(function (c) { return !isTestRow(c); });
        var test = courses.filter(isTestRow);
        var courseTable = function (rows) {
          return genericTable(rows, { maxCols: 8, empty: T("No courses found.") });
        };
        list.innerHTML =
          '<div class="cp-grid">' +
          [[T("Real courses"), counts.real], [T("Real approved"), counts.real_approved],
           [T("Test courses"), counts.test], [T("Total"), counts.total]]
            .filter(function (c) { return c[1] != null; })
            .map(function (c) {
              return '<div class="cp-card"><span>' + esc(c[0]) + "</span><b>" + esc(fmtVal(c[1])) + "</b></div>";
            }).join("") + "</div>" +
          '<div class="cp-panel"><h3>' + esc(T("Courses")) +
          ' <span class="cp-muted cp-small">(' + real.length + ")</span></h3>" + courseTable(real) + "</div>" +
          (test.length
            ? '<div class="cp-panel"><h3>' + esc(T("Test / demo accounts")) +
              ' <span class="cp-badge-test">TEST</span> <span class="cp-muted cp-small">(' + test.length + ")</span></h3>" +
              courseTable(test) + "</div>" : "");
        bindExports(courses, "courses");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    document.getElementById("cp-course-apply").addEventListener("click", run);
    document.getElementById("cp-course-status").addEventListener("change", run);
    document.getElementById("cp-course-test").addEventListener("change", run);
    var debounce = null;
    document.getElementById("cp-course-q").addEventListener("input", function () {
      clearTimeout(debounce); debounce = setTimeout(run, 450);
    });
    run();
  }

  /* ---------------- suspensions (canonical RPC, real/test separate) ---------------- */
  async function loadSuspensions2() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Suspensions & Appeals"), exportTools("suspensions")) +
      '<p class="cp-muted">' + esc(T("One definition everywhere: account suspension, listing suspension, or either. Real and test accounts are shown separately. Restore reinstates access and is audit-logged.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var data = await rpc("tuvio_ceo_suspensions", { p_include_test: true }) || {};
        var users = asArr(data.users), actions = asArr(data.actions);
        var counts = isObj(data.counts) ? data.counts : {};
        S.currentRows = users;
        var real = users.filter(function (u) { return !isTestRow(u); });
        var test = users.filter(isTestRow);
        var table = function (rows) {
          return genericTable(rows, {
            maxCols: 7, empty: T("No suspended accounts."),
            actions: function (row) { return userActions(row, users.indexOf(row)); }
          });
        };
        list.innerHTML =
          '<div class="cp-grid">' +
          [[T("Real — account"), counts.real_account], [T("Real — any"), counts.real_any],
           [T("Test — account"), counts.test_account], [T("Test — any"), counts.test_any],
           [T("Appeals"), data.appeals_open]]
            .filter(function (c) { return c[1] != null; })
            .map(function (c) {
              return '<div class="cp-card"><span>' + esc(c[0]) + "</span><b>" + esc(fmtVal(c[1])) + "</b></div>";
            }).join("") + "</div>" +
          '<div class="cp-panel"><h3>' + esc(T("Suspended accounts")) +
          ' <span class="cp-muted cp-small">(' + real.length + ")</span></h3>" + table(real) + "</div>" +
          '<div class="cp-panel"><h3>' + esc(T("Test / demo accounts")) +
          ' <span class="cp-badge-test">TEST</span> <span class="cp-muted cp-small">(' + test.length + ")</span></h3>" +
          table(test) + "</div>" +
          '<div class="cp-panel"><h3>' + esc(T("Suspension actions history")) +
          ' <span class="cp-muted cp-small">(' + actions.length + ")</span></h3>" +
          genericTable(actions, { maxCols: 6, empty: T("No records.") }) + "</div>";
        bindUserActions(users, run);
        bindExports(users, "suspensions");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- live support: HR inbox, assignment, history, CEO report ---------------- */
  async function loadSupport() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Live Support"), exportTools("support")) +
      '<p class="cp-muted">' + esc(T("New tickets land in the HR inbox first. HR solves them or escalates to Admin / Super Admin. As CEO you can assign, reprioritise, reply, escalate and read the full history here.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var mode = "hr";
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var data = await rpc("tuvio_ceo_support") || {};
        var tickets = asArr(data.tickets);
        var staff = [];
        var assignment = isObj(data.assignment) ? data.assignment : {};
        if (asArr(assignment.assignable_staff).length) {
          staff = asArr(assignment.assignable_staff).map(function (x) {
            return { user_id: x.id, display_name: x.display_name, staff_role: x.role };
          });
        } else {
          try {
            var sl = await rpc("tuvio_staff_list", { p_limit: 100 });
            staff = findRows(sl, ["staff", "rows", "items"]).filter(function (x) { return !isTestRow(x); });
          } catch (e) { if (isMfaError(e)) throw e; }
        }
        S.currentRows = tickets;
        var open = tickets.filter(function (t) { return ["resolved", "closed", "cancelled"].indexOf(t.status) < 0; });
        var hrInbox = open.filter(function (t) {
          return !t.queue_stage || t.queue_stage === "hr" || t.queue_stage === "unassigned";
        });
        var urgent = open.filter(function (t) { return t.priority === "urgent" || t.priority === "high"; });
        var resolved = tickets.filter(function (t) { return t.status === "resolved" || t.status === "closed"; });
        var responded = tickets.filter(function (t) { return t.first_response_at && t.created_at; });
        var avgFirst = responded.length
          ? Math.round(responded.reduce(function (a, t) {
              return a + (new Date(t.first_response_at) - new Date(t.created_at)) / 36e5;
            }, 0) / responded.length * 10) / 10 : null;
        var countBy = function (rows, key) {
          var m = {}; rows.forEach(function (r) { var k = r[key] || "—"; m[k] = (m[k] || 0) + 1; });
          return Object.keys(m).sort().map(function (k) { return { value: k, count: m[k] }; });
        };
        var staffName = function (id) {
          var hit = staff.filter(function (x) { return (x.user_id || x.id) === id; })[0];
          return hit ? (hit.display_name || hit.email || id) : (id || "—");
        };
        var reportCards = [
          [T("Open tickets"), open.length], [T("HR inbox"), hrInbox.length],
          [T("Urgent / high"), urgent.length], [T("Resolved"), resolved.length],
          [T("Avg first response (hours)"), avgFirst == null ? "—" : avgFirst],
          [T("Unassigned"), assignment.unassigned_open != null ? assignment.unassigned_open
            : open.filter(function (t) { return !t.assigned_to; }).length],
          [T("Assigned"), assignment.assigned_open],
          [T("Urgent unassigned"), assignment.urgent_unassigned]
        ];
        var visible = mode === "hr" ? hrInbox : mode === "urgent" ? urgent
          : mode === "resolved" ? resolved : tickets;
        var dis = S.viewAs ? " disabled" : "";
        list.innerHTML =
          '<div class="cp-panel"><h3>' + esc(T("CEO support report")) + '</h3><div class="cp-grid">' +
          reportCards.filter(function (c) { return c[1] != null; }).map(function (c) {
            return '<div class="cp-card"><span>' + esc(c[0]) + "</span><b>" + esc(fmtVal(c[1])) + "</b></div>";
          }).join("") + "</div>" +
          '<div class="cp-row"><span><h3>' + esc(T("By queue")) + "</h3>" +
          genericTable(countBy(tickets, "queue_stage")) + "</span>" +
          "<span><h3>" + esc(T("By status")) + "</h3>" + genericTable(countBy(tickets, "status")) + "</span>" +
          "<span><h3>" + esc(T("By priority")) + "</h3>" + genericTable(countBy(tickets, "priority")) + "</span>" +
          "<span><h3>" + esc(T("By assignee")) + "</h3>" +
          genericTable(countBy(open, "assigned_to").map(function (r) {
            return { assignee: staffName(r.value === "—" ? null : r.value), open: r.count };
          })) + "</span></div></div>" +
          '<div class="cp-tabs" role="tablist">' +
          [["hr", T("HR inbox") + " (" + hrInbox.length + ")"],
           ["urgent", T("Urgent") + " (" + urgent.length + ")"],
           ["all", T("All tickets") + " (" + tickets.length + ")"],
           ["resolved", T("Resolved") + " (" + resolved.length + ")"]].map(function (t) {
            return '<button type="button" class="cp-btn cp-btn-sm" role="tab" data-cp-sup-tab="' + t[0] +
              '" aria-selected="' + (mode === t[0]) + '">' + esc(t[1]) + "</button>";
          }).join("") + "</div>" +
          (visible.length ? visible.map(function (t, i) {
            return '<div class="cp-panel"><h3>#' + esc(t.ticket_number || "") + " " + esc(t.subject || "") + " " +
              (t.priority === "urgent" ? '<span class="cp-badge-urgent">' + esc(T("Urgent")) + "</span> " : "") +
              '<span class="cp-pill">' + esc(TStatus(t.status || "")) + '</span> <span class="cp-pill">' +
              esc(T("Queue")) + ": " + esc(TStatus(t.queue_stage || "hr")) + "</span></h3>" +
              '<p class="cp-muted cp-small">' + esc(t.owner_name || "") +
              (t.owner_email ? " · " + esc(t.owner_email) : "") + " · " + esc(fmtDate(t.created_at)) +
              " · " + esc(T("Assigned to")) + ": " + esc(staffName(t.assigned_to)) +
              " · " + esc(T("Replies")) + ": " + esc(t.reply_count || 0) + "</p>" +
              "<p>" + esc(t.body || "") + "</p>" +
              '<div class="cp-row">' +
              '<span><label class="cp-small">' + esc(T("Assign to")) +
              '<select class="cp-select" data-cp-sup-assign="' + i + '"' + dis + '><option value="">—</option>' +
              staff.map(function (x) {
                var id = x.user_id || x.id;
                return '<option value="' + esc(id) + '"' + (t.assigned_to === id ? " selected" : "") + ">" +
                  esc((x.display_name || x.email || id) + " (" + TStatus(x.staff_role || x.role || "staff") + ")") + "</option>";
              }).join("") + "</select></label></span>" +
              '<span><label class="cp-small">' + esc(T("Priority")) +
              '<select class="cp-select" data-cp-sup-priority="' + i + '"' + dis + ">" +
              ["low", "normal", "high", "urgent"].map(function (pr) {
                return '<option value="' + pr + '"' + ((t.priority || "normal") === pr ? " selected" : "") + ">" +
                  esc(TStatus(pr)) + "</option>";
              }).join("") + "</select></label></span>" +
              '<span><label class="cp-small">' + esc(T("Status")) +
              '<select class="cp-select" data-cp-sup-status="' + i + '"' + dis + '><option value="">' +
              esc(T("Change…")) + "</option>" +
              ["open", "in_progress", "resolved", "closed"].map(function (st) {
                return '<option value="' + st + '">' + esc(TStatus(st)) + "</option>";
              }).join("") + "</select></label></span></div>" +
              '<label class="cp-small">' + esc(T("Reply to user")) +
              '<textarea class="cp-textarea" style="font-family:inherit" id="cp-sup-reply-' + i + '"></textarea></label>' +
              '<div class="cp-row" style="margin-top:8px">' +
              '<button type="button" class="cp-btn cp-btn-primary cp-btn-sm cp-narrow" data-cp-sup-send="' + i + '"' + dis + ">" + esc(T("Send reply")) + "</button>" +
              '<button type="button" class="cp-btn cp-btn-sm cp-narrow" data-cp-sup-escalate="admin" data-idx="' + i + '"' + dis + ">" + esc(T("Escalate to Admin")) + "</button>" +
              '<button type="button" class="cp-btn cp-btn-sm cp-narrow" data-cp-sup-escalate="super_admin" data-idx="' + i + '"' + dis + ">" + esc(T("Escalate to Super Admin")) + "</button>" +
              '<button type="button" class="cp-btn cp-btn-sm cp-narrow" data-cp-sup-history="' + i + '">' + esc(T("History")) + "</button>" +
              "</div></div>";
          }).join("") : '<div class="cp-panel"><p class="cp-muted">' + esc(T("No tickets in this inbox.")) + "</p></div>");
        list.querySelectorAll("[data-cp-sup-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () { mode = btn.dataset.cpSupTab; run(); });
        });
        var act = async function (fn, okText) {
          if (guardViewAs()) return;
          try { await fn(); okMsg(okText); run(); } catch (e) { errMsg(e); }
        };
        list.querySelectorAll("[data-cp-sup-assign]").forEach(function (sel) {
          sel.addEventListener("change", function () {
            var t = visible[Number(sel.dataset.cpSupAssign)];
            act(function () {
              return rpc("tuvio_ceo_support_assign", {
                p_ticket_id: t.id, p_assignee: sel.value || null,
                p_reason: "Assigned from CEO portal"
              });
            }, T("Assignment saved."));
          });
        });
        list.querySelectorAll("[data-cp-sup-priority]").forEach(function (sel) {
          sel.addEventListener("change", function () {
            var t = visible[Number(sel.dataset.cpSupPriority)];
            act(function () {
              return rpc("tuvio_set_ticket_priority", { p_ticket_id: t.id, p_priority: sel.value });
            }, T("Priority saved."));
          });
        });
        list.querySelectorAll("[data-cp-sup-status]").forEach(function (sel) {
          sel.addEventListener("change", async function () {
            if (!sel.value) return;
            var t = visible[Number(sel.dataset.cpSupStatus)];
            var needReason = sel.value === "resolved" || sel.value === "closed";
            var reason = await confirmModal(T("Status") + " — #" + (t.ticket_number || ""),
              '<p class="cp-muted">' + esc(TF("New status: {status}", { status: TStatus(sel.value) })) + "</p>",
              T("Save"), needReason);
            if (reason == null) { sel.value = ""; return; }
            act(function () {
              return rpc("tuvio_support_set_ticket_status",
                { p_ticket_id: t.id, p_status: sel.value, p_reason: reason || null });
            }, T("Status saved."));
          });
        });
        list.querySelectorAll("[data-cp-sup-send]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var i = Number(btn.dataset.cpSupSend), t = visible[i];
            var note = document.getElementById("cp-sup-reply-" + i).value.trim();
            if (!note) { errMsg(new Error(T("Write a reply first."))); return; }
            act(function () {
              return rpc("tuvio_respond_ticket", { p_ticket_id: t.id, p_note: note });
            }, T("Reply sent."));
          });
        });
        list.querySelectorAll("[data-cp-sup-escalate]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            var t = visible[Number(btn.dataset.idx)];
            var reason = await confirmModal(T("Escalate") + " — #" + (t.ticket_number || ""),
              '<p class="cp-muted">' + esc(TF("Share this ticket with {role}. HR history stays attached.",
                { role: TStatus(btn.dataset.cpSupEscalate) })) + "</p>", T("Escalate"), true);
            if (reason == null) return;
            act(function () {
              return rpc("tuvio_ticket_escalate",
                { p_ticket_id: t.id, p_to_role: btn.dataset.cpSupEscalate, p_reason: reason });
            }, T("Escalated."));
          });
        });
        list.querySelectorAll("[data-cp-sup-history]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            var t = visible[Number(btn.dataset.cpSupHistory)];
            var m = openModal(T("History") + " — #" + (t.ticket_number || ""),
              '<p class="cp-muted">' + esc(T("Loading…")) + "</p>");
            if (!m) return;
            var replies = [], audit = [], history = [], ticket = t;
            try {
              var hd = await rpc("tuvio_ceo_support_history", { p_ticket_id: t.id });
              if (isObj(hd)) {
                replies = asArr(hd.replies); history = asArr(hd.history);
                audit = asArr(hd.audit);
                if (isObj(hd.ticket)) ticket = Object.assign({}, t, hd.ticket);
              }
            } catch (e) {
              try {
                var c = client();
                var q = await c.from("tuvio_support_ticket_replies").select("*")
                  .eq("ticket_id", t.id).order("created_at", { ascending: true });
                if (q && !q.error) replies = q.data || [];
              } catch (e2) { /* history is best effort */ }
            }
            m.body.innerHTML =
              '<dl class="cp-kv"><dt>' + esc(T("Opened")) + "</dt><dd>" + esc(fmtDate(t.created_at)) + "</dd>" +
              "<dt>" + esc(T("Queue")) + "</dt><dd>" + esc(TStatus(t.queue_stage || "hr")) + "</dd>" +
              "<dt>" + esc(T("Assigned to")) + "</dt><dd>" + esc(ticket.assignee_name || staffName(ticket.assigned_to)) + "</dd>" +
              "<dt>" + esc(T("First response")) + "</dt><dd>" + esc(fmtDate(t.first_response_at)) + "</dd>" +
              "<dt>" + esc(T("Resolved")) + "</dt><dd>" + esc(fmtDate(t.resolved_at)) + "</dd></dl>" +
              "<h3>" + esc(T("Replies")) + " (" + replies.length + ")</h3>" +
              (replies.length ? replies.map(function (r) {
                return '<div class="cp-setting"><span class="cp-setting-name">' +
                  esc(r.body || r.note || r.message || "") +
                  '<div class="cp-muted cp-small">' + esc(fmtDate(r.created_at)) +
                  (r.author_id ? " · " + esc(staffName(r.author_id)) : "") + "</div></span></div>";
              }).join("") : '<p class="cp-muted">' + esc(T("No replies yet.")) + "</p>") +
              "<h3>" + esc(T("Assignment & escalation history")) + " (" + history.length + ")</h3>" +
              (history.length ? history.map(function (h) {
                return '<div class="cp-setting"><span class="cp-setting-name"><strong>' +
                  esc(TStatus(h.action || "")) + "</strong>" +
                  (h.reason ? " — " + esc(h.reason) : "") +
                  '<div class="cp-muted cp-small">' + esc(fmtDate(h.created_at)) +
                  (h.actor_name ? " · " + esc(h.actor_name) : "") + "</div></span></div>";
              }).join("") : '<p class="cp-muted">' + esc(T("No assignment changes recorded yet.")) + "</p>") +
              (audit.length ? "<h3>" + esc(T("Audit entries")) + " (" + audit.length + ")</h3>" +
                genericTable(audit, { maxCols: 5 }) : "");
          });
        });
        bindExports(tickets, "support");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- marketing & ads controls ---------------- */
  async function loadMarketing() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Marketing & Ads"), exportTools("marketing")) +
      '<p class="cp-muted">' + esc(T("Ad campaigns are record-only while payments are OFF: budgets are credits, ranking weight is 0, and a paid placement never counts as Verified. Approve or reject pending campaigns, pause/resume/end live ones, and read real metrics.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var filter = "";
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var data = await rpc("tuvio_ceo_marketing") || {};
        var campaigns = asArr(data.campaigns).length ? asArr(data.campaigns) : asArr(data.ad_campaigns);
        var controls = isObj(data.controls) ? data.controls : {};
        var adsCfg = isObj(controls.marketing_ads) ? controls.marketing_ads : {};
        var campCounts = isObj(data.campaign_counts) ? data.campaign_counts : {};
        S.currentRows = campaigns;
        var visible = filter ? campaigns.filter(function (c) { return c.status === filter; }) : campaigns;
        var dis = S.viewAs ? " disabled" : "";
        var statuses = ["pending", "approved", "paused", "rejected", "ended", "expired", "draft"];
        list.innerHTML =
          '<div class="cp-panel"><h3>' + esc(T("Ads controls")) + "</h3>" +
          '<div class="cp-setting"><span class="cp-setting-name"><strong>' + esc(T("Ads enabled")) + "</strong>" +
          '<div class="cp-muted cp-small">' + esc(T("Ranking weight stays 0 and payments stay OFF.")) + "</div></span>" +
          '<span class="cp-setting-ctl"><label class="cp-switch"><input type="checkbox" id="cp-ads-enabled"' +
          (adsCfg.enabled === false ? "" : " checked") + (S.viewAs ? " disabled" : "") +
          '><span></span></label> <span class="cp-small" id="cp-ads-state">' +
          esc(adsCfg.enabled === false ? T("Off") : T("On")) + "</span></span></div>" +
          '<div class="cp-setting"><span class="cp-setting-name"><strong>' + esc(T("Ad label")) + "</strong></span>" +
          '<span class="cp-setting-ctl"><input class="cp-input" id="cp-ads-label" value="' +
          esc(adsCfg.label || "Sponsored") + '"' + (S.viewAs ? " disabled" : "") + "></span></div>" +
          '<p><button type="button" class="cp-btn cp-btn-primary cp-btn-sm" id="cp-ads-save"' + dis + ">" +
          esc(T("Save")) + "</button></p>" +
          (campCounts.real != null
            ? '<p class="cp-muted cp-small">' + esc(TF("Real campaigns: {real} · Test campaigns: {test} · Pending real: {pending}",
                { real: campCounts.real, test: campCounts.test || 0,
                  pending: campCounts.pending_real || 0 })) + "</p>" : "") +
          "</div>" + statCards(data, cardLink) +
          '<div class="cp-panel"><h3>' + esc(T("Ad campaigns")) +
          ' <span class="cp-muted cp-small">(' + visible.length + ")</span></h3>" +
          '<div class="cp-tabs" role="tablist">' +
          [["", T("All")]].concat(statuses.map(function (st) { return [st, TStatus(st)]; }))
            .map(function (t) {
              return '<button type="button" class="cp-btn cp-btn-sm" role="tab" data-cp-ad-filter="' + t[0] +
                '" aria-selected="' + (filter === t[0]) + '">' + esc(t[1]) + "</button>";
            }).join("") + "</div>" +
          (visible.length ? visible.map(function (c, i) {
            return '<div class="cp-setting"><span class="cp-setting-name"><strong>' + esc(c.title || c.id) +
              '</strong> <span class="cp-pill">' + esc(TStatus(c.status || "")) + "</span>" +
              '<div class="cp-muted cp-small">' + esc(TStatus(c.target_type || "")) + " · " +
              esc(fmtDate(c.starts_at)) + " → " + esc(fmtDate(c.ends_at)) + " · " +
              esc(T("Budget (credits)")) + ": " + esc(fmtVal(c.budget_credits)) + " · " +
              esc(T("Spent (credits)")) + ": " + esc(fmtVal(c.spent_credits)) + " · " +
              esc(T("Payment")) + ": " + esc(TStatus(c.payment_status || "record only")) + "</div></span>" +
              '<span class="cp-row" style="flex:0 1 auto">' +
              (c.status === "pending"
                ? '<button type="button" class="cp-btn cp-btn-sm cp-btn-primary cp-narrow" data-cp-ad="approve" data-idx="' + i + '"' + dis + ">" + esc(T("Approve")) + "</button>" +
                  '<button type="button" class="cp-btn cp-btn-sm cp-btn-danger cp-narrow" data-cp-ad="reject" data-idx="' + i + '"' + dis + ">" + esc(T("Reject")) + "</button>"
                : "") +
              (c.status === "approved"
                ? '<button type="button" class="cp-btn cp-btn-sm cp-narrow" data-cp-ad="pause" data-idx="' + i + '"' + dis + ">" + esc(T("Pause")) + "</button>" : "") +
              (c.status === "paused"
                ? '<button type="button" class="cp-btn cp-btn-sm cp-btn-primary cp-narrow" data-cp-ad="resume" data-idx="' + i + '"' + dis + ">" + esc(T("Resume")) + "</button>" : "") +
              (["pending", "approved", "paused"].indexOf(c.status) >= 0
                ? '<button type="button" class="cp-btn cp-btn-sm cp-btn-danger cp-narrow" data-cp-ad="end" data-idx="' + i + '"' + dis + ">" + esc(T("End campaign")) + "</button>" : "") +
              '<button type="button" class="cp-btn cp-btn-sm cp-narrow" data-cp-ad="metrics" data-idx="' + i + '">' + esc(T("Metrics")) + "</button>" +
              "</span></div>";
          }).join("") : '<p class="cp-muted">' + esc(T("No campaigns in this status.")) + "</p>") +
          '<p style="margin-top:12px"><button type="button" class="cp-btn cp-btn-sm" id="cp-ad-expire"' + dis + ">" +
          esc(T("Expire finished campaigns")) + "</button> " +
          '<button type="button" class="cp-btn cp-btn-sm" data-cp-goto="settings">' +
          esc(T("Referral / affiliate / promotion settings")) + "</button></p></div>" +
          sectionsHtml(data, ["Ad Campaigns"]);
        bindGoto();
        var adsSave = document.getElementById("cp-ads-save");
        if (adsSave) adsSave.addEventListener("click", async function () {
          if (guardViewAs()) return;
          var enabled = document.getElementById("cp-ads-enabled").checked;
          var labelText = document.getElementById("cp-ads-label").value.trim() || "Sponsored";
          var reason = await confirmModal(T("Ads controls"),
            '<p class="cp-muted">' + esc(TF("Ads {state}, label “{label}”. Ranking weight stays 0 and payments stay OFF.",
              { state: enabled ? T("On") : T("Off"), label: labelText })) + "</p>",
            T("Save"), false);
          if (reason == null) return;
          adsSave.disabled = true;
          try {
            await rpc("tuvio_ceo_marketing_control",
              { p_patch: { enabled: enabled, label: labelText } });
            okMsg(T("Done.")); run();
          } catch (e) { adsSave.disabled = false; errMsg(e); }
        });
        list.querySelectorAll("[data-cp-ad-filter]").forEach(function (btn) {
          btn.addEventListener("click", function () { filter = btn.dataset.cpAdFilter; run(); });
        });
        list.querySelectorAll("[data-cp-ad]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            var c = visible[Number(btn.dataset.idx)], actName = btn.dataset.cpAd;
            if (actName === "metrics") {
              var m = openModal(T("Metrics") + " — " + (c.title || ""), '<p class="cp-muted">' + esc(T("Loading…")) + "</p>");
              if (!m) return;
              try {
                var metrics = await rpc("tuvio_ad_campaign_metrics", { p_campaign_id: c.id });
                m.body.innerHTML = isObj(metrics) ? kvHtml(metrics) +
                  sectionsHtml(metrics, []) : "<p>" + esc(fmtVal(metrics)) + "</p>";
              } catch (e) { m.body.innerHTML = '<p class="cp-note">' + esc(plainError(e)) + "</p>"; }
              return;
            }
            if (guardViewAs()) return;
            var reason = await confirmModal(TStatus(actName) + " — " + (c.title || ""),
              '<p class="cp-muted">' + esc(T("Payments stay OFF. This only changes the campaign record and visibility.")) + "</p>",
              TStatus(actName), actName === "reject");
            if (reason == null) return;
            try {
              await rpc("tuvio_ceo_ad_action", {
                p_campaign_id: c.id, p_action: actName, p_reason: reason || null
              });
              okMsg(T("Done.")); run();
            } catch (e) { errMsg(e); }
          });
        });
        var expire = document.getElementById("cp-ad-expire");
        if (expire) expire.addEventListener("click", async function () {
          if (guardViewAs()) return;
          var reason = await confirmModal(T("Expire finished campaigns"),
            '<p class="cp-muted">' + esc(T("Campaigns past their end date are marked expired.")) + "</p>",
            T("Confirm"), false);
          if (reason == null) return;
          try { await rpc("tuvio_ad_expire_campaigns"); okMsg(T("Done.")); run(); }
          catch (e) { errMsg(e); }
        });
        bindExports(campaigns, "marketing");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- generic RPC sections ---------------- */
  var GENERIC = {
    complaints: { title: "Complaints & Disputes", rpc: "tuvio_ceo_complaints",
      keys: ["complaints", "disputes", "items", "rows"],
      note: "Complaints and disputes. Complaint numbers start at 101; acknowledgement target 24–48 hours." },
    finance: { title: "Finance", rpc: "tuvio_ceo_finance",
      keys: ["transactions", "payments", "invoices", "payouts", "items", "rows"],
      note: "Payments are OFF until Stripe verification and final approval. Only succeeded charges count as collected; listed prices and invoices are record-only, not money received. Teacher sets own fee; platform commission is 15%." },
    reports: { title: "Reports & Analytics", rpc: "tuvio_ceo_reports", days: true,
      keys: ["rows", "items", "report", "breakdown"],
      note: "Platform reports for the selected period. Export CSV, Excel or Print / PDF for sharing." }
  };
  async function loadGeneric(section) {
    var cfg = GENERIC[section];
    var b = bodyEl();
    b.innerHTML = topBar(T(cfg.title),
      (cfg.days ? '<label class="cp-small">' + esc(T("Period")) + ' <select class="cp-select" id="cp-days" style="width:auto;display:inline-block">' +
        [7, 30, 90, 365].map(function (d) {
          return '<option value="' + d + '"' + (S.days === d ? " selected" : "") + ">" +
            esc(TF("Last {days} days", { days: d })) + "</option>";
        }).join("") + "</select></label>" : "") + exportTools(section)) +
      '<p class="cp-muted">' + esc(T(cfg.note)) + '</p><div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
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
      var plainSummary = "";
      if (section === "reports") {
        var ov = isObj(data.overview) ? data.overview : {};
        var bits = [];
        if (data.payments_enabled != null)
          bits.push("Payment Status: <strong>" + (data.payments_enabled ? "On" : "Off") + "</strong>");
        if (ov.commission_percent != null)
          bits.push("Marketplace Commission: <strong>" + esc(fmtVal(ov.commission_percent, "commission_percent")) + "</strong>");
        if (ov.verification_fee_enabled != null)
          bits.push("Verification Fee: <strong>" + (ov.verification_fee_enabled ? "On" : "Off — Blue Tick is free") + "</strong>");
        if (bits.length)
          plainSummary = '<div class="cp-panel"><p>' + bits.join(" · ") + "</p></div>";
      }
      document.getElementById("cp-list").innerHTML =
        plainSummary + statCards(data, cardLink) +
        (series.length ? '<div class="cp-panel"><h3>' + esc(T("Trend")) + "</h3>" + chartSvg(series) + "</div>" : "") +
        (rows.length ? '<div class="cp-panel"><h3>' + esc(T("Records")) + ' <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" + genericTable(rows) + "</div>" : "") +
        sectionsHtml(data, []) ||
        '<p class="cp-muted">' + esc(T("No records returned yet.")) + "</p>";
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
    classes: { title: "Classes & Bookings",
      keys: ["bookings", "classes", "enrollments", "lessons", "sessions"],
      note: "Classes, bookings and enrollments (from reports/overview data)." }
  };
  async function loadDerived(section) {
    var cfg = DERIVED[section];
    var b = bodyEl();
    b.innerHTML = topBar(T(cfg.title), exportTools(section)) +
      '<p class="cp-muted">' + esc(T(cfg.note)) + '</p><div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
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
      var plainSummary = "";
      if (section === "reports") {
        var ov = isObj(data.overview) ? data.overview : {};
        var bits = [];
        if (data.payments_enabled != null)
          bits.push("Payment Status: <strong>" + (data.payments_enabled ? "On" : "Off") + "</strong>");
        if (ov.commission_percent != null)
          bits.push("Marketplace Commission: <strong>" + esc(fmtVal(ov.commission_percent, "commission_percent")) + "</strong>");
        if (ov.verification_fee_enabled != null)
          bits.push("Verification Fee: <strong>" + (ov.verification_fee_enabled ? "On" : "Off — Blue Tick is free") + "</strong>");
        if (bits.length)
          plainSummary = '<div class="cp-panel"><p>' + bits.join(" · ") + "</p></div>";
      }
      document.getElementById("cp-list").innerHTML =
        plainSummary + statCards(data, cardLink) +
        '<div class="cp-panel"><h3>' + esc(T(cfg.title)) +
        ' <span class="cp-muted cp-small">(' + rows.length + ")</span></h3>" +
        genericTable(rows, { empty: TF("No {title} rows returned yet — counts above are from the overview.", { title: T(cfg.title) }) }) +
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
    b.innerHTML = topBar(T("Suspensions & Appeals"), exportTools("suspensions")) +
      '<p class="cp-muted">' + esc(T("Suspended accounts across all kinds, plus appeals from complaints data. Restore reinstates access and is audit-logged.")) + "</p>" +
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
          '<div class="cp-panel"><h3>' + esc(T("Suspended accounts")) + ' <span class="cp-muted cp-small">(' +
          all.length + ")</span></h3>" +
          genericTable(all, { actions: userActions, empty: T("No suspended accounts.") }) + "</div>" +
          '<div class="cp-panel"><h3>' + esc(T("Appeals")) + ' <span class="cp-muted cp-small">(' + appeals.length + ")</span></h3>" +
          genericTable(appeals, { empty: T("No appeals returned.") }) + "</div>";
        bindUserActions(all, run);
        bindExports(all, "suspensions");
      } catch (e) { list.innerHTML = ""; errMsg(e); }
    };
    run();
  }

  /* ---------------- audit logs ---------------- */
  async function loadAudit() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Audit Logs"),
      '<label class="cp-small">' + esc(T("Show")) + ' <select class="cp-select" id="cp-limit" style="width:auto;display:inline-block">' +
      [50, 100, 250, 500].map(function (n) {
        return '<option value="' + n + '"' + (n === 100 ? " selected" : "") + ">" + n + "</option>";
      }).join("") + "</select></label>" + exportTools("audit-logs")) +
      '<p class="cp-muted">' + esc(T("Immutable record of staff and CEO actions, including view-as sessions and password-reset requests.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">' + esc(T("Loading…")) + "</p>";
      try {
        var data = await rpc("tuvio_ceo_audit_list",
          { p_limit: Number(document.getElementById("cp-limit").value) });
        var rows = findRows(data, ["logs", "audit", "entries", "items", "rows"]);
        /* Plain English only: no record numbers, account numbers or raw detail. */
        var plainRows = rows.map(function (r) {
          return {
            when: r.created_at,
            done_by: r.actor_name || r.actor_email || "System",
            role: plainLabel(r.actor_role || ""),
            action: plainLabel(r.action || ""),
            area: plainLabel(r.entity || ""),
            details: plainValue(r.detail, "detail")
          };
        });
        S.currentRows = plainRows;
        list.innerHTML = '<div class="cp-panel"><h3>' + esc(T("Audit entries")) + ' <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" +
          (plainRows.length
            ? '<div class="cp-scroll"><table class="cp-table"><thead><tr>' +
              ["When", "Done By", "Role", "Action", "Area", "Details"].map(function (h) {
                return "<th>" + h + "</th>";
              }).join("") + "</tr></thead><tbody>" +
              plainRows.map(function (r) {
                return '<tr><td data-label="Date">' + esc(fmtDate(r.when)) + '</td><td data-label="Done by">' + esc(r.done_by) +
                  '</td><td data-label="Role">' + esc(r.role || "—") + '</td><td data-label="Action">' + esc(r.action) +
                  '</td><td data-label="Area">' + esc(r.area || "—") + '</td><td data-label="Details">' + esc(r.details) + "</td></tr>";
              }).join("") + "</tbody></table></div>"
            : '<p class="cp-muted">' + esc(T("No audit entries returned.")) + "</p>") + "</div>";
        bindExports(plainRows, "audit-logs");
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
  var SETTING_ENUMS = [
    [/status|state/i, ["off", "on", "enabled", "disabled", "active", "inactive", "draft", "live", "pending"]],
    [/mode/i, ["auto", "manual", "off", "on"]],
    [/language|locale/i, ["en", "ur", "ar", "zh", "ms"]],
    [/currency/i, ["USD", "GBP", "PKR", "EUR", "AED"]],
    [/provider|gateway/i, ["stripe", "manual", "none"]],
    [/level|tier/i, ["low", "normal", "high", "urgent"]],
    [/visibility/i, ["public", "private", "staff_only"]]
  ];
  function settingFields(value, path, out) {
    if (isObj(value)) {
      var keys = Object.keys(value);
      if (!keys.length) { out.push({ path: path, value: "", type: "text" }); return out; }
      keys.forEach(function (k) { settingFields(value[k], path.concat(k), out); });
      return out;
    }
    if (Array.isArray(value)) { out.push({ path: path, value: value, type: "list" }); return out; }
    if (typeof value === "boolean") { out.push({ path: path, value: value, type: "switch" }); return out; }
    if (typeof value === "number") { out.push({ path: path, value: value, type: "number" }); return out; }
    var text = value == null ? "" : String(value);
    if (/^\s*[\{\[]/.test(text)) {
      try { return settingFields(JSON.parse(text), path, out); }
      catch (e) { out.push({ path: path, value: text, type: "readonly" }); return out; }
    }
    out.push({ path: path, value: text, type: "text" });
    return out;
  }
  function settingControl(settingKey, field, id) {
    var leaf = field.path.length ? field.path[field.path.length - 1] : settingKey;
    var fullKey = [settingKey].concat(field.path).join(".");
    var paymentsLocked = /payments?_enabled|payouts?_enabled|blue_tick_fee/i.test(fullKey) ||
      (settingKey === "payments_status" && /status/i.test(leaf));
    var labelHtml = '<span class="cp-setting-name"><strong>' +
      esc(plainLabel(fullKey) !== plainLabel(leaf) && field.path.length
        ? plainLabel(leaf) : plainLabel(fullKey)) + "</strong></span>";
    var ctl;
    if (field.type === "switch") {
      ctl = '<label class="cp-switch"><input type="checkbox" id="' + id + '" data-cp-field="' + id + '"' +
        (field.value && !paymentsLocked ? " checked" : "") + (paymentsLocked || S.viewAs ? " disabled" : "") +
        '><span></span></label> <span class="cp-small" id="' + id + '-state">' +
        esc(paymentsLocked ? T("OFF — locked") : field.value ? T("On") : T("Off")) + "</span>" +
        (paymentsLocked ? '<div class="cp-muted cp-small">' +
          esc(T("Payments stay OFF until Stripe verification, testing and final owner approval.")) + "</div>" : "");
    } else if (field.type === "number") {
      ctl = '<input class="cp-input" type="number" step="any" id="' + id + '" data-cp-field="' + id +
        '" value="' + esc(field.value) + '"' + (S.viewAs ? " disabled" : "") + ">";
    } else if (field.type === "list") {
      ctl = '<textarea class="cp-textarea" style="font-family:inherit" id="' + id + '" data-cp-field="' + id +
        '"' + (S.viewAs ? " disabled" : "") + ">" +
        esc(field.value.map(function (v) { return isObj(v) ? fmtVal(v) : String(v); }).join("\n")) +
        '</textarea><div class="cp-muted cp-small">' + esc(T("One value per line.")) + "</div>";
    } else if (field.type === "readonly") {
      ctl = '<span class="cp-small">' + esc(plainValue(field.value)) + "</span>" +
        '<div class="cp-muted cp-small">' + esc(T("Managed by the system — shown in plain words.")) + "</div>";
    } else {
      var options = null;
      for (var i = 0; i < SETTING_ENUMS.length; i++)
        if (SETTING_ENUMS[i][0].test(leaf) && SETTING_ENUMS[i][1].indexOf(field.value) >= 0)
          options = SETTING_ENUMS[i][1];
      if (/^(true|false)$/i.test(field.value)) {
        ctl = '<label class="cp-switch"><input type="checkbox" id="' + id + '" data-cp-field="' + id +
          '" data-cp-bool-string="1"' + (/true/i.test(field.value) ? " checked" : "") +
          (S.viewAs ? " disabled" : "") + '><span></span></label> <span class="cp-small" id="' + id + '-state">' +
          esc(/true/i.test(field.value) ? T("On") : T("Off")) + "</span>";
      } else if (options) {
        ctl = '<select class="cp-select" id="' + id + '" data-cp-field="' + id + '"' +
          (paymentsLocked || S.viewAs ? " disabled" : "") + ">" +
          options.map(function (o) {
            return '<option value="' + esc(o) + '"' + (o === field.value ? " selected" : "") + ">" +
              esc(plainLabel(o)) + "</option>";
          }).join("") + "</select>" +
          (paymentsLocked ? '<div class="cp-muted cp-small">' +
            esc(T("Payments stay OFF until Stripe verification, testing and final owner approval.")) + "</div>" : "");
      } else {
        ctl = '<input class="cp-input" type="text" id="' + id + '" data-cp-field="' + id +
          '" value="' + esc(field.value) + '"' + (S.viewAs ? " disabled" : "") + ">";
      }
    }
    return '<div class="cp-setting">' + labelHtml +
      '<span class="cp-setting-ctl">' + ctl + "</span></div>";
  }
  async function loadSettings() {
    var b = bodyEl();
    b.innerHTML = topBar(T("Platform Settings"), exportTools("settings")) +
      '<p class="cp-muted">' + esc(T("Switches, dropdowns and number boxes only — no raw code to edit. Every save asks for confirmation and is audit-logged. Money/pricing changes should be confirmed before saving.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      try {
        var data = await rpc("tuvio_ceo_settings_list");
        var rows = settingRows(data);
        S.currentRows = rows;
        if (!rows.length) {
          list.innerHTML = '<div class="cp-panel"><p class="cp-muted">' + esc(T("No settings returned yet.")) + "</p></div>";
          return;
        }
        var groups = {};
        rows.forEach(function (r, i) {
          var key = String(r.key || r.name || r.setting_key || ("setting_" + i));
          var group = r.group || r.category || r.section || key;
          (groups[group] = groups[group] || []).push({ row: r, key: key, idx: i });
        });
        var fieldMeta = {}; /* fieldId -> {settingIdx, field} */
        list.innerHTML =
          '<div class="cp-panel cp-urgent-panel"><h3>' + esc(T("Payments")) + ": " +
          '<span class="cp-badge-urgent">' + esc(T("OFF")) + "</span></h3>" +
          '<p class="cp-muted">' + esc(T("Payments stay OFF until Stripe verification, testing and final owner approval. No setting here can switch payments on.")) + "</p></div>" +
          Object.keys(groups).sort().map(function (g) {
            return '<div class="cp-panel"><h3>' + esc(tLabel(g)) + "</h3>" +
              groups[g].map(function (item) {
                var v = pick(item.row, ["value", "setting_value", "val"]);
                var fields = settingFields(v, [], []);
                return (plainLabel(item.key) !== plainLabel(g)
                  ? "<h3>" + esc(plainLabel(item.key)) + "</h3>" : "") +
                  (item.row.description && !/[_\{\}]/.test(item.row.description)
                    ? '<p class="cp-muted cp-small">' + esc(item.row.description) + "</p>" : "") +
                  fields.map(function (field, fi) {
                    var id = "cp-setting-" + item.idx + "-" + fi;
                    fieldMeta[id] = { settingIdx: item.idx, field: field };
                    return settingControl(item.key, field, id);
                  }).join("") +
                  '<p><button class="cp-btn cp-btn-primary cp-btn-sm" type="button" data-cp-save-setting="' +
                  item.idx + '" data-key="' + esc(item.key) + '"' + (S.viewAs ? " disabled" : "") +
                  ">" + esc(TF("Save {key}", { key: plainLabel(item.key) })) + "</button></p>";
              }).join("") + "</div>";
          }).join("");
        list.querySelectorAll('input[type="checkbox"][data-cp-field]').forEach(function (box) {
          box.addEventListener("change", function () {
            var st = document.getElementById(box.id + "-state");
            if (st) st.textContent = box.checked ? T("On") : T("Off");
          });
        });
        list.querySelectorAll("[data-cp-save-setting]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            if (guardViewAs()) return;
            var idx = Number(btn.dataset.cpSaveSetting);
            var original = pick(rows[idx], ["value", "setting_value", "val"]);
            var value = isObj(original) ? {} : null;
            var summary = [];
            Object.keys(fieldMeta).filter(function (id) {
              return fieldMeta[id].settingIdx === idx;
            }).forEach(function (id) {
              var field = fieldMeta[id].field;
              var el = document.getElementById(id);
              var v;
              if (!el && field.type !== "readonly") return;
              if (field.type === "readonly") v = field.value;
              else if (field.type === "switch") v = el.checked;
              else if (field.type === "number") v = el.value === "" ? 0 : Number(el.value);
              else if (field.type === "list")
                v = el.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
              else if (el.dataset.cpBoolString) v = el.checked ? "true" : "false";
              else v = el.value;
              summary.push(plainLabel(field.path.length ? field.path[field.path.length - 1] : btn.dataset.key) +
                ": " + (typeof v === "boolean" ? (v ? T("On") : T("Off")) : fmtVal(v)));
              if (!field.path.length) { value = v; return; }
              var cursor = value;
              field.path.forEach(function (part, pi) {
                if (pi === field.path.length - 1) cursor[part] = v;
                else { cursor[part] = isObj(cursor[part]) ? cursor[part] : {}; cursor = cursor[part]; }
              });
            });
            var reason = await confirmModal(TF("Save setting {key}", { key: plainLabel(btn.dataset.key) }),
              '<div class="cp-panel">' + summary.map(function (line) {
                return "<div>" + esc(line) + "</div>";
              }).join("") + "</div>",
              T("Save"), false);
            if (reason == null) return;
            btn.disabled = true;
            try {
              await rpc("tuvio_ceo_settings_save", { p_key: btn.dataset.key, p_value: value });
              okMsg(TF("Setting saved: {key}.", { key: plainLabel(btn.dataset.key) }));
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
    else if (s === "courses") loadCourses();
    else if (s === "support") loadSupport();
    else if (s === "marketing") loadMarketing();
    else if (GENERIC[s]) loadGeneric(s);
    else if (DERIVED[s]) loadDerived(s);
    else if (s === "suspensions") loadSuspensions2();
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
    normalizeCeoUrl();
    S.section = sectionFromPath();
    paintShell('<p class="cp-muted">' + esc(T("Checking sign-in…")) + "</p>");
    try {
      if (await checkAuth()) {
        /* Re-paint so nav reflects the section, then load it. */
        if (!document.getElementById("cp-body")) paintShell("");
        markNav();
        loadSection();
      }
    } catch (e) {
      paintShell('<div class="cp-panel"><h3>' + esc(T("Could not open CEO portal")) + "</h3><p>" +
        esc(plainError(e)) + "</p></div>");
    }
    booting = false;
  }
  /* The existing app (staff.js etc.) may append its own CEO boxes into
     #main after we replace it — remove anything that is not the portal. */
  function cleanupStrays() {
    if (!document.getElementById("cp-root")) return;
    /* Old CEO boxes from ceo-clean / staff / admin-modules must never
       sit beside the new portal. */
    ["ceo-clean", "st-ceo-overview", "st-ceo-staff", "cmt-ticket-flow"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.remove();
    });
    var main = document.getElementById("main");
    if (!main) return;
    Array.prototype.slice.call(main.children).forEach(function (child) {
      if (child.id !== "cp-root") child.remove();
    });
  }
  /* Route watcher: this script loads on every page (including /login)
     and stays dormant off the CEO route. The moment login navigates
     the SPA to #/ceo or /ceo — no page reload, no manual refresh —
     it normalizes the URL and boots the new portal. It also re-boots
     if the SPA re-renders #main and wipes the portal. */
  var lastRouteWasCeo = false;
  function routeTick() {
    var onCeo = isCeoRoute();
    if (!onCeo) {
      lastRouteWasCeo = false;
      try { sessionStorage.removeItem("cmt-ceo-en-reloaded"); } catch (e) {}
      return;
    }
    /* English only: if the page was loaded in another language and the
       app navigated here without a reload (login -> #/ceo), reload once
       on /ceo so index.html forces English chrome too. The stored site
       language is untouched; other pages keep it. */
    if (!window.__cmtCeoEnForced) {
      var storedLang = "en", already = false;
      try {
        storedLang = localStorage.getItem("leresta-ui-lang") ||
          localStorage.getItem("tuvio-lang") || "en";
        already = !!sessionStorage.getItem("cmt-ceo-en-reloaded");
      } catch (e) {}
      if (storedLang !== "en" && !already) {
        try { sessionStorage.setItem("cmt-ceo-en-reloaded", "1"); } catch (e) {}
        normalizeCeoUrl();
        location.replace(location.pathname + location.search);
        return;
      }
    }
    normalizeCeoUrl();
    if (document.getElementById("cp-root")) { cleanupStrays(); lastRouteWasCeo = true; return; }
    var main = document.getElementById("main");
    if (!main) return;
    var appReady = window.TuvioFunctional ||
      main.textContent.trim().length > 0 || !lastRouteWasCeo;
    if (appReady) boot();
    lastRouteWasCeo = true;
  }
  setInterval(routeTick, 500);
  var debounce = null;
  new MutationObserver(function () {
    clearTimeout(debounce);
    debounce = setTimeout(routeTick, 200);
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("hashchange", routeTick);
  window.addEventListener("popstate", function () {
    if (!isCeoRoute()) return;
    normalizeCeoUrl();
    S.section = sectionFromPath();
    if (document.getElementById("cp-root") && S.user && !S.viewAs) { markNav(); loadSection(); }
    else routeTick();
  });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", routeTick);
  else routeTick();
  window.CMTCeoPortal = {
    sections: SECTIONS.map(function (s) { return s[0]; }),
    lang: CP_LANG, t: T, tf: TF, tStatus: TStatus, tLabel: tLabel,
    translationRows: CP_ROWS.length,
    buildExcelXml: buildExcelXml, downloadExcel: downloadExcel,
    downloadCsv: downloadCsv, exportTools: exportTools
  };
})();
