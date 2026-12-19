// Child lock: a master PIN guards the Settings tab, and locked games ask for
// a PIN before they start: their own PIN, or the master PIN. The lock lives
// on the server (data directory, salted hashes) and applies to every
// browser; the command line can reset it (arcade -childlock-...). It keeps
// children out of games in the launcher; it does not stop someone who opens
// a game's address directly.
import { html, useEffect, useRef, useState } from './lib.js';
import { state, set, toast } from './store.js';
import { api } from './api.js';
import { sfx } from './sfx.js';
import { t, tp } from './i18n.js';

export const PIN_MIN = 4;
export const PIN_MAX = 8;

// --- state --------------------------------------------------------------------------

export async function loadLock() {
  try {
    const l = await api.lock();
    set({ lock: { master: !!l.master, games: l.games || {} } });
    if (!l.master && state.lockToken) set({ lockToken: '' });
  } catch { /* keep the last known state */ }
}

export function lockOn(s = state) {
  return !!(s.lock && s.lock.master);
}

export function isLocked(gameId, s = state) {
  return !!(s.lock && s.lock.games[gameId]);
}

export function ownPin(gameId, s = state) {
  return !!(s.lock && s.lock.games[gameId] && s.lock.games[gameId].ownPin);
}

export function anyLock(s = state) {
  return lockOn(s) || Object.keys((s.lock && s.lock.games) || {}).length > 0;
}

// check asks the server; it resolves the answer, false or {wait: seconds}.
async function check(pin, game) {
  try {
    return await api.lockCheck(pin, game);
  } catch (e) {
    if (e.status === 429) return { wait: (e.data && e.data.wait) || 5 };
    if (e.status === 403) return false;
    throw e;
  }
}

// --- asking for the PIN -------------------------------------------------------------

// askPin opens the PIN pad. With opts.check (an async pin => answer) it
// resolves the answer once a PIN passes, or false when cancelled; in mode
// "new" it asks for a new PIN twice and resolves it, or ''.
export function askPin(opts) {
  if (state.pin) state.pin.resolve(state.pin.mode === 'new' ? '' : false);
  return new Promise((resolve) => set({ pin: { mode: 'verify', ...opts, resolve } }));
}

// requireGamePin resolves true for an unlocked game, else asks for its PIN.
export async function requireGamePin(g) {
  if (!isLocked(g.id)) return true;
  const r = await askPin({
    title: t('{game} is locked', { game: g.title }),
    sub: ownPin(g.id) ? t('Enter the PIN of this game or the master PIN') : t('Enter the master PIN to play'),
    check: (pin) => check(pin, g.id),
  });
  return !!r;
}

// unlockSettings asks for the master PIN once and keeps the settings token.
export async function unlockSettings(title) {
  if (!lockOn() || state.lockToken) return true;
  const r = await askPin({ title: title || t('Settings are locked'), sub: t('Enter the master PIN'), check: (pin) => check(pin, '') });
  if (!r) return false;
  set({ lockToken: r.token || '', settingsUnlocked: true });
  return true;
}

// change sends a change of the lock (the settings token goes along).
export async function change(op, extra = {}) {
  try {
    const r = await api.lockChange({ token: state.lockToken, op, ...extra });
    if (r && r.token) set({ lockToken: r.token, settingsUnlocked: true });
    if (op === 'off') set({ lockToken: '' });
    await loadLock();
    return true;
  } catch (e) {
    if (e.status === 401) set({ lockToken: '', settingsUnlocked: false });
    toast(e.message, 'error');
    await loadLock();
    return false;
  }
}

// newPin asks for a new PIN (twice); '' when cancelled.
export function newPin(title) {
  return askPin({ mode: 'new', title });
}

// --- the PIN pad --------------------------------------------------------------------

// The gamepad and the menu keys steer the pad through navPin (see app.js).
let padNav = null;
export function navPin(b) {
  return padNav ? padNav(b) : false;
}

// Typing goes through one capture listener, installed once, so keys pressed
// right as the pad opens are not lost.
let keyHandler = null;
window.addEventListener('keydown', (e) => { if (state.pin && keyHandler) keyHandler(e); }, true);

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];

