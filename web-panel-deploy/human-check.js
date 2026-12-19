/* ChooseMyTutor human check for login/register.
   Agree checkbox + accessible maths question + honeypot + minimum fill
   time + failed-attempt lockout. This stops simple bots/scripts; it is
   NOT a substitute for Turnstile/hCaptcha (needs owner site keys) or
   Supabase Auth server-side rate limits, which remain the real boundary. */
(function () {
  "use strict";
  var MIN_MS = 2500, MAX_FAILS = 5, LOCK_MS = 60000;
  function lang() {
    try { return localStorage.getItem("leresta-ui-lang") || "en"; } catch (e) { return "en"; }
  }
  var STR = {
    en: { agree: "I agree to the Terms and Privacy Policy. *",
      human: "Human check: what is ", human2: "? *",
      agreeErr: "Please tick I agree to continue.",
      humanErr: "Human check answer is not correct. Please try the new question.",
      fastErr: "Please take a moment, check your details, then try again.",
      lockErr: "Too many failed attempts. Please wait a minute and try again.",
      newQ: "New question" },
    ur: { agree: "میں شرائط اور پرائیویسی پالیسی سے متفق ہوں۔ *",
      human: "انسانی جانچ: ", human2: " کتنا ہوتا ہے؟ *",
      agreeErr: "آگے بڑھنے کے لیے اتفاق والے خانے پر نشان لگائیں۔",
      humanErr: "انسانی جانچ کا جواب درست نہیں۔ نیا سوال آزمائیں۔",
      fastErr: "براہ کرم ایک لمحہ رکیں، تفصیلات دیکھیں، پھر کوشش کریں۔",
      lockErr: "بہت زیادہ ناکام کوششیں۔ ایک منٹ انتظار کر کے دوبارہ کوشش کریں۔",
      newQ: "نیا سوال" }
  };
  function s() { return STR[lang()] || STR.en; }
  function lockUntil() {
    try { return +(localStorage.getItem("cmt-hc-lock") || 0); } catch (e) { return 0; }
  }
  function recordFail() {
    try {
      var n = +(localStorage.getItem("cmt-hc-fails") || 0) + 1;
      localStorage.setItem("cmt-hc-fails", String(n));
      if (n >= MAX_FAILS) {
        localStorage.setItem("cmt-hc-lock", String(Date.now() + LOCK_MS));
        localStorage.setItem("cmt-hc-fails", "0");
      }
    } catch (e) {}
  }
  function clearFails() {
    try { localStorage.removeItem("cmt-hc-fails"); } catch (e) {}
  }

  function enhance(form, opts) {
    if (!form || form.dataset.cmtHuman) return;
    form.dataset.cmtHuman = "1";
    var t = s(), shownAt = Date.now();
    var a = 2 + Math.floor(Math.random() * 8), b = 2 + Math.floor(Math.random() * 8);
    var box = document.createElement("div");
    box.className = "cmt-human-check";
    box.style.cssText = "margin:14px 0;display:grid;gap:10px";
    var agreeHtml = opts.agree
      ? '<label style="display:flex;gap:8px;align-items:flex-start;cursor:pointer">' +
        '<input type="checkbox" name="cmtAgree" style="margin-top:3px">' +
        "<span>" + t.agree + ' <a href="/policies" target="_blank" rel="noopener">Policies</a></span></label>'
      : "";
    box.innerHTML = agreeHtml +
      '<label style="display:grid;gap:6px"><span data-hc-q></span>' +
      '<span style="display:flex;gap:8px"><input name="cmtHumanAnswer" inputmode="numeric" ' +
      'autocomplete="off" aria-label="Human check answer" style="max-width:140px">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-hc-new>' + t.newQ + "</button></span></label>" +
      /* honeypot: humans never see/fill this; bots that fill every field do */
      '<input name="cmtWebsite" tabindex="-1" autocomplete="off" aria-hidden="true" ' +
      'style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">' +
      '<p data-hc-err role="alert" hidden style="color:#e5484d;font-weight:600;margin:0"></p>';
    var actions = form.querySelector(".form-actions");
    if (actions) form.insertBefore(box, actions); else form.appendChild(box);
    var qEl = box.querySelector("[data-hc-q]"), err = box.querySelector("[data-hc-err]");
    function ask() {
      a = 2 + Math.floor(Math.random() * 8); b = 2 + Math.floor(Math.random() * 8);
      qEl.textContent = t.human + a + " + " + b + t.human2;
      var inp = box.querySelector('[name="cmtHumanAnswer"]'); if (inp) inp.value = "";
    }
    ask();
    box.querySelector("[data-hc-new]").addEventListener("click", ask);
    function fail(msg) {
      err.textContent = msg; err.hidden = false; recordFail(); ask();
    }
    form.addEventListener("submit", function (ev) {
      var honey = form.querySelector('[name="cmtWebsite"]');
      var agree = form.querySelector('[name="cmtAgree"]');
      var ans = form.querySelector('[name="cmtHumanAnswer"]');
      var problem = "";
      if (Date.now() < lockUntil()) problem = t.lockErr;
      else if (honey && honey.value) problem = t.humanErr;          /* bot filled honeypot */
      else if (opts.agree && agree && !agree.checked) problem = t.agreeErr;
      else if (!ans || parseInt(ans.value, 10) !== a + b) problem = t.humanErr;
      else if (Date.now() - shownAt < MIN_MS) problem = t.fastErr;  /* instant scripted submit */
      if (problem) {
        ev.preventDefault(); ev.stopImmediatePropagation(); ev.stopPropagation();
        fail(problem);
        return false;
      }
      err.hidden = true; clearFails();
    }, true); /* capture: runs before the app's own submit handler */
  }

  function scan() {
    enhance(document.getElementById("fn-login"), { agree: true });
    /* register form already has its own consent checkbox; add human check */
    var consent = document.getElementById("cmt-consent");
    if (consent && consent.form) enhance(consent.form, { agree: false });
  }
  scan();
  var pending = false;
  new MutationObserver(function () {
    if (pending) return; pending = true;
    requestAnimationFrame(function () { pending = false; scan(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.cmtHumanCheck = { scan: scan };
})();
