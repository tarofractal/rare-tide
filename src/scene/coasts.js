const TAU = Math.PI * 2;

export function grain(index, salt = 0) {
  return ((Math.imul(index + 41, 48271) ^ Math.imul(salt + 7, 69621)) >>> 0) % 997 / 997;
}

function block(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shape(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(Math.round(x), Math.round(y)) : ctx.moveTo(Math.round(x), Math.round(y)));
  ctx.closePath();
  ctx.fill();
}

export function gradient(ctx, width, y, height, colors) {
  const shade = ctx.createLinearGradient(0, y, 0, y + height);
  colors.forEach((color, i) => shade.addColorStop(i / (colors.length - 1), color));
  ctx.fillStyle = shade;
  ctx.fillRect(0, y, width, height);
}

function banks(ctx, width, horizon, color, height, seed) {
  const samples = 28;
  const outline = Array.from({ length: samples + 1 }, (_, i) => {
    const x = i / samples;
    const envelope = Math.max(0, Math.cos(x * Math.PI) ** 2 - .14);
    return [x * width, horizon - height * envelope * (.34 + grain(i, seed) * .66)];
  });
  shape(ctx, [...outline, [width, horizon + 2], [0, horizon + 2]], color);
}

function clouds(ctx, width, horizon, colors, seed, scale = 1) {
  for (let i = 0; i < 18; i++) {
    const span = width * (.07 + grain(i, seed) * .24) * scale;
    const x = width * grain(i, seed + 47) - span * .36;
    const y = horizon * (.09 + grain(i, seed + 99) * .69);
    const tall = 3 + span * .16;
    const bands = 4 + i % 3;
    for (let j = 0; j < bands; j++) {
      const rowWidth = span * (.28 + .67 * Math.sin((j + 1) / (bands + 1) * Math.PI));
      const shifted = x + (span - rowWidth) * .47 + grain(j, i + seed) * span * .22;
      block(ctx, shifted, y + j * tall / bands, rowWidth, Math.max(2, tall / bands - .7), colors[j < bands / 2 ? 0 : 1]);
    }
  }
}

function reflection(ctx, x, y, width, length, color, seed) {
  ctx.save();
  for (let i = 0; i < length; i += 2) {
    const fade = 1 - i / length;
    const span = 2 + grain(i, seed) * width * (1 + i / length);
    if (grain(i, seed + 81) < .22) continue;
    ctx.globalAlpha = fade ** 2 * .60;
    block(ctx, x + (grain(i, seed + 29) - .5) * width - span / 2, y + i, span, 1, color);
  }
  ctx.restore();
}

function lighthouse(ctx, width, horizon) {
  const x = width * .22;
  const land = horizon - 13;
  shape(ctx, [[0,horizon],[0,horizon-18],[width*.07,horizon-29],[width*.12,horizon-35],
    [width*.21,horizon-30],[width*.26,horizon-14],[width*.35,horizon-4],[width*.4,horizon]], '#194e56');
  shape(ctx, [[0,horizon+1],[width*.07,horizon-12],[width*.20,horizon-15],[width*.25,horizon-11],
    [width*.34,horizon-4],[width*.43,horizon+3]], '#143843');
  for (let i = 0; i < 15; i++) {
    const xx = width * (.025 + grain(i, 14) * .14);
    const h = 4 + i % 6 * 2;
    const y = land - Math.round(grain(i, 5) * 12);
    block(ctx, xx, y - h, 2, h, '#203f47');
    block(ctx, xx - h / 4, y - h / 2, h / 2 + 1, h / 2, '#203f47');
  }
  shape(ctx, [[x-8,land+1],[x-5,land-36],[x+5,land-36],[x+8,land+1]], '#e0d5b9');
  shape(ctx, [[x-7,land-9],[x-6,land-19],[x+6,land-19],[x+7,land-9]], '#ad6563');
  block(ctx, x+1, land-35, 3, 35, '#827c78aa');
  block(ctx, x-7, land-44, 14, 8, '#203f4b');
  block(ctx, x-5, land-43, 10, 6, '#ffdf9a');
  block(ctx, x-9, land-36, 18, 2, '#102f3e');
  shape(ctx, [[x-9,land-44],[x,land-52],[x+9,land-44]], '#193f4c');
  block(ctx, x-1, land-56, 2, 5, '#254653');
  block(ctx, x-2, land-10, 4, 5, '#254453');
  block(ctx, width*.31, horizon-5, width*.16, 2, '#2d4549');
  for (let i = 0; i < 4; i++) block(ctx, width * (.33 + i * .039), horizon - 6, 2, 10, '#2d4549');
  reflection(ctx, x+3, horizon+2, 24, 46, '#f2cf97', 6);
}

