import { html, useState, useEffect } from '../lib.js';
import { state, set, toast } from '../store.js';
import { api } from '../api.js';
import { sfx } from '../sfx.js';
import { THEMES, themeById } from '../themes.js';
import { BOSS_VIEWS, toggleBoss } from './boss.js';
import { BUTTONS, BUTTON_LABELS, PRESETS, effectiveRemap, keyLabel, saveSettings } from '../settings.js';
import { lockOn, isLocked, askPin, requirePin, setPin, disableLock, setGameLock, clearGameLocks } from '../childlock.js';
import { renameFolder, deleteFolder, setHidden, cleanName, FOLDER_NAME_MAX } from '../library.js';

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
          <span class="bname">${BUTTON_LABELS[b]}</span>
          <span class="bkeys">
            ${keysFor(b).length === 0 && html`<span class="small">game default</span>`}
            ${keysFor(b).map((k) => html`<button class="kbd x" title="Remove" onClick=${() => unbind(k)}>${keyLabel(k)} ✕</button>`)}
          </span>
          <button class=${'btn small' + (listen === b ? ' listening' : '')} onClick=${() => setListen(listen === b ? null : b)}>
            ${listen === b ? 'Press a key… (Esc cancels)' : '+ Add key'}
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
      if (RESERVED.includes(e.code)) { setWhy(`${keyLabel(e.code)} is used by the arcade or by games. Pick another key.`); return; }
      setWhy('');
      update({ bossKey: e.code });
      setListen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [listen]);
  return html`
    <div class="row boss-key">
      <span class="small">Key</span>
      ${s.bossKey ? html`<span class="kbd">${keyLabel(s.bossKey)}</span>` : html`<span class="small">off</span>`}
      <button class=${'btn small' + (listen ? ' listening' : '')} onClick=${() => { setWhy(''); setListen(!listen); }}>
        ${listen ? 'Press a key… (Esc cancels)' : 'Change key'}</button>
      ${s.bossKey && html`<button class="btn small ghost" onClick=${() => update({ bossKey: '' })}>Turn off</button>`}
    </div>
    ${why && html`<p class="small error">${why}</p>`}`;
}

function ThemePicker() {
  const s = state.settings;
  const def = themeById(state.config && state.config.theme);
  const pick = (id) => { sfx.select(); update({ theme: id }); };
  const groups = [...new Set(THEMES.map((t) => t.group))];
  return html`
    <div class="themes" role="radiogroup" aria-label="Theme">
      <button role="radio" aria-checked=${!s.theme} class=${'theme-card default' + (!s.theme ? ' on' : '')} onClick=${() => pick('')}>
        <span class=${'theme-thumb t-' + def.id}></span>
        <span class="theme-name">Arcade default<small>${def.label}</small></span>
      </button>
      ${groups.map((g) => THEMES.filter((t) => t.group === g).map((t) => html`
        <button role="radio" aria-checked=${s.theme === t.id} class=${'theme-card' + (s.theme === t.id ? ' on' : '')}
          title=${t.hint} onClick=${() => pick(t.id)}>
          <span class=${'theme-thumb t-' + t.id}></span>
          <span class="theme-name">${t.label}<small>${t.hint}</small></span>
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
  if (pads.length === 0) return html`<p class="small">No gamepad detected. Connect one and press any button.</p>`;
  return pads.map((p) => html`
    <div class="pad">
      <div class="small">${p.id} ${p.mapping === 'standard' ? '' : '(non-standard mapping)'}</div>
      <div class="pad-buttons">${p.buttons.map((on, i) => html`<span class=${on ? 'on' : ''}>${i}</span>`)}</div>
      <div class="pad-axes">${p.axes.slice(0, 4).map((a) => html`<span><i style=${{ transform: `translateX(${a * 100}%)` }}></i></span>`)}</div>
    </div>`);
}

