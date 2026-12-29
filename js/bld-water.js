'use strict';

/* ============================================================
   ساختمان‌ها: برج آب
   ============================================================ */
function waterSpec(b) {
  const f = 0.27, h = 19;
  const rx = f * TW, ry = f * TH;
  const s = (b.seed >>> 0) || 1;
  const walls = ['#e9dfcd', '#e4dccb', '#eee4d2', '#e3d9c7'];
  return {
    f, h, rx, ry,
    wall: walls[s % walls.length],
    accent: '#3d93b6',
    tankBaseY: -64, tankRx: 23, tankRy: 9.6, tankH: 24,
    roofH: 18.5
  };
}

function drawWaterDropIcon(ctx, x, y, r) {
  fillCircle(ctx, x, y, r, '#f4fbff');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.62);
  ctx.bezierCurveTo(x + r * 0.48, y - r * 0.08, x + r * 0.44, y + r * 0.5, x, y + r * 0.5);
  ctx.bezierCurveTo(x - r * 0.44, y + r * 0.5, x - r * 0.48, y - r * 0.08, x, y - r * 0.62);
  ctx.closePath();
  ctx.fillStyle = '#3d93b6';
  ctx.fill();
  ctx.restore();
  fillCircle(ctx, x - r * 0.16, y + r * 0.08, r * 0.11, 'rgba(255,255,255,.7)');
}

function drawWaterPumpHouse(ctx, cx, cy, sp, lit) {
  const f = sp.f, h = sp.h, rx = sp.rx, ry = sp.ry, wall = sp.wall;
  const pal = { left: wall, right: shade(wall, -0.14), top: shade(wall, 0.08) };
  if (lit) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,199,94,.92)';
    ctx.shadowBlur = 8;
    const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
    pane(ctx, W, S, 0.16, 0.56, 7.5, 13.4, true, { fill: '#ffe18f', frame: 'rgba(92,62,32,.65)', lw: 0.95 });
    pane(ctx, S, E, 0.24, 0.46, 5.8, 10.2, true, { fill: '#ffe18f', frame: 'rgba(92,62,32,.65)', lw: 0.95 });
    ctx.restore();
    fillCircle(ctx, cx + rx * 0.06, cy + ry * 0.62 - 15.4, 1.7, '#ffe7a8');
    return;
  }
  drawShadow(ctx, cx, cy, f, 0.2, 4, 3);
  drawFootprint(ctx, cx, cy, f + 0.04, '#d9d1c1');
  const g = prism(ctx, cx, cy, f, h, pal);
  const W = g.W, S = g.S, E = g.E;
  // نوار آبی و قرنیز
  wallQuad(ctx, W, S, 0, 1, 0, 2.4, shade(wall, -0.2), null, 0);
  wallQuad(ctx, S, E, 0, 1, 0, 2.4, shade(wall, -0.27), null, 0);
  wallQuad(ctx, W, S, 0, 1, 14.8, h, sp.accent, 'rgba(25,55,70,.25)', 0.8);
  wallQuad(ctx, S, E, 0, 1, 14.8, h, shade(sp.accent, -0.14), 'rgba(25,55,70,.25)', 0.8);
  wallQuad(ctx, W, S, 0, 1, 14.2, 14.8, '#f4ead7', null, 0);
  wallQuad(ctx, S, E, 0, 1, 14.2, 14.8, '#e8dcc8', null, 0);
  // پنجره‌ها
  pane(ctx, W, S, 0.16, 0.56, 7.5, 13.4, false, { fill: '#9cc9da', frame: '#6a5038', lw: 0.95 });
  pane(ctx, S, E, 0.24, 0.46, 5.8, 10.2, false, { fill: '#9cc9da', frame: '#6a5038', lw: 0.95 });
  // در فلزی
  wallQuad(ctx, S, E, 0.58, 0.86, 0, 12.6, shade(wall, 0.16), 'rgba(50,38,28,.25)', 0.85);
  wallQuad(ctx, S, E, 0.61, 0.83, 0, 11.8, '#3e7d9c', shade('#3e7d9c', -0.3), 0.95);
  const q = lerpPt(S, E, 0.79);
  fillCircle(ctx, q[0], q[1] - 5.8, 1.05, '#f5d27c');
  // چراغ بالای در
  fillCircle(ctx, cx + rx * 0.06, cy + ry * 0.62 - 15.4, 1.6, '#ffe2a0');
  // دریچه و لوله روی بام
  const topY = cy - h;
  prism(ctx, cx - 5, topY - 1, 0.075, 5, { left: '#d7d1c5', right: '#b3ada2', top: '#e7e1d6' }, { edge: false, highlight: false });
  poly(ctx, [[cx, topY - ry * 0.8], [cx + rx * 0.8, topY], [cx, topY + ry * 0.8], [cx - rx * 0.8, topY]], shade(wall, 0.12), 'rgba(255,255,255,.3)', 0.8);
  // پله
  const sA = lerpPt(S, E, 0.55), sB = lerpPt(S, E, 0.89);
  poly(ctx, [[sA[0], sA[1] + 0.4], [sB[0], sB[1] + 0.4], [sB[0] + 2.4, sB[1] + 2.8], [sA[0] + 2.4, sA[1] + 2.8]], '#ded4c1', 'rgba(50,40,30,.18)', 0.8);
}

