// The looks of the launcher. Each theme is a set of CSS rules
// (css/themes.css, html[data-theme="<id>"]) and a background scene (bg.js).
// The ids must match config.Themes on the server.
export const THEMES = [
  { id: 'original', label: 'Original', group: 'Classic', hint: 'Synthwave sunset over a neon grid', color: '#0b0520' },
  { id: 'retro70', label: '70s computer', group: 'Retro computers', hint: 'Amber terminal, wood panels and blinking mainframes', color: '#1c1008' },
  { id: 'retro80', label: '80s computer', group: 'Retro computers', hint: '8-bit home computer, raster bars and a blinking cursor', color: '#2b2b9e' },
  { id: 'retro90', label: '90s computer', group: 'Retro computers', hint: 'Grey windows on a teal desktop', color: '#008080' },
  { id: 'arcade1', label: 'Arcade hall #1', group: 'Arcade halls', hint: 'Blacklight carpet and a row of glowing cabinets', color: '#0a0014' },
  { id: 'arcade2', label: 'Arcade hall #2', group: 'Arcade halls', hint: 'Neon signs on a brick wall, rain on the street', color: '#140606' },
  { id: 'steampunk1', label: 'Steampunk #1', group: 'Steampunk', hint: 'Brass gears, pipes and gauges in the workshop', color: '#1a0f07' },
  { id: 'steampunk2', label: 'Steampunk #2', group: 'Steampunk', hint: 'Airships over a smoky city at dusk', color: '#0e1c1a' },
  { id: 'scifi1', label: 'Sci-fi #1', group: 'Futuristic', hint: 'Holographic HUD on a hex grid', color: '#020814' },
  { id: 'scifi2', label: 'Sci-fi #2', group: 'Futuristic', hint: 'Orbital station above a ringed planet', color: '#05070b' },
  { id: 'scifi3', label: 'Sci-fi #3', group: 'Futuristic', hint: 'Hyperspace jump through a violet star tunnel', color: '#04030c' },
  { id: 'cyberpunk1', label: 'Cyberpunk #1', group: 'Cyberpunk', hint: 'Rainy neon megacity, holo ads and flying cars', color: '#0a0410' },
  { id: 'cyberpunk2', label: 'Cyberpunk #2', group: 'Cyberpunk', hint: 'Jacked in: a wireframe data city in cyberspace', color: '#010806' },
  { id: 'pcb1', label: 'Circuit board #1', group: 'Circuit boards', hint: 'Green board, copper traces and signal pulses', color: '#06381c' },
  { id: 'pcb2', label: 'Circuit board #2', group: 'Circuit boards', hint: 'Matte black board, gold traces and RGB lights', color: '#08080a' },
  { id: 'flipper60', label: '60s flipper hall', group: 'Flipper halls', hint: 'Wood panels, score reels and a checkered floor', color: '#1f2a2a' },
  { id: 'flipper70', label: '70s flipper & arcade hall', group: 'Flipper halls', hint: 'Orange stripes, a mirror ball and the first video games', color: '#1a0d05' },
  { id: 'flipper80', label: '80s flipper & arcade hall', group: 'Flipper halls', hint: 'Memphis shapes, neon tubes and segment displays', color: '#07040c' },
  { id: 'park1', label: 'Amusement park #1', group: 'Amusement parks', hint: 'A sunny day: Ferris wheel, roller coaster and balloons', color: '#4aa8f0' },
  { id: 'park2', label: 'Amusement park #2', group: 'Amusement parks', hint: 'The park at night: bulbs, a carousel and fireworks', color: '#0e0824' },
  { id: 'park3', label: 'Amusement park #3', group: 'Amusement parks', hint: 'A seaside pier at sunset with a helter-skelter', color: '#2a2a5a' },
  { id: 'room1', label: "Boy's room #1", group: "Boy's rooms", hint: 'Posters, a toy shelf and a train on the floor', color: '#7ec3ef' },
  { id: 'room2', label: "Boy's room #2", group: "Boy's rooms", hint: 'Night: star projector, glow stars and a lava lamp', color: '#0a1030' },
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
