// Flags for the language switch, drawn as SVG: emoji flags are missing on
// Windows, and inline SVG needs no files and passes the CSP.
import { html } from './lib.js';
import { LANGS, lang } from './i18n.js';
import { setLanguage } from './settings-actions.js';
import { state } from './store.js';
import { sfx } from './sfx.js';

let uid = 0;

function UnionJack() {
  const id = 'uj' + ++uid;
  return html`
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <clipPath id=${id}><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clip-path=${`url(#${id})`} stroke="#C8102E" stroke-width="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6" />
    </svg>`;
}

function Sweden() {
  return html`
    <svg viewBox="0 0 16 10" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="16" height="10" fill="#006AA7" />
      <rect x="5" width="2" height="10" fill="#FECC02" />
      <rect y="4" width="16" height="2" fill="#FECC02" />
    </svg>`;
}

const FLAGS = { en: UnionJack, sv: Sweden };

export function Flag({ code }) {
  const F = FLAGS[code];
  return html`<span class="flag">${F ? html`<${F} />` : code.toUpperCase()}</span>`;
}

// LangFlags: one button per language; the active one is lit. Picking one
// stores it like the setting does (Settings → Language also offers
// Automatic).
export function LangFlags({ names }) {
  const cur = state.lang || lang();
  return html`
    <div class=${'langs' + (names ? ' named' : '')} role="radiogroup" aria-label="Language · Språk">
      ${LANGS.map(([k, label]) => html`
        <button type="button" role="radio" aria-checked=${cur === k} lang=${k} title=${label} aria-label=${label}
          class=${'lang-btn' + (cur === k ? ' on' : '')}
          onClick=${() => { if (cur !== k || state.settings.lang !== k) { sfx.select(); setLanguage(k); } }}>
          <${Flag} code=${k} />${names && html`<span>${label}</span>`}
        </button>`)}
    </div>`;
}
