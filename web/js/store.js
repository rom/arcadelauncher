// A tiny global store: components subscribe with useStore() and re-render
// on every change. The app's state is small, so this is plenty.
import { useEffect, useReducer } from './lib.js';

export const state = {
  config: null,
  me: null,
  games: [],
  online: [],
  chat: [],
  scores: null,
  daily: null, // the game of the day: {today, yesterday, next}
  cup: null, // the cup being played (see cup.js)
  turn: null, // whose turn is being played: {game, player, name, pid, best}
  cupPending: null, // {score} while a finished turn waits to be confirmed
  view: 'games', // games | cup | fame | settings | help | play
  players: [], // the saved players of this browser (see players.js)
  player: '', // the one in use, '' = playing without a player
  session: null, // the server's session while nobody is chosen yet
  filter: { q: '', cats: [], crit: [] }, // search and filters (see criteria.js)
  filterOpen: false, // the filter panel
  selectedId: '', // highlighted game in the lobby (see library.js)
  pin: null, // the PIN pad while it is open (see childlock.js)
  settingsUnlocked: false, // the master PIN was entered for this visit to Settings
  lock: { master: false, games: {} }, // the child lock (see childlock.js)
  lockToken: '', // settings token from the master PIN
  lang: 'en', // the UI language (see i18n.js)
  playing: null, // game object while a game is open
  connected: false,
  toasts: [],
  unread: 0,
  sidebar: true,
  boss: null, // {kind, seed} while boss mode hides the arcade
};

const subs = new Set();

export function set(patch) {
  Object.assign(state, typeof patch === 'function' ? patch(state) : patch);
  subs.forEach((f) => f());
}

export function useStore() {
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    subs.add(force);
    force(); // catch up on any change made between render and subscribe
    return () => subs.delete(force);
  }, []);
  return state;
}

let toastId = 0;
export function toast(text, kind = 'info', ms = 4200) {
  const id = ++toastId;
  set((s) => ({ toasts: [...s.toasts, { id, text, kind }].slice(-4) }));
  setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), ms);
}

export function gameById(id) {
  return state.games.find((g) => g.id === id);
}
