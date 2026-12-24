import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { storage, catalog } from './setup.mjs';
import { state, set } from '../js/store.js';
import * as cup from '../js/cup.js';
import * as st from '../js/stamps.js';
import * as pl from '../js/players.js';

beforeEach(async () => {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  set({ games: catalog, players: [], config: { run: 'run1' }, toasts: [] });
  await pl.usePlayer('');
});

const people = (...names) => names.map((name) => ({ name, pid: '' }));
const start = (o) => cup.newCup({ players: people('Anna', 'Bo', 'Cy'), games: ['tetrox', 'paxmax', 'bzt'], ...o });
const play = (c, scores) => scores.reduce((x, s) => cup.withTurn(x, s), c);

test('a cup needs 2-8 different people and 3-5 different games', () => {
  assert.ok(start());
  assert.equal(start({ players: people('Anna') }), null);
  assert.equal(start({ players: people('Anna', ' anna ') }), null);
  assert.equal(start({ players: people('Anna', ' ') }), null);
  assert.equal(start({ players: people(...'abcdefghi') }), null);
  assert.equal(start({ games: ['tetrox', 'paxmax'] }), null);
  assert.equal(start({ games: ['tetrox', 'paxmax', 'tetrox'] }), null);
});

test('everybody plays every game once and the first player changes', () => {
  const c = start(), seen = [];
  for (let i = 0; cup.turnAt(c, i); i++) seen.push(cup.turnAt(c, i));
  assert.equal(new Set(seen.map((t) => t.game + t.player)).size, 9);
  assert.deepEqual(seen.map((t) => t.player), [0, 1, 2, 1, 2, 0, 2, 0, 1]);
});

test('placement gives points; ties share them; no score gives none', () => {
  const pts = (scores, low) => cup.place(scores.map((score, player) => ({ player, score })), low).sort((a, b) => a.player - b.player).map((x) => x.points);
  assert.deepEqual(pts([500, 900, 12]), [7, 10, 5]);
  assert.deepEqual(pts([500, 900, 12], true), [7, 5, 10]);
  assert.deepEqual(pts([900, 900, 12]), [10, 10, 5]);
  assert.deepEqual(pts([null, 0, null]), [0, 10, 0]);
  assert.deepEqual(pts([8, 7, 6, 5, 4, 3, 2, 1]), [10, 7, 5, 4, 3, 2, 1, 1]);
});

test('a whole cup: points come when a game is complete, huge scores do not decide', () => {
  let c = play(start(), [10, 20]);
  assert.deepEqual(cup.standings(c).map((r) => r.points), [0, 0, 0]);
  c = play(c, [30]); // tetrox: Cy, Bo, Anna
  assert.deepEqual(cup.standings(c).map((r) => [r.name, r.points]), [['Cy', 10], ['Bo', 7], ['Anna', 5]]);
  c = play(c, [1, 2, 3000000]); // Bo, Cy, Anna: Anna wins paxmax
  c = play(c, [50, 40, 60]); // Cy, Anna, Bo: Bo wins bzt
  assert.ok(cup.finished(c));
  assert.equal(cup.withTurn(c, 1), c);
  assert.deepEqual(cup.standings(c).map((r) => [r.rank, r.name, r.points]), [[1, 'Cy', 24], [2, 'Bo', 22], [3, 'Anna', 20]]);
});

test('equal points: more wins decide, else the place is shared', () => {
  const two = (scores) => cup.standings(play(start({ players: people('Anna', 'Bo'), games: ['tetrox', 'paxmax', 'bzt', 'droid'] }), scores)).map((r) => [r.name, r.rank]);
  // turns: A B, B A, A B, B A
  assert.deepEqual(two([2, 1, 2, 1, 2, 1, 2, 1]), [['Anna', 1], ['Bo', 1]]);
  const three = play(start({ games: ['tetrox', 'paxmax', 'bzt', 'droid', 'uboat'] }), []);
  assert.deepEqual(cup.standings(three).map((r) => r.rank), [1, 1, 1]);
});

test('undo, reload and broken storage', () => {
  let c = play(start({ level: 'hard', lowWins: ['bzt', 'droid'] }), [1, null]);
  assert.deepEqual(c.lowWins, ['bzt']);
  cup.setCup(c);
  assert.deepEqual(cup.loadCup(), c);
  c = cup.undoTurn(c);
  assert.equal(cup.nextTurn(c).player, 1);
  assert.equal(cup.undoTurn({ ...c, counted: true }).turns.length, 1);
  for (const bad of ['', '{', '[]', '{"players":[],"games":[],"turns":[]}', '{"players":[null],"games":[],"turns":[]}']) {
    localStorage.setItem('arcade.cup.v1', bad);
    assert.equal(cup.loadCup(), null, bad);
  }
  assert.deepEqual([cup.better(c, 'bzt', 5, 3), cup.better(c, 'tetrox', 5, 3), cup.better(c, 'bzt', null, 3), cup.better(c, 'bzt', 0, null)], [3, 5, 3, 0]);
});

test('drawing keeps games apart', () => {
  const ids = catalog.map((g) => g.id);
  const d = cup.draw(ids, 5, ['tetrox']);
  assert.equal(new Set(d).size, 5);
  assert.equal(d[0], 'tetrox');
  assert.equal(cup.draw(['a', 'b'], 3).length, 2);
});

test('stamps belong to one player, and a new player starts with an empty card', async () => {
  st.stampGame('', 'tetrox');
  st.stampGame('', 'tetrox');
  assert.deepEqual(Object.keys(state.settings.stamps.tried), ['tetrox']);
  assert.equal(state.toasts.length, 1); // the first badge
  const a = pl.addPlayer('Anna'), me = pl.addPlayer('Me', true);
  await pl.usePlayer(a.id);
  assert.deepEqual(state.settings.stamps.tried, {});
  st.stampGame(me.id, 'paxmax'); // somebody else's turn in a cup
  assert.deepEqual(state.settings.stamps.tried, {});
  await pl.usePlayer(me.id);
  assert.deepEqual(Object.keys(state.settings.stamps.tried), ['tetrox', 'paxmax']);
});

test('badges', () => {
  const got = () => st.badges(state.settings.stamps).filter((b) => b.got).map((b) => b.id);
  assert.deepEqual(got(), []);
  const cats = new Set();
  for (const g of catalog) if (g.categories.some((c) => !cats.has(c))) { g.categories.forEach((c) => cats.add(c)); st.stampGame('', g.id); }
  assert.ok(got().includes('categories'));
  for (const g of catalog) st.stampGame('', g.id);
  assert.deepEqual(got(), ['first', 'ten', 'half', 'all', 'categories', 'together']);
  for (let i = 1; i <= 7; i++) { st.stampDaily('', '2026-12-0' + i); st.stampDaily('', '2026-12-0' + i); }
  st.stampCup('', false);
  assert.ok(got().includes('week') && got().includes('cup') && !got().includes('winner'));
  st.stampCup('', true);
  assert.equal(got().length, st.BADGES.length);
});

test('surprise me prefers games without a stamp', () => {
  const list = catalog.slice(0, 3), s = { tried: { [list[0].id]: 'x', [list[1].id]: 'x' } };
  assert.deepEqual(st.surprise(list, s, ''), { game: list[2], fresh: true });
  assert.equal(st.surprise(list, s, list[2].id).game, list[2]); // the only one left
  assert.equal(st.surprise(list, { tried: { ...s.tried, [list[2].id]: 'x' } }, list[0].id, () => 0).game, list[1]);
  assert.equal(st.surprise([], s, ''), null);
});
