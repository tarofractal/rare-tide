function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index) ctx.lineTo(Math.round(x), Math.round(y));
    else ctx.moveTo(Math.round(x), Math.round(y));
  });
  ctx.closePath();
  ctx.fill();
}

export function drawBat(ctx, x, y, scale, time, phase, charge, quality) {
  const charging = phase === 'charge' || phase === 'hush';
  const diving = phase === 'drop' && quality >= 2;
  const sad = quality === 0 && ['drop', 'settle'].includes(phase);
  let fold = 1;
  if (charging) fold = 1 - charge * .74;
  if (diving) fold = .19;
  if (sad) fold = .65;
  const wingY = sad ? 10 : diving ? -8 : Math.sin(time * 6.2) * 4;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    const wing = [[4, -4], [13 * fold, -14 + wingY], [24 * fold, -13 + wingY],
      [36 * fold, -5 + wingY], [28 * fold, -3 + wingY], [25 * fold, 6 + wingY],
      [18 * fold, 2 + wingY], [14 * fold, 10 + wingY], [8, 4], [4, 9]];
    polygon(ctx, wing, '#070f1b');
    polygon(ctx, wing.map(([xx, yy]) => [xx * .91, yy * .86]), '#a08b9d');
    polygon(ctx, [[5, -2], [13 * fold, -10 + wingY], [23 * fold, -9 + wingY],
      [18 * fold, 2 + wingY], [12 * fold, 4 + wingY]], '#635b7d');
    ctx.fillStyle = '#d0b5ba';
    ctx.fillRect(Math.round(10 * fold), Math.round(-9 + wingY), Math.max(2, Math.round(10 * fold)), 2);
    ctx.restore();
  }
  polygon(ctx, [[-8, -3], [-9, -16], [-3, -11], [3, -11], [9, -16], [8, -2],
    [9, 8], [4, 15], [-4, 15], [-9, 8]], '#080f1b');
  polygon(ctx, [[-6, -3], [-7, -12], [-2, -8], [3, -8], [7, -12], [6, -1],
    [7, 8], [3, 12], [-3, 12], [-7, 7]], '#8a7894');
  ctx.fillStyle = '#c29baa';
  ctx.fillRect(-5, -8, 2, 4);
  ctx.fillRect(4, -8, 2, 4);
  ctx.fillStyle = '#c0adac';
  ctx.fillRect(-4, 4, 8, 4);
  ctx.fillStyle = charging ? '#fff4d3' : '#e1f1cd';
  ctx.fillRect(-5, -2, 3, sad ? 1 : 3);
  ctx.fillRect(3, -2, 3, sad ? 1 : 3);
  if (!sad) {
    ctx.fillStyle = '#162332';
    ctx.fillRect(-3, -1, 1, 2);
    ctx.fillRect(3, -1, 1, 2);
  }
  ctx.fillStyle = '#e4b3ba';
  ctx.fillRect(0, 2, 2, 2);
  ctx.fillStyle = '#cfb7ba';
  ctx.fillRect(-4, 12, 2, 3);
  ctx.fillRect(3, 12, 2, 3);
  ctx.restore();
}
