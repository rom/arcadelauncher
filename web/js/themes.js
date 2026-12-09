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
