#!/usr/bin/env node
// oldterri build: applies a minimal text patch to the original Territorial.io
// game script and writes a single deployable JS. No dependencies, lightweight
// enough for old devices (iOS 12).
import fs from 'fs';
import path from 'path';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const gamePath = path.join(__dirname, 'game', 'latest.js');

// Test mode: OLDTERRI_TEST=1 builds the in-development features to docs/test/
// (served at /oldterri/test) so risky changes can be tested without touching the
// stable /oldterri deployment.
const isTest = process.env.OLDTERRI_TEST === "1";
const outDir = isTest ? path.join(__dirname, 'docs', 'test') : path.join(__dirname, 'docs');

const script = fs.readFileSync(gamePath, 'utf8');

// Full automation (port of goodclient's openingAutomation engine). These two
// artifacts are pre-built to ES5 (iOS 12 compatible) by automation/full/build:
//   - engine.js: the bundled engine (window.__fx.openingAutomation + deps),
//     injected BEFORE the game IIFE.
//   - injectionA.js: the in-game raw-method bindings, injected at `function dN`.
// A third tiny block (windowAEGetter) exposes the game object so the engine's
// getVar("gameState") -> window.aE.a3z works despite the IIFE not being stripped.
const engineBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'engine.js'), 'utf8');
const injectionA = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'injectionA.js'), 'utf8');
const controlBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'control.js'), 'utf8');
const openingControlBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'openingControl.js'), 'utf8');
const hideToggleBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'hideToggle.js'), 'utf8');
const offsetControlBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'offsetControl.js'), 'utf8');
const imagePickerBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'imagePicker.js'), 'utf8');
const openingRecorderBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'openingRecorder.js'), 'utf8');
const tickDisplayBundle = fs.readFileSync(path.join(__dirname, 'automation', 'full', 'tickDisplay.js'), 'utf8');
// Test-only perf overrides for the three heavy bot-target finders (stable uses
// the original injectionA implementations unchanged).
const optimizeBundle = isTest ? fs.readFileSync(path.join(__dirname, 'automation', 'full', 'optimize.js'), 'utf8') : "";

// Researched opening strategies from ~/ttresearch/opening/data/best/*.json.
// Their `attacks` are arrays [cycle, exactTick, percent]; the engine needs
// objects {cycle, exactTick, percent}. Convert and embed as window.__fxOpeningStrategies.
// Only strategies for land >= 2500 are kept (user preference for longer games).
const strategiesDir = '/data/data/com.termux/files/home/ttresearch/opening/data/best';
const MIN_OPENING_LAND = 2500;
let strategiesData = 'window.__fxOpeningStrategies={};';
try {
  const files = fs.readdirSync(strategiesDir).filter((f) => /^best-.*\.json$/.test(f)).sort();
  const obj = {};
  let skipped = 0;
  for (const f of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(strategiesDir, f), 'utf8'));
    if (!raw || !raw.strategy) continue;
    if (Number(raw.land) < MIN_OPENING_LAND) { skipped++; continue; }
    const strat = raw.strategy;
    if (strat.attacks) {
      strat.attacks = strat.attacks.map((a) => ({ cycle: Number(a[0]), exactTick: Number(a[1]), percent: Number(a[2]) }));
    }
    obj[f.replace('.json', '')] = strat;
  }
  strategiesData = 'window.__fxOpeningStrategies=' + JSON.stringify(obj) + ';';
  console.log('embedded ' + Object.keys(obj).length + ' researched strategies (>= ' + MIN_OPENING_LAND + ' land, skipped ' + skipped + ')');
} catch (e) {
  console.warn('no researched strategies available (' + e.message + ')');
}
// The default opening strategy (Gbv5) — same as the engine's built-in default.
// Exposed so the per-attack offset UI can initialize from it (the engine's own
// cachedDefaultStrategy is not otherwise reachable from the UI).
const defaultStrategyData = 'window.__fxDefaultStrategy=' + JSON.stringify({
  name: "Gbv5 opening",
  endTick: 508,
  stopAt: [100, 100, 100, 100, 100],
  attacks: [
    { cycle: 1, keybinds: "", exactTick: 7.0, percent: 20.8008 },
    { cycle: 1, keybinds: "", exactTick: 9.1, percent: 17.8711, targetLand: 144, targetTroops: 799 },
    { cycle: 2, keybinds: "", exactTick: 6.1, percent: 16.5039 },
    { cycle: 2, keybinds: "", exactTick: 7.5, percent: 18.75 },
    { cycle: 2, keybinds: "", exactTick: 8.2, percent: 39.9414 },
    { cycle: 2, keybinds: "", exactTick: 9.6, percent: 24.2188, targetLand: 544, targetTroops: 1043 },
    { cycle: 3, keybinds: "", exactTick: 6.6, percent: 0.0977 },
    { cycle: 3, keybinds: "", exactTick: 7.3, percent: 22.3633 },
    { cycle: 3, keybinds: "", exactTick: 8.0, percent: 52.7344 },
    { cycle: 3, keybinds: "", exactTick: 9.4, percent: 30.1758, targetLand: 1104, targetTroops: 1650 },
    { cycle: 4, keybinds: "", exactTick: 6.4, percent: 0.0977 },
    { cycle: 4, keybinds: "", exactTick: 7.1, percent: 47.2656 },
    { cycle: 4, keybinds: "", exactTick: 8.5, percent: 36.1328 },
    { cycle: 4, keybinds: "", exactTick: 9.2, percent: 88.3789, targetLand: 2244, targetTroops: 2474 },
    { cycle: 5, keybinds: "", exactTick: 6.2, percent: 28.7109 },
    { cycle: 5, keybinds: "", exactTick: 7.6, percent: 23.9258 },
    { cycle: 5, keybinds: "", exactTick: 8.3, percent: 31.8359 },
    { cycle: 5, keybinds: "", exactTick: 9.0, percent: 71.7773, targetLand: 3784, targetTroops: 4361 }
  ]
}) + ';';

