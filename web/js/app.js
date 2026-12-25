// Arcade launcher UI.
import { html, render, useEffect, useRef } from './lib.js';
import { api } from './api.js';
import { state, set, useStore, toast, gameById } from './store.js';
import { loadSettings } from './settings.js';
import { startBackground } from './bg.js';
import { activeTheme, applyTheme } from './themes.js';
import { startNav } from './nav.js';
import { sfx, configureSfx } from './sfx.js';
import { Join, navJoin } from './views/join.js';
import { Games, gridColumns } from './views/games.js';
import { CupTab, navCup, dailyGame } from './views/cup.js';
import { Fame } from './views/fame.js';
import { Settings } from './views/settings.js';
import { Help, navHelp } from './views/help.js';
import { focusSearch, navFilters } from './views/filters.js';
import { Sidebar } from './views/sidebar.js';
import { Player } from './views/player.js';
import { Boss, toggleBoss } from './views/boss.js';
import { selectedGame, moveSelection, cycleView, cycleSort, cycleLayout } from './library.js';
import { PinDialog, requireGamePin, navPin, loadLock } from './childlock.js';
import { loadCup, better } from './cup.js';
import { stampGame, stampDaily } from './stamps.js';
import { t, N_, loadLang, detectLang } from './i18n.js';
import { systemText } from './views/sidebar.js';
import { LangFlags } from './flags.js';
import { loadPlayers, usePlayer, rememberPlayer, rememberedPlayer, forgetPlayer } from './players.js';

set({ settings: loadSettings(), players: loadPlayers(), cup: loadCup() });

const TABS = [['games', N_('Games')], ['cup', N_('Arcade Cup')], ['fame', N_('Hall of Fame')], ['settings', N_('Settings')], ['help', N_('Help')]];

// --- data --------------------------------------------------------------------

async function loadGames() {
  const r = await api.games();
  set({ games: r.games });
}
async function loadScores() {
  set({ scores: await api.scores() });
}
async function loadDaily() {
  set({ daily: await api.daily() });
}

let es = null;
function connect() {
  if (es) es.close();
  es = new EventSource('/api/events');
  es.addEventListener('open', () => set({ connected: true }));
  es.addEventListener('error', () => set({ connected: false }));
  es.addEventListener('hello', (e) => {
    const d = JSON.parse(e.data);
    set({ me: d.me, online: d.online || [], chat: d.chat || [] });
    applyStatuses(d.games || []);
  });
  es.addEventListener('presence', (e) => {
    const online = JSON.parse(e.data) || [];
    const counts = {};
    online.forEach((p) => { if (p.game) counts[p.game] = (counts[p.game] || 0) + 1; });
    set((s) => ({ online, games: s.games.map((g) => ({ ...g, playing: counts[g.id] || 0 })) }));
  });
  es.addEventListener('chat', (e) => {
    const m = JSON.parse(e.data);
    set((s) => ({ chat: [...s.chat, m].slice(-200), unread: !s.settings.chat ? 0 : s.view === 'play' || !s.sidebar ? s.unread + 1 : 0 }));
    if (m.kind === 'chat' && state.settings.chat && (!state.me || m.from !== state.me.name)) sfx.chat();
    if (m.kind === 'announce') toast('📣 ' + m.text, 'announce', 8000);
    if (m.kind === 'system' && (m.key === 'record' || m.text.startsWith('🏆'))) { toast(systemText(m), 'record', 7000); sfx.fanfare(); }
  });
  es.addEventListener('chatCleared', () => set({ chat: [] }));
  es.addEventListener('game', (e) => applyStatuses([JSON.parse(e.data)]));
  es.addEventListener('scores', () => { loadScores().catch(() => {}); loadGames().catch(() => {}); });
  es.addEventListener('daily', () => { loadDaily().catch(() => {}); });
  es.addEventListener('kicked', () => { es.close(); forgetPlayer(); usePlayer(''); set({ me: null, session: null, playing: null, turn: null, view: 'games' }); toast(t('You were removed from the arcade.'), 'error', 10000); });
  es.addEventListener('childlock', () => { loadLock(); });
}

