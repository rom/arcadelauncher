// Arcade bridge. Injected by the launcher's gateway as the first script of
// every game page; served as /__arcade/bridge.js on the game's own origin
// (so it passes the games' "script-src 'self'" policies) and wrapped by the
// server as (function(){ var c = {...config...}; <this file> })();
//
// It connects a game that knows nothing about the arcade to the launcher:
//   * hold Escape (or Select+Start on a gamepad) to leave the game,
//     F9 / gamepad Home opens the arcade menu, and the mouse at the top
//     edge of the game brings back the launcher's bar with its exit button,
//   * a finished round (score submitted to the game's API) is reported so
//     the launcher can take over,
//   * the arcade's shared input settings: keyboard remapping and gamepad
//     support for games that have none, both by synthesising key events,
//   * the arcade's language: the launcher opens the game with
//     ?arcade-lang=<code>; before the game's scripts run, the bridge takes
//     the parameter out of the address, reports the language as the
//     browser's (navigator.language), and writes it into the game's saved
//     settings when the catalog says where they are (c.language),
//   * boss mode: the boss key is reported to the launcher, which shows a
//     fake work screen; meanwhile the game is frozen (animation frames held
//     back, audio suspended, media paused, the page reported as hidden).
// Messages are only exchanged with the launcher origin (c.launcher).
/* global c */
'use strict';

var framed = window.parent && window.parent !== window;

// The arcade's language. This runs before any game script (the bridge is
// the first script of the page), so the game starts in it.
(function arcadeLanguage() {
  var lang = '';
  try {
    var u = new URL(location.href);
    lang = u.searchParams.get('arcade-lang') || '';
    if (!u.searchParams.has('arcade-lang')) return;
    u.searchParams.delete('arcade-lang');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  } catch (e) { return; }
  if (!/^[a-z]{2}$/.test(lang)) return;
  var tags = { en: 'en-GB', sv: 'sv-SE', de: 'de-DE', it: 'it-IT', fr: 'fr-FR', es: 'es-ES' };
  var list = [tags[lang] || lang, lang];
  try {
    Object.defineProperty(Navigator.prototype, 'language', { configurable: true, get: function () { return list[0]; } });
    Object.defineProperty(Navigator.prototype, 'languages', { configurable: true, get: function () { return list.slice(); } });
  } catch (e) { /* read-only in this browser */ }
  // The game's own saved choice wins over the browser language, so set it
  // too. When nothing is saved yet, only for games marked "create" (their
  // server default comes before the browser language), and not when the
  // system asks for reduced motion: some games switch animations off for
  // new players then, and saved settings would hide that they are new.
  var l = c.language;
  if (!l || !l.storage) return;
  try {
    var raw = localStorage.getItem(l.storage);
    if (!l.field) { // the language code alone, as plain text
      if ((raw || l.create) && raw !== lang) localStorage.setItem(l.storage, lang);
      return;
    }
    if (!raw) {
      if (!l.create) return;
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      raw = '{}';
    }
    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var path = l.field.split('.'), o = data;
    for (var i = 0; i < path.length - 1; i++) {
      var k = path[i];
      if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {};
      o = o[k];
    }
    if (o[path[path.length - 1]] === lang) return;
    o[path[path.length - 1]] = lang;
    localStorage.setItem(l.storage, JSON.stringify(data));
  } catch (e) { /* storage blocked or not JSON: the browser language still applies */ }
})();
var settings = { remap: {}, gamepad: true, deadzone: 0.35, exitHold: 900, pad: null, bossKey: '' };
var BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'start', 'select'];
var STD_PAD = { a: 0, b: 1, x: 2, y: 3, select: 8, start: 9, up: 12, down: 13, left: 14, right: 15 };

function post(msg) {
  if (!framed) return;
  msg.source = 'arcade-bridge';
  msg.game = c.game;
  try { window.parent.postMessage(msg, c.launcher); } catch (e) { /* launcher gone */ }
}

