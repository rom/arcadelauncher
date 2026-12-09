// Animated backgrounds, one scene per theme (themes.js). Everything is drawn
// procedurally on one canvas: no image files. Pauses when the tab is hidden
// or while a game is running.
export function startBackground(canvas, getAccent, getTheme) {
  const c = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, raf = 0, running = true;
  const t0 = performance.now();
  let sceneId = '', scene = null;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function frame(now) {
    if (!running) return;
    const id = getTheme ? getTheme() : 'original';
    if (id !== sceneId || !scene) {
      sceneId = id;
      scene = (SCENES[id] || SCENES.original)();
    }
    const t = (now - t0) / 1000;
    c.save();
    scene.draw(c, w, h, t, getAccent() || '#ff4fd8');
    c.restore();
    raf = requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);
  return {
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    still() { cancelAnimationFrame(raf); running = true; frame(performance.now()); cancelAnimationFrame(raf); running = false; },
  };
}

// --- helpers -----------------------------------------------------------------

export function hexA(hex, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return `rgba(255,79,216,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

// Small seeded generator, so a scene looks the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function vgrad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

function vignette(c, w, h, a = 0.6) {
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function stars(n, seed, maxY = 1) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: r(), y: r() * maxY, z: r(), tw: r() * Math.PI * 2 }));
}

// --- scenes ------------------------------------------------------------------

const SCENES = {
  // Star field, a glowing horizon sun and a perspective neon grid.
  original() {
    const st = Array.from({ length: 260 }, () => ({
      x: Math.random(), y: Math.random() * 0.62, z: Math.random(), tw: Math.random() * Math.PI * 2,
    }));
    return {
      draw(c, w, h, t, accent) {
        const hz = h * 0.64;
        c.fillStyle = vgrad(c, 0, hz, [[0, '#05030f'], [0.6, '#120630'], [1, '#2a0a45']]);
        c.fillRect(0, 0, w, h);
        for (const s of st) {
          const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + s.z) + s.tw));
          c.fillStyle = `rgba(235,225,255,${a * (0.35 + s.z * 0.65)})`;
          const r = 0.4 + s.z * 1.2;
          c.fillRect(s.x * w, s.y * h, r, r);
        }
        const sr = Math.min(w, h) * 0.2;
        const sx = w * 0.5, sy = hz - sr * 0.35;
        const glow = c.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.6);
        glow.addColorStop(0, hexA(accent, 0.35));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = glow;
        c.fillRect(0, 0, w, hz + 2);
        c.save();
        c.beginPath();
        c.arc(sx, sy, sr, 0, Math.PI * 2);
        c.clip();
        c.fillStyle = vgrad(c, sy - sr, sy + sr, [[0, '#ffe66b'], [0.55, '#ff6b9a'], [1, accent]]);
        c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
        c.fillStyle = '#1a0533';
        for (let i = 0; i < 7; i++) {
          const y = sy + sr * (0.05 + i * 0.14) + ((t * 6) % (sr * 0.14));
          c.fillRect(sx - sr, y, sr * 2, 2 + i * 1.6);
        }
        c.restore();
        c.fillStyle = vgrad(c, hz, h, [[0, '#16042c'], [1, '#030108']]);
        c.fillRect(0, hz, w, h - hz);
        c.strokeStyle = hexA(accent, 0.55);
        c.lineWidth = 1.2;
        c.shadowColor = accent;
        c.shadowBlur = 8;
        c.beginPath();
        const vx = w / 2;
        for (let i = -24; i <= 24; i++) {
          c.moveTo(vx + i * 6, hz);
          c.lineTo(vx + i * w * 0.12, h);
        }
        const speed = (t * 0.35) % 1;
        for (let i = 0; i < 18; i++) {
          const p = (i + speed) / 18;
          const y = hz + (h - hz) * p * p;
          c.moveTo(0, y);
          c.lineTo(w, y);
        }
        c.stroke();
        c.shadowBlur = 0;
        c.fillStyle = hexA(accent, 0.9);
        c.fillRect(0, hz - 1, w, 2);
      },
    };
  },

  // 1970s computer room: wood panelling, swooping stripes and a row of
  // mainframe cabinets with blinking lamps and turning tape reels.
  retro70() {
    const r = rng(70);
    const lamps = Array.from({ length: 400 }, () => ({ p: r() * 6, f: 0.3 + r() * 1.5, c: r() }));
    const stripes = ['#f2b33d', '#e2812c', '#c8501f', '#8f2f17', '#5a1d0e'];
    return {
      draw(c, w, h, t) {
        c.fillStyle = vgrad(c, 0, h, [[0, '#24140a'], [1, '#120a05']]);
        c.fillRect(0, 0, w, h);
        const pw = 90;
        for (let x = 0, i = 0; x < w; x += pw, i++) {
          c.fillStyle = i % 2 ? 'rgba(255,190,120,.035)' : 'rgba(0,0,0,.12)';
          c.fillRect(x, 0, pw, h);
          c.fillStyle = 'rgba(0,0,0,.35)';
          c.fillRect(x, 0, 2, h);
        }
        // swooping stripes
        const band = Math.max(16, h * 0.032);
        c.lineWidth = band;
        c.lineCap = 'butt';
        stripes.forEach((col, i) => {
          const y = h * 0.16 + i * band;
          const x0 = w * 0.62 + i * band;
          c.strokeStyle = col;
          c.beginPath();
          c.moveTo(-20, y);
          c.lineTo(x0 - h * 0.12, y);
          c.quadraticCurveTo(x0, y, x0, y + h * 0.12);
          c.lineTo(x0, h * 0.56);
          c.stroke();
        });
        // mainframes along the floor
        const top = h * 0.56, cw = Math.max(110, w / 9), ch = h * 0.3;
        c.fillStyle = '#0b0603';
        c.fillRect(0, top + ch, w, h);
        for (let x = 0, k = 0; x < w; x += cw, k++) {
          c.fillStyle = vgrad(c, top, top + ch, [[0, '#d9cfbd'], [1, '#a89c86']]);
          c.fillRect(x + 6, top, cw - 12, ch);
          c.fillStyle = '#3a2a1a';
          c.fillRect(x + 12, top + 10, cw - 24, ch * 0.42);
          if (k % 3 === 1) {
            for (const dx of [0.3, 0.7]) {
              const rx = x + cw * dx, ry = top + 10 + ch * 0.21, rr = Math.min(cw * 0.16, ch * 0.17);
              c.fillStyle = '#c8c0b0'; c.beginPath(); c.arc(rx, ry, rr, 0, 7); c.fill();
              c.fillStyle = '#2a1d12'; c.beginPath(); c.arc(rx, ry, rr * 0.7, 0, 7); c.fill();
              c.strokeStyle = '#c8c0b0'; c.lineWidth = 2;
              for (let s = 0; s < 3; s++) {
                const a = t * (dx < 0.5 ? 1.3 : -0.9) + s * 2.09;
                c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.cos(a) * rr * 0.7, ry + Math.sin(a) * rr * 0.7); c.stroke();
              }
            }
          } else {
            const cols = 8, rows = 6;
            const gx = (cw - 36) / (cols - 1), gy = (ch * 0.42 - 20) / (rows - 1);
            for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
              const L = lamps[(k * 48 + i * cols + j) % lamps.length];
              const on = Math.sin(t * L.f * 3 + L.p) > 0.2;
              c.fillStyle = on ? (L.c < 0.6 ? '#ffb340' : L.c < 0.85 ? '#ff5a2a' : '#9cff6a') : '#4a3826';
              c.fillRect(x + 18 + j * gx - 2, top + 20 + i * gy - 2, 4, 4);
            }
          }
          c.fillStyle = '#6b5a44';
          for (let s = 0; s < 6; s++) c.fillRect(x + 16 + s * (cw - 32) / 6, top + ch * 0.72, 5, 10);
        }
        // amber scanlines
        c.fillStyle = 'rgba(255,170,60,.05)';
        for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
        vignette(c, w, h, 0.65);
      },
    };
  },

  // 1980s 8-bit home computer: a blue screen in a lighter border, slow
  // raster bars, a pixel star field and a blinking block cursor.
  retro80() {
    const st = stars(90, 80);
    const bars = ['#ff5555', '#ffaa00', '#ffff55', '#55ff55', '#55ffff', '#5555ff', '#ff55ff'];
    return {
      draw(c, w, h, t) {
        const b = Math.round(Math.min(w, h) * 0.045);
        c.fillStyle = '#7b7bea';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#2b2b9e';
        c.fillRect(b, b, w - 2 * b, h - 2 * b);
        // raster bars in the border
        const bh = Math.max(6, Math.round(h / 90));
        c.save();
        c.beginPath();
        c.rect(0, 0, w, h);
        c.rect(b, b, w - 2 * b, h - 2 * b);
        c.clip('evenodd');
        bars.forEach((col, i) => {
          const y = (Math.sin(t * 0.7 + i * 0.35) * 0.5 + 0.5) * (h - bh * 3);
          for (let k = 0; k < 3; k++) {
            c.fillStyle = col;
            c.globalAlpha = k === 1 ? 0.95 : 0.5;
            c.fillRect(0, y + k * bh, w, bh);
          }
        });
        c.globalAlpha = 1;
        c.restore();
        // pixel stars scrolling left
        const px = Math.max(2, Math.round(Math.min(w, h) / 300));
        const iw = w - 2 * b;
        for (const s of st) {
          const x = b + (((s.x * iw - t * (12 + s.z * 60)) % iw) + iw) % iw;
          const y = b + s.y * (h - 2 * b) * 0.8;
          c.fillStyle = s.z > 0.66 ? '#ffffff' : s.z > 0.33 ? '#a5a5ff' : '#6c6cd8';
          c.fillRect(Math.round(x / px) * px, Math.round(y / px) * px, px, px);
        }
        // blocky mountains along the bottom
        c.fillStyle = '#1d1d74';
        const cell = px * 6;
        for (let x = b; x < w - b; x += cell) {
          const k = Math.floor((x - b) / cell);
          const mh = (Math.abs(Math.sin(k * 0.37)) * 0.6 + Math.abs(Math.sin(k * 0.11)) * 0.4) * h * 0.22;
          const y = Math.round((h - b - mh) / cell) * cell;
          c.fillRect(x, y, Math.min(cell, w - b - x), h - b - y);
        }
        // blinking cursor
        if (Math.floor(t * 1.6) % 2 === 0) {
          c.fillStyle = '#a5a5ff';
          c.fillRect(b + cell, h - b - cell * 2, cell, cell);
        }
        c.fillStyle = 'rgba(0,0,0,.12)';
        for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
      },
    };
  },

  // 1990s desktop: a teal backdrop with a dither pattern and bouncing
  // polygon "screen saver" lines.
  retro90() {
    const r = rng(90);
    const shapes = ['#00ffff', '#ffff00'].map((col) => ({
      pts: Array.from({ length: 4 }, () => ({ x: r(), y: r(), vx: (r() - 0.5) * 0.12, vy: (r() - 0.5) * 0.12 })),
      col, trail: [],
    }));
    let last = 0;
    let dither = null;
    return {
      draw(c, w, h, t) {
        if (!dither) {
          const d = document.createElement('canvas');
          d.width = d.height = 4;
          const dc = d.getContext('2d');
          dc.fillStyle = '#008080'; dc.fillRect(0, 0, 4, 4);
          dc.fillStyle = '#007676'; dc.fillRect(0, 0, 1, 1); dc.fillRect(2, 2, 1, 1);
          dither = c.createPattern(d, 'repeat');
        }
        c.fillStyle = dither;
        c.fillRect(0, 0, w, h);
        const dt = Math.min(0.1, Math.max(0, t - last));
        last = t;
        c.lineWidth = 1.5;
        for (const s of shapes) {
          for (const p of s.pts) {
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.x < 0 || p.x > 1) { p.vx *= -1; p.x = Math.min(1, Math.max(0, p.x)); }
            if (p.y < 0 || p.y > 1) { p.vy *= -1; p.y = Math.min(1, Math.max(0, p.y)); }
          }
          if (!s.trail.length || t - s.trail[s.trail.length - 1].t > 0.12 || t < s.trail[s.trail.length - 1].t) {
            s.trail.push({ t, pts: s.pts.map((p) => ({ x: p.x, y: p.y })) });
            if (s.trail.length > 12) s.trail.shift();
          }
          s.trail.forEach((f, i) => {
            c.strokeStyle = s.col;
            c.globalAlpha = ((i + 1) / s.trail.length) * 0.55;
            c.beginPath();
            f.pts.forEach((p, j) => (j ? c.lineTo(p.x * w, p.y * h) : c.moveTo(p.x * w, p.y * h)));
            c.closePath();
            c.stroke();
          });
        }
        c.globalAlpha = 1;
      },
    };
  },

  // Arcade hall #1: a row of cabinets with flickering screens and marquees
  // above a blacklight carpet.
  arcade1() {
    const r = rng(1981);
    const neon = ['#ff2bd6', '#2bfff5', '#fff13b', '#5bff3b', '#ff7a2b'];
    const shapes = Array.from({ length: 140 }, () => ({
      x: r(), y: r(), k: Math.floor(r() * 4), c: neon[Math.floor(r() * neon.length)], rot: r() * 6.28, s: 0.6 + r() * 0.8,
    })).sort((a, b) => a.y - b.y);
    const cabs = Array.from({ length: 14 }, () => ({ hue: Math.floor(r() * 360), ph: r() * 6, sp: 0.5 + r() }));
    return {
      draw(c, w, h, t, accent) {
        const fy = h * 0.58;
        c.fillStyle = vgrad(c, 0, fy, [[0, '#05000c'], [1, '#14002a']]);
        c.fillRect(0, 0, w, fy);
        for (let i = 0; i < 6; i++) {
          const x = (i + 0.5) * w / 6;
          const g = c.createRadialGradient(x, 0, 0, x, 0, h * 0.35);
          g.addColorStop(0, `rgba(170,90,255,${0.16 + 0.04 * Math.sin(t * 2 + i)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g;
          c.fillRect(x - h * 0.35, 0, h * 0.7, h * 0.35);
        }
        // carpet in perspective
        c.fillStyle = vgrad(c, fy, h, [[0, '#120022'], [1, '#1d0036']]);
        c.fillRect(0, fy, w, h - fy);
        for (const s of shapes) {
          const d = s.y;
          const y = fy + (h - fy) * d * d;
          const sc = (0.25 + d * 1.2) * s.s * Math.min(w, h) / 60;
          const x = w / 2 + (s.x - 0.5) * w * (0.6 + d * 1.2);
          c.save();
          c.translate(x, y);
          c.scale(1, 0.45 + d * 0.3);
          c.rotate(s.rot);
          c.strokeStyle = s.c; c.fillStyle = s.c; c.lineWidth = 2;
          c.globalAlpha = 0.35 + d * 0.45;
          c.beginPath();
          if (s.k === 0) { c.arc(0, 0, sc, 0, 7); c.stroke(); }
          else if (s.k === 1) { c.moveTo(-sc, sc); c.lineTo(0, -sc); c.lineTo(sc, sc); c.closePath(); c.stroke(); }
          else if (s.k === 2) { c.moveTo(-sc * 1.4, 0); c.bezierCurveTo(-sc * 0.5, -sc, sc * 0.5, sc, sc * 1.4, 0); c.stroke(); }
          else { c.arc(0, 0, sc * 0.35, 0, 7); c.fill(); }
          c.restore();
        }
        c.globalAlpha = 1;
        // cabinets
        const n = cabs.length, cw = w / n, ch = h * 0.4, top = fy - ch;
        cabs.forEach((cb, i) => {
          const x = i * cw;
          c.fillStyle = '#0c0418';
          c.fillRect(x + cw * 0.08, top, cw * 0.84, ch);
          c.fillStyle = `hsl(${cb.hue} 100% ${55 + 10 * Math.sin(t * 3 + cb.ph)}%)`;
          c.shadowColor = c.fillStyle; c.shadowBlur = 14;
          c.fillRect(x + cw * 0.14, top + ch * 0.04, cw * 0.72, ch * 0.09);
          const sx = x + cw * 0.18, sy = top + ch * 0.2, sw = cw * 0.64, sh = ch * 0.32;
          c.fillStyle = `hsl(${(cb.hue + t * 40 * cb.sp) % 360} 80% ${18 + 8 * Math.sin(t * 5 * cb.sp + cb.ph)}%)`;
          c.shadowBlur = 24;
          c.fillRect(sx, sy, sw, sh);
          c.shadowBlur = 0;
          c.fillStyle = 'rgba(255,255,255,.5)';
          for (let k = 0; k < 4; k++) {
            const bx = sx + ((Math.sin(t * cb.sp * 1.7 + k * 1.9 + cb.ph) + 1) / 2) * (sw - 6);
            const by = sy + ((Math.cos(t * cb.sp * 1.3 + k * 2.3) + 1) / 2) * (sh - 6);
            c.fillRect(bx, by, 5, 5);
          }
          c.fillStyle = '#1b0b33';
          c.fillRect(x + cw * 0.06, top + ch * 0.6, cw * 0.88, ch * 0.08);
          c.fillStyle = (Math.floor(t * 2 + i) % 2) ? '#ff3b3b' : '#601010';
          c.fillRect(x + cw * 0.44, top + ch * 0.8, cw * 0.12, ch * 0.04);
        });
        c.shadowBlur = 0;
        const g = c.createLinearGradient(0, fy, 0, fy + h * 0.12);
        g.addColorStop(0, hexA(accent, 0.25));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, fy, w, h * 0.12);
        vignette(c, w, h, 0.5);
      },
    };
  },

  // Arcade hall #2: neon signs on a brick wall, rain and a wet street that
  // reflects them.
  arcade2() {
    const r = rng(1984);
    const drops = Array.from({ length: 160 }, () => ({ x: r(), y: r(), v: 0.6 + r() * 0.8, l: 8 + r() * 14 }));
    const signs = [
      { text: 'ARCADE', x: 0.5, y: 0.22, s: 0.11, c: '#ff3355', f: 0 },
      { text: 'HI-SCORE', x: 0.13, y: 0.8, s: 0.03, c: '#33c3ff', f: 1.7 },
      { text: 'INSERT COIN', x: 0.86, y: 0.8, s: 0.026, c: '#ffcc33', f: 3.1 },
      { text: '1UP', x: 0.1, y: 0.16, s: 0.05, c: '#66ff66', f: 4.4 },
      { text: 'PLAY', x: 0.9, y: 0.15, s: 0.06, c: '#ff66ff', f: 2.2 },
    ];
    let bricks = null, bw0 = 0, bh0 = 0;
    return {
      draw(c, w, h, t) {
        const fy = h * 0.62;
        // bricks (pre-rendered once per size)
        if (!bricks || bw0 !== w || bh0 !== h) {
          bw0 = w; bh0 = h;
          bricks = document.createElement('canvas');
          bricks.width = Math.ceil(w); bricks.height = Math.ceil(fy);
          const b = bricks.getContext('2d');
          b.fillStyle = '#1e0b0a';
          b.fillRect(0, 0, w, fy);
          const bw = 56, bh = 22, rr = rng(7);
          for (let y = 0, row = 0; y < fy; y += bh, row++) {
            for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw) {
              b.fillStyle = `rgb(${40 + rr() * 12},${16 + rr() * 6},${14 + rr() * 5})`;
              b.fillRect(x + 2, y + 2, bw - 4, bh - 4);
            }
          }
          b.fillStyle = vgrad(b, 0, fy, [[0, 'rgba(0,0,0,.55)'], [0.5, 'rgba(0,0,0,.15)'], [1, 'rgba(0,0,0,.6)']]);
          b.fillRect(0, 0, w, fy);
        }
        c.drawImage(bricks, 0, 0, w, fy);
        // neon
        const lit = [];
        c.textAlign = 'center'; c.textBaseline = 'middle';
        for (const sg of signs) {
          const flick = Math.sin(t * 13 + sg.f) > 0.97 || Math.sin(t * 0.7 + sg.f) > 0.985 ? 0.25 : 1;
          const size = Math.max(14, Math.min(w, h * 1.6) * sg.s);
          c.font = `900 ${size}px Orbitron, system-ui, sans-serif`;
          const x = sg.x * w, y = sg.y * fy;
          c.globalAlpha = flick * 0.7;
          c.shadowColor = sg.c; c.shadowBlur = size * 0.6;
          c.strokeStyle = sg.c; c.lineWidth = Math.max(2, size / 14);
          c.strokeText(sg.text, x, y);
          c.shadowBlur = size * 0.2;
          c.fillStyle = '#fff';
          c.globalAlpha = flick * 0.25;
          c.fillText(sg.text, x, y);
          lit.push({ x, y, size, col: sg.c, flick });
        }
        c.globalAlpha = 1;
        c.shadowBlur = 0;
        // wet street with reflections
        c.fillStyle = vgrad(c, fy, h, [[0, '#0d0708'], [1, '#050304']]);
        c.fillRect(0, fy, w, h - fy);
        c.save();
        c.beginPath(); c.rect(0, fy, w, h - fy); c.clip();
        for (const l of lit) {
          const ry = fy + (fy - l.y) * 0.55;
          const g = c.createRadialGradient(l.x, ry, 0, l.x, ry, l.size * 3);
          g.addColorStop(0, hexA(l.col, 0.28 * l.flick));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g;
          c.fillRect(l.x - l.size * 3, ry - l.size * 1.2, l.size * 6, l.size * 2.4);
        }
        c.strokeStyle = 'rgba(255,255,255,.05)';
        c.lineWidth = 1;
        for (let i = 0; i < 18; i++) {
          const y = fy + (h - fy) * ((i + (t * 0.05) % 1) / 18);
          c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + Math.sin(t + i) * 2); c.stroke();
        }
        c.restore();
        c.fillStyle = '#3a1512';
        c.fillRect(0, fy - 3, w, 3);
        // rain
        c.strokeStyle = 'rgba(180,200,255,.25)';
        c.lineWidth = 1;
        c.beginPath();
        for (const d of drops) {
          const y = ((d.y + t * d.v) % 1) * h;
          const x = d.x * w - y * 0.08;
          c.moveTo(x, y); c.lineTo(x - d.l * 0.15, y + d.l);
        }
        c.stroke();
        vignette(c, w, h, 0.55);
      },
    };
  },

  // Steampunk #1: the workshop. Turning brass gears, pipes, pressure gauges
  // and rising steam.
  steampunk1() {
    const r = rng(1851);
    const gears = [
      { x: 0.1, y: 0.22, R: 0.17, n: 18, d: 1 },
      { x: 0.29, y: 0.4, R: 0.1, n: 11, d: -1 },
      { x: 0.86, y: 0.72, R: 0.2, n: 22, d: 1 },
      { x: 0.66, y: 0.86, R: 0.09, n: 10, d: -1 },
      { x: 0.93, y: 0.18, R: 0.12, n: 14, d: -1 },
      { x: 0.04, y: 0.86, R: 0.13, n: 15, d: -1 },
    ];
    const puffs = Array.from({ length: 26 }, () => ({ x: r(), p: r(), s: 0.5 + r() }));
    function gear(c, x, y, R, n, a, light) {
      const tooth = R * 0.16;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const ang = (i / (n * 2)) * Math.PI * 2;
        const rr = i % 2 ? R : R + tooth;
        const half = (Math.PI / (n * 2)) * 0.7;
        c.lineTo(Math.cos(ang - half) * rr, Math.sin(ang - half) * rr);
        c.lineTo(Math.cos(ang + half) * rr, Math.sin(ang + half) * rr);
      }
      c.closePath();
      const g = c.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R * 1.2);
      g.addColorStop(0, light ? '#f3d58a' : '#c99a4a');
      g.addColorStop(0.6, light ? '#b8873a' : '#8a5f2a');
      g.addColorStop(1, '#4a2e12');
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#1b0f07';
      for (let i = 0; i < 5; i++) {
        c.save(); c.rotate((i * Math.PI * 2) / 5);
        c.beginPath(); c.ellipse(R * 0.55, 0, R * 0.22, R * 0.13, 0, 0, 7); c.fill();
        c.restore();
      }
      c.fillStyle = '#5a3a18'; c.beginPath(); c.arc(0, 0, R * 0.2, 0, 7); c.fill();
      c.fillStyle = '#1b0f07'; c.beginPath(); c.arc(0, 0, R * 0.07, 0, 7); c.fill();
      c.restore();
    }
    return {
      draw(c, w, h, t) {
        const g = c.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.8);
        g.addColorStop(0, '#3b2414'); g.addColorStop(1, '#120904');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        const m = Math.min(w, h);
        // pipes
        for (const [y, th] of [[0.6, 0.035], [0.66, 0.02]]) {
          c.strokeStyle = vgrad(c, h * y - m * th, h * y + m * th, [[0, '#7a4a22'], [0.4, '#d89a5a'], [1, '#4a2a10']]);
          c.lineWidth = m * th;
          c.beginPath(); c.moveTo(-10, h * y); c.lineTo(w + 10, h * y); c.stroke();
          c.fillStyle = '#3a220e';
          for (let x = 60; x < w; x += 220) c.fillRect(x, h * y - m * th * 0.75, 10, m * th * 1.5);
        }
        // gauges on the pipe
        for (const [gx, ph] of [[0.42, 0], [0.56, 2]]) {
          const x = w * gx, y = h * 0.6 - m * 0.11, R = m * 0.06;
          c.strokeStyle = '#c99a4a'; c.lineWidth = m * 0.012;
          c.beginPath(); c.moveTo(x, y + R); c.lineTo(x, h * 0.6); c.stroke();
          c.fillStyle = '#c99a4a'; c.beginPath(); c.arc(x, y, R * 1.15, 0, 7); c.fill();
          c.fillStyle = '#efe2c2'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
          c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.5;
          c.beginPath();
          for (let i = 0; i <= 10; i++) {
            const a = Math.PI * 0.75 + (i * Math.PI * 1.5) / 10;
            c.moveTo(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78);
            c.lineTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92);
          }
          c.stroke();
          const a = Math.PI * 0.75 + (0.55 + 0.3 * Math.sin(t * 0.8 + ph) + 0.03 * Math.sin(t * 9 + ph)) * Math.PI * 1.5;
          c.strokeStyle = '#8a1a10'; c.lineWidth = 2.5;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); c.stroke();
        }
        for (const gr of gears) {
          gear(c, gr.x * w, gr.y * h, gr.R * m, gr.n, gr.d * t * 0.25 * (12 / gr.n), gr.R > 0.15);
        }
        // steam from the pipe joints
        for (const p of puffs) {
          const life = (p.p + t * 0.08 * p.s) % 1;
          const x = ((Math.floor(p.x * 5) + 0.5) / 5) * w + Math.sin(life * 6 + p.p * 9) * 20;
          const y = h * 0.6 - life * h * 0.45;
          const rr = 10 + life * 60;
          const sg = c.createRadialGradient(x, y, 0, x, y, rr);
          sg.addColorStop(0, `rgba(235,225,210,${0.12 * (1 - life)})`);
          sg.addColorStop(1, 'rgba(235,225,210,0)');
          c.fillStyle = sg;
          c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
        }
        vignette(c, w, h, 0.7);
      },
    };
  },

  // Steampunk #2: airships drifting over a smoky city at dusk.
  steampunk2() {
    const r = rng(1889);
    const clouds = Array.from({ length: 14 }, () => ({ x: r(), y: 0.08 + r() * 0.45, s: 0.6 + r() * 1.2, v: 0.004 + r() * 0.01 }));
    const ships = [
      { y: 0.2, s: 1, v: 0.012, ph: 0.1 },
      { y: 0.36, s: 0.55, v: -0.008, ph: 0.6 },
      { y: 0.12, s: 0.35, v: 0.006, ph: 0.35 },
    ];
    const city = Array.from({ length: 60 }, () => ({ w: 0.01 + r() * 0.03, h: 0.06 + r() * 0.16, chim: r() < 0.35, dome: r() < 0.15 }));
    function ship(c, x, y, s, t, dir) {
      c.save();
      c.translate(x, y);
      c.scale(s * dir, s);
      const g = c.createLinearGradient(0, -40, 0, 40);
      g.addColorStop(0, '#c86b3c'); g.addColorStop(0.5, '#8a3e1c'); g.addColorStop(1, '#3a1a0c');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(0, 0, 120, 38, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(40,20,8,.7)'; c.lineWidth = 2;
      for (const k of [40, 80, 110]) {
        c.beginPath(); c.ellipse(0, 0, k, 38, 0, -Math.PI / 2, Math.PI / 2); c.stroke();
      }
      c.fillStyle = '#5a2a12';
      c.beginPath(); c.moveTo(-105, -10); c.lineTo(-150, -40); c.lineTo(-140, 0); c.lineTo(-150, 40); c.lineTo(-105, 10); c.fill();
      c.strokeStyle = '#2a1408'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(-40, 30); c.lineTo(-30, 58); c.moveTo(40, 30); c.lineTo(30, 58); c.stroke();
      c.fillStyle = '#3a2210'; c.fillRect(-45, 56, 90, 20);
      c.fillStyle = '#d6a64e'; c.fillRect(-45, 56, 90, 3);
      c.fillStyle = '#ffd88a';
      for (let i = 0; i < 5; i++) c.fillRect(-36 + i * 17, 63, 7, 6);
      const p = Math.sin(t * 30) * 14;
      c.fillStyle = '#d6a64e'; c.fillRect(-58, 62, 12, 4);
      c.fillStyle = 'rgba(80,50,20,.8)'; c.fillRect(-62, 64 - Math.abs(p), 4, Math.max(1, Math.abs(p) * 2));
      c.restore();
    }
    return {
      draw(c, w, h, t) {
        c.fillStyle = vgrad(c, 0, h, [[0, '#1b2a33'], [0.45, '#7a4a32'], [0.7, '#d08a4a'], [1, '#2a1a12']]);
        c.fillRect(0, 0, w, h);
        const sg = c.createRadialGradient(w * 0.7, h * 0.62, 0, w * 0.7, h * 0.62, h * 0.5);
        sg.addColorStop(0, 'rgba(255,214,140,.55)'); sg.addColorStop(1, 'rgba(255,214,140,0)');
        c.fillStyle = sg; c.fillRect(0, 0, w, h);
        for (const cl of clouds) {
          const x = (((cl.x + t * cl.v) % 1.3) - 0.15) * w, y = cl.y * h, s = cl.s * Math.min(w, h) * 0.12;
          c.fillStyle = 'rgba(60,35,30,.35)';
          for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + k * s * 0.55, y - (k % 2) * s * 0.2, s * 0.7, s * 0.28, 0, 0, 7); c.fill(); }
          c.fillStyle = 'rgba(255,190,130,.12)';
          c.beginPath(); c.ellipse(x + s, y - s * 0.12, s * 1.2, s * 0.12, 0, 0, 7); c.fill();
        }
        for (const sh of ships) {
          const span = w + 400;
          const x = ((((sh.ph + t * sh.v) % 1) + 1) % 1) * span - 200;
          ship(c, x, sh.y * h + Math.sin(t * 0.5 + sh.ph * 9) * 6, sh.s * Math.min(1.2, w / 1400), t, sh.v < 0 ? -1 : 1);
        }
        // city
        const base = h * 0.88;
        let x = 0, i = 0;
        while (x < w) {
          const b = city[i % city.length];
          const bw = b.w * w + 10, bh = b.h * h;
          c.fillStyle = '#1a100b';
          c.fillRect(x, base - bh, bw, h - base + bh);
          if (b.dome) { c.beginPath(); c.arc(x + bw / 2, base - bh, bw / 2, Math.PI, 0); c.fill(); }
          if (b.chim) {
            const cx = x + bw * 0.7;
            c.fillRect(cx, base - bh - h * 0.05, 6, h * 0.05);
            for (let k = 0; k < 4; k++) {
              const life = (t * 0.15 + k / 4 + i * 0.13) % 1;
              c.fillStyle = `rgba(70,55,50,${0.35 * (1 - life)})`;
              c.beginPath(); c.arc(cx + 3 + life * 30, base - bh - h * 0.05 - life * h * 0.12, 4 + life * 16, 0, 7); c.fill();
            }
          }
          c.fillStyle = 'rgba(255,200,110,.6)';
          for (let wy = base - bh + 8; wy < base - 6; wy += 14) {
            for (let wx = x + 4; wx < x + bw - 6; wx += 9) if (Math.floor(wx * 7 + wy * 3 + i) % 5 === 0) c.fillRect(wx, wy, 3, 5);
          }
          x += bw; i++;
        }
        c.fillStyle = '#1a100b';
        c.fillRect(0, base, w, h - base);
        vignette(c, w, h, 0.55);
      },
    };
  },

  // Sci-fi #1: a holographic HUD over a hex grid, with a scanning beam.
  scifi1() {
    const r = rng(2077);
    const parts = Array.from({ length: 70 }, () => ({ x: r(), y: r(), v: 0.005 + r() * 0.02, z: r() }));
    let hex = null, hw = 0, hh0 = 0;
    return {
      draw(c, w, h, t, accent) {
        c.fillStyle = vgrad(c, 0, h, [[0, '#020814'], [1, '#041226']]);
        c.fillRect(0, 0, w, h);
        if (!hex || hw !== w || hh0 !== h) {
          hw = w; hh0 = h;
          hex = new Path2D();
          const s = 26, hh = s * Math.sqrt(3);
          for (let y = -hh, row = 0; y < h + hh; y += hh / 2, row++) {
            for (let x = (row % 2) * s * 1.5; x < w + s * 3; x += s * 3) {
              for (let k = 0; k < 6; k++) {
                const a = (k * Math.PI) / 3;
                const px = x + Math.cos(a) * s, py = y + Math.sin(a) * s;
                if (k === 0) hex.moveTo(px, py); else hex.lineTo(px, py);
              }
              hex.closePath();
            }
          }
        }
        c.strokeStyle = 'rgba(60,200,255,.07)';
        c.lineWidth = 1;
        c.stroke(hex);
        // scanning beam
        const sy = ((t * 0.12) % 1) * h;
        const bg = c.createLinearGradient(0, sy - 80, 0, sy);
        bg.addColorStop(0, 'rgba(60,240,255,0)'); bg.addColorStop(1, 'rgba(60,240,255,.12)');
        c.fillStyle = bg; c.fillRect(0, sy - 80, w, 80);
        c.fillStyle = 'rgba(60,240,255,.4)'; c.fillRect(0, sy, w, 1);
        // HUD rings
        const cx = w * 0.76, cy = h * 0.42, R = Math.min(w, h) * 0.32;
        const ring = (rr, a0, len, col, lw) => {
          c.strokeStyle = col; c.lineWidth = lw;
          c.beginPath(); c.arc(cx, cy, rr, a0, a0 + len); c.stroke();
        };
        c.shadowColor = '#3cf0ff'; c.shadowBlur = 8;
        ring(R, t * 0.2, Math.PI * 1.4, 'rgba(60,240,255,.35)', 2);
        ring(R * 0.92, -t * 0.35, Math.PI * 0.6, hexA(accent, 0.5), 4);
        ring(R * 0.92, -t * 0.35 + Math.PI, Math.PI * 0.3, 'rgba(60,240,255,.3)', 4);
        ring(R * 0.7, t * 0.5, Math.PI * 1.8, 'rgba(60,240,255,.18)', 1);
        ring(R * 0.5, -t * 0.8, Math.PI * 0.5, 'rgba(60,240,255,.4)', 3);
        c.shadowBlur = 0;
        c.strokeStyle = 'rgba(60,240,255,.3)';
        c.lineWidth = 1;
        c.beginPath();
        for (let i = 0; i < 72; i++) {
          const a = (i * Math.PI) / 36 + t * 0.05;
          const l = i % 6 ? 6 : 14;
          c.moveTo(cx + Math.cos(a) * R * 1.06, cy + Math.sin(a) * R * 1.06);
          c.lineTo(cx + Math.cos(a) * (R * 1.06 + l), cy + Math.sin(a) * (R * 1.06 + l));
        }
        c.stroke();
        c.strokeStyle = 'rgba(60,240,255,.25)';
        c.beginPath(); c.moveTo(cx - R * 1.3, cy); c.lineTo(cx + R * 1.3, cy); c.moveTo(cx, cy - R * 1.3); c.lineTo(cx, cy + R * 1.3); c.stroke();
        // readouts
        c.fillStyle = 'rgba(60,240,255,.55)';
        c.font = '11px Orbitron, monospace';
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        for (let i = 0; i < 6; i++) {
          const v = (Math.sin(t * (0.6 + i * 0.13) + i) * 0.5 + 0.5) * 100;
          c.fillText(`SYS.${String(i + 1).padStart(2, '0')}  ${v.toFixed(1).padStart(5, '0')}`, cx + R * 0.15, cy + R * 0.2 + i * 15);
          c.fillRect(cx + R * 0.15, cy + R * 0.2 + i * 15 + 3, v * R * 0.006, 2);
        }
        for (const p of parts) {
          const y = ((((p.y - t * p.v) % 1) + 1) % 1) * h;
          c.fillStyle = `rgba(120,240,255,${0.15 + p.z * 0.4})`;
          c.fillRect(p.x * w, y, 1 + p.z * 1.5, 1 + p.z * 1.5);
        }
        vignette(c, w, h, 0.55);
      },
    };
  },

  // Sci-fi #2: looking out of an orbital station at a ringed planet, with
  // drifting stars and window struts with warning lights.
  scifi2() {
    const st = stars(300, 2150);
    return {
      draw(c, w, h, t, accent) {
        c.fillStyle = '#020306';
        c.fillRect(0, 0, w, h);
        for (const s of st) {
          const x = (((s.x * w - t * (2 + s.z * 14)) % w) + w) % w;
          c.fillStyle = `rgba(230,240,255,${0.3 + s.z * 0.7})`;
          c.fillRect(x, s.y * h, 0.5 + s.z * 1.4, 0.5 + s.z * 1.4);
        }
        // planet
        const R = Math.min(w, h) * 0.42, px = w * 0.34, py = h * 0.92;
        const halo = c.createRadialGradient(px, py, R * 0.95, px, py, R * 1.25);
        halo.addColorStop(0, 'rgba(255,150,70,.35)'); halo.addColorStop(1, 'rgba(255,150,70,0)');
        c.fillStyle = halo; c.fillRect(0, 0, w, h);
        c.save();
        c.beginPath(); c.arc(px, py, R, 0, 7); c.clip();
        const pg = c.createRadialGradient(px - R * 0.35, py - R * 0.5, R * 0.1, px, py, R * 1.05);
        pg.addColorStop(0, '#f6b26b'); pg.addColorStop(0.45, '#b8542a'); pg.addColorStop(1, '#1a0805');
        c.fillStyle = pg; c.fillRect(px - R, py - R, R * 2, R * 2);
        c.globalAlpha = 0.25;
        for (let i = 0; i < 9; i++) {
          c.fillStyle = i % 2 ? '#ffd2a0' : '#5a1c0a';
          const y = py - R + (i + 0.5) * R * 0.22 + Math.sin(t * 0.05 + i) * 4;
          c.fillRect(px - R, y, R * 2, R * 0.05);
        }
        c.globalAlpha = 1;
        c.restore();
        // rings
        c.save();
        c.translate(px, py - R * 0.15);
        c.rotate(-0.18);
        c.scale(1, 0.16);
        for (let i = 0; i < 4; i++) {
          c.strokeStyle = `rgba(255,${200 - i * 20},${150 - i * 25},${0.35 - i * 0.06})`;
          c.lineWidth = 10 - i * 2;
          c.beginPath(); c.arc(0, 0, R * (1.35 + i * 0.12), Math.PI * 1.02, Math.PI * 1.98); c.stroke();
        }
        c.restore();
        // a shuttle crossing now and then
        const cyc = (t % 40) / 40;
        if (cyc < 0.5) {
          const sx = w * (1.1 - cyc * 2.4), sy = h * 0.3 + cyc * h * 0.1;
          c.fillStyle = '#c9d2e0';
          c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 26, sy - 4); c.lineTo(sx + 26, sy + 4); c.fill();
          c.fillStyle = hexA(accent, 0.8);
          c.fillRect(sx + 26, sy - 2, 10 + Math.sin(t * 20) * 3, 4);
        }
        // window frame
        c.fillStyle = '#0b0d12';
        const fw = Math.max(18, w * 0.02);
        c.fillRect(0, 0, w, fw * 1.2);
        c.fillRect(0, 0, fw, h);
        c.fillRect(w - fw, 0, fw, h);
        c.fillRect(w / 2 - fw / 2, 0, fw, h);
        c.beginPath(); c.moveTo(0, h * 0.55); c.lineTo(fw * 6, h); c.lineTo(0, h); c.fill();
        c.beginPath(); c.moveTo(w, h * 0.55); c.lineTo(w - fw * 6, h); c.lineTo(w, h); c.fill();
        const blink = Math.floor(t * 1.2) % 2 === 0;
        c.fillStyle = blink ? '#ff7a1a' : '#3a1a06';
        c.shadowColor = '#ff7a1a'; c.shadowBlur = blink ? 14 : 0;
        for (const x of [fw / 2, w / 2, w - fw / 2]) { c.beginPath(); c.arc(x, fw * 1.2 + 10, 3, 0, 7); c.fill(); }
        c.shadowBlur = 0;
        vignette(c, w, h, 0.45);
      },
    };
  },
  // Hyperspace: star streaks rushing out of a violet core, tunnel rings.
  scifi3() {
    const r = rng(3301);
    const st = Array.from({ length: 380 }, () => ({ a: r() * Math.PI * 2, z: r(), s: 0.5 + r() * 0.7, c: r() }));
    return {
      draw(c, w, h, t, accent) {
        const cx = w * 0.5 + Math.sin(t * 0.13) * w * 0.03, cy = h * 0.46 + Math.cos(t * 0.11) * h * 0.03;
        const M = Math.hypot(w, h) * 0.62;
        c.fillStyle = '#04030c';
        c.fillRect(0, 0, w, h);
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, M * 0.55);
        g.addColorStop(0, 'rgba(190,180,255,.55)');
        g.addColorStop(0.08, 'rgba(140,123,255,.3)');
        g.addColorStop(0.45, 'rgba(50,30,120,.12)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        // tunnel rings
        for (let i = 0; i < 7; i++) {
          const k = (t * 0.12 + i / 7) % 1, R = k * k * M;
          c.strokeStyle = hexA(accent, (1 - k) * k * 0.5);
          c.lineWidth = 1 + k * 3;
          c.beginPath(); c.ellipse(cx, cy, R, R * 0.62, 0, 0, 7); c.stroke();
        }
        c.lineCap = 'round';
        for (const s of st) {
          const z = (s.z + t * 0.07 * s.s) % 1;
          const d0 = z * z * z * M, z1 = Math.min(1, z + 0.05 * s.s), d1 = z1 * z1 * z1 * M;
          const ca = Math.cos(s.a), sa = Math.sin(s.a) * 0.75;
          c.strokeStyle = s.c < 0.75 ? `rgba(225,228,255,${z * 0.95})` : s.c < 0.9 ? hexA(accent, z) : `rgba(127,231,255,${z})`;
          c.lineWidth = 0.4 + z * 2.2;
          c.beginPath(); c.moveTo(cx + ca * d0, cy + sa * d0); c.lineTo(cx + ca * d1, cy + sa * d1); c.stroke();
        }
        vignette(c, w, h, 0.55);
      },
    };
  },

  // Rainy neon megacity: three layers of towers, holo ads, flying cars.
  cyberpunk1() {
    let off = null, ow = 0, oh = 0;
    const r = rng(7701);
    const rain = Array.from({ length: 260 }, () => ({ x: r(), y: r(), s: 0.6 + r() * 0.8 }));
    const cars = Array.from({ length: 7 }, () => ({ y: 0.18 + r() * 0.4, s: (r() < 0.5 ? -1 : 1) * (0.03 + r() * 0.05), p: r(), c: r() < 0.5 ? '#ff2a6d' : '#05d9e8' }));
    const signs = [];
    function build(w, h) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      off = document.createElement('canvas');
      off.width = Math.round(w * dpr); off.height = Math.round(h * dpr);
      const o = off.getContext('2d');
      o.scale(dpr, dpr);
      const rr = rng(9102);
      signs.length = 0;
      const layers = [
        { col: '#1a0c2e', win: 'rgba(255,120,200,.25)', min: 0.35, max: 0.75, bw: 0.05 },
        { col: '#10071d', win: 'rgba(5,217,232,.35)', min: 0.25, max: 0.62, bw: 0.07 },
        { col: '#07030d', win: 'rgba(252,238,10,.45)', min: 0.15, max: 0.5, bw: 0.1 },
      ];
      layers.forEach((L, li) => {
        let x = -rr() * 40;
        while (x < w) {
          const bw = (L.bw * (0.6 + rr() * 0.8)) * Math.max(w, 900);
          const bh = h * (L.min + rr() * (L.max - L.min));
          const top = h - bh;
          o.fillStyle = L.col;
          o.fillRect(x, top, bw, bh);
          if (rr() < 0.4) o.fillRect(x + bw * 0.4, top - h * 0.05, 3, h * 0.05); // antenna
          const cw = 3 + li * 1.5, gap = 6 + li * 3;
          o.fillStyle = L.win;
          for (let y = top + 10; y < h; y += gap) {
            for (let wx = x + 6; wx < x + bw - cw - 4; wx += gap) if (rr() < 0.32) o.fillRect(wx, y, cw, cw * 0.7);
          }
          if (li === 2 && rr() < 0.55) signs.push({ x: x + bw * (0.15 + rr() * 0.6), y: top + bh * (0.08 + rr() * 0.3), hgt: bh * (0.15 + rr() * 0.2), c: ['#ff2a6d', '#05d9e8', '#fcee0a', '#b967ff'][Math.floor(rr() * 4)], f: rr() * 10 });
          x += bw + rr() * 14;
        }
        // haze between layers
        o.fillStyle = vgrad(o, h * 0.3, h, [[0, 'rgba(255,42,109,0)'], [1, `rgba(255,42,109,${0.1 - li * 0.03})`]]);
        o.fillRect(0, 0, w, h);
      });
      ow = w; oh = h;
    }
    return {
      draw(c, w, h, t, accent) {
        if (!off || ow !== w || oh !== h) build(w, h);
        c.fillStyle = vgrad(c, 0, h, [[0, '#07020f'], [0.55, '#2a0a3a'], [1, '#4a0f3c']]);
        c.fillRect(0, 0, w, h);
        // giant holo billboard in the sky
        const bx = w * 0.66, by = h * 0.1, bW = Math.min(w * 0.22, 420), bH = bW * 0.56;
        const glitch = Math.sin(t * 7) > 0.97 ? (Math.random() - 0.5) * 18 : 0;
        c.globalAlpha = 0.5 + Math.sin(t * 2) * 0.05;
        c.fillStyle = vgrad(c, by, by + bH, [[0, hexA(accent, 0.55)], [1, 'rgba(5,217,232,.35)']]);
        c.fillRect(bx + glitch, by, bW, bH);
        c.fillStyle = 'rgba(0,0,0,.25)';
        for (let y = by; y < by + bH; y += 4) c.fillRect(bx + glitch, y, bW, 1.5);
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
        c.beginPath(); c.arc(bx + bW * 0.3 + glitch, by + bH * 0.5, bH * 0.28, 0, 7); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.55)';
        for (let i = 0; i < 3; i++) c.fillRect(bx + bW * 0.55 + glitch, by + bH * (0.3 + i * 0.16), bW * (0.35 - i * 0.08), bH * 0.07);
        c.globalAlpha = 1;
        c.drawImage(off, 0, 0, w, h);
        // neon signs on the near towers
        for (const s of signs) {
          const on = Math.sin(t * 3 + s.f) > -0.85 || Math.sin(t * 17 + s.f) > 0;
          c.fillStyle = on ? s.c : 'rgba(80,40,80,.6)';
          c.shadowColor = s.c; c.shadowBlur = on ? 16 : 0;
          c.fillRect(s.x, s.y, 7, s.hgt);
        }
        c.shadowBlur = 0;
        // flying cars
        for (const k of cars) {
          const x = (((k.p + t * k.s) % 1) + 1) % 1 * (w + 80) - 40, y = k.y * h;
          c.fillStyle = '#0b0614'; c.fillRect(x - 12, y - 3, 24, 6);
          c.fillStyle = k.c; c.shadowColor = k.c; c.shadowBlur = 10;
          c.fillRect(k.s > 0 ? x + 10 : x - 14, y - 1, 4, 2);
          c.shadowBlur = 0;
        }
        // rain
        c.strokeStyle = 'rgba(180,200,255,.22)'; c.lineWidth = 1;
        c.beginPath();
        for (const d of rain) {
          const y = ((d.y + t * 0.9 * d.s) % 1) * h, x = d.x * w - y * 0.08;
          c.moveTo(x, y); c.lineTo(x - 2, y + 14 * d.s);
        }
        c.stroke();
        vignette(c, w, h, 0.5);
      },
    };
  },

  // Cyberspace: an isometric wireframe data city with packets on the wires.
  cyberpunk2() {
    let off = null, ow = 0, oh = 0, lanes = [], tile = 40, ox = 0, oy = 0;
    const iso = (i, j) => [ox + (i - j) * tile, oy + (i + j) * tile * 0.5];
    const r = rng(4242);
    const glyphCols = Array.from({ length: 22 }, () => ({ x: r(), sp: 0.04 + r() * 0.08, p: r(), n: 6 + Math.floor(r() * 10) }));
    function build(w, h) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      off = document.createElement('canvas');
      off.width = Math.round(w * dpr); off.height = Math.round(h * dpr);
      const o = off.getContext('2d');
      o.scale(dpr, dpr);
      tile = Math.max(28, Math.min(w, h) / 16);
      ox = w / 2; oy = h * 0.32;
      const N = Math.ceil(Math.max(w, h) / tile) + 2;
      o.lineWidth = 1;
      o.strokeStyle = 'rgba(0,240,200,.12)';
      o.beginPath();
      for (let k = -N; k <= N; k++) {
        let [a, b] = iso(k, -N), [c2, d] = iso(k, N);
        o.moveTo(a, b); o.lineTo(c2, d);
        [a, b] = iso(-N, k); [c2, d] = iso(N, k);
        o.moveTo(a, b); o.lineTo(c2, d);
      }
      o.stroke();
      const rr = rng(5151), towers = [];
      for (let i = -N; i < N; i += 2) for (let j = -N; j < N; j += 2) {
        if (rr() < 0.28) towers.push({ i, j, hgt: tile * (0.5 + rr() * rr() * 6) });
      }
      towers.sort((a, b) => a.i + a.j - (b.i + b.j));
      for (const tw of towers) {
        const p = [iso(tw.i, tw.j), iso(tw.i + 1, tw.j), iso(tw.i + 1, tw.j + 1), iso(tw.i, tw.j + 1)];
        if (p[2][1] < 0 || p[0][1] - tw.hgt > h || p[1][0] < 0 || p[3][0] > w) continue;
        const top = p.map(([x, y]) => [x, y - tw.hgt]);
        o.fillStyle = 'rgba(0,30,26,.85)';
        o.beginPath(); o.moveTo(...p[1]); o.lineTo(...p[2]); o.lineTo(...p[3]); o.lineTo(...top[3]); o.lineTo(...top[0]); o.lineTo(...top[1]); o.closePath(); o.fill();
        o.strokeStyle = 'rgba(0,240,200,.55)';
        o.beginPath();
        top.forEach(([x, y], k) => (k ? o.lineTo(x, y) : o.moveTo(x, y))); o.closePath();
        for (const k of [1, 2, 3]) { o.moveTo(...p[k]); o.lineTo(...top[k]); }
        o.moveTo(...p[1]); o.lineTo(...p[2]); o.lineTo(...p[3]);
        o.stroke();
        o.strokeStyle = 'rgba(0,240,200,.14)';
        o.beginPath();
        for (let y = tile * 0.4; y < tw.hgt; y += tile * 0.4) { o.moveTo(p[1][0], p[1][1] - y); o.lineTo(p[2][0], p[2][1] - y); o.lineTo(p[3][0], p[3][1] - y); }
        o.stroke();
      }
      lanes = Array.from({ length: 26 }, () => ({ k: Math.floor((rr() - 0.5) * N), dir: rr() < 0.5, sp: 2 + rr() * 5, p: rr() * N * 2, c: rr() < 0.6 ? '#ff3cac' : '#f5ff6a' }));
      ow = w; oh = h;
    }
    return {
      draw(c, w, h, t, accent) {
        if (!off || ow !== w || oh !== h) build(w, h);
        c.fillStyle = vgrad(c, 0, h, [[0, '#010806'], [1, '#02140f']]);
        c.fillRect(0, 0, w, h);
        // falling hex glyphs, far behind
        c.font = `${Math.round(tile * 0.32)}px ui-monospace, Menlo, Consolas, monospace`;
        for (const g of glyphCols) {
          const x = g.x * w, head = ((g.p + t * g.sp) % 1.3) * h;
          for (let k = 0; k < g.n; k++) {
            const y = head - k * tile * 0.4;
            if (y < 0 || y > h) continue;
            c.fillStyle = k ? `rgba(0,240,200,${0.18 * (1 - k / g.n)})` : 'rgba(200,255,240,.45)';
            c.fillText('0123456789ABCDEF'[(Math.floor(t * 4) + k * 7 + Math.floor(g.x * 99)) % 16], x, y);
          }
        }
        c.drawImage(off, 0, 0, w, h);
        // packets running along the grid lines
        const N = Math.ceil(Math.max(w, h) / tile) + 2;
        for (const L of lanes) {
          const s = ((L.p + t * L.sp) % (N * 2)) - N;
          const [x, y] = L.dir ? iso(s, L.k) : iso(L.k, s);
          c.fillStyle = L.c; c.shadowColor = L.c; c.shadowBlur = 12;
          c.fillRect(x - 2.5, y - 2.5, 5, 5);
        }
        c.shadowBlur = 0;
        // a scan band sweeping down
        const sy = ((t * 0.08) % 1.2) * h;
        c.fillStyle = vgrad(c, sy - 60, sy, [[0, 'rgba(0,240,200,0)'], [1, hexA(accent, 0.12)]]);
        c.fillRect(0, sy - 60, w, 60);
        vignette(c, w, h, 0.6);
      },
    };
  },

  // Green circuit board: traces under the solder mask, chips, signal pulses.
  pcb1() {
    return pcbScene(1101, {
      board: ['#0b4d28', '#06381c'], trace: 'rgba(80,190,110,.55)', pad: '#d9b45a', silk: 'rgba(240,255,240,.75)',
      chip: '#14161a', pin: '#c9ccd2', pulse: () => '#fff2b0', leds: ['#ff3b3b', '#3bff7a', '#ffd23b'],
    });
  },

  // Matte black board: gold traces, a big processor and an RGB light strip.
  pcb2() {
    return pcbScene(2202, {
      board: ['#111113', '#060607'], trace: 'rgba(212,166,74,.5)', pad: '#e8c46c', silk: 'rgba(200,196,186,.55)',
      chip: '#1d1d21', pin: '#b89a5a', pulse: (t, i) => `hsl(${(t * 40 + i * 37) % 360} 100% 65%)`, leds: null, rgb: true,
    });
  },
};

