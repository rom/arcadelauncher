// The player's game library: user-named folders, favourites, hidden games
// and the sort order, plus the search and the filters. The arrangement is
// part of the settings (localStorage), so every player and browser has their
// own; the search and the filters last until the arcade is opened again.
import { state, set } from './store.js';
import { saveSettings } from './settings.js';
import { N_, lang } from './i18n.js';
import { NO_FILTER, filterOn, matches, sortGames } from './criteria.js';

export const SORTS = [
  ['arcade', N_('Arcade order')],
  ['az', 'A → Z'],
  ['za', 'Z → A'],
  ['category', N_('Category')],
  ['multi', N_('Multiplayer first')],
  ['online', N_('Online first')],
  ['players', N_('Most players first')],
  ['popular', N_('Popularity')],
  ['newest', N_('Newest first')],
  ['oldest', N_('Oldest first')],
];

// How the game list is shown (settings.layout).
export const LAYOUTS = [
  ['showcase', N_('Showcase'), '▭'],
  ['big', N_('Big gallery'), '▦'],
  ['small', N_('Small gallery'), '▩'],
  ['table', N_('Table'), '☰'],
];

export const ALL = 'all';
export const HIDDEN = 'hidden';
export const FAVS = 'favs';
export const FOLDER_NAME_MAX = 24;

// patchSettings saves a change to the settings and publishes it.
export function patchSettings(patch) {
  const s = { ...state.settings, ...patch };
  saveSettings(s);
  set({ settings: s });
}

function patchLibrary(fn) {
  patchSettings({ library: fn(state.settings.library) });
}

export function library() {
  return state.settings.library;
}

let memo = { games: null, lib: null, filter: null, lang: '', list: [] };

// favFirstApplies tells whether favourites lead the list being shown: the
// setting is on and the view mixes favourites with other games.
export function favFirstApplies(lib = library()) {
  return lib.favFirst && lib.folder !== HIDDEN && lib.folder !== FAVS && lib.favs.length > 0;
}

// visibleGames is the list the lobby shows: the current folder's games,
// without hidden ones (or only hidden ones in the Hidden view), sorted, with
// favourites first when the player wants that.
export function visibleGames(s = state) {
  const lib = s.settings.library;
  if (memo.games === s.games && memo.lib === lib && memo.filter === s.filter && memo.lang === lang()) return memo.list;
  let list = folderGames(s);
  if (filterOn(s.filter)) list = list.filter((g) => matches(g, s.filter));
  list = sortGames(list, lib.sort);
  const favs = new Set(lib.favs);
  if (favFirstApplies(lib)) list = [...list.filter((g) => favs.has(g.id)), ...list.filter((g) => !favs.has(g.id))];
  memo = { games: s.games, lib, filter: s.filter, lang: lang(), list };
  return list;
}

// folderGames is the open folder without the search and the filters.
export function folderGames(s = state) {
  const lib = s.settings.library;
  const hidden = new Set(lib.hidden);
  const favs = new Set(lib.favs);
  if (lib.folder === HIDDEN) return s.games.filter((g) => hidden.has(g.id));
  if (lib.folder === FAVS) return s.games.filter((g) => favs.has(g.id) && !hidden.has(g.id));
  const f = lib.folders.find((x) => x.id === lib.folder);
  const inFolder = f ? new Set(f.games) : null;
  return s.games.filter((g) => !hidden.has(g.id) && (!inFolder || inFolder.has(g.id)));
}

// --- search and filters --------------------------------------------------------

export function setFilter(patch) {
  set({ filter: { ...state.filter, ...patch } });
}

export function clearFilter() {
  set({ filter: NO_FILTER });
}

