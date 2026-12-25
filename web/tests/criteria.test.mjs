import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from './setup.mjs';
import { state, set } from '../js/store.js';
import { loadLang } from '../js/i18n.js';
import { CATEGORIES, CRITERIA, NO_FILTER, matches, sortGames, sortGroup, terms, playersMax, isMulti } from '../js/criteria.js';
import { loadSettings } from '../js/settings.js';
import * as lib from '../js/library.js';

const find = (f) => catalog.filter((g) => matches(g, { ...NO_FILTER, ...f })).map((g) => g.id);
const sameIds = (a, b) => assert.deepEqual([...a].sort(), [...b].sort());

test('every category and criterion has games, and no filter shows all', () => {
  for (const c of CATEGORIES) assert.ok(find({ cats: [c.id] }).length > 0, c.id);
  for (const c of CRITERIA) assert.ok(find({ crit: [c.id] }).length > 0, c.id);
  assert.equal(find({}).length, catalog.length);
});

test('categories widen, criteria narrow, and they combine', () => {
  const cards = find({ cats: ['cards'] }), board = find({ cats: ['board'] });
  sameIds(find({ cats: ['cards', 'board'] }), new Set([...cards, ...board]));
  sameIds(find({ cats: ['cards'], crit: ['online'] }), ['kortbordet']);
  sameIds(find({ crit: ['online', 'coop'] }), ['battleofbritain', 'donutdash', 'lords-of-the-lowlands', 'rivets-n-ruin', 'slingshot-salvage']);
  assert.deepEqual(find({ cats: ['fighting'], crit: ['online'] }), []);
});

test('multiplayer means more than one player', () => {
  for (const g of catalog) assert.equal(isMulti(g), playersMax(g) > 1, g.id);
  // a catalog entry of your own without labels still works
  const own = { id: 'x', title: 'Own', players: '1-3' };
  assert.ok(matches(own, { q: 'own multiplayer', cats: [], crit: ['multi', 'single'] }));
});

test('search: names anywhere, all words, minus, players and category', () => {
  sameIds(find({ q: 'SUDOKU' }), ['supersudoku']);
  sameIds(find({ q: 'online cards' }).filter((id) => id === 'kortbordet'), ['kortbordet']);
  sameIds(find({ q: 'multiplayer' }).filter((id) => !isMulti(catalog.find((g) => g.id === id))), []);
  assert.ok(find({ q: 'multiplayer' }).length === find({ crit: ['multi'] }).length);
  sameIds(find({ q: 'players:8' }), ['donutdash', 'lords-of-the-lowlands', 'kortbordet', 'geoquiz', 'puttluck']);
  sameIds(find({ q: 'category:puzzle' }), find({ cats: ['puzzle'] }));
  const racing = find({ q: 'category:racing' });
  sameIds(find({ q: 'category:racing -multiplayer' }), racing.filter((id) => !isMulti(catalog.find((g) => g.id === id))));
  assert.ok(find({ q: 'co-op' }).includes('greatsisters'));
  assert.deepEqual(find({ q: 'zzzz' }), []);
  // unfinished terms do not empty the list while typing
  for (const q of ['players:', 'category:', '-', '  ', 'players:x']) assert.equal(find({ q }).length, catalog.length, q);
  assert.deepEqual(terms('-players:4'), [{ not: true, players: 4 }]);
});

test('search does not trip over special characters', () => {
  for (const q of ['(', '[a-z]', '.*', '\\', '<b>', '"', '__proto__', 'constructor:x']) assert.ok(Array.isArray(find({ q })));
});

test('Swedish: both languages are searched', async () => {
  await loadLang('sv');
  assert.ok(find({ q: 'kortspel' }).includes('kortbordet'));
  sameIds(find({ q: 'kategori:pussel' }), find({ cats: ['puzzle'] }));
  sameIds(find({ q: 'spelare:8' }), find({ q: 'players:8' }));
  assert.equal(find({ q: 'flerspelare' }).length, find({ crit: ['multi'] }).length);
  assert.ok(find({ q: 'puzzle' }).includes('tetrox'));
  assert.ok(find({ q: 'fragesport' }).includes('geoquiz'), 'without accents');
  await loadLang('en');
});

test('sorting: groups stand together and nothing gets lost', () => {
  for (const [sort] of lib.SORTS) {
    const out = sortGames(catalog, sort);
    sameIds(out.map((g) => g.id), catalog.map((g) => g.id));
    const heads = out.map((g) => sortGroup(g, sort)).filter((h, i, a) => h !== a[i - 1]);
    assert.equal(new Set(heads).size, heads.length, sort + ': a heading comes twice');
  }
  const n = sortGames(catalog, 'players').map(playersMax);
  assert.deepEqual(n, [...n].sort((a, b) => b - a));
});

test('popularity: most played first, then by title', () => {
  const g = (id, title, plays) => ({ id, title, plays });
  const list = [g('a', 'Zeta', 0), g('b', 'Beta', 2), g('c', 'Alpha'), g('d', 'Delta', 11), g('e', 'Able', 2)];
  assert.deepEqual(sortGames(list, 'popular').map((x) => x.id), ['d', 'e', 'b', 'c', 'a']);
});

test('the lobby list: folder, filter, favourites first, counts', () => {
  set({ settings: loadSettings(), games: catalog, filter: NO_FILTER });
  lib.setFav('tetrox', true);
  lib.setHidden('crishcrash', true);
  lib.toggleFilter('cats', 'puzzle');
  const ids = lib.visibleGames().map((g) => g.id);
  assert.equal(ids[0], 'tetrox');
  assert.ok(!ids.includes('crishcrash'), 'hidden games stay hidden');
  assert.equal(lib.countWith('cats', 'puzzle'), ids.length);
  lib.toggleFilter('crit', 'online');
  assert.deepEqual(lib.visibleGames().map((g) => g.id), ['nomemory']);
  assert.equal(lib.selectedGame().id, 'nomemory');
  lib.setFilter({ q: 'zzz' });
  assert.equal(lib.visibleGames().length, 0);
  assert.equal(lib.selectedGame(), null);
  lib.clearFilter();
  assert.equal(lib.visibleGames().length, catalog.length - 1);
  assert.deepEqual(state.filter, NO_FILTER);
});
