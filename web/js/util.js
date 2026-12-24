import { t, N_, locale } from './i18n.js';

export const fmt = (n) => (typeof n === 'number' ? n.toLocaleString(locale()) : '');

export function ago(iso) {
  if (!iso) return '';
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!isFinite(d)) return '';
  if (d < 60) return t('just now');
  if (d < 3600) return t('{n} min', { n: Math.floor(d / 60) });
  if (d < 86400) return t('{n} h', { n: Math.floor(d / 3600) });
  return t('{n} d', { n: Math.floor(d / 86400) });
}

export function clock(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
}

export function initials(name) {
  const p = String(name || '?').trim().split(/\s+/);
  return (p.length > 1 ? p[0][0] + p[1][0] : p[0].slice(0, 2)).toUpperCase();
}

// The words games use for their difficulty in score details.
const DETAIL = {
  'super easy': N_('super easy'), supereasy: N_('super easy'), easy: N_('easy'), normal: N_('normal'), medium: N_('medium'), hard: N_('hard'), 'super hard': N_('super hard'), superhard: N_('super hard'),
  'very hard': N_('very hard'), insane: N_('insane'), expert: N_('expert'), beginner: N_('beginner'), level: N_('level'),
};

// prettyDetail turns a game's score detail ("very-hard", "level_12") into
// words, translating the usual difficulty names.
export function prettyDetail(d) {
  const s = String(d || '').replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  const k = s.toLowerCase();
  if (DETAIL[k]) return t(DETAIL[k]);
  const m = /^level (\d+)$/i.exec(s);
  return m ? t('level {n}', { n: m[1] }) : s;
}
