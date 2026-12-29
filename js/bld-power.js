'use strict';

/* ============================================================
   ساختمان‌ها: نیروگاه
   ============================================================ */
function powerSpec(b) {
  const f = 0.36, h = 25;
  const rx = f * TW, ry = f * TH;
  const s = (b.seed >>> 0) || 1;
  const walls = ['#d9d4c7', '#d3d0c4', '#ddd6c8', '#d0cec5'];
  return {
    f, h, rx, ry,
    wall: walls[s % walls.length],
    accent: '#efb648',
    tower: { x: rx * 0.9, baseY: -ry * 0.5, h: 52, rxT: 9.6, rxB: 13.4, ryT: 4.0, ryB: 5.9 },
    stack: { x: -rx * 0.52, baseY: -ry * 0.18, h: 41, r: 4.1 }
  };
}

function drawCoolingTower(ctx, bx, baseY, tw, lit) {
  const h = tw.h, topY = baseY - h;
  const rxT = tw.rxT, rxB = tw.rxB, ryT = tw.ryT, ryB = tw.ryB;
  if (lit) {
    // چراغ‌های هشدار لبه‌ی برج
    for (const dx of [-rxT * 0.62, rxT * 0.62]) {
      ctx.save();
      ctx.shadowColor = 'rgba(255,110,84,.95)';
      ctx.shadowBlur = 10;
      fillCircle(ctx, bx + dx, topY + 1.2, 1.9, 'rgba(255,128,98,.95)');
      ctx.restore();
    }
    return;
  }
  // سایه‌ی پای برج
  fillEllipse(ctx, bx + 3, baseY + 2.5, rxB * 1.02, ryB * 0.9, 'rgba(18,38,30,.18)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bx - rxT, topY);
  ctx.bezierCurveTo(bx - rxB * 1.09, topY + h * 0.3, bx - rxB * 1.05, baseY - h * 0.27, bx - rxB, baseY);
  ctx.ellipse(bx, baseY, rxB, ryB, 0, Math.PI, 0, true);
  ctx.bezierCurveTo(bx + rxB * 1.05, baseY - h * 0.27, bx + rxB * 1.09, topY + h * 0.3, bx + rxT, topY);
  ctx.closePath();
  const grad = ctx.createLinearGradient(bx - rxB, 0, bx + rxB, 0);
  grad.addColorStop(0, '#f2eee4');
  grad.addColorStop(0.38, '#e3ded2');
  grad.addColorStop(0.74, '#c3bfb4');
  grad.addColorStop(1, '#9c9a93');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(48,44,40,.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // نوارها و شیارهای بتنی
  ctx.save();
  ctx.clip();
  const bands = [0.24, 0.46, 0.68, 0.86];
  for (const t of bands) {
    const y = topY + h * t;
    const bulge = Math.sin(t * Math.PI) * 0.06;
    const rx = rxT + (rxB - rxT) * t + rxB * bulge;
    ctx.beginPath();
    ctx.ellipse(bx, y, rx, ryT + (ryB - ryT) * t + 1.2, 0, 0.04, Math.PI - 0.04);
    ctx.strokeStyle = 'rgba(92,90,84,.3)';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(bx, y + 1.2, rx, ryT + (ryB - ryT) * t + 1.2, 0, 0.08, Math.PI - 0.08);
    ctx.strokeStyle = 'rgba(255,255,255,.34)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  // رگه‌های عمودی محو
  for (let i = 0; i < 4; i++) {
    const t = 0.14 + i * 0.19;
    const x0 = bx - rxT + rxT * 2 * t;
    ctx.beginPath();
    ctx.moveTo(x0, topY + h * 0.14);
    ctx.quadraticCurveTo(x0 + (t < 0.5 ? -2.4 : 2.4), topY + h * 0.5, x0 + (t < 0.5 ? -1.2 : 1.2), baseY - h * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,.2)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  // ته‌رنگ سبز لبه‌ی پایین
  ctx.fillStyle = 'rgba(106,128,104,.22)';
  ctx.fillRect(bx - rxB, baseY - 4, rxB * 2, 8);
  ctx.restore();

  // دهانه‌ی بالای برج
  ctx.beginPath();
  ctx.ellipse(bx, topY, rxT, ryT, 0, 0, TAU);
  ctx.fillStyle = '#e8e3d8';
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,54,48,.3)';
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(bx, topY + 0.5, rxT * 0.72, ryT * 0.68, 0, 0, TAU);
  ctx.fillStyle = '#5e5953';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(bx - 1.2, topY + 0.8, rxT * 0.52, ryT * 0.42, 0, 0, TAU);
  ctx.fillStyle = '#37332f';
  ctx.fill();
  ctx.restore();
}

function drawPowerStack(ctx, bx, baseY, st, lit) {
  if (lit) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,110,84,.95)';
    ctx.shadowBlur = 9;
    fillCircle(ctx, bx, baseY - st.h - 2, 1.8, 'rgba(255,128,98,.95)');
    ctx.restore();
    return;
  }
  const pal = { light: '#ded9cd', mid: '#c3beb2', dark: '#98958c', top: '#55514c', rim: '#807b73' };
  const res = cylinder(ctx, bx, baseY, st.r * 0.78, st.r * 0.36, st.r, st.r * 0.46, st.h, pal, { edgeColor: 'rgba(45,42,38,.25)' });
  // نوار نارنجی
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#e0a13f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(bx, res.topY + st.h * 0.19, st.r * 0.82, st.r * 0.4, 0, 0.06, Math.PI - 0.06);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(bx, res.topY + st.h * 0.52, st.r * 0.92, st.r * 0.44, 0, 0.06, Math.PI - 0.06);
  ctx.stroke();
  ctx.restore();
}

function drawLightningBadge(ctx, x, y, scale, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  fillCircle(ctx, 0, 0, 5.6, fill);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = stroke || 'rgba(60,42,15,.4)';
  ctx.beginPath(); ctx.arc(0, 0, 5.6, 0, TAU); ctx.stroke();
  poly(ctx, [[0.9, -4.1], [-2.3, 0.5], [-0.2, 0.5], [-1.0, 4.1], [2.4, -0.8], [0.3, -0.8]], '#5b4216');
  ctx.restore();
}

function drawPowerPanes(ctx, cx, cy, sp, lit) {
  const rx = sp.rx, ry = sp.ry;
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
  const fill = lit ? '#ffdc8b' : '#99c5d4';
  const fr = lit ? 'rgba(92,58,28,.65)' : '#5c4a3c';
  const leftCols = [[0.09, 0.24], [0.28, 0.43], [0.47, 0.62]];
  for (const [t0, t1] of leftCols) pane(ctx, W, S, t0, t1, 8.6, 17.4, lit, { fill, frame: fr, lw: 1.05 });
  const topCols = [[0.66, 0.78], [0.82, 0.94]];
  for (const [t0, t1] of topCols) pane(ctx, W, S, t0, t1, 18.4, 22.2, lit, { fill, frame: fr, lw: 0.95 });
  for (const [t0, t1] of [[0.62, 0.74], [0.79, 0.91]]) pane(ctx, S, E, t0, t1, 18.4, 22.2, lit, { fill, frame: fr, lw: 0.95 });
  pane(ctx, S, E, 0.68, 0.9, 8, 15.4, lit, { fill, frame: fr, lw: 1 });
}

function drawPower(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const sp = powerSpec(b);
  const f = sp.f, h = sp.h, rx = sp.rx, ry = sp.ry, wall = sp.wall;

  if (lit) {
    // در پاس نورپردازی شب فقط پنجره‌ها و چراغ‌ها کشیده می‌شوند؛
    // بدنه‌ی ساختمان نباید اینجا رسم شود (وگرنه با ترکیب نوری سفید می‌شود).
    ctx.save();
    ctx.shadowColor = 'rgba(255,196,88,.72)';
    ctx.shadowBlur = 6;
    drawPowerPanes(ctx, cx, cy, sp, true);
    ctx.restore();
    drawLightningBadge(ctx, cx - rx * 0.17, cy - 12.8, 1.02, 'rgba(255,206,110,.9)', 'rgba(255,230,160,.4)');
    drawCoolingTower(ctx, cx + sp.tower.x, cy + sp.tower.baseY, sp.tower, true);
    drawPowerStack(ctx, cx + sp.stack.x, cy + sp.stack.baseY, sp.stack, true);
    return;
  }

  drawShadow(ctx, cx, cy, f, 0.24, 6, 4);
  drawFootprint(ctx, cx, cy, f + 0.02, '#c9c4b8');

  // دودکش و برج خنک‌کننده در پس‌زمینه
  drawPowerStack(ctx, cx + sp.stack.x, cy + sp.stack.baseY, sp.stack, false);
  drawCoolingTower(ctx, cx + sp.tower.x, cy + sp.tower.baseY, sp.tower, false);

  // سالن توربین
  const g = prism(ctx, cx, cy, f, h, { left: wall, right: shade(wall, -0.15), top: shade(wall, 0.06) });
  const W = g.W, S = g.S, E = g.E;
  wallQuad(ctx, W, S, 0, 1, 0, 3.4, shade(wall, -0.22), null, 0);
  wallQuad(ctx, S, E, 0, 1, 0, 3.4, shade(wall, -0.3), null, 0);
  wallQuad(ctx, W, S, 0, 1, h - 2.0, h, shade(wall, 0.16), 'rgba(55,45,35,.18)', 0.8);
  wallQuad(ctx, S, E, 0, 1, h - 2.0, h, shade(wall, -0.02), 'rgba(55,45,35,.18)', 0.8);
  // نوار هشدار زرد
  for (const [A, B, sgn] of [[W, S, 1], [S, E, -1]]) {
    wallQuad(ctx, A, B, 0, 1, h - 5.4, h - 3.6, sgn > 0 ? sp.accent : shade(sp.accent, -0.16), 'rgba(70,48,16,.3)', 0.7);
    for (let i = 0; i < 9; i++) {
      const t0 = i / 9, t1 = t0 + 0.042;
      wallQuad(ctx, A, B, t0, t1, h - 5.35, h - 3.65, 'rgba(45,42,38,.72)', null, 0);
    }
  }
  // ستون‌های بتنی
  for (const t of [0.035, 0.655]) wallQuad(ctx, W, S, t, t + 0.035, 3.4, h - 2, shade(wall, 0.12), null, 0);
  wallQuad(ctx, S, E, 0.645, 0.68, 3.4, h - 2, shade(wall, -0.08), null, 0);
  wallQuad(ctx, S, E, 0.045, 0.08, 3.4, h - 2, shade(wall, -0.08), null, 0);

  drawPowerPanes(ctx, cx, cy, sp, false);

  // درب کرکره‌ای بزرگ
  wallQuad(ctx, S, E, 0.14, 0.56, 0, 15.6, shade(wall, 0.16), 'rgba(50,42,34,.25)', 0.9);
  wallQuad(ctx, S, E, 0.165, 0.535, 0, 14.8, '#60797b', shade('#60797b', -0.3), 1);
  for (let i = 1; i < 7; i++) {
    const y = (i / 7) * 14.8;
    const q0 = lerpPt(S, E, 0.165), q1 = lerpPt(S, E, 0.535);
    strokeLine(ctx, q0[0] + 1, q0[1] - y, q1[0] - 1, q1[1] - y, 'rgba(24,38,40,.35)', 1);
  }
  wallQuad(ctx, S, E, 0.175, 0.525, 10.6, 11.4, 'rgba(240,182,72,.78)', null, 0);

  // نشان برق روی دیوار
  drawLightningBadge(ctx, cx - rx + (S[0] - W[0]) * 0.83, cy - 12.8, 1.02, '#f3c259', 'rgba(90,60,18,.45)');

  // سقف تخت و تجهیزات
  const topY = cy - h;
  poly(ctx, [[cx, topY - ry * 0.78], [cx + rx * 0.78, topY], [cx, topY + ry * 0.78], [cx - rx * 0.78, topY]], shade(wall, 0.1), 'rgba(255,255,255,.3)', 0.8);
  // واحد تهویه
  prism(ctx, cx - rx * 0.2, topY - ry * 0.08, 0.1, 6, { left: '#d6d2c8', right: '#b3b0a8', top: '#e7e3da' }, { edge: false, highlight: false });
  // لوله‌ی بخار به سمت برج
  ctx.save();
  ctx.strokeStyle = '#a7a39b';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + rx * 0.25, topY + 1);
  ctx.quadraticCurveTo(cx + rx * 0.58, topY - 5, cx + sp.tower.x - 4, cy + sp.tower.baseY - sp.tower.h * 0.22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // چراغ دیواری
  fillCircle(ctx, cx - rx + (S[0] - W[0]) * 0.7, cy - 19.6, 1.7, '#ffe4a0');
}
