'use strict';

/* ============================================================
   ساختمان‌ها: پارک محله
   ============================================================ */
function parkLampPos(cx, cy, seed) {
  const s = seed >>> 0;
  return [cx + ((s >>> 6) & 1 ? 13.5 : -13.5), cy + 4.2];
}

function drawParkCurve(ctx, cx, cy, color, width, seed) {
  const flip = (seed >>> 4) & 1;
  const dir = flip ? -1 : 1;
  ctx.save();
  ctx.beginPath();
  const x0 = cx - dir * HW * 0.66, y0 = cy + HH * 0.16;
  const x2 = cx + dir * HW * 0.66, y2 = cy - HH * 0.16;
  const cxp = cx - dir * HW * 0.08, cyp = cy + HH * (flip ? -0.62 : 0.62);
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cxp, cyp, x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawBench(ctx, x, y, seed) {
  const flip = (seed >>> 5) & 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  // سایه
  fillEllipse(ctx, 1, 3.2, 6.4, 2.1, 'rgba(20,45,28,.2)');
  // پایه‌ها
  strokeLine(ctx, -4.2, 0.5, -4.2, 3.6, '#5f4a39', 1.4);
  strokeLine(ctx, 4.2, 0.5, 4.2, 3.6, '#5f4a39', 1.4);
  // نشیمن
  poly(ctx, [[-6.2, -0.9], [5.6, -0.9], [7, 1.4], [-4.8, 1.4]], '#b77a4e', 'rgba(60,38,22,.3)', 0.8);
  // پشتی
  poly(ctx, [[-5.6, -6.2], [6, -6.2], [6.6, -4.2], [-5, -4.2]], '#c98a5c', 'rgba(60,38,22,.3)', 0.7);
  strokeLine(ctx, -4.6, -4.2, -4.1, 0.2, '#6e503a', 1.2);
  strokeLine(ctx, 5.2, -4.2, 5.5, 0.2, '#6e503a', 1.2);
  ctx.restore();
}

function drawParkFlowerPatch(ctx, x, y, seed) {
  const hues = ['#ffd3df', '#ffe38e', '#fff8e8', '#f6a1ba', '#d8b5f0'];
  const h = seed >>> 3;
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * TAU + h * 0.3;
    const dx = Math.cos(ang) * (3.2 + (i % 2) * 1.7);
    const dy = Math.sin(ang) * 1.6;
    strokeLine(ctx, x + dx, y + dy + 1.5, x + dx + 0.5, y + dy - 2.4, 'rgba(45,95,55,.65)', 0.9);
    fillCircle(ctx, x + dx, y + dy - 2.8, 1.35, hues[(i + h) % hues.length]);
    fillCircle(ctx, x + dx, y + dy - 2.8, 0.55, '#f0ad3c');
  }
}

