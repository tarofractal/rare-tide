import { regionAt } from '../cave.js';
import { clamp, ease, diveTiming, diveFrame } from './dive-motion.js';
import { drawBat } from './bat.js';
import { drawCavern, drawDepthMarks, loadCavernArt, noise } from './cavern.js';

const COLORS = ['#aaa79e', '#b5d8ad', '#8dd8ed', '#dcb5fb', '#ffd078'];
const BAT_X = { title: .56, play: .64, result: .32 };

export class CaveScene {
  constructor(canvas, onDepth) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.paintings = loadCavernArt();
    this.onDepth = onDepth;
    this.depth = 0;
    this.mode = 'title';
    this.effect = null;
    this.reduced = false;
    this.lastFrame = -Infinity;
    this.wrongAt = -Infinity;
    this.resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      this.wide = width >= 768;
      canvas.width = this.wide ? 640 : Math.max(185, Math.round(width / 1.75));
      canvas.height = Math.max(140, Math.round(height / width * canvas.width));
      this.ctx.imageSmoothingEnabled = false;
    });
    this.resize.observe(canvas);
    this.draw = this.draw.bind(this);
    requestAnimationFrame(this.draw);
  }

  setView(mode, depth) {
    this.mode = mode;
    this.depth = depth;
    this.effect = null;
    this.wrongAt = -Infinity;
    this.onDepth(depth, regionAt(depth));
  }

  setReducedMotion(value) { this.reduced = value; }
  setRemaining() {}
  miss() { this.wrongAt = performance.now(); }

  react(gain, quality, callbacks) {
    this.effect = {
      gain, quality, callbacks, startDepth: this.depth, elapsed: 0,
      lastStep: performance.now(), timing: diveTiming(quality, this.reduced), phase: null, tick: -1
    };
  }

  stepEffect(now) {
    const effect = this.effect;
    if (!effect) return null;
    if (!document.hidden) effect.elapsed += clamp(now - effect.lastStep, 0, 100);
    effect.lastStep = now;
    const frame = diveFrame(effect.elapsed, effect.timing, effect.startDepth, effect.gain);
    this.depth = frame.depth;
    if (frame.phase !== effect.phase) {
      effect.phase = frame.phase;
      effect.callbacks.onPhase?.(frame.phase);
      if (frame.phase === 'drop') effect.callbacks.onDrop?.();
      if (frame.phase === 'settle') effect.callbacks.onLand?.();
    }
    this.onDepth(this.depth, regionAt(this.depth));
    if (frame.phase === 'drop' && effect.quality >= 2) {
      const fraction = (frame.depth - effect.startDepth) / effect.gain;
      const tick = Math.floor(fraction * 6);
      if (tick > effect.tick) {
        effect.tick = tick;
        if (tick > 0 && tick < 6) effect.callbacks.onTick?.(fraction);
      }
    }
    return frame;
  }

  draw(now) {
    requestAnimationFrame(this.draw);
    if (now - this.lastFrame < 1000 / 60 - 2) return;
    this.lastFrame = now;
    const { ctx, canvas } = this;
    const { width, height } = canvas;
    const effect = this.effect;
    const frame = this.stepEffect(now);
    const phase = frame?.phase ?? 'idle';
    const quality = effect?.quality ?? -1;
    const progress = frame?.progress ?? 0;
    const time = this.reduced ? 0 : now / 1000;
    const side = this.wide ? BAT_X[this.mode] : .5;
    const x = width * side;
    const baseY = height * (this.mode === 'title' && !this.wide ? .53 : .58);
    const charge = phase === 'charge' ? ease(progress) : phase === 'hush' ? 1 : 0;
    const landing = phase === 'settle' && quality >= 2
      ? Math.sin(progress * Math.PI * 2) * (1 - progress) * quality * 2 : 0;
    const pullback = this.reduced ? 0 : charge * 8;
    const camera = this.depth - pullback + (this.reduced ? 0 : landing);
    const rush = !this.reduced && phase === 'drop' ? Math.sin(progress * Math.PI) : 0;
    const region = regionAt(this.depth);
    drawCavern(ctx, this.paintings, { camera, depth: this.depth, region, time, rush: quality >= 2 ? rush : 0 });
    if (this.mode === 'play' && this.wide) drawDepthMarks(ctx, this.depth, baseY, region.accent);

    let fall = 0;
    if (!this.reduced && phase === 'drop') {
      fall = Math.sin(progress * Math.PI) * (quality >= 2 ? 26 + quality * 3 : quality === 0 ? 3 : 10);
    }
    const idle = !this.reduced && !['charge', 'hush', 'drop'].includes(phase);
    const batY = baseY - pullback * 2 + fall + (idle ? Math.sin(time * 2.4) * 3 : 0);
    const scale = this.wide ? 1.3 : .88;

    if (!this.reduced && quality >= 2) {
      const color = COLORS[quality];
      if (phase === 'charge' || phase === 'hush') {
        for (let i = 0; i < 16 + quality * 3; i++) {
          const angle = i * 2.39996;
          const inward = phase === 'hush' ? .9 : (effect.elapsed / 720 + i * .13) % 1;
          const distance = (24 + quality * 5) * (1.5 - inward);
          ctx.globalAlpha = (.25 + inward * .5) * (.4 + charge * .6);
          ctx.fillStyle = color;
          ctx.fillRect(Math.round(x + Math.cos(angle) * distance), Math.round(batY + Math.sin(angle) * distance * .75), 2, 2);
        }
      }
      if (phase === 'drop') {
        ctx.fillStyle = color;
        for (let i = 0; i < 14 + quality * 5; i++) {
          const drift = noise(i, 3) * height - effect.elapsed * (.35 + noise(i, 1) * .8);
          const y = ((drift % height) + height) % height;
          const px = width * (.26 + noise(i, 17) * .47);
          ctx.globalAlpha = rush * (.16 + noise(i, 7) * .3);
          ctx.fillRect(Math.round(px), Math.round(y), 1, Math.round(8 + rush * quality * 11));
        }
        for (let tail = 4; tail >= 1; tail--) {
          ctx.globalAlpha = (1 - tail / 5) * rush * .15;
          drawBat(ctx, x, batY - tail * 15, scale * .85, time, 'drop', 0, quality);
        }
      }
      if (phase === 'settle') {
        ctx.strokeStyle = color;
        ctx.globalAlpha = clamp(1 - progress * 2) * .65;
        ctx.beginPath();
        ctx.ellipse(x, baseY + 18, 18 + progress * quality * 90, 5 + progress * quality * 18, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < quality * 8; i++) {
          const angle = i * 2.39996;
          const radius = progress * (35 + quality * 12);
          ctx.fillStyle = i % 3 ? color : '#eee2bc';
          ctx.fillRect(Math.round(x + Math.cos(angle) * radius),
            Math.round(baseY + Math.sin(angle) * radius * .5 + progress * progress * 12), 2, 2);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (quality === 0 && phase === 'settle') {
      ctx.fillStyle = '#b6c4b9';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('...', Math.round(x + 31), Math.round(batY - 10));
      ctx.fillStyle = '#7b9b9c';
      ctx.fillRect(Math.round(x + 21), Math.round(batY - 1), 2, 4);
    }
    const sinceWrong = now - this.wrongAt;
    const miss = !this.reduced && sinceWrong < 240
      ? (1 - sinceWrong / 240) * Math.sin(sinceWrong / 24) * 3 : 0;
    drawBat(ctx, x + miss, batY, scale, time, phase, charge, quality);
    if (frame?.phase === 'done') {
      this.effect = null;
      effect.callbacks.complete();
    }
  }
}