// toggleFilter switches a category (group 'cats') or a criterion ('crit').
export function toggleFilter(group, id) {
  const cur = state.filter[group];
  setFilter({ [group]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
}

// countWith is how many games of the open folder a choice in the filter
// panel leads to, next to what is chosen in the other parts.
export function countWith(group, id) {
  const f = state.filter;
  const with1 = group === 'cats' ? { ...f, cats: [id] } : { ...f, crit: [...new Set([...f.crit, id])] };
  return folderGames().filter((g) => matches(g, with1)).length;
}

// selectedGame is the highlighted game, or the first visible one.
export function selectedGame(s = state) {
  const list = visibleGames(s);
  return list.find((g) => g.id === s.selectedId) || list[0] || null;
}

export function selectIndex(i) {
  const list = visibleGames();
  if (list[i]) set({ selectedId: list[i].id });
}

export function moveSelection(step) {
  const list = visibleGames();
  if (!list.length) return false;
  const cur = Math.max(0, list.findIndex((g) => g.id === state.selectedId));
  // single steps wrap around; row steps (galleries) stop at the ends
  const next = Math.abs(step) > 1 ? Math.min(list.length - 1, Math.max(0, cur + step)) : (cur + step + list.length) % list.length;
  if (next === cur) return false;
  set({ selectedId: list[next].id });
  return true;
}

// --- folders -------------------------------------------------------------------

export function folders() {
  return library().folders;
}

export function folderById(id) {
  return library().folders.find((f) => f.id === id) || null;
}

export function cleanName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim().slice(0, FOLDER_NAME_MAX);
}

// addFolder creates a folder (with the given games in it) and returns its id,
// or '' when the name is empty.
export function addFolder(name, games = []) {
  name = cleanName(name);
  if (!name) return '';
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  patchLibrary((l) => ({ ...l, folders: [...l.folders, { id, name, games: [...games] }] }));
  return id;
}

export function renameFolder(id, name) {
  name = cleanName(name);
  if (!name) return false;
  patchLibrary((l) => ({ ...l, folders: l.folders.map((f) => (f.id === id ? { ...f, name } : f)) }));
  return true;
}

// deleteFolder removes the folder; its games stay in the arcade.
export function deleteFolder(id) {
  patchLibrary((l) => ({ ...l, folders: l.folders.filter((f) => f.id !== id), folder: l.folder === id ? ALL : l.folder }));
}

export function inFolder(folderId, gameId) {
  const f = folderById(folderId);
  return !!f && f.games.includes(gameId);
}

export function setInFolder(folderId, gameId, on) {
  patchLibrary((l) => ({
    ...l,
    folders: l.folders.map((f) => {
      if (f.id !== folderId) return f;
      const games = f.games.filter((x) => x !== gameId);
      return { ...f, games: on ? [...games, gameId] : games };
    }),
  }));
}

export function foldersOf(gameId) {
  return library().folders.filter((f) => f.games.includes(gameId));
}

// --- view ----------------------------------------------------------------------

// views lists what the folder bar offers: all games, each folder and, when
// any game is hidden, the hidden ones.
export function views() {
  const l = library();
  // the names of All games and Hidden are translated where they are shown
  const out = [{ id: ALL, name: N_('All games') }];
  if (l.favs.length) out.push({ id: FAVS, name: N_('Favourites') });
  out.push(...l.folders.map((f) => ({ id: f.id, name: f.name })));
  if (l.hidden.length) out.push({ id: HIDDEN, name: N_('Hidden') });
  return out;
}

export function openView(id) {
  if (id === library().folder) return;
  patchLibrary((l) => ({ ...l, folder: id }));
}

export function cycleView(step = 1) {
  const v = views();
  const i = Math.max(0, v.findIndex((x) => x.id === library().folder));
  openView(v[(i + step + v.length) % v.length].id);
}

export function setSort(sort) {
  if (!SORTS.some(([k]) => k === sort)) return;
  patchLibrary((l) => ({ ...l, sort }));
}

export function cycleSort() {
  const i = SORTS.findIndex(([k]) => k === library().sort);
  setSort(SORTS[(i + 1) % SORTS.length][0]);
}

// --- favourites ----------------------------------------------------------------

export function isFav(gameId) {
  return library().favs.includes(gameId);
}

export function setFav(gameId, on) {
  patchLibrary((l) => {
    const favs = l.favs.filter((x) => x !== gameId);
    if (on) favs.push(gameId);
    // leaving the Favourites view once it is empty
    const folder = l.folder === FAVS && favs.length === 0 ? ALL : l.folder;
    return { ...l, favs, folder };
  });
}

export function setFavFirst(on) {
  patchLibrary((l) => ({ ...l, favFirst: !!on }));
}

export function setLayout(layout) {
  if (LAYOUTS.some(([k]) => k === layout)) patchSettings({ layout });
}

export function cycleLayout() {
  const i = LAYOUTS.findIndex(([k]) => k === state.settings.layout);
  setLayout(LAYOUTS[(i + 1) % LAYOUTS.length][0]);
}

// --- hidden games --------------------------------------------------------------

export function isHidden(gameId) {
  return library().hidden.includes(gameId);
}

export function setHidden(gameId, on) {
  patchLibrary((l) => {
    const hidden = l.hidden.filter((x) => x !== gameId);
    if (on) hidden.push(gameId);
    // leaving the Hidden view once it is empty
    const folder = l.folder === HIDDEN && hidden.length === 0 ? ALL : l.folder;
    return { ...l, hidden, folder };
  });
}

// countIn is the number of games a view would show (catalog games only).
export function countIn(id) {
  const l = library();
  const ids = new Set(state.games.map((g) => g.id));
  const hidden = new Set(l.hidden);
  if (id === HIDDEN) return l.hidden.filter((x) => ids.has(x)).length;
  if (id === FAVS) return l.favs.filter((x) => ids.has(x) && !hidden.has(x)).length;
  if (id === ALL) return state.games.filter((g) => !hidden.has(g.id)).length;
  const f = folderById(id);
  return f ? f.games.filter((x) => ids.has(x) && !hidden.has(x)).length : 0;
}
