import { html, useEffect, useRef, useState } from '../lib.js';
import { state, set, toast } from '../store.js';
import { fmt, prettyDetail } from '../util.js';
import { sfx } from '../sfx.js';
import {
  ALL, HIDDEN, FAVS, SORTS, LAYOUTS, FOLDER_NAME_MAX, visibleGames, selectedGame, views, openView, setSort, setLayout, countIn, folderById,
  addFolder, renameFolder, deleteFolder, inFolder, setInFolder, isHidden, setHidden, foldersOf, isFav, setFav, favFirstApplies,
} from '../library.js';
import { lockOn, isLocked, ownPin, unlockSettings, change } from '../childlock.js';
import { t, th, tp, N_, locale, gameText } from '../i18n.js';
import { filterOn, sortGroup } from '../criteria.js';
import { surprise } from '../stamps.js';
import { SearchTools, FilterPanel, FilterLine, NoMatch } from './filters.js';

const STATE_LABEL = { running: N_('Ready'), starting: N_('Starting'), stopped: N_('Sleeping'), crashed: N_('Restarting'), failed: N_('Offline') };

export function Cover({ game, big }) {
  const style = { '--accent': game.color || '#ff4fd8' };
  return html`
    <div class=${'cover' + (big ? ' big' : '')} style=${style}>
      <div class="cover-art">
        <span class="cover-glyph">${game.title.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()}</span>
      </div>
      ${game.cover && html`<img src=${'img/covers/' + game.cover} alt="" loading="lazy" onError=${(e) => (e.target.style.display = 'none')} />`}
    </div>`;
}

const DRAG = 'text/x-arcade-game';

function prettyDate(d) {
  const dt = d && new Date(d + 'T00:00:00');
  return dt && !isNaN(dt) ? dt.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}

// FolderName is the inline editor for a new or renamed folder.
function FolderName({ value, onDone }) {
  const [v, setV] = useState(value || '');
  const done = useRef(false);
  const finish = (ok) => { if (done.current) return; done.current = true; onDone(ok ? v : null); };
  return html`<input class="folder-input" value=${v} maxlength=${FOLDER_NAME_MAX} placeholder=${t('Folder name')} aria-label=${t('Folder name')}
    ref=${(el) => el && !el.dataset.f && (el.dataset.f = '1', el.focus(), el.select())}
    onInput=${(e) => setV(e.target.value)}
    onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); } }}
    onBlur=${() => finish(true)} />`;
}

// LibBar: folders (drop targets for cards), the sort order and folder tools.
const FOLDER_ICON = { [ALL]: '🕹️', [FAVS]: '⭐', [HIDDEN]: '🙈' };

// surpriseMe picks among the games being shown; a locked game is no surprise.
function surpriseMe() {
  const pick = surprise(visibleGames().filter((g) => !isLocked(g.id) && g.state !== 'failed'), state.settings.stamps, state.selectedId);
  if (!pick) { toast(t('No game to pick here.')); return; }
  sfx.coin();
  set({ selectedId: pick.game.id });
  toast(pick.fresh ? t('🎲 Try {game}! You have not played it.', { game: pick.game.title }) : t('🎲 You have played them all. Play {game} again?', { game: pick.game.title }));
}

function DailyPill() {
  const g = state.daily && state.daily.today && state.games.find((x) => x.id === state.daily.today.game);
  if (!g) return null;
  return html`<button class="btn small ghost" title=${t('Game of the day')} aria-label=${t('Game of the day') + ': ' + g.title} onClick=${() => { sfx.move(); set({ view: 'cup' }); }}>📅 ${g.title}</button>`;
}

