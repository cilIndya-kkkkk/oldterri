/* iOS 12 performance optimizations — TEST BUILD ONLY.
   Injected right after injectionA inside `function dN`, so it overrides the three
   heavy bot-target finders with behavior-equivalent versions that:
     1) reuse ONE plain object for `seen` dedup instead of allocating a new Set on
        every call (Set has/add are slow on iOS 12 Safari);
     2) collapse findSimpleBestBotAttackTarget's two full player scans into one,
        so __fxCanAttack is called once per id instead of twice per scan.
   Logic/thresholds are preserved exactly; only redundant work is removed.
   ES5 (iOS 12). */
(function () {
  var oa = window.__fx && window.__fx.openingAutomation;
  if (!oa) return;
  var seen = {};
  function clearSeen() { for (var k in seen) delete seen[k]; }

  oa.findBorderBotAttackTarget = function () {
    var player = aE.fV;
    var borderTiles = ah.hR == null ? void 0 : ah.hR[player];
    if (!borderTiles || !borderTiles.length) return -1;
    var offsets = __fxAd == null ? void 0 : __fxAd.fn;
    if (!offsets || typeof __fxAd.hL !== "function" || typeof __fxAd.fd !== "function") return -1;
    var humans = aE.l9;
    var maxPlayers = aE.a19 || 512;
    var recentTargets = oa.autoAttackRecentTargets;
    var lastTick = oa.lastTick;
    clearSeen();
    var bestId = -1;
    var bestLand = -1;
    for (var i2 = borderTiles.length - 1; i2 >= 0; i2--) {
      var tile = borderTiles[i2];
      for (var d = 0; d < 4; d++) {
        var neighbor = tile + offsets[d];
        if (!__fxAd.hL(neighbor)) continue;
        var owner = __fxAd.fd(neighbor);
        if (owner < __fxTargetStart(humans) || owner >= maxPlayers || owner === player || seen[owner] === 1) continue;
        seen[owner] = 1;
        if (recentTargets != null && recentTargets.has(owner) && lastTick - recentTargets.get(owner) < 30) continue;
        var land = ah.hZ[owner] || 0;
        if (land <= bestLand) continue;
        var troops = ah.hn[owner] || 0;
        var density = land > 0 ? troops / (land * 150) * 100 : Infinity;
        if (!isFinite(density) || density > 0.2) continue;
        bestId = owner;
        bestLand = land;
      }
    }
    return bestId;
  };

  oa.findV20ReserveBotAttackTarget = function (tick, attackPercent) {
    var player = aE.fV;
    var borderTiles = ah.hR == null ? void 0 : ah.hR[player];
    if (!borderTiles || !borderTiles.length) return -1;
    var offsets = __fxAd == null ? void 0 : __fxAd.fn;
    if (!offsets || typeof __fxAd.hL !== "function" || typeof __fxAd.fd !== "function") return -1;
    var humans = Number(aE.l9);
    var maxPlayers = aE.a19 || 512;
    if (!isFinite(humans) || humans < 1) return -1;
    var ownTroops = ah.hn[player] || 0;
    var ownLand = ah.hZ[player] || 0;
    if (ownTroops <= 0 || ownLand <= 0) return -1;
    var recentTargets = oa.autoAttackRecentTargets;
    var activeTargets = oa.automatedBotAttacks;
    var cycle = Math.floor(tick / 100);
    var breakeven = { 9: 1.84, 10: 2.01, 11: 2.16, 12: 2.25, 13: 2.27, 14: 2.18, 15: 1.95, 16: 1.56, 17: 1.88 };
    var maxCostPerLand = (breakeven[cycle] || 1.8) * 2;
    if (ownTroops > ownLand * 70) maxCostPerLand = Math.max(maxCostPerLand, 6);
    var minLand = Math.max(300, Math.floor(ownLand * 5e-3));
    var sendTroops = ownTroops * Math.max(0, Math.min(0.11, Number(attackPercent) || 0));
    if (sendTroops < 200) return -1;
    clearSeen();
    var bestId = -1;
    var bestScore = -1;
    for (var i2 = borderTiles.length - 1; i2 >= 0; i2--) {
      var tile = borderTiles[i2];
      for (var d = 0; d < 4; d++) {
        var neighbor = tile + offsets[d];
        if (!__fxAd.hL(neighbor)) continue;
        var id = __fxAd.fd(neighbor);
        if (id < __fxTargetStart(humans) || id >= maxPlayers || id === player || seen[id] === 1) continue;
        seen[id] = 1;
        if (!__fxCanAttack(player, id) || !__fxBorders(id, player)) continue;
        if (activeTargets != null && activeTargets.has(id)) continue;
        if (recentTargets != null && recentTargets.has(id) && tick - recentTargets.get(id) < 20) continue;
        var land = ah.hZ[id] || 0;
        if (land < minLand) continue;
        var troops = ah.hn[id] || 0;
        var density = troops / Math.max(1, land);
        var costPerLand = 2 * (1 + 1.6 * density);
        if (!isFinite(costPerLand) || costPerLand > maxCostPerLand) continue;
        var killCost = costPerLand * land / (253 / 256);
        var expectedLand = Math.min(sendTroops, killCost) / Math.max(2, costPerLand);
        var completionRatio = Math.min(1, sendTroops / Math.max(1, killCost));
        var efficiencyMultiplier = Math.pow(2 / Math.max(2, costPerLand), 0.7);
        var score = expectedLand * efficiencyMultiplier * (0.7 + completionRatio * 0.3);
        if (score > bestScore) {
          bestId = id;
          bestScore = score;
        }
      }
    }
    return bestId;
  };

  oa.findSimpleBestBotAttackTarget = function (tick) {
    var playerId = aE.fV;
    var humans = Number(aE.l9);
    var maxPlayers = aE.a19 || 512;
    if (!isFinite(humans) || humans < 1) return -1;
    var recentTargets = oa.autoAttackRecentTargets;
    var best = -1;
    var bestScore = -1;
    var fallback = -1;
    var fallbackScore = -1;
    for (var id = __fxTargetStart(humans); id < maxPlayers; id++) {
      if (id === playerId) continue;
      var land = ah.hZ[id];
      if (!land || land <= 0) continue;
      if (!__fxCanAttack(playerId, id)) continue;
      var rec = (recentTargets != null && recentTargets.has(id)) ? recentTargets.get(id) : -Infinity;
      var troops = ah.hn[id];
      var density = land > 0 ? troops / (land * 150) * 100 : Infinity;
      if (tick - rec >= 40 && isFinite(density) && density <= 0.45) {
        var score = Math.pow(land, 1.35) / Math.sqrt(Math.max(density, 0.03));
        if (score > bestScore) { best = id; bestScore = score; }
      }
      if (tick - rec >= 15 && isFinite(density)) {
        var fbScore = Math.pow(land, 1.2) / Math.sqrt(Math.max(density, 0.03));
        if (fbScore > fallbackScore) { fallback = id; fallbackScore = fbScore; }
      }
    }
    return best >= 0 ? best : fallback;
  };
})();
