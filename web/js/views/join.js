// The way in. With saved players: who is playing? Without: the name form.
// Both offer to play without a player.
import { LangFlags } from '../flags.js';
import { html, useState, useRef, useEffect } from '../lib.js';
import { api } from '../api.js';
import { state } from '../store.js';
import { sfx } from '../sfx.js';
import { t, tp } from '../i18n.js';
import { initials } from '../util.js';
import { moveFocus } from '../nav.js';
import { addPlayer, nameTries, playerNamed, usePlayer, PLAYERS_MAX } from '../players.js';

let back = null; // leaves the name form, when there is somewhere to go

// navJoin steers this screen with the arrow keys or a gamepad (see app.js).
export function navJoin(b, repeat) {
  const root = document.querySelector('.join-card');
  if (!root) return false;
  if (moveFocus(root, b)) { sfx.move(); return true; }
  if (b === 'a' || b === 'start') {
    const el = document.activeElement;
    if (!root.contains(el) || (el.tagName !== 'BUTTON' && el.type !== 'checkbox')) return false;
    if (!repeat) el.click();
    return true;
  }
  if (b === 'b' && back) { back(); return true; }
  return false;
}

// joinFirst joins with the first of these names that is free.
async function joinFirst(names, pass) {
  for (let i = 0; ; i++) {
    try {
      return (await api.join(names[i], pass)).player;
    } catch (e) {
      if (e.status !== 409 || i === names.length - 1) throw e;
    }
  }
}

function lastName() {
  try { return localStorage.getItem('arcade.lastName') || ''; } catch { return ''; }
}
export function rememberName(name) {
  try { localStorage.setItem('arcade.lastName', name); } catch { /* asks again next time */ }
}

// Names to play under without a player: the one used last time, unless it
// belongs to a saved player, else a guest name.
function guestNames() {
  const guest = () => t('Guest') + ' ' + (100 + Math.floor(Math.random() * 900));
  const own = [state.session && state.session.name, lastName()].find((n) => n && !playerNamed(n));
  return own ? [own, guest(), guest()] : [guest(), guest(), guest()];
}

// onJoined(player, id) gets the session and the saved player's id ('' =
// playing without one).
export function Join({ onJoined }) {
  const players = state.players;
  const [form, setForm] = useState(players.length === 0);
  const [name, setName] = useState(players.length ? '' : lastName());
  const [save, setSave] = useState(true);
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef();
  const card = useRef();
  const needPass = !!(state.config && state.config.needPassphrase && !state.session);

  const canGoBack = form && players.length > 0;
  back = canGoBack ? () => { sfx.back(); setErr(''); setForm(false); } : null;
  useEffect(() => () => { back = null; }, []);
  useEffect(() => {
    const el = form ? input.current : card.current && card.current.querySelector('.pl-card');
    if (el) el.focus();
  }, [form]);

  async function run(fn) {
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (x) {
      setErr(x.message);
      sfx.back();
      setBusy(false);
    }
  }

  const choose = (p) => run(async () => {
    const me = await joinFirst(nameTries(p.name), pass);
    sfx.coin();
    await usePlayer(p.id);
    await onJoined(me, p.id);
  });

  const skip = () => run(async () => {
    const me = await joinFirst(guestNames(), pass);
    sfx.coin();
    await usePlayer('');
    await onJoined(me, '');
  });

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (save && playerNamed(name)) throw new Error(t('There is already a saved player with that name.'));
      if (save && players.length >= PLAYERS_MAX) throw new Error(t('No room for more players in this browser. Delete one in Settings first.'));
      const me = (await api.join(name, pass)).player;
      const p = save ? addPlayer(me.name) : null;
      if (!p) rememberName(me.name);
      sfx.coin();
      await usePlayer(p ? p.id : '');
      await onJoined(me, p ? p.id : '', save && !p);
    });
  };

  const passInput = needPass && html`
    <label for="ppass">${t('Arcade passphrase')}</label>
    <input id="ppass" type="password" value=${pass} onInput=${(e) => setPass(e.target.value)} />`;
  const error = err && html`<p class="error" role="alert">${err}</p>`;
  const skipButton = html`<button type="button" class="btn small ghost pl-skip" disabled=${busy} onClick=${skip}>${t('Skip: play without a player')}</button>`;

  return html`
    <div class="join">
      <div class="join-card" ref=${card}>
        <div class="logo big">
          <span class="logo-word">ARCADE</span>
          <span class="logo-sub">${tp(state.games.length || 10, '{n} game · one cabinet', '{n} games · one cabinet')}</span>
        </div>
        ${form ? html`
          <form onSubmit=${submit} autocomplete="off" onKeyDown=${(e) => { if (e.key === 'Escape' && back) { e.preventDefault(); back(); } }}>
            <label for="pname">${t('Choose your player name')}</label>
            <input id="pname" ref=${input} maxlength="16" value=${name} placeholder=${t('e.g. Pixel Pilot')}
              onInput=${(e) => setName(e.target.value)} spellcheck="false" />
            ${passInput}
            <label class="toggle pl-save">
              <input type="checkbox" checked=${save} onChange=${(e) => { sfx.move(); setSave(e.target.checked); }} />
              <span class="sw"></span><span>${t('Save as a player')}<small>${t('Keeps your settings, language, theme, sort order and view for next time, in this browser.')}</small></span>
            </label>
            ${error}
            <button class="btn coin" disabled=${busy || name.trim().length < 2}>
              <span class="coin-dot"></span> ${t('Insert coin')}
            </button>
            <p class="hint">${t('2–16 letters, digits, spaces, - or _. Your name is shown to other players.')}</p>
            <div class="pl-more">
              ${canGoBack && html`<button type="button" class="btn small ghost" onClick=${() => back()}>← ${t('Back')}</button>`}
              ${skipButton}
            </div>
          </form>`
        : html`
          <div class="pl-who">
            <h1>${t('Who is playing?')}</h1>
            <div class="pl-grid">
              ${players.map((p, i) => html`
                <button type="button" class="pl-card" key=${p.id} disabled=${busy} style=${{ '--c': `hsl(${(i * 137 + 320) % 360} 90% 68%)` }} onClick=${() => choose(p)}>
                  <span class="avatar" aria-hidden="true">${initials(p.name)}</span><span class="pl-name">${p.name}</span>
                </button>`)}
              <button type="button" class="pl-card new" disabled=${busy} onClick=${() => { sfx.select(); setErr(''); setForm(true); }}>
                <span class="avatar" aria-hidden="true">＋</span><span class="pl-name">${t('New player')}</span>
              </button>
            </div>
            ${passInput}
            ${error}
            ${skipButton}
            <p class="hint">${t('Each player has their own settings, language, theme, sort order and view.')}</p>
          </div>`}
        <div class="join-lang"><${LangFlags} names /></div>
      </div>
    </div>`;
}