window.addEventListener('message', function (e) {
  if (!framed || e.source !== window.parent || e.origin !== c.launcher) return;
  var m = e.data;
  if (!m || m.source !== 'arcade-launcher') return;
  if (m.type === 'settings' && m.settings) {
    var s = m.settings;
    settings.remap = s.remap && typeof s.remap === 'object' ? s.remap : {};
    settings.gamepad = s.gamepad !== false;
    settings.deadzone = typeof s.deadzone === 'number' ? s.deadzone : 0.35;
    settings.exitHold = typeof s.exitHold === 'number' ? s.exitHold : 900;
    settings.pad = s.pad && typeof s.pad === 'object' ? s.pad : null;
    settings.bossKey = typeof s.bossKey === 'string' ? s.bossKey : '';
  } else if (m.type === 'boss') {
    freeze(!!m.on);
  } else if (m.type === 'focus') {
    try { window.focus(); } catch (err) { /* ignore */ }
  } else if (m.type === 'release') {
    releaseAll();
  }
});

// --- synthetic keys ---------------------------------------------------------

var KEYS = {
  ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
  Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9], Backspace: ['Backspace', 8],
  ShiftLeft: ['Shift', 16], ShiftRight: ['Shift', 16], ControlLeft: ['Control', 17], ControlRight: ['Control', 17],
  AltLeft: ['Alt', 18], Slash: ['/', 191], Period: ['.', 190], Comma: [',', 188], Minus: ['-', 189], Equal: ['=', 187]
};
function keyInfo(code) {
  if (KEYS[code]) return KEYS[code];
  var m = /^Key([A-Z])$/.exec(code);
  if (m) return [m[1].toLowerCase(), m[1].charCodeAt(0)];
  m = /^Digit([0-9])$/.exec(code);
  if (m) return [m[1], 48 + Number(m[1])];
  m = /^F([0-9]{1,2})$/.exec(code);
  if (m) return [code, 111 + Number(m[1])];
  return [code, 0];
}

var synthetic = typeof WeakSet === 'function' ? new WeakSet() : null;
var held = {}; // code -> true while a synthetic key is down

function fire(type, code) {
  var info = keyInfo(code);
  var ev = new KeyboardEvent(type, {
    key: info[0], code: code, bubbles: true, cancelable: true, composed: true,
    location: /Right$/.test(code) ? 2 : (/Left$/.test(code) && /Shift|Control|Alt|Meta/.test(code) ? 1 : 0)
  });
  try {
    Object.defineProperty(ev, 'keyCode', { get: function () { return info[1]; } });
    Object.defineProperty(ev, 'which', { get: function () { return info[1]; } });
  } catch (e) { /* ignore */ }
  if (synthetic) synthetic.add(ev);
  var t = document.activeElement && document.activeElement !== document.documentElement ? document.activeElement : (document.body || document);
  t.dispatchEvent(ev);
}
function press(code) { if (!held[code]) { held[code] = true; fire('keydown', code); } }
function release(code) { if (held[code]) { delete held[code]; fire('keyup', code); } }
function releaseAll() { Object.keys(held).forEach(release); }

// --- keyboard: exit / menu hot keys and remapping ---------------------------

var escDown = 0, escTimer = 0;
var rAF = window.requestAnimationFrame.bind(window), cAF = window.cancelAnimationFrame.bind(window);
function holdProgress(start, kind) {
  cAF(escTimer);
  function tick() {
    var p = Math.min(1, (performance.now() - start) / settings.exitHold);
    post({ type: 'exitProgress', progress: p, via: kind });
    if (p >= 1) { escDown = 0; releaseAll(); post({ type: 'exit', reason: kind }); return; }
    escTimer = rAF(tick);
  }
  escTimer = rAF(tick);
}
function holdCancel(kind) {
  cAF(escTimer);
  post({ type: 'exitProgress', progress: 0, via: kind });
}

function isEditable(el) {
  if (!el) return false;
  var t = (el.tagName || '').toLowerCase();
  return t === 'input' || t === 'textarea' || t === 'select' || el.isContentEditable;
}

