// The help tab: how to find games, and what the rest of the menu does.
import { html } from '../lib.js';
import { state, set } from '../store.js';
import { t, th, tp, N_ } from '../i18n.js';
import { CATEGORIES, CRITERIA_GROUPS } from '../criteria.js';
import { SORTS } from '../library.js';
import { keyLabel } from '../settings.js';

// navHelp scrolls the page with a gamepad (keys scroll by themselves).
export function navHelp(b) {
  const el = document.querySelector('.main');
  if (!el || (b !== 'up' && b !== 'down')) return false;
  el.scrollBy({ top: (b === 'up' ? -1 : 1) * el.clientHeight * 0.4, behavior: state.settings.motion ? 'smooth' : 'auto' });
  return true;
}

const K = ({ children }) => html`<kbd>${children}</kbd>`;
const Q = ({ children }) => html`<code class="hq">${children}</code>`;

const SORT_HINT = {
  arcade: N_('The order of the arcade\'s catalog.'),
  az: N_('By title.'),
  za: N_('By title, backwards.'),
  category: N_('By main category, with a heading for each. A game in several categories stands under the first one.'),
  multi: N_('Games for two or more people come first, then games for one.'),
  online: N_('Games you can play over the network come first.'),
  players: N_('Games with room for the most people come first, with a heading for each number.'),
  popular: N_('The most played games come first. It counts the plays of everybody in this arcade: half a minute in a game, or a finished round.'),
  newest: N_('By release date.'),
  oldest: N_('By release date, oldest first.'),
};

