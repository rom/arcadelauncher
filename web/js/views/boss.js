// Boss mode: one key swaps the arcade (and a paused game) for a convincing
// work screen — a spreadsheet, a slide deck, a report being written or an
// engineering wiki with code examples. The same key brings the game back.
import { html, useEffect, useMemo, useRef, useState } from '../lib.js';
import { state, set } from '../store.js';
import { N_, lang, locale, t, tp } from '../i18n.js';
import { articles, colName, deck, report, sheet, sheetTabs, showCell, today, tokens, wikiNav } from '../boss/content.js';

// The labels are marked for translation: show them with t(label).
export const BOSS_VIEWS = [
  ['random', N_('Random')],
  ['excel', N_('Spreadsheet')],
  ['powerpoint', N_('Presentation')],
  ['word', N_('Report')],
  ['browser', N_('Code wiki')],
];
const KINDS = BOSS_VIEWS.slice(1).map((v) => v[0]);
let lastKind = '';

export function toggleBoss(force) {
  const on = force === undefined ? !state.boss : force;
  if (!on) { if (state.boss) set({ boss: null }); return; }
  if (state.boss) return;
  let kind = state.settings.bossView;
  if (!KINDS.includes(kind)) {
    const others = KINDS.filter((k) => k !== lastKind);
    kind = others[Math.floor(Math.random() * others.length)];
  }
  lastKind = kind;
  set({ boss: { kind, seed: (Math.random() * 2 ** 31) >>> 0 } });
}

const ICONS = { excel: 'sheet', powerpoint: 'slides', word: 'doc', browser: 'web' };

export function Boss() {
  const b = state.boss;
  const root = useRef();
  const keys = useRef(null); // the view's key handler; focus stays on the root
  const [file, setFile] = useState('');
  useEffect(() => {
    root.current.focus();
    // also take focus back from the game frame
    const t = setTimeout(() => root.current && root.current.focus(), 30);
    const title = document.title;
    const icon = document.querySelector('link[rel=icon]');
    const href = icon && icon.getAttribute('href');
    if (icon) icon.setAttribute('href', `img/boss/${ICONS[b.kind]}.svg`);
    document.documentElement.classList.add('bossing');
    return () => {
      clearTimeout(t);
      document.title = title;
      if (icon) icon.setAttribute('href', href);
      document.documentElement.classList.remove('bossing');
    };
  }, [b.seed]);
  useEffect(() => { if (file) document.title = file; }, [file]);

  const View = { excel: Excel, powerpoint: Slides, word: Word, browser: Browser }[b.kind];
  return html`
    <div class=${'boss boss-' + b.kind} ref=${root} tabindex="-1" role="application" aria-label=${file}
      onKeyDown=${(e) => keys.current && keys.current(e)}>
      <${View} seed=${b.seed} setFile=${setFile} keys=${keys} />
    </div>`;
}

const isBossKey = (e) => e.code === state.settings.bossKey;

// Office's own words for a few labels that mean something else elsewhere in
// the arcade ("Home" is Start on the ribbon, "Ready" is Klar in the status
// bar): they live here rather than in the shared dictionary, so they cannot
// clash with the arcade's translations of the same English word.
const OFFICE_WORDS = {
  sv: { Home: 'Start', Ready: 'Klar', Enter: 'Ange', Title: 'Rubrik', Owner: 'Ansvarig' },
};
const ow = (s) => (OFFICE_WORDS[lang()] || {})[s] || s;

// --- shared office chrome --------------------------------------------------------

function Win({ close }) {
  return html`<span class="bm-win">
    <span title=${t('Minimise')}>─</span><span title=${t('Restore')}>❐</span>
    <span class="x" title=${t('Close')} onClick=${close}>✕</span></span>`;
}

function TitleBar({ glyph, file, extra }) {
  return html`
    <div class="bm-title">
      <span class="bm-app"><i class=${'bm-glyph ' + glyph}></i></span>
      <span class="bm-qat" aria-hidden="true">💾 ↶ ↷ ▾</span>
      <span class="bm-file">${file} <span class="bm-saved">· ${t('Saved')} ▾</span></span>
      <span class="bm-search">🔍 ${t('Search')}</span>
      ${extra}
      <span class="bm-user" title=${state.me ? state.me.name : ''}>${initials()}</span>
      <${Win} close=${() => toggleBoss(false)} />
    </div>`;
}