function drawPark(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const time = opts.time !== undefined ? opts.time : View.time;
  const s = (b.seed >>> 0) || 1;
  const lamp = parkLampPos(cx, cy, s);

  if (lit) {
    const lx = lamp[0], ly = lamp[1] - 20;
    ctx.save();
    ctx.shadowColor = 'rgba(255,206,102,.98)';
    ctx.shadowBlur = 14;
    fillCircle(ctx, lx, ly, 4.2, '#ffe7a6');
    fillCircle(ctx, lx, ly, 2.2, '#fff9df');
    ctx.restore();
    return;
  }

  const hasPond = ((s >>> 8) & 1) === 0;
  const flip = (s >>> 4) & 1;

  // چمن پارک با حاشیه‌ی سنگی
  const outer = tileDiamond(cx, cy, 0.9);
  poly(ctx, outer, '#7fc274', 'rgba(246,236,214,.95)', 2.4);
  poly(ctx, tileDiamond(cx, cy, 0.82), '#8ccf80');
  poly(ctx, [[cx, cy - HH * 0.82], [cx + HW * 0.82, cy], [cx, cy], [cx - HW * 0.82, cy]], 'rgba(255,255,255,.07)');

  // مسیر باریک
  drawParkCurve(ctx, cx, cy, 'rgba(70,55,35,.2)', 7.6, s);
  drawParkCurve(ctx, cx, cy, '#f1e3c4', 5.8, s);
  drawParkCurve(ctx, cx, cy, 'rgba(255,255,255,.35)', 1.2, s + 1);

  // برکه‌ی کوچک
  if (hasPond) {
    const px = cx - 11.5, py = cy - 1.5;
    fillEllipse(ctx, px + 1.2, py + 2.4, 9.4, 4.8, 'rgba(25,50,35,.18)');
    fillEllipse(ctx, px, py, 8.8, 4.6, '#4ba7c8');
    fillEllipse(ctx, px - 1, py - 0.8, 6.8, 3.1, '#63bdd9');
    fillEllipse(ctx, px - 3, py - 1.8, 2.6, 1.0, 'rgba(255,255,255,.55)');
    fillCircle(ctx, px + 3.3, py + 0.8, 1.5, '#5c9f66');
    fillCircle(ctx, px + 2.6, py + 0.3, 1.5, '#73b87b');
    fillCircle(ctx, px + 3.1, py - 0.1, 0.7, '#ffd6e0');
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + s);
    fillEllipse(ctx, px - 4.6, py + 1.5, 2.5, 0.85, `rgba(255,255,255,${0.16 + tw * 0.22})`);
  }

  // نیمکت‌ها
  drawBench(ctx, cx + (flip ? -1 : 1) * 9.5, cy + 5.6, s);
  drawBench(ctx, cx + (flip ? 1 : -1) * 12.2, cy - 5.2, s + 2);

  // گل‌ها
  const patchPos = [[-10, 5.8], [10.5, -4.8], [1.2, 5.2], [-3.5, -6.2]];
  for (let i = 0; i < 3; i++) {
    const p = patchPos[(i + ((s >>> 6) & 1)) % patchPos.length];
    drawParkFlowerPatch(ctx, cx + p[0], cy + p[1], s + i * 7);
  }

  // درخت‌های پارک (از دور به نزدیک)
  const treeSets = [
    [[-12, -3.5, 0.66, 1], [11.5, -4, 0.74, 0], [4, 4.6, 0.58, 3]],
    [[12, -3, 0.7, 3], [-2, 4.8, 0.6, 1], [12.5, 2.5, 0.56, 1]],
    [[-11, -4.5, 0.7, 2], [10, -2.5, 0.64, 1], [-1, 4.8, 0.56, 3]],
    [[11, -4.2, 0.68, 1], [-4.5, 4, 0.62, 3], [12.4, 3.2, 0.54, 2]]
  ];
  const set = treeSets[(s >>> 12) & 3];
  const trees = set.slice().sort((a, b) => a[1] - b[1]);
  trees.forEach(([ox, oy, sc, kindHint], i) => {
    if (hasPond && ox < -4 && oy > -4) ox += 12; // روی برکه نیفتد
    let kind = kindHint;
    if (kind === 0) kind = ((s >>> (i + 5)) & 1) ? 1 : 3;
    drawTreeAt(ctx, cx + ox, cy + oy, sc, kind, s + i * 17 + 3, time);
  });

  // چراغ پارک
  fillEllipse(ctx, lamp[0] + 1, lamp[1] + 1.4, 3.4, 1.5, 'rgba(20,40,28,.22)');
  strokeLine(ctx, lamp[0], lamp[1] + 1, lamp[0], lamp[1] - 18.5, '#475954', 2.1);
  fillCircle(ctx, lamp[0], lamp[1] - 19.5, 3.6, '#475954');
  fillCircle(ctx, lamp[0], lamp[1] - 20, 2.8, '#ffe7a6');
  fillCircle(ctx, lamp[0] - 0.7, lamp[1] - 20.8, 1.1, '#fff9e3');
}