function drawWaterLeg(ctx, x0, y0, x1, y1, color, w) {
  strokeLine(ctx, x0, y0, x1, y1, color, w);
  strokeLine(ctx, x0 - w * 0.22, y0, x1 - w * 0.22, y1, 'rgba(255,255,255,.24)', w * 0.36);
}

function drawWater(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const sp = waterSpec(b);
  const tb = sp.tankBaseY, trx = sp.tankRx, try_ = sp.tankRy, th = sp.tankH, tTop = tb - th;

  if (lit) {
    drawWaterPumpHouse(ctx, cx, cy, sp, true);
    // چراغ چشمک‌زن بالای مخزن
    const blink = 0.55 + 0.45 * Math.sin(View.time * 2.6 + (b.seed || 0));
    ctx.save();
    ctx.shadowColor = 'rgba(255,104,80,.95)';
    ctx.shadowBlur = 11;
    fillCircle(ctx, cx, cy + tTop - sp.roofH - 5, 2.2, `rgba(255,132,102,${0.55 + 0.45 * blink})`);
    ctx.restore();
    fillCircle(ctx, cx, cy + tTop - sp.roofH - 5, 1.05, '#fff1d8');
    return;
  }

  drawShadow(ctx, cx, cy, sp.f, 0.2, 4, 3);
  drawFootprint(ctx, cx, cy, sp.f + 0.04, '#d9d1c1');

  // پشت‌بندهای فلزی
  drawWaterLeg(ctx, cx - 14, cy - 6, cx - 16, cy + tb + 2, '#53656b', 2.6);
  drawWaterLeg(ctx, cx + 14, cy - 6, cx + 16, cy + tb + 2, '#53656b', 2.6);

  // اتاقک پمپ
  drawWaterPumpHouse(ctx, cx, cy, sp, false);

  // لوله‌ی عمودی از اتاقک تا مخزن
  ctx.save();
  ctx.strokeStyle = '#7e9aa4';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx + 7, cy - sp.h + 1);
  ctx.lineTo(cx + 7, cy + tb + 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx + 6.2, cy - sp.h + 2);
  ctx.lineTo(cx + 6.2, cy + tb + 8);
  ctx.stroke();
  ctx.restore();

  // مخزن اصلی
  const tankPal = { light: '#a8deee', mid: '#58b6d6', dark: '#2c82a5', top: '#cfedf6', rim: '#2f7592' };
  const res = cylinder(ctx, cx, cy + tb, trx, try_, trx, try_, th, tankPal, { edgeColor: 'rgba(22,55,72,.28)' });
  const topY = res.topY;

  // نوارهای موج و حلقه‌های مخزن
  ctx.save();
  ctx.lineCap = 'butt';
  const ringDefs = [[0.2, '#e9f7fb', 3.2, 0.62], [0.335, '#3a90b3', 2.2, 0.7], [0.78, '#e9f7fb', 2.6, 0.5], [0.9, '#2a7898', 3.4, 0.55]];
  for (const [frac, col, lw, alpha] of ringDefs) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(cx, topY + th * frac, trx + 0.3, try_ + 0.3, 0, 0.04, Math.PI - 0.04);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // درزهای عمودی مخزن
  for (let i = 1; i < 5; i++) {
    const u = i / 5;
    const x = cx - trx + trx * 2 * u;
    const bow = Math.sin(u * Math.PI) * try_;
    ctx.strokeStyle = 'rgba(22,66,86,.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, topY + bow * 0.15);
    ctx.quadraticCurveTo(x, topY + th * 0.5 + bow * 0.95, x, topY + th + bow * 0.45);
    ctx.stroke();
  }
  ctx.restore();

  // سکوی دور مخزن
  ctx.save();
  ctx.strokeStyle = '#6e8088';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(cx, topY + th - 2.4, trx + 3.4, try_ + 1.7, 0, 0.02, Math.PI - 0.02);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245,250,250,.75)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, topY + th - 8, trx + 3.4, try_ + 1.7, 0, 0.04, Math.PI - 0.04);
  ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI;
    const px = cx + Math.cos(a) * (trx + 3.4), py = topY + th - 2.4 + Math.sin(a) * (try_ + 1.7);
    strokeLine(ctx, px, py, px, py - 5.6, 'rgba(232,242,244,.8)', 1);
  }
  ctx.restore();

  // نشان قطره روی مخزن
  drawWaterDropIcon(ctx, cx - 1, topY + th * 0.57, 6.6);

  // سقف مخروطی
  const baseY = topY;
  const left = [cx - trx - 1.6, baseY + 0.6], right = [cx + trx + 1.6, baseY + 0.6], apex = [cx, baseY - sp.roofH];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left[0], left[1]);
  ctx.lineTo(apex[0], apex[1]);
  ctx.lineTo(right[0], right[1]);
  ctx.ellipse(cx, baseY, trx + 1.6, try_ + 0.7, 0, 0, Math.PI);
  ctx.closePath();
  const rg = ctx.createLinearGradient(cx - trx, 0, cx + trx, 0);
  rg.addColorStop(0, '#4b9fc4');
  rg.addColorStop(0.42, '#2f7fa5');
  rg.addColorStop(1, '#1c5878');
  ctx.fillStyle = rg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,45,62,.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // لبه‌ی روشن سقف
  strokeLine(ctx, left[0] + 1.5, left[1] - 0.2, apex[0] + 0.6, apex[1] + 1.2, 'rgba(190,232,247,.6)', 1.2);
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 0.4, trx + 1.4, try_ + 0.5, 0, 0.08, Math.PI - 0.08);
  ctx.strokeStyle = 'rgba(12,45,64,.32)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // میله و توپ بالای سقف
  strokeLine(ctx, apex[0], apex[1], apex[0], apex[1] - 9, '#6d8189', 1.8);
  fillCircle(ctx, apex[0], apex[1] - 4.8, 2.2, '#d7e1e5');
  fillCircle(ctx, apex[0], apex[1] - 5.4, 1.3, '#f4f9fa');
  fillCircle(ctx, apex[0], apex[1] - 10.4, 1.8, '#e7624a');

  // پایه‌های جلو و مهاربندها
  drawWaterLeg(ctx, cx - 11, cy + 5, cx - 14, cy + tb + 6.5, '#6b7d84', 3.1);
  drawWaterLeg(ctx, cx + 11, cy + 5, cx + 14, cy + tb + 6.5, '#6b7d84', 3.1);
  const brace = [[-9, 0, 8, -13], [9, 0, -8, -15], [-7, -17, 6, -31], [7, -17, -6, -33], [-5, -35, 5, -48]];
  ctx.save();
  for (const [ax, ay, bx2, by2] of brace) {
    strokeLine(ctx, cx + ax, cy + ay, cx + bx2, cy + ay + (by2 - ay), 'rgba(82,100,108,.85)', 1.6);
  }
  ctx.restore();

  // نردبان کنار مخزن
  ctx.save();
  const lx = cx + 15.6;
  strokeLine(ctx, lx - 2.2, cy + tb + 10, lx - 2.2, topY + 3.5, '#e6eef1', 1.1);
  strokeLine(ctx, lx + 2.2, cy + tb + 10, lx + 2.2, topY + 3.5, '#e6eef1', 1.1);
  for (let y = topY + 7; y < cy + tb + 9; y += 3.6) {
    strokeLine(ctx, lx - 2.2, y, lx + 2.2, y, 'rgba(230,238,241,.9)', 0.9);
  }
  ctx.restore();
}
