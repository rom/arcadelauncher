// JSON API client of the launcher. Every state changing request carries the
// X-Arcade header the server requires (CSRF protection). Error messages
// from the server are translated (see servertext.js).
import { t } from './i18n.js';

async function req(method, path, body) {
  const opt = { method, headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' };
  if (method !== 'GET') opt.headers['X-Arcade'] = '1';
  if (body !== undefined) {
    opt.headers['Content-Type'] = 'application/json';
    opt.body = JSON.stringify(body);
  }
  const r = await fetch(path, opt);
  let data = null;
  try { data = await r.json(); } catch { data = null; }
  if (!r.ok) {
    const e = new Error(data && data.error ? t(data.error) : t('The server answered with error {status}.', { status: r.status }));
    e.status = r.status;
    e.data = data;
    throw e;
  }
  return data;
}

export const api = {
  config: () => req('GET', '/api/config'),
  me: () => req('GET', '/api/me'),
  join: (name, passphrase) => req('POST', '/api/session', { name, passphrase }),
  rename: (name) => req('POST', '/api/me', { name }),
  logout: () => req('POST', '/api/logout', {}),
  games: () => req('GET', '/api/games'),
  scores: () => req('GET', '/api/scores'),
  daily: () => req('GET', '/api/daily'),
  chat: (text) => req('POST', '/api/chat', { text }),
  presence: (game) => req('POST', '/api/presence', { game }),
  start: (id) => req('POST', `/api/games/${encodeURIComponent(id)}/start`, {}),
  played: (id) => req('POST', `/api/games/${encodeURIComponent(id)}/played`, {}),
  tried: (id) => req('POST', `/api/games/${encodeURIComponent(id)}/tried`, {}),
  lock: () => req('GET', '/api/childlock'),
  lockCheck: (pin, game) => req('POST', '/api/childlock/check', { pin, game: game || '' }),
  lockChange: (change) => req('POST', '/api/childlock', change),
};
