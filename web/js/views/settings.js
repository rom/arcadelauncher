import { html, useState, useEffect } from '../lib.js';
import { state, set, toast } from '../store.js';
import { api } from '../api.js';
import { sfx } from '../sfx.js';
import { THEMES, themeById } from '../themes.js';
import { BOSS_VIEWS, toggleBoss } from './boss.js';
import { BUTTONS, BUTTON_LABELS, PRESETS, TEXT_SIZES, effectiveRemap, keyLabel, saveSettings } from '../settings.js';
import { lockOn, isLocked, ownPin, anyLock, unlockSettings, change, newPin } from '../childlock.js';
import { renameFolder, deleteFolder, setHidden, setFav, setFavFirst, setLayout, cleanName, LAYOUTS, FOLDER_NAME_MAX } from '../library.js';
import { t, tp, th, N_, LANGS, locale } from '../i18n.js';
import { setLanguage } from '../settings-actions.js';
import { Flag } from '../flags.js';
import { playerById, playerNamed, addPlayer, renamePlayer, removePlayer, usePlayer, rememberPlayer, forgetPlayer } from '../players.js';
import { rememberName } from './join.js';

export function update(patch) {
  const s = { ...state.settings, ...patch };
  saveSettings(s);
  set({ settings: s });
}

function KeyBinder() {
  const s = state.settings;
  const remap = effectiveRemap(s);
  const [listen, setListen] = useState(null);
  useEffect(() => {
    if (!listen) return;
    const onKey = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') { setListen(null); return; }
      const next = { ...effectiveRemap(state.settings) };
      next[e.code] = listen;
      update({ preset: 'off', remap: next });
      setListen(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listen]);
  const keysFor = (b) => Object.keys(remap).filter((k) => remap[k] === b);
  const unbind = (code) => {
    const next = { ...effectiveRemap(state.settings) };
    delete next[code];
    update({ preset: 'off', remap: next });
  };
  return html`
    <div class="binds">
      ${BUTTONS.map((b) => html`
        <div class="bind-row">
          <span class="bname">${t(BUTTON_LABELS[b])}</span>
          <span class="bkeys">
            ${keysFor(b).length === 0 && html`<span class="small">${t('game default')}</span>`}
            ${keysFor(b).map((k) => html`<button class="kbd x" title=${t('Remove')} onClick=${() => unbind(k)}>${keyLabel(k)} ✕</button>`)}
          </span>
          <button class=${'btn small' + (listen === b ? ' listening' : '')} onClick=${() => setListen(listen === b ? null : b)}>
            ${listen === b ? t('Press a key… (Esc cancels)') : t('+ Add key')}
          </button>
        </div>`)}
    </div>`;
}

// boss mode key: one key, captured like the remapping keys
const RESERVED = ['Escape', 'F9', 'Tab', 'Enter', 'Space'];
function BossKey() {
  const s = state.settings;
  const [listen, setListen] = useState(false);
  const [why, setWhy] = useState('');
  useEffect(() => {
    if (!listen) return;
    const onKey = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) return;
      if (e.code === 'Escape') { setListen(false); return; }
      if (RESERVED.includes(e.code)) { setWhy(t('{key} is used by the arcade or by games. Pick another key.', { key: keyLabel(e.code) })); return; }
      setWhy('');
      update({ bossKey: e.code });
      setListen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listen]);
  return html`
    <div class="row boss-key">
      <span class="small">${t('Key')}</span>
      ${s.bossKey ? html`<span class="kbd">${keyLabel(s.bossKey)}</span>` : html`<span class="small">${t('off')}</span>`}
      <button class=${'btn small' + (listen ? ' listening' : '')} onClick=${() => { setWhy(''); setListen(!listen); }}>
        ${listen ? t('Press a key… (Esc cancels)') : t('Change key')}</button>
      ${s.bossKey && html`<button class="btn small ghost" onClick=${() => update({ bossKey: '' })}>${t('Turn off')}</button>`}
    </div>
    ${why && html`<p class="small error">${why}</p>`}`;
}

