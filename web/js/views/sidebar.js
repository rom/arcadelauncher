import { html, useState, useRef, useEffect } from '../lib.js';
import { state, set, toast, gameById } from '../store.js';
import { api } from '../api.js';
import { clock, initials, ago, fmt } from '../util.js';
import { t } from '../i18n.js';

function Avatar({ p }) {
  return html`<span class="avatar" style=${{ '--c': p.color }}>${initials(p.name)}</span>`;
}

export function Online() {
  const on = state.online;
  return html`
    <div class="online">
      <h3>${t('Online')} <span class="count">${on.length}</span></h3>
      <ul>
        ${on.map((p) => {
          const g = p.game && gameById(p.game);
          return html`
            <li class=${state.me && p.name === state.me.name ? 'me' : ''}>
              <${Avatar} p=${p} />
              <span class="pn">${p.name}</span>
              <span class="pg">${g ? html`<i style=${{ background: g.color }}></i>${g.title}` : t('in the lobby')}</span>
            </li>`;
        })}
      </ul>
    </div>`;
}

export function Chat({ compact }) {
  const [text, setText] = useState('');
  const list = useRef();
  const max = (state.config && state.config.chatMaxLength) || 280;
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [state.chat.length]);
  async function send(e) {
    e.preventDefault();
    const msg = text.trim();
    if (!msg) return;
    try {
      await api.chat(msg);
      setText('');
    } catch (x) {
      toast(x.message, 'error');
    }
  }
  if ((state.config && !state.config.chat) || !state.settings.chat) return null;
  return html`
    <div class=${'chat' + (compact ? ' compact' : '')}>
      <h3>${t('Lobby chat')}</h3>
      <ol class="msgs" ref=${list} aria-live="polite">
        ${state.chat.map((m) => html`
          <li class=${'msg msg-' + m.kind} key=${m.id}>
            ${m.kind === 'chat'
              ? html`<span class="t">${clock(m.time)}</span><b style=${{ color: m.color }}>${m.from}</b> ${m.text}`
              : html`<span class="t">${clock(m.time)}</span><em>${systemText(m)}</em>`}
          </li>`)}
      </ol>
      <form class="say" onSubmit=${send}>
        <input value=${text} maxlength=${max} placeholder=${t('Say something nice…')} aria-label=${t('Chat message')}
          onInput=${(e) => setText(e.target.value)} />
        <button class="btn small" disabled=${!text.trim()} aria-label=${t('Send')}>➤</button>
      </form>
    </div>`;
}

// systemText is a system line in the UI's language (the server sends a key
// and its arguments next to the English text).
export function systemText(m) {
  const a = m.args || {};
  switch (m.key) {
    case 'renamed': return t('{old} is now known as {name}', a);
    case 'started': return t('{name} started playing {game}', a);
    case 'record': return t('🏆 {name} set a new arcade record in {game}: {score}', { ...a, score: fmt(Number(a.score)) });
    default: return m.text;
  }
}

export function Sidebar() {
  return html`
    <aside class=${'sidebar' + (state.sidebar ? '' : ' hidden')}>
      <button class="side-close" aria-label=${t('Close')} title=${t('Close')} onClick=${() => set({ sidebar: false })}>✕</button>
      <${Online} />
      <${Chat} />
    </aside>`;
}

export { ago };
