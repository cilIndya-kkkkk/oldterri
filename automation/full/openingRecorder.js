/* Records the ACTUAL opening attack EXECUTION ticks. Test-only (injected only in
   the /test build until confirmed). The old device lags, so the tick the server
   actually executes an attack differs from the strategy's intended one AND from
   the tick the client sends it. The pool method `ae.eu(player, troops, target)` is
   the single place a new attack entry is created / reinforced when the SERVER's
   state applies (the client's sendAttack `bB.iD.iK` only sends the command and
   does not touch the pool), so it fires at the moment the troops actually begin
   attacking the target. We record that tick for the user's player (aE.fV) during
   the opening (tick < 500) to calibrate the per-attack offsets. The offsetControl.js
   window displays window.__fxOpeningRecord. ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  window.__fxOpeningRecord = { list: [] };
  // The attack pool `ae` is created during game setup (after this script runs), and
  // its `eu` method is assigned once in the pool's constructor. We poll for it via
  // the window.ae getter (exposed by injection A) and wrap `eu` the first time we
  // see a pool instance (tracked by reference in `activePool`), so if the pool is
  // recreated on a new game we re-wrap the new instance. We never re-wrap our own
  // wrapper on the same instance. Calls the original, so attacks still resolve.
  var activePool = null;
  (function wrapPool() {
    try {
      var pool = window.ae;
      if (pool && typeof pool.eu === "function" && pool !== activePool) {
        var orig = pool.eu;
        activePool = pool;
        pool.eu = function () {
          try {
            var pid = window.aE && window.aE.fV;
            var t = window.__fxTick;
            if (arguments[0] === pid && typeof t === "number" && t < 500) {
              window.__fxOpeningRecord.list.push({
                tick: t,
                target: arguments[2],
                troops: arguments[1]
              });
            }
          } catch (e) {}
          return orig.apply(this, arguments);
        };
      }
    } catch (e) {}
    setTimeout(wrapPool, 300);
  })();
})();
