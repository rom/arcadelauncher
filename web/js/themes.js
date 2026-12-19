import { N_ } from './i18n.js';

// The looks of the launcher. Each theme is a set of CSS rules
// (css/themes.css, html[data-theme="<id>"]) and a background scene (bg.js).
// The ids must match config.Themes on the server.
export const THEMES = [
  { id: 'original', label: N_('Original'), group: N_('Classic'), hint: N_('Synthwave sunset over a neon grid'), color: '#0b0520' },
  { id: 'retro70', label: N_('70s computer'), group: N_('Retro computers'), hint: N_('Amber terminal, wood panels and blinking mainframes'), color: '#1c1008' },
  { id: 'retro80', label: N_('80s computer'), group: N_('Retro computers'), hint: N_('8-bit home computer, raster bars and a blinking cursor'), color: '#2b2b9e' },
  { id: 'retro90', label: N_('90s computer'), group: N_('Retro computers'), hint: N_('Grey windows on a teal desktop'), color: '#008080' },
  { id: 'arcade1', label: N_('Arcade hall #1'), group: N_('Arcade halls'), hint: N_('Blacklight carpet and a row of glowing cabinets'), color: '#0a0014' },
  { id: 'arcade2', label: N_('Arcade hall #2'), group: N_('Arcade halls'), hint: N_('Neon signs on a brick wall, rain on the street'), color: '#140606' },
  { id: 'steampunk1', label: N_('Steampunk #1'), group: N_('Steampunk'), hint: N_('Brass gears, pipes and gauges in the workshop'), color: '#1a0f07' },
  { id: 'steampunk2', label: N_('Steampunk #2'), group: N_('Steampunk'), hint: N_('Airships over a smoky city at dusk'), color: '#0e1c1a' },
  { id: 'scifi1', label: N_('Sci-fi #1'), group: N_('Futuristic'), hint: N_('Holographic HUD on a hex grid'), color: '#020814' },
  { id: 'scifi2', label: N_('Sci-fi #2'), group: N_('Futuristic'), hint: N_('Orbital station above a ringed planet'), color: '#05070b' },
  { id: 'scifi3', label: N_('Sci-fi #3'), group: N_('Futuristic'), hint: N_('Hyperspace jump through a violet star tunnel'), color: '#04030c' },
  { id: 'cyberpunk1', label: N_('Cyberpunk #1'), group: N_('Cyberpunk'), hint: N_('Rainy neon megacity, holo ads and flying cars'), color: '#0a0410' },
  { id: 'cyberpunk2', label: N_('Cyberpunk #2'), group: N_('Cyberpunk'), hint: N_('Jacked in: a wireframe data city in cyberspace'), color: '#010806' },
  { id: 'pcb1', label: N_('Circuit board #1'), group: N_('Circuit boards'), hint: N_('Green board, copper traces and signal pulses'), color: '#06381c' },
  { id: 'pcb2', label: N_('Circuit board #2'), group: N_('Circuit boards'), hint: N_('Matte black board, gold traces and RGB lights'), color: '#08080a' },
  { id: 'flipper60', label: N_('60s flipper hall'), group: N_('Flipper halls'), hint: N_('Wood panels, score reels and a checkered floor'), color: '#1f2a2a' },
  { id: 'flipper70', label: N_('70s flipper & arcade hall'), group: N_('Flipper halls'), hint: N_('Orange stripes, a mirror ball and the first video games'), color: '#1a0d05' },
  { id: 'flipper80', label: N_('80s flipper & arcade hall'), group: N_('Flipper halls'), hint: N_('Memphis shapes, neon tubes and segment displays'), color: '#07040c' },
  { id: 'park1', label: N_('Amusement park #1'), group: N_('Amusement parks'), hint: N_('A sunny day: Ferris wheel, roller coaster and balloons'), color: '#4aa8f0' },
  { id: 'park2', label: N_('Amusement park #2'), group: N_('Amusement parks'), hint: N_('The park at night: bulbs, a carousel and fireworks'), color: '#0e0824' },
  { id: 'park3', label: N_('Amusement park #3'), group: N_('Amusement parks'), hint: N_('A seaside pier at sunset with a helter-skelter'), color: '#2a2a5a' },
  { id: 'room1', label: N_('Boy\'s room #1'), group: N_('Boy\'s rooms'), hint: N_('Posters, a toy shelf and a train on the floor'), color: '#7ec3ef' },
  { id: 'room2', label: N_('Boy\'s room #2'), group: N_('Boy\'s rooms'), hint: N_('Night: star projector, glow stars and a lava lamp'), color: '#0a1030' },
];

export function themeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

// The theme in use: the player's choice, else the arcade's default.
export function activeTheme(settings, config) {
  return themeById((settings && settings.theme) || (config && config.theme) || 'original');
}

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme.id === 'original') delete root.dataset.theme;
  else root.dataset.theme = theme.id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme.color);
}
