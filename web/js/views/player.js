// The game frame. The game runs in an iframe on its own origin; the bridge
// inside talks to us with postMessage (checked against that origin).
import { html, useEffect, useRef, useState } from '../lib.js';
import { state, set } from '../store.js';
import { api } from '../api.js';
import { bridgeSettings } from '../settings.js';
import { fmt } from '../util.js';
import { Chat, Online } from './sidebar.js';
import { sfx } from '../sfx.js';
import { toggleBoss } from './boss.js';
import { t, th, lang } from '../i18n.js';

// The game opens in the arcade's language: the bridge reads arcade-lang
// (and takes it out of the address before the game sees it).
function withLang(url) {
  try { const u = new URL(url); u.searchParams.set('arcade-lang', lang()); return u.href; } catch { return url; }
}

export function Player({ game, turn, onRound, onTried, onExit }) {
  const frame = useRef();
  const [phase, setPhase] = useState('starting'); // starting | loading | playing | error
  const [error, setError] = useState('');
  const [hold, setHold] = useState(0);
  const [menu, setMenu] = useState(false);
  const [over, setOver] = useState(null); // {score, left}; left is null without auto return
  const overTimer = useRef(0);
  useEffect(() => () => clearTimeout(overTimer.current), []);
  const [bar, setBar] = useState(true);
  const [url, setUrl] = useState('');
  const [chat, setChat] = useState(false);

  // start (or wake) the game server, then load it
  useEffect(() => {
    let alive = true;
    api.presence(game.id).catch(() => {});
    api.start(game.id)
      .then((r) => { if (alive) { setUrl(withLang(r.url)); setPhase('loading'); } })
      .catch((e) => { if (alive) { setError(e.data && e.data.detail ? t(e.data.detail) : e.message); setPhase('error'); } });
    return () => { alive = false; api.presence('').catch(() => {}); };
  }, [game.id]);

  // half a minute in the game counts as having tried it (boss mode aside)
  useEffect(() => {
    if (phase !== 'playing' || state.boss) return;
    const tm = setTimeout(() => onTried(game), 30000);
    return () => clearTimeout(tm);
  }, [phase, !!state.boss]);

  const send = (msg) => {
    const w = frame.current && frame.current.contentWindow;
    if (w) w.postMessage({ source: 'arcade-launcher', ...msg }, game.origin);
  };
  const focusGame = () => {
    if (frame.current) frame.current.focus();
    send({ type: 'focus' });
  };

  // messages from the bridge
  useEffect(() => {
    function onMsg(e) {
      if (e.origin !== game.origin || !frame.current || e.source !== frame.current.contentWindow) return;
      const m = e.data;
      if (!m || m.source !== 'arcade-bridge') return;
      switch (m.type) {
        case 'hello':
        case 'ready':
          send({ type: 'settings', settings: bridgeSettings(state.settings) });
          if (state.boss) send({ type: 'boss', on: true });
          setPhase('playing');
          break;
        case 'boss':
          toggleBoss();
          break;
        case 'exitProgress':
          setHold(Math.max(0, Math.min(1, Number(m.progress) || 0)));
          break;
        case 'exit':
          setHold(0);
          onExit();
          break;
        case 'menu':
          if (!state.boss) setMenu((v) => !v);
          break;
        case 'edge':
          if (!state.boss) showBar();
          break;
        case 'gameover':
          api.played(game.id).catch(() => {});
          {
            // let the game show its own result screen first
            const score = typeof m.score === 'number' ? m.score : null;
            onRound(game, score);
            const left = state.settings.autoReturn > 0 ? state.settings.autoReturn : null;
            clearTimeout(overTimer.current);
            overTimer.current = setTimeout(() => setOver({ score, left }), 2000);
          }
          break;
      }
    }
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [game.id, game.origin]);

  // re-send settings when they change
  useEffect(() => { if (phase === 'playing') send({ type: 'settings', settings: bridgeSettings(state.settings) }); }, [state.settings]);

  // boss mode: the bridge freezes the game while the fake work screen is up
  const bossOn = !!state.boss;
  const bossSeen = useRef(false);
  useEffect(() => {
    if (!bossOn && !bossSeen.current) return;
    bossSeen.current = true;
    send({ type: 'boss', on: bossOn });
    if (!bossOn) setTimeout(focusGame, 30);
  }, [bossOn]);

  // auto return after a round
  useEffect(() => {
    if (!over || over.left == null || bossOn) return;
    if (over.left <= 0) { onExit(); return; }
    const tm = setTimeout(() => setOver((o) => o && { ...o, left: o.left - 1 }), 1000);
    return () => clearTimeout(tm);
  }, [over, bossOn]);

  // keyboard while the launcher (not the game) has focus
  useEffect(() => {
    let escAt = 0, raf = 0;
    const tick = () => {
      const p = Math.min(1, (performance.now() - escAt) / state.settings.exitHold);
      setHold(p);
      if (p >= 1) { escAt = 0; setHold(0); onExit(); return; }
      raf = requestAnimationFrame(tick);
    };
    function down(e) {
      if (state.boss || (e.target && e.target.tagName === 'INPUT')) return;
      if (e.code === 'F9') { e.preventDefault(); setMenu((v) => !v); }
      if (e.code === 'Escape' && !e.repeat) {
        if (menu) { setMenu(false); focusGame(); return; }
        escAt = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }
    function up(e) {
      if (e.code === 'Escape') { escAt = 0; cancelAnimationFrame(raf); setHold(0); }
    }
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); cancelAnimationFrame(raf); };
  }, [menu]);

  // toolbar auto-hide (not while the mouse is on it); the bridge reports
  // the mouse at the top edge of the game ('edge'), which shows it again
  const [barHover, setBarHover] = useState(false);
  const [barKick, setBarKick] = useState(0);
  const showBar = () => { setBar(true); setBarKick((k) => k + 1); };
  useEffect(() => {
    if (!bar || menu || barHover) return;
    const tm = setTimeout(() => setBar(false), 5000);
    return () => clearTimeout(tm);
  }, [bar, menu, barHover, barKick]);

  function fullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().then(focusGame).catch(() => {});
  }

  const R = 46, C = 2 * Math.PI * R;
  const chatOn = state.settings.chat && !(state.config && !state.config.chat);
  return html`
    <div class="player" style=${{ '--accent': game.color }} onMouseMove=${(e) => { if (e.clientY < 70) showBar(); }}>
      ${url && html`
        <iframe ref=${frame} src=${url} title=${game.title} class=${phase === 'playing' ? 'on' : ''}
          allow="gamepad; fullscreen; autoplay; accelerometer; gyroscope"
          referrerpolicy="no-referrer"
          onLoad=${() => { setPhase('playing'); send({ type: 'settings', settings: bridgeSettings(state.settings) }); setTimeout(focusGame, 50); }}></iframe>`}

      ${phase !== 'playing' && html`
        <div class="loading">
          <div class="loading-title">${game.title}</div>
          ${phase === 'error'
            ? html`<p class="error">${t('This game could not be started.')}</p><p class="small">${error}</p>
                   <button class="btn" onClick=${onExit}>${t('Back to the arcade')}</button>`
            : html`<div class="spinner"></div><p class="small">${phase === 'starting' ? t('Powering up the cabinet…') : t('Loading…')}</p>`}
        </div>`}

      <button class=${'gtab' + (bar || menu ? ' hide' : '')} onClick=${showBar} onMouseEnter=${showBar}
        aria-label=${t('Show the arcade bar')} title=${t('Back to the arcade')}>▾ ${t('Arcade')}</button>
      <div class=${'gbar' + (bar || menu ? ' show' : '')} onMouseEnter=${() => setBarHover(true)} onMouseLeave=${() => setBarHover(false)}>
        <button class="btn small exit" onClick=${onExit} title=${t('Back to the arcade (hold Esc)')}>⏏ <span class="wide-only">${t('Back to the arcade')}</span><span class="narrow-only">${t('Arcade')}</span></button>
        <span class="gtitle">${turn ? turn.name + ' · ' : ''}${game.title}</span>
        <span class="hint">${th('Hold {esc} or 🎮 {select}+{start} to exit · {f9} menu', { esc: html`<kbd>Esc</kbd>`, select: html`<kbd>Select</kbd>`, start: html`<kbd>Start</kbd>`, f9: html`<kbd>F9</kbd>` })}</span>
        ${chatOn && html`<button class="btn small ghost" onClick=${() => setChat((v) => !v)} title=${t('Chat')} aria-label=${t('Chat')}>💬</button>`}
        <button class="btn small ghost" onClick=${fullscreen} title=${t('Full screen')} aria-label=${t('Full screen')}>⛶</button>
      </div>
      <button class="fab-exit" onClick=${onExit} aria-label=${t('Back to the arcade')}>⏏</button>

      ${hold > 0 && html`
        <div class="hold" aria-hidden="true">
          <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r=${R} class="bg" />
            <circle cx="50" cy="50" r=${R} class="fg" style=${{ strokeDasharray: C, strokeDashoffset: C * (1 - hold) }} /></svg>
          <span>${t('Back to the arcade')}</span>
        </div>`}

      ${chat && chatOn && html`<div class="ingame-chat"><${Chat} compact /></div>`}

      ${menu && html`
        <div class="overlay" onClick=${(e) => { if (e.target === e.currentTarget) { setMenu(false); focusGame(); } }}>
          <div class="menu-card">
            <h2>${game.title}</h2>
            <button class="btn" onClick=${() => { setMenu(false); focusGame(); }}>${t('Resume')}</button>
            ${chatOn && html`<button class="btn ghost" onClick=${() => { setMenu(false); setChat(true); }}>${t('Open chat')}</button>`}
            <button class="btn ghost" onClick=${fullscreen}>${t('Toggle full screen')}</button>
            <button class="btn danger" onClick=${onExit}>${t('Exit to the arcade')}</button>
            <div class="menu-online"><${Online} /></div>
          </div>
        </div>`}

      ${over && html`
        <div class="round-over">
          <div class="ro-title">${turn ? turn.name : t('Round over')}</div>
          ${over.score != null && html`<div class="ro-score">${fmt(over.score)}</div>`}
          ${game.best && over.score != null && over.score >= game.best.score && html`<div class="ro-record">${t('New arcade record?')}</div>`}
          <div class="row">
            <button class="btn" onClick=${() => { sfx.select(); setOver(null); focusGame(); }}>${t('Keep playing')}</button>
            <button class="btn ghost" onClick=${onExit}>${turn ? '🏆 ' : ''}${over.left != null ? (turn ? t('Cup ({n})', { n: over.left }) : t('Arcade ({n})', { n: over.left })) : turn ? t('To the cup') : t('Arcade')}</button>
          </div>
        </div>`}
    </div>`;
}