function applyStatuses(list) {
  const by = Object.fromEntries(list.map((s) => [s.id, s.state]));
  set((s) => ({ games: s.games.map((g) => (by[g.id] ? { ...g, state: by[g.id] } : g)) }));
}

// --- actions -----------------------------------------------------------------

// turn is set when the game is somebody's turn in a cup.
async function play(g, turn = null) {
  if (!g || state.view === 'play' || state.pin) return;
  if (!(await requireGamePin(g))) return;
  if (state.view === 'play') return;
  sfx.select();
  set({ view: 'play', playing: g, turn, prevView: state.view });
}

// A round was finished. In a cup it counts for whoever's turn it is.
function onRound(g, score) {
  if (state.turn) set({ turn: { ...state.turn, best: better(state.cup, g.id, state.turn.best, score) } });
  onTried(g);
  const d = dailyGame();
  if (d && d.id === g.id && owner() !== null) stampDaily(owner(), state.daily.today.date);
}

// Stamps go to the player in use, in a cup to the saved player whose turn it
// is; somebody without a saved player has no card.
const owner = () => (state.turn ? state.turn.pid || null : state.player);
// The play count is for everybody; the server counts a visit once.
const onTried = (g) => {
  api.tried(g.id).catch(() => {});
  if (owner() !== null) stampGame(owner(), g.id);
};

function exitGame() {
  if (state.view !== 'play') return;
  sfx.back();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const { turn, prevView } = state;
  set({ view: turn || prevView === 'cup' ? 'cup' : 'games', playing: null, turn: null, ...(turn ? { cupPending: { score: turn.best } } : {}) });
  loadScores().catch(() => {});
  loadGames().catch(() => {}); // the play counts
  setTimeout(() => window.focus(), 0);
}

// enter opens the lobby for a session and a saved player ('' = without one).
// The child lock is loaded first, so no locked game can slip through.
async function enter(me, player, notSaved) {
  rememberPlayer(player);
  set({ session: me });
  await loadLock();
  set({ me, view: 'games' });
  connect();
  if (notSaved) toast(t('This browser does not let the arcade save players. You are playing without one.'), 'error', 9000);
  else if (player) {
    const p = state.players.find((x) => x.id === player);
    if (p && p.name.toLowerCase() !== me.name.toLowerCase()) toast(t('{name} is in the arcade somewhere else, so you are {alias} here.', { name: p.name, alias: me.name }), 'info', 8000);
  }
}

// switchPlayer goes back to the question who is playing. The session stays
// until somebody is chosen, so the passphrase is not asked for again.
async function switchPlayer() {
  sfx.back();
  if (es) { es.close(); es = null; }
  forgetPlayer();
  const session = state.me;
  await usePlayer('');
  set({ me: null, session, players: loadPlayers(), view: 'games', connected: false, cupPending: null });
}

function onButton(b, repeat) {
  if (state.view === 'play' || state.boss) return false;
  if (!state.me) return state.config ? navJoin(b, repeat) : false;
  if (state.pin) return navPin(b);
  // a key held down since the last screen starts nothing
  if (repeat && (b === 'a' || b === 'start')) return true;
  if (state.view === 'games' && state.filterOpen && navFilters(b, repeat)) return true;
  const tabs = TABS.map((x) => x[0]);
  const ti = tabs.indexOf(state.view);
  if (b === 'next' || b === 'prev') {
    const n = (ti + (b === 'next' ? 1 : tabs.length - 1)) % tabs.length;
    sfx.move();
    set({ view: tabs[n] });
    return true;
  }
  if (state.view === 'help' && navHelp(b)) return true;
  if (state.view === 'cup' && navCup(b, repeat)) return true;
  if (b === 'filter' || b === 'search') {
    set({ view: 'games', ...(b === 'filter' ? { filterOpen: true } : {}) });
    if (b === 'search' && !focusSearch()) setTimeout(focusSearch, 0); // not drawn yet from another tab
    sfx.move();
    return true;
  }
  if (state.view !== 'games') {
    if (b === 'b') { sfx.back(); set({ view: 'games' }); return true; }
    return false;
  }
  if (b === 'x') { sfx.move(); cycleView(1); return true; }
  if (b === 'y') { sfx.move(); cycleSort(); return true; }
  if (b === 'view' || b === 'select') { sfx.move(); cycleLayout(); return true; }
  // in a gallery ↑ ↓ move a whole row
  const row = state.settings.layout === 'big' || state.settings.layout === 'small' ? gridColumns() : 1;
  if (b === 'left') { if (moveSelection(-1)) sfx.move(); return true; }
  if (b === 'right') { if (moveSelection(1)) sfx.move(); return true; }
  if (b === 'up') { if (moveSelection(-row)) sfx.move(); return true; }
  if (b === 'down') { if (moveSelection(row)) sfx.move(); return true; }
  if (b === 'a' || b === 'start') { play(selectedGame()); return true; }
  return false;
}

