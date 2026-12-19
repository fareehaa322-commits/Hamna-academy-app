/* ChooseMyTutor perf guard 2026-12-19: the app has 120+ MutationObservers
   (one per legacy phase). On low-end phones their callbacks firing on every
   DOM change stall scrolling/typing. Coalesce each observer's callbacks:
   accumulate records, deliver at most once per 120ms (and never while the
   tab is hidden). Semantics preserved: every record is delivered. */
(function () {
  "use strict";
  if (!window.MutationObserver || window.__cmtPerfGuard) return;
  window.__cmtPerfGuard = true;
  var Native = window.MutationObserver;
  var WAIT = 120;
  function Guarded(cb) {
    var pending = [], timer = null, self = this;
    function flush() {
      timer = null;
      if (!pending.length) return;
      if (document.hidden) { timer = setTimeout(flush, 1000); return; }
      var recs = pending; pending = [];
      try { cb(recs, self); } catch (e) { /* observer errors never break page */ }
    }
    this._native = new Native(function (recs) {
      for (var i = 0; i < recs.length; i++) pending.push(recs[i]);
      if (!timer) timer = setTimeout(flush, WAIT);
    });
    this._flush = flush;
    this._pending = function () { return pending; };
  }
  Guarded.prototype.observe = function (t, o) { this._native.observe(t, o); };
  Guarded.prototype.disconnect = function () { this._native.disconnect(); };
  Guarded.prototype.takeRecords = function () {
    var r = this._native.takeRecords();
    var p = this._pending();
    return p.splice(0, p.length).concat(r);
  };
  window.MutationObserver = Guarded;
})();
