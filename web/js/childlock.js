// Child lock: one parent PIN guards chosen games and the Settings tab.
// The PIN is kept as a salted SHA-256 in this browser's settings. This is a
// deterrent for children on a shared screen, not access control: whoever
// can clear the browser's storage can clear the lock.
import { html, useEffect, useRef, useState } from './lib.js';
import { state, set } from './store.js';
import { patchSettings } from './library.js';
import { sha256 } from './sha256.js';
import { sfx } from './sfx.js';

export const PIN_MIN = 4;
export const PIN_MAX = 8;
const WAIT_KEY = 'arcade.lockwait.v1';

export function lockOn(s = state.settings) {
  return !!(s.lock && s.lock.hash);
}

export function isLocked(gameId, s = state.settings) {
  return lockOn(s) && s.lock.games.includes(gameId);
}

function hashPin(salt, pin) {
  return sha256(salt + ':' + pin);
}

function newSalt() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

function checkPin(pin) {
  const l = state.settings.lock;
  return lockOn() && hashPin(l.salt, pin) === l.hash;
}

// setPin turns the lock on (or changes the PIN), keeping the locked games.
export function setPin(pin) {
  const salt = newSalt();
  patchSettings({ lock: { salt, hash: hashPin(salt, pin), games: lockOn() ? state.settings.lock.games : [] } });
}

// disableLock turns the child lock off completely and forgets every game lock.
export function disableLock() {
  patchSettings({ lock: { salt: '', hash: '', games: [] } });
  set({ settingsUnlocked: false });
}

export function setGameLock(gameId, on) {
  if (!lockOn()) return;
  const l = state.settings.lock;
  const games = l.games.filter((x) => x !== gameId);
  if (on) games.push(gameId);
  patchSettings({ lock: { ...l, games } });
}

export function clearGameLocks() {
  if (!lockOn()) return;
  patchSettings({ lock: { ...state.settings.lock, games: [] } });
}

// --- asking for the PIN -------------------------------------------------------------

// askPin opens the PIN pad. mode "verify" resolves true or false; mode "new"
// asks for a new PIN twice and resolves it, or '' when cancelled.
export function askPin(opts) {
  if (state.pin) state.pin.resolve(opts.mode === 'new' ? '' : false);
  return new Promise((resolve) => set({ pin: { mode: 'verify', ...opts, resolve } }));
}

// requirePin resolves true straight away when the lock is off.
export async function requirePin(title, sub) {
  if (!lockOn()) return true;
  return askPin({ mode: 'verify', title, sub });
}

// Wrong PINs: after three misses each try waits longer (5 s, 10 s, 20 s ...
// up to 5 min). Kept in localStorage so a reload does not reset it.
function loadWait() {
  try { return { fails: 0, until: 0, ...JSON.parse(localStorage.getItem(WAIT_KEY) || '{}') }; } catch { return { fails: 0, until: 0 }; }
}
function saveWait(w) {
  try { localStorage.setItem(WAIT_KEY, JSON.stringify(w)); } catch { /* private mode */ }
}

// The gamepad and the menu keys steer the pad through navPin (see app.js).
let padNav = null;
export function navPin(b) {
  return padNav ? padNav(b) : false;
}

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
  const [now, setNow] = useState(Date.now());
  const [wait, setWait] = useState(loadWait);
  const card = useRef();
  const waiting = p.mode === 'verify' && wait.until > now;

  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [waiting]);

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
  function submit() {
    if (waiting) return;
    const pin = pinRef.current, first = firstRef.current;
    if (pin.length < PIN_MIN) { fail(`The PIN has ${PIN_MIN} to ${PIN_MAX} digits.`); return; }
    if (p.mode === 'new') {
      if (!first) { setFirst(pin); setPinText(''); setMsg(''); sfx.select(); return; }
      if (pin !== first) { setFirst(''); fail('The PINs did not match. Start again.'); return; }
      sfx.select();
      close(pin);
      return;
    }
    if (checkPin(pin)) {
      saveWait({ fails: 0, until: 0 });
      sfx.select();
      close(true);
      return;
    }
    const fails = wait.fails + 1;
    const until = fails >= 3 ? Date.now() + Math.min(300000, 5000 * 2 ** (fails - 3)) : 0;
    const w = { fails, until };
    saveWait(w);
    setWait(w);
    setNow(Date.now());
    fail('Wrong PIN.');
  }
  function press(k) {
    if (k === 'ok') { submit(); return; }
    if (waiting) return;
    const x = pinRef.current;
    if (k === 'del') { setPinText(x.slice(0, -1)); return; }
    setMsg('');
    if (x.length < PIN_MAX) setPinText(x + k);
    sfx.move();
  }

  // typing: digits, Backspace, Enter and Escape, ahead of the menu keys.
  // Set during render, so keys pressed right as the pad opens are not lost.
  keyHandler = (e) => {
    if (state.boss || e.ctrlKey || e.metaKey || e.altKey) return;
    const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    let k = m ? m[1] : null;
    if (e.code === 'Backspace' || e.code === 'Delete') k = 'del';
    if (e.code === 'Enter' || e.code === 'NumpadEnter') k = focusRef.current >= 0 ? KEYS[focusRef.current] : 'ok';
    if (m) setFocus(-1);
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(p.mode === 'new' ? '' : false); return; }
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
    else if (b === 'b') close(p.mode === 'new' ? '' : false);
    else return false;
    return true;
  };

  useEffect(() => {
    if (!card.current) return;
    const el = focus >= 0 && card.current.querySelector(`[data-k="${KEYS[focus]}"]`);
    (el || card.current).focus();
  }, [focus]);

  const left = Math.ceil((wait.until - now) / 1000);
  const step = p.mode === 'new' ? (first ? 'Enter the same PIN again' : `Choose a PIN of ${PIN_MIN} to ${PIN_MAX} digits`) : (p.sub || 'Enter the parent PIN');
  return html`
    <div class="pin-overlay" role="dialog" aria-modal="true" aria-label=${p.title}
      onClick=${(e) => { if (e.target === e.currentTarget) close(p.mode === 'new' ? '' : false); }}>
      <div class=${'pin-card' + (shake % 2 ? ' shake' : shake ? ' shake2' : '')} ref=${card} tabindex="-1">
        <div class="pin-lock" aria-hidden="true">🔒</div>
        <h2>${p.title}</h2>
        <p class="small">${step}</p>
        <div class="pin-dots" aria-live="polite" aria-label=${pin.length + ' digits entered'}>
          ${Array.from({ length: Math.max(PIN_MIN, pin.length + (pin.length < PIN_MAX ? 1 : 0)) }, (_, i) => html`<i class=${i < pin.length ? 'on' : ''}></i>`)}
        </div>
        <p class="pin-msg" aria-live="assertive">${waiting ? `Too many tries. Wait ${left} s.` : msg}</p>
        <div class="pin-pad">
          ${KEYS.map((k, i) => html`
            <button type="button" data-k=${k} class=${'pin-key ' + k + (i === focus ? ' focus' : '')} disabled=${waiting && k !== 'del'}
              aria-label=${k === 'del' ? 'Delete' : k === 'ok' ? 'OK' : k}
              onClick=${() => press(k)}>${k === 'del' ? '⌫' : k === 'ok' ? 'OK' : k}</button>`)}
        </div>
        <button type="button" class="link pin-cancel" onClick=${() => close(p.mode === 'new' ? '' : false)}>Cancel</button>
      </div>
    </div>`;
}
