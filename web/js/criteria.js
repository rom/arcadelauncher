// What games can be searched, filtered and sorted by: categories, criteria
// (facts such as "online") and the search text. Categories and features
// come from the catalog (configs/arcade.json); the ids must match
// config.Categories and config.Features on the server (a test checks it).
// This file only answers questions about games: the state is in library.js.
import { N_, t, gameText } from './i18n.js';

export const CATEGORIES = [
  { id: 'action', label: N_('Action') },
  { id: 'arcade', label: N_('Arcade classics') },
  { id: 'shooter', label: N_('Shooters') },
  { id: 'platformer', label: N_('Platformers') },
  { id: 'racing', label: N_('Racing') },
  { id: 'fighting', label: N_('Fighting') },
  { id: 'sports', label: N_('Sports') },
  { id: 'puzzle', label: N_('Puzzles') },
  { id: 'board', label: N_('Board & dice') },
  { id: 'cards', label: N_('Card games') },
  { id: 'strategy', label: N_('Strategy') },
  { id: 'words', label: N_('Words & quiz') },
];

// Facts from the catalog. words: more ways to search for it, in both
// languages.
export const FEATURES = [
  { id: 'single', label: N_('Single player'), hint: N_('One person can play, often against the computer.'), words: 'singleplayer solo ensam enspelare' },
  { id: 'local', label: N_('Same screen'), hint: N_('Several people play at one screen, at the same time or in turns.'), words: 'local lokalt hotseat' },
  { id: 'online', label: N_('Online play'), hint: N_('People play together over the network, each at their own screen.'), words: 'network nätet nätverk' },
  { id: 'coop', label: N_('Co-op'), hint: N_('People can play on the same side.'), words: 'coop cooperative samarbete tillsammans' },
  { id: 'versus', label: N_('Against each other'), hint: N_('People can play against each other.'), words: 'versus pvp duell' },
  { id: '3d', label: N_('3D view'), hint: N_('The game is in 3D or can switch to it.'), words: '3d' },
  { id: 'editor', label: N_('Level editor'), hint: N_('Build levels or tables of your own.'), words: 'editor banredigerare' },
];

export function playersMax(g) {
  return Math.max(0, ...(String(g.players || '').match(/\d+/g) || []).map(Number));
}

const feature = (g, id) => (g.features || []).includes(id);

// A game without features (a catalog entry of your own) is judged by its
// number of players.
export function isMulti(g) {
  return feature(g, 'local') || feature(g, 'online') || playersMax(g) > 1;
}

const FEATURE = Object.fromEntries(FEATURES.map((f) => [f.id, { ...f, test: (g) => feature(g, f.id) }]));

// The criteria on offer: the features plus what follows from other catalog
// fields, in the groups of the filter panel.
export const CRITERIA_GROUPS = [
  { label: N_('Who plays'), items: [
    { ...FEATURE.single, test: (g) => feature(g, 'single') || !(g.features || []).length },
    { id: 'multi', label: N_('Multiplayer'), hint: N_('Two or more people can play, at one screen or online.'), words: 'multiplayer flerspelare', test: isMulti },
    { id: 'four', label: N_('4 or more players'), hint: N_('Room for at least four people.'), words: 'party', test: (g) => playersMax(g) >= 4 },
    FEATURE.local, FEATURE.online, FEATURE.coop, FEATURE.versus,
  ] },
  { label: N_('The game'), items: [
    FEATURE['3d'], FEATURE.editor,
    { id: 'pad', label: N_('Own gamepad support'), hint: N_('The game reads the gamepad itself. The other games get it through the arcade.'), words: 'gamepad handkontroll', test: (g) => !!g.nativeGamepad },
  ] },
];
export const CRITERIA = CRITERIA_GROUPS.flatMap((x) => x.items);

const CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const CRITERION = Object.fromEntries(CRITERIA.map((c) => [c.id, c]));

export const categoryLabel = (id) => (CATEGORY[id] ? t(CATEGORY[id].label) : t('Other'));
export const criterionLabel = (id) => t(CRITERION[id].label);
export const mainCategory = (g) => (g.categories || []).find((c) => CATEGORY[c]) || '';

// --- filter --------------------------------------------------------------------

// A filter is {q, cats, crit}: the search text, any of these categories,
// all of these criteria.
export const NO_FILTER = { q: '', cats: [], crit: [] };

export const filterOn = (f) => !!(f.q.trim() || f.cats.length || f.crit.length);

