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
  // exec-list holds paired (send, exec) attack executions; sent-list records every
  // engine send tick (tick<500) so a missing exec is not silently dropped.
  window.__fxOpeningRecord = { list: [], sent: [] };
  // Send hook: the engine's `attack` is assigned by injection A during game init.
  // We poll and re-wrap whenever the current `attack` differs from the wrapper we
  // installed (`activeAttack`), so we never wrap our own wrapper and we pick up a
  // fresh assignment. Each send pushes the current tick to the pending queue.
  // Exec hook: the attack pool `ae` (created during game setup) and its `eu` method
  // (assigned once in the pool constructor). We poll via the window.ae getter and
  // wrap `eu` the first time we see a pool instance (`activePool`), re-wrapping if
  // the pool is recreated. When the player's attack executes we pair it with the
  // oldest pending send and record exec/send/lag. Calls the originals.
  var activeAttack = null;
  var activePool = null;
  var pendingSends = [];
  (function wrap() {
    try {
      var oa = window.__fx && window.__fx.openingAutomation;
      var atk = oa && typeof oa.attack === "function" ? oa.attack : null;
      if (atk && atk !== activeAttack) {
        var origAtk = atk;
        activeAttack = function () {
          var t = window.__fxTick;
          if (typeof t === "number" && t < 500) {
            try { pendingSends.push(t); window.__fxOpeningRecord.sent.push(t); } catch (e) {}
          }
          return origAtk.apply(this, arguments);
        };
        oa.attack = activeAttack;
      }
      var pool = window.ae;
      if (pool && typeof pool.eu === "function" && pool !== activePool) {
        var origEu = pool.eu;
        activePool = pool;
        pool.eu = function () {
          try {
            var pid = window.aE && window.aE.fV;
            var t = window.__fxTick;
            if (arguments[0] === pid && typeof t === "number" && t < 500) {
              var sendT = pendingSends.length ? pendingSends.shift() : null;
              window.__fxOpeningRecord.list.push({
                exec: t,
                send: sendT,
                lag: (typeof sendT === "number") ? (t - sendT) : null,
                target: arguments[2],
                troops: arguments[1]
              });
            }
          } catch (e) {}
          return origEu.apply(this, arguments);
        };
      }
    } catch (e) {}
    setTimeout(wrap, 300);
  })();
})();