// A circuit board, drawn once per size into an offscreen canvas; signal
// pulses, LEDs and (for pcb2) an RGB strip are animated on top of it.
function pcbScene(seed, P) {
  let off = null, ow = 0, oh = 0, g = 16, traces = [], leds = [];
  const snap = (v) => Math.round(v / g) * g;
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  function build(w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    off = document.createElement('canvas');
    off.width = Math.round(w * dpr); off.height = Math.round(h * dpr);
    const o = off.getContext('2d');
    o.scale(dpr, dpr);
    g = Math.max(14, Math.min(w, h) / 42);
    const rr = rng(seed);
    o.fillStyle = vgrad(o, 0, h, [[0, P.board[0]], [1, P.board[1]]]);
    o.fillRect(0, 0, w, h);
    // traces, in bundles of parallel lines with 45 degree bends
    traces = [];
    const bundles = Math.round((w * h) / (g * g * 70));
    for (let b = 0; b < bundles; b++) {
      const d0 = Math.floor(rr() * 4) * 2, perp = [-DIRS[d0][1], DIRS[d0][0]];
      const sx = snap(rr() * w), sy = snap(rr() * h), n = 1 + Math.floor(rr() * 4);
      const segs = [];
      let d = d0;
      for (let k = 0, m = 2 + Math.floor(rr() * 3); k < m; k++) {
        segs.push([d, 2 + Math.floor(rr() * 9)]);
        d = (d + (rr() < 0.5 ? 1 : 7)) % 8;
      }
      for (let k = 0; k < n; k++) {
        let x = sx + perp[0] * k * g * 0.6, y = sy + perp[1] * k * g * 0.6;
        const pts = [[x, y]];
        for (const [dd, len] of segs) { x += DIRS[dd][0] * len * g; y += DIRS[dd][1] * len * g; pts.push([x, y]); }
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        traces.push({ pts, cum, len: cum[cum.length - 1], ph: rr(), sp: 0.6 + rr() * 0.8 });
      }
    }
    o.lineJoin = 'round'; o.lineCap = 'round';
    o.strokeStyle = P.trace; o.lineWidth = Math.max(1.5, g * 0.16);
    o.beginPath();
    for (const tr of traces) tr.pts.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y)));
    o.stroke();
    for (const tr of traces) {
      for (const [x, y] of [tr.pts[0], tr.pts[tr.pts.length - 1]]) {
        o.fillStyle = P.pad; o.beginPath(); o.arc(x, y, g * 0.24, 0, 7); o.fill();
        o.fillStyle = P.board[1]; o.beginPath(); o.arc(x, y, g * 0.1, 0, 7); o.fill();
      }
    }
    // small parts: resistors and capacitors
    o.font = `600 ${Math.round(g * 0.42)}px ui-monospace, Menlo, Consolas, monospace`;
    for (let k = 0, n = Math.round(bundles * 0.8); k < n; k++) {
      const x = snap(rr() * w), y = snap(rr() * h), vert = rr() < 0.5, L = g * 1.2, T = g * 0.55;
      o.save(); o.translate(x, y); if (vert) o.rotate(Math.PI / 2);
      o.fillStyle = P.pad; o.fillRect(-L / 2, -T / 2, T * 0.6, T); o.fillRect(L / 2 - T * 0.6, -T / 2, T * 0.6, T);
      o.fillStyle = rr() < 0.5 ? '#1b1b1b' : '#b08a5a'; o.fillRect(-L / 2 + T * 0.6, -T / 2 + 1, L - T * 1.2, T - 2);
      o.restore();
      o.fillStyle = P.silk; o.fillText((rr() < 0.5 ? 'R' : 'C') + (1 + Math.floor(rr() * 64)), x + g * 0.8, y - g * 0.4);
    }
    // chips
    const chips = Math.max(3, Math.round((w * h) / (g * g * 300)));
    for (let k = 0; k < chips; k++) {
      const big = P.rgb && k === 0;
      const cw = big ? g * 9 : g * (3 + Math.floor(rr() * 5)), ch = big ? g * 9 : g * (2 + Math.floor(rr() * 4));
      const x = big ? snap(w * 0.78 - cw / 2) : snap(rr() * (w - cw)), y = big ? snap(h * 0.62 - ch / 2) : snap(rr() * (h - ch));
      o.fillStyle = P.pin;
      for (let px = x + g * 0.4; px < x + cw - g * 0.3; px += g * 0.5) { o.fillRect(px, y - g * 0.3, g * 0.22, g * 0.3); o.fillRect(px, y + ch, g * 0.22, g * 0.3); }
      if (big) for (let py = y + g * 0.4; py < y + ch - g * 0.3; py += g * 0.5) { o.fillRect(x - g * 0.3, py, g * 0.3, g * 0.22); o.fillRect(x + cw, py, g * 0.3, g * 0.22); }
      o.shadowColor = 'rgba(0,0,0,.6)'; o.shadowBlur = g * 0.6; o.shadowOffsetY = g * 0.15;
      o.fillStyle = P.chip; o.fillRect(x, y, cw, ch);
      o.shadowBlur = 0; o.shadowOffsetY = 0;
      if (big) {
        o.fillStyle = vgrad(o, y + g * 1.5, y + ch - g * 1.5, [[0, '#9a9aa2'], [1, '#55555c']]);
        o.fillRect(x + g * 1.5, y + g * 1.5, cw - g * 3, ch - g * 3);
      }
      o.fillStyle = 'rgba(255,255,255,.18)'; o.beginPath(); o.arc(x + g * 0.5, y + g * 0.5, g * 0.15, 0, 7); o.fill();
      o.fillStyle = P.silk; o.fillText('U' + (k + 1), x, y - g * 0.55);
    }
    // mounting holes in the corners
    for (const [x, y] of [[g * 1.5, g * 1.5], [w - g * 1.5, g * 1.5], [g * 1.5, h - g * 1.5], [w - g * 1.5, h - g * 1.5]]) {
      o.fillStyle = P.pad; o.beginPath(); o.arc(x, y, g * 0.7, 0, 7); o.fill();
      o.fillStyle = '#000'; o.beginPath(); o.arc(x, y, g * 0.42, 0, 7); o.fill();
    }
    leds = P.leds ? Array.from({ length: 8 }, () => ({ x: snap(rr() * w), y: snap(rr() * h), c: P.leds[Math.floor(rr() * P.leds.length)], f: 0.5 + rr() * 2, p: rr() * 7 })) : [];
    ow = w; oh = h;
  }
  function at(tr, d) {
    let i = 1;
    while (i < tr.cum.length - 1 && tr.cum[i] < d) i++;
    const [x0, y0] = tr.pts[i - 1], [x1, y1] = tr.pts[i], k = (d - tr.cum[i - 1]) / (tr.cum[i] - tr.cum[i - 1] || 1);
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
  }
  return {
    draw(c, w, h, t) {
      if (!off || ow !== w || oh !== h) build(w, h);
      c.drawImage(off, 0, 0, w, h);
      c.shadowBlur = 10;
      for (let i = 0; i < traces.length; i += 2) {
        const tr = traces[i], d = ((t * g * 4 * tr.sp + tr.ph * tr.len * 2) % (tr.len * 2));
        if (d > tr.len) continue;
        const [x, y] = at(tr, d), col = P.pulse(t, i);
        c.fillStyle = col; c.shadowColor = col;
        c.beginPath(); c.arc(x, y, Math.max(2, g * 0.16), 0, 7); c.fill();
      }
      for (const l of leds) {
        const on = Math.sin(t * l.f + l.p) > 0;
        c.fillStyle = on ? l.c : '#2a2a2a'; c.shadowColor = l.c; c.shadowBlur = on ? 14 : 0;
        c.fillRect(l.x - g * 0.3, l.y - g * 0.2, g * 0.6, g * 0.4);
      }
      if (P.rgb) {
        const y = h - g * 1.1;
        for (let x = g * 3, i = 0; x < w - g * 3; x += g * 1.3, i++) {
          const col = `hsl(${(i * 12 + t * 60) % 360} 100% 60%)`;
          c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 16;
          c.fillRect(x, y, g * 0.6, g * 0.4);
        }
      }
      c.shadowBlur = 0;
      vignette(c, w, h, 0.5);
    },
  };
}
