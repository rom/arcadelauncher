// Translations. The English text is the key: t('Play') shows "Play" in
// English and the entry for "Play" in web/i18n/<lang>.json otherwise, so a
// missing translation falls back to English instead of showing a key.
//
//   t('{n} games', { n: 3 })        placeholders in braces
//   tp(n, '{n} game', '{n} games')  singular / plural
//   th('Press {key} to try it', { key: html`<kbd>F8</kbd>` })
//                                   placeholders that are markup
//   N_('Arcade order')              marks text that is translated later
//                                   with t(), e.g. in a list defined at load
//
// Keep the first argument a plain single-quoted string: a test reads these
// calls from the source and checks every language file against them.
import { set } from './store.js';

export const LANGS = [
  ['en', 'English'],
  ['sv', 'Svenska'],
];

const LOCALES = { en: 'en-GB', sv: 'sv-SE' };

let dict = {};
let cur = 'en';

export const N_ = (s) => s;

export function lang() {
  return cur;
}

// locale is the BCP 47 locale for dates and numbers.
export function locale() {
  return LOCALES[cur] || 'en-GB';
}

export function supported(code) {
  return LANGS.some(([k]) => k === code);
}

// detectLang picks the setting, else the browser's first supported language.
export function detectLang(setting) {
  if (setting && supported(setting)) return setting;
  const prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
  for (const p of prefs) {
    const base = String(p).toLowerCase().split('-')[0];
    if (base === 'nb' || base === 'nn' || base === 'no' || base === 'da') continue;
    if (supported(base)) return base;
  }
  return 'en';
}

// loadLang fetches a language file and re-renders the UI in it.
export async function loadLang(code) {
  if (!supported(code)) code = 'en';
  let d = {};
  if (code !== 'en') {
    try {
      const r = await fetch(`i18n/${code}.json`, { cache: 'no-cache' });
      if (r.ok) d = await r.json();
    } catch { /* offline: stay in English */ }
  }
  dict = d;
  cur = code;
  document.documentElement.lang = code;
  set({ lang: code });
}

function fill(s, params) {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

export function t(key, params) {
  const s = dict[key];
  return fill(typeof s === 'string' && s ? s : key, params);
}

export function tp(n, one, other, params) {
  return t(n === 1 ? one : other, { n, ...params });
}

// th returns the translation as an array of text and the given markup, for
// sentences with a key, a link or bold text inside.
export function th(key, params) {
  const s = dict[key];
  return (typeof s === 'string' && s ? s : key).split(/(\{\w+\})/).filter(Boolean)
    .map((p) => {
      const m = /^\{(\w+)\}$/.exec(p);
      return m && params && m[1] in params ? params[m[1]] : p;
    });
}

// num formats a number for the current language.
export function num(n) {
  return typeof n === 'number' ? n.toLocaleString(locale()) : '';
}

// gameText is a game's catalog text in the current language: the catalog
// may carry translations of the tagline, description, genre, tags and
// controls; anything missing stays as written.
export function gameText(g) {
  const tr = (g && g.translations && g.translations[cur]) || {};
  const pick = (k) => (tr[k] ? tr[k] : g[k]);
  const controls = (g.controls || []).map((c, i) => ({ ...c, ...((tr.controls && tr.controls[i]) || {}) }));
  const tags = (g.tags || []).map((x, i) => (tr.tags && tr.tags[i]) || x);
  return { tagline: pick('tagline'), description: pick('description'), genre: pick('genre'), players: tr.players || g.players, tags, controls };
}
