/* Per-attack opening offset settings + saved offset patterns. Defines
   window.__fxOpenOffsetSettings(), opened by the "Offset settings" button in the
   Opening setup panel. Auto-detects the strategy's attacks grouped by cycle,
   shows one offset input per attack (negative = advance) and the base/global
   tick offset. Patterns let the user save several offset sets (base + per-attack)
   under names and switch between them for different situations.

   Per-attack offset is SEPARATE from the global offset: it defaults to the global,
   and the engine uses an attack's explicit offset if set, else the global.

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
  function loadPatterns() {
    try {
      var raw = settings().openingOffsetPatterns;
      return (raw && raw.trim()) ? (JSON.parse(raw) || {}) : {};
    } catch (e) { return {}; }
  }
  function savePatterns(pats) {
    settings().openingOffsetPatterns = JSON.stringify(pats);
    persist();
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
    title.textContent = "Opening offset patterns (negative = advance)";
    title.style.cssText = "font-weight:bold;margin-bottom:4px;color:#9cf;";
    p.appendChild(title);

    // --- Base / global offset (the basic amount) ---
    var glRow = document.createElement("div");
    glRow.style.cssText = "display:flex;align-items:center;gap:6px;margin:6px 0;";
    var glL = document.createElement("span");
    glL.textContent = "Base tick offset (per cycle):";
    var globalInp = document.createElement("input");
    globalInp.type = "number";
    globalInp.step = "0.1";
    globalInp.value = newGlobal;
    globalInp.style.cssText = "width:72px;box-sizing:border-box;";
    glRow.appendChild(glL);
    glRow.appendChild(globalInp);
    p.appendChild(glRow);

    // --- Saved patterns ---
    var patL = document.createElement("div");
    patL.textContent = "Saved offset patterns:";
    patL.style.cssText = "font-weight:bold;margin-top:8px;color:#9cf;";
    p.appendChild(patL);
    var patternSel = document.createElement("select");
    patternSel.style.cssText = "width:100%;box-sizing:border-box;margin:2px 0;";
    var nameInp = document.createElement("input");
    nameInp.type = "text";
    nameInp.placeholder = "pattern name";
    nameInp.style.cssText = "width:100%;box-sizing:border-box;margin:2px 0;";
    function refreshPatternSel() {
      var pats = loadPatterns();
      while (patternSel.firstChild) patternSel.removeChild(patternSel.firstChild);
      var ph = document.createElement("option");
      ph.value = "";
      ph.textContent = "-- current settings --";
      patternSel.appendChild(ph);
      for (var k in pats) {
        var o = document.createElement("option");
        o.value = k;
        o.textContent = k;
        patternSel.appendChild(o);
      }
    }
    refreshPatternSel();
    p.appendChild(patternSel);
    p.appendChild(nameInp);

    var patBtns = document.createElement("div");
    patBtns.style.cssText = "margin:2px 0 6px;";
    var loadBtn = document.createElement("button");
    loadBtn.textContent = "Load";
    loadBtn.style.cssText = "margin-right:4px;padding:3px 8px;";
    var saveBtn = document.createElement("button");
    saveBtn.textContent = "Save as";
    saveBtn.style.cssText = "margin-right:4px;padding:3px 8px;";
    var delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.style.cssText = "padding:3px 8px;";
    patBtns.appendChild(loadBtn);
    patBtns.appendChild(saveBtn);
    patBtns.appendChild(delBtn);
    p.appendChild(patBtns);

    // --- Per-attack offsets ---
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

    function currentOffsets() {
      var arr = [];
      for (var i = 0; i < inputs.length; i++) arr.push(Number(inputs[i].value) || 0);
      return arr;
    }
    function applyOffsetsToInputs(global, offsets) {
      globalInp.value = global;
      for (var i = 0; i < inputs.length; i++) {
        inputs[i].value = (i < offsets.length) ? offsets[i] : global;
      }
    }

    loadBtn.onclick = function () {
      var name = patternSel.value;
      var pats = loadPatterns();
      if (!name || !pats[name]) { try { alert("Choose a saved pattern first"); } catch (e) {} return; }
      applyOffsetsToInputs(Number(pats[name].global) || 0, pats[name].offsets || []);
      try { alert("Loaded '" + name + "' — press Apply to activate"); } catch (e) {}
    };
    saveBtn.onclick = function () {
      var name = nameInp.value.replace(/^\s+|\s+$/g, "");
      if (!name) { try { alert("Enter a pattern name"); } catch (e) {} return; }
      var pats = loadPatterns();
      pats[name] = { global: Number(globalInp.value) || 0, offsets: currentOffsets() };
      savePatterns(pats);
      refreshPatternSel();
      patternSel.value = name;
      try { alert("Saved pattern '" + name + "'"); } catch (e) {}
    };
    delBtn.onclick = function () {
      var name = patternSel.value;
      if (!name) { try { alert("Choose a pattern to delete"); } catch (e) {} return; }
      var pats = loadPatterns();
      delete pats[name];
      savePatterns(pats);
      refreshPatternSel();
      nameInp.value = "";
    };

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
      settings().openingAutomationTickOffset = Number(globalInp.value) || 0;
      settings().openingOffsetsGlobal = Number(globalInp.value) || 0;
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
