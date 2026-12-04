/* Hakula round toggle. A small circular button (hakula.png) that hides/shows the
   Farm/Opening/Inf control block (fxAutoControls), the Opening setup button
   (fxOpeningSetupBtn) and the tick display (fxTickDisplay). It does NOT hide
   itself. Draggable + position persisted (touch events; iOS 12 has no Pointer
   Events). ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  var BTN_ID = "fxHideBtn";
  var POS_KEY = "fx_hide_pos";
  var hidden = false;
  var bpos = null;

  // Expose the hidden state so the (test-only) image picker can show/hide with it.
  window.__fxControlsHidden = function () { return hidden; };

  function controls() {
    var list = [];
    var c = document.getElementById("fxAutoControls");
    if (c) list.push(c);
    var o = document.getElementById("fxOpeningSetupBtn");
    if (o) list.push(o);
    var t = document.getElementById("fxTickDisplay");
    if (t) list.push(t);
    return list;
  }
  function applyHidden() {
    var list = controls();
    for (var i = 0; i < list.length; i++) {
      try { list[i].style.display = hidden ? "none" : ""; } catch (e) {}
    }
  }

  function loadPos() {
    try {
      var raw = window.localStorage.getItem(POS_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (typeof p.x === "number" && typeof p.y === "number") bpos = { x: p.x, y: p.y };
      }
    } catch (e) {}
  }
  function savePos() {
    try { window.localStorage.setItem(POS_KEY, JSON.stringify(bpos)); } catch (e) {}
  }
  function applyPos(el, p) {
    el.style.left = p.x + "px";
    el.style.top = p.y + "px";
    el.style.right = "auto";
    el.style.bottom = "auto";
  }

  function build() {
    var b = document.createElement("div");
    b.id = BTN_ID;
    b.style.cssText = "position:fixed;width:44px;height:44px;border-radius:50%;z-index:999999;background-image:url('hakula.png');background-size:cover;background-position:center;border:2px solid rgba(255,255,255,0.6);box-sizing:border-box;cursor:pointer;-webkit-touch-callout:none;";
    b.onclick = function () {
      if (b.__moved) { b.__moved = false; return; }
      hidden = !hidden;
      applyHidden();
    };
    document.body.appendChild(b);

    if (!bpos) loadPos();
    if (!bpos) bpos = { x: Math.max(8, (window.innerWidth || 700) - 56), y: 8 };
    applyPos(b, bpos);
    makeDraggable(b);
    return b;
  }

  function makeDraggable(b) {
    var startX = 0, startY = 0, startPos = null, dragging = false;
    b.addEventListener("touchstart", function (e) {
      if (!e.touches || !e.touches[0]) return;
      var t = e.touches[0];
      startX = t.clientX; startY = t.clientY;
      startPos = bpos ? { x: bpos.x, y: bpos.y } : null;
      dragging = false;
      b.__moved = false;
    }, { passive: true });
    b.addEventListener("touchmove", function (e) {
      if (!e.touches || !e.touches[0]) return;
      var t = e.touches[0];
      var dx = t.clientX - startX, dy = t.clientY - startY;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragging = true;
      if (dragging) {
        var p = startPos ? { x: startPos.x + dx, y: startPos.y + dy } : { x: t.clientX, y: t.clientY };
        bpos = {
          x: Math.max(0, Math.min((window.innerWidth || 700) - b.offsetWidth - 4, p.x)),
          y: Math.max(0, Math.min((window.innerHeight || 600) - b.offsetHeight - 4, p.y))
        };
        applyPos(b, bpos);
        b.__moved = true;
        e.preventDefault();
      }
    }, { passive: false });
    b.addEventListener("touchend", function () {
      if (dragging) { savePos(); dragging = false; }
    }, { passive: true });
  }

  function attach() {
    try {
      if (document.body) {
        if (!document.getElementById(BTN_ID)) build();
        applyHidden();
      }
    } catch (e) {}
  }
  attach();
  setInterval(attach, 500);
})();