// The per-attack offset feature + hakula custom-image picker. Confirmed working on
// the old device and shipped to the stable build (always included).
const extraFeaturesBundle = defaultStrategyData + offsetControlBundle + imagePickerBundle + tickDisplayBundle + openingRecorderBundle;
// No feature bundles are test-only any more: all confirmed features are in stable.
// iOS 12 perf overrides are injected separately (isTest-gated) at the injection-A site.
const testOnlyBundle = "";

const windowAEGetter =
  `if(typeof Object.defineProperty==="function"){try{Object.defineProperty(window,"aE",{get:function(){return typeof aE!=="undefined"?aE:null;},configurable:true});Object.defineProperty(window,"ah",{get:function(){return typeof ah!=="undefined"?ah:null;},configurable:true});Object.defineProperty(window,"ae",{get:function(){return typeof ae!=="undefined"?ae:null;},configurable:true});}catch(__ge){}}`;

// Diagnostic tracer for the native 16-box captcha. No-op unless ?debug=1, so it
// costs nothing during normal play (and new devices stay quiet). Each point logs
// one state transition, letting the console-less iOS 12 device report exactly
// where the verification chain stops via the debug overlay.
const verifyLog =
  `(function(){var d=false;try{d=!!(window.location&&window.location.search&&/[?&]debug=1/.test(window.location.search));}catch(e){}\n` +
  `window.__fxvlog=function(msg){if(d&&window.console&&window.console.log){try{window.console.log("[fx16] "+msg);}catch(e){}}};\n` +
  `})();`;

// Build-time guards: if the game is re-obfuscated (a new release), these raw
// access strings / anchors move and the injected blocks would silently no-op.
// Fail the build loudly instead.
const rawChecks = [
  ['bB.iD.iK', 'GameCommandSender.sendAttack'],
  ['bB.iD.s9', 'GameCommandSender.sendSupport'],
  ['bB.iD.sP', 'GameCommandSender.cancelAttack'],
  ['bD.h7.jQ', 'SupportMath.supportAmount'],
  ['bD.h7.sa', 'SupportMath.supportCalc'],
  ['bF.a6y', 'UI controller.setHidden'],
  ['aE.a4k', 'gameState'],
  ['aE.fV', 'playerId'],
  ['ah.hn', 'playerBalances'],
  ['ah.hZ', 'playerTerritories'],
  ['aE.hu', 'gIsReplay'],
  ['function dN(){var hq=0;var hr=0;', 'injection-A anchor (dN)'],
  ['this.eq=function(){this.a4z.ann++;', 'injection-B anchor (tick hook)'],
];
for (const [pat, name] of rawChecks) {
  if (!script.includes(pat))
    throw new Error(`Automation raw name check failed: "${pat}" (${name}) not in game/latest.js. The game was updated -- re-derive.`);
}