export function PinDialog() {
  const p = state.pin;
  // the typed PIN lives in refs too, so fast typing never reads a stale value
  const [pin, setPinState] = useState('');
  const [, setFirstState] = useState('');
  const pinRef = useRef('');
  const firstRef = useRef('');
  const setPinText = (v) => { pinRef.current = v; setPinState(v); };
  const setFirst = (v) => { firstRef.current = v; setFirstState(v); };
  const first = firstRef.current;
  const [msg, setMsg] = useState('');
  const [shake, setShake] = useState(0);
  const [focus, setFocusState] = useState(-1);
  const focusRef = useRef(-1);
  const setFocus = (v) => { focusRef.current = v; setFocusState(v); };
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const card = useRef();
  const waiting = until > now;

  useEffect(() => {
    if (!waiting) return;
    const tm = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tm);
  }, [waiting]);

  const cancelValue = p.mode === 'new' ? '' : false;
  function close(value) {
    set({ pin: null });
    p.resolve(value);
  }
  function fail(text) {
    setMsg(text);
    setPinText('');
    setShake((x) => x + 1);
    sfx.back();
  }
  async function submit() {
    if (waiting || busyRef.current) return;
    const pin = pinRef.current, first = firstRef.current;
    if (pin.length < PIN_MIN) { fail(t('A PIN has {min} to {max} digits.', { min: PIN_MIN, max: PIN_MAX })); return; }
    if (p.mode === 'new') {
      if (!first) { setFirst(pin); setPinText(''); setMsg(''); sfx.select(); return; }
      if (pin !== first) { setFirst(''); fail(t('The PINs did not match. Start again.')); return; }
      sfx.select();
      close(pin);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    let r = null;
    try {
      r = await p.check(pin);
    } catch (e) {
      fail(e.message);
      return;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
    if (r && r.wait) {
      setUntil(Date.now() + r.wait * 1000);
      setNow(Date.now());
      fail('');
      return;
    }
    if (r) { sfx.select(); close(r); return; }
    fail(t('Wrong PIN.'));
  }
  function press(k) {
    if (k === 'ok') { submit(); return; }
    if (waiting || busyRef.current) return;
    const x = pinRef.current;
    if (k === 'del') { setPinText(x.slice(0, -1)); return; }
    setMsg('');
    if (x.length < PIN_MAX) setPinText(x + k);
    sfx.move();
  }

  // typing: digits, Backspace, Enter and Escape, ahead of the menu keys
  keyHandler = (e) => {
    if (state.boss || e.ctrlKey || e.metaKey || e.altKey) return;
    const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    let k = m ? m[1] : null;
    if (e.code === 'Backspace' || e.code === 'Delete') k = 'del';
    if (e.code === 'Enter' || e.code === 'NumpadEnter') k = focusRef.current >= 0 ? KEYS[focusRef.current] : 'ok';
    if (m) setFocus(-1);
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(cancelValue); return; }
    if (!k) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    press(k);
  };

  // gamepad and arrow keys move a focus ring over the keypad
  padNav = (b) => {
    const focus = focusRef.current;
    const col = focus < 0 ? 1 : focus % 3, row = focus < 0 ? 1 : Math.floor(focus / 3);
    if (b === 'up') setFocus(Math.max(0, row - 1) * 3 + col);
    else if (b === 'down') setFocus(Math.min(3, row + 1) * 3 + col);
    else if (b === 'left') setFocus(row * 3 + Math.max(0, col - 1));
    else if (b === 'right') setFocus(row * 3 + Math.min(2, col + 1));
    else if (b === 'a' || b === 'start') { if (focus >= 0) press(KEYS[focus]); else setFocus(4); }
    else if (b === 'b') close(cancelValue);
    else return false;
    return true;
  };

  useEffect(() => {
    if (!card.current) return;
    const el = focus >= 0 && card.current.querySelector(`[data-k="${KEYS[focus]}"]`);
    (el || card.current).focus();
  }, [focus]);

  const left = Math.ceil((until - now) / 1000);
  const step = p.mode === 'new'
    ? (first ? t('Enter the same PIN again') : t('Choose a PIN of {min} to {max} digits', { min: PIN_MIN, max: PIN_MAX }))
    : (p.sub || t('Enter the master PIN'));
  return html`
    <div class="pin-overlay" role="dialog" aria-modal="true" aria-label=${p.title}
      onClick=${(e) => { if (e.target === e.currentTarget) close(cancelValue); }}>
      <div class=${'pin-card' + (shake % 2 ? ' shake' : shake ? ' shake2' : '') + (busy ? ' busy' : '')} ref=${card} tabindex="-1">
        <div class="pin-lock" aria-hidden="true">🔒</div>
        <h2>${p.title}</h2>
        <p class="small">${step}</p>
        <div class="pin-dots" aria-live="polite" aria-label=${tp(pin.length, '{n} digit entered', '{n} digits entered')}>
          ${Array.from({ length: Math.max(PIN_MIN, pin.length + (pin.length < PIN_MAX ? 1 : 0)) }, (_, i) => html`<i class=${i < pin.length ? 'on' : ''}></i>`)}
        </div>
        <p class="pin-msg" aria-live="assertive">${waiting ? t('Too many wrong PINs. Wait {n} s.', { n: left }) : msg}</p>
        <div class="pin-pad">
          ${KEYS.map((k, i) => html`
            <button type="button" data-k=${k} class=${'pin-key ' + k + (i === focus ? ' focus' : '')} disabled=${waiting && k !== 'del'}
              aria-label=${k === 'del' ? t('Delete') : k === 'ok' ? t('OK') : k}
              onClick=${() => press(k)}>${k === 'del' ? '⌫' : k === 'ok' ? t('OK') : k}</button>`)}
        </div>
        <button type="button" class="link pin-cancel" onClick=${() => close(cancelValue)}>${t('Cancel')}</button>
      </div>
    </div>`;
}
