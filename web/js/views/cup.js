// The Arcade Cup tab: cup night, the game of the day and the stamp card.
import { html, useEffect, useRef, useState } from '../lib.js';
import { state, set, gameById } from '../store.js';
import { fmt, ago, prettyDetail } from '../util.js';
import { t, tp, th, N_, locale } from '../i18n.js';
import { sfx } from '../sfx.js';
import { moveFocus } from '../nav.js';
import { isHidden } from '../library.js';
import { isLocked } from '../childlock.js';
import { sortGames } from '../criteria.js';
import { Cover } from './games.js';
import { badges, triedGames, stampCup } from '../stamps.js';
import {
  PLAYERS, GAMES, LEVELS, NAME_MAX, POINTS, cleanPlayer, newCup, nextTurn, finished, withTurn, undoTurn, results, standings, draw, setCup, gone,
} from '../cup.js';

const MEDAL = ['🥇', '🥈', '🥉'];
const LEVEL = { '': N_('As you like'), easy: N_('Easy'), normal: N_('Normal'), hard: N_('Hard') };
const title = (id) => (gameById(id) || { title: id }).title;

// navCup steers the tab with the arrow keys or a gamepad.
export function navCup(b, repeat) {
  const root = document.getElementById('cup');
  if (!root) return false;
  if (moveFocus(root, b)) { sfx.move(); return true; }
  if (b === 'a' || b === 'start') {
    const el = document.activeElement;
    if (!repeat && root.contains(el)) el.click();
    return true;
  }
  return false;
}

// --- cup night: setting it up ----------------------------------------------------

// Games a cup can have: the launcher must hear about their scores.
const cupGames = () => sortGames(state.games.filter((g) => g.reportsScore && g.state !== 'failed' && !isHidden(g.id)), 'az');