// The old device has no console, so this overlay mirrors console.log to an
// on-screen box so the user can report what the game is doing. Written in ES5
// so it runs on iOS 12. It is now OPT-IN: it only activates when the URL has
// ?debug=1. Otherwise it is a no-op — mirroring every log to the DOM box caused
// layout thrashing / frame drops on the slow iOS 12 device (and may have blocked
// the 16-box captcha from rendering). Keep it off for normal play.
const consoleMirror =
  `(function(){` +
  `if(!(window.location&&window.location.search&&/[?&]debug=1/.test(window.location.search))){return;}` +
  `var box=document.createElement("div");` +
  `box.id="fxDbg";` +
  `box.style.cssText="position:fixed;top:4px;left:4px;z-index:999999;max-width:60vw;max-height:50vh;overflow:auto;background:rgba(0,0,0,0.75);color:#0f0;font:11px monospace;padding:2px;pointer-events:auto;";` +
  `var logs=[];var hidden=false;` +
  `var head=document.createElement("div");` +
  `head.style.cssText="font:12px sans-serif;text-align:right;cursor:pointer;color:#fff;user-select:none;-webkit-user-select:none;";` +
  `head.textContent="[x]";` +
  `var content=document.createElement("div");` +
  `content.style.cssText="white-space:pre-wrap;";` +
  `box.appendChild(head);box.appendChild(content);` +
  `function show(s){try{logs.push(s);if(logs.length>50){logs.shift();}content.textContent=logs.join("\\n");}catch(e){}}` +
  `head.onclick=function(){` +
  `  hidden=!hidden;` +
  `  content.style.display=hidden?"none":"";` +
  `  box.style.maxHeight=hidden?"20px":"50vh";` +
  `  box.style.overflow=hidden?"hidden":"auto";` +
  `  head.textContent=hidden?"[show]":"[x]";` +
  `};` +
  `if(window.console){` +
  `  var orig=window.console.log?window.console.log.bind(window.console):function(){};` +
  `  window.console.log=function(){try{orig.apply(window.console,arguments);}catch(e){}show("[log] "+Array.prototype.slice.call(arguments).join(" "));};` +
  `}` +
  `show("fxdbg ready");` +
  `function attach(){try{if(box.parentNode!==document.body){document.body.appendChild(box);}}catch(e){}}` +
  `attach();` +
  `setInterval(attach,1000);` +
  `})();`;

