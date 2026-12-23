// The search field, the filter panel and the line that says what is
// filtered, above every view of the game list.
import { html, useEffect } from '../lib.js';
import { state, set } from '../store.js';
import { sfx } from '../sfx.js';
import { moveFocus } from '../nav.js';
import { t, tp, th } from '../i18n.js';
import { CATEGORIES, CRITERIA_GROUPS, categoryLabel, criterionLabel, filterOn, matches } from '../criteria.js';
import { ALL, HIDDEN, library, openView, folderGames, visibleGames, setFilter, clearFilter, toggleFilter, countWith } from '../library.js';

const open = (on) => { sfx.move(); set({ filterOpen: on }); };

export function focusSearch() {
  const el = document.getElementById('gsearch');
  if (!el) return false;
  el.focus();
  el.select();
  return true;
}

// navFilters steers the open panel with the arrow keys or a gamepad.
export function navFilters(b, repeat) {
  const root = document.getElementById('fpanel');
  if (!root) return false;
  if (moveFocus(root, b)) { sfx.move(); return true; }
  if (b === 'a' || b === 'start') {
    const el = document.activeElement;
    if (!repeat && root.contains(el)) el.click();
    return true;
  }
  if (b === 'b' || b === 'filter') { open(false); return true; }
  if (b === 'x') { sfx.back(); clearFilter(); return true; }
  // the other buttons would change the list behind the panel
  return b !== 'search';
}

export function SearchTools() {
  const f = state.filter;
  const n = f.cats.length + f.crit.length;
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (f.q) setFilter({ q: '' }); else e.target.blur();
    } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
      // back to the games: the arrow keys choose among what was found
      e.preventDefault();
      e.stopPropagation();
      e.target.blur();
    }
  };
  return html`
    <div class="gsearch">
      <input id="gsearch" type="text" inputmode="search" autocomplete="off" spellcheck="false" maxlength="80" value=${f.q}
        placeholder=${t('Search games')} aria-label=${t('Search games')}
        onInput=${(e) => setFilter({ q: e.target.value })} onKeyDown=${onKey} />
      ${f.q && html`<button class="gsearch-x" title=${t('Clear the search')} aria-label=${t('Clear the search')} onClick=${() => { setFilter({ q: '' }); focusSearch(); }}>✕</button>`}
    </div>
    <button class=${'btn small ghost ftoggle' + (n ? ' on' : '')} aria-expanded=${state.filterOpen} aria-controls="fpanel" onClick=${() => open(!state.filterOpen)}>
      ${t('Filter')}${n > 0 && html` <b>${n}</b>`}
    </button>`;
}

function Choice({ group, id, label, hint }) {
  const on = state.filter[group].includes(id);
  const n = countWith(group, id);
  return html`
    <button type="button" class=${'fchip' + (on ? ' on' : '') + (n || on ? '' : ' none')} aria-pressed=${on} title=${hint}
      onClick=${() => { sfx.move(); toggleFilter(group, id); }}>${label} <b>${n}</b></button>`;
}

export function FilterPanel() {
  useEffect(() => {
    const root = document.getElementById('fpanel');
    root.querySelector('.fchip').focus({ preventScroll: true });
    root.scrollIntoView({ block: 'nearest' }); // the showcase has it at the bottom
  }, []);
  return html`
    <div class="fpanel panel" id="fpanel" role="group" aria-label=${t('Filter games')}>
      <div class="fgroup" role="group" aria-label=${t('Category')}>
        <h3>${t('Category')} <small>${t('any of these')}</small></h3>
        <div class="fchips">${CATEGORIES.map((c) => html`<${Choice} key=${c.id} group="cats" id=${c.id} label=${t(c.label)} />`)}</div>
      </div>
      ${CRITERIA_GROUPS.map((g) => html`
        <div class="fgroup" role="group" aria-label=${t(g.label)} key=${g.label}>
          <h3>${t(g.label)} <small>${t('all of these')}</small></h3>
          <div class="fchips">${g.items.map((c) => html`<${Choice} key=${c.id} group="crit" id=${c.id} label=${t(c.label)} hint=${t(c.hint)} />`)}</div>
        </div>`)}
      <div class="row fend">
        <button type="button" class="btn small" onClick=${() => open(false)}>${t('Done')}</button>
        <button type="button" class="btn small ghost" disabled=${!filterOn(state.filter)} onClick=${() => { sfx.back(); clearFilter(); const el = document.querySelector('#fpanel .fchip'); if (el) el.focus(); }}>${t('Clear all')}</button>
        <button type="button" class="btn small ghost" onClick=${() => { sfx.move(); set({ view: 'help', filterOpen: false }); }}>${t('How it works')}</button>
      </div>
    </div>`;
}

// FilterLine: how many games are shown and why, with a ✕ on each choice.
export function FilterLine() {
  const f = state.filter;
  if (!filterOn(f)) return null;
  const drop = (label, fn) => html`<button class="fchip on" title=${t('Remove')} onClick=${() => { sfx.back(); fn(); }}>${label} ✕</button>`;
  return html`
    <div class="fline">
      <span class="small" role="status">${tp(folderGames().length, 'Showing {shown} of {n} game', 'Showing {shown} of {n} games', { shown: visibleGames().length })}</span>
      ${f.q.trim() && drop('“' + f.q.trim() + '”', () => setFilter({ q: '' }))}
      ${f.cats.map((c) => drop(categoryLabel(c), () => toggleFilter('cats', c)))}
      ${f.crit.map((c) => drop(criterionLabel(c), () => toggleFilter('crit', c)))}
      <button class="linkish small" onClick=${() => { sfx.back(); clearFilter(); }}>${t('Clear all')}</button>
    </div>`;
}

// NoMatch explains an empty result and offers the ways out.
export function NoMatch() {
  const f = state.filter;
  const lib = library();
  const hidden = new Set(lib.hidden);
  const elsewhere = lib.folder === ALL ? 0 : state.games.filter((g) => !hidden.has(g.id) && matches(g, f)).length;
  const inHidden = lib.folder === HIDDEN ? 0 : state.games.filter((g) => hidden.has(g.id) && matches(g, f)).length;
  const why = [f.q.trim() && '“' + f.q.trim() + '”', f.cats.map(categoryLabel).join(t(' or ')), ...f.crit.map(criterionLabel)].filter(Boolean).join(' + ');
  return html`
    <div class="hero-empty panel" role="status">
      <h2>${t('No game matches')}</h2>
      <p>${th('Nothing here fits {filter}.', { filter: html`<b>${why}</b>` })}</p>
      ${inHidden > 0 && html`<p class="small">${tp(inHidden, '{n} hidden game fits.', '{n} hidden games fit.')} <button class="linkish" onClick=${() => openView(HIDDEN)}>${t('Show hidden games')}</button></p>`}
      <div class="row fend">
        <button class="btn small" onClick=${() => { sfx.back(); clearFilter(); }}>${t('Clear all')}</button>
        ${elsewhere > 0 && html`<button class="btn small ghost" onClick=${() => { sfx.move(); openView(ALL); }}>${tp(elsewhere, 'Look in All games ({n})', 'Look in All games ({n})')}</button>`}
      </div>
    </div>`;
}
