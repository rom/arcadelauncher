import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { storage } from './setup.mjs';
import { state, set } from '../js/store.js';
import { loadSettings } from '../js/settings.js';
import { patchSettings, setSort } from '../js/library.js';
import { setLanguage } from '../js/settings-actions.js';
import * as pl from '../js/players.js';

beforeEach(async () => {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
  set({ players: [], config: { run: 'run1' } });
  await pl.usePlayer('');
});

test('the first player starts with the settings there were before', async () => {
  localStorage.setItem('arcade.settings.v1', JSON.stringify({ theme: 'pcb1', layout: 'table', library: { favs: ['tetrox'], sort: 'az' } }));
  const p = pl.addPlayer('Anna');
  await pl.usePlayer(p.id);
  assert.equal(state.settings.theme, 'pcb1');
  assert.equal(state.settings.layout, 'table');
  assert.equal(state.settings.library.sort, 'az');
  assert.deepEqual(state.settings.library.favs, ['tetrox']);
});

test('two players and the browser keep their settings apart', async () => {
  const a = pl.addPlayer('Anna'), b = pl.addPlayer('Bo');
  await pl.usePlayer(a.id);
  patchSettings({ theme: 'park1', layout: 'big' });
  setSort('za');
  await setLanguage('sv');
  await pl.usePlayer(b.id);
  assert.equal(state.settings.theme, '');
  assert.equal(state.lang, 'en');
  patchSettings({ theme: 'retro80' });
  await pl.usePlayer(a.id);
  assert.deepEqual([state.settings.theme, state.settings.layout, state.settings.library.sort, state.lang], ['park1', 'big', 'za', 'sv']);
  await pl.usePlayer('');
  assert.equal(loadSettings().theme, '');
  assert.equal(state.lang, 'en');
});

test('changing players drops the settings token and the filters', async () => {
  const p = pl.addPlayer('Anna');
  set({ settingsUnlocked: true, lockToken: 'secret', lock: { master: true, games: { tetrox: {} } }, filter: { q: 'x', cats: [], crit: [] } });
  await pl.usePlayer(p.id);
  assert.equal(state.settingsUnlocked, false);
  assert.equal(state.lockToken, '');
  assert.equal(state.filter.q, '');
  assert.deepEqual(state.lock, { master: true, games: { tetrox: {} } }, 'the lock itself stays');
});

test('names are unique, and rename and delete work', async () => {
  const a = pl.addPlayer('Anna');
  pl.addPlayer('Bo');
  assert.equal(pl.addPlayer('anna'), null);
  assert.equal(pl.renamePlayer(a.id, 'BO'), false);
  assert.equal(pl.renamePlayer(a.id, 'Ann'), true);
  await pl.usePlayer(a.id);
  patchSettings({ theme: 'park1' });
  await pl.removePlayer(a.id);
  assert.equal(state.player, '');
  assert.equal(state.settings.theme, '');
  assert.deepEqual(state.players.map((p) => p.name), ['Bo']);
  assert.ok(!localStorage.keys().some((k) => k.includes(a.id)), 'the settings are gone too');
});

test('a tab remembers its player until the arcade restarts', () => {
  const p = pl.addPlayer('Anna');
  assert.equal(pl.rememberedPlayer('run1'), null);
  pl.rememberPlayer(p.id);
  assert.equal(pl.rememberedPlayer('run1'), p.id);
  assert.equal(pl.rememberedPlayer('run2'), null);
  pl.rememberPlayer('');
  assert.equal(pl.rememberedPlayer('run1'), '');
});

test('broken storage is survived', () => {
  for (const bad of ['{', '{}', '[null, 3, {"id": "../x", "name": "a"}, {"id": "p1"}]']) {
    localStorage.setItem('arcade.players.v1', bad);
    assert.deepEqual(pl.loadPlayers(), []);
  }
  globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
  assert.equal(pl.addPlayer('Anna'), null);
});

test('names to join with fit the server\'s limit', () => {
  assert.deepEqual(pl.nameTries('Anna').slice(0, 2), ['Anna', 'Anna 2']);
  for (const n of pl.nameTries('Sixteen letters!')) assert.ok(n.length <= 16, n);
});
