/* Game tick display: show the current tick in a small overlay at the top-right
   whenever the game script is running (both live games and replays). Tick source
   is window.__fxTick (the injection-B hook mirroring a4N.an9). It follows the
   hakula toggle via window.__fxControlsHidden(), like the image picker does, so
   hiding the controls also hides the tick. ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  var el = null;
  function applyVisibility() {
    if (!el) return;
    var hidden = (typeof window.__fxControlsHidden === "function") ? window.__fxControlsHidden() : false;
    el.style.display = hidden ? "none" : "";
  }
  setInterval(function () {
    if (typeof window.__fxTick !== "number") {
      if (el && el.parentNode) { try { el.parentNode.removeChild(el); } catch (e) {} }
      return;
    }
    // The game deletes body DIVs, so re-attach the overlay whenever it goes away.
    if (!el || !el.parentNode) {
      el = document.createElement("div");
      el.id = "fxTickDisplay";
      el.style.cssText = "position:fixed;top:4px;right:4px;z-index:999998;background:rgba(0,0,0,0.6);color:#fff;font:14px monospace;padding:2px 6px;border-radius:3px;pointer-events:none;";
      try { document.body.appendChild(el); } catch (e) {}
    }
    if (el) {
      el.textContent = "t=" + window.__fxTick;
      applyVisibility();
    }
  }, 200);
})();
