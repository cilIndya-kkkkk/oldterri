/* Replay tick display: while watching a replay (aE.hu), show the current tick
   in a small overlay at the top-right. The tick source is window.__fxTick (the
   injection-B hook mirrors a4N.an9, which advances via anG.eq -> anN -> nP ->
   bi.eq during replay). Test-only so it can be used alongside openingRecorder's
   calibration data. ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  var el = null;
  function inReplay() {
    try { return !!(window.aE && window.aE.hu); } catch (e) { return false; }
  }
  setInterval(function () {
    if (!inReplay()) {
      if (el && el.parentNode) { try { el.parentNode.removeChild(el); } catch (e) {} }
      return;
    }
    // The game deletes body DIVs, so re-attach the overlay whenever it goes away.
    if (!el || !el.parentNode) {
      el = document.createElement("div");
      el.id = "fxReplayTick";
      el.style.cssText = "position:fixed;top:4px;right:4px;z-index:999998;background:rgba(0,0,0,0.6);color:#fff;font:14px monospace;padding:2px 6px;border-radius:3px;pointer-events:none;";
      try { document.body.appendChild(el); } catch (e) {}
    }
    if (el) {
      var t = window.__fxTick;
      el.textContent = "t=" + (typeof t === "number" ? t : 0);
    }
  }, 200);
})();