function ChildLock() {
  const s = state.settings;
  const [confirm, setConfirm] = useState(false);
  const on = lockOn(s);
  const games = state.games;
  async function enable() {
    const pin = await askPin({ mode: 'new', title: on ? 'Change the PIN' : 'Set a parent PIN' });
    if (!pin) return;
    const first = !on;
    setPin(pin);
    set({ settingsUnlocked: true });
    toast(first ? '🔒 Child lock on. Settings now ask for the PIN; pick the games to lock below.' : 'PIN changed.', 'ok');
  }
  const locked = on ? s.lock.games.filter((id) => games.some((g) => g.id === id)).length : 0;
  return html`
    <div class="panel wide">
      <h2>Child lock</h2>
      <p class="small">A parent PIN (${'4–8'} digits) that locked games ask for before they start. While the lock is on, these
        Settings ask for it too. It is kept in this browser only: a deterrent for children, not a security barrier.</p>
      ${!on ? html`
        <div class="row"><button class="btn small" onClick=${enable}>🔒 Set a PIN and turn on</button></div>` : html`
        <div class="row">
          <span class="lock-state">🔒 On · ${locked} locked game${locked === 1 ? '' : 's'}</span>
          <button class="btn small ghost" onClick=${enable}>Change PIN</button>
          ${locked > 0 && html`<button class="btn small ghost" onClick=${() => { clearGameLocks(); toast('All game locks removed.'); }}>Unlock all games</button>`}
          ${confirm
            ? html`<button class="btn small danger" onClick=${() => { disableLock(); setConfirm(false); toast('Child lock turned off.', 'ok'); }}>Turn off the child lock?</button>
                   <button class="btn small ghost" onClick=${() => setConfirm(false)}>Keep it</button>`
            : html`<button class="btn small ghost" onClick=${() => setConfirm(true)}>Turn off completely</button>`}
        </div>
        <div class="small">Locked games (switch a game off to remove its lock):</div>
        <div class="lock-games">
          ${games.map((g) => html`
            <label class="toggle" key=${g.id}>
              <input type="checkbox" checked=${isLocked(g.id, s)} onChange=${(e) => setGameLock(g.id, e.target.checked)} />
              <span class="sw"></span><span>${g.title}</span>
            </label>`)}
        </div>`}
    </div>`;
}

function Library() {
  const lib = state.settings.library;
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState('');
  const title = (id) => { const g = state.games.find((x) => x.id === id); return g ? g.title : id; };
  const hidden = lib.hidden.filter((id) => state.games.some((g) => g.id === id));
  return html`
    <div class="panel">
      <h2>Game library</h2>
      <p class="small">Folders and hidden games, kept in this browser. In the games list, use <b>📁 Folders</b>
        and <b>🙈 Hide</b> on a game, or drag its card onto a folder.</p>
      <div class="small">Folders</div>
      ${lib.folders.length === 0 && html`<p class="small">None yet.</p>`}
      <ul class="lib-list">
        ${lib.folders.map((f) => html`
          <li key=${f.id}>
            ${edit === f.id
              ? html`<form class="row" onSubmit=${(e) => { e.preventDefault(); if (renameFolder(f.id, name)) setEdit(null); }}>
                  <input value=${name} maxlength=${FOLDER_NAME_MAX} aria-label="Folder name" onInput=${(e) => setName(e.target.value)} />
                  <button class="btn small" disabled=${!cleanName(name)}>Save</button>
                </form>`
              : html`<span>📁 ${f.name} <small>${f.games.length}</small></span>
                <button class="btn small ghost" onClick=${() => { setEdit(f.id); setName(f.name); }}>Rename</button>
                <button class="btn small ghost" onClick=${() => { deleteFolder(f.id); toast('Folder “' + f.name + '” deleted.'); }}>Delete</button>`}
          </li>`)}
      </ul>
      <div class="small">Hidden games</div>
      ${hidden.length === 0 && html`<p class="small">None: every game is in the list.</p>`}
      <ul class="lib-list">
        ${hidden.map((id) => html`
          <li key=${id}><span>🙈 ${title(id)}</span>
            <button class="btn small ghost" onClick=${() => setHidden(id, false)}>Show again</button></li>`)}
      </ul>
    </div>`;
}

// LockedSettings stands in for Settings until the parent PIN is entered.
function LockedSettings() {
  const ask = async () => { if (await requirePin('Settings are locked')) set({ settingsUnlocked: true }); };
  useEffect(() => { if (!state.pin) ask(); }, []);
  return html`
    <section class="settings">
      <h1>Settings</h1>
      <div class="panel locked-settings">
        <div class="pin-lock" aria-hidden="true">🔒</div>
        <h2>Locked by a parent</h2>
        <p class="small">The child lock is on. Enter the parent PIN to change settings.</p>
        <button class="btn" onClick=${ask}>Enter PIN</button>
      </div>
    </section>`;
}

export function Settings() {
  if (lockOn() && !state.settingsUnlocked) return html`<${LockedSettings} />`;
  return html`<${SettingsPanels} />`;
}