function onKey(e) {
  if (synthetic && synthetic.has(e)) return;
  var down = e.type === 'keydown';
  if (framed && settings.bossKey && e.code === settings.bossKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault(); e.stopImmediatePropagation();
    // freeze at once (no round trip); the launcher confirms with boss {on}
    if (down && !e.repeat) { freeze(true); post({ type: 'boss' }); }
    return;
  }
  if (frozen) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (framed && e.code === 'Escape') {
    if (down && !e.repeat && !escDown) { escDown = performance.now(); holdProgress(escDown, 'keyboard'); }
    if (!down && escDown) { escDown = 0; holdCancel('keyboard'); }
  }
  if (framed && e.code === 'F9') {
    e.preventDefault(); e.stopImmediatePropagation();
    if (down && !e.repeat) post({ type: 'menu' });
    return;
  }
  if (isEditable(e.target)) return;
  // remap: physical code -> virtual button -> the key this game expects
  var btn = settings.remap[e.code];
  if (!btn) return;
  var target = c.keys[btn];
  if (!target || target === e.code) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (down) { if (!e.repeat) press(target); } else release(target);
}
window.addEventListener('keydown', onKey, true);
window.addEventListener('keyup', onKey, true);
window.addEventListener('blur', function () { releaseAll(); if (escDown) { escDown = 0; holdCancel('keyboard'); } });

// --- mouse at the top edge: show the launcher's bar -------------------------
// The game covers the whole launcher, so the launcher sees no mouse moves.

var edgeAt = 0;
function onPointer(e) {
  if (e.clientY > 48 || e.clientX > window.innerWidth - (window.innerWidth > 600 ? 160 : 104)) return; // the corner is for the game's language flags
  var now = Date.now();
  if (now - edgeAt < 400) return;
  edgeAt = now;
  post({ type: 'edge' });
}
if (framed) {
  window.addEventListener('mousemove', onPointer, { capture: true, passive: true });
  window.addEventListener('pointerdown', onPointer, { capture: true, passive: true });
}

// --- gamepad ----------------------------------------------------------------

var padState = {}, comboStart = 0, homeDown = false;
function pressedButtons(gp) {
  var map = settings.pad || STD_PAD, out = {}, dz = settings.deadzone;
  BUTTONS.forEach(function (b) {
    var i = map[b];
    var bt = typeof i === 'number' ? gp.buttons[i] : null;
    out[b] = !!(bt && (bt.pressed || bt.value > 0.5));
  });
  var ax = gp.axes || [];
  if (ax.length >= 2) {
    if (ax[0] < -dz) out.left = true;
    if (ax[0] > dz) out.right = true;
    if (ax[1] < -dz) out.up = true;
    if (ax[1] > dz) out.down = true;
  }
  out.home = !!(gp.buttons[16] && gp.buttons[16].pressed);
  return out;
}
function pollPads() {
  var pads = navigator.getGamepads ? navigator.getGamepads() : [];
  var any = {};
  for (var i = 0; i < pads.length; i++) {
    if (!pads[i] || !pads[i].connected) continue;
    var p = pressedButtons(pads[i]);
    for (var k in p) if (p[k]) any[k] = true;
  }
  // exit combo: Select + Start held
  if (any.select && any.start) {
    if (!comboStart) { comboStart = performance.now(); holdProgress(comboStart, 'gamepad'); }
  } else if (comboStart) { comboStart = 0; holdCancel('gamepad'); }
  if (any.home && !homeDown) post({ type: 'menu' });
  homeDown = !!any.home;
  if (settings.gamepad && !c.nativeGamepad && !comboStart && !frozen) {
    BUTTONS.forEach(function (b) {
      var code = c.keys[b];
      if (!code) return;
      if (any[b] && !padState[b]) press(code);
      if (!any[b] && padState[b]) release(code);
      padState[b] = !!any[b];
    });
  }
  rAF(pollPads);
}
if (framed && navigator.getGamepads) rAF(pollPads);

// --- boss mode: freeze the game ------------------------------------------------
// The game must not run on (or make noise) behind the fake work screen. The
// bridge runs before any game script, so it can wrap the APIs games use:
//   * requestAnimationFrame callbacks are held back while frozen and
//     scheduled again on thaw, so rAF game loops stop where they are,
//   * every AudioContext the game creates is suspended (and resumed after),
//   * playing <audio>/<video> elements are paused, and new play() calls
//     wait for the thaw,
//   * document.hidden / visibilityState report a hidden page and the
//     visibilitychange and blur events are sent, so games with their own
//     pause-on-hide logic pause (timer-driven games rely on this).

var frozen = false;
var frames = {}; // our rAF id -> {cb, real}
var rafSeq = 0;
if (framed) {
  var runFrame = function (id, t) {
    var h = frames[id];
    if (!h) return;
    if (frozen) { h.real = 0; return; }
    delete frames[id];
    h.cb(t);
  };
  window.requestAnimationFrame = function (cb) {
    var id = ++rafSeq;
    frames[id] = { cb: cb, real: frozen ? 0 : rAF(function (t) { runFrame(id, t); }) };
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    var h = frames[id];
    if (!h) return;
    if (h.real) cAF(h.real);
    delete frames[id];
  };
}

