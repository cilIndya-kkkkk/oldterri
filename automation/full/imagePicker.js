/* Hakula custom-image picker. Test-only (injected only in the /test build).
   A small movable floating box that appears when the hakula button shows the
   controls. Tapping it opens a local-image picker, resizes the chosen image to a
   small square via canvas (iOS 12: WebP unsupported, so we output PNG), sets it as
   the hakula button's background, and persists it in localStorage. ES5 (iOS 12). */
(function () {
  if (typeof window === "undefined") return;
  var BOX_ID = "fxImgPicker";
  var IMG_KEY = "fx_hide_img";
  var POS_KEY = "fx_imgpicker_pos";
  var box = null;
  var fileInput = null;
  var bpos = null;

  function loadPersisted() {
    try {
      var d = window.localStorage.getItem(IMG_KEY);
      if (d) {
        var btn = document.getElementById("fxHideBtn");
        if (btn) btn.style.backgroundImage = "url('" + d + "')";
      }
    } catch (e) {}
  }
  function handleFile(files) {
    if (!files || !files.length) return;
    var file = files[0];
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        try {
          var size = 128;
          var canvas = document.createElement("canvas");
          canvas.width = size; canvas.height = size;
          var ctx = canvas.getContext("2d");
          var s = Math.min(img.width, img.height);
          var sx = (img.width - s) / 2, sy = (img.height - s) / 2;
          ctx.drawImage(img, sx, sy, s, s, 0, 0, size, size);
          var dataUrl = canvas.toDataURL("image/png");
          var btn = document.getElementById("fxHideBtn");
          if (btn) btn.style.backgroundImage = "url('" + dataUrl + "')";
          try { window.localStorage.setItem(IMG_KEY, dataUrl); } catch (err) {}
        } catch (err) {}
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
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

  function build() {
    if (document.getElementById(BOX_ID)) return;
    var b = document.createElement("div");
    b.id = BOX_ID;
    b.textContent = "换图";
    b.style.cssText = "position:fixed;padding:5px 10px;border-radius:4px;background:rgba(0,0,0,0.7);color:#fff;font:12px sans-serif;z-index:999999;cursor:pointer;-webkit-touch-callout:none;";
    b.onclick = function () {
      if (b.__moved) { b.__moved = false; return; }
      if (!fileInput) {
        fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.cssText = "position:fixed;left:-9999px;top:0;";
        fileInput.onchange = function () { handleFile(fileInput.files); };
        document.body.appendChild(fileInput);
      }
      fileInput.click();
    };
    document.body.appendChild(b);
    if (!bpos) loadPos();
    if (!bpos) bpos = { x: 8, y: 60 };
    applyPos(b, bpos);
    makeDraggable(b);
    box = b;
    return b;
  }
  function applyVisibility() {
    var hidden = (typeof window.__fxControlsHidden === "function") ? window.__fxControlsHidden() : false;
    if (box) box.style.display = hidden ? "none" : "";
  }
  function attach() {
    try {
      if (document.body) {
        if (!document.getElementById(BOX_ID)) build();
        applyVisibility();
      }
    } catch (e) {}
  }
  loadPersisted();
  attach();
  setInterval(attach, 500);
})();
