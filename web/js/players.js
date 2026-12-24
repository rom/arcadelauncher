// Saved players: people who share this browser, each with settings of their
// own (sort order, language, theme, view, favourites, keys …). They live in
// localStorage, like the settings always have; the server only knows the
// name a player joins with. Playing without a player uses the browser's own
// settings, the ones from before there were players.
//
// The child lock is not part of a player: it is on the server and holds for
// all of them. Changing players drops the PIN's settings token.
import { state, set } from './store.js';
import { useSettingsOf, loadSettings, copySettings, dropSettings } from './settings.js';
import { loadLang, detectLang } from './i18n.js';
import { NO_FILTER } from './criteria.js';

const KEY = 'arcade.players.v1';
const TAB = 'arcade.player'; // this tab's choice (sessionStorage)
export const PLAYERS_MAX = 24;

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function loadPlayers() {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(l)) return [];
    const seen = new Set();
    return l.filter((p) => {
      const ok = p && typeof p.id === 'string' && /^p[a-z0-9]{1,40}$/.test(p.id) && typeof p.name === 'string' && p.name.trim() && !seen.has(p.id);
      if (ok) seen.add(p.id);
      return ok;
    }).slice(0, PLAYERS_MAX).map((p) => ({ id: p.id, name: p.name.slice(0, 16) }));
  } catch {
    return [];
  }
}

function store(players) {
  try { localStorage.setItem(KEY, JSON.stringify(players)); } catch { return false; }
  set({ players });
  return true;
}

export function playerById(id) {
  return state.players.find((p) => p.id === id) || null;
}

export function playerNamed(name) {
  return state.players.find((p) => same(p.name, name)) || null;
}

// addPlayer saves a new player, who starts with a copy of the browser's own
// settings. It returns the player, or null when that was not possible (the
// name is in use, too many players, or the browser stores nothing). The
// stamp card comes along only with stamps: the same person going on.
export function addPlayer(name, stamps) {
  const players = loadPlayers(); // another tab may have added one
  if (players.length >= PLAYERS_MAX || players.some((p) => same(p.name, name))) return null;
  const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: name.trim() };
  if (!copySettings('', p.id, stamps)) return null;
  if (!store([...players, p])) { dropSettings(p.id); return null; }
  return p;
}

export function renamePlayer(id, name) {
  const players = loadPlayers();
  if (players.some((p) => p.id !== id && same(p.name, name))) return false;
  return store(players.map((p) => (p.id === id ? { ...p, name } : p)));
}

// removePlayer deletes a player and their settings. Whoever is using it
// goes on without a player.
export async function removePlayer(id) {
  if (!store(loadPlayers().filter((p) => p.id !== id))) return false;
  dropSettings(id);
  if (state.player === id) { await usePlayer('', true); rememberPlayer(''); }
  return true;
}

// usePlayer switches to a player's settings, '' = the browser's own. The
// master PIN has to be entered again, unless it is the same person going on
// in Settings (stay).
export function usePlayer(id, stay) {
  useSettingsOf(id);
  const settings = loadSettings();
  set({ player: id, settings, ...(stay ? {} : { settingsUnlocked: false, lockToken: '' }), filter: NO_FILTER, filterOpen: false, selectedId: '' });
  return loadLang(detectLang(settings.lang));
}

// --- this tab ------------------------------------------------------------------

// A reload keeps the player. A new tab, or a restart of the arcade (run is
// the server's id for this run), asks who is playing.
export function rememberPlayer(id) {
  try { sessionStorage.setItem(TAB, JSON.stringify({ id, run: state.config && state.config.run })); } catch { /* asks again next time */ }
}

export function forgetPlayer() {
  try { sessionStorage.removeItem(TAB); } catch { /* nothing kept */ }
}

// rememberedPlayer is this tab's player id ('' = without one), or null.
export function rememberedPlayer(run) {
  try {
    const m = JSON.parse(sessionStorage.getItem(TAB) || 'null');
    if (!m || typeof m.id !== 'string' || !run || m.run !== run) return null;
    return m.id === '' || loadPlayers().some((p) => p.id === m.id) ? m.id : null;
  } catch {
    return null;
  }
}

// nameTries are the names to join with: a player who is still in the arcade
// in another browser comes in as "Anna 2".
export function nameTries(name) {
  return [name, ...[2, 3, 4].map((n) => name.slice(0, 14).trim() + ' ' + n)];
}
