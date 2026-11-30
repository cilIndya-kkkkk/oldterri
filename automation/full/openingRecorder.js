/* Records the ACTUAL opening attack ticks. Test-only (injected only in the /test
   build until confirmed). The old device lags, so the real send tick differs from
   the strategy's intended one; this records (tick, percent) for each attack that
   actually fires during the first 5 cycles (tick < 500), so the user can calibrate
   the per-attack offsets. The offsetControl.js window displays window.__fxOpeningRecord.
   ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  window.__fxOpeningRecord = { list: [] };
  // Wrap the engine's free-land attack method lazily (it's defined by injection A
  // during game init, after this script runs). Calls the original, so attacks still fire.
  (function wrapAttack() {
    try {
      var oa = window.__fx && window.__fx.openingAutomation;
      if (oa && typeof oa.attack === "function" && !oa.__recWrapped) {
        var orig = oa.attack;
        oa.__recWrapped = true;
        oa.attack = function () {
          var t = window.__fxTick;
          var p = 0;
          try { p = window.__fx.keybindFunctions.getAttackPercentage() || 0; } catch (e) {}
          if (typeof t === "number" && t < 500) {
            try { window.__fxOpeningRecord.list.push({ tick: t, percent: p }); } catch (e) {}
          }
          return orig.apply(this, arguments);
        };
      }
    } catch (e) {}
    setTimeout(wrapAttack, 500);
  })();
})();
