import { clamp } from './motion.js';
import { WATERS } from '../voyage.js';
import { drawCoast, drawWeather, gradient } from './coasts.js';

export function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}

function plate(ctx, image, x, y, width, height, focus) {
  if (!image.naturalWidth) return false;
  const crop = Math.min(image.naturalWidth, Math.round(image.naturalHeight * width / height));
  const left = Math.max(0, Math.min(image.naturalWidth - crop, Math.round(image.naturalWidth * focus - crop * focus)));
  ctx.drawImage(image, left, 0, crop, image.naturalHeight, x, y, width, height);
  return true;
}

export class SeaBackdrop {
  constructor() {
    this.sky = loadImage('./assets/ocean-sky.webp');
    this.water = loadImage('./assets/ocean-water.webp');
    this.plates = new Map();
  }

  getPlate(id, width, height, horizon, wide) {
    const key = [width, height, horizon, wide, this.sky.naturalWidth, this.water.naturalWidth].join(':');
    if (key !== this.key) {
      this.plates.clear();
      this.key = key;
    }
    if (this.plates.has(id)) return this.plates.get(id);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = false;
    const route = WATERS[id];
    const focus = wide ? .54 : .68;
    if (id !== 'raft' || !plate(ctx, this.sky, 0, 0, width, horizon, focus)) {
      gradient(ctx, width, 0, horizon, route.sky);
    }
    const seaHeight = height - horizon;
    if (!plate(ctx, this.water, 0, horizon, width, seaHeight, focus)) {
      gradient(ctx, width, horizon, seaHeight, route.sea);
    } else if (route.tint) {
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = route.tint;
      ctx.fillRect(0, horizon, width, seaHeight);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = id === 'liner' ? .48 : .24;
      gradient(ctx, width, horizon, seaHeight, route.sea);
      ctx.globalAlpha = 1;
    }
    drawCoast(ctx, id, width, horizon);
    this.plates.set(id, canvas);
    return canvas;
  }

  draw(ctx, id, horizon, time, wide, next, blend = 0) {
    const { width, height } = ctx.canvas;
    ctx.drawImage(this.getPlate(id, width, height, horizon, wide), 0, 0);
    if (next) {
      ctx.globalAlpha = blend;
      ctx.drawImage(this.getPlate(next, width, height, horizon, wide), 0, 0);
      ctx.globalAlpha = 1;
    }
    const visible = blend >= .5 && next ? next : id;
    drawFoam(ctx, WATERS[visible], visible, width, height, horizon, time);
    drawWeather(ctx, visible, width, height, horizon, time);
  }
}

function drawFoam(ctx, route, id, width, height, horizon, time) {
  // Deterministic bands of foam drift at speeds proportional to their foreground position.
  const rough = id === 'dreadnought';
  const fast = rough || id === 'sailboat';
  ctx.globalAlpha = rough ? .42 : .28;
  for (let i = 0; i < (rough ? 156 : 114); i++) {
    const z = ((i * 57 % 109) / 109) ** 1.2;
    const x = ((i * 79.3 + time * (4 + z * 19) * (fast ? 2.1 : 1)) % (width + 38)) - 19;
    const y = horizon + Math.round(4 + z * (height - horizon - 5) + Math.sin(time * (rough ? 2.3 : .85) + i) * (.2 + (rough ? 5 : 1.4) * z));
    const run = Math.round(2 + (i % 7) * (.32 + z * (rough ? 4 : 2)));
    ctx.fillStyle = i % 4 === 0 ? route.foam : z > .6 ? '#548894' : '#9cb5ba';
    ctx.fillRect(Math.floor(x), y, run, 1);
    if (rough && i % 7 === 0) ctx.fillRect(Math.floor(x + 3), y - 1, Math.max(2, run - 4), 1);
  }
  ctx.globalAlpha = 1;

  if (id === 'liner' || rough) return;
  ctx.fillStyle = '#4f4c58';
  for (let i = 0; i < 4; i++) {
    const cycle = (time * 7 + i * width * .095) % (width + 26);
    const x = Math.floor(width - cycle + 12);
    const y = Math.floor(horizon * (.32 + i * .035) + Math.sin(time * .6 + i) * 3);
    const wing = Math.sin(time * 3 + i) > .2 ? -1 : 1;
    ctx.fillRect(x - 4, y + wing, 3, 1);
    ctx.fillRect(x - 1, y, 2, 1);
    ctx.fillRect(x + 1, y + wing, 3, 1);
  }
}

export function drawWake(ctx, x, y, width, time, intensity = 1) {
  for (let i = 0; i < 12; i++) {
    const wave = i / 12;
    const drift = .6 + .45 * Math.sin(i * 4 + time * 1.2);
    const yy = Math.round(y + wave * 14 + Math.sin(time * 1.8 + i) * 1.8);
    const xx = Math.round(x + (wave - .45) * width * 1.05 + Math.sin(i * 2 + time) * 13);
    const span = Math.round(5 + width * (.076 + .09 * drift));
    ctx.globalAlpha = clamp((.12 + drift * .31) * intensity);
    ctx.fillStyle = i % 3 ? '#abd2cb' : '#efe1ba';
    ctx.fillRect(xx - span / 2 | 0, yy, span, 1);
    ctx.fillRect(xx + span / 2 + 3 | 0, yy + 1, 4 + i % 4, 1);
  }
  ctx.globalAlpha = 1;
}

export function drawSplash(ctx, x, y, progress, quality) {
  const t = clamp(progress);
  const spread = 11 + Math.max(0, quality) * 13;
  ctx.globalAlpha = (1 - t) * .72;
  ctx.strokeStyle = '#cfe8cf';
  ctx.beginPath();
  ctx.ellipse(x, y, 3 + spread * (t + .15), 1 + (3 + quality) * t, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e2f0d9';
  for (let i = 0; i < 7 + quality * 5; i++) {
    const offset = ((i * 123 % 79) / 79 - .5) * spread * 2.5;
    const drag = .3 + (i * 71 % 41) / 44;
    const xx = x + offset * t;
    const yy = y - drag * spread * Math.sin(t * Math.PI) + (i % 2) * 3;
    ctx.fillRect(Math.round(xx), Math.round(yy), i % 6 === 0 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
}
