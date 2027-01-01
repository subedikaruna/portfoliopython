import * as THREE from 'three';

// Planet surfaces are painted on canvases at load time, so there are no image downloads.
const W = 512;
const H = 256;
const TAU = Math.PI * 2;

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Smooth noise that wraps horizontally, so no seam shows on the sphere. */
function makeNoise(seed) {
  const random = seeded(seed);
  const waves = Array.from({ length: 22 }, (_, i) => {
    const f = 1 + Math.floor(random() * (2 + i * 0.7));
    return { fx: f, fy: (random() - 0.5) * (4 + i), p: random() * TAU, a: 1 / (1 + i * 0.35) };
  });
  const total = waves.reduce((sum, w) => sum + w.a, 0);
  return (u, v) => waves.reduce((sum, w) => sum + w.a * Math.sin(TAU * (w.fx * u + w.fy * v) + w.p), 0) / total;
}

function canvas() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return [c, c.getContext('2d')];
}

function texture(c, isColor) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function ramp(stops, t) {
  const x = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  return stops[i].map((c, k) => c + (stops[i + 1][k] - c) * f);
}

function paint(shade) {
  const [color, colorCtx] = canvas();
  const [bump, bumpCtx] = canvas();
  const a = colorCtx.createImageData(W, H);
  const b = bumpCtx.createImageData(W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const [c, h] = shade(x / W, y / H);
      const i = (y * W + x) * 4;
      a.data.set([c[0], c[1], c[2], 255], i);
      const g = h * 255;
      b.data.set([g, g, g, 255], i);
    }
  }
  colorCtx.putImageData(a, 0, 0);
  bumpCtx.putImageData(b, 0, 0);
  return { color, colorCtx, bump, bumpCtx };
}

const finish = ({ color, bump }) => ({ map: texture(color, true), bumpMap: texture(bump, false) });

/** Machine learning: layered bands, drifting like a gas giant. */
function bands() {
  const noise = makeNoise(7);
  const stops = ['#F3DFC0', '#D9783F', '#B23A1E', '#EBC28C', '#8E2C1A', '#E9A35A', '#F6E7CF', '#C2512B', '#EFD0A0'].map(rgb);
  return finish(paint((u, v) => {
    const warp = v + 0.035 * noise(u, v * 2) + 0.01 * noise(u * 2, v * 7);
    return [ramp(stops, (warp * 2.1) % 1), 0.5 + 0.5 * Math.sin(warp * 60)];
  }));
}

/** Deep learning: a cratered moon. */
function moon() {
  const noise = makeNoise(19);
  const stops = ['#8E8A93', '#C9C4C4', '#EFEAE2'].map(rgb);
  const layers = paint((u, v) => {
    const n = 0.5 + noise(u, v) * 1.4;
    return [ramp(stops, 0.25 + n * 0.7), 0.35 + n * 0.3];
  });
  const random = seeded(5);
  for (let i = 0; i < 90; i += 1) {
    const r = 3 + random() ** 3 * 24;
    const x = random() * W;
    const y = H * 0.12 + random() * H * 0.76;
    const stretch = 1 / Math.max(0.35, Math.sin((y / H) * Math.PI));
    [-W, 0, W].forEach((wrap) => {
      [[layers.bumpCtx, ['#101010', '#4a4a4a', '#ffffff']], [layers.colorCtx, ['#7d7984', '#a5a0a5', '#fbf7ee']]].forEach(([ctx, c], k) => {
        ctx.save();
        ctx.translate(x + wrap, y);
        ctx.scale(stretch, 1);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, c[0]);
        g.addColorStop(0.68, c[1]);
        g.addColorStop(0.84, c[2]);
        g.addColorStop(1, `${c[2]}00`);
        ctx.globalAlpha = k ? 0.42 : 0.85;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        ctx.restore();
      });
    });
  }
  return finish(layers);
}

/** Software: a planet assembled from fitted plates. */
function plates() {
  const random = seeded(31);
  const layers = paint(() => [rgb('#123C38'), 0.1]);
  const colors = ['#1F6F64', '#2A8475', '#17584F', '#3B9A86', '#E8D9B5', '#1F6F64', '#246F7A'];
  const rows = 11;
  for (let row = 0; row < rows; row += 1) {
    const y = (row / rows) * H;
    const columns = Math.max(3, Math.round(20 * Math.sin(((row + 0.5) / rows) * Math.PI)));
    for (let c = 0; c < columns;) {
      const span = Math.min(columns - c, random() > 0.65 ? 2 : 1);
      const x = (c / columns) * W;
      const w = (span / columns) * W;
      layers.colorCtx.fillStyle = colors[Math.floor(random() * colors.length)];
      layers.colorCtx.fillRect(x + 1.5, y + 1.5, w - 3, H / rows - 3);
      const g = 150 + Math.floor(random() * 105);
      layers.bumpCtx.fillStyle = `rgb(${g},${g},${g})`;
      layers.bumpCtx.fillRect(x + 1.5, y + 1.5, w - 3, H / rows - 3);
      c += span;
    }
  }
  return finish(layers);
}

/** Artificial intelligence: deep blue glaze with pale currents. */
function glaze() {
  const noise = makeNoise(43);
  const stops = ['#141B45', '#22307A', '#3E56B4', '#22307A', '#8FA6E6'].map(rgb);
  return finish(paint((u, v) => {
    const n = noise(u + 0.08 * noise(u, v * 3), v * 1.6);
    return [ramp(stops, 0.5 + n * 1.35), 0.5 + n];
  }));
}

const PAINTERS = { ai: glaze, ml: bands, dl: moon, software: plates };
export const planetTextures = (id) => PAINTERS[id]();

/** Concentric grooves for the ringed planet. */
export function ringTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1;
  const ctx = c.getContext('2d');
  const random = seeded(3);
  for (let x = 0; x < 256; x += 1) {
    const gap = x > 150 && x < 168;
    const l = 200 + random() * 50;
    ctx.fillStyle = `rgba(${l},${l * 0.9},${l * 0.72},${gap ? 0.05 : 0.65 + random() * 0.35})`;
    ctx.fillRect(x, 0, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