function SettingsPanels() {
  const s = state.settings;
  const [name, setName] = useState(state.me ? state.me.name : '');
  async function rename(e) {
    e.preventDefault();
    try {
      const r = await api.rename(name);
      set({ me: r.player });
      localStorage.setItem('arcade.lastName', r.player.name);
      toast('Name changed to ' + r.player.name, 'ok');
    } catch (x) {
      toast(x.message, 'error');
    }
  }
  async function logout() {
    await api.logout().catch(() => {});
    location.reload();
  }
  const Toggle = ({ k, label, hint }) => html`
    <label class="toggle">
      <input type="checkbox" checked=${!!s[k]} onChange=${(e) => update({ [k]: e.target.checked })} />
      <span class="sw"></span><span>${label}${hint && html`<small>${hint}</small>`}</span>
    </label>`;

  return html`
    <section class="settings">
      <h1>Settings</h1>
      <div class="set-grid">
        <div class="panel">
          <h2>Player</h2>
          <form class="row" onSubmit=${rename}>
            <input value=${name} maxlength="16" onInput=${(e) => setName(e.target.value)} aria-label="Player name" />
            <button class="btn small">Rename</button>
          </form>
          <button class="btn small ghost" onClick=${logout}>Leave the arcade</button>
        </div>

        <div class="panel wide">
          <h2>Keyboard</h2>
          <p class="small">One mapping for all games. Bind physical keys to arcade buttons, and every game receives the key it expects.
          Keys you do not bind keep working as each game defines them.</p>
          <div class="row presets">
            ${Object.entries(PRESETS).map(([k, p]) => html`
              <button class=${'btn small' + (s.preset === k && Object.keys(s.remap).length === 0 ? ' active' : '')}
                onClick=${() => update({ preset: k, remap: {} })}>${p.label}</button>`)}
          </div>
          <${KeyBinder} />
        </div>

        <div class="panel">
          <h2>Gamepad</h2>
          <${Toggle} k="gamepad" label="Gamepad support for every game" hint="Translated to key presses for games without native support" />
          <label class="slider"><span>Stick dead zone <b>${Math.round(s.deadzone * 100)}%</b></span>
            <input type="range" min="0.1" max="0.8" step="0.05" value=${s.deadzone} onInput=${(e) => update({ deadzone: Number(e.target.value) })} />
          </label>
          <p class="small">D-pad / left stick: directions · A B X Y · Start · Select. <b>Select + Start</b> (hold): back to the arcade. <b>Home</b>: arcade menu.</p>
          <${PadTester} />
        </div>

        <div class="panel">
          <h2>Leaving a game</h2>
          <label class="slider"><span>Hold <kbd>Esc</kbd> for <b>${(s.exitHold / 1000).toFixed(1)} s</b> to exit</span>
            <input type="range" min="400" max="2500" step="100" value=${s.exitHold} onInput=${(e) => update({ exitHold: Number(e.target.value) })} />
          </label>
          <label class="slider"><span>After a round, return to the arcade in <b>${s.autoReturn ? s.autoReturn + ' s' : 'never'}</b></span>
            <input type="range" min="0" max="60" step="5" value=${s.autoReturn} onInput=${(e) => update({ autoReturn: Number(e.target.value) })} />
          </label>
          <p class="small"><kbd>F9</kbd> opens the arcade menu inside any game.</p>
        </div>

        <div class="panel">
          <h2>Boss mode</h2>
          <p class="small">Someone coming? One key hides the arcade behind a work screen and pauses the game; the same key brings it back.</p>
          <${BossKey} />
          <div class="small">Show</div>
          <div class="row presets" role="radiogroup" aria-label="Boss mode screen">
            ${BOSS_VIEWS.map(([k, label]) => html`
              <button role="radio" aria-checked=${s.bossView === k} class=${'btn small' + (s.bossView === k ? ' active' : '')}
                onClick=${() => update({ bossView: k })}>${label}</button>`)}
          </div>
          <p class="small">Random picks a different screen each time. Every screen has fresh content.
            ${s.bossKey ? html` Press <kbd>${keyLabel(s.bossKey)}</kbd> to try it, or ` : ' '}
            <button class="linkish" onClick=${() => toggleBoss(true)}>preview it now</button> (close the window with ✕ to come back).</p>
        </div>

        <${ChildLock} />
        <${Library} />

        <div class="panel wide">
          <h2>Theme</h2>
          <p class="small">The look of the arcade: colours, fonts and the animated backdrop. Stored in this browser.</p>
          <${ThemePicker} />
        </div>

        <div class="panel">
          <h2>Look & sound</h2>
          <${Toggle} k="motion" label="Animations" hint="Animated background and transitions" />
          <${Toggle} k="crt" label="CRT effect" hint="Scanlines and a soft vignette" />
          <${Toggle} k="sound" label="Menu sounds" />
          <label class="slider"><span>Volume <b>${Math.round(s.volume * 100)}%</b></span>
            <input type="range" min="0" max="1" step="0.05" value=${s.volume} onInput=${(e) => update({ volume: Number(e.target.value) })} />
          </label>
        </div>
      </div>
      <p class="small version">Arcade ${state.config && state.config.version}</p>
    </section>`;
}
