// Launcher input: keyboard and gamepad navigation of the menus, using the
// same virtual buttons and bindings as the games.
import { PRESETS } from './settings.js';

const DEFAULT_KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  Enter: 'a', Space: 'a', Escape: 'b', Backspace: 'b', KeyQ: 'prev', KeyE: 'next', KeyF: 'x', KeyR: 'y', KeyV: 'view', KeyC: 'filter', Tab: null,
};
const PAD = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'prev', 5: 'next', 6: 'filter', 7: 'filter', 8: 'select', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

// moveFocus moves the keyboard focus inside root to the nearest control in
// a direction (up, down, left, right). It returns whether b was a direction.
export function moveFocus(root, b) {
  const dx = b === 'left' ? -1 : b === 'right' ? 1 : 0, dy = b === 'up' ? -1 : b === 'down' ? 1 : 0;
  if (!dx && !dy) return false;
  const all = [...root.querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter((el) => el.offsetParent);
  const cur = document.activeElement;
  if (!all.includes(cur)) { if (all[0]) all[0].focus(); return true; }
  const mid = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, l: r.left, r: r.right }; };
  const a = mid(cur);
  let best = null, score = Infinity;
  for (const el of all) {
    if (el === cur) continue;
    const m = mid(el);
    const row = Math.abs(m.y - a.y) < Math.max(m.h, a.h) / 2;
    if (dx ? !row || (m.x - a.x) * dx <= 0 : row || (m.y - a.y) * dy <= 0) continue;
    // up and down: the closest row, then the closest control in it
    const aside = Math.max(0, m.l - a.x, a.x - m.r);
    const d = dx ? Math.abs(m.x - a.x) : Math.round(Math.abs(m.y - a.y) / 12) * 10000 + aside;
    if (d < score) { score = d; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  return true;
}

export function startNav(getSettings, handler) {
  function onKey(e) {
    const t = e.target;
    const tag = (t && t.tagName) || '';
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) {
      // up and down mean nothing in a one-line field: let them leave it
      const out = tag === 'INPUT' && t.closest('.cup') && { ArrowUp: 'up', ArrowDown: 'down' }[e.code];
      if (out && !e.isComposing) { handler(out, e.repeat); e.preventDefault(); }
      return;
    }
    const s = getSettings();
    const remap = { ...(PRESETS[s.preset] ? PRESETS[s.preset].remap : {}), ...s.remap };
    let b = DEFAULT_KEYS[e.code];
    if (remap[e.code]) b = remap[e.code] === 'select' ? 'b' : remap[e.code] === 'start' ? 'a' : remap[e.code];
    if (!b && e.key === '/') b = 'search'; // wherever the layout has it
    if (!b) return;
    if (handler(b, e.repeat) !== false) e.preventDefault();
  }
  window.addEventListener('keydown', onKey);

  const prev = {};
  let lastAxis = 0;
  let raf = 0;
  function poll(now) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      for (const [i, b] of Object.entries(PAD)) {
        const down = !!(gp.buttons[i] && gp.buttons[i].pressed);
        const k = gp.index + ':' + i;
        if (down && !prev[k]) handler(b, false);
        prev[k] = down;
      }
      const [x = 0, y = 0] = gp.axes;
      if (now - lastAxis > 180) {
        const dz = getSettings().deadzone || 0.35;
        let b = null;
        if (x < -dz - 0.2) b = 'left'; else if (x > dz + 0.2) b = 'right';
        else if (y < -dz - 0.2) b = 'up'; else if (y > dz + 0.2) b = 'down';
        if (b) { handler(b, false); lastAxis = now; }
      }
    }
    raf = requestAnimationFrame(poll);
  }
  raf = requestAnimationFrame(poll);
  return () => { window.removeEventListener('keydown', onKey); cancelAnimationFrame(raf); };
}
