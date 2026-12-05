import { REGIONS } from '../cave.js';
import { clamp, ease } from './dive-motion.js';

const ART = {
  entrance: {
    file: 'ruins', water: [[1332, 613, 30, 101], [1207, 768, 54, 140]],
    lights: [[1040, 223], [1235, 422], [1125, 520], [929, 566]]
  },
  crystal: {
    file: 'crystal', water: [[1216, 525, 23, 95], [1142, 659, 38, 151], [1102, 851, 29, 32]],
    lights: [[1020, 228], [878, 441], [947, 566], [1311, 407]]
  },
  temple: {
    file: 'temple', water: [[1167, 749, 42, 160]],
    lights: [[869, 465], [889, 676], [1333, 767], [1471, 411]]
  },
  abyss: {
    file: 'abyss', water: [[1175, 575, 46, 196]],
    lights: [[1063, 505], [929, 614], [264, 569], [1186, 423]]
  }
};
const FADE_DISTANCE = 150;

export function noise(index, salt = 0) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function loadCavernArt() {
  const rooms = REGIONS.filter(({ id }) => ART[id]);
  return rooms.map(({ id, min }, index) => {
    const art = ART[id];
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = index ? 'low' : 'high';
    image.src = new URL('../../assets/cave-' + art.file + '.webp', import.meta.url).href;
    return { ...art, image, min, span: (rooms[index + 1]?.min ?? min + 600) - min };
  });
}

function drawArt(ctx, art, alpha, camera, rush, time) {
  const { width, height } = ctx.canvas;
  const { image, min, span } = art;
  const portrait = height > width;
  const depthProgress = clamp((camera - min) / span);
  const zoom = 1.04 + depthProgress * (min === 0 ? .26 : .13) + rush * .05;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom;
  const artWidth = image.naturalWidth * scale;
  const artHeight = image.naturalHeight * scale;
  const focusX = portrait ? .85 : .55 + depthProgress * .12;
  const focusY = clamp(.52 + depthProgress * .46 + rush * .22);
  const left = Math.round((width - artWidth) * focusX);
  const top = Math.round((height - artHeight) * focusY);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, left, top, Math.ceil(artWidth), Math.ceil(artHeight));
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = art.file === 'abyss' ? '#ffe1ff' : '#d2fff5';
  for (const [x, y, w, h] of art.water) {
    for (let i = 0; i < 9; i++) {
      const flow = (time * (.75 + noise(i, x) * .65) + noise(i, y)) % 1;
      ctx.globalAlpha = alpha * Math.sin(flow * Math.PI) * (.15 + noise(i, h) * .36);
      ctx.fillRect(Math.round(left + (x + w * noise(i, w)) * scale),
        Math.round(top + (y + h * flow) * scale), Math.max(1, Math.round(3 * scale)),
        Math.max(2, Math.round((7 + noise(i, 8) * 16) * scale)));
    }
  }
  for (const [x, y] of art.lights) {
    const lampX = left + x * scale;
    const lampY = top + y * scale;
    const radius = 34 * scale;
    if (lampX + radius < 0 || lampX - radius > width || lampY + radius < 0 || lampY - radius > height) continue;
    const glow = ctx.createRadialGradient(lampX, lampY, 0, lampX, lampY, radius);
    glow.addColorStop(0, '#ffcc7a55');
    glow.addColorStop(1, '#ffcc7a00');
    ctx.globalAlpha = alpha * (.46 + .24 * Math.sin(time * 3.7 + x));
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - radius, lampY - radius, radius * 2, radius * 2);
  }
  ctx.restore();
}

export function drawCavern(ctx, paintings, { camera, depth, region, time, rush }) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  const loaded = paintings.filter(art => art.image.complete && art.image.naturalWidth);
  const current = loaded.findLast(art => depth >= art.min);
  const upcoming = loaded.find(art => depth < art.min && art.min - depth < FADE_DISTANCE);
  if (current) drawArt(ctx, current, 1, camera, rush, time);
  if (upcoming) {
    const blend = ease(1 - (upcoming.min - depth) / FADE_DISTANCE);
    drawArt(ctx, upcoming, blend, camera, rush, time);
  }

  for (let i = 0; i < 39; i++) {
    const x = width * noise(i, 4) + Math.sin(time * .6 + i) * 6;
    const drift = noise(i, 5) * height + time * (2 + i % 4) - camera * (.24 + i % 3 * .19);
    const y = ((drift % height) + height) % height;
    ctx.globalAlpha = .12 + .31 * (.5 + .5 * Math.sin(time * 1.4 + i));
    ctx.fillStyle = i % 5 ? region.accent : '#ffe1a1';
    ctx.fillRect(Math.round(x), Math.round(y), i % 11 === 0 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function drawDepthMarks(ctx, depth, baseY, accent) {
  const { width, height } = ctx.canvas;
  const right = width - 11;
  ctx.font = '8px monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.globalAlpha = .57;
  for (let tick = Math.max(0, Math.floor(depth / 100) - 4); tick < depth / 100 + 5; tick++) {
    const y = Math.round(baseY + (tick * 100 - depth) * 1.28);
    if (y < height * .34 || y > height * .79) continue;
    ctx.fillRect(right - 5, y, 5, 1);
    ctx.fillText(tick * 100 + 'm', right - 9, y + 3);
  }
  ctx.globalAlpha = 1;
}