const patches = [
  // Mirror the game's console logs to an on-screen box (for the console-less
  // iOS 12 device), and load the automation engine. Prepended before the game's
  // IIFE so window.__fx exists before the in-game block runs.
  ['"use strict";    (function () {', verifyLog + consoleMirror + engineBundle + controlBundle + openingControlBundle + hideToggleBundle + extraFeaturesBundle + testOnlyBundle + strategiesData + '"use strict";    (function () {'],
  // Inject the in-game automation bindings at the start of `function dN` (the
  // mouse/input action manager constructor), exposing the game internals. The
  // window.aE getter lets the engine's getVar("gameState") work (IIFE not stripped).
  ['function dN(){var hq=0;var hr=0;', 'function dN(){' + windowAEGetter + injectionA + optimizeBundle + 'var hq=0;var hr=0;'],
  // Drive the engine each game tick by hooking the tick counter increment.
  ['this.eq=function(){this.a4z.ann++;',
   'this.eq=function(){this.a4z.ann++;window.__fxTick=this.a4z.ann;try{__fx.openingAutomation.onTick(this.a4z.ann);__fx.openingAutomation.onTickAutoAttack(this.a4z.ann);}catch(__fxTickError){if(!window.__fxTickError){window.__fxTickError=__fxTickError;console.error("[oldterri] automation tick",__fxTickError);}}'],
  // The original game uses "interaction-only", which only issues a challenge
  // on user interaction. "execute" makes Cloudflare solve in the background.
  ['appearance:"interaction-only"', 'appearance:"execute"'],
  // On the old iOS 12 device Cloudflare's Turnstile widget never completes, so
  // no verification UI ever appears and the server kicks the player. The game
  // has a native 16-tile captcha (`ew()`) that is iOS-12-compatible and accepted
  // by the server as an alternative. It is suppressed while Turnstile holds the
  // slot: `bX.ei()` reads a server flag (buffer byte 160) and the 16-box guard
  // `if (bX.ei()) return;` skips it. Force `ei()` to 0 so the 16-box triggers.
  ['this.ei=function(){return bm.buffer.data[160].value;}', 'this.ei=function(){return 0;}'],
  // We use the native 16-box now, so keep Cloudflare's Turnstile from loading at
  // all (it hangs on iOS 12 and even shows on newer devices). Making the guard
  // always-true makes `dv()` return early before injecting the Cloudflare script.
  ['this.dv=function(){if(m.e8||(!m.aA&&!m.eG)){', 'this.dv=function(){if(true){'],

  // --- 16-box captcha: iOS 12 compatibility + diagnostics ---
  // `inset:0` (CSS shorthand) only landed in Safari 14.1. iOS 12 ignores it, so
  // the fixed-position overlay keeps its static position *after* the full-screen
  // canvas and renders off-screen. Explicit offsets restore the full-screen box.
  ['return ".captcha-overlay{position:fixed;inset:0;z-index:5;',
   'return ".captcha-overlay{position:fixed;top:0;left:0;right:0;bottom:0;inset:0;z-index:5;'],
  ['".captcha-overlay button{appearance:none;margin:0;',
   '".captcha-overlay button{-webkit-appearance:none;appearance:none;margin:0;'],

  // Trace each step of the 16-box chain (all no-op unless ?debug=1):
  // init -> request -> server packet -> payload -> popup -> overlay -> layout.
  ['this.dv=function(){a1.a2.eh();this.turnstile.dv();};',
   'this.dv=function(){window.__fxvlog("bX.dv: turnstile disabled, 16box path");a1.a2.eh();this.turnstile.dv();};'],
  ['var ej=1000*12;this.show=function(ek){if(ek){return false;}if(bX.ei()){return false;}if(a1.id===0){return bX.ee.show();}',
   'var ej=1000*12;this.show=function(ek){window.__fxvlog("ed.show ek="+ek+" ei="+bX.ei()+" platform="+a1.id);if(ek){return false;}if(bX.ei()){return false;}if(a1.id===0){return bX.ee.show();}'],
  ['if(!b1.z.er(0)){ej=bi.el+1000*1;return;}b1.es.et(5);};',
   'if(!b1.z.er(0)){ej=bi.el+1000*1;return;}window.__fxvlog("ef.eq: socket open, requesting 16box (et 5)");b1.es.et(5);};'],
  ['this.eu=function(ev){eo=ev;};',
   'this.eu=function(ev){window.__fxvlog("ef.eu: challenge payload id="+ev.id+" colors="+ev.colors.length+" exLen="+ev.ex.length);eo=ev;};'],
  ['this.show=function(){if(!eo){return false;}if(bi.el<ep){return false;}ep=bi.el+60*1000;(new ew()).show(eo.ex,eo.colors,eo.id);eo=null;return true;};',
   'this.show=function(){window.__fxvlog("ef.show called (hasPayload="+!!eo+" cooldownLeft="+Math.floor(ep-bi.el)+")");if(!eo){return false;}if(bi.el<ep){return false;}ep=bi.el+60*1000;window.__fxvlog("ef.show: opening message popup");(new ew()).show(eo.ex,eo.colors,eo.id);eo=null;return true;};'],
   ['bx.show(ady,ou,od,pow);',
    'window.__fxvlog("aco: captcha packet received (17 images, od="+od+")");bx.show(ady,ou,od,pow);'],
  ['this.show=function(ot,ou,od,pow){this.od=od;this.pow=pow;om=ou;if(!oe){ov();}',
   'this.show=function(ot,ou,od,pow){window.__fxvlog("dp.show: received "+ot.length+" images");this.od=od;this.pow=pow;om=ou;if(!oe){ov();}'],
  ['function ov(){op=document.activeElement;oe=oz(S[0],document.body,"captcha-overlay");',
   'function ov(){window.__fxvlog("ov: building 16box overlay");op=document.activeElement;oe=oz(S[0],document.body,"captcha-overlay");'],
  // Also pin the geometry with inline styles (px, no CSS variables/shorthands),
  // so a stylesheet parsing quirk on iOS 12 cannot push the overlay off-screen.
  ['oe.style.setProperty("--tile",size+"px");};',
   'oe.style.setProperty("--tile",size+"px");oe.style.position="fixed";oe.style.top="0";oe.style.left="0";oe.style.right="0";oe.style.bottom="0";oe.style.width="100%";oe.style.height="100%";oe.style.zIndex="999999";if(og){og.style.gridTemplateColumns="repeat(4,"+size+"px)";}if(oh){oh.style.width=size+"px";oh.style.height=size+"px";if(oh.parentNode){oh.parentNode.style.width=(4*size)+"px";oh.parentNode.style.height=size+"px";}}for(var __i=0;__i<ok.length;__i++){ok[__i].style.width=size+"px";ok[__i].style.height=size+"px";}var __r=oe.getBoundingClientRect();window.__fxvlog("resize tile="+size+" vp="+window.innerWidth+"x"+window.innerHeight+" rect="+__r.top+","+__r.left+","+__r.width+","+__r.height);};']
];