function LibBar() {
  const lib = state.settings.library;
  const layout = state.settings.layout;
  const [editing, setEditing] = useState(null); // 'new' | folder id
  const [confirm, setConfirm] = useState(false);
  const [over, setOver] = useState(null);
  const cur = folderById(lib.folder);
  useEffect(() => setConfirm(false), [lib.folder]);

  function drop(e, id) {
    e.preventDefault();
    setOver(null);
    const gid = e.dataTransfer.getData(DRAG);
    if (!gid) return;
    sfx.select();
    if (id === HIDDEN) { setHidden(gid, true); toast(t('Hidden from the game list.')); return; }
    if (id === FAVS) { if (!isFav(gid)) { setFav(gid, true); toast(t('Added to your favourites.')); } return; }
    if (id === ALL) {
      // out of the folder being shown (or out of hiding, or out of the favourites)
      if (lib.folder === HIDDEN) setHidden(gid, false);
      else if (lib.folder === FAVS) setFav(gid, false);
      else if (cur) setInFolder(cur.id, gid, false);
      return;
    }
    if (!inFolder(id, gid)) { setInFolder(id, gid, true); toast(t('Added to {folder}.', { folder: folderById(id).name })); }
  }
  const dropProps = (id) => ({
    onDragOver: (e) => { if (e.dataTransfer.types.includes(DRAG)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(id); } },
    onDragLeave: () => setOver((x) => (x === id ? null : x)),
    onDrop: (e) => drop(e, id),
  });

  return html`
    <div class="libbar">
      <div class="folders" role="tablist" aria-label=${t('Folders')}>
        ${views().map((v) => editing === v.id ? html`<${FolderName} value=${v.name} onDone=${(name) => { setEditing(null); if (name != null) renameFolder(v.id, name); }} />` : html`
          <button role="tab" aria-selected=${lib.folder === v.id} ...${dropProps(v.id)}
            class=${'folder' + (lib.folder === v.id ? ' on' : '') + (over === v.id ? ' over' : '') + (v.id === HIDDEN ? ' hid' : v.id === FAVS ? ' fav' : v.id === ALL ? '' : ' user')}
            onClick=${() => { sfx.move(); openView(v.id); }}
            onDblClick=${() => { if (!FOLDER_ICON[v.id]) setEditing(v.id); }}>
            ${FOLDER_ICON[v.id] || '📁'} ${FOLDER_ICON[v.id] ? t(v.name) : v.name} <b>${countIn(v.id)}</b>
          </button>`)}
        ${editing === 'new'
          ? html`<${FolderName} onDone=${(name) => { setEditing(null); const id = name && addFolder(name); if (id) { sfx.select(); openView(id); } }} />`
          : html`<button class="folder add" onClick=${() => setEditing('new')} title=${t('New folder')}>＋ ${t('Folder')}</button>`}
      </div>
      <div class="libtools">
        <${SearchTools} />
        <button class="btn small ghost" title=${t('Picks a game you have not played')} onClick=${surpriseMe}>🎲 ${t('Surprise me')}</button>
        <${DailyPill} />
        ${cur && editing !== cur.id && html`
          <button class="btn small ghost" onClick=${() => setEditing(cur.id)}>✎ ${t('Rename')}</button>
          ${confirm
            ? html`<button class="btn small danger" onClick=${() => { deleteFolder(cur.id); toast(t('Folder deleted. Its games are still in All games.')); }}>${t('Delete “{folder}”?', { folder: cur.name })}</button>`
            : html`<button class="btn small ghost" onClick=${() => setConfirm(true)}>🗑 ${t('Delete')}</button>`}`}
        <div class="layouts" role="radiogroup" aria-label=${t('Game list view')}>
          ${LAYOUTS.map(([k, label, icon]) => html`
            <button role="radio" aria-checked=${layout === k} class=${'lay' + (layout === k ? ' on' : '')} title=${t(label)} aria-label=${t(label)}
              onClick=${() => { sfx.move(); setLayout(k); }}><span aria-hidden="true">${icon}</span></button>`)}
        </div>
        <label class="sort">
          <span>${t('Sort')}</span>
          <select value=${lib.sort} onChange=${(e) => { sfx.move(); setSort(e.target.value); }} aria-label=${t('Sort games')}>
            ${SORTS.map(([k, label]) => html`<option value=${k}>${t(label)}</option>`)}
          </select>
        </label>
      </div>
    </div>
    ${state.filterOpen && html`<${FilterPanel} />`}
    <${FilterLine} />`;
}

