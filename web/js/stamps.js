// The stamp card: a stamp for every game a player has tried, and badges for
// what they have done with them. It is part of the player's settings (see
// settings.js), so every saved player has a card of their own.
import { state, set, toast } from './store.js';
import { loadSettings, saveSettings } from './settings.js';
import { CATEGORIES } from './criteria.js';
import { N_, t } from './i18n.js';
import { sfx } from './sfx.js';

const has = (f) => (g) => (g.features || []).includes(f);
const share = (list, test) => [list.filter(test).length, list.length];

// Every badge says how far the player has come: [done, needed].
export const BADGES = [
  { id: 'first', icon: '🎟️', label: N_('First stamp'), hint: N_('Try a game.'), of: (s, tried) => [tried.length, 1] },
  { id: 'ten', icon: '🔟', label: N_('Ten games'), hint: N_('Try ten games.'), of: (s, tried) => [tried.length, 10] },
  { id: 'half', icon: '🌗', label: N_('Half the arcade'), hint: N_('Try half of all games.'), of: (s, tried, games) => [tried.length, Math.ceil(games.length / 2)] },
  { id: 'all', icon: '👑', label: N_('The whole arcade'), hint: N_('Try every game.'), of: (s, tried, games) => [tried.length, games.length] },
  { id: 'categories', icon: '🧭', label: N_('One from every category'), hint: N_('Try a game from each category.'),
    of: (s, tried, games) => share(CATEGORIES.filter((c) => games.some((g) => (g.categories || []).includes(c.id))), (c) => tried.some((g) => (g.categories || []).includes(c.id))) },
  { id: 'together', icon: '🤝', label: N_('Better together'), hint: N_('Try one online game, one on the same screen and one with co-op.'),
    of: (s, tried) => share(['online', 'local', 'coop'], (f) => tried.some(has(f))) },
  { id: 'daily', icon: '📅', label: N_('Game of the day'), hint: N_('Finish a round of the game of the day.'), of: (s) => [s.daily.length, 1] },
  { id: 'week', icon: '🔥', label: N_('Seven days'), hint: N_('Finish the game of the day on seven days.'), of: (s) => [s.daily.length, 7] },
  { id: 'cup', icon: '🏟️', label: N_('Cup player'), hint: N_('Play a cup to the end.'), of: (s) => [s.cups, 1] },
  { id: 'winner', icon: '🏆', label: N_('Cup winner'), hint: N_('Win a cup.'), of: (s) => [s.wins, 1] },
];

export const triedGames = (s, games = state.games) => games.filter((g) => s.tried[g.id]);

export function badges(s, games = state.games) {
  const tried = triedGames(s, games);
  return BADGES.map((b) => {
    const [n, of] = b.of(s, tried, games);
    return { ...b, n: Math.min(n, of), of, got: of > 0 && n >= of };
  });
}

// patch changes one player's card ('' = the browser's own) and says so when
// that earned a badge.
function patch(owner, fn) {
  const current = owner === state.player;
  const settings = current ? state.settings : loadSettings(owner);
  const next = fn(settings.stamps);
  if (next === settings.stamps) return;
  const had = new Set(badges(settings.stamps).filter((b) => b.got).map((b) => b.id));
  const out = { ...settings, stamps: next };
  saveSettings(out, owner);
  if (current) set({ settings: out });
  const got = badges(next).filter((b) => b.got && !had.has(b.id));
  const p = !current && state.players.find((x) => x.id === owner);
  got.forEach((b) => toast((p ? p.name + ': ' : '') + t('{icon} New badge: {badge}', { icon: b.icon, badge: t(b.label) }), 'record', 7000));
  if (got.length) sfx.coin();
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function stampGame(owner, id) {
  patch(owner, (s) => (s.tried[id] ? s : { ...s, tried: { ...s.tried, [id]: today() } }));
}

// stampDaily: a finished round of the game of the day, date from the server.
export function stampDaily(owner, date) {
  patch(owner, (s) => (s.daily.includes(date) ? s : { ...s, daily: [...s.daily, date].slice(-60) }));
}

export function stampCup(owner, won) {
  patch(owner, (s) => ({ ...s, cups: s.cups + 1, wins: s.wins + (won ? 1 : 0) }));
}

// surprise picks a game the player has not tried, among the given ones. When
// all are tried, any of them. except is not picked if there is another.
export function surprise(list, s, except, rnd = Math.random) {
  const fresh = list.filter((g) => !s.tried[g.id]);
  let pool = fresh.length ? fresh : list;
  if (pool.length > 1) pool = pool.filter((g) => g.id !== except);
  return pool.length ? { game: pool[Math.floor(rnd() * pool.length)], fresh: fresh.length > 0 } : null;
}