function Setup({ last }) {
  const pool = cupGames();
  const offered = (ids) => ids.filter((id) => pool.some((g) => g.id === id));
  const [players, setPlayers] = useState(() => {
    if (last) return last.players;
    const me = state.players.find((p) => p.id === state.player);
    return me ? [{ name: me.name, pid: me.id }] : [];
  });
  const [games, setGames] = useState(() => offered(last ? last.games : []));
  const [size, setSize] = useState(last ? last.games.length : GAMES[0]);
  const [level, setLevel] = useState(last ? last.level : 'normal');
  const [name, setName] = useState('');
  const [all, setAll] = useState(false);
  const taken = (n) => players.some((p) => p.name.toLowerCase() === n.toLowerCase());
  const full = players.length >= PLAYERS[1];
  // locked games ask for their PIN and long ones take all evening: only by
  // choice, not by the draw
  const drawable = pool.filter((g) => !isLocked(g.id) && !g.longRun).map((g) => g.id);

  function add(e) {
    e.preventDefault();
    const n = cleanPlayer(name);
    if (!n || full || taken(n)) return;
    const saved = state.players.find((p) => p.name.toLowerCase() === n.toLowerCase());
    setPlayers([...players, { name: saved ? saved.name : n, pid: saved ? saved.id : '' }]);
    setName('');
    sfx.select();
  }
  const toggle = (id) => {
    sfx.move();
    setGames(games.includes(id) ? games.filter((x) => x !== id) : games.length < size ? [...games, id] : games);
  };
  const resize = (n) => { sfx.move(); setSize(n); setGames(games.slice(0, n)); };
  const missing = size - games.length;
  const ready = players.length >= PLAYERS[0] && missing === 0;
  const start = () => {
    const cup = newCup({ players, games, level, lowWins: state.games.filter((g) => g.lowWins).map((g) => g.id) });
    if (cup) { sfx.coin(); setCup(cup); }
  };

  return html`
    <div class="cup-setup">
      <p class="small">${t('A few people, one screen. Everybody plays each game once, and the placement in every game gives points: 10, 7, 5, 4, 3, 2, 1.')}</p>
      <h3>${t('Who is in?')} <small>${t('{min} to {max} players', { min: PLAYERS[0], max: PLAYERS[1] })}</small></h3>
      <div class="fchips">
        ${players.map((p) => html`<button class="fchip on" key=${p.name} title=${t('Remove {name}', { name: p.name })} aria-label=${t('Remove {name}', { name: p.name })}
          onClick=${() => { sfx.back(); setPlayers(players.filter((x) => x !== p)); }}>${p.name} ✕</button>`)}
        ${!full && state.players.filter((p) => !taken(p.name)).map((p) => html`<button class="fchip" key=${p.id}
          onClick=${() => { sfx.select(); setPlayers([...players, { name: p.name, pid: p.id }]); }}>＋ ${p.name}</button>`)}
      </div>
      ${!full && html`
        <form class="row cup-add" onSubmit=${add}>
          <input value=${name} maxlength=${NAME_MAX} placeholder=${t('Name')} aria-label=${t('Name of a player')} spellcheck="false" autocomplete="off" onInput=${(e) => setName(e.target.value)} />
          <button class="btn small" disabled=${!cleanPlayer(name) || taken(cleanPlayer(name))}>${t('Add')}</button>
        </form>`}

      <h3>${t('Games')}</h3>
      <div class="row">
        ${[3, 4, 5].map((n) => html`<button class=${'fchip' + (size === n ? ' on' : '')} aria-pressed=${size === n} onClick=${() => resize(n)}>${tp(n, '{n} game', '{n} games')}</button>`)}
        <button class="btn small" disabled=${!drawable.length} onClick=${() => { sfx.select(); setGames(draw(drawable, size)); }}>🎲 ${t('Draw games')}</button>
        <button class=${'btn small ghost' + (all ? ' active' : '')} aria-expanded=${all} onClick=${() => { sfx.move(); setAll(!all); }}>${t('Choose games')}</button>
      </div>
      ${games.length > 0 && html`
        <div class="cup-games">
          ${games.map((id) => gameById(id)).filter(Boolean).map((g) => html`
            <button class="cup-game" key=${g.id} title=${t('Remove {name}', { name: g.title })} aria-label=${t('Remove {name}', { name: g.title })} onClick=${() => toggle(g.id)}>
              <${Cover} game=${g} /><span>${isLocked(g.id) ? '🔒 ' : ''}${g.title} ✕</span>
            </button>`)}
        </div>`}
      ${all && html`<div class="fchips cup-all">
        ${pool.map((g) => html`<button class=${'fchip' + (games.includes(g.id) ? ' on' : '')} key=${g.id} aria-pressed=${games.includes(g.id)}
          disabled=${!games.includes(g.id) && games.length >= size} onClick=${() => toggle(g.id)}>${isLocked(g.id) ? '🔒 ' : ''}${g.longRun ? '⏳ ' : ''}${g.title}</button>`)}
      </div>
      ${pool.some((g) => g.longRun) && html`<p class="small">${t('⏳ One score is a whole campaign: that takes a long time.')}</p>`}`}

      <h3>${t('Difficulty')} <small>${t('Agree on one, and choose it in every game that has it.')}</small></h3>
      <div class="fchips">
        ${LEVELS.map((l) => html`<button class=${'fchip' + (level === l ? ' on' : '')} aria-pressed=${level === l} onClick=${() => { sfx.move(); setLevel(l); }}>${t(LEVEL[l])}</button>`)}
      </div>

      <div class="row cup-go">
        <button class="btn play" disabled=${!ready} onClick=${start}>🏆 ${t('Start the cup')}</button>
        ${!ready && html`<span class="small">${players.length < PLAYERS[0] ? t('Add at least two players.') : tp(missing, 'Choose {n} more game.', 'Choose {n} more games.')}</span>`}
      </div>
    </div>`;
}

// --- cup night: playing -------------------------------------------------------------