function sailedBoat(ctx, x, y, size, front, canvasColor) {
  const s = size / 20;
  shape(ctx, [[x-8*s,y],[x+12*s,y],[x+8*s,y+3*s],[x-5*s,y+3*s]], front);
  block(ctx, x, y-22*s, Math.max(1, s), 22*s, front);
  shape(ctx, [[x-1*s,y-21*s],[x-2*s,y-3*s],[x-12*s,y-3*s]], canvasColor);
  shape(ctx, [[x+2*s,y-17*s],[x+3*s,y-3*s],[x+11*s,y-3*s]], '#e6e8d9');
}

function harbor(ctx, width, horizon) {
  const moonX = width * .59;
  const moonY = horizon * .31;
  ctx.fillStyle = '#f5d9a9';
  ctx.beginPath(); ctx.arc(moonX, moonY, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#232a4f';
  ctx.beginPath(); ctx.arc(moonX + 5, moonY - 4, 10, 0, TAU); ctx.fill();
  for (let i = 0; i < 76; i++) {
    if (grain(i, 92) < .21) continue;
    block(ctx, grain(i, 37) * width, horizon * (.07 + grain(i, 94) * .61),
      1, 1, i % 12 ? '#aeb6d3a9' : '#fff1c8');
  }
  let x = -4;
  for (let i = 0; x < width; i++) {
    const span = 6 + grain(i, 85) * 14;
    const edge = .4 + .6 * Math.cos((x / width) * Math.PI * 1.35) ** 2;
    const height = (8 + grain(i, 84) * 49) * edge;
    const y = horizon - height;
    block(ctx, x, y, span, height, i % 2 ? '#282947' : '#33304e');
    if (i % 5 === 0) block(ctx, x + span / 2, y - 6, 1, 6, '#3c3a52');
    for (let row = 4; row < height - 1; row += 5) {
      for (let col = 3; col < span - 1; col += 4) {
        if (grain(i * 7 + row + col, 39) > .59) block(ctx, x + col, y + row, 1, 2, i % 3 ? '#e7b794' : '#eaa6bb');
      }
    }
    const reflectionColor = i % 2 ? '#e4a981' : '#d492ae';
    if (i % 2) reflection(ctx, x + span / 2, horizon + 2, span * .8, 21 + i % 6 * 5, reflectionColor, i);
    x += span + (i % 3 === 2 ? 2 : 0);
  }
  block(ctx, 0, horizon - 1, width, 3, '#232a44');
  for (let i = 0; i < width; i += 11) block(ctx, i, horizon - 1, 3, 1, '#ffd1a8');
  reflection(ctx, moonX, horizon + 19, 25, 70, '#e3bcc3', 87);
}

function escort(ctx, x, y, scale, front) {
  const point = (a, b) => [x + a * scale, y + b * scale];
  shape(ctx, [[-51,-5],[-35,-6],[-26,-12],[13,-12],[22,-8],[51,-9],[36,3],[-38,3]].map(p => point(...p)), front);
  block(ctx, x - 17 * scale, y - 21 * scale, 20 * scale, 11 * scale, front);
  block(ctx, x - 11 * scale, y - 29 * scale, 12 * scale, 9 * scale, front);
  block(ctx, x - 6 * scale, y - 40 * scale, 2 * scale, 16 * scale, front);
  block(ctx, x - 12 * scale, y - 36 * scale, 13 * scale, 1, front);
  block(ctx, x + 10 * scale, y - 25 * scale, 7 * scale, 14 * scale, front);
  for (let i = 0; i < 4; i++) block(ctx, x + (i * 4 - 15) * scale, y - 16 * scale, 1, 1, '#b5c4a5');
  block(ctx, x - 6 * scale, y - 41 * scale, 2, 1, '#d1c49e');
}

export function drawCoast(ctx, id, width, horizon) {
  if (id === 'wooden') {
    clouds(ctx, width, horizon, ['#c6e2c658', '#e5caa05c'], 12, .7);
    banks(ctx, width, horizon, '#477374', 57, 32);
    lighthouse(ctx, width, horizon);
  } else if (id === 'sailboat') {
    clouds(ctx, width, horizon, ['#e3f2eea8', '#c2dbe0a8'], 83, .92);
    banks(ctx, width, horizon, '#5495b0', 23, 14);
    sailedBoat(ctx, width * .24, horizon + 2, 22, '#275977', '#fff2d6');
    sailedBoat(ctx, width * .43, horizon + 15, 12, '#2d6891', '#f3e0bf');
    sailedBoat(ctx, width * .87, horizon + 8, 19, '#286480', '#fff0cc');
  } else if (id === 'trawler') {
    banks(ctx, width, horizon, '#647b81', 28, 56);
    banks(ctx, width, horizon + 4, '#455f68', 17, 94);
    clouds(ctx, width, horizon, ['#b9c8c13a', '#96a8ae44'], 17, 1.6);
    for (let i = 0; i < 5; i++) {
      const x = width * (.16 + i * .166);
      const y = horizon + 7 + grain(i, 5) * 37;
      block(ctx, x - 4, y, 9, 3, '#b38562');
      block(ctx, x - 3, y + 3, 7, 2, '#243c46');
      block(ctx, x, y - 11, 1, 12, '#2e4b52');
      block(ctx, x + 1, y - 10, 5, 2, '#dba66f');
      reflection(ctx, x, y + 5, 9, 22, '#e8bb8c', i + 3);
    }
  } else if (id === 'liner') {
    clouds(ctx, width, horizon, ['#6d688045', '#8f6a8c38'], 47, 1.25);
    harbor(ctx, width, horizon);
  } else if (id === 'dreadnought') {
    clouds(ctx, width, horizon, ['#101c2b99', '#273c4e99'], 78, 1.85);
    clouds(ctx, width, horizon, ['#6982913e', '#53717a68'], 91, 1.18);
    escort(ctx, width * .18, horizon + 8, Math.min(1.02, width / 350), '#203642');
    escort(ctx, width * .84, horizon + 5, Math.min(.73, width / 470), '#263d48');
    if (width > 300) escort(ctx, width * .42, horizon - 1, .40, '#3c535d');
    reflection(ctx, width * .18, horizon + 11, width * .14, 38, '#b1c6b0', 45);
  }
}

function lighthouseSweep(ctx, width, horizon, time) {
  const x = width * .22;
  const y = horizon - 52;
  const direction = Math.sin(time * .63 + .8);
  const end = x + direction * width * .72;
  const spread = 10 + Math.abs(direction) * 19;
  const light = ctx.createLinearGradient(x, y, end + .1, y);
  light.addColorStop(0, '#ffebb366');
  light.addColorStop(1, '#ffebb303');
  shape(ctx, [[x, y - 1], [end, y - spread], [end, y + spread * .36], [x, y + 1]], light);
}

export function drawWeather(ctx, id, width, height, horizon, time) {
  if (id === 'wooden') lighthouseSweep(ctx, width, horizon, time);
  if (id === 'sailboat') {
    for (let i = 0; i < 20; i++) {
      const x = (width + grain(i, 8) * width - time * (5 + i % 3) % width) % width;
      const y = horizon * (.17 + .66 * grain(i, 63));
      block(ctx, x, y, 4 + i % 10, 1, '#ecf7ef3d');
    }
  }
  if (id === 'trawler') {
    const drift = Math.sin(time * .7);
    for (let i = 0; i < 7; i++) {
      const w = width * (.16 + grain(i, 21) * .37);
      const x = width * grain(i, 51) + drift * (13 + i * 3) - w / 3;
      const y = horizon + i * 4 - 14;
      block(ctx, x, y, w, 3 + i % 2, '#d9e3d320');
    }
  }
  if (id === 'dreadnought') {
    const beam = Math.sin(time * .32 - .2) * .34 + .77;
    const x = width * .17;
    const y = horizon - Math.min(1, width / 350) * 24;
    shape(ctx, [[x,y],[width*beam,horizon-80],[width*beam,horizon-59]], '#d8eed518');
    ctx.strokeStyle = '#c8e6df47';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 82; i++) {
      const px = (grain(i, 51) * width - time * (34 + i % 4) % width + width) % width;
      const py = (grain(i, 38) * height + time * (67 + i % 7 * 7)) % height;
      const span = 3 + i % 8;
      ctx.moveTo(Math.round(px), Math.round(py));
      ctx.lineTo(Math.round(px - span * .45), Math.round(py + span));
    }
    ctx.stroke();
  }
}