// --- components --------------------------------------------------------------

function TopBar() {
  const s = state;
  return html`
    <header class="topbar">
      <div class="logo"><span class="logo-word">ARCADE</span></div>
      <nav class="tabs" role="tablist">
        ${TABS.map(([k, label]) => html`
          <button role="tab" aria-selected=${s.view === k} class=${s.view === k ? 'on' : ''}
            onClick=${() => { sfx.move(); set({ view: k }); }}>${t(label)}</button>`)}
      </nav>
      <div class="topbar-me">
        <span class=${'conn ' + (s.connected ? 'ok' : 'down')} title=${s.connected ? t('Connected') : t('Reconnecting…')}></span>
        <button class="pill" onClick=${() => set((x) => ({ sidebar: !x.sidebar, unread: 0 }))} title=${s.settings.chat ? t('Players and chat') : t('Players')}>
          👥 ${s.online.length} ${s.unread > 0 && html`<b class="unread">${s.unread}</b>`}
        </button>
        ${s.players.length > 0 && html`<button class="pill" title=${t('Change player')} aria-label=${t('Change player')} onClick=${switchPlayer}>⇄</button>`}
        ${s.me && html`<button class="pill name" style=${{ '--c': s.me.color }} title=${t('Change player')} aria-label=${s.me.name + ': ' + t('Change player')} onClick=${switchPlayer}>${s.me.name}</button>`}
        <${LangFlags} />
      </div>
    </header>`;
}

function Toasts() {
  return html`<div class="toasts" aria-live="polite">
    ${state.toasts.map((t) => html`<div class=${'toast ' + t.kind} key=${t.id}>${t.text}</div>`)}
  </div>`;
}

