import { html, useState, useRef, useEffect } from '../lib.js';
import { api } from '../api.js';
import { state, set } from '../store.js';
import { sfx } from '../sfx.js';
import { t, tp, LANGS } from '../i18n.js';
import { setLanguage } from '../settings-actions.js';

export function Join({ onJoined }) {
  const [name, setName] = useState(localStorage.getItem('arcade.lastName') || '');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef();
  useEffect(() => ref.current && ref.current.focus(), []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await api.join(name, pass);
      localStorage.setItem('arcade.lastName', r.player.name);
      sfx.coin();
      set({ me: r.player });
      onJoined();
    } catch (x) {
      setErr(x.message);
      sfx.back();
    } finally {
      setBusy(false);
    }
  }

  return html`
    <div class="join">
      <div class="join-card">
        <div class="logo big">
          <span class="logo-word">ARCADE</span>
          <span class="logo-sub">${tp(state.games.length || 10, '{n} game · one cabinet', '{n} games · one cabinet')}</span>
        </div>
        <form onSubmit=${submit} autocomplete="off">
          <label for="pname">${t('Choose your player name')}</label>
          <input id="pname" ref=${ref} maxlength="16" value=${name} placeholder=${t('e.g. Pixel Pilot')}
            onInput=${(e) => setName(e.target.value)} spellcheck="false" />
          ${state.needPassphrase && html`
            <label for="ppass">${t('Arcade passphrase')}</label>
            <input id="ppass" type="password" value=${pass} onInput=${(e) => setPass(e.target.value)} />`}
          ${err && html`<p class="error" role="alert">${err}</p>`}
          <button class="btn coin" disabled=${busy || name.trim().length < 2}>
            <span class="coin-dot"></span> ${t('Insert coin')}
          </button>
          <p class="hint">${t('2–16 letters, digits, spaces, - or _. Your name is shown to other players.')}</p>
        </form>
        <div class="join-lang" role="radiogroup" aria-label=${t('Language')}>
          ${LANGS.map(([k, label]) => html`
            <button type="button" role="radio" aria-checked=${state.lang === k} class=${'link' + (state.lang === k ? ' on' : '')}
              onClick=${() => setLanguage(k)}>${label}</button>`)}
        </div>
      </div>
    </div>`;
}
