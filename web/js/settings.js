// Launcher settings, kept in localStorage. The input part is sent to every
// game's bridge, so one configuration covers all games.
export const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'start', 'select'];
export const BUTTON_LABELS = {
  up: 'Up', down: 'Down', left: 'Left', right: 'Right',
  a: 'A · Action', b: 'B · Special', x: 'X', y: 'Y', start: 'Start', select: 'Select · Pause',
};

// Physical keys -> virtual buttons.
export const PRESETS = {
  off: { label: 'Game defaults', remap: {} },
  arcade: {
    label: 'Arcade layout',
    remap: {
      KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyJ: 'a', KeyK: 'b', KeyL: 'x', KeyI: 'y', Enter: 'start', Backspace: 'select',
    },
  },
  lefty: {
    label: 'Left-handed',
    remap: {
      KeyI: 'up', KeyK: 'down', KeyJ: 'left', KeyL: 'right',
      KeyF: 'a', KeyD: 'b', KeyS: 'x', KeyE: 'y', Space: 'start', Tab: 'select',
    },
  },
};

const KEY = 'arcade.settings.v1';
const DEFAULTS = {
  preset: 'off',
  remap: {},
  gamepad: true,
  deadzone: 0.35,
  exitHold: 900,
  sound: true,
  volume: 0.5,
  crt: false,
  motion: true,
  autoReturn: 20,
  theme: '', // '' = the arcade's default (config.theme)
  bossKey: 'F8', // boss mode on/off; '' = off
  bossView: 'random', // random | excel | powerpoint | word | browser
  // the player's own arrangement of the catalog (see library.js)
  library: { folders: [], hidden: [], sort: 'arcade', folder: 'all' },
  // child lock: a salted SHA-256 of the parent PIN and the locked games;
  // an empty hash means the lock is off (see childlock.js)
  lock: { salt: '', hash: '', games: [] },
};

const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);

function cleanLibrary(l) {
  l = l && typeof l === 'object' ? l : {};
  const folders = (Array.isArray(l.folders) ? l.folders : [])
    .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
    .map((f) => ({ id: f.id, name: f.name.slice(0, 24), games: strings(f.games) }));
  const folder = typeof l.folder === 'string' ? l.folder : 'all';
  return {
    folders,
    hidden: strings(l.hidden),
    sort: typeof l.sort === 'string' ? l.sort : 'arcade',
    folder: folder === 'all' || folder === 'hidden' || folders.some((f) => f.id === folder) ? folder : 'all',
  };
}

function cleanLock(l) {
  l = l && typeof l === 'object' ? l : {};
  const hash = typeof l.hash === 'string' && /^[0-9a-f]{64}$/.test(l.hash) ? l.hash : '';
  return { salt: hash && typeof l.salt === 'string' ? l.salt : '', hash, games: hash ? strings(l.games) : [] };
}

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...s, remap: { ...(s.remap || {}) }, library: cleanLibrary(s.library), lock: cleanLock(s.lock) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
}

// What the bridge needs.
export function effectiveRemap(s) {
  return { ...((PRESETS[s.preset] || PRESETS.off).remap), ...s.remap };
}

export function bridgeSettings(s) {
  return { remap: effectiveRemap(s), gamepad: s.gamepad, deadzone: s.deadzone, exitHold: s.exitHold, bossKey: s.bossKey || '' };
}

export function keyLabel(code) {
  if (!code) return '—';
  const m = /^Key([A-Z])$/.exec(code) || /^Digit(\d)$/.exec(code);
  if (m) return m[1];
  const names = {
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter',
    Escape: 'Esc', Backspace: '⌫', Tab: 'Tab', ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'Alt', Slash: '/', Backquote: '`', Pause: 'Pause', ScrollLock: 'Scroll Lock',
  };
  return names[code] || code;
}
