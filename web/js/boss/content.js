// Content for boss mode's fake work screens: everything is generated from a
// seed, so every activation shows a different spreadsheet, deck, report or
// wiki page, and a sheet tab or slide renders the same way twice.
//
// The text follows the language that is active when it is generated: each
// language has its own word lists below (keyed en / sv), and the seed picks
// the same structure in every language.
import { lang } from '../i18n.js';

// L is the content language: 'sv' for Swedish, else 'en'.
const L = () => (lang() === 'sv' ? 'sv' : 'en');

export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = (list) => list[Math.floor(r() * list.length)];
  r.shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return r;
}

const MONTHS_BY = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  sv: ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'],
};
const months = () => MONTHS_BY[L()];
// month names in running text: English keeps the short form it always had
const PROSE_MONTHS = {
  en: MONTHS_BY.en,
  sv: ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'],
};
const QUARTERS = { en: ['Q1', 'Q2', 'Q3', 'Q4'], sv: ['Kv1', 'Kv2', 'Kv3', 'Kv4'] };
const YEAR = new Date().getFullYear();
const PEOPLE = ['A. Lindqvist', 'M. Okafor', 'J. Berg', 'S. Novak', 'K. Haddad', 'L. Moreau', 'T. Nakamura', 'R. Costa'];
const NUM_LOCALE = { en: 'en-US', sv: 'sv-SE' };
const DATE_LOCALE = { en: 'en-GB', sv: 'sv-SE' };

export function today(offsetDays = 0) {
  const d = new Date(Date.now() - offsetDays * 86400000);
  return d.toLocaleDateString(DATE_LOCALE[L()], { day: 'numeric', month: 'short', year: 'numeric' });
}

// --- spreadsheet ----------------------------------------------------------------

const SHEETS = [
  { file: 'Operating_Budget_FY', title: 'Operating budget (kEUR)', head: 'Cost centre', lo: 12, hi: 480, money: true,
    rows: ['Salaries', 'Contractors', 'Cloud hosting', 'Software licences', 'Travel', 'Training', 'Marketing', 'Office rent', 'Utilities', 'Equipment', 'Recruiting', 'Legal & audit', 'Insurance'],
    sv: { file: 'Driftbudget_', title: 'Driftbudget (tkr)', head: 'Kostnadsställe',
      rows: ['Löner', 'Konsulter', 'Molntjänster', 'Programvarulicenser', 'Resor', 'Utbildning', 'Marknadsföring', 'Lokalhyra', 'El och värme', 'Utrustning', 'Rekrytering', 'Juridik och revision', 'Försäkringar'] } },
  { file: 'Sales_by_Region', title: 'Net sales by region (units)', head: 'Region', lo: 300, hi: 9000,
    rows: ['Nordics', 'DACH', 'Benelux', 'UK & Ireland', 'France', 'Iberia', 'Italy', 'Central Europe', 'North America', 'Latin America', 'APAC', 'Middle East'],
    sv: { file: 'Försäljning_per_region_', title: 'Nettoförsäljning per region (st)', head: 'Region',
      rows: ['Norden', 'DACH', 'Benelux', 'Storbritannien och Irland', 'Frankrike', 'Iberiska halvön', 'Italien', 'Centraleuropa', 'Nordamerika', 'Latinamerika', 'APAC', 'Mellanöstern'] } },
  { file: 'Headcount_Plan', title: 'Headcount plan by team (FTE)', head: 'Team', lo: 3, hi: 64,
    rows: ['Platform', 'Payments', 'Mobile', 'Data & analytics', 'Security', 'Customer support', 'Sales', 'Finance', 'People ops', 'Design', 'QA', 'Infrastructure'],
    sv: { file: 'Bemanningsplan_', title: 'Bemanningsplan per team (årsarbetare)', head: 'Team',
      rows: ['Plattform', 'Betalningar', 'Mobil', 'Data och analys', 'Säkerhet', 'Kundtjänst', 'Försäljning', 'Ekonomi', 'HR', 'Design', 'Test', 'Infrastruktur'] } },
  { file: 'Marketing_Spend', title: 'Marketing spend by channel (EUR)', head: 'Channel', lo: 1500, hi: 64000, money: true,
    rows: ['Paid search', 'Paid social', 'Display', 'Events', 'Webinars', 'Content', 'PR agency', 'Partner programme', 'Email', 'Video', 'Sponsorships'],
    sv: { file: 'Marknadsföringskostnader_', title: 'Marknadsföringskostnader per kanal (kr)', head: 'Kanal',
      rows: ['Sökannonsering', 'Sociala medier', 'Displayannonser', 'Evenemang', 'Webbinarier', 'Innehåll', 'PR-byrå', 'Partnerprogram', 'E-post', 'Video', 'Sponsring'] } },
  { file: 'Inventory_Status', title: 'Stock on hand by product line', head: 'Product line', lo: 40, hi: 2600,
    rows: ['Sensors', 'Controllers', 'Cables', 'Enclosures', 'Power supplies', 'Displays', 'Gateways', 'Mounting kits', 'Spare parts', 'Starter kits', 'Batteries'],
    sv: { file: 'Lagerstatus_', title: 'Lagersaldo per produktlinje', head: 'Produktlinje',
      rows: ['Sensorer', 'Styrenheter', 'Kablar', 'Kapslingar', 'Nätaggregat', 'Displayer', 'Gateways', 'Monteringssatser', 'Reservdelar', 'Startpaket', 'Batterier'] } },
  { file: 'Support_KPIs', title: 'Support tickets by queue', head: 'Queue', lo: 20, hi: 1400,
    rows: ['Billing', 'Login & access', 'Integrations', 'Mobile app', 'Data export', 'Onboarding', 'Bug reports', 'Feature requests', 'Enterprise', 'Partner'],
    sv: { file: 'Support_nyckeltal_', title: 'Supportärenden per kö', head: 'Kö',
      rows: ['Fakturering', 'Inloggning och behörighet', 'Integrationer', 'Mobilappen', 'Dataexport', 'Onboarding', 'Felrapporter', 'Funktionsönskemål', 'Företagskunder', 'Partner'] } },
];