export function Help() {
  const games = state.games;
  const go = (view) => html`<button class="linkish" onClick=${() => set({ view: 'games', ...view })}>${t('Games')}</button>`;
  return html`
    <section class="settings help">
      <h1>${t('Help')}</h1>
      <div class="set-grid">

        <div class="panel wide">
          <h2>${t('Filter by category and criteria')}</h2>
          <p>${th('Open {games} and press {filter} above the game list ({key} on the keyboard, LT or RT on a gamepad).', { games: go({ filterOpen: true }), filter: html`<b>${t('Filter')}</b>`, key: html`<${K}>C<//>` })}</p>
          <ul>
            <li>${th('{category}: choose one or more. A game is shown when it is in {any} of them.', { category: html`<b>${t('Category')}</b>`, any: html`<b>${t('any')}</b>` })}</li>
            <li>${th('Criteria, such as Multiplayer or Online play: a game is shown when {all} of them fit.', { all: html`<b>${t('all')}</b>` })}</li>
            <li>${t('Categories, criteria and the search work together. Card games + Online play shows card games you can play online.')}</li>
            <li>${t('The number on each choice is how many games it leads to.')}</li>
            <li>${t('What is chosen stands above the games, each with a ✕ that removes it. Clear all removes everything.')}</li>
            <li>${t('A filter looks in the open folder. Open All games to look everywhere. Hidden games stay hidden.')}</li>
            <li>${t('Filters and the search are gone when the arcade is opened again or the player changes. The sort order, the folder and the view are kept.')}</li>
          </ul>
        </div>

        <div class="panel">
          <h2>${t('Search')}</h2>
          <p>${th('Type in the search field, or press {key} to get there. It looks at title, description, tags, category and criteria, in your language and in English.', { key: html`<${K}>/<//>` })}</p>
          <p>${th('{enter} or {down} goes back to the games. {esc} empties the field.', { enter: html`<${K}>Enter<//>`, down: html`<${K}>↓<//>`, esc: html`<${K}>Esc<//>` })}</p>
          <dl class="hdl">
            <dt><${Q}>${t('multiplayer')}<//></dt><dd>${t('games for two or more people')}</dd>
            <dt><${Q}>${t('online cards')}<//></dt><dd>${t('several words: all of them must fit')}</dd>
            <dt><${Q}>${t('players:4')}<//></dt><dd>${t('room for at least four people')}</dd>
            <dt><${Q}>${t('category:puzzle')}<//></dt><dd>${t('looks at the category only')}</dd>
            <dt><${Q}>${t('racing -online')}<//></dt><dd>${t('a minus leaves out games that fit the word')}</dd>
          </dl>
        </div>

        <div class="panel">
          <h2>${t('Sort')}</h2>
          <p>${th('Choose the order in the {sort} menu, or press {key} (Y on a gamepad) for the next one. Your favourites stand first when that is switched on in Settings.', { sort: html`<b>${t('Sort')}</b>`, key: html`<${K}>R<//>` })}</p>
          <dl class="hdl">
            ${SORTS.map(([k, label]) => html`<dt>${t(label)}</dt><dd>${t(SORT_HINT[k])}</dd>`)}
          </dl>
        </div>

        <div class="panel">
          <h2>${t('The categories')}</h2>
          <p class="small">${t('Every game has one or more. Choose one to see its games.')}</p>
          <div class="fchips">
            ${CATEGORIES.map((c) => html`<button class="fchip" onClick=${() => set({ view: 'games', filterOpen: false, filter: { q: '', cats: [c.id], crit: [] } })}>
              ${t(c.label)} <b>${games.filter((g) => (g.categories || []).includes(c.id)).length}</b></button>`)}
          </div>
        </div>

        <div class="panel">
          <h2>${t('The criteria')}</h2>
          <dl class="hdl">
            ${CRITERIA_GROUPS.flatMap((x) => x.items).map((c) => html`
              <dt><button class="linkish" onClick=${() => set({ view: 'games', filterOpen: false, filter: { q: '', cats: [], crit: [c.id] } })}>${t(c.label)}</button></dt>
              <dd>${t(c.hint)} <span class="small">${tp(games.filter(c.test).length, '{n} game', '{n} games')}</span></dd>`)}
          </dl>
        </div>

        <div class="panel">
          <h2>${t('Players')}</h2>
          <ul>
            <li>${t('A saved player has their own settings: language, theme, sort order, view, favourites, folders, hidden games, keys, sound and text size.')}</li>
            <li>${t('With at least one saved player, the arcade asks who is playing when it is opened. You can also create a new player there, or skip and play without one.')}</li>
            <li>${t('Changes are saved to the player in use. Without a player they are saved to this browser.')}</li>
            <li>${th('Your name or {button} at the top right changes player. Settings has the list of players, where you can delete one.', { button: html`<b>⇄</b>` })}</li>
            <li>${t('Players are kept in this browser on this device. Another browser has its own, and clearing the browser\'s data deletes them.')}</li>
            <li>${t('A player has no password. The child lock is the same for every player and for playing without one.')}</li>
          </ul>
        </div>

        <div class="panel">
          <h2>${t('Arcade Cup')}</h2>
          <p>${t('The tab has three things: a cup for an evening together, the game of the day, and your stamp card.')}</p>
          <ul>
            <li>${t('Cup night: 2 to 8 people take turns at this screen, in 3 to 5 games. The placement in each game gives points, so any games can be mixed. Nothing is sent to other screens.')}</li>
            <li>${t('The arcade reads the score when a round ends. You can correct it, type it in yourself, or undo the last turn.')}</li>
            <li>${t('Game of the day: the same game and difficulty for everybody in this arcade. The table is empty again at midnight.')}</li>
            <li>${t('🎲 Surprise me picks a game without a stamp among the games being shown, so it follows the folder and the filter.')}</li>
          </ul>
        </div>

        <div class="panel">
          <h2>${t('Folders and views')}</h2>
          <ul>
            <li>${t('The folder bar holds all games, your favourites, your own folders and the games you have hidden.')}</li>
            <li>${t('☆ Favourite, 📁 Folders and 🙈 Hide on a game put it where you want it. You can also drag its card onto a folder.')}</li>
            <li>${t('The list can be a showcase, a big or small gallery, or a table. Search, filter and sort work in all of them.')}</li>
          </ul>
        </div>

        <div class="panel">
          <h2>${t('Keys and gamepad')}</h2>
          <table class="hkeys">
            <thead><tr><th>${t('Key')}</th><th>${t('Gamepad')}</th><th></th></tr></thead>
            <tbody>
              <tr><td><${K}>←<//><${K}>→<//><${K}>↑<//><${K}>↓<//></td><td>${t('D-pad, stick')}</td><td>${t('choose a game or a filter')}</td></tr>
              <tr><td><${K}>Enter<//></td><td>A</td><td>${t('play, or switch a filter on or off')}</td></tr>
              <tr><td><${K}>C<//></td><td>LT / RT</td><td>${t('open or close the filter')}</td></tr>
              <tr><td><${K}>/<//></td><td>–</td><td>${t('search')}</td></tr>
              <tr><td><${K}>F<//></td><td>X</td><td>${t('next folder; in the filter: clear all')}</td></tr>
              <tr><td><${K}>R<//></td><td>Y</td><td>${t('next sort order')}</td></tr>
              <tr><td><${K}>V<//></td><td>Select</td><td>${t('next view')}</td></tr>
              <tr><td><${K}>Q<//><${K}>E<//></td><td>LB / RB</td><td>${t('switch tab')}</td></tr>
              <tr><td><${K}>Esc<//></td><td>B</td><td>${t('back; close the filter')}</td></tr>
            </tbody>
          </table>
        </div>

        <div class="panel">
          <h2>${t('In a game')}</h2>
          <ul>
            <li>${th('Hold {esc}, or Select + Start on a gamepad, to come back to the arcade.', { esc: html`<${K}>Esc<//>` })}</li>
            <li>${th('{key} opens the arcade menu inside any game.', { key: html`<${K}>F9<//>` })}</li>
            ${state.settings.bossKey && html`<li>${th('{key} is boss mode: it hides the game behind a work screen, and brings it back.', { key: html`<${K}>${keyLabel(state.settings.bossKey)}<//>` })}</li>`}
          </ul>
        </div>
      </div>
    </section>`;
}