function ThemePicker() {
  const s = state.settings;
  const def = themeById(state.config && state.config.theme);
  const pick = (id) => { sfx.select(); update({ theme: id }); };
  const groups = [...new Set(THEMES.map((x) => x.group))];
  return html`
    <div class="themes" role="radiogroup" aria-label=${t('Theme')}>
      <button role="radio" aria-checked=${!s.theme} class=${'theme-card default' + (!s.theme ? ' on' : '')} onClick=${() => pick('')}>
        <span class=${'theme-thumb t-' + def.id}></span>
        <span class="theme-name">${t('Arcade default')}<small>${t(def.label)}</small></span>
      </button>
      ${groups.map((g) => THEMES.filter((x) => x.group === g).map((x) => html`
        <button role="radio" aria-checked=${s.theme === x.id} class=${'theme-card' + (s.theme === x.id ? ' on' : '')}
          title=${t(x.hint)} onClick=${() => pick(x.id)}>
          <span class=${'theme-thumb t-' + x.id}></span>
          <span class="theme-name">${t(x.label)}<small>${t(x.hint)}</small></span>
        </button>`))}
    </div>`;
}

function PadTester() {
  const [pads, setPads] = useState([]);
  useEffect(() => {
    let raf;
    const loop = () => {
      const ps = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
      setPads(ps.map((p) => ({ id: p.id, mapping: p.mapping, buttons: p.buttons.map((b) => b.pressed), axes: [...p.axes] })));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (pads.length === 0) return html`<p class="small">${t('No gamepad detected. Connect one and press any button.')}</p>`;
  return pads.map((p) => html`
    <div class="pad">
      <div class="small">${p.id} ${p.mapping === 'standard' ? '' : t('(non-standard mapping)')}</div>
      <div class="pad-buttons">${p.buttons.map((on, i) => html`<span class=${on ? 'on' : ''}>${i}</span>`)}</div>
      <div class="pad-axes">${p.axes.slice(0, 4).map((a) => html`<span><i style=${{ transform: `translateX(${a * 100}%)` }}></i></span>`)}</div>
    </div>`);
}

function ChildLock() {
  const [confirm, setConfirm] = useState(false);
  const on = lockOn();
  const games = state.games;
  const lockedGames = games.filter((g) => isLocked(g.id));
  async function setMaster() {
    const pin = await newPin(on ? t('Change the master PIN') : t('Set a master PIN'));
    if (!pin) return;
    if (await change('setMaster', { pin })) {
      toast(on ? t('Master PIN changed.') : t('🔒 Child lock on. Settings now ask for the master PIN; pick the games to lock below.'), 'ok');
    }
  }
  async function gamePin(g) {
    const pin = await newPin(t('PIN for {game}', { game: g.title }));
    if (pin && await change('setGamePin', { game: g.id, pin })) toast(t('{game} now has a PIN of its own.', { game: g.title }), 'ok');
  }
  return html`
    <div class="panel wide">
      <h2>${t('Child lock')}</h2>
      <p class="small">${t('A master PIN guards these settings. Locked games ask for a PIN before they start: the master PIN, or a PIN of their own. The lock is kept by the arcade server and applies to every browser; the server\'s command line can reset it. It keeps children out of games here; it is not a security barrier.')}</p>
      ${!on && html`
        <div class="row">
          <button class="btn small" onClick=${setMaster}>🔒 ${t('Set a master PIN and turn on')}</button>
          ${lockedGames.length > 0 && html`<span class="small">${t('No master PIN: the settings are open. Games with a PIN of their own stay locked.')}</span>`}
        </div>`}
      ${on && html`
        <div class="row">
          <span class="lock-state">🔒 ${tp(lockedGames.length, 'On · {n} locked game', 'On · {n} locked games')}</span>
          <button class="btn small ghost" onClick=${setMaster}>${t('Change master PIN')}</button>
          ${lockedGames.length > 0 && html`<button class="btn small ghost" onClick=${async () => { if (await change('unlockAll')) toast(t('All game locks removed.')); }}>${t('Unlock all games')}</button>`}
          ${confirm
            ? html`<button class="btn small danger" onClick=${async () => { setConfirm(false); if (await change('off')) toast(t('Child lock turned off.'), 'ok'); }}>${t('Turn off the child lock?')}</button>
                   <button class="btn small ghost" onClick=${() => setConfirm(false)}>${t('Keep it')}</button>`
            : html`<button class="btn small ghost" onClick=${() => setConfirm(true)}>${t('Turn off completely')}</button>`}
        </div>`}
      ${anyLock() && html`
        <div class="small">${on ? t('Locked games (switch a game off to remove its lock):') : t('Games with a PIN of their own:')}</div>
        <div class="lock-games">
          ${(on ? games : lockedGames).map((g) => html`
            <div class="lock-game" key=${g.id}>
              <label class="toggle">
                <input type="checkbox" checked=${isLocked(g.id)} disabled=${!on && !isLocked(g.id)}
                  onChange=${(e) => change('lockGame', { game: g.id, on: e.target.checked })} />
                <span class="sw"></span><span>${g.title}</span>
              </label>
              ${isLocked(g.id) && html`
                <span class="own-pin">
                  ${ownPin(g.id)
                    ? html`<span class="small">${t('own PIN')}</span>
                        <button class="linkish" onClick=${() => change('removeGamePin', { game: g.id })}>${on ? t('use the master PIN') : t('remove')}</button>`
                    : html`<button class="linkish" onClick=${() => gamePin(g)}>${t('own PIN…')}</button>`}
                </span>`}
            </div>`)}
        </div>`}
    </div>`;
}

const LAYOUT_HINT = {
  showcase: N_('Showcase: the selected game large, the others in a row below.'),
  big: N_('Big gallery: large pictures of every game in a grid.'),
  small: N_('Small gallery: many small pictures at once.'),
  table: N_('Table: one row per game with category, players, release date and record.'),
};

function Library() {
  const lib = state.settings.library;
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState('');
  const title = (id) => { const g = state.games.find((x) => x.id === id); return g ? g.title : id; };
  const hidden = lib.hidden.filter((id) => state.games.some((g) => g.id === id));
  const favs = lib.favs.filter((id) => state.games.some((g) => g.id === id));
  const layout = state.settings.layout;
  return html`
    <div class="panel">
      <h2>${t('Game library')}</h2>
      <p class="small">${th('The game list, favourites, folders and hidden games, kept in this browser. In the games list, use {fav}, {folders} and {hide} on a game, or drag its card onto a folder.', {
        fav: html`<b>☆ ${t('Favourite')}</b>`, folders: html`<b>📁 ${t('Folders')}</b>`, hide: html`<b>🙈 ${t('Hide')}</b>` })}</p>
      <div class="small">${t('Game list view')}</div>
      <div class="row presets" role="radiogroup" aria-label=${t('Game list view')}>
        ${LAYOUTS.map(([k, label, icon]) => html`
          <button role="radio" aria-checked=${layout === k} class=${'btn small' + (layout === k ? ' active' : '')}
            onClick=${() => { sfx.select(); setLayout(k); }}><span aria-hidden="true">${icon}</span> ${t(label)}</button>`)}
      </div>
      <p class="small">${t(LAYOUT_HINT[layout] || LAYOUT_HINT.showcase)} ${th('{v} in the games list switches the view.', { v: html`<kbd>V</kbd>` })}</p>
      <label class="toggle">
        <input type="checkbox" checked=${lib.favFirst} onChange=${(e) => { sfx.move(); setFavFirst(e.target.checked); }} />
        <span class="sw"></span><span>${t('Favourites first')}<small>${t('Your favourites lead the game list, in every folder and sort order.')}</small></span>
      </label>
      <div class="small">⭐ ${t('Favourites')}</div>
      ${favs.length === 0 && html`<p class="small">${t('None yet.')}</p>`}
      <ul class="lib-list">
        ${favs.map((id) => html`
          <li key=${id}><span>★ ${title(id)}</span>
            <button class="btn small ghost" onClick=${() => setFav(id, false)}>${t('Remove')}</button></li>`)}
      </ul>
      <div class="small">${t('Folders')}</div>
      ${lib.folders.length === 0 && html`<p class="small">${t('None yet.')}</p>`}
      <ul class="lib-list">
        ${lib.folders.map((f) => html`
          <li key=${f.id}>
            ${edit === f.id
              ? html`<form class="row" onSubmit=${(e) => { e.preventDefault(); if (renameFolder(f.id, name)) setEdit(null); }}>
                  <input value=${name} maxlength=${FOLDER_NAME_MAX} aria-label=${t('Folder name')} onInput=${(e) => setName(e.target.value)} />
                  <button class="btn small" disabled=${!cleanName(name)}>${t('Save')}</button>
                </form>`
              : html`<span>📁 ${f.name} <small>${f.games.length}</small></span>
                <button class="btn small ghost" onClick=${() => { setEdit(f.id); setName(f.name); }}>${t('Rename')}</button>
                <button class="btn small ghost" onClick=${() => { deleteFolder(f.id); toast(t('Folder “{folder}” deleted.', { folder: f.name })); }}>${t('Delete')}</button>`}
          </li>`)}
      </ul>
      <div class="small">${t('Hidden games')}</div>
      ${hidden.length === 0 && html`<p class="small">${t('None: every game is in the list.')}</p>`}
      <ul class="lib-list">
        ${hidden.map((id) => html`
          <li key=${id}><span>🙈 ${title(id)}</span>
            <button class="btn small ghost" onClick=${() => setHidden(id, false)}>${t('Show again')}</button></li>`)}
      </ul>
    </div>`;
}

function Language() {
  const cur = state.settings.lang || '';
  const pick = (k) => { sfx.select(); setLanguage(k); };
  return html`
    <div class="panel">
      <h2>${t('Language')}</h2>
      <div class="row presets" role="radiogroup" aria-label=${t('Language')}>
        <button role="radio" aria-checked=${cur === ''} class=${'btn small' + (cur === '' ? ' active' : '')} onClick=${() => pick('')}>${t('Automatic')}</button>
        ${LANGS.map(([k, label]) => html`
          <button role="radio" aria-checked=${cur === k} lang=${k} class=${'btn small lang-pick' + (cur === k ? ' active' : '')} onClick=${() => pick(k)}><${Flag} code=${k} /> ${label}</button>`)}
      </div>
      <p class="small">${t('Automatic follows the browser\'s language. Stored in this browser. The flags at the top of the screen switch it too.')}</p>
    </div>`;
}

// LockedSettings stands in for Settings until the master PIN is entered.
function LockedSettings() {
  const ask = () => unlockSettings();
  useEffect(() => { if (!state.pin) ask(); }, []);
  return html`
    <section class="settings">
      <h1>${t('Settings')}</h1>
      <div class="panel locked-settings">
        <div class="pin-lock" aria-hidden="true">🔒</div>
        <h2>${t('Locked by a parent')}</h2>
        <p class="small">${t('The child lock is on. Enter the master PIN to change settings.')}</p>
        <button class="btn" onClick=${ask}>${t('Enter PIN')}</button>
      </div>
    </section>`;
}

export function Settings() {
  if (lockOn() && !state.settingsUnlocked) return html`<${LockedSettings} />`;
  return html`<${SettingsPanels} />`;
}

// SavedPlayers: who has settings of their own in this browser.
function SavedPlayers() {
  const [confirm, setConfirm] = useState('');
  const cur = playerById(state.player);
  async function save() {
    const p = addPlayer(state.me.name, true);
    if (!p) { toast(playerNamed(state.me.name) ? t('There is already a saved player with that name.') : t('This browser does not let the arcade save players.'), 'error'); return; }
    await usePlayer(p.id, true);
    rememberPlayer(p.id);
    toast(t('{name} is saved as a player.', { name: p.name }), 'ok');
  }
  async function remove(p) {
    setConfirm('');
    if (!(await removePlayer(p.id))) return;
    toast(t('{name} is deleted.', { name: p.name }));
  }
  return html`
    <p class="small">${cur
      ? th('These settings belong to {name}. They are kept in this browser.', { name: html`<b>${cur.name}</b>` })
      : t('You are playing without a saved player. These settings belong to this browser.')}</p>
    ${!cur && html`<button class="btn small" onClick=${save}>${t('Save me as a player')}</button>`}
    ${state.players.length > 0 && html`
      <div class="small">${t('Saved players')}</div>
      <ul class="lib-list">
        ${state.players.map((p) => html`
          <li key=${p.id}><span>${p.name}${cur && cur.id === p.id ? html` <small>${t('playing now')}</small>` : ''}</span>
            ${confirm === p.id
              ? html`<button class="btn small danger" onClick=${() => remove(p)}>${t('Delete {name} and their settings?', { name: p.name })}</button>
                  <button class="btn small ghost" onClick=${() => setConfirm('')}>${t('Keep')}</button>`
              : html`<button class="btn small ghost" onClick=${() => setConfirm(p.id)}>${t('Delete')}</button>`}
          </li>`)}
      </ul>`}`;
}

function SettingsPanels() {
  const s = state.settings;
  const [name, setName] = useState(state.me ? state.me.name : '');
  const saved = playerById(state.player);
  async function rename(e) {
    e.preventDefault();
    const other = playerNamed(name);
    if (saved && other && other.id !== saved.id) { toast(t('There is already a saved player with that name.'), 'error'); return; }
    try {
      const r = await api.rename(name);
      set({ me: r.player });
      if (saved) renamePlayer(saved.id, r.player.name);
      else rememberName(r.player.name);
      toast(t('Name changed to {name}', { name: r.player.name }), 'ok');
    } catch (x) {
      toast(x.message, 'error');
    }
  }
  async function logout() {
    await api.logout().catch(() => {});
    forgetPlayer();
    location.reload();
  }
  const Toggle = ({ k, label, hint }) => html`
    <label class="toggle">
      <input type="checkbox" checked=${!!s[k]} onChange=${(e) => update({ [k]: e.target.checked })} />
      <span class="sw"></span><span>${label}${hint && html`<small>${hint}</small>`}</span>
    </label>`;
  const serverChat = !(state.config && !state.config.chat);

  return html`
    <section class="settings">
      <h1>${t('Settings')}</h1>
      <div class="set-grid">
        <div class="panel">
          <h2>${t('Player')}</h2>
          <form class="row" onSubmit=${rename}>
            <input value=${name} maxlength="16" onInput=${(e) => setName(e.target.value)} aria-label=${t('Player name')} />
            <button class="btn small">${t('Rename')}</button>
          </form>
          <${SavedPlayers} />
          <button class="btn small ghost" onClick=${logout}>${t('Leave the arcade')}</button>
        </div>

        <${Language} />

        <div class="panel wide">
          <h2>${t('Keyboard')}</h2>
          <p class="small">${t('One mapping for all games. Bind physical keys to arcade buttons, and every game receives the key it expects. Keys you do not bind keep working as each game defines them.')}</p>
          <div class="row presets">
            ${Object.entries(PRESETS).map(([k, p]) => html`
              <button class=${'btn small' + (s.preset === k && Object.keys(s.remap).length === 0 ? ' active' : '')}
                onClick=${() => update({ preset: k, remap: {} })}>${t(p.label)}</button>`)}
          </div>
          <${KeyBinder} />
        </div>

        <div class="panel">
          <h2>${t('Gamepad')}</h2>
          <${Toggle} k="gamepad" label=${t('Gamepad support for every game')} hint=${t('Translated to key presses for games without native support')} />
          <label class="slider"><span>${th('Stick dead zone {value}', { value: html`<b>${Math.round(s.deadzone * 100)}%</b>` })}</span>
            <input type="range" min="0.1" max="0.8" step="0.05" value=${s.deadzone} onInput=${(e) => update({ deadzone: Number(e.target.value) })} />
          </label>
          <p class="small">${th('D-pad / left stick: directions · A B X Y · Start · Select. {exit} (hold): back to the arcade. {home}: arcade menu.', {
            exit: html`<b>Select + Start</b>`, home: html`<b>Home</b>` })}</p>
          <${PadTester} />
        </div>

        <div class="panel">
          <h2>${t('Leaving a game')}</h2>
          <label class="slider"><span>${th('Hold {esc} for {time} to exit', { esc: html`<kbd>Esc</kbd>`, time: html`<b>${t('{n} s', { n: (s.exitHold / 1000).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}</b>` })}</span>
            <input type="range" min="400" max="2500" step="100" value=${s.exitHold} onInput=${(e) => update({ exitHold: Number(e.target.value) })} />
          </label>
          <label class="slider"><span>${th('After a round, return to the arcade in {time}', { time: html`<b>${s.autoReturn ? t('{n} s', { n: s.autoReturn }) : t('never')}</b>` })}</span>
            <input type="range" min="0" max="60" step="5" value=${s.autoReturn} onInput=${(e) => update({ autoReturn: Number(e.target.value) })} />
          </label>
          <p class="small">${th('{key} opens the arcade menu inside any game.', { key: html`<kbd>F9</kbd>` })}</p>
        </div>

        <div class="panel">
          <h2>${t('Boss mode')}</h2>
          <p class="small">${t('Someone coming? One key hides the arcade behind a work screen and pauses the game; the same key brings it back.')}</p>
          <${BossKey} />
          <div class="small">${t('Show')}</div>
          <div class="row presets" role="radiogroup" aria-label=${t('Boss mode screen')}>
            ${BOSS_VIEWS.map(([k, label]) => html`
              <button role="radio" aria-checked=${s.bossView === k} class=${'btn small' + (s.bossView === k ? ' active' : '')}
                onClick=${() => update({ bossView: k })}>${t(label)}</button>`)}
          </div>
          <p class="small">${t('Random picks a different screen each time. Every screen has fresh content.')}
            ${' '}${s.bossKey
              ? th('Press {key} to try it, or {preview} (close the window with ✕ to come back).', {
                key: html`<kbd>${keyLabel(s.bossKey)}</kbd>`, preview: html`<button class="linkish" onClick=${() => toggleBoss(true)}>${t('preview it now')}</button>` })
              : th('{preview} (close the window with ✕ to come back).', {
                preview: html`<button class="linkish" onClick=${() => toggleBoss(true)}>${t('Preview it now')}</button>` })}</p>
        </div>

        <${ChildLock} />
        <${Library} />

        <div class="panel wide">
          <h2>${t('Theme')}</h2>
          <p class="small">${t('The look of the arcade: colours, fonts and the animated backdrop. Stored in this browser.')}</p>
          <${ThemePicker} />
        </div>

        <div class="panel">
          <h2>${t('Look, sound & chat')}</h2>
          <div class="small">${t('Text size')}</div>
          <div class="row presets text-sizes" role="radiogroup" aria-label=${t('Text size')}>
            ${TEXT_SIZES.map(([f, label]) => html`
              <button role="radio" aria-checked=${s.textSize === f} class=${'btn small' + (s.textSize === f ? ' active' : '')}
                onClick=${() => { sfx.select(); update({ textSize: f }); }}><span class="aa" aria-hidden="true" style=${{ fontSize: Math.round(f * 13) + 'px' }}>A</span> ${t(label)}</button>`)}
          </div>
          <p class="small">${t('Makes the menus, buttons and texts of the arcade bigger or smaller, for screens that are hard to read. Stored in this browser; the games keep their own sizes.')}</p>
          <${Toggle} k="motion" label=${t('Animations')} hint=${t('Animated background and transitions')} />
          <${Toggle} k="crt" label=${t('CRT effect')} hint=${t('Scanlines and a soft vignette')} />
          <${Toggle} k="sound" label=${t('Menu sounds')} />
          <label class="slider"><span>${th('Volume {value}', { value: html`<b>${Math.round(s.volume * 100)}%</b>` })}</span>
            <input type="range" min="0" max="1" step="0.05" value=${s.volume} onInput=${(e) => update({ volume: Number(e.target.value) })} />
          </label>
          ${serverChat
            ? html`<${Toggle} k="chat" label=${t('Show the chat')} hint=${t('The lobby chat and the chat in games. Off hides it in this browser; the list of players stays.')} />`
            : html`<p class="small">${t('The chat is turned off for this arcade.')}</p>`}
        </div>
      </div>
      <p class="small version">${t('Arcade {version}', { version: state.config && state.config.version })}</p>
    </section>`;
}
