import { N_, t } from './i18n.js';

// Launcher settings, kept in localStorage: one set for the browser and one
// for each saved player (see players.js). The input part is sent to every
// game's bridge, so one configuration covers all games.
export const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'start', 'select'];
export const BUTTON_LABELS = {
  up: N_('Up'), down: N_('Down'), left: N_('Left'), right: N_('Right'),
  a: N_('A · Action'), b: N_('B · Special'), x: 'X', y: 'Y', start: 'Start', select: N_('Select · Pause'),
};

// Physical keys -> virtual buttons.
export const PRESETS = {
  off: { label: N_('Game defaults'), remap: {} },
  arcade: {
    label: N_('Arcade layout'),
    remap: {
      KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyJ: 'a', KeyK: 'b', KeyL: 'x', KeyI: 'y', Enter: 'start', Backspace: 'select',
    },
  },
  lefty: {
    label: N_('Left-handed'),
    remap: {
      KeyI: 'up', KeyK: 'down', KeyJ: 'left', KeyL: 'right',
      KeyF: 'a', KeyD: 'b', KeyS: 'x', KeyE: 'y', Space: 'start', Tab: 'select',
    },
  },
};

const KEY = 'arcade.settings.v1';
let owner = ''; // whose settings are in use: a player's id, '' = the browser's own
const keyOf = (id) => (id ? KEY + '.' + id : KEY);

export function useSettingsOf(id) {
  owner = id;
}

// copySettings gives one owner another's settings; false when it could not
// be stored. The stamp card stays behind, unless it is the same person.
export function copySettings(from, to, stamps) {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(from)) || '{}') || {};
    if (!stamps) delete s.stamps;
    localStorage.setItem(keyOf(to), JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function dropSettings(id) {
  if (!id) return;
  try { localStorage.removeItem(keyOf(id)); } catch { /* nothing kept */ }
}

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
  library: { folders: [], favs: [], favFirst: true, hidden: [], sort: 'arcade', folder: 'all' },
  layout: 'showcase', // how the game list is shown: showcase | big | small | table
  lang: '', // '' = the browser's language when supported, else English
  chat: true, // show the lobby chat (and the chat button in games)
  stamps: { tried: {}, daily: [], cups: 0, wins: 0 }, // the stamp card (see stamps.js)
  textSize: 1, // scale of the launcher's text and controls, one of TEXT_SIZES
};

// Text sizes offered in Settings: the factor and its label.
export const TEXT_SIZES = [[0.85, N_('Small')], [1, N_('Normal')], [1.15, N_('Large')], [1.3, N_('Larger')], [1.5, N_('Largest')]];

const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);

function cleanLibrary(l) {
  l = l && typeof l === 'object' ? l : {};
  const folders = (Array.isArray(l.folders) ? l.folders : [])
    .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
    .map((f) => ({ id: f.id, name: f.name.slice(0, 24), games: strings(f.games) }));
  const folder = typeof l.folder === 'string' ? l.folder : 'all';
  const favs = strings(l.favs);
  return {
    folders,
    favs,
    favFirst: l.favFirst !== false, // on unless switched off
    hidden: strings(l.hidden),
    sort: typeof l.sort === 'string' ? l.sort : 'arcade',
    folder: folder === 'all' || folder === 'hidden' || (folder === 'favs' && favs.length > 0) || folders.some((f) => f.id === folder) ? folder : 'all',
  };
}

const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);

function cleanStamps(s) {
  s = s && typeof s === 'object' ? s : {};
  const tried = s.tried && typeof s.tried === 'object' ? Object.entries(s.tried).filter(([, d]) => typeof d === 'string') : [];
  return { tried: Object.fromEntries(tried), daily: strings(s.daily), cups: count(s.cups), wins: count(s.wins) };
}

// loadSettings and saveSettings work on the settings in use, or on those of
// another player.
export function loadSettings(id = owner) {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(id)) || '{}');
    const layout = ['showcase', 'big', 'small', 'table'].includes(s.layout) ? s.layout : DEFAULTS.layout;
    const textSize = TEXT_SIZES.some(([f]) => f === s.textSize) ? s.textSize : DEFAULTS.textSize;
    return { ...DEFAULTS, ...s, layout, textSize, remap: { ...(s.remap || {}) }, library: cleanLibrary(s.library), stamps: cleanStamps(s.stamps) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s, id = owner) {
  try { localStorage.setItem(keyOf(id), JSON.stringify(s)); } catch { /* private mode */ }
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
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: t('Space'), Enter: 'Enter',
    Escape: 'Esc', Backspace: '⌫', Tab: 'Tab', ShiftLeft: t('L-Shift'), ShiftRight: t('R-Shift'),
    ControlLeft: t('L-Ctrl'), ControlRight: t('R-Ctrl'), AltLeft: 'Alt', Slash: '/', Backquote: '`', Pause: 'Pause', ScrollLock: 'Scroll Lock',
  };
  return names[code] || code;
}
