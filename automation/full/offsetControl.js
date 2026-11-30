/* Per-attack opening offset settings. Test-only (injected only in the /test build).
   Defines window.__fxOpenOffsetSettings(), opened by the "Offset settings" button
   in the Opening setup panel. Auto-detects the strategy's attacks grouped by cycle,
   shows one offset input per attack (negative = advance), and saves the strategy
   with per-attack `offset` fields. The engine's normalizeStrategy applies row.offset.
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

  function buildWindow() {
    removePanel(document.getElementById(PANEL_ID));
    var base = getBaseStrategy();
    var p = document.createElement("div");
    p.id = PANEL_ID;
    p.style.cssText = "position:fixed;top:8%;left:8%;width:84%;max-height:80%;overflow:auto;z-index:999999;background:rgba(0,0,0,0.92);color:#eee;font:12px sans-serif;padding:8px;border-radius:4px;";
    var title = document.createElement("div");
    title.textContent = "Per-attack offsets (negative = advance)";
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
          inp.value = Number(at.offset) || 0;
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
      var s = settings();
      var hadCustom = !!(s.openingAutomationStrategy && s.openingAutomationStrategy.trim());
      if (!hadCustom && !anyNonZero) {
        s.openingAutomationStrategy = ""; // back to default
      } else {
        s.openingAutomationStrategy = JSON.stringify(base);
      }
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
