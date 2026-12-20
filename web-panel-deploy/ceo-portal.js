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
   i18n: EN/UR/AR/ZH/MS via the site language mechanism
   (localStorage leresta-ui-lang, fallback tuvio-lang; only the
   selected language renders; brand ChooseMyTutor untranslated).
   Exports: CSV, Excel (.xls SpreadsheetML, client-side, no CDN), Print/PDF.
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
    return isNaN(d) ? String(v) : d.toLocaleString(CP_LOCALE);
  }
  function fmtVal(v) {
    if (v == null || v === "") return "—";
    if (typeof v === "boolean") return T(v ? "Yes" : "No");
    if (typeof v === "number") return v.toLocaleString(CP_LOCALE, { maximumFractionDigits: 2 });
    if (Array.isArray(v)) return v.map(fmtVal).join(", ") || "—";
    if (typeof v === "object") return JSON.stringify(v);
    var s = String(v);
    if (/^\d{4}-\d{2}-\d{2}[T ]/.test(s)) return fmtDate(s);
    return s;
  }
  function money(v) {
    return v == null || v === "" ? "—" : "$" + Number(v).toLocaleString(CP_LOCALE, { maximumFractionDigits: 2 });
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

  /* ---------------- i18n (site language mechanism) ----------------
     Selected language: localStorage "leresta-ui-lang" (primary, set by the
     header/drawer selector, switching reloads the page), falling back to
     "tuvio-lang" — same order as batchb-auth.js / phase43e.js. Only the
     selected language is rendered; default English. Brand ChooseMyTutor
     is never translated. Rows: [EN, UR, AR, ZH, MS] like the site corpus.
     User/DB content (names, emails, stored text) is shown as entered. */
  var CP_LANGS = ["en", "ur", "ar", "zh", "ms"];
  var CP_LANG = (function () {
    var l = "en";
    try { l = localStorage.getItem("leresta-ui-lang") || localStorage.getItem("tuvio-lang") || "en"; }
    catch (e) { /* storage unavailable: English */ }
    return CP_LANGS.indexOf(l) >= 0 ? l : "en";
  })();
  var CP_LOCALE = { en: "en", ur: "ur-PK", ar: "ar", zh: "zh-CN", ms: "ms-MY" }[CP_LANG];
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
    ["Immutable record of staff and CEO actions, including view-as sessions and password-reset requests.",
      "عملے اور CEO اقدامات کا ناقابل تبدیل ریکارڈ، بشمول دیکھنے کے سیشن اور پاس ورڈ دوبارہ ترتیب درخواستیں۔",
      "سجل غير قابل للتغيير لإجراءات الموظفين والرئيس التنفيذي، بما في ذلك جلسات العرض باسم وطلبات إعادة تعيين كلمة المرور.",
      "员工和 CEO 操作的不可变记录，包括以此身份查看会话和密码重置请求。",
      "Rekod tidak boleh ubah tindakan kakitangan dan CEO, termasuk sesi lihat-sebagai dan permintaan set semula kata laluan."],
    ["Audit entries", "آڈٹ اندراجات", "إدخالات التدقيق", "审计条目", "Entri audit"],
    ["No audit entries returned.", "کوئی آڈٹ اندراج واپس نہیں آیا۔", "لم تُرجع أي إدخالات تدقيق.", "未返回审计条目。", "Tiada entri audit dipulangkan."],
    ["Grouped platform settings. Values are JSON — edit carefully, then Save. Every save is audit-logged. Money/pricing changes should be confirmed before saving.",
      "گروپ شدہ پلیٹ فارم ترتیبات۔ اقدار JSON ہیں — احتیاط سے ترمیم کریں، پھر محفوظ کریں۔ ہر محفوظ آڈٹ لاگ میں درج ہوتا ہے۔ رقم/قیمت تبدیلیاں محفوظ کرنے سے پہلے تصدیق کریں۔",
      "إعدادات منصة مجمعة. القيم JSON — عدّل بحذر ثم احفظ. كل حفظ يُسجل في التدقيق. يجب تأكيد تغييرات المال/التسعير قبل الحفظ.",
      "分组的平台设置。值为 JSON——请谨慎编辑，然后保存。每次保存都会记入审计日志。金额/定价更改应在保存前确认。",
      "Tetapan platform berkumpulan. Nilai ialah JSON — sunting berhati-hati, kemudian Simpan. Setiap simpan direkod dalam audit. Perubahan wang/harga patut disahkan sebelum menyimpan."],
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
    ["By Month", "مہینے کے مطابق", "حسب الشهر", "按月", "Mengikut bulan"]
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
    var en = String(v).replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    return T(en) !== en || CP_DICT[en] ? T(en) : String(v);
  }
  /* Column/stat label from a snake_case key, translated when known;
     unknown DB-derived labels fall back to word-by-word, then English. */
  function tLabel(k) {
    var en = label(k);
    if (CP_LANG === "en" || CP_DICT[en]) return T(en);
    return en.split(" ").map(function (w) { return T(w); }).join(" ");
  }
  function tSection(slug) {
    for (var i = 0; i < SECTIONS.length; i++)
      if (SECTIONS[i][0] === slug) return T(SECTIONS[i][1]);
    return T(slug);
  }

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
      '<div class="cp-side" id="cp-side"><button class="cp-btn cp-burger" id="cp-burger" aria-expanded="false">☰ ' + esc(T("CEO menu")) + '</button>' +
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
    main.innerHTML = '<div id="cp-root" lang="' + CP_LANG + '" dir="' +
      (CP_LANG === "ur" || CP_LANG === "ar" ? "rtl" : "ltr") + '">' + shellHtml(inner) + "</div>";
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
      '<button class="cp-btn cp-btn-sm" id="cp-bell" type="button">' + esc(T("Notifications")) +
      (S.notifications.length ? " (" + S.notifications.length + ")" : "") + "</button>" +
      '<button class="cp-btn cp-btn-sm" id="cp-refresh" type="button">' + esc(T("Refresh")) + "</button></div></div>" +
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
    box.innerHTML = '<div class="cp-panel">' + esc(T("Loading notifications…")) + "</div>";
    try {
      var data = await rpc("tuvio_ceo_notifications");
      S.notifications = findRows(data, ["notifications", "items", "alerts", "rows"]);
      box.innerHTML = '<div class="cp-panel"><h3>' + esc(T("Notifications")) + "</h3>" +
        (S.notifications.length ? genericTable(S.notifications) : '<p class="cp-muted">' + esc(T("No notifications.")) + "</p>") + "</div>";
      var b = document.getElementById("cp-bell");
      if (b) b.textContent = T("Notifications") + (S.notifications.length ? " (" + S.notifications.length + ")" : "");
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
      if (isObj(row)) Object.keys(row).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); });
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
    var q = function (v) {
      var s = v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var csv = cols.map(q).join(",") + "\n" + rows.map(function (row) {
      return cols.map(function (c) { return q(isObj(row) ? row[c] : row); }).join(",");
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
    var s = typeof v === "object" ? JSON.stringify(v) : String(v);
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
          if (/status|state|decision/i.test(c) && v != null && typeof v !== "object")
            return '<td><span class="cp-pill">' + esc(TStatus(v)) + "</span></td>";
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
      return "<dt>" + esc(tLabel(k)) + "</dt><dd>" +
        esc(/status|state|decision|role|kind|type/i.test(k) ? TStatus(obj[k]) : fmtVal(obj[k])) + "</dd>";
    }).join("") + "</dl>";
  }
  function sectionsHtml(data, skipNames) {
    var secs = arraySections(data).filter(function (s) {
      return !skipNames || skipNames.indexOf(s.name) < 0;
    });
    return secs.map(function (s) {
      return '<div class="cp-panel"><h3>' + esc(T(s.name) !== s.name ? T(s.name) :
        s.name.split(" — ").map(function (part) {
          return part.split(" ").map(function (w) { return T(w); }).join(" ");
        }).join(" — ")) + ' <span class="cp-muted cp-small">(' +
        s.rows.length + ")</span></h3>" + genericTable(s.rows) + "</div>";
    }).join("");
  }
  function statCards(data, linkFor) {
    var stats = statLeaves(data, 12);
    if (!stats.length) return "";
    return '<div class="cp-grid">' + stats.map(function (s) {
      var target = linkFor && linkFor(s);
      var inner = "<span>" + esc(tLabel(s.label)) + "</span><b>" +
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
      '</h3><button class="cp-btn cp-btn-sm cp-narrow" id="cp-modal-close" type="button">' + esc(T("Close")) + "</button></div>" +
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
        "<label>" + esc(T("Reason")) + esc(T(requireReason ? " (required, recorded in audit log)" : " (optional)")) +
        '<textarea class="cp-textarea" id="cp-reason" style="font-family:inherit"></textarea></label>' +
        '<p id="cp-reason-err" class="cp-muted"></p>' +
        '<div class="cp-row" style="margin-top:12px"><button class="cp-btn cp-btn-primary" id="cp-reason-ok" type="button">' + esc(T("Confirm")) + "</button>" +
        '<button class="cp-btn" id="cp-reason-cancel" type="button">' + esc(T("Cancel")) + "</button></div>");
      if (!m) { resolve(null); return; }
      document.getElementById("cp-reason-cancel").addEventListener("click", function () { m.close(); resolve(null); });
      document.getElementById("cp-reason-ok").addEventListener("click", function () {
        var v = document.getElementById("cp-reason").value.trim();
        if (requireReason && !v) {
          document.getElementById("cp-reason-err").textContent = T("Please write a reason first.");
          return;
        }
        m.close(); resolve(v);
      });
      var ta = document.getElementById("cp-reason"); if (ta) ta.focus();
    });
  }
  function guardViewAs() {
    if (!S.viewAs) return false;
    errMsg(new Error(T("View-as is read-only. Exit view-as before making changes.")));
    return true;
  }

  /* ---------------- auth gates (no data before these pass) ---------------- */
  function renderSignIn() {
    paintShell('<div class="cp-panel"><h3>' + esc(T("Please sign in")) + "</h3><p>" +
      esc(T("This is the CEO area. Sign in with the CEO account to continue. No portal data is shown before sign-in.")) + "</p>" +
      '<p><a class="cp-btn cp-btn-primary" href="/login">' + esc(T("Sign in")) + "</a></p></div>");
  }
  function renderDenied(role) {
    paintShell('<div class="cp-panel"><h3>' + esc(T("No access")) + "</h3><p>" +
      esc(TF("Your account{role} does not have CEO portal access. Only the CEO (and Super Admin) can open this area.",
        { role: role ? " (" + TStatus(role) + ")" : "" })) + "</p>" +
      '<p><a class="cp-btn" href="/dashboard">' + esc(T("Go to my dashboard")) + "</a></p></div>");
  }
  function renderMfa(e) {
    var b = bodyEl(); if (!b) return;
    b.innerHTML = '<div class="cp-panel"><h3>' + esc(T("Authenticator (MFA) required")) + "</h3><p>" +
      esc(T("CEO approvals and portal data stay locked until an authenticator app is enrolled and verified for this account. This is a security rule — nothing is broken.")) + "</p>" +
      (e ? '<p class="cp-muted cp-small">' + esc(e.message || String(e)) + "</p>" : "") +
      "<p><strong>" + esc(T("Next step:")) + "</strong> " +
      esc(T("open Settings, enrol the authenticator, enter the 6-digit code, then come back here and press Refresh.")) + "</p>" +
      '<p><a class="cp-btn cp-btn-primary" href="/settings">' + esc(T("Open Settings to enrol authenticator")) + "</a> " +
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
  async function startViewAs(row) {
    if (S.viewAs) { errMsg(new Error(T("Exit the current view-as session first."))); return; }
    var uid = row.id || row.user_id || row.profile_id;
    var name = row.display_name || row.full_name || row.name || row.email || uid;
    var reason = await askReason(TF("View as {name}", { name: name }),
      T("You will see a read-only summary of this account. The session and reason are recorded in the audit log."), true);
    if (reason == null) return;
    try {
      var res = await rpc("tuvio_ceo_view_as_start", { p_user_id: uid, p_reason: reason });
      var session = isObj(res) ? pick(res, ["session", "session_id", "id", "view_as_session"]) : res;
      S.viewAs = { session: session, userId: uid, name: name };
      paintViewAs();
      okMsg(TF("View-as started for {name} (read-only).", { name: name }));
      await showUserDetail(row, true);
    } catch (e) { errMsg(e); }
  }
  async function exitViewAs() {
    if (!S.viewAs) return;
    var session = S.viewAs.session;
    S.viewAs = null; paintViewAs();
    try {
      if (session != null) await rpc("tuvio_ceo_view_as_end", { p_session: session });
      okMsg(T("View-as ended."));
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
    /* Notifications power the urgent list too (best effort). */
    try {
      var nd = await rpc("tuvio_ceo_notifications");
      S.notifications = findRows(nd, ["notifications", "items", "alerts", "rows"]);
    } catch (e) { if (isMfaError(e)) { renderMfa(e); return; } }
    var urgent = findRows(data, ["urgent", "alerts", "attention", "needs_attention"]);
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
    html += '<div class="cp-panel"><h3>' + esc(T("Urgent — needs attention")) + "</h3>" +
      (urgent.length ? genericTable(urgent)
        : S.notifications.length ? genericTable(S.notifications.slice(0, 10))
        : '<p class="cp-muted">' + esc(T("Nothing urgent right now.")) + "</p>") + "</div>";
    html += '<div class="cp-panel"><h3>' + esc(T("Recent activity")) + "</h3>" +
      (recent.length ? genericTable(recent) : '<p class="cp-muted">' + esc(T("No recent activity returned.")) + "</p>") + "</div>";
    html += sectionsHtml(data, ["Urgent", "Alerts", "Recent", "Recent Activity", "Activity",
      "Daily", "Daily Activity", "Series", "Trend", "By Day", "Notifications"]);
    document.getElementById("cp-dash").innerHTML = html;
    bindGoto();
    var bell = document.getElementById("cp-bell");
    if (bell) bell.textContent = T("Notifications") + (S.notifications.length ? " (" + S.notifications.length + ")" : "");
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
    return btn("view", esc(T("View"))) +
      (status === "suspended" || status === "banned" ? btn("restore", esc(T("Restore")))
        : btn("suspend", esc(T("Suspend")), "cp-btn-danger")) +
      (status === "pending" ? btn("approve", esc(T("Approve"))) + btn("reject", esc(T("Reject")), "cp-btn-danger") : "") +
      btn(tick ? "blue_tick_remove" : "blue_tick_grant", esc(T(tick ? "Remove blue tick" : "Blue tick"))) +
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
        list.innerHTML = '<div class="cp-panel"><h3>' + esc(title) +
          ' <span class="cp-muted cp-small">(' + rows.length + ")</span></h3>" +
          genericTable(rows, { actions: userActions, empty: T("No matching records.") }) + "</div>";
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
      if (!row.email) { errMsg(new Error(T("No email on this record — cannot send a reset link."))); return; }
      var reason = await askReason(TF("Send password reset to {name}", { name: name }),
        TF("A reset link will be emailed to {email}. You never see or set their password. The request is audit-logged.", { email: row.email }), true);
      if (reason == null) return;
      try {
        await rpc("tuvio_ceo_password_reset_log", { p_user_id: uid, p_reason: reason });
        var c = client();
        var res = await c.auth.resetPasswordForEmail(row.email,
          { redirectTo: location.origin + "/login" });
        if (res && res.error) throw new Error(res.error.message);
        okMsg(TF("Password reset email sent to {email}.", { email: row.email }));
      } catch (e) { errMsg(e); }
      return;
    }
    var titles = {
      suspend: TF("Suspend {name}", { name: name }), restore: TF("Restore {name}", { name: name }),
      approve: TF("Approve {name}", { name: name }), reject: TF("Reject {name}", { name: name }),
      blue_tick_grant: TF("Give blue tick to {name}", { name: name }),
      blue_tick_remove: TF("Remove blue tick from {name}", { name: name })
    };
    var hints = {
      suspend: T("They will lose access until restored."),
      blue_tick_grant: T("Blue tick is completely free and means identity/qualification verified by Admin/Super Admin/CEO."),
      blue_tick_remove: T("The verified blue tick will be removed.")
    };
    var reason2 = await askReason(titles[action] || action, hints[action] || "",
      action === "suspend" || action === "reject");
    if (reason2 == null) return;
    try {
      await rpc("tuvio_ceo_user_action", { p_user_id: uid, p_action: action, p_reason: reason2 || null });
      okMsg(TF("Done: {title}.", { title: titles[action] || action }));
      if (reload) reload();
    } catch (e) { errMsg(e); }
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
        sectionsHtml(extra, []) +
        (readOnly ? "" :
          '<div class="cp-panel"><h3>' + esc(T("Edit basic details")) + '</h3><div class="cp-row">' +
          '<span><label class="cp-small">' + esc(T("Name")) + '<input class="cp-input" id="cp-edit-name" value="' +
          esc(detail.display_name || detail.full_name || detail.name || "") + '"></label></span>' +
          '<span><label class="cp-small">' + esc(T("Country")) + '<input class="cp-input" id="cp-edit-country" value="' +
          esc(detail.country || detail.country_code || "") + '"></label></span>' +
          '<span class="cp-narrow"><button class="cp-btn cp-btn-primary" id="cp-edit-save" type="button">' + esc(T("Save edit")) + "</button></span>" +
          '</div><p class="cp-muted cp-small">' + esc(T("Saved through the CEO user-action RPC and audit-logged.")) + "</p></div>" +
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
            m.close(); okMsg(TF("Details updated for {name}.", { name: name })); loadSection();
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
    b.innerHTML = topBar(T("Approvals & Verification"), exportTools("approvals")) +
      '<p class="cp-muted">' + esc(T("Documents and providers waiting for a decision. Approve, reject, or ask for resubmission — every decision needs a reason and is audit-logged. Blue tick is free; verification is by Admin/Super Admin/CEO only.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
    bindTopBar();
    var run = async function () {
      var list = document.getElementById("cp-list");
      list.innerHTML = '<p class="cp-muted">' + esc(T("Loading…")) + "</p>";
      try {
        var data = await rpc("tuvio_ceo_approvals");
        var rows = findRows(data, ["documents", "pending_documents", "approvals", "queue", "items", "rows", "providers"]);
        var extraHtml = "";
        if (!rows.length) {
          /* Existing provider queue as a fallback display. */
          try {
            var q = await rpc("tuvio_ceo_provider_approval_queue");
            rows = findRows(q, ["providers", "queue", "items", "rows", "pending"]);
            if (rows.length) extraHtml = '<p class="cp-muted cp-small">' + esc(T("Showing the provider approval queue.")) + "</p>";
          } catch (e) { if (isMfaError(e)) throw e; }
        }
        S.currentRows = rows;
        list.innerHTML = extraHtml + statCards(data) +
          '<div class="cp-panel"><h3>' + esc(T("Waiting for decision")) + ' <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" +
          genericTable(rows, {
            empty: T("Nothing waiting for approval."),
            actions: function (row, i) {
              var dis = S.viewAs ? " disabled" : "";
              return ["approved", "rejected", "changes_required"].map(function (d) {
                return '<button type="button" class="cp-btn cp-btn-sm' +
                  (d === "rejected" ? " cp-btn-danger" : d === "approved" ? " cp-btn-primary" : "") +
                  '" data-cp-doc="' + d + '" data-idx="' + i + '"' + dis + ">" +
                  esc(d === "changes_required" ? T("Ask resubmit") : TStatus(d)) + "</button>";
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
            var reason = await askReason(TStatus(decision) + " — " + who,
              decision === "changes_required" ? T("They will be asked to upload this document again.") : "",
              decision !== "approved");
            if (reason == null) return;
            try {
              await rpc("tuvio_ceo_document_decide", {
                p_document: docId, p_decision: decision, p_reason: reason || null
              });
              okMsg(TF("Decision saved: {decision} for {who}.", { decision: TStatus(decision), who: who }));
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
    b.innerHTML = topBar(T("Staff & Permissions"), exportTools("staff")) +
      '<p class="cp-muted">' + esc(T("Create staff, tick permissions and manage roles in")) + " " +
      '<a href="/staff">' + esc(T("Staff Management")) + "</a>. " + esc(T("Assign and track staff tasks below.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">' + esc(T("Loading…")) + "</p></div>";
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
            esc((s.display_name || s.email || id) + " (" + TStatus(s.staff_role || s.role || "staff") + ")") + "</option>";
        }).join("");
        list.innerHTML =
          '<div class="cp-panel"><h3>' + esc(T("Staff")) + ' <span class="cp-muted cp-small">(' + staff.length + ")</span></h3>" +
          genericTable(staff, { empty: T("No staff yet beyond the owner.") }) +
          (invites.length ? '<h3 style="margin-top:14px">' + esc(T("Pending invites")) + "</h3>" + genericTable(invites) : "") +
          '<p style="margin-top:12px"><a class="cp-btn cp-btn-primary" href="/staff">' + esc(T("Manage staff & permissions")) + "</a></p></div>" +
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
      document.getElementById("cp-list").innerHTML =
        statCards(data, cardLink) +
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
    courses: { title: "Courses", keys: ["courses", "published_courses", "course_list"],
      note: "Courses listed by teachers and institutes (from reports/overview data)." },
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
      document.getElementById("cp-list").innerHTML =
        statCards(data, cardLink) +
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
        S.currentRows = rows;
        list.innerHTML = '<div class="cp-panel"><h3>' + esc(T("Audit entries")) + ' <span class="cp-muted cp-small">(' +
          rows.length + ")</span></h3>" +
          genericTable(rows, { maxCols: 9, empty: T("No audit entries returned.") }) + "</div>";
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
    b.innerHTML = topBar(T("Platform Settings"), exportTools("settings")) +
      '<p class="cp-muted">' + esc(T("Grouped platform settings. Values are JSON — edit carefully, then Save. Every save is audit-logged. Money/pricing changes should be confirmed before saving.")) + "</p>" +
      '<div id="cp-list"><p class="cp-muted">Loading…</p></div>';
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
          var group = r.group || r.category || r.section ||
            (key.indexOf(".") > 0 ? key.split(".")[0] : key.split("_")[0]);
          (groups[group] = groups[group] || []).push({ row: r, key: key, idx: i });
        });
        list.innerHTML = Object.keys(groups).sort().map(function (g) {
          return '<div class="cp-panel"><h3>' + esc(tLabel(g)) + "</h3>" +
            groups[g].map(function (item) {
              var v = pick(item.row, ["value", "setting_value", "val"]);
              var text = typeof v === "string" ? v : JSON.stringify(v, null, 2);
              return '<div style="margin-bottom:14px"><label class="cp-small"><strong>' + esc(item.key) + "</strong>" +
                (item.row.description ? ' <span class="cp-muted">— ' + esc(item.row.description) + "</span>" : "") +
                '<textarea class="cp-textarea" id="cp-setting-' + item.idx + '">' + esc(text == null ? "" : text) +
                '</textarea></label><p><button class="cp-btn cp-btn-primary cp-btn-sm" type="button" data-cp-save-setting="' +
                item.idx + '" data-key="' + esc(item.key) + '"' + (S.viewAs ? " disabled" : "") +
                ">" + esc(TF("Save {key}", { key: item.key })) + "</button></p></div>";
            }).join("") + "</div>";
        }).join("");
        list.querySelectorAll("[data-cp-save-setting]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            if (guardViewAs()) return;
            var ta = document.getElementById("cp-setting-" + btn.dataset.cpSaveSetting);
            var raw = ta.value.trim(), value;
            try { value = JSON.parse(raw); }
            catch (e) { value = raw; /* plain string value */ }
            var reason = await askReason(TF("Save setting {key}", { key: btn.dataset.key }),
              TF("New value: {value}", { value: typeof value === "string" ? value : JSON.stringify(value) }), false);
            if (reason == null) return;
            btn.disabled = true;
            try {
              await rpc("tuvio_ceo_settings_save", { p_key: btn.dataset.key, p_value: value });
              okMsg(TF("Setting saved: {key}.", { key: btn.dataset.key }));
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
  window.CMTCeoPortal = {
    sections: SECTIONS.map(function (s) { return s[0]; }),
    lang: CP_LANG, t: T, tf: TF, tStatus: TStatus, tLabel: tLabel,
    translationRows: CP_ROWS.length,
    buildExcelXml: buildExcelXml, downloadExcel: downloadExcel,
    downloadCsv: downloadCsv, exportTools: exportTools
  };
})();