export function matches(g, f) {
  return (!f.cats.length || f.cats.some((c) => (g.categories || []).includes(c)))
    && f.crit.every((c) => CRITERION[c] && CRITERION[c].test(g))
    && matchesQuery(g, f.q);
}

// --- search --------------------------------------------------------------------

// fold makes text comparable: lower case, no accents ("Pokér" = "poker").
export const fold = (s) => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const PLAYERS_KEY = ['players', 'spelare'];
const CATEGORY_KEY = ['category', 'kategori'];

// terms splits a search into words. "-word" leaves games out, "players:4"
// asks for room for four, "category:cards" looks at the category only.
// The Swedish words work too, whatever the language.
export function terms(q) {
  return fold(q).split(/\s+/).map((w) => {
    const not = w.length > 1 && w[0] === '-';
    if (not) w = w.slice(1);
    const i = w.indexOf(':');
    const key = i > 0 ? w.slice(0, i) : '', val = i > 0 ? w.slice(i + 1) : '';
    if (PLAYERS_KEY.includes(key)) return /^\d+$/.test(val) ? { not, players: Number(val) } : null;
    if (CATEGORY_KEY.includes(key)) return val ? { not, category: val } : null;
    return w && w !== '-' ? { not, word: w } : null;
  }).filter(Boolean);
}

// What a word is looked for in. names: anywhere in it ("sudoku" finds
// SuperSudoku); prose: at the start of a word, so "art" does not find
// "start".
function haystack(g) {
  const tx = gameText(g);
  const cats = (g.categories || []).filter((c) => CATEGORY[c]).flatMap((c) => [c, CATEGORY[c].label, t(CATEGORY[c].label)]);
  const crit = CRITERIA.filter((c) => c.test(g)).flatMap((c) => [c.label, t(c.label), c.words]);
  const kinds = [g.genre, tx.genre, ...cats];
  return {
    category: fold(kinds.join(' ')),
    names: fold([g.title, ...kinds, ...(g.tags || []), ...tx.tags].join(' ')),
    prose: ' ' + fold([...crit, g.tagline, g.description, tx.tagline, tx.description].join(' ')).replace(/[^\p{L}\p{N}]+/gu, ' '),
  };
}

function matchesQuery(g, q) {
  const list = terms(q);
  if (!list.length) return true;
  const h = haystack(g);
  const hit = (x) => {
    if (x.players) return playersMax(g) >= x.players;
    if (x.category) return h.category.includes(x.category);
    // "co-op" and "2-player" are two words in the prose
    const w = x.word.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return h.names.includes(x.word) || (!!w && h.prose.includes(' ' + w));
  };
  return list.every((x) => hit(x) !== x.not);
}

// --- sort ----------------------------------------------------------------------

const byTitle = (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });
const first = (test) => (a, b) => Number(test(b)) - Number(test(a)) || byTitle(a, b);
const isOnline = (g) => feature(g, 'online');

// Games without a category go last.
function byCategory(a, b) {
  const x = mainCategory(a), y = mainCategory(b);
  if (!x !== !y) return x ? -1 : 1;
  return (x === y ? 0 : categoryLabel(x).localeCompare(categoryLabel(y))) || byTitle(a, b);
}

export function sortGames(list, sort) {
  const out = [...list];
  switch (sort) {
    case 'az': return out.sort(byTitle);
    case 'za': return out.sort((a, b) => byTitle(b, a));
    case 'category': return out.sort(byCategory);
    case 'multi': return out.sort(first(isMulti));
    case 'online': return out.sort(first(isOnline));
    case 'players': return out.sort((a, b) => playersMax(b) - playersMax(a) || byTitle(a, b));
    case 'popular': return out.sort((a, b) => (b.plays || 0) - (a.plays || 0) || byTitle(a, b));
    // games without a date go last either way
    case 'newest': return out.sort((a, b) => (b.released || '').localeCompare(a.released || '') || byTitle(a, b));
    case 'oldest': return out.sort((a, b) => (a.released || '\uffff').localeCompare(b.released || '\uffff') || byTitle(a, b));
    default: return out;
  }
}

// sortGroup is the heading a game stands under in the sort order, '' when
// the order has no headings.
export function sortGroup(g, sort) {
  switch (sort) {
    case 'category': return categoryLabel(mainCategory(g));
    case 'multi': return isMulti(g) ? t('Multiplayer') : t('For one player');
    case 'online': return isOnline(g) ? t('Online play') : t('Not online');
    case 'players': {
      const n = playersMax(g);
      return n > 1 ? t('Up to {n} players', { n }) : t('For one player');
    }
    default: return '';
  }
}