// SHEET_TABS is the English list; sheetTabs() is the one for the current language.
const TABS = {
  en: ['Summary', 'Q1', 'Q2', 'Q3', 'Q4', 'Assumptions'],
  sv: ['Sammanfattning', 'Kv1', 'Kv2', 'Kv3', 'Kv4', 'Antaganden'],
};
export const SHEET_TABS = TABS.en;
export const sheetTabs = () => TABS[L()];

// the words of the sheet around the data
const SHEET_TEXT = {
  en: {
    fy: (y) => 'FY' + y, prepared: (who, when) => `Prepared by ${who} · last updated ${when}`,
    total: 'Total', vsLy: 'vs. LY', owner: 'Owner', sum: 'SUM', avg: 'AVERAGE',
    assumptions: 'Assumptions', fx: 'FX rate EUR/USD', fxRate: (i) => 1.04 + i / 100, inflation: 'Inflation', growth: 'Growth target', status: 'Status',
    statuses: ['Draft', 'In review', 'Draft v2', 'For approval'],
  },
  sv: {
    fy: (y) => 'Helår ' + y, prepared: (who, when) => `Upprättad av ${who} · senast uppdaterad ${when}`,
    total: 'Totalt', vsLy: 'mot fg. år', owner: 'Ansvarig', sum: 'SUMMA', avg: 'MEDEL',
    assumptions: 'Antaganden', fx: 'Valutakurs EUR/SEK', fxRate: (i) => 11.2 + i / 20, inflation: 'Inflation', growth: 'Tillväxtmål', status: 'Status',
    statuses: ['Utkast', 'Granskas', 'Utkast v2', 'För beslut'],
  },
};