// FolderMenu: put the game in folders, take it out, or hide it.
function FolderMenu({ g, onClose }) {
  const lib = state.settings.library;
  const [name, setName] = useState('');
  const box = useRef();
  useEffect(() => {
    const off = (e) => { if (box.current && !box.current.contains(e.target) && !e.target.closest('.tool-folders')) onClose(); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('pointerdown', off);
    window.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', off); window.removeEventListener('keydown', esc, true); };
  }, []);
  function add(e) {
    e.preventDefault();
    if (addFolder(name, [g.id])) { sfx.select(); setName(''); }
  }
  return html`
    <div class="fmenu" ref=${box} role="dialog" aria-label=${t('Folders')}>
      <h3>${t('Folders')}</h3>
      ${lib.folders.length === 0 && html`<p class="small">${t('No folders yet. Name one below.')}</p>`}
      ${lib.folders.map((f) => html`
        <label class="toggle">
          <input type="checkbox" checked=${f.games.includes(g.id)} onChange=${(e) => { sfx.move(); setInFolder(f.id, g.id, e.target.checked); }} />
          <span class="sw"></span><span>${f.name}</span>
        </label>`)}
      <form class="row" onSubmit=${add}>
        <input value=${name} maxlength=${FOLDER_NAME_MAX} placeholder=${t('New folder')} aria-label=${t('New folder name')} onInput=${(e) => setName(e.target.value)} />
        <button class="btn small" disabled=${!name.trim()}>${t('Add')}</button>
      </form>
    </div>`;
}

function HeroTools({ g }) {
  const [menu, setMenu] = useState(false);
  const hidden = isHidden(g.id);
  const locked = isLocked(g.id);
  const n = foldersOf(g.id).length;
  async function lock() {
    const on = !locked;
    if (!(await unlockSettings(on ? t('Lock {game}', { game: g.title }) : t('Unlock {game}', { game: g.title })))) return;
    if (!(await change('lockGame', { game: g.id, on }))) return;
    toast(on ? t('🔒 {game} now asks for the PIN.', { game: g.title }) : t('🔓 {game} is unlocked.', { game: g.title }));
  }
  const fav = isFav(g.id);
  return html`
    <div class="hero-tools">
      <button class=${'btn small ghost tool-fav' + (fav ? ' on' : '')} aria-pressed=${fav}
        onClick=${() => { sfx.select(); setFav(g.id, !fav); toast(fav ? t('{game} is no longer a favourite.', { game: g.title }) : t('⭐ {game} is a favourite.', { game: g.title })); }}>
        ${fav ? '★' : '☆'} ${t('Favourite')}
      </button>
      <div class="fwrap">
        <button class="btn small ghost tool-folders" aria-expanded=${menu} onClick=${() => setMenu(!menu)}>📁 ${t('Folders')}${n ? html` <b>${n}</b>` : ''}</button>
        ${menu && html`<${FolderMenu} g=${g} onClose=${() => setMenu(false)} />`}
      </div>
      <button class="btn small ghost" onClick=${() => { sfx.move(); setHidden(g.id, !hidden); toast(hidden ? t('{game} is back in the game list.', { game: g.title }) : t('{game} is hidden. Find it under 🙈 Hidden.', { game: g.title })); }}>
        ${hidden ? '👁 ' + t('Show again') : '🙈 ' + t('Hide')}
      </button>
      ${lockOn() && !ownPin(g.id) && html`<button class="btn small ghost" onClick=${lock}>${locked ? '🔓 ' + t('Remove lock') : '🔒 ' + t('Lock')}</button>`}
    </div>`;
}

// groups splits the list into labelled sections: the favourites first (when
// they lead the list), then the headings of the sort order.
function groups(games, lib) {
  const favFirst = favFirstApplies(lib);
  const favs = new Set(lib.favs);
  const out = [];
  let label = null;
  for (const g of games) {
    let l = null;
    if (favFirst && favs.has(g.id)) l = '★ ' + t('Favourites');
    else if (sortGroup(g, lib.sort)) l = sortGroup(g, lib.sort);
    else if (favFirst) l = t('Other games');
    if (l !== label) { out.push({ sep: l }); label = l; }
    out.push({ game: g });
  }
  // a single "Other games" heading with nothing above it says nothing
  return out.length && out[0].sep === t('Other games') ? out.slice(1) : out;
}

function Chips({ g, tx, max }) {
  const { sort } = state.settings.library;
  const byDate = ['newest', 'oldest'].includes(sort);
  const extra = byDate && g.released ? '📅 ' + prettyDate(g.released)
    : sort === 'popular' && g.plays ? '🔥 ' + tp(g.plays, 'Played {n} time', 'Played {n} times') : '';
  return html`
    <div class="chips">
      <span class="chip">${tx.genre}</span>
      <span class="chip">${g.players === '1' ? t('1 player') : t('{players} players', { players: tx.players })}</span>
      ${extra && html`<span class="chip ghost">${extra}</span>`}
      ${tx.tags.slice(0, extra ? max - 1 : max).map((x) => html`<span class="chip ghost">${x}</span>`)}
    </div>`;
}

function PlayRow({ g, onPlay }) {
  const players = state.online.filter((p) => p.game === g.id);
  return html`
    <div class="hero-row">
      <button class="btn play" onClick=${() => onPlay(g)} disabled=${g.state === 'failed'}>
        ${isLocked(g.id) ? html`<span aria-hidden="true">🔒</span>` : html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>`} ${t('Play')}
      </button>
      <div class=${'status ' + g.state}><i></i>${STATE_LABEL[g.state] ? t(STATE_LABEL[g.state]) : g.state}</div>
      ${players.length > 0 && html`<div class="playing-now">${t('{n} playing now', { n: players.length })}</div>`}
      <${HeroTools} g=${g} />
    </div>`;
}

// The selected game's picture starts it, like the Play button (unless the
// game could not be started). A ▶ shows on hover.
function playableMedia(g, onPlay) {
  if (g.state === 'failed') return {};
  return { role: 'button', title: t('Play {game}', { game: g.title }), 'aria-label': t('Play {game}', { game: g.title }), onClick: () => onPlay(g) };
}
const MEDIA_PLAY = html`<span class="media-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" /></svg></span>`;

// Hero: the selected game in full (the showcase view).
function Hero({ g, onPlay }) {
  const tx = gameText(g);
  return html`
    <div class="hero" key=${g.id}>
      <div class=${'hero-media' + (g.state === 'failed' ? '' : ' playable')} ...${playableMedia(g, onPlay)}>
        <${Cover} game=${g} big />
        <div class="hero-shade"></div>
        ${MEDIA_PLAY}
        ${isLocked(g.id) && html`<div class="hero-lock" title=${t('Locked: asks for a PIN')}>🔒</div>`}
      </div>
      <div class="hero-info">
        <${Chips} g=${g} tx=${tx} max=${3} />
        <h1 class="hero-title">${g.title}</h1>
        <p class="tagline">${tx.tagline}</p>
        <p class="desc">${tx.description}</p>
        <${PlayRow} g=${g} onPlay=${onPlay} />
        <div class="hero-grid">
          <div class="panel">
            <h3>${t('Controls')}</h3>
            <dl class="controls">
              ${tx.controls.map((c) => html`<dt><kbd>${c.keys}</kbd></dt><dd>${c.action}</dd>`)}
            </dl>
            <p class="small">🎮 ${g.nativeGamepad ? t('Native gamepad support') : t('Gamepad via the arcade')}</p>
          </div>
          <div class="panel record">
            <h3>${t('Arcade record')}</h3>
            ${g.best ? html`
              <div class="rec-score">${fmt(g.best.score)}</div>
              <div class="rec-name">${g.best.name}</div>
              <div class="small">${prettyDetail(g.best.detail)}</div>`
            : html`<p class="small">${g.hasScores ? t('No scores yet. Be the first!') : t('This game keeps no high scores.')}</p>`}
            <button class="link" onClick=${() => set({ view: 'fame', fameGame: g.id })}>${t('Hall of fame →')}</button>
          </div>
        </div>
      </div>
    </div>`;
}

// SelBar: the selected game in short, above a gallery or the table.
function SelBar({ g, onPlay }) {
  const tx = gameText(g);
  return html`
    <div class="selbar" key="selbar">
      <div class=${'selbar-media' + (g.state === 'failed' ? '' : ' playable')} ...${playableMedia(g, onPlay)}><${Cover} game=${g} />${MEDIA_PLAY}${isLocked(g.id) && html`<span class="card-lock">🔒</span>`}</div>
      <div class="selbar-info">
        <${Chips} g=${g} tx=${tx} max=${2} />
        <h1 class="sel-title">${g.title}</h1>
        <p class="sel-tagline">${tx.tagline}</p>
        <${PlayRow} g=${g} onPlay=${onPlay} />
      </div>
    </div>`;
}

function Empty() {
  const lib = state.settings.library;
  if (filterOn(state.filter)) return html`<${NoMatch} />`;
  return html`
    <div class="hero-empty panel">
      <h2>${lib.folder === HIDDEN ? t('Nothing hidden') : t('This folder is empty')}</h2>
      <p class="small">${th('Add games with {folders} on a game in {all}, or drag a game\'s card onto this folder.', {
        folders: html`<b>📁 ${t('Folders')}</b>`, all: html`<button class="linkish" onClick=${() => openView(ALL)}>${t('All games')}</button>` })}</p>
    </div>`;
}

// gridColumns is how many cards one row of the gallery holds (for ↑ ↓).
export function gridColumns() {
  const cards = document.querySelectorAll('.glist .card');
  if (cards.length < 2) return 1;
  const top = cards[0].offsetTop;
  let n = 0;
  for (const c of cards) { if (c.offsetTop !== top) break; n++; }
  return Math.max(1, n);
}

export function Games({ onPlay }) {
  const s = state;
  const games = visibleGames(s);
  const g = selectedGame(s);
  const lib = s.settings.library;
  const layout = s.settings.layout || 'showcase';
  const list = useRef();
  const shown = useRef(false);
  const hovered = useRef(false);
  useEffect(() => { shown.current = false; }, [layout]);
  useEffect(() => {
    const r = list.current, el = r && r.querySelector('.sel');
    if (!el) return;
    // a game picked with the mouse is already in view; scrolling would slide
    // other games under the pointer and select them in turn
    if (hovered.current) { hovered.current = false; return; }
    const first = !shown.current;
    shown.current = true;
    if (layout === 'showcase') {
      // first display: only scroll the rail sideways, so small screens
      // open at the top of the page and not at the rail
      if (first) { r.scrollLeft = el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2; return; }
      el.scrollIntoView({ behavior: s.settings.motion ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
      return;
    }
    // galleries and the table scroll the page; the bar on top stays put
    if (first && el === r.querySelector('.card, .trow')) return;
    el.scrollIntoView({ behavior: s.settings.motion && !first ? 'smooth' : 'auto', block: 'nearest' });
  }, [g && g.id, lib.folder, lib.sort, layout]);
  if (!s.games.length) return html`<div class="empty">${t('No games configured.')}</div>`;
  const sel = (x) => { if (x.id !== s.selectedId) set({ selectedId: x.id }); };
  const hover = (x) => { if (x.id !== s.selectedId) { hovered.current = true; sel(x); } };
  const pick = (x, on) => { if (on) onPlay(x); else { sfx.move(); sel(x); } };
  const drag = (x) => (e) => { e.dataTransfer.setData(DRAG, x.id); e.dataTransfer.effectAllowed = 'move'; sel(x); };
  const items = groups(games, lib);

  const card = (x) => {
    const on = !!g && x.id === g.id;
    return html`
      <button key=${x.id} class=${'card' + (on ? ' sel' : '')} style=${{ '--accent': x.color }}
        role="option" aria-selected=${on} draggable="true" title=${layout === 'small' ? x.title : undefined}
        onDragStart=${drag(x)} onClick=${() => pick(x, on)} onMouseEnter=${() => hover(x)}>
        <${Cover} game=${x} />
        <span class="card-title">${x.title}</span>
        <span class=${'dot ' + x.state}></span>
        ${isFav(x.id) && html`<span class="card-fav" title=${t('Favourite')}>★</span>`}
        ${x.playing > 0 && html`<span class="badge">${x.playing}</span>`}
        ${isLocked(x.id) && html`<span class="card-lock" title=${t('Locked')}>🔒</span>`}
      </button>`;
  };

  const row = (x) => {
    const on = !!g && x.id === g.id;
    const tx = gameText(x);
    const fav = isFav(x.id);
    return html`
      <button key=${x.id} class=${'trow' + (on ? ' sel' : '')} style=${{ '--accent': x.color }}
        role="option" aria-selected=${on} draggable="true"
        onDragStart=${drag(x)} onClick=${() => pick(x, on)} onMouseEnter=${() => hover(x)}>
        <span class="tthumb"><${Cover} game=${x} /></span>
        <span class="tname"><b>${x.title}</b><small>${tx.tagline}</small></span>
        <span class="tgenre">${tx.genre}</span>
        <span class="tplayers">${x.players === '1' ? t('1 player') : t('{players} players', { players: tx.players })}</span>
        <span class="tdate">${prettyDate(x.released)}</span>
        <span class="trec">${x.best ? fmt(x.best.score) : '–'}</span>
        <span class="tstate"><span class=${'dot ' + x.state}></span>${isLocked(x.id) ? ' 🔒' : ''}${x.playing > 0 ? html` <b class="badge">${x.playing}</b>` : ''}</span>
        <span class=${'tfav' + (fav ? ' on' : '')} aria-hidden="true" title=${fav ? t('Favourite') : ''}
          onClick=${(e) => { e.stopPropagation(); sfx.select(); setFav(x.id, !fav); }}>${fav ? '★' : '☆'}</span>
      </button>`;
  };

  if (layout === 'showcase') {
    return html`
      <section class="games" style=${{ '--accent': g ? g.color : undefined }}>
        ${g ? html`<${Hero} g=${g} onPlay=${onPlay} />` : html`<${Empty} />`}
        <div class="shelf">
          <${LibBar} />
          <div class="rail" ref=${list} role="listbox" aria-label=${t('Games')}>
            ${items.map((it) => it.sep != null ? html`<span class="rail-sep" key=${'sep-' + it.sep}>${it.sep}</span>` : card(it.game))}
          </div>
        </div>
        <${NavHint} />
      </section>`;
  }
  return html`
    <section class=${'games lay-' + layout} style=${{ '--accent': g ? g.color : undefined }}>
      <div class="gtop">
        ${g ? html`<${SelBar} g=${g} onPlay=${onPlay} />` : html`<${Empty} />`}
        <${LibBar} />
      </div>
      ${layout === 'table'
        ? html`
          <div class="tlist" ref=${list} role="listbox" aria-label=${t('Games')}>
            <div class="thead" aria-hidden="true">
              <span></span><span>${t('Game')}</span><span>${t('Category')}</span><span>${t('Players')}</span>
              <span>${t('Released')}</span><span>${t('Record')}</span><span></span><span>★</span>
            </div>
            ${items.map((it) => it.sep != null ? html`<div class="tsep" key=${'sep-' + it.sep}>${it.sep}</div>` : row(it.game))}
          </div>`
        : html`
          <div class=${'glist ' + layout} ref=${list} role="listbox" aria-label=${t('Games')}>
            ${items.map((it) => it.sep != null ? html`<div class="gsep" key=${'sep-' + it.sep}>${it.sep}</div>` : card(it.game))}
          </div>`}
      <${NavHint} />
    </section>`;
}

function NavHint() {
  return html`<p class="nav-hint">${th('{lr} choose · {enter} play · {c} filter · {s} search · {f} folder · {r} sort · {v} view · {qe} switch tab · 🎮 supported', {
    c: html`<kbd>C</kbd>`, s: html`<kbd>/</kbd>`,
    lr: html`<kbd>←</kbd><kbd>→</kbd>`, enter: html`<kbd>Enter</kbd>`, f: html`<kbd>F</kbd>`, r: html`<kbd>R</kbd>`, v: html`<kbd>V</kbd>`, qe: html`<kbd>Q</kbd><kbd>E</kbd>` })}</p>`;
}