var contexts = [], suspended = [], paused = [], pendingPlays = [];
if (framed && typeof Proxy === 'function' && typeof Reflect === 'object') {
  ['AudioContext', 'webkitAudioContext'].forEach(function (name) {
    var C = window[name];
    if (typeof C !== 'function') return;
    window[name] = new Proxy(C, {
      construct: function (target, args, nt) {
        var ctx = Reflect.construct(target, args, nt);
        contexts.push(ctx);
        if (frozen && ctx.suspend) ctx.suspend().catch(function () {});
        return ctx;
      }
    });
  });
}
var mediaPlay = window.HTMLMediaElement && HTMLMediaElement.prototype.play;
var media = [];
if (framed && mediaPlay) {
  HTMLMediaElement.prototype.play = function () {
    if (media.indexOf(this) < 0) media.push(this);
    if (frozen) {
      var el = this;
      return new Promise(function (resolve, reject) { pendingPlays.push([el, resolve, reject]); });
    }
    return mediaPlay.apply(this, arguments);
  };
}

function fakeHidden(on) {
  try {
    if (on) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } });
    } else {
      delete document.hidden;
      delete document.visibilityState;
    }
  } catch (e) { /* ignore */ }
}

function freeze(on) {
  if (!framed || on === frozen) return;
  frozen = on;
  if (on) {
    releaseAll();
    if (escDown) { escDown = 0; holdCancel('keyboard'); }
    suspended = [];
    contexts.forEach(function (ctx) {
      if (ctx.state === 'running' && ctx.suspend) { suspended.push(ctx); ctx.suspend().catch(function () {}); }
    });
    paused = [];
    var els = media.slice();
    Array.prototype.forEach.call(document.querySelectorAll('audio, video'), function (el) { if (els.indexOf(el) < 0) els.push(el); });
    els.forEach(function (el) { if (!el.paused) { paused.push(el); el.pause(); } });
    fakeHidden(true);
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('blur'));
  } else {
    fakeHidden(false);
    suspended.forEach(function (ctx) { if (ctx.resume) ctx.resume().catch(function () {}); });
    suspended = [];
    paused.forEach(function (el) { mediaPlay.call(el).catch(function () {}); });
    paused = [];
    pendingPlays.splice(0).forEach(function (p) { mediaPlay.call(p[0]).then(p[1], p[2]); });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    Object.keys(frames).forEach(function (id) {
      var h = frames[id];
      if (h && !h.real) h.real = rAF(function (t) { runFrame(id, t); });
    });
  }
}

// --- end of round detection ---------------------------------------------------

function samePath(u) {
  if (!c.submitPath) return false;
  try {
    var url = new URL(u, location.href);
    return url.origin === location.origin && url.pathname === c.submitPath;
  } catch (e) { return false; }
}
function scoreFrom(body) {
  if (typeof body !== 'string') return null;
  try {
    var j = JSON.parse(body);
    var v = j.score != null ? j.score : (j.points != null ? j.points : null);
    return typeof v === 'number' && isFinite(v) ? v : null;
  } catch (e) { return null; }
}
function roundOver(body, ok) {
  post({ type: 'gameover', score: scoreFrom(body), accepted: !!ok });
}
if (framed && c.submitPath && window.fetch) {
  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || String(input);
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    var p = origFetch.apply(this, arguments);
    if (method === 'POST' && samePath(url)) {
      var body = init && init.body;
      p.then(function (r) { roundOver(body, r.ok); }, function () { roundOver(body, false); });
    }
    return p;
  };
}
if (framed && c.submitPath && window.XMLHttpRequest) {
  var open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__arcade = String(method).toUpperCase() === 'POST' && samePath(url);
    return open.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    if (this.__arcade) {
      var x = this;
      x.addEventListener('loadend', function () { roundOver(body, x.status >= 200 && x.status < 300); });
    }
    return send.apply(this, arguments);
  };
}

post({ type: 'hello', title: c.title });
document.addEventListener('DOMContentLoaded', function () { post({ type: 'ready' }); });