function initials() {
  const n = (state.me && state.me.name) || 'JD';
  const parts = n.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/);
  return ((parts[0] || 'J')[0] + (parts[1] ? parts[1][0] : (parts[0] || 'D')[1] || '')).toUpperCase();
}

function Ribbon({ tabs, groups }) {
  const [tab, setTab] = useState(1);
  return html`
    <div class="bm-ribbon">
      <div class="bm-tabs">
        ${tabs.map((t, i) => html`<span class=${(i === tab ? 'on' : '') + (i === 0 ? ' file' : '')} onClick=${() => setTab(i)}>${t}</span>`)}
        <span class="bm-share">↗ ${t('Share')}</span>
      </div>
      <div class="bm-groups">
        ${groups.map(([name, big, small]) => html`
          <div class="bm-group">
            <div class="bm-gbody">
              ${big.map(([g, l]) => html`<span class="bm-big"><b>${g}</b>${l}</span>`)}
              ${small && html`<span class="bm-small">${small.map((row) => html`<span class="bm-row">${row.map((x) => fontPart(x))}</span>`)}</span>`}
            </div>
            <div class="bm-gname">${name}</div>
          </div>`)}
      </div>
    </div>`;
}

function fontPart(x) {
  if (x.startsWith('[')) return html`<span class="bm-sel">${x.slice(1)} ▾</span>`;
  return html`<span class="bm-btn">${x}</span>`;
}

// Ribbon groups: [name, [[glyph, label]], [[small buttons]] | null]. They are
// functions so the labels are translated when the ribbon renders.
const CLIP = () => [t('Clipboard'), [['📋', t('Paste')]], [['✂ ' + t('Cut')], ['⧉ ' + t('Copy')], ['🖌 ' + t('Format')]]];
// B and I become F and K (fet, kursiv) in Swedish, as in Office.
const FONT = (f, sz) => [t('Font'), [], [['[' + f, '[' + sz, 'A⁺', 'A⁻'], [t('B'), t('I'), 'U', '▭ ▾', '◪ ▾', 'A ▾']]];
const PARA = () => [t('Paragraph'), [], [['• ▾', '1. ▾', '⇤', '⇥', '↕'], ['≡', '≣', '☰', '⫶', '¶']]];
const EDIT = () => [t('Editing'), [['🔍', t('Find')], ['⇄', t('Replace')]], null];

function StatusBar({ left, right }) {
  return html`<div class="bm-status"><span>${left}</span><span class="bm-sright">${right}
    <span class="bm-views">▦ ▤ ▣</span><span class="bm-zoom">─ <i></i> + ${pct(100)}</span></span></div>`;
}

// pct formats a whole percentage the way the current language writes it (100% / 100 %).
const pct = (n) => (n / 100).toLocaleString(locale(), { style: 'percent', maximumFractionDigits: 0 });

// --- spreadsheet --------------------------------------------------------------------