export function colName(i) {
  let s = '';
  for (i += 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}

const fmtNum = (n, money) => (money ? n.toLocaleString(NUM_LOCALE[L()], { minimumFractionDigits: 0 }) : n.toLocaleString(NUM_LOCALE[L()]));

// sheet(seed) -> {file, cells: {A1: {v, f?, cls?}}, sel}
export function sheet(seed, tab = 0) {
  const lg = L();
  const w = SHEET_TEXT[lg];
  const r = rng(seed);
  const t0 = r.pick(SHEETS);
  const t = lg === 'en' ? t0 : { ...t0, ...t0[lg] };
  const r2 = rng(seed * 31 + tab * 7919 + 1);
  const quarters = r.int(0, 2) === 0;
  const start = r.int(0, 6);
  const periods = quarters ? QUARTERS[lg] : months().slice(start, start + 6);
  const rows = r2.shuffle(t.rows).slice(0, r2.int(7, Math.min(11, t.rows.length)));
  const cells = {};
  const put = (c, row, v, extra) => { cells[colName(c) + row] = { v, ...extra }; };
  const tabName = TABS[lg][tab];
  put(0, 1, `${t.title} · ${tab === 0 ? w.fy(YEAR) : tabName + ' ' + YEAR}`, { cls: 'h1' });
  put(0, 2, w.prepared(r.pick(PEOPLE), today(r.int(0, 9))), { cls: 'note' });
  const H = 4;
  put(0, H, t.head, { cls: 'th' });
  periods.forEach((p, i) => put(i + 1, H, p, { cls: 'th num' }));
  const tc = periods.length + 1;
  put(tc, H, w.total, { cls: 'th num' });
  put(tc + 1, H, w.vsLy, { cls: 'th num' });
  put(tc + 2, H, w.owner, { cls: 'th' });
  const first = H + 1;
  const last = H + rows.length;
  rows.forEach((name, ri) => {
    const row = first + ri;
    put(0, row, name);
    const base = r2.int(t.lo, t.hi);
    let total = 0;
    periods.forEach((_, i) => {
      const v = Math.max(0, Math.round(base * (0.8 + r2() * 0.45)));
      total += v;
      put(i + 1, row, v, { cls: 'num', n: v });
    });
    put(tc, row, total, { cls: 'num b', n: total, f: `=${w.sum}(B${row}:${colName(tc - 1)}${row})` });
    const pct = Math.round((r2() * 0.42 - 0.14) * 1000) / 10;
    put(tc + 1, row, pct, { cls: 'num pct ' + (pct < 0 ? 'neg' : 'pos'), n: pct, f: `=${colName(tc)}${row}/'${w.fy(YEAR - 1)}'!${colName(tc)}${row}-1` });
    put(tc + 2, row, r2.pick(PEOPLE));
  });
  const tr = last + 1;
  put(0, tr, w.total, { cls: 'total' });
  for (let c = 1; c <= tc; c++) {
    let sum = 0;
    for (let row = first; row <= last; row++) sum += cells[colName(c) + row].n;
    put(c, tr, sum, { cls: 'num total', n: sum, f: `=${w.sum}(${colName(c)}${first}:${colName(c)}${last})` });
  }
  const avg = Math.round(rows.reduce((a, _, i) => a + cells[colName(tc + 1) + (first + i)].n, 0) / rows.length * 10) / 10;
  put(tc + 1, tr, avg, { cls: 'num pct total ' + (avg < 0 ? 'neg' : 'pos'), n: avg, f: `=${w.avg}(${colName(tc + 1)}${first}:${colName(tc + 1)}${last})` });
  put(tc + 2, tr, '', { cls: 'total' });
  const a = tr + 3;
  put(0, a, w.assumptions, { cls: 'th' });
  put(1, a, '', { cls: 'th' });
  put(0, a + 1, w.fx);
  put(1, a + 1, w.fxRate(r.int(0, 12)), { cls: 'num', n: 1 });
  put(0, a + 2, w.inflation);
  put(1, a + 2, Math.round((1.6 + r() * 2) * 10) / 10, { cls: 'num pct', n: 1 });
  put(0, a + 3, w.growth);
  put(1, a + 3, r.int(4, 18), { cls: 'num pct', n: 1 });
  put(0, a + 4, w.status);
  put(1, a + 4, r.pick(w.statuses));
  return { file: `${t.file}${YEAR % 100}.xlsx`, cells, money: !!t.money, sel: 'B' + first, cols: 26 };
}

export function showCell(cell) {
  if (!cell || cell.v === '' || cell.v == null) return '';
  if (typeof cell.v !== 'number') return String(cell.v);
  const sv = L() === 'sv';
  if (cell.cls && cell.cls.includes('pct')) {
    return sv ? cell.v.toLocaleString('sv-SE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '\u00a0%' : cell.v.toFixed(1) + '%';
  }
  if (Number.isInteger(cell.v)) return fmtNum(cell.v);
  return sv ? cell.v.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : cell.v.toFixed(2);
}

// --- presentation -----------------------------------------------------------------

const QN = Math.floor(new Date().getMonth() / 3) + 1;
const DECKS = {
  en: [
    { name: 'Project Phoenix', sub: 'Steering committee · status update', file: 'Phoenix_SteerCo', thing: 'the migration' },
    { name: 'Customer Onboarding 2.0', sub: 'Proposal for the leadership team', file: 'Onboarding_Revamp', thing: 'onboarding' },
    { name: `Q${QN} Business Review`, sub: 'Operations & finance', file: 'QBR', thing: 'the quarter' },
    { name: 'Data Platform Roadmap', sub: `Engineering all-hands · ${YEAR}`, file: 'Data_Platform_Roadmap', thing: 'the platform' },
    { name: 'Vendor Consolidation', sub: 'Procurement working group', file: 'Vendor_Consolidation', thing: 'the vendor review' },
    { name: 'Go-to-Market Plan', sub: 'Launch readiness review', file: 'GTM_Plan', thing: 'the launch' },
  ],
  sv: [
    { name: 'Projekt Fenix', sub: 'Styrgrupp · lägesrapport', file: 'Fenix_Styrgrupp', thing: 'migreringen' },
    { name: 'Kundonboarding 2.0', sub: 'Förslag till ledningsgruppen', file: 'Ny_kundonboarding', thing: 'den nya onboardingen' },
    { name: `Verksamhetsuppföljning kv. ${QN}`, sub: 'Verksamhet och ekonomi', file: 'Kvartalsuppföljning', thing: 'kvartalet' },
    { name: 'Färdplan för dataplattformen', sub: `Stormöte för utvecklingsavdelningen · ${YEAR}`, file: 'Färdplan_dataplattform', thing: 'plattformen' },
    { name: 'Konsolidering av leverantörer', sub: 'Arbetsgruppen för inköp', file: 'Leverantörskonsolidering', thing: 'leverantörsöversynen' },
    { name: 'Marknadsplan för lanseringen', sub: 'Genomgång inför lansering', file: 'Lanseringsplan', thing: 'lanseringen' },
  ],
};
const HIGHLIGHTS = {
  en: [
    'Delivered all milestones planned for the period', 'Cycle time down {p}% since the last review', 'Two new enterprise customers signed',
    'Cloud costs reduced by {p}% after rightsizing', 'Customer satisfaction up to {s} / 5', 'Hiring plan on track: {n} of {m} roles filled',
    'Automated test coverage now at {p2}%', 'Support backlog cleared ahead of schedule', 'Security audit closed with no major findings',
    'Release cadence moved from monthly to bi-weekly', 'Partner integrations live in three markets', 'Legacy reporting retired for {n} teams',
  ],
  sv: [
    'Alla milstolpar för perioden levererade', 'Ledtiden har minskat med {p} % sedan förra genomgången', 'Två nya företagskunder har tecknat avtal',
    'Molnkostnaderna har sänkts med {p} % efter kapacitetsöversyn', 'Kundnöjdheten har ökat till {s} av 5', 'Rekryteringsplanen håller: {n} av {m} tjänster tillsatta',
    'Den automatiserade testtäckningen är nu {p2} %', 'Supportkön betades av före plan', 'Säkerhetsrevisionen avslutad utan allvarliga anmärkningar',
    'Releasetakten har gått från en gång i månaden till varannan vecka', 'Partnerintegrationer i drift på tre marknader', 'Den gamla rapporteringen avvecklad för {n} team',
  ],
};
const RISKS = {
  en: [
    ['Key-person dependency in the core team', 'Pairing plan and documentation sprint'],
    ['Vendor contract renewal in Q4', 'Start negotiations early, prepare fallback'],
    ['Scope creep from late requirements', 'Change board with weekly triage'],
    ['Data quality in source systems', 'Validation rules and owner per data set'],
    ['Budget pressure in H2', 'Phase the rollout, defer nice-to-haves'],
    ['Integration testing capacity', 'Shared staging environment from next sprint'],
    ['Regulatory changes', 'Monthly check-in with legal'],
  ],
  sv: [
    ['Beroende av nyckelpersoner i kärnteamet', 'Parprogrammering och en dokumentationssprint'],
    ['Leverantörsavtalet ska förnyas under kv. 4', 'Inled förhandlingarna tidigt och ta fram en reservplan'],
    ['Växande omfattning på grund av sena krav', 'Ändringsråd med prioritering varje vecka'],
    ['Datakvaliteten i källsystemen', 'Valideringsregler och en ägare per datamängd'],
    ['Budgettryck under andra halvåret', 'Rulla ut i etapper och skjut upp det som inte är nödvändigt'],
    ['Kapacitet för integrationstester', 'Gemensam testmiljö från och med nästa sprint'],
    ['Ändrade regelverk', 'Månatlig avstämning med juristerna'],
  ],
};
const STEPS = {
  en: [
    'Confirm scope and budget for the next phase', 'Finalise vendor shortlist', 'Run pilot with two teams',
    'Present results at the next steering committee', 'Update the risk register', 'Agree success metrics with stakeholders',
    'Kick off training for team leads', 'Publish the FAQ on the intranet', 'Schedule the go/no-go meeting',
  ],
  sv: [
    'Fastställ omfattning och budget för nästa fas', 'Slutför urvalet av leverantörer', 'Genomför en pilot med två team',
    'Redovisa resultatet på nästa styrgruppsmöte', 'Uppdatera riskregistret', 'Kom överens med intressenterna om hur vi mäter framgång',
    'Starta utbildningen för teamledarna', 'Publicera vanliga frågor och svar på intranätet', 'Boka beslutsmötet om go/no-go',
  ],
};
const NOTES = {
  en: [
    'Keep this short — the numbers speak for themselves. Mention the dependency on the finance sign-off.',
    'Pause here for questions. If asked about timing, refer to the roadmap slide.',
    'Emphasise that the trend is stable; the dip in month two was the planned freeze.',
    'Remember to thank the platform team for the extra effort.',
    'This is the slide leadership will remember: one message, three numbers.',
    'Link back to the objectives we agreed in the kickoff.',
  ],
  sv: [
    'Håll det kort – siffrorna talar för sig själva. Nämn att vi väntar på godkännande från ekonomi.',
    'Pausa här för frågor. Om någon frågar om tidplanen, hänvisa till bilden med färdplanen.',
    'Betona att trenden är stabil; nedgången i månad två berodde på det planerade ändringsstoppet.',
    'Kom ihåg att tacka plattformsteamet för den extra insatsen.',
    'Det här är bilden som ledningen kommer att minnas: ett budskap, tre siffror.',
    'Knyt an till målen vi kom överens om vid uppstarten.',
  ],
};
// the fixed words of the deck
const DECK_TEXT = {
  en: {
    agenda: 'Agenda', agendaItems: ['Where we are', 'Key figures', 'Highlights', 'Timeline', 'Risks & mitigations', 'Next steps'],
    kpis: 'Key figures', pct: (n) => n + '%', money: (a, b) => '€' + a + '.' + b + 'M', onTime: 'on-time delivery', savings: 'savings to date', teams: 'teams onboarded',
    charts: ['Trend by period', 'Adoption over time', 'Volume by segment', 'Results vs. target'], areas: ['North', 'South', 'East', 'West', 'Central'],
    highlights: 'Highlights', timeline: 'Timeline', phases: ['Discovery', 'Design', 'Pilot', 'Rollout', 'Review'],
    risks: 'Risks & mitigations', next: 'Next steps', thanks: 'Thank you', questions: 'Questions & discussion',
    intro: (thing) => `Introduce ${thing} and the purpose of today's meeting.`,
  },
  sv: {
    agenda: 'Agenda', agendaItems: ['Läget just nu', 'Nyckeltal', 'Höjdpunkter', 'Tidplan', 'Risker och åtgärder', 'Nästa steg'],
    kpis: 'Nyckeltal', pct: (n) => n + '\u00a0%', money: (a, b) => a + ',' + b + '\u00a0Mkr', onTime: 'leveranser i tid', savings: 'besparingar hittills', teams: 'team anslutna',
    charts: ['Trend per period', 'Användning över tid', 'Volym per segment', 'Utfall mot mål'], areas: ['Norr', 'Syd', 'Öst', 'Väst', 'Mitt'],
    highlights: 'Höjdpunkter', timeline: 'Tidplan', phases: ['Förstudie', 'Design', 'Pilot', 'Utrullning', 'Utvärdering'],
    risks: 'Risker och åtgärder', next: 'Nästa steg', thanks: 'Tack!', questions: 'Frågor och diskussion',
    intro: (thing) => `Presentera ${thing} och syftet med dagens möte.`,
  },
};

function fill(text, r, lg = 'en') {
  return text.replace('{p}', r.int(8, 35)).replace('{p2}', r.int(62, 91))
    .replace('{s}', lg === 'sv' ? (4 + r() * 0.8).toFixed(1).replace('.', ',') : (4 + r() * 0.8).toFixed(1))
    .replace('{n}', r.int(3, 9)).replace('{m}', r.int(10, 14));
}

export const ACCENTS = ['#c43e1c', '#2b579a', '#1f7a4d', '#7a3fb0', '#d0710a', '#0f6c8c'];

export function deck(seed) {
  const lg = L();
  const w = DECK_TEXT[lg];
  const M = months();
  const r = rng(seed);
  const d = r.pick(DECKS[lg]);
  const accent = r.pick(ACCENTS);
  const chartLabels = r.pick([M.slice(0, 6), QUARTERS[lg], w.areas]);
  const slides = [
    { kind: 'title', title: d.name, sub: d.sub, by: `${r.pick(PEOPLE)} · ${today(0)}` },
    { kind: 'bullets', title: w.agenda, items: w.agendaItems },
    { kind: 'kpi', title: w.kpis, items: [
      [w.pct(r.int(82, 99)), w.onTime], [w.money(r.int(1, 9), r.int(1, 9)), w.savings], [r.int(12, 48) + '', w.teams]] },
    { kind: 'chart', title: r.pick(w.charts),
      bars: chartLabels.map((l) => [l, r.int(35, 100)]), target: r.int(55, 85) },
    { kind: 'bullets', title: w.highlights, items: r.shuffle(HIGHLIGHTS[lg]).slice(0, 4).map((h) => fill(h, r, lg)) },
    { kind: 'timeline', title: w.timeline, items: w.phases.slice(r.int(0, 1)).slice(0, 4).map((x, i) => [x, M[(new Date().getMonth() + 10 + i * 2) % 12]]), done: r.int(1, 3) },
    { kind: 'table', title: w.risks, items: r.shuffle(RISKS[lg]).slice(0, 4) },
    { kind: 'bullets', title: w.next, items: r.shuffle(STEPS[lg]).slice(0, 4) },
    { kind: 'end', title: w.thanks, sub: w.questions },
  ];
  slides.forEach((s) => { s.notes = s.kind === 'title' ? w.intro(d.thing) : r.pick(NOTES[lg]); });
  return { file: `${d.file}_v${r.int(2, 7)}.pptx`, accent, slides, cur: r.int(2, 5) };
}

// --- document ---------------------------------------------------------------------------

const REPORTS = {
  en: [
    { title: 'Quarterly Operations Report', topic: 'operations', area: 'the service desk' },
    { title: 'Process Improvement Assessment', topic: 'process improvement', area: 'order handling' },
    { title: 'Cloud Cost Review', topic: 'cloud spending', area: 'the hosting platform' },
    { title: 'Customer Feedback Analysis', topic: 'customer feedback', area: 'the self-service portal' },
    { title: 'Remote Work Policy Evaluation', topic: 'hybrid work', area: 'the office locations' },
    { title: 'Supplier Performance Review', topic: 'supplier performance', area: 'logistics' },
  ],
  sv: [
    { title: 'Kvartalsrapport för verksamheten', topic: 'verksamhetens drift', area: 'servicedesken' },
    { title: 'Utvärdering av processförbättringar', topic: 'processförbättringar', area: 'orderhanteringen' },
    { title: 'Översyn av molnkostnader', topic: 'molnkostnaderna', area: 'driftplattformen' },
    { title: 'Analys av kundåterkoppling', topic: 'kundåterkopplingen', area: 'självserviceportalen' },
    { title: 'Utvärdering av policyn för distansarbete', topic: 'hybridarbete', area: 'kontoren' },
    { title: 'Uppföljning av leverantörer', topic: 'leverantörsuppföljning', area: 'logistiken' },
  ],
};
// SENT[9..12] are recommendations: they also become the bullet lists
const SENT = {
  en: [
    'This report summarises the {topic} work carried out during the period and sets out the recommendations of the working group.',
    'The analysis is based on data collected from {area} between {m1} and {m2}, complemented by interviews with {n} stakeholders.',
    'Overall, the results indicate a positive trend, although several areas still require attention before the targets can be met.',
    'Where figures are quoted, they refer to the reporting period unless stated otherwise.',
    'A majority of respondents ({p}%) considered the current approach adequate, but pointed to inconsistent handovers between teams.',
    'The average lead time decreased by {q}% compared with the previous period, mainly as a result of the simplified approval flow.',
    'At the same time, the volume of manual corrections remained high, which suggests that the root causes have not yet been addressed.',
    'Costs developed in line with the budget, with a minor overrun in external services that is expected to level out next quarter.',
    'The working group recommends that the following measures are prioritised in the coming two quarters.',
    'Responsibilities should be clarified so that every step in the process has a named owner and a documented fallback.',
    'Reporting should move from monthly spreadsheets to a shared dashboard that is updated automatically.',
    'Training material should be revised and made available to new employees during their first week.',
    'It is further suggested that the results are followed up in six months, using the same indicators as in this report.',
    'The proposed changes can be implemented within the existing budget, provided that the pilot confirms the expected effect.',
    'Feedback from the pilot teams has been largely positive, in particular regarding the clearer division of responsibilities.',
    'Some concerns were raised about the transition period, during which the old and new procedures will run in parallel.',
    'These risks are considered manageable and are described in more detail in Appendix B.',
    'The data also shows significant differences between sites, which should be taken into account when the rollout is planned.',
  ],
  sv: [
    'Rapporten sammanfattar arbetet med {topic} under perioden och redovisar arbetsgruppens rekommendationer.',
    'Analysen bygger på data från {area} mellan {m1} och {m2}, kompletterad med intervjuer med {n} intressenter.',
    'Sammantaget pekar resultaten på en positiv utveckling, även om flera områden fortfarande behöver åtgärdas innan målen kan nås.',
    'Där siffror anges avser de rapportperioden om inget annat framgår.',
    'En majoritet av de svarande ({p} %) ansåg att nuvarande arbetssätt fungerar, men pekade på bristande överlämningar mellan teamen.',
    'Den genomsnittliga ledtiden minskade med {q} % jämfört med föregående period, främst tack vare det förenklade godkännandeflödet.',
    'Samtidigt var antalet manuella korrigeringar fortsatt högt, vilket tyder på att grundorsakerna ännu inte har åtgärdats.',
    'Kostnaderna följde budgeten, med en mindre överskridning för externa tjänster som väntas jämna ut sig under nästa kvartal.',
    'Arbetsgruppen rekommenderar att följande åtgärder prioriteras under de kommande två kvartalen.',
    'Ansvarsfördelningen bör förtydligas så att varje steg i processen har en namngiven ägare och en dokumenterad reservrutin.',
    'Rapporteringen bör flyttas från månatliga kalkylblad till en gemensam instrumentpanel som uppdateras automatiskt.',
    'Utbildningsmaterialet bör revideras och göras tillgängligt för nyanställda redan under den första veckan.',
    'Vidare föreslås att resultaten följs upp om sex månader, med samma indikatorer som i denna rapport.',
    'De föreslagna förändringarna kan genomföras inom befintlig budget, förutsatt att piloten bekräftar den förväntade effekten.',
    'Återkopplingen från pilotteamen har till största delen varit positiv, särskilt när det gäller den tydligare ansvarsfördelningen.',
    'Viss oro framfördes kring övergångsperioden, då de gamla och nya rutinerna kommer att löpa parallellt.',
    'Dessa risker bedöms som hanterbara och beskrivs närmare i bilaga B.',
    'Underlaget visar också betydande skillnader mellan orterna, vilket bör beaktas när utrullningen planeras.',
  ],
};
const HEADS = {
  en: [
    ['1', 'Executive summary'], ['2', 'Background and scope'], ['3', 'Method'], ['4', 'Findings'],
    ['4.1', 'Lead time and throughput'], ['4.2', 'Quality and rework'], ['4.3', 'Costs'], ['5', 'Recommendations'],
    ['6', 'Implementation plan'], ['7', 'Risks'], ['8', 'Next steps'], ['9', 'Conclusion'],
  ],
  sv: [
    ['1', 'Sammanfattning'], ['2', 'Bakgrund och avgränsning'], ['3', 'Metod'], ['4', 'Resultat'],
    ['4.1', 'Ledtid och genomflöde'], ['4.2', 'Kvalitet och omarbete'], ['4.3', 'Kostnader'], ['5', 'Rekommendationer'],
    ['6', 'Genomförandeplan'], ['7', 'Risker'], ['8', 'Nästa steg'], ['9', 'Slutsats'],
  ],
};
// the sections that end with a bullet list of recommendations
const LISTED = ['5', '8'];

function sentence(r, rep, text, lg = 'en') {
  const m = r.int(0, 8);
  const M = PROSE_MONTHS[lg];
  return text.replace('{topic}', rep.topic).replace('{area}', rep.area).replace('{m1}', M[m]).replace('{m2}', M[m + 3])
    .replace('{n}', r.int(9, 40)).replace('{p}', r.int(55, 82)).replace('{q}', r.int(6, 24));
}
function para(r, rep, lg = 'en') {
  return r.shuffle(SENT[lg]).slice(0, r.int(3, 5)).map((t) => sentence(r, rep, t, lg)).join(' ');
}

// report(seed) -> {file, title, meta, blocks: [{t: h1|h2|p|li, text}], more(): block}
export function report(seed) {
  const lg = L();
  const r = rng(seed);
  const rep = r.pick(REPORTS[lg]);
  const blocks = [];
  HEADS[lg].forEach(([no, head]) => {
    blocks.push({ t: no.includes('.') ? 'h2' : 'h1', text: `${no}  ${head}` });
    blocks.push({ t: 'p', text: para(r, rep, lg) });
    if (LISTED.includes(no)) {
      r.shuffle(SENT[lg].slice(9, 13)).slice(0, 3).forEach((s) => blocks.push({ t: 'li', text: s }));
    } else if (r() < 0.5) blocks.push({ t: 'p', text: para(r, rep, lg) });
  });
  const sv = lg === 'sv';
  return {
    file: sv ? rep.title.replace(/[^\p{L}]+/gu, '_') + '_UTKAST.docx' : rep.title.replace(/[^A-Za-z]+/g, '_') + '_DRAFT.docx',
    title: `${rep.title} ${YEAR}`,
    meta: sv ? `Utkast ${r.int(2, 6)} · ${r.pick(PEOPLE)} · ${today(0)} · Intern` : `Draft ${r.int(2, 6)} · ${r.pick(PEOPLE)} · ${today(0)} · Internal`,
    blocks,
    more: () => ({ t: 'p', text: para(r, rep, lg) }),
  };
}

// --- browser: an internal engineering wiki ---------------------------------------------

export const ARTICLES = [
  {
    id: 'go-workers', lang: 'Go', title: 'Worker pools with context cancellation', path: 'go/concurrency/worker-pools',
    intro: 'A bounded pool of goroutines keeps the number of concurrent requests to a downstream service under control. Cancel the context and every worker stops at its next select.',
    blocks: [
      ['go', `package pool

import (
	"context"
	"sync"
)

// Run processes jobs with n workers until jobs is closed or ctx is done.
func Run[T, R any](ctx context.Context, n int, jobs <-chan T, fn func(context.Context, T) (R, error)) (<-chan R, <-chan error) {
	out := make(chan R)
	errs := make(chan error, n)
	var wg sync.WaitGroup
	for i := 0; i < n; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for {
				select {
				case <-ctx.Done():
					return
				case j, ok := <-jobs:
					if !ok {
						return
					}
					r, err := fn(ctx, j)
					if err != nil {
						errs <- err
						continue
					}
					out <- r
				}
			}
		}()
	}
	go func() { wg.Wait(); close(out); close(errs) }()
	return out, errs
}`],
      ['note', 'Size the pool from the downstream limit, not from the number of CPUs: the workers spend most of their time waiting on the network.'],
      ['go', `ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
defer cancel()

results, errs := pool.Run(ctx, 8, ids, fetchInvoice)
for inv := range results {
	total += inv.Amount
}
if err := <-errs; err != nil {
	log.Printf("partial result: %v", err)
}`],
    ],
  },
  {
    id: 'py-retry', lang: 'Python', title: 'Retrying HTTP calls with exponential backoff', path: 'python/http/retries',
    intro: 'Transient failures (timeouts, 502, 503, 429) should be retried with exponential backoff and jitter. Never retry a request that is not idempotent without an idempotency key.',
    blocks: [
      ['python', `import random
import time
from functools import wraps

RETRYABLE = {429, 502, 503, 504}


def retry(attempts=5, base=0.2, cap=10.0):
    """Retry the wrapped call on transient errors with full jitter."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(attempts):
                try:
                    resp = fn(*args, **kwargs)
                    if resp.status_code not in RETRYABLE:
                        return resp
                except (TimeoutError, ConnectionError):
                    if attempt == attempts - 1:
                        raise
                delay = min(cap, base * 2 ** attempt)
                time.sleep(random.uniform(0, delay))
            return resp
        return wrapper
    return decorator`],
      ['note', 'Honour the Retry-After header when the server sends one; it overrides the computed delay.'],
      ['python', `@retry(attempts=4)
def get_customer(session, customer_id: str):
    return session.get(f"{API}/customers/{customer_id}", timeout=5)


customer = get_customer(session, "c_1042").json()
print(customer["name"], customer["tier"])`],
    ],
  },
  {
    id: 'js-debounce', lang: 'JavaScript', title: 'Debounce and throttle for UI events', path: 'frontend/patterns/debounce-throttle',
    intro: 'Search boxes, resize handlers and scroll listeners fire far more often than the work they trigger needs to run. Debounce waits for a pause; throttle runs at most once per interval.',
    blocks: [
      ['js', `export function debounce(fn, wait = 250) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

export function throttle(fn, interval = 100) {
  let last = 0;
  let pending = null;
  return function (...args) {
    const now = Date.now();
    const run = () => { last = Date.now(); pending = null; fn.apply(this, args); };
    if (now - last >= interval) run();
    else if (!pending) pending = setTimeout(run, interval - (now - last));
  };
}`],
      ['js', `const search = document.querySelector('#search');
const results = document.querySelector('#results');

search.addEventListener('input', debounce(async (e) => {
  const q = e.target.value.trim();
  if (q.length < 2) return;
  const res = await fetch(\`/api/search?q=\${encodeURIComponent(q)}\`);
  const { items } = await res.json();
  results.replaceChildren(...items.map(renderItem));
}, 300));`],
      ['note', 'Cancel in-flight requests with an AbortController when a newer query starts, or slow responses can overwrite newer results.'],
    ],
  },
  {
    id: 'rust-errors', lang: 'Rust', title: 'Error handling with Result and the ? operator', path: 'rust/basics/error-handling',
    intro: 'Library code returns a typed error enum; application code can wrap it with context. The ? operator converts errors through From, so the happy path stays readable.',
    blocks: [
      ['rust', `use std::{fmt, fs, io, num::ParseIntError};

#[derive(Debug)]
pub enum ConfigError {
    Io(io::Error),
    Parse { line: usize, source: ParseIntError },
    Missing(&'static str),
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ConfigError::Io(e) => write!(f, "cannot read config: {e}"),
            ConfigError::Parse { line, .. } => write!(f, "invalid number on line {line}"),
            ConfigError::Missing(key) => write!(f, "missing key: {key}"),
        }
    }
}

impl From<io::Error> for ConfigError {
    fn from(e: io::Error) -> Self {
        ConfigError::Io(e)
    }
}`],
      ['rust', `pub fn read_port(path: &str) -> Result<u16, ConfigError> {
    let text = fs::read_to_string(path)?;
    for (i, line) in text.lines().enumerate() {
        if let Some(v) = line.strip_prefix("port=") {
            let port: u16 = v.trim().parse()
                .map_err(|source| ConfigError::Parse { line: i + 1, source })?;
            return Ok(port);
        }
    }
    Err(ConfigError::Missing("port"))
}`],
      ['note', 'Implement std::error::Error with source() as well, so callers can walk the chain of causes.'],
    ],
  },
  {
    id: 'sql-windows', lang: 'SQL', title: 'Window functions for running totals and rankings', path: 'data/sql/window-functions',
    intro: 'Window functions compute values over a set of rows related to the current row without collapsing them like GROUP BY does. Use them for running totals, moving averages and top-N per group.',
    blocks: [
      ['sql', `-- Running total of revenue per customer, ordered by invoice date
SELECT
    customer_id,
    invoice_date,
    amount,
    SUM(amount) OVER (
        PARTITION BY customer_id
        ORDER BY invoice_date
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total
FROM invoices
WHERE invoice_date >= DATE '2025-01-01'
ORDER BY customer_id, invoice_date;`],
      ['sql', `-- Top three products per region by units sold
WITH ranked AS (
    SELECT
        region,
        product,
        SUM(units) AS units,
        RANK() OVER (PARTITION BY region ORDER BY SUM(units) DESC) AS rnk
    FROM sales
    GROUP BY region, product
)
SELECT region, product, units
FROM ranked
WHERE rnk <= 3
ORDER BY region, rnk;`],
      ['note', 'An index on (customer_id, invoice_date) lets the database read the rows in window order without sorting.'],
    ],
  },
  {
    id: 'ts-unions', lang: 'TypeScript', title: 'Modelling request state with discriminated unions', path: 'frontend/typescript/request-state',
    intro: 'Separate booleans such as isLoading and hasError allow impossible combinations. A discriminated union makes every state explicit and lets the compiler check that each one is handled.',
    blocks: [
      ['ts', `type RemoteData<T, E = Error> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T; fetchedAt: Date }
  | { status: 'failure'; error: E; retry: () => void };

function assertNever(x: never): never {
  throw new Error(\`Unhandled state: \${JSON.stringify(x)}\`);
}

export function describe<T>(state: RemoteData<T>): string {
  switch (state.status) {
    case 'idle':
      return 'Nothing requested yet';
    case 'loading':
      return 'Loading…';
    case 'success':
      return \`Loaded at \${state.fetchedAt.toLocaleTimeString()}\`;
    case 'failure':
      return \`Failed: \${state.error.message}\`;
    default:
      return assertNever(state);
  }
}`],
      ['note', 'Adding a new status to the union turns every switch that misses it into a compile error.'],
    ],
  },
];

// The Swedish text of the articles. The code samples stay as they are:
// engineers write code and its comments in English.
const ARTICLES_SV = {
  'go-workers': {
    title: 'Worker-pooler med avbrytning via context',
    intro: 'En begränsad pool av goroutines håller antalet samtidiga anrop mot en underliggande tjänst under kontroll. Avbryt kontexten, så stannar varje worker vid sin nästa select.',
    notes: ['Dimensionera poolen efter gränsen i den underliggande tjänsten, inte efter antalet processorkärnor: en worker ägnar största delen av tiden åt att vänta på nätverket.'],
  },
  'py-retry': {
    title: 'Nya försök för HTTP-anrop med exponentiell backoff',
    intro: 'Tillfälliga fel (timeout, 502, 503, 429) ska försökas igen med exponentiell backoff och jitter. Gör aldrig om ett anrop som inte är idempotent utan en idempotensnyckel.',
    notes: ['Respektera huvudet Retry-After när servern skickar det; det går före den beräknade fördröjningen.'],
  },
  'js-debounce': {
    title: 'Debounce och throttle för händelser i gränssnittet',
    intro: 'Sökfält, resize-hanterare och scroll-lyssnare triggas betydligt oftare än arbetet de startar behöver köras. Debounce väntar på en paus; throttle kör högst en gång per intervall.',
    notes: ['Avbryt pågående anrop med en AbortController när en ny sökning startar, annars kan långsamma svar skriva över nyare resultat.'],
  },
  'rust-errors': {
    title: 'Felhantering med Result och ?-operatorn',
    intro: 'Bibliotekskod returnerar en typad fel-enum; applikationskod kan lägga till sammanhang runt den. Operatorn ? konverterar felen via From, så att den lyckade vägen förblir lättläst.',
    notes: ['Implementera även std::error::Error med source(), så att anroparen kan följa kedjan av orsaker.'],
  },
  'sql-windows': {
    title: 'Fönsterfunktioner för löpande summor och rangordning',
    intro: 'Fönsterfunktioner beräknar värden över de rader som hör ihop med den aktuella raden, utan att slå ihop dem som GROUP BY gör. Använd dem för löpande summor, glidande medelvärden och topp N per grupp.',
    notes: ['Ett index på (customer_id, invoice_date) låter databasen läsa raderna i fönstrets ordning utan att sortera dem.'],
  },
  'ts-unions': {
    title: 'Modellera anropsstatus med diskriminerade unioner',
    intro: 'Separata flaggor som isLoading och hasError tillåter omöjliga kombinationer. En diskriminerad union gör varje tillstånd explicit och låter kompilatorn kontrollera att alla hanteras.',
    notes: ['Lägger du till en ny status i unionen blir varje switch som saknar den ett kompileringsfel.'],
  },
};

const translated = {};
// articles() is ARTICLES in the current language; ids, paths and code are the same in every language.
export function articles() {
  const lg = L();
  if (lg === 'en') return ARTICLES;
  if (!translated[lg]) {
    translated[lg] = ARTICLES.map((a) => {
      const x = ARTICLES_SV[a.id];
      if (!x) return a;
      let n = 0;
      return { ...a, title: x.title, intro: x.intro, blocks: a.blocks.map(([k, text]) => (k === 'note' ? [k, x.notes[n++] || text] : [k, text])) };
    });
  }
  return translated[lg];
}

const NAV = {
  en: [
    ['Getting started', ['Onboarding checklist', 'Local development', 'Code review guidelines']],
    ['Languages', ARTICLES.map((a) => a.id)],
    ['Operations', ['On-call handbook', 'Incident process', 'Deploying to production']],
  ],
  sv: [
    ['Kom igång', ['Checklista för nyanställda', 'Lokal utvecklingsmiljö', 'Riktlinjer för kodgranskning']],
    ['Språk', ARTICLES.map((a) => a.id)],
    ['Drift', ['Handbok för jourhavande', 'Incidentprocess', 'Driftsättning i produktion']],
  ],
};
// WIKI_NAV is the English navigation; wikiNav() is the one for the current language.
export const WIKI_NAV = NAV.en;
export const wikiNav = () => NAV[L()];

const KW = {
  go: 'package import func return if else for range select case default go defer chan var const type struct interface map continue break nil true false any',
  python: 'import from def return if elif else for in while try except raise with as class pass lambda None True False not and or',
  js: 'export function return let const var if else new await async this of in typeof',
  ts: 'type export function return let const if else switch case default throw new never string number void',
  rust: 'use pub enum impl fn match for in if let Some Ok Err return self Self mut struct where',
  sql: 'SELECT FROM WHERE AND OR ORDER BY GROUP PARTITION OVER AS WITH SUM RANK ROWS BETWEEN UNBOUNDED PRECEDING CURRENT ROW DESC ASC DATE JOIN ON',
};
const COMMENT = { go: '//', js: '//', ts: '//', rust: '//', python: '#', sql: '--' };

// tokens(code, lang) -> [[class, text]]
export function tokens(code, lang) {
  const kw = new Set(KW[lang].split(' '));
  const c = COMMENT[lang].replace(/[/]/g, '\\/');
  const re = new RegExp(`(${c}.*$)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_][A-Za-z0-9_]*)(?=\\s*\\()|([A-Za-z_][A-Za-z0-9_]*)`, 'gm');
  const out = [];
  let last = 0;
  for (let m; (m = re.exec(code));) {
    if (m.index > last) out.push(['', code.slice(last, m.index)]);
    let cls = '';
    if (m[1]) cls = 'c';
    else if (m[2]) cls = lang === 'rust' && /^'[^']{2,}/.test(m[2]) ? '' : 's';
    else if (m[3]) cls = 'n';
    else if (m[4]) cls = kw.has(m[4]) ? 'k' : 'f';
    else if (m[5]) cls = kw.has(m[5]) ? 'k' : /^[A-Z][a-z]/.test(m[5]) && lang !== 'sql' ? 't' : '';
    out.push([cls, m[0]]);
    last = re.lastIndex;
  }
  if (last < code.length) out.push(['', code.slice(last)]);
  return out;
}
