/* Per-attack opening offset settings. Test-only (injected only in the /test build).
   Defines window.__fxOpenOffsetSettings(), opened by the "Offset settings" button
   in the Opening setup panel. Auto-detects the strategy's attacks grouped by cycle,
   shows one offset input per attack (negative = advance). Per-attack offset is
   SEPARATE from the global offset: it defaults to the global, and the engine uses
   an attack's explicit offset if set, else the global.

   Migration: when the global offset changes, attacks whose stored offset equals the
   OLD global are updated to the NEW global (so ones "following the global" track it).
   The global at the last offset-apply is stored in settings.openingOffsetsGlobal.
   ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  var PANEL_ID = "fxOffsetPanel";

  function settings() {
    if (typeof window.__fxAutoGetSettings === "function") {
      try { return window.__fxAutoGetSettings() || {}; } catch (e) {}
    }
    return {};
  }
  function persist() {
    if (typeof window.__fxAutoPersist === "function") {
      try { window.__fxAutoPersist(); } catch (e) {}
    }
  }
  function globalOffset() {
    var v = Number(settings().openingAutomationTickOffset);
    return isFinite(v) ? v : 0;
  }
  // The strategy to show: the user's custom one if set, else the default (Gbv5).
  function getBaseStrategy() {
    var s = settings();
    var raw = s.openingAutomationStrategy;
    if (raw && raw.trim()) {
      try { return JSON.parse(raw); } catch (e) { return null; }
    }
    return window.__fxDefaultStrategy || null;
  }
  function removePanel(p) {
    try { if (p && p.parentNode) p.parentNode.removeChild(p); } catch (e) {}
  }

  // If the global offset changed since the offsets were applied, migrate any
  // attack whose explicit offset equals the old global up to the new global.
  function migrate(s) {
    var newGlobal = globalOffset();
    var oldGlobal = Number(s.openingOffsetsGlobal);
    if (!isFinite(oldGlobal) || oldGlobal === newGlobal) return;
    var base = getBaseStrategy();
    if (!base || !base.attacks) { s.openingOffsetsGlobal = newGlobal; return; }
    var changed = false;
    for (var i = 0; i < base.attacks.length; i++) {
      var a = base.attacks[i];
      if (a.offset !== undefined && Number(a.offset) === oldGlobal) {
        a.offset = newGlobal;
        changed = true;
      }
    }
    if (changed) {
      var raw = settings().openingAutomationStrategy;
      if (raw && raw.trim()) {
        settings().openingAutomationStrategy = JSON.stringify(base);
      }
    }
    s.openingOffsetsGlobal = newGlobal;
  }

  function buildWindow() {
    removePanel(document.getElementById(PANEL_ID));
    var s = settings();
    migrate(s);
    persist();
    var newGlobal = globalOffset();
    var base = getBaseStrategy();

    var p = document.createElement("div");
    p.id = PANEL_ID;
    p.style.cssText = "position:fixed;top:8%;left:8%;width:84%;max-height:80%;overflow:auto;z-index:999999;background:rgba(0,0,0,0.92);color:#eee;font:12px sans-serif;padding:8px;border-radius:4px;";
    var title = document.createElement("div");
    title.textContent = "Per-attack offsets (negative = advance). Global = " + newGlobal;
    title.style.cssText = "font-weight:bold;margin-bottom:4px;color:#9cf;";
    p.appendChild(title);

    var inputs = [];
    if (base && base.attacks && base.attacks.length) {
      var byCycle = {};
      var order = [];
      for (var i = 0; i < base.attacks.length; i++) {
        var a = base.attacks[i];
        var c = a.cycle;
        if (!byCycle[c]) { byCycle[c] = []; order.push(c); }
        byCycle[c].push(a);
      }
      order.sort(function (x, y) { return x - y; });
      for (var ci = 0; ci < order.length; ci++) {
        var cyc = order[ci];
        var atts = byCycle[cyc];
        var cycHead = document.createElement("div");
        cycHead.textContent = "Cycle " + cyc;
        cycHead.style.cssText = "font-weight:bold;margin:8px 0 2px;color:#fff;";
        p.appendChild(cycHead);
        for (var ai = 0; ai < atts.length; ai++) {
          var at = atts[ai];
          var row = document.createElement("div");
          row.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:1px 0;";
          var lab = document.createElement("span");
          lab.textContent = "t=" + at.exactTick + "  p=" + at.percent + "%";
          lab.style.cssText = "flex:1;";
          var inp = document.createElement("input");
          inp.type = "number";
          inp.step = "0.1";
          inp.value = (at.offset !== undefined) ? Number(at.offset) : newGlobal;
          inp.style.cssText = "width:72px;box-sizing:border-box;";
          inputs.push(inp);
          row.appendChild(lab);
          row.appendChild(inp);
          p.appendChild(row);
        }
      }
    } else {
      var none = document.createElement("div");
      none.textContent = "(no attacks in strategy)";
      p.appendChild(none);
    }

    // Actual recorded opening attacks (diagnostic reference for offset calibration).
    // Always rendered so the recorder's state is visible; shows a note when empty.
    var rec = window.__fxOpeningRecord && window.__fxOpeningRecord.list;
    var recHead = document.createElement("div");
    recHead.textContent = "Actual attacks (recorded):";
    recHead.style.cssText = "font-weight:bold;margin:10px 0 2px;color:#fc9;";
    p.appendChild(recHead);
    if (rec && rec.length) {
      var recCount = document.createElement("div");
      recCount.textContent = "recorded " + rec.length + " executions (first 5 cycles, tick<500); sent=" + (window.__fxOpeningRecord && window.__fxOpeningRecord.sent ? window.__fxOpeningRecord.sent.length : 0);
      recCount.style.cssText = "color:#fc9;";
      p.appendChild(recCount);
      for (var ri = 0; ri < rec.length; ri++) {
        var r = rec[ri];
        var lagTxt = (typeof r.lag === "number") ? ("lag=+" + r.lag) : "(no send)";
        var rdiv = document.createElement("div");
        rdiv.textContent = "exec=" + r.exec + "  send=" + r.send + "  " + lagTxt + "  target=" + r.target;
        rdiv.style.cssText = "color:#fc9;";
        p.appendChild(rdiv);
      }
    } else {
      var recEmpty = document.createElement("div");
      recEmpty.textContent = "(none yet — play an opening and reopen this window; recorder pairs engine send ticks with attack-pool executions)";
      recEmpty.style.cssText = "color:#c96;";
      p.appendChild(recEmpty);
    }

    var applyBtn = document.createElement("button");
    applyBtn.textContent = "Apply";
    applyBtn.style.cssText = "margin:8px 6px 0 0;padding:3px 10px;";
    applyBtn.onclick = function () {
      if (!base || !base.attacks || !base.attacks.length) { removePanel(p); return; }
      var anyNonZero = false;
      for (var i = 0; i < base.attacks.length; i++) {
        var v = Number(inputs[i].value) || 0;
        base.attacks[i].offset = v;
        if (v !== 0) anyNonZero = true;
      }
      var hadCustom = !!(settings().openingAutomationStrategy && settings().openingAutomationStrategy.trim());
      if (!hadCustom && !anyNonZero) {
        settings().openingAutomationStrategy = ""; // back to default
      } else {
        settings().openingAutomationStrategy = JSON.stringify(base);
      }
      settings().openingOffsetsGlobal = globalOffset();
      persist();
      try { alert("Offsets applied (applies next game)"); } catch (e) {}
      removePanel(p);
    };
    var closeBtn = document.createElement("button");
    closeBtn.textContent = "Close";
    closeBtn.style.cssText = "padding:3px 10px;";
    closeBtn.onclick = function () { removePanel(p); };
    p.appendChild(applyBtn);
    p.appendChild(closeBtn);
    document.body.appendChild(p);
  }

  window.__fxOpenOffsetSettings = function () {
    buildWindow();
  };
})();
