// What the UI's modules expect of a browser, as far as the tests need it.
export function storage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    keys: () => [...m.keys()],
  };
}
globalThis.localStorage = storage();
globalThis.sessionStorage = storage();
globalThis.document = { documentElement: {} };
const sv = JSON.parse((await import('node:fs')).readFileSync(new URL('../i18n/sv.json', import.meta.url), 'utf8'));
globalThis.fetch = async () => ({ ok: true, json: async () => sv });
export const catalog = JSON.parse((await import('node:fs')).readFileSync(new URL('../../configs/arcade.json', import.meta.url), 'utf8')).games;