function CupTable({ cup }) {
  const res = results(cup);
  return html`
    <div class="cup-scroll">
      <table class="cup-table">
        <thead><tr><th></th><th>${t('Player')}</th>
          ${cup.games.map((id, i) => html`<th key=${id} class=${res[i].done ? 'done' : ''}>${title(id)}</th>`)}
          <th>${t('Points')}</th></tr></thead>
        <tbody>
          ${standings(cup).map((r) => html`
            <tr key=${r.player}>
              <td class="cup-rank">${res[0].done ? (MEDAL[r.rank - 1] || r.rank) : ''}</td>
              <th scope="row">${r.name}</th>
              ${r.games.map((g) => html`<td>${!g ? '' : html`
                <b>${g.score === null ? '–' : fmt(g.score)}</b>
                ${g.points !== null && html`<small>${g.rank && g.rank <= 3 ? MEDAL[g.rank - 1] + ' ' : ''}${t('+{n} p', { n: g.points })}</small>`}`}</td>`)}
              <td class="cup-sum">${r.points}</td>
            </tr>`)}
        </tbody>
      </table>
    </div>`;
}

const number = (s) => {
  const v = String(s).replace(/[\s.,’']/g, '');
  return /^-?\d{1,15}$/.test(v) ? Number(v) : NaN;
};

// Confirm: a turn is over; its score as the game reported it, or by hand.
function Confirm({ cup, turn, reported, onDone }) {
  const [v, setV] = useState(reported === null ? '' : String(reported));
  const go = useRef();
  useEffect(() => { if (go.current) go.current.focus(); }, []);
  const bad = v.trim() !== '' && isNaN(number(v));
  const save = (score) => { sfx.select(); onDone(score); };
  return html`
    <form class="cup-turn" onSubmit=${(e) => { e.preventDefault(); if (!bad && v.trim()) save(number(v)); }}>
      <h3>${t('{name} played {game}', { name: cup.players[turn.player].name, game: title(turn.game) })}</h3>
      <p class="small">${reported === null ? t('The game reported no score. Type it in if there was one, or play again.') : t('This is the score the game reported. Correct it if it is wrong.')}</p>
      <div class="row">
        <input class="cup-score" inputmode="numeric" maxlength="20" value=${v} aria-label=${t('Score')} placeholder=${t('Score')} onInput=${(e) => setV(e.target.value)} />
        <button class="btn" ref=${reported === null ? null : go} disabled=${bad || !v.trim()}>${t('Save the score')}</button>
      </div>
      <div class="row">
        <button type="button" class="btn small ghost" ref=${reported === null ? go : null} onClick=${() => { sfx.back(); set({ cupPending: null }); }}>↺ ${t('Play again')}</button>
        <button type="button" class="btn small ghost" onClick=${() => save(null)}>${t('No score')}</button>
      </div>
    </form>`;
}

function Playing({ cup, onPlay }) {
  const turn = nextTurn(cup);
  const g = gameById(turn.game);
  const who = cup.players[turn.player].name;
  const [quit, setQuit] = useState(false);
  const go = useRef();
  const n = cup.turns.length;
  useEffect(() => { if (go.current) go.current.focus(); }, [n, !!state.cupPending]);
  const done = (score) => {
    const next = withTurn(cup, score);
    set({ cupPending: null });
    if (finished(next)) finish(next);
    else setCup(next);
  };
  return html`
    <div class="cup-play">
      <p class="small">${t('Game {n} of {of}', { n: turn.round + 1, of: cup.games.length })} · ${t('turn {n} of {of}', { n: (n % cup.players.length) + 1, of: cup.players.length })}</p>
      ${state.cupPending ? html`<${Confirm} cup=${cup} turn=${turn} reported=${state.cupPending.score} onDone=${done} />` : html`
        <div class="cup-turn next" style=${{ '--accent': g.color }}>
          <${Cover} game=${g} />
          <div>
            <h3>${t('{name}, it is your turn', { name: who })}</h3>
            <p class="cup-title">${g.title}</p>
            <p class="small">${t('One round.')} ${t('If the game asks for a name at the end, save it: that is how the score gets here.')} ${cup.level ? t('Difficulty: {level}', { level: t(LEVEL[cup.level]) }) + '.' : ''} ${g.lowWins ? t('The lowest score wins.') : t('The highest score wins.')}</p>
            <div class="row">
              <button class="btn play" ref=${go} onClick=${() => onPlay(g, { ...turn, name: who, pid: cup.players[turn.player].pid, best: null })}>${t('Play')}</button>
              <button class="btn small ghost" onClick=${() => { sfx.move(); set({ cupPending: { score: null } }); }}>${t('Type in a score')}</button>
            </div>
          </div>
        </div>`}
      <${CupTable} cup=${cup} />
      <div class="row">
        ${n > 0 && !state.cupPending && html`<button class="btn small ghost" onClick=${() => { sfx.back(); setCup(undoTurn(cup)); }}>↶ ${t('Undo the last turn')}</button>`}
        <button class=${'btn small ' + (quit ? 'danger' : 'ghost')} onBlur=${() => setQuit(false)} onClick=${() => { if (!quit) { setQuit(true); return; } sfx.back(); set({ cupPending: null }); setCup(null); }}>
          ${quit ? t('End it without a winner?') : t('End the cup')}</button>
      </div>
    </div>`;
}

// finish puts the cup on the stamp cards of the saved players in it. With
// everybody at zero points nobody has won.
function finish(cup) {
  setCup({ ...cup, counted: true });
  standings(cup).forEach((r) => { if (r.pid && state.players.some((p) => p.id === r.pid)) stampCup(r.pid, r.rank === 1 && r.points > 0); });
  sfx.victory();
}

function Confetti() {
  if (!state.settings.motion) return null;
  return html`<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => html`<i key=${i} class=${'c' + (i % 5)}
    style=${{ left: (i * 37) % 100 + '%', animationDelay: ((i * 13) % 20) / 10 + 's', animationDuration: 2.6 + ((i * 7) % 16) / 10 + 's' }}></i>`)}</div>`;
}

function Finished({ cup, onAgain }) {
  const rows = standings(cup);
  const go = useRef();
  useEffect(() => { if (go.current) go.current.focus({ preventScroll: true }); }, []);
  const winners = rows.filter((r) => r.rank === 1 && r.points > 0).map((r) => r.name);
  const names = winners.length > 1 ? new Intl.ListFormat(locale()).format(winners) : winners[0];
  return html`
    <div class="cup-done">
      <${Confetti} />
      <h2 role="status">${winners.length ? tp(winners.length, '{name} wins the cup!', '{name} share the cup!', { name: names }) : t('Nobody scored. The cup stays on the shelf.')}</h2>
      <div class="podium">
        ${[1, 0, 2].map((i) => rows[i] && html`
          <div class=${'step s' + Math.min(3, rows[i].rank)} key=${i}>
            <div class="medal">${MEDAL[rows[i].rank - 1]}</div>
            <div class="pname">${rows[i].name}</div>
            <div class="small">${tp(rows[i].points, '{n} point', '{n} points')}</div>
            <div class="block">${rows[i].rank}</div>
          </div>`)}
      </div>
      <${CupTable} cup=${cup} />
      <div class="row">
        <button class="btn" ref=${go} onClick=${() => onAgain(cup)}>${t('New cup, same players')}</button>
        <button class="btn ghost" onClick=${() => onAgain(null)}>${t('Close')}</button>
      </div>
    </div>`;
}

function CupNight({ onPlay }) {
  const cup = state.cup;
  const [last, setLast] = useState(null);
  const again = (c) => { sfx.select(); setLast(c && { ...c, games: [], size: c.games.length }); setCup(null); };
  let body;
  if (!cup) body = html`<${Setup} key=${last ? 'again' : 'new'} last=${last} />`;
  else if (finished(cup)) body = html`<${Finished} cup=${cup} onAgain=${again} />`;
  else if (gone(cup)) body = html`<p>${t('A game of this cup is no longer in the arcade.')}</p><button class="btn" onClick=${() => setCup(null)}>${t('End the cup')}</button>`;
  else body = html`<${Playing} cup=${cup} onPlay=${onPlay} />`;
  return html`<div class="panel wide cup-night"><h2>🏆 ${t('Cup night')}</h2>${body}</div>`;
}

// --- game of the day ------------------------------------------------------------------

export const dailyGame = () => (state.daily && state.daily.today && gameById(state.daily.today.game)) || null;

function GameOfTheDay({ onPlay }) {
  const d = state.daily, g = dailyGame();
  if (!g) return null;
  const y = d.yesterday && d.yesterday.entries.length > 0 && d.yesterday;
  const next = new Date(d.next).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  return html`
    <div class="panel wide daily" style=${{ '--accent': g.color }}>
      <h2>📅 ${t('Game of the day')}</h2>
      <div class="cup-turn next">
        <${Cover} game=${g} />
        <div>
          <p class="cup-title">${g.title}</p>
          ${d.today.difficulty && html`<p>${th('Difficulty: {level}', { level: html`<b>${prettyDetail(d.today.difficulty)}</b>` })}</p>`}
          <button class="btn" onClick=${() => onPlay(g)}>${t('Play')}</button>
        </div>
      </div>
      <p class="small">${d.today.difficulty ? t('Everybody plays the same game. Choose this difficulty in the game: only those scores count.') : t('Everybody plays the same game.')} ${t('A new game and an empty table at {time}.', { time: next })}</p>
      ${d.today.entries.length === 0 ? html`<p>${t('No scores today. Be the first!')}</p>` : html`
        <ol class="day-table">
          ${d.today.entries.map((e, i) => html`<li key=${e.name}><span class="rank">${MEDAL[i] || i + 1}</span><span>${e.name}</span><b>${fmt(e.score)}</b><small>${ago(e.time)}</small></li>`)}
        </ol>`}
      ${y && html`<p class="small">${t('Yesterday {name} won {game} with {score}.', { name: y.entries[0].name, game: title(y.game), score: fmt(y.entries[0].score) })}</p>`}
    </div>`;
}

// --- stamp card -------------------------------------------------------------------------

function StampCard() {
  const s = state.settings.stamps;
  const tried = triedGames(s).length;
  const list = sortGames(state.games, 'az');
  const p = state.players.find((x) => x.id === state.player);
  const go = (g) => { sfx.select(); set({ view: 'games', selectedId: g.id, filter: { q: g.title, cats: [], crit: [] }, filterOpen: false }); };
  return html`
    <div class="panel wide stamps">
      <h2>🎟️ ${p ? t('Stamp card: {name}', { name: p.name }) : t('Stamp card')} <span class="count">${tried} / ${list.length}</span></h2>
      <p class="small">${t('A stamp for every game you have tried: play for half a minute or finish a round.')}${p ? '' : ' ' + t('Every saved player has a card of their own.')}</p>
      <ul class="badges">
        ${badges(s).map((b) => html`<li key=${b.id} class=${b.got ? 'got' : ''}>
          <span class="b-icon" aria-hidden="true">${b.icon}</span><span><b>${t(b.label)}</b><small>${t(b.hint)}</small></span>
          <span class="b-n">${b.got ? '✓' : `${b.n}/${b.of}`}</span></li>`)}
      </ul>
      <div class="stamp-grid">
        ${list.map((g) => {
          const date = s.tried[g.id];
          const when = date ? t('{game}: tried {date}', { game: g.title, date: new Date(date + 'T00:00:00').toLocaleDateString(locale()) }) : t('{game}: not tried yet', { game: g.title });
          return html`<button key=${g.id} class=${'stamp' + (date ? ' got' : '')} style=${{ '--accent': g.color }} title=${when} aria-label=${when} onClick=${() => go(g)}>
            <${Cover} game=${g} /><span>${g.title}</span></button>`;
        })}
      </div>
    </div>`;
}

export function CupTab({ onPlay }) {
  return html`
    <section class="settings cup" id="cup">
      <h1>${t('Arcade Cup')}</h1>
      <div class="set-grid">
        <${CupNight} onPlay=${onPlay} />
        <${GameOfTheDay} onPlay=${onPlay} />
        <${StampCard} />
      </div>
    </section>`;
}