function Excel({ seed, setFile, keys }) {
  const [tab, setTab] = useState(0);
  const lg = lang();
  const base = useMemo(() => sheet(seed, tab), [seed, tab, lg]);
  const [edits, setEdits] = useState({});
  const [sel, setSel] = useState(base.sel);
  const [editing, setEditing] = useState(null);
  useEffect(() => { setFile(base.file); }, [base.file]);
  useEffect(() => { setSel(base.sel); setEdits({}); setEditing(null); }, [base]);
  const cells = { ...base.cells, ...edits };
  const rows = 60;
  const cols = base.cols;
  const m = /^([A-Z]+)(\d+)$/.exec(sel);
  const selCol = m[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const selRow = Number(m[2]);
  const cell = cells[sel];
  const move = (dc, dr) => setSel(colName(Math.max(0, Math.min(cols - 1, selCol + dc))) + Math.max(1, Math.min(rows, selRow + dr)));
  const commit = () => {
    if (editing == null) return;
    // typed numbers: 1,234.5 in English, 1 234,5 in Swedish
    const n = Number(lg === 'sv' ? editing.replace(/[\s\u00a0]/g, '').replace(',', '.') : editing.replace(/,/g, ''));
    const v = editing !== '' && isFinite(n) ? n : editing;
    setEdits((x) => ({ ...x, [sel]: { v, cls: typeof v === 'number' ? 'num' : '', f: editing.startsWith('=') ? editing : undefined } }));
    setEditing(null);
  };
  const scroller = useRef();
  useEffect(() => {
    const el = scroller.current && scroller.current.querySelector('td.sel');
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [sel]);

  function onKey(e) {
    if (isBossKey(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    const nav = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Enter: [0, 1], Tab: [e.shiftKey ? -1 : 1, 0] };
    if (editing != null) {
      if (k === 'Escape') setEditing(null);
      else if (k === 'Backspace') setEditing((x) => x.slice(0, -1));
      else if (nav[k] && (k === 'Enter' || k === 'Tab' || k.startsWith('Arrow'))) { commit(); move(...nav[k]); }
      else if (k.length === 1) setEditing((x) => x + k);
      else return;
    } else if (nav[k]) move(...nav[k]);
    else if (k === 'Delete' || k === 'Backspace') setEdits((x) => ({ ...x, [sel]: { v: '' } }));
    else if (k === 'F2') setEditing(cell && cell.v != null ? String(cell.f || cell.v) : '');
    else if (k.length === 1) setEditing(k);
    else return;
    e.preventDefault();
  }

  keys.current = onKey;
  const cellText = (id) => (id === sel && editing != null ? editing : showCell(cells[id]));
  const sum = cell && typeof cell.v === 'number' ? showCell(cell) : '';
  return html`
    <div class="bm-app-root">
      <${TitleBar} glyph="sheet" file=${base.file} />
      <${Ribbon} tabs=${[t('File'), ow('Home'), t('Insert'), t('Page Layout'), t('Formulas'), t('Data'), t('Review'), t('View'), t('Help')]}
        groups=${[CLIP(), FONT('Calibri', '11'),
          [t('Alignment'), [['↵', t('Wrap Text')], ['⇔', t('Merge & Center')]], [['⫠', '⫟', '≡'], ['⇤', '⇥', '⟲']]],
          [t('Number'), [], [['[' + t('General')], [t('$ ▾'), '%', lg === 'sv' ? '000' : ',', '.0←', '.00→']]],
          [t('Styles'), [['▥', t('Conditional Formatting')], ['▦', t('Format as Table')], ['▨', t('Cell Styles')]], null],
          [t('Cells'), [['⊞', t('Insert')], ['⊟', t('Delete')], ['▤', t('Format')]], null],
          [t('Editing'), [['Σ', t('AutoSum')], ['⇅', t('Sort & Filter')], ['🔍', t('Find & Select')]], null]]} />
      <div class="bm-fbar">
        <span class="bm-name">${sel}</span><span class="bm-fx">✕ ✓ <i>fx</i></span>
        <span class="bm-formula">${editing != null ? editing : cell ? (cell.f || (cell.v != null ? String(cell.v) : '')) : ''}</span>
      </div>
      <div class="bm-grid" ref=${scroller}>
        <table>
          <thead><tr><th class="corner"></th>
            ${Array.from({ length: cols }, (_, c) => html`<th class=${c === selCol ? 'hl' : ''}>${colName(c)}</th>`)}</tr></thead>
          <tbody>
            ${Array.from({ length: rows }, (_, r) => html`
              <tr><th class=${r + 1 === selRow ? 'hl' : ''}>${r + 1}</th>
                ${Array.from({ length: cols }, (_, c) => {
                  const id = colName(c) + (r + 1);
                  const x = cells[id];
                  return html`<td class=${(x && x.cls ? x.cls : '') + (id === sel ? ' sel' : '') + (id === sel && editing != null ? ' editing' : '')}
                    onMouseDown=${() => { commit(); setSel(id); }} onDblClick=${() => setEditing(x ? String(x.f || x.v) : '')}>${cellText(id)}</td>`;
                })}</tr>`)}
          </tbody>
        </table>
      </div>
      <div class="bm-sheets">
        <span class="bm-sarrows">◀ ▶</span>
        ${sheetTabs().map((name, i) => html`<span class=${i === tab ? 'on' : ''} onClick=${() => setTab(i)}>${name}</span>`)}
        <span class="bm-plus">⊕</span>
      </div>
      <${StatusBar} left=${editing != null ? ow('Enter') : ow('Ready')} right=${sum && html`<span>${t('Sum: {sum}', { sum })}</span>`} />
    </div>`;
}

// --- presentation -----------------------------------------------------------------------

function Slide({ s, accent, n }) {
  let body = null;
  switch (s.kind) {
    case 'title':
    case 'end':
      return html`<div class=${'bm-slide cover' + (s.kind === 'end' ? ' end' : '')} style=${{ '--acc': accent }}>
        <div class="bm-stitle">${s.title}</div><div class="bm-ssub">${s.sub}</div>${s.by && html`<div class="bm-sby">${s.by}</div>`}</div>`;
    case 'bullets':
      body = html`<ul>${s.items.map((x) => html`<li>${x}</li>`)}</ul>`;
      break;
    case 'kpi':
      body = html`<div class="bm-kpis">${s.items.map(([v, l]) => html`<div><b>${v}</b><span>${l}</span></div>`)}</div>`;
      break;
    case 'chart':
      body = html`<div class="bm-chart">
        <i class="bm-target" style=${{ bottom: s.target + '%' }}><span>${t('target')}</span></i>
        ${s.bars.map(([l, v]) => html`<div><span class="bm-bar" style=${{ height: v + '%' }}><em>${v}</em></span><small>${l}</small></div>`)}</div>`;
      break;
    case 'timeline':
      body = html`<div class="bm-timeline">${s.items.map(([x, mo], i) => html`
        <div class=${i < s.done ? 'done' : i === s.done ? 'now' : ''}><i></i><b>${x}</b><span>${mo}</span></div>`)}</div>`;
      break;
    case 'table':
      body = html`<table class="bm-stable"><tr><th>${t('Risk')}</th><th>${t('Mitigation')}</th><th>${ow('Owner')}</th></tr>
        ${s.items.map(([a, b], i) => html`<tr><td>${a}</td><td>${b}</td><td>${t(OWNERS[i % 4])}</td></tr>`)}</table>`;
      break;
  }
  return html`<div class="bm-slide" style=${{ '--acc': accent }}>
    <div class="bm-shead">${s.title}</div><div class="bm-sbody">${body}</div><div class="bm-sfoot"><span>${t('Internal')}</span><span>${n}</span></div></div>`;
}

const OWNERS = [N_('PMO'), N_('Eng'), N_('Finance'), N_('Legal')];

function Slides({ seed, setFile, keys }) {
  const lg = lang();
  const d = useMemo(() => deck(seed), [seed, lg]);
  const [cur, setCur] = useState(d.cur);
  useEffect(() => setFile(d.file), [d.file]);
  const thumbs = useRef();
  useEffect(() => {
    const el = thumbs.current && thumbs.current.children[cur];
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [cur]);
  const go = (i) => setCur(Math.max(0, Math.min(d.slides.length - 1, i)));
  function onKey(e) {
    if (isBossKey(e)) return;
    const step = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(cur + step);
  }
  keys.current = onKey;
  const s = d.slides[cur];
  return html`
    <div class="bm-app-root">
      <${TitleBar} glyph="slides" file=${d.file} extra=${html`<span class="bm-present">▶ ${t('Present')} ▾</span>`} />
      <${Ribbon} tabs=${[t('File'), ow('Home'), t('Insert'), t('Design'), t('Transitions'), t('Animations'), t('Slide Show'), t('Review'), t('View'), t('Help')]}
        groups=${[CLIP(), [t('Slides'), [['▭⁺', t('New Slide')]], [['▤ ' + t('Layout') + ' ▾'], ['⟲ ' + t('Reset')], ['▣ ' + t('Section') + ' ▾']]], FONT('Aptos', '28'), PARA(),
          [t('Drawing'), [['◯△', t('Shapes')], ['⧉', t('Arrange')], ['◩', t('Quick Styles')]], null], EDIT()]} />
      <div class="bm-pp">
        <div class="bm-thumbs" ref=${thumbs}>
          ${d.slides.map((x, i) => html`<div class=${'bm-thumb' + (i === cur ? ' on' : '')} onMouseDown=${() => setCur(i)}>
            <span>${i + 1}</span><div class="bm-tframe"><${Slide} s=${x} accent=${d.accent} n=${i + 1} /></div></div>`)}
        </div>
        <div class="bm-stage">
          <div class="bm-canvas"><div class="bm-main"><${Slide} s=${s} accent=${d.accent} n=${cur + 1} /></div></div>
          <div class="bm-notes">${s.notes}</div>
        </div>
      </div>
      <${StatusBar} left=${`${t('Slide {n} of {total}', { n: cur + 1, total: d.slides.length })}   ${t('English (United States)')}   ♿ ${t('Accessibility: Good to go')}`}
        right=${html`<span>≡ ${t('Notes')}</span><span>💬 ${t('Comments')}</span>`} />
    </div>`;
}

// --- document -------------------------------------------------------------------------------

function Word({ seed, setFile, keys }) {
  const lg = lang();
  const doc = useMemo(() => report(seed), [seed, lg]);
  const total = (blocks) => blocks.reduce((a, b) => a + b.text.length, 0);
  const [blocks, setBlocks] = useState(doc.blocks);
  const first = useRef(doc);
  // a language switch regenerates the report: start over with its blocks
  useEffect(() => { if (first.current !== doc) setBlocks(doc.blocks); }, [doc]);
  const [typed, setTyped] = useState(() => Math.floor(total(doc.blocks) * (0.45 + Math.random() * 0.2)));
  useEffect(() => setFile(doc.file), [doc.file]);
  const page = useRef();
  const caret = useRef();
  useEffect(() => { if (caret.current) caret.current.scrollIntoView({ block: 'center' }); }, []);
  useEffect(() => { if (caret.current) caret.current.scrollIntoView({ block: 'nearest' }); }, [typed]);

  function onKey(e) {
    if (isBossKey(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') setTyped((t) => Math.max(0, t - 1));
    else if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Tab') {
      const n = 2 + Math.floor(Math.random() * 4);
      setTyped((t) => t + n);
      if (typed + 400 > total(blocks)) setBlocks((b) => [...b, doc.more()]);
    } else return;
    e.preventDefault();
  }

  keys.current = onKey;
  let left = typed;
  let words = 0;
  const shown = [];
  for (const b of blocks) {
    if (left <= 0) break;
    const text = b.text.slice(0, left);
    left -= b.text.length;
    words += text.split(/\s+/).filter(Boolean).length;
    shown.push({ t: b.t, text, last: left <= 0 });
  }
  if (left > 0 && shown.length) shown[shown.length - 1].last = true;
  const pages = Math.max(1, Math.ceil(typed / 2600));
  const Tag = { h1: 'h2', h2: 'h3', p: 'p', li: 'li' };
  return html`
    <div class="bm-app-root">
      <${TitleBar} glyph="doc" file=${doc.file} extra=${html`<span class="bm-present">✎ ${t('Editing')} ▾</span>`} />
      <${Ribbon} tabs=${[t('File'), ow('Home'), t('Insert'), t('Draw'), t('Design'), t('Layout'), t('References'), t('Mailings'), t('Review'), t('View'), t('Help')]}
        groups=${[CLIP(), FONT(t('Aptos (Body)'), '11'), PARA(),
          [t('Styles'), [['AaBbCc', t('Normal')], ['AaBbCc', t('No Spacing')], ['AaBb', t('Heading 1')], ['AaBbC', t('Heading 2')], ['Aa', ow('Title')]], null],
          EDIT(), [t('Voice'), [['🎙', t('Dictate')]], null]]} />
      <div class="bm-ruler"><i></i></div>
      <div class="bm-desk" ref=${page}>
        <div class="bm-page">
          <h1>${doc.title}</h1>
          <div class="bm-meta">${doc.meta}</div>
          ${shown.map((b) => html`<${Tag[b.t]} class=${b.t === 'li' ? 'li' : ''}>${b.text}${b.last && html`<span class="bm-caret" ref=${caret}></span>`}<//>`)}
        </div>
      </div>
      <${StatusBar} left=${`${t('Page {n} of {total}', { n: pages, total: pages })}   ${tp(words, '{n} word', '{n} words', { n: words.toLocaleString(lg === 'en' ? 'en-US' : locale()) })}   ${t('English (United States)')}   ${t('Text Predictions: On')}`}
        right=${html`<span>🎯 ${t('Focus')}</span>`} />
    </div>`;
}

// --- browser: internal engineering wiki ------------------------------------------------------

const BOOKMARKS = [N_('Sprint board'), N_('Runbooks'), N_('On-call'), N_('CI dashboard'), N_('Design docs'), N_('Expenses'), N_('Team calendar')];

const LANG_FILE = { go: 'go', python: 'py', js: 'js', ts: 'ts', rust: 'rs', sql: 'sql' };

function Code({ lang, code }) {
  return html`<div class="bm-code">
    <div class="bm-codehead"><span>${lang === 'js' ? 'JavaScript' : lang === 'ts' ? 'TypeScript' : lang[0].toUpperCase() + lang.slice(1)} · example.${LANG_FILE[lang]}</span><span>⧉ ${t('Copy')}</span></div>
    <pre>${code.split('\n').map((line, i) => html`<span class="ln">${i + 1}</span>${tokens(line, lang).map(([c, t]) => (c ? html`<span class=${'t' + c}>${t}</span>` : t))}${'\n'}`)}</pre></div>`;
}

function Browser({ seed, setFile }) {
  const ARTICLES = articles();
  const init = useMemo(() => {
    const order = ARTICLES.map((a, i) => [((seed >>> (i * 3)) ^ (seed * (i + 7))) & 1023, a]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    return order.slice(0, 3).map((a) => a.id);
  }, [seed]);
  const [tabs, setTabs] = useState(init);
  const [cur, setCur] = useState(init[0]);
  const a = ARTICLES.find((x) => x.id === cur) || ARTICLES[0];
  const title = t('{title} · Engineering Wiki', { title: a.title });
  useEffect(() => setFile(title), [title]);
  const body = useRef();
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [cur]);
  const open = (id) => {
    if (!ARTICLES.some((x) => x.id === id)) return;
    setTabs((t) => (t.includes(id) ? t : [...t.slice(0, 4), id]));
    setCur(id);
  };
  const close = (id, e) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    const rest = tabs.filter((t) => t !== id);
    setTabs(rest);
    if (cur === id) setCur(rest[0]);
  };
  const byId = (id) => ARTICLES.find((x) => x.id === id);
  const heads = a.blocks.filter((b) => b[0] !== 'note').length;
  return html`
    <div class="bm-app-root">
      <div class="bm-btabs">
        ${tabs.map((id) => html`<span class=${'bm-btab' + (id === cur ? ' on' : '')} onMouseDown=${() => setCur(id)}>
          <i class="bm-fav"></i><span>${byId(id).title}</span><b onMouseDown=${(e) => close(id, e)}>✕</b></span>`)}
        <span class="bm-newtab">+</span>
        <span class="bm-bwin"><${Win} close=${() => toggleBoss(false)} /></span>
      </div>
      <div class="bm-omni">
        <span class="bm-navb">←  →  ↻</span>
        <span class="bm-url"><i>🔒</i>wiki.corp.internal/engineering/${a.path}</span>
        <span class="bm-navb">☆  ⧉  <b class="bm-av">${initials()}</b>  ⋮</span>
      </div>
      <div class="bm-bookmarks">
        ${BOOKMARKS.map((x) => html`<span>▸ ${t(x)}</span>`)}
      </div>
      <div class="bm-wiki" ref=${body}>
        <div class="bm-wtop"><b>☰ ${t('Engineering Wiki')}</b><span class="bm-wsearch">${t('Search the wiki…')}  <kbd>/</kbd></span><span>${t('Spaces')} ▾</span><span>${t('Recent')} ▾</span><span class="bm-wbtn">+ ${t('Create')}</span></div>
        <div class="bm-wcols">
          <nav class="bm-wnav">
            ${wikiNav().map(([group, items]) => html`<div class="bm-wgroup">${group}</div>
              ${items.map((id) => {
                const art = byId(id);
                return html`<a class=${id === cur ? 'on' : ''} onClick=${() => open(id)}>${art ? html`<em>${art.lang}</em> ${art.title}` : id}</a>`;
              })}`)}
          </nav>
          <article>
            <div class="bm-crumb">${t('Engineering')} › ${a.path.split('/').slice(0, -1).join(' › ')}</div>
            <h1>${a.title}</h1>
            <div class="bm-wmeta">${t('Last edited by Platform team · {date} · {n} min read', { date: today(3), n: 6 })} · <span class="bm-tag">${a.lang}</span></div>
            <p>${a.intro}</p>
            ${a.blocks.map(([kind, text], i) => (kind === 'note'
              ? html`<div class="bm-callout"><b>ℹ ${t('Note')}</b> ${text}</div>`
              : html`<h3>${i === 0 ? t('Implementation') : t('Usage')}</h3><${Code} lang=${kind} code=${text} />`))}
            <div class="bm-wfoot">${t('Was this page helpful?')} <span>👍</span> <span>👎</span> · ${tp(heads, '{n} code example', '{n} code examples')} · ${t('Page owner: {team}', { team: '#platform-team' })}</div>
          </article>
          <aside class="bm-toc"><b>${t('On this page')}</b><span>${t('Overview')}</span><span>${t('Implementation')}</span><span>${t('Usage')}</span><span>${t('Related pages')}</span></aside>
        </div>
      </div>
    </div>`;
}
