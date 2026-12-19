import { html, useEffect, useRef, useState } from '../lib.js';
import { state, set, toast } from '../store.js';
import { fmt, prettyDetail } from '../util.js';
import { sfx } from '../sfx.js';
import {
  ALL, HIDDEN, SORTS, FOLDER_NAME_MAX, visibleGames, selectedGame, views, openView, setSort, countIn, folderById,
  addFolder, renameFolder, deleteFolder, inFolder, setInFolder, isHidden, setHidden, foldersOf,
} from '../library.js';
import { lockOn, isLocked, ownPin, unlockSettings, change } from '../childlock.js';
import { t, th, N_, locale, gameText } from '../i18n.js';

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
function LibBar() {
  const lib = state.settings.library;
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
    if (id === ALL) {
      // out of the folder being shown (or out of hiding)
      if (lib.folder === HIDDEN) setHidden(gid, false);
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
            class=${'folder' + (lib.folder === v.id ? ' on' : '') + (over === v.id ? ' over' : '') + (v.id === HIDDEN ? ' hid' : v.id === ALL ? '' : ' user')}
            onClick=${() => { sfx.move(); openView(v.id); }}
            onDblClick=${() => { if (v.id !== ALL && v.id !== HIDDEN) setEditing(v.id); }}>
            ${v.id === ALL ? '🕹️' : v.id === HIDDEN ? '🙈' : '📁'} ${v.id === ALL || v.id === HIDDEN ? t(v.name) : v.name} <b>${countIn(v.id)}</b>
          </button>`)}
        ${editing === 'new'
          ? html`<${FolderName} onDone=${(name) => { setEditing(null); const id = name && addFolder(name); if (id) { sfx.select(); openView(id); } }} />`
          : html`<button class="folder add" onClick=${() => setEditing('new')} title=${t('New folder')}>＋ ${t('Folder')}</button>`}
      </div>
      <div class="libtools">
        ${cur && editing !== cur.id && html`
          <button class="btn small ghost" onClick=${() => setEditing(cur.id)}>✎ ${t('Rename')}</button>
          ${confirm
            ? html`<button class="btn small danger" onClick=${() => { deleteFolder(cur.id); toast(t('Folder deleted. Its games are still in All games.')); }}>${t('Delete “{folder}”?', { folder: cur.name })}</button>`
            : html`<button class="btn small ghost" onClick=${() => setConfirm(true)}>🗑 ${t('Delete')}</button>`}`}
        <label class="sort">
          <span>${t('Sort')}</span>
          <select value=${lib.sort} onChange=${(e) => { sfx.move(); setSort(e.target.value); }} aria-label=${t('Sort games')}>
            ${SORTS.map(([k, label]) => html`<option value=${k}>${t(label)}</option>`)}
          </select>
        </label>
      </div>
    </div>`;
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
  return html`
    <div class="hero-tools">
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

export function Games({ onPlay }) {
  const s = state;
  const games = visibleGames(s);
  const g = selectedGame(s);
  const lib = s.settings.library;
  const rail = useRef();
  const shown = useRef(false);
  const hovered = useRef(false);
  useEffect(() => {
    const r = rail.current, el = r && r.querySelector('.card.sel');
    if (!el) return;
    // a card picked with the mouse is already in view; scrolling would slide
    // other cards under the pointer and select them in turn
    if (hovered.current) { hovered.current = false; return; }
    if (!shown.current) {
      // first display: only scroll the rail sideways, so small screens
      // open at the top of the page and not at the rail
      shown.current = true;
      r.scrollLeft = el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2;
      return;
    }
    el.scrollIntoView({ behavior: s.settings.motion ? 'smooth' : 'auto', inline: 'center', block: 'nearest' });
  }, [g && g.id, lib.folder, lib.sort]);
  if (!s.games.length) return html`<div class="empty">${t('No games configured.')}</div>`;
  const tx = g ? gameText(g) : null;
  const players = g ? s.online.filter((p) => p.game === g.id) : [];
  const sel = (x) => { if (x.id !== s.selectedId) set({ selectedId: x.id }); };
  const byDate = lib.sort === 'newest' || lib.sort === 'oldest';
  let lastGenre = null;

  return html`
    <section class="games" style=${{ '--accent': g ? g.color : undefined }}>
      ${g ? html`
      <div class="hero" key=${g.id}>
        <div class="hero-media">
          <${Cover} game=${g} big />
          <div class="hero-shade"></div>
          ${isLocked(g.id) && html`<div class="hero-lock" title=${t('Locked: asks for a PIN')}>🔒</div>`}
        </div>
        <div class="hero-info">
          <div class="chips">
            <span class="chip">${tx.genre}</span>
            <span class="chip">${g.players === '1' ? t('1 player') : t('{players} players', { players: tx.players })}</span>
            ${byDate && g.released && html`<span class="chip ghost">📅 ${prettyDate(g.released)}</span>`}
            ${tx.tags.slice(0, byDate ? 2 : 3).map((x) => html`<span class="chip ghost">${x}</span>`)}
          </div>
          <h1 class="hero-title">${g.title}</h1>
          <p class="tagline">${tx.tagline}</p>
          <p class="desc">${tx.description}</p>
          <div class="hero-row">
            <button class="btn play" onClick=${() => onPlay(g)} disabled=${g.state === 'failed'}>
              ${isLocked(g.id) ? html`<span aria-hidden="true">🔒</span>` : html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>`} ${t('Play')}
            </button>
            <div class=${'status ' + g.state}><i></i>${STATE_LABEL[g.state] ? t(STATE_LABEL[g.state]) : g.state}</div>
            ${players.length > 0 && html`<div class="playing-now">${t('{n} playing now', { n: players.length })}</div>`}
            <${HeroTools} g=${g} />
          </div>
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
      </div>` : html`
      <div class="hero-empty panel">
        <h2>${lib.folder === HIDDEN ? t('Nothing hidden') : t('This folder is empty')}</h2>
        <p class="small">${th('Add games with {folders} on a game in {all}, or drag a game\'s card onto this folder.', {
          folders: html`<b>📁 ${t('Folders')}</b>`, all: html`<button class="linkish" onClick=${() => openView(ALL)}>${t('All games')}</button>` })}</p>
      </div>`}

      <div class="shelf">
        <${LibBar} />
        <div class="rail" ref=${rail} role="listbox" aria-label=${t('Games')}>
          ${games.map((x) => {
            const genre = gameText(x).genre;
            const sep = lib.sort === 'category' && genre !== lastGenre;
            lastGenre = genre;
            const on = g && x.id === g.id;
            return html`
            ${sep && html`<span class="rail-sep" key=${'sep-' + genre}>${genre}</span>`}
            <button key=${x.id} class=${'card' + (on ? ' sel' : '')} style=${{ '--accent': x.color }}
              role="option" aria-selected=${on} draggable="true"
              onDragStart=${(e) => { e.dataTransfer.setData(DRAG, x.id); e.dataTransfer.effectAllowed = 'move'; sel(x); }}
              onClick=${() => { if (on) onPlay(x); else { sfx.move(); sel(x); } }}
              onMouseEnter=${() => { if (x.id !== s.selectedId) { hovered.current = true; sel(x); } }}>
              <${Cover} game=${x} />
              <span class="card-title">${x.title}</span>
              <span class=${'dot ' + x.state}></span>
              ${x.playing > 0 && html`<span class="badge">${x.playing}</span>`}
              ${isLocked(x.id) && html`<span class="card-lock" title=${t('Locked')}>🔒</span>`}
            </button>`;
          })}
        </div>
      </div>
      <p class="nav-hint">${th('{lr} choose · {enter} play · {f} folder · {r} sort · {qe} switch tab · 🎮 supported', {
        lr: html`<kbd>←</kbd><kbd>→</kbd>`, enter: html`<kbd>Enter</kbd>`, f: html`<kbd>F</kbd>`, r: html`<kbd>R</kbd>`, qe: html`<kbd>Q</kbd><kbd>E</kbd>` })}</p>
    </section>`;
}