function App() {
  const s = useStore();
  const canvas = useRef();
  const bg = useRef();
  useEffect(() => {
    bg.current = startBackground(canvas.current, () => {
      const g = state.view === 'games' ? selectedGame() : null;
      return g ? g.color : '#ff4fd8';
    }, () => activeTheme(state.settings, state.config).id);
    // the boss key works everywhere: lobby, settings, join screen and, via
    // the bridge, inside games. Registered before the menu navigation so it
    // wins over it; the key binders in Settings stop it in the capture phase.
    const onBossKey = (e) => {
      const k = state.settings.bossKey;
      if (!k || e.code !== k || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (typing && e.key.length === 1) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) toggleBoss();
    };
    window.addEventListener('keydown', onBossKey);
    const stop = startNav(() => state.settings, onButton);
    return () => { window.removeEventListener('keydown', onBossKey); stop(); };
  }, []);
  useEffect(() => applyTheme(activeTheme(s.settings, s.config)), [s.settings.theme, s.config]);
  useEffect(() => {
    configureSfx(s.settings.sound && !s.boss, s.settings.volume);
    document.documentElement.classList.toggle('crt', !!s.settings.crt);
    document.documentElement.classList.toggle('still', !s.settings.motion);
    applyZoom();
    if (!bg.current) return;
    if (s.view === 'play' || s.boss) bg.current.pause();
    else if (s.settings.motion) bg.current.resume();
    else bg.current.still();
  }, [s.view, s.settings, s.selectedId, s.config, !!s.boss]);
  // the PIN opens Settings for one visit only
  useEffect(() => { if (s.view !== 'settings' && (s.settingsUnlocked || s.lockToken)) set({ settingsUnlocked: false, lockToken: '' }); }, [s.view]);

  const joined = !!s.me;
  return html`
    <canvas class="bg" ref=${canvas} aria-hidden="true"></canvas>
    <div class="crt-overlay" aria-hidden="true"></div>
    ${!joined && s.config && html`<${Join} onJoined=${enter} />`}
    ${joined && html`
      <div class=${'shell' + (s.view === 'play' ? ' behind' : '')}>
        <${TopBar} />
        <div class="body">
          <main class="main">
            ${s.view === 'games' && html`<${Games} onPlay=${play} />`}
            ${s.view === 'cup' && html`<${CupTab} onPlay=${play} />`}
            ${s.view === 'fame' && html`<${Fame} />`}
            ${s.view === 'settings' && html`<${Settings} />`}
            ${s.view === 'help' && html`<${Help} />`}
          </main>
          <${Sidebar} />
        </div>
      </div>
      ${s.view === 'play' && s.playing && html`<${Player} game=${gameById(s.playing.id) || s.playing} turn=${s.turn} onRound=${onRound} onTried=${onTried} onExit=${exitGame} />`}`}
    ${s.pin && html`<${PinDialog} key=${s.pin.title + s.pin.mode} />`}
    <${Toasts} />
    ${s.boss && html`<${Boss} key=${s.boss.seed} />`}`;
}

// --- boot --------------------------------------------------------------------

async function boot() {
  try {
    const [config, me] = await Promise.all([api.config(), api.me()]);
    // with saved players: go on with this tab's one after a reload, else ask
    let player = '';
    let ask = false;
    if (me.player && state.players.length) {
      const id = rememberedPlayer(config.run);
      ask = id === null;
      player = id || '';
    }
    if (player) await usePlayer(player);
    const go = !!me.player && !ask;
    await Promise.all([loadGames(), loadScores(), loadDaily(), go ? loadLock() : null]);
    set({ config, session: me.player, me: go ? me.player : null });
    if (go) connect();
  } catch (e) {
    toast(t('The arcade server is not reachable: {error}', { error: e.message }), 'error', 60000);
  }
  if (narrow()) set({ sidebar: false });
}

// Layout breakpoints. The interface is enlarged with CSS zoom (the 4K steps
// in app.css times the player's text size), and media queries only see the
// window's real width. So the layout follows the effective width instead:
// html gets class wN while window width / zoom <= N px (rules .wN … in app.css).
const BREAKPOINTS = [600, 640, 900, 1100, 1250, 1400];
function applyZoom() {
  const root = document.documentElement;
  const text = state.settings.textSize || 1;
  root.style.setProperty('--text-zoom', String(text));
  const ui = parseFloat(getComputedStyle(root).getPropertyValue('--ui-zoom')) || 1;
  const w = window.innerWidth / (ui * text);
  const was = root.classList.contains('w900');
  for (const b of BREAKPOINTS) root.classList.toggle('w' + b, w <= b);
  // the side panel covers the screen once the layout gets narrow: close it then
  if (!was && w <= 900 && state.sidebar) set({ sidebar: false });
}
const narrow = () => document.documentElement.classList.contains('w900');
applyZoom();
window.addEventListener('resize', applyZoom);

// the language first, so the first screen is already in it
loadLang(detectLang(state.settings.lang)).finally(() => {
  render(html`<${App} />`, document.getElementById('app'));
  boot();
});
setInterval(() => {
  if (!state.me || state.view === 'play') return;
  loadGames().catch(() => {});
  loadLock(); // the command line may have changed it
  if (!state.daily || Date.now() >= Date.parse(state.daily.next)) loadDaily().catch(() => {}); // a new day
}, 30000);
