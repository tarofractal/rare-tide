import { clamp } from './motion.js';

const COLORS = ['#e8ded8', '#b5e19a', '#8dd8ed', '#dcb5fb', '#ffd078'];

export function drawCatchEnergy(ctx, x, y, width, height, elapsed, quality, phase) {
  if (quality < 2) return;
  ctx.save();
  const charge = clamp(elapsed / (650 + quality * 70));
  const radius = 14 + quality * 7;
  ctx.fillStyle = COLORS[quality];
  // Square motes move toward the float, then pause just before the reveal.
  for (let i = 0; i < 10 + quality * 4; i++) {
    const angle = i * 2.39996;
    const cycle = phase === 'hold' ? .86 : (elapsed / 900 + i * .117) % 1;
    const distance = radius * (1.6 - cycle);
    ctx.globalAlpha = charge * (.18 + cycle * .45);
    ctx.fillRect(Math.round(x + Math.cos(angle) * distance),
      Math.round(y + Math.sin(angle) * distance * .36), cycle > .6 ? 2 : 1, 1);
  }
  ctx.globalAlpha = charge * .13;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = .8;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(quality === 4 ? '!!' : '!', Math.round(x), Math.round(y - 22 - charge * 7));
  ctx.restore();
}

export function drawImpact(ctx, x, y, elapsed, quality) {
  const progress = clamp(elapsed / (420 + quality * 70));
  if (progress >= 1) return;
  ctx.save();
  const radius = (9 + quality * 10) * (1 - (1 - progress) ** 3);
  ctx.globalAlpha = (1 - progress) * .85;
  ctx.strokeStyle = COLORS[quality];
  ctx.lineWidth = progress < .18 ? 2 : 1;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 2.2, radius * .38, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12 + quality * 7; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const distance = radius * (.65 + (i % 5) * .22);
    ctx.fillStyle = i % 3 ? COLORS[quality] : '#fff7df';
    const size = 1 + (i % 4 === 0 ? 2 : 0);
    ctx.fillRect(Math.round(x + Math.cos(angle) * distance * 1.7),
      Math.round(y - Math.abs(Math.sin(angle)) * distance + progress * progress * 16), size, size);
  }
  ctx.restore();
}
