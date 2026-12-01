/* Records the ACTUAL opening attack ticks. Test-only (injected only in the /test
   build until confirmed). The old device lags, so the real send tick differs from
   the strategy's intended one; this records (tick, percent) for each attack that
   actually fires during the first 5 cycles (tick < 500), so the user can calibrate
   the per-attack offsets. The offsetControl.js window displays window.__fxOpeningRecord.
   ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  window.__fxOpeningRecord = { list: [] };
  // The engine's `attack` starts as an empty stub and the real implementation is
  // assigned later by injection A (`__fx.openingAutomation.attack = () => attackFreeLand()`)
  // during game init. A one-shot wrap would only catch the stub. So we poll and
  // re-wrap whenever the current `attack` differs from the wrapper we installed
  // (tracked by reference in `active`). `active` compares against the function we
  // put in place, so once injection A swaps in the real method we pick it up, and
  // we never re-wrap our own wrapper. Calls the original, so attacks still fire.
  var active = null;
  (function wrapAttack() {
    try {
      var oa = window.__fx && window.__fx.openingAutomation;
      var cur = oa && typeof oa.attack === "function" ? oa.attack : null;
      if (cur && cur !== active) {
        var orig = cur;
        var wrapper = function () {
          var t = window.__fxTick;
          var p = 0;
          try { p = window.__fx.keybindFunctions.getAttackPercentage() || 0; } catch (e) {}
          if (typeof t === "number" && t < 500) {
            try { window.__fxOpeningRecord.list.push({ tick: t, percent: p }); } catch (e) {}
          }
          return orig.apply(this, arguments);
        };
        active = wrapper;
        oa.attack = wrapper;
      }
    } catch (e) {}
    setTimeout(wrapAttack, 500);
  })();
})();
