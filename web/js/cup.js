// Cup night: a few people, one screen, three to five games. Everybody plays
// each game once; the placement in a game gives points, so scores from very
// different games can be added up. The cup lives in this browser's
// localStorage and survives a reload. The scores are the ones the games
// report to the launcher (see bridge.js) and can be corrected by hand: a cup
// is for people in the same room and never touches the hall of fame.
import { state, set } from './store.js';

const KEY = 'arcade.cup.v1';
export const POINTS = [10, 7, 5, 4, 3, 2, 1];
export const PLAYERS = [2, 8];
export const GAMES = [3, 5];
export const NAME_MAX = 16;
// What the players agree to choose in the games; '' = everybody as they like.
export const LEVELS = ['', 'easy', 'normal', 'hard'];

export const cleanPlayer = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

// newCup starts a cup. players are {name, pid}: pid is a saved player's id
// or ''. games are game ids, lowWins those where the lowest score wins.
export function newCup({ players, games, level = '', lowWins = [] }) {
  const names = new Set(players.map((p) => cleanPlayer(p.name).toLowerCase()));
  if (players.length < PLAYERS[0] || players.length > PLAYERS[1] || names.size !== players.length || names.has('')) return null;
  if (games.length < GAMES[0] || games.length > GAMES[1] || new Set(games).size !== games.length) return null;
  return {
    players: players.map((p) => ({ name: cleanPlayer(p.name), pid: p.pid || '' })),
    games: [...games], lowWins: games.filter((g) => lowWins.includes(g)),
    level: LEVELS.includes(level) ? level : '',
    turns: [], // {score}, score null = none; in the order of turnAt
    counted: false, // the result is on the stamp cards
  };
}

// turnAt is who plays what in turn i. The one who starts changes with every
// game, so nobody always has to go first.
export function turnAt(cup, i) {
  const n = cup.players.length, g = Math.floor(i / n);
  return g < cup.games.length ? { game: cup.games[g], round: g, player: (g + (i % n)) % n } : null;
}
export const nextTurn = (cup) => turnAt(cup, cup.turns.length);
export const finished = (cup) => !nextTurn(cup);

export function withTurn(cup, score) {
  if (finished(cup)) return cup;
  return { ...cup, turns: [...cup.turns, { score: Number.isFinite(score) ? score : null }] };
}
export const undoTurn = (cup) => (cup.turns.length && !cup.counted ? { ...cup, turns: cup.turns.slice(0, -1) } : cup);

// place ranks one game's scores ([{player, score}]). The same score shares
// the place and its points, and the place after it is skipped. Whoever has a
// score gets at least a point; no score gives none.
export function place(scores, lowWins) {
  const list = scores.filter((s) => s.score !== null).sort((a, b) => (lowWins ? a.score - b.score : b.score - a.score));
  const out = [];
  list.forEach((s, i) => {
    const rank = i && list[i - 1].score === s.score ? out[i - 1].rank : i + 1;
    out.push({ ...s, rank, points: POINTS[rank - 1] || 1 });
  });
  return [...out, ...scores.filter((s) => s.score === null).map((s) => ({ ...s, rank: 0, points: 0 }))];
}

// results is one list of placements per game. A game gives its points when
// everybody has played it; before that they are null.
export function results(cup) {
  const n = cup.players.length;
  return cup.games.map((game, g) => {
    const scores = cup.turns.slice(g * n, g * n + n).map((t, k) => ({ player: turnAt(cup, g * n + k).player, score: t.score }));
    const done = scores.length === n;
    const placed = done ? place(scores, cup.lowWins.includes(game)) : scores.map((s) => ({ ...s, rank: 0, points: null }));
    return { game, done, placed };
  });
}

// standings is the table so far. Equal points: more first places wins, then
// more second places and so on; still equal shares the place.
export function standings(cup) {
  const res = results(cup);
  const rows = cup.players.map((p, i) => {
    const mine = res.map((r) => r.placed.find((x) => x.player === i) || null);
    const ranks = cup.players.map((_, k) => mine.filter((m) => m && m.rank === k + 1).length);
    return { player: i, name: p.name, pid: p.pid, games: mine, ranks, points: mine.reduce((s, m) => s + ((m && m.points) || 0), 0) };
  });
  const cmp = (a, b) => b.points - a.points || b.ranks.reduce((d, x, k) => d || x - a.ranks[k], 0);
  rows.sort((a, b) => cmp(a, b) || a.player - b.player);
  rows.forEach((r, i) => { r.rank = i && cmp(rows[i - 1], r) === 0 ? rows[i - 1].rank : i + 1; });
  return rows;
}

// draw picks n games at random from the pool, next to the ones kept.
export function draw(pool, n, keep = [], rnd = Math.random) {
  const out = keep.slice(0, n), rest = pool.filter((g) => !out.includes(g));
  while (out.length < n && rest.length) out.push(...rest.splice(Math.floor(rnd() * rest.length), 1));
  return out;
}

// --- storage -------------------------------------------------------------------

export function loadCup() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!c || !Array.isArray(c.players) || !Array.isArray(c.games) || !Array.isArray(c.turns)) return null;
    const cup = newCup({ players: c.players.map((p) => ({ name: p.name, pid: typeof p.pid === 'string' ? p.pid : '' })), games: c.games.map(String), level: c.level, lowWins: Array.isArray(c.lowWins) ? c.lowWins : [] });
    if (!cup) return null;
    const turns = c.turns.slice(0, cup.players.length * cup.games.length).map((x) => ({ score: x && Number.isFinite(x.score) ? x.score : null }));
    return { ...cup, turns, counted: !!c.counted };
  } catch {
    return null;
  }
}

export function setCup(cup) {
  try {
    if (cup) localStorage.setItem(KEY, JSON.stringify(cup)); else localStorage.removeItem(KEY);
  } catch { /* lasts until the page is closed */ }
  set({ cup });
}

// better keeps a turn's best score, when more than one round was played.
export function better(cup, game, a, b) {
  if (a === null || a === undefined) return b;
  if (b === null || b === undefined) return a;
  return cup.lowWins.includes(game) ? Math.min(a, b) : Math.max(a, b);
}

// gone is whether the cup has a game the arcade no longer offers.
export const gone = (cup) => cup.games.some((id) => !state.games.some((g) => g.id === id));
