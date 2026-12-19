/* ChooseMyTutor password show/hide eye toggle for every password field
   (login, register, reset, settings). Accessible: real <button>,
   aria-label + aria-pressed, keyboard operable, 44px touch target. */
(function () {
  "use strict";
  function lang() {
    try { return localStorage.getItem("leresta-ui-lang") || "en"; } catch (e) { return "en"; }
  }
  var STR = {
    en: { show: "Show password", hide: "Hide password" },
    ur: { show: "پاس ورڈ دکھائیں", hide: "پاس ورڈ چھپائیں" },
    ar: { show: "إظهار كلمة المرور", hide: "إخفاء كلمة المرور" },
    zh: { show: "显示密码", hide: "隐藏密码" },
    ms: { show: "Tunjuk kata laluan", hide: "Sembunyi kata laluan" }
  };
  function s() { return STR[lang()] || STR.en; }
  var EYE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12A3 3 0 1 1 9.88 9.88"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

  function enhance(input) {
    if (!input || input.dataset.cmtPwToggle) return;
    input.dataset.cmtPwToggle = "1";
    var parent = input.parentNode;
    if (!parent) return;
    var wrap = document.createElement("span");
    wrap.className = "cmt-pw-wrap";
    wrap.style.cssText = "position:relative;display:block;width:100%";
    parent.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.style.paddingInlineEnd = "52px";
    input.style.width = "100%";
    input.style.boxSizing = "border-box";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cmt-pw-toggle";
    btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", s().show);
    btn.title = s().show;
    btn.innerHTML = EYE;
    btn.style.cssText = "position:absolute;inset-inline-end:4px;top:50%;transform:translateY(-50%);" +
      "width:44px;height:44px;min-width:44px;display:flex;align-items:center;justify-content:center;" +
      "background:transparent;border:0;border-radius:10px;cursor:pointer;color:inherit;opacity:.75;padding:0";
    btn.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.innerHTML = show ? EYE_OFF : EYE;
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      btn.setAttribute("aria-label", show ? s().hide : s().show);
      btn.title = show ? s().hide : s().show;
      input.focus();
    });
    wrap.appendChild(btn);
  }

  function scan() {
    var inputs = document.querySelectorAll('input[type="password"]');
    for (var i = 0; i < inputs.length; i++) enhance(inputs[i]);
  }
  scan();
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; scan(); }, 150);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
