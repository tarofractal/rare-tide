import { clamp, ease, mix } from './motion.js';
import { drawSplash } from './sea.js';

export const SHARK_WARNING_TIME = 8_000;
export const sharkPressure = remaining => clamp(1 - remaining / SHARK_WARNING_TIME);

export function wreckTiming(reduced = false) {
  return reduced ? { lunge: 0, impact: 200, sink: 0, recover: 650 }
    : { lunge: 440, impact: 360, sink: 740, recover: 700 };
}

export function wreckFrame(elapsed, timing) {
  let start = 0;
  for (const [phase, duration] of Object.entries(timing)) {
    if (elapsed < start + duration) return { phase, progress: clamp((elapsed - start) / duration) };
    start += duration;
  }
  return { phase: 'done', progress: 1 };
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index) ctx.lineTo(Math.round(x), Math.round(y));
    else ctx.moveTo(Math.round(x), Math.round(y));
  }
  ctx.closePath();
  ctx.fill();
}

export function drawShark(ctx, x, y, size, time, mouth = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(size / 80, size / 80);
  const tail = Math.sin(time * 5) * 3;
  polygon(ctx, [[-34, 0], [-50, -16 + tail], [-47, -1], [-50, 12 + tail], [-32, 6]], '#344f67');
  polygon(ctx, [[-30, -5], [-11, -12], [-5, -28], [6, -9], [21, -8], [36, -2],
    [41, 4], [27, 12], [-13, 12], [-33, 5]], '#7292a5');
  polygon(ctx, [[-30, -5], [-11, -12], [-5, -28], [-4, -10], [19, -7], [34, -2],
    [13, -2], [-13, -2]], '#b5ced0');
  polygon(ctx, [[-27, 5], [0, 5], [27, 2], [40, 4], [27, 12], [-13, 12]], '#dce5d8');
  polygon(ctx, [[-7, 3], [8, 3], [-3, 20], [-9, 9]], '#415f78');
  polygon(ctx, [[17, 7], [39, 3], [31, 9 + mouth * 8], [21, 10 + mouth * 5]], '#1c2839');
  ctx.fillStyle = '#fff2cc';
  for (let i = 0; i < 5; i++) ctx.fillRect(22 + i * 3, 5 + Math.floor((4 - i) / 3), 1, 2 + mouth * 2);
  ctx.fillStyle = '#101e32';
  ctx.fillRect(24, -2, 3, 2);
  ctx.fillStyle = '#fff6cf';
  ctx.fillRect(25, -2, 1, 1);
  ctx.fillStyle = '#435e73';
  for (let i = 0; i < 3; i++) ctx.fillRect(11 + i * 3, -1, 1, 5);
  ctx.restore();
}

export function drawApproachingSharks(ctx, layout, remaining, time, reduced) {
  const pressure = sharkPressure(remaining);
  if (!pressure) return;
  const { width } = ctx.canvas;
  const approach = reduced ? Math.ceil(pressure * 3) / 3 : ease(pressure);
  const target = layout.center - layout.width * .22;
  for (let i = 0; i < 3; i++) {
    const lead = clamp(approach - i * .18);
    const x = mix(-30 - i * 70, target - i * 46, lead);
    const y = layout.baseline + (i ? 22 + i * 12 : 6) + Math.sin(time * 2 + i) * 2;
    const size = i ? 37 : 64 + pressure * 24;
    ctx.globalAlpha = i ? .26 + pressure * .32 : .46 + pressure * .5;
    drawShark(ctx, x, y + 12, size, time);
    if (!i) {
      ctx.globalAlpha = .8;
      polygon(ctx, [[x - 8, y + 2], [x + 1, y - 13], [x + 9, y + 2]], '#b4ced0');
      ctx.fillStyle = '#d8e8dc';
      ctx.fillRect(Math.round(x - 15), Math.round(y + 3), 28 + Math.round(pressure * 13), 1);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawWreckedBoat(ctx, image, boat, layout, frame, reduced) {
  if (!image.naturalWidth) return;
  const { phase, progress } = frame;
  const sinking = phase === 'sink' ? ease(progress) : phase === 'recover' ? 1 : 0;
  const split = phase === 'impact' ? ease(progress) : 1;
  const offset = reduced ? 0 : split * 6 + sinking * 15;
  const drop = reduced ? 0 : sinking * Math.max(46, boat.height * layout.scale * .75);
  const cut = Math.round(boat.width * .52);
  const top = layout.y - boat.waterline * layout.scale;
  for (const side of [-1, 1]) {
    const sourceX = side < 0 ? 0 : cut;
    const span = side < 0 ? cut : boat.width - cut;
    ctx.save();
    ctx.globalAlpha = 1 - sinking;
    ctx.translate(layout.center + side * offset, top + boat.height * layout.scale / 2 + drop);
    ctx.rotate(reduced ? 0 : side * (.12 * split + sinking * .45));
    ctx.drawImage(image, sourceX, 0, span, boat.height,
      (sourceX - boat.width / 2) * layout.scale, -boat.height * layout.scale / 2,
      span * layout.scale, boat.height * layout.scale);
    ctx.restore();
  }
  if (reduced) return;
  const flight = phase === 'impact' ? progress * .4 : .4 + sinking * .6;
  ctx.globalAlpha = 1 - sinking;
  for (let i = 0; i < 19; i++) {
    const direction = i % 2 ? -1 : 1;
    const x = layout.center + direction * flight * (12 + i * 4);
    const y = layout.baseline - Math.sin(flight * Math.PI) * (12 + i % 5 * 7) + sinking * 32;
    ctx.fillStyle = i % 3 ? '#be9d73' : '#a7c6cb';
    ctx.fillRect(Math.round(x), Math.round(y), 3 + i % 4, 1 + i % 2);
  }
  ctx.globalAlpha = 1;
}

export function drawAttackingShark(ctx, layout, frame, time, reduced) {
  const { phase, progress } = frame;
  const size = Math.min(ctx.canvas.width * .63, Math.max(100, layout.width * .68));
  const lead = phase === 'lunge' ? ease(progress) : 1;
  const x = mix(layout.center - layout.width * .7 - 60, layout.center, lead);
  const escape = phase === 'sink' ? ease(progress) : phase === 'recover' ? 1 : 0;
  const leap = phase === 'lunge' ? Math.sin(progress * Math.PI) * 14 : phase === 'impact' ? 10 : 0;
  ctx.globalAlpha = 1 - escape;
  drawShark(ctx, x, layout.baseline + size * .08 - (reduced ? 0 : leap) + escape * 40,
    size, time, phase === 'impact' ? 1 : lead);
  ctx.globalAlpha = 1;
  if (!reduced && phase === 'impact') drawSplash(ctx, layout.center, layout.baseline, progress, 4);
}