// --- D: spawn-selection spawn-point nametag (confirmed on device, in stable) ---
// The raw game draws each player's spawn marker during spawn selection in `amV`
// (gated by aE.iB = selectableSpawn). After drawing the marker we render the
// player's game name (ah.a5Z[aC]) below it, simplified to always show every name
// (no selected-highlight / team tags). ES5, iOS 12 compatible. The patch anchor is
// unique in the current game; if it stops matching, build fails loudly.
const spawnNameInjection =
  `if(typeof zr.fillText==="function"){` +
  `zr.save();zr.setTransform(1,0,0,1,0,0);` +
  `var __spZ=j3*11;if(__spZ<10){__spZ=10;}` +
  `zr.font=__spZ+"px Trebuchet MS, Arial, sans-serif";` +
  `zr.textAlign="center";zr.textBaseline="top";` +
  `zr.lineWidth=3;zr.strokeStyle="rgba(0,0,0,0.9)";` +
  `zr.fillStyle="#ffffff";` +
  `var __spN=typeof ah!=="undefined"&&ah&&ah.a5Z?ah.a5Z[aC]:null;` +
  `if(__spN){var __spL=__spN.length>18?__spN.slice(0,18)+"…":__spN;` +
  `zr.strokeText(__spL,fs+hK/2,fu+hK+2);` +
  `zr.fillText(__spL,fs+hK/2,fu+hK+2);` +
  `}` +
  `zr.restore();}`;

patches.push([
  'zr.drawImage(an8[aE.il?bj.fj[aC]:1],0,0);}',
  'zr.drawImage(an8[aE.il?bj.fj[aC]:1],0,0);' + spawnNameInjection + '}',
]);

fs.mkdirSync(outDir, { recursive: true });
let out = script;
for (const [search, replacement] of patches) {
  const count = out.split(search).length - 1;
  if (count !== 1) {
    throw new Error(`patch anchor found ${count} times (expected 1): ${search.slice(0, 60)}...`);
  }
  out = out.split(search).join(replacement);
}

const outPath = path.join(outDir, 'latest.js');
fs.writeFileSync(outPath, out);
console.log(`Wrote ${outPath} (${Buffer.byteLength(out)} bytes)`);

// Copy the game page into dist so Pages can serve a playable build.
fs.copyFileSync(path.join(__dirname, 'index.html'), path.join(outDir, 'index.html'));
console.log(`Wrote ${path.join(outDir, 'index.html')}`);

// Copy the hakula toggle icon (used by the hide button) so Pages can serve it.
// iOS 12 has no WebP, so this is a PNG.
fs.copyFileSync(path.join(__dirname, 'static', 'hakula.png'), path.join(outDir, 'hakula.png'));
console.log(`Wrote ${path.join(outDir, 'hakula.png')}`);
