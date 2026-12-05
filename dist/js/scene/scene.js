import { BOATS, CATCHES, boatAt, boatImage, catchImage } from '../fishing.js';
import { clamp, mix, ease, catchTiming, catchFrame, reelPose, TUG_COUNT } from './motion.js';
import { SeaBackdrop, drawSplash, drawWake, loadImage } from './sea.js';
import { drawCatchEnergy, drawImpact } from './celebration.js';
import { drawApproachingSharks, drawAttackingShark, drawWreckedBoat, wreckTiming, wreckFrame } from './sharks.js';

function drawSprite(ctx, image, x, y, width, height) {
  if (image.naturalWidth) ctx.drawImage(image, Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

function pixelLine(ctx, startX, startY, endX, endY, color) {
  let x = Math.round(startX);
  let y = Math.round(startY);
  const right = Math.round(endX);
  const bottom = Math.round(endY);
  const dx = Math.abs(right - x);
  const dy = -Math.abs(bottom - y);
  const sx = x < right ? 1 : -1;
  const sy = y < bottom ? 1 : -1;
  let error = dx + dy;
  ctx.fillStyle = color;
  for (;;) {
    ctx.fillRect(x, y, 1, 1);
    if (x === right && y === bottom) break;
    const next = 2 * error;
    if (next >= dy) { error += dy; x += sx; }
    if (next <= dx) { error += dx; y += sy; }
  }
}

function polyline(ctx, points, color) {
  for (let i = 1; i < points.length; i++) pixelLine(ctx, ...points[i - 1], ...points[i], color);
}

const FRAME_INTERVAL = 1000 / 60;

export class FishingScene {
  constructor(canvas, onScore) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.onScore = onScore;
    this.backdrop = new SeaBackdrop();
    this.boats = new Map(BOATS.map(boat => [boat.id, loadImage(boatImage(boat))]));
    this.fish = new Map(CATCHES.map(fish => [fish.id, loadImage(catchImage(fish))]));
    this.shadows = new Map();
    this.fisher = loadImage('./assets/angler.png');
    this.mode = 'title';
    this.score = 0;
    this.ship = BOATS[0];
    this.remaining = Infinity;
    this.reduced = false;
    this.effect = null;
    this.wreckage = null;
    this.wrongAt = -Infinity;
    this.lastFrame = -Infinity;
    this.wide = false;
    this.resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      this.wide = width >= 768;
      const span = this.wide ? 568 : Math.max(180, Math.round(width / 1.8));
      this.canvas.width = span;
      this.canvas.height = clamp(Math.round(height / width * span), 95, 580);
      this.ctx.imageSmoothingEnabled = false;
    });
    this.ctx.imageSmoothingEnabled = false;
    this.resize.observe(canvas);
    this.draw = this.draw.bind(this);
    requestAnimationFrame(this.draw);
  }

  setView(mode, score) {
    this.mode = mode;
    this.score = score;
    this.ship = boatAt(score);
    this.effect = null;
    this.wreckage = null;
    this.wrongAt = -Infinity;
    this.remaining = Infinity;
    this.onScore(score, this.ship);
  }

  setReducedMotion(value) { this.reduced = value; }
  setRemaining(ms) { this.remaining = ms ?? Infinity; }
  miss() { this.wrongAt = performance.now(); }

  wreck(callbacks) {
    this.remaining = Infinity;
    this.effect = null;
    this.wreckage = { callbacks, elapsed: 0, lastStep: performance.now(),
      timing: wreckTiming(this.reduced), phase: null };
  }

  stepWreck(now) {
    const wreck = this.wreckage;
    if (!wreck) return null;
    if (!document.hidden) wreck.elapsed += clamp(now - wreck.lastStep, 0, 160);
    wreck.lastStep = now;
    const frame = wreckFrame(wreck.elapsed, wreck.timing);
    if (frame.phase !== wreck.phase) {
      wreck.phase = frame.phase;
      wreck.callbacks.onPhase(frame.phase);
      if (frame.phase === 'impact') {
        this.score = 0;
        this.onScore(0, BOATS[0]);
        wreck.callbacks.onImpact();
      }
    }
    return frame;
  }

  react(gain, fish, quality, callbacks) {
    const nextShip = boatAt(this.score + gain);
    this.effect = {
      gain, fish, quality, callbacks, nextShip, startScore: this.score, lastStep: performance.now(), elapsed: 0,
      timing: catchTiming(quality, nextShip !== this.ship, this.reduced),
      reelTug: -1, lastTick: 0, settled: false, phase: null
    };
  }

  stepEffect(now) {
    const effect = this.effect;
    if (!effect) return null;
    // A slow or background frame must not jump over the catch reveal.
    const step = clamp(now - effect.lastStep, 0, 160);
    effect.lastStep = now;
    if (!document.hidden) effect.elapsed += step;
    const elapsed = effect.elapsed;
    const { timing, gain, startScore, callbacks } = effect;
    const frame = catchFrame(elapsed, timing, startScore, gain);
    this.score = frame.score;
    if (frame.phase !== effect.phase) {
      effect.phase = frame.phase;
      callbacks.onPhase?.(frame.phase, timing);
      if (frame.phase === 'reel') callbacks.onReel();
      if (frame.phase === 'breach') callbacks.onBreach?.();
      if (frame.phase === 'reveal') callbacks.onReveal();
      if (frame.phase === 'upgrade') callbacks.onUpgrade(effect.nextShip, this.ship);
    }
    if (frame.phase === 'reel' && !this.reduced && effect.quality >= 2) {
      const cycles = TUG_COUNT[effect.quality];
      const tug = Math.floor(frame.progress * cycles - .35);
      if (tug > effect.reelTug) {
        effect.reelTug = tug;
        callbacks.onTug?.(tug, cycles);
      }
    }
    if (frame.phase === 'reveal') {
      const fraction = clamp((frame.score - startScore) / gain);
      callbacks.onCount?.(Math.round(frame.score - startScore));
      const tick = Math.floor(fraction * (effect.quality < 2 ? 3 : 8));
      if (tick > effect.lastTick) {
        effect.lastTick = tick;
        if (fraction < 1) callbacks.onTick?.(fraction);
      }
      if (fraction >= 1 && !effect.settled) {
        effect.settled = true;
        callbacks.onSettled?.();
      }
    }
    const changed = frame.phase === 'done' ||
      frame.phase === 'upgrade' && (this.reduced || frame.progress >= .37);
    this.onScore(this.score, changed ? effect.nextShip : this.ship);
    return frame;
  }

  geometry(boat, progress, time) {
    const { width, height } = this.canvas;
    const { mode, wide } = this;
    const ratio = wide ? 1.34 : Math.min(1.16, width * .81 / boat.width);
    const scale = ratio * (.92 + .08 * progress);
    const side = mode === 'result' && wide ? .35 : wide ? .68 : .49;
    const center = Math.min(width * side, width - boat.width * scale * .50 - 23);
    const baseline = height * (this.short ? .66 : mode === 'result' ? (wide ? .69 : .40) : wide ? .65 : .59);
    const bob = (Math.sin(time * 1.85) * 1.25 + Math.sin(time * .72) * .56) * (this.reduced ? 0 : 1);
    const x = Math.round(center - boat.width * scale / 2);
    const y = Math.round(baseline + bob);
    const deck = [x + boat.deck[0] * scale, y + (boat.deck[1] - boat.waterline) * scale];
    return { x, y, deck, scale, center, width: boat.width * scale, baseline };
  }

  drawVessel(boat, layout, time, frame, quality = -1, opacity = 1) {
    const { ctx, fisher } = this;
    const { x, y, scale, deck } = layout;
    const phase = frame?.phase;
    const progress = frame?.progress ?? 0;
    const { strain, pull, stance: posture } = reelPose(phase, progress, Math.max(0, quality));
    const junk = phase === 'reveal' && quality === 0;
    const stance = junk ? 3 : posture;
    const stung = time < .28 ? Math.sin(time * Math.PI / .28) : 0;
    const personScale = this.wide ? 1.27 : 1;
    const hand = [deck[0] + 8 * personScale, deck[1] - (junk ? 9 : 11 + stance * 2) * personScale];
    const bend = this.reduced ? 0 : strain * (quality >= 2 ? 31 : 14);
    const tip = [hand[0] + 23 * personScale - bend * .16, hand[1] - 22 * personScale + bend - stung * 4 + (junk ? 14 : 0)];
    const angle = this.reduced ? 0 : strain * (.018 + Math.max(0, quality) * .016);
    const pivot = [layout.center, y];
    const rodTip = [
      pivot[0] + Math.cos(angle) * (tip[0] - pivot[0]) - Math.sin(angle) * (tip[1] - pivot[1]),
      pivot[1] + Math.sin(angle) * (tip[0] - pivot[0]) + Math.cos(angle) * (tip[1] - pivot[1])
    ];
    const landing = [Math.min(this.canvas.width - 10, Math.max(rodTip[0] + 9, x + layout.width + 8)),
      layout.baseline + 2 + (this.reduced ? 0 : Math.sin(this.lastFrame / 410) * 1.6)];
    const float = [...landing];
    if (phase === 'reel' || phase === 'hold' || phase === 'breach') {
      float[0] = mix(landing[0], hand[0] + 14, pull);
      if (quality < 2 || phase === 'breach') {
        const lift = phase === 'breach' ? progress : pull;
        float[1] = mix(landing[1], hand[1] - (quality >= 2 ? 18 : 0), ease(lift));
      } else {
        // The fish holds the line at the surface until the last heave.
        float[1] += strain * 4;
      }
    } else if (phase === 'reveal' && quality < 2) {
      float[0] = Math.min(this.canvas.width - 12, Math.max(hand[0] + 17, landing[0] - 11));
      float[1] = mix(hand[1] - 4, landing[1] - 6, Math.min(1, progress * 2));
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    if (angle) {
      ctx.translate(...pivot);
      ctx.rotate(angle);
      ctx.translate(-pivot[0], -pivot[1]);
    }
    drawSprite(ctx, this.boats.get(boat.id), x, y - boat.waterline * scale, layout.width, boat.height * scale);
    if (fisher.naturalWidth) {
      const size = Math.round(20 * personScale);
      const height = Math.round(27 * personScale);
      ctx.drawImage(fisher, stance * 20, 0, 20, 27, Math.round(deck[0] - size / 2), Math.round(deck[1] - height), size, height);
    }
    const elbow = [hand[0] + 9 * personScale, hand[1] - 12 * personScale + (junk ? 4 : 0)];
    const bow = [mix(elbow[0], tip[0], .67), mix(elbow[1], tip[1], .66) - bend * .27];
    polyline(ctx, [hand, elbow, bow, tip], '#3c3436');
    polyline(ctx, [[hand[0] + 4, hand[1] - 4], [elbow[0], elbow[1] - 1], [bow[0], bow[1] - 1],
      [tip[0] - 3, tip[1] - 1]], '#dbb47b');
    ctx.restore();
    if (phase === 'upgrade' || (phase === 'reveal' && quality >= 2)) return { landing, float };
    const slack = this.reduced || strain > .28 ? 0 : (junk ? 9 : 4) + Math.sin(this.lastFrame / 850) * 2;
    polyline(ctx, [rodTip, [mix(rodTip[0], float[0], .56), mix(rodTip[1], float[1], .56) + slack], float],
      strain > .5 ? '#f0e1ba' : '#c5c8ad');
    if (phase !== 'reveal') {
      const xx = Math.round(float[0]), yy = Math.round(float[1] + 2 * strain);
      ctx.fillStyle = '#f7e3ba';
      ctx.fillRect(xx - 1, yy - 3, 3, 4);
      ctx.fillStyle = '#e16b57';
      ctx.fillRect(xx - 1, yy - 1, 3, 3);
    }
    if (this.remaining <= 7000 && !this.effect) {
      ctx.fillStyle = '#b9f1ed';
      ctx.fillRect(Math.round(deck[0] + 10), Math.round(deck[1] - 22), 2, 4);
    }
    return { landing, float };
  }

  drawUnderwaterFish(effect, frame, layout, time) {
    if (this.reduced || effect.quality < 2 || !['reel', 'hold'].includes(frame.phase)) return;
    const fish = this.fish.get(effect.fish.id);
    if (!fish.naturalWidth) return;
    if (!this.shadows.has(effect.fish.id)) {
      const shadow = document.createElement('canvas');
      shadow.width = fish.naturalWidth;
      shadow.height = fish.naturalHeight;
      const paint = shadow.getContext('2d');
      paint.drawImage(fish, 0, 0);
      paint.globalCompositeOperation = 'source-in';
      paint.fillStyle = '#061a2e';
      paint.fillRect(0, 0, shadow.width, shadow.height);
      this.shadows.set(effect.fish.id, shadow);
    }
    const { ctx, canvas } = this;
    const tension = reelPose(frame.phase, frame.progress, effect.quality).strain;
    const span = Math.min(canvas.width * .55, 38 + effect.quality * 22);
    const tall = span * fish.naturalHeight / fish.naturalWidth;
    const center = Math.min(canvas.width - span * .55, layout.center + layout.width * .4);
    const sway = Math.sin(time * (2 + effect.quality)) * tension * 8;
    const y = layout.baseline + 8 + (1 - frame.progress) * 12;
    ctx.save();
    ctx.globalAlpha = .13 + effect.quality * .035 + tension * .10;
    ctx.drawImage(this.shadows.get(effect.fish.id), Math.round(center - span / 2 + sway),
      Math.round(y), Math.round(span), Math.round(tall));
    ctx.restore();
  }

  draw(now) {
    requestAnimationFrame(this.draw);
    if (now - this.lastFrame < FRAME_INTERVAL - 2) return;
    this.lastFrame = now;
    const { ctx, canvas, effect } = this;
    const { width, height } = canvas;
    const time = this.reduced ? 0 : now / 1000;
    this.short = height / width < .44;
    const horizon = Math.floor(height * (this.wide ? .485 : this.mode === 'result' ? .345 : .465));
    const frame = this.stepEffect(now);
    const wreck = this.wreckage;
    const wrecked = this.stepWreck(now);
    const changed = frame?.phase === 'upgrade';
    const recovering = wrecked?.phase === 'recover';
    const blend = recovering ? ease(wrecked.progress)
      : changed ? this.reduced ? 1 : ease(clamp((frame.progress - .07) / .66)) : 0;
    const nextSea = recovering ? BOATS[0].id : changed ? effect.nextShip.id : null;
    this.backdrop.draw(ctx, this.ship.id, horizon, time, this.wide, nextSea, blend);

    const layout = this.geometry(this.ship, 1, time);
    if (wrecked) {
      if (wrecked.phase === 'lunge') this.drawVessel(this.ship, layout, Infinity, null);
      else drawWreckedBoat(ctx, this.boats.get(this.ship.id), this.ship, layout, wrecked, this.reduced);
      drawAttackingShark(ctx, layout, wrecked, time, this.reduced);
      if (recovering) {
        const raft = this.geometry(BOATS[0], 1, time);
        this.drawVessel(BOATS[0], raft, Infinity, null, -1, blend);
      }
      if (wrecked.phase === 'done') {
        this.setView('play', 0);
        wreck.callbacks.complete();
      }
      return;
    }
    if (this.mode === 'play' && !effect) drawApproachingSharks(ctx, layout, this.remaining, time, this.reduced);
    if (effect) this.drawUnderwaterFish(effect, frame, layout, time);
    if (effect && !this.reduced && ['bite', 'reel', 'hold'].includes(frame?.phase)) {
      drawCatchEnergy(ctx, Math.min(width - 18, layout.center + layout.width * .5 + 8),
        layout.baseline, width, height, effect.elapsed, effect.quality, frame.phase);
    }

    const nextLayout = changed ? this.geometry(effect.nextShip, blend, time) : null;
    drawWake(ctx, layout.center, layout.baseline, nextLayout?.width ?? layout.width, time);
    const { landing, float } = this.drawVessel(
      this.ship, layout, (now - this.wrongAt) / 1000, frame, effect?.quality, 1 - blend
    );

    if (nextLayout) {
      this.drawVessel(effect.nextShip, nextLayout, Infinity, frame, -1, blend);
    }

    if (effect && frame?.phase === 'bite' && !this.reduced && effect.quality > 0) {
      drawSplash(ctx, landing[0], landing[1], frame.progress, effect.quality);
    }
    if (effect?.quality >= 2 && frame?.phase === 'reel' && !this.reduced) {
      const splash = (frame.progress * TUG_COUNT[effect.quality] + .65) % 1;
      drawSplash(ctx, float[0], float[1], splash, effect.quality - 1);
    }
    if (effect && frame?.phase === 'breach') {
      const fish = this.fish.get(effect.fish.id);
      const span = (30 + effect.quality * 15) * (.8 + frame.progress * .5);
      const aspect = fish.naturalWidth / fish.naturalHeight || 2;
      drawSplash(ctx, landing[0], landing[1], frame.progress, effect.quality);
      drawSprite(ctx, fish, float[0] - span * .63, float[1] - span / aspect, span, span / aspect);
      drawImpact(ctx, landing[0], landing[1], frame.progress * effect.timing.breach, effect.quality);
    }
    if (effect && frame?.phase === 'reveal' && effect.quality < 2) {
      const fish = this.fish.get(effect.fish.id);
      const span = effect.quality ? 28 : 20;
      const aspect = fish.naturalWidth / fish.naturalHeight || 2;
      const sway = this.reduced ? 0 : (1 - frame.progress) * Math.sin(frame.progress * 12) * (effect.quality ? 9 : 4);
      if (!this.reduced && effect.quality) drawSplash(ctx, landing[0], landing[1], frame.progress, effect.quality);
      drawSprite(ctx, fish, float[0] - span / 2 + sway, float[1] + 2, span, span / aspect);
    }
    if (frame?.phase === 'done') {
      this.ship = effect.nextShip;
      this.effect = null;
      effect.callbacks.complete();
    }
  }
}
