'use strict';

/* ============================================================
   ساختمان‌های نسخه ۱٫۲: معادن، چاه‌ها، نیروگاه‌ها و تأسیسات آب
   ============================================================ */
function v12Lamp(ctx, x, y, col, r) {
  const c = col || 'rgba(255,220,150,';
  r = r || 5;
  fillCircle(ctx, x, y, r + 3.5, c + '0.2)');
  fillCircle(ctx, x, y, r, c + '0.42)');
  fillCircle(ctx, x, y, 1.8, c + '0.96)');
}

/* ---------- چاه نفت: دکل مکشی و مخزن ---------- */
function drawOilwell(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const lvl = clamp(b.level || 1, 1, 3);
  const t = typeof View !== 'undefined' ? View.time : 0;
  const rx = 25, ry = 12.5;
  if (lit) {
    v12Glow(ctx, cx, cy - 24, 25, 20);
    v12Lamp(ctx, cx - 16, cy - 10, 'rgba(255,214,140,');
    v12Lamp(ctx, cx + 15, cy - 2, 'rgba(255,160,96,', 4);
    fillCircle(ctx, cx - 2, cy - 44, 6.5, 'rgba(255,140,92,.28)');
    fillCircle(ctx, cx - 2, cy - 44, 2.3, 'rgba(255,186,140,.92)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.33, 0.21);
  drawFootprint(ctx, cx, cy, 0.34, '#b5b0a2');
  // مخزن نفت
  cylinder(ctx, cx + 16, cy + 2, 6.5, 3.2, 7.2, 3.5, 18, { light: '#e7e2d5', mid: '#cbc5b8', dark: '#9d988d', top: '#f1ecdf', rim: '#b7b1a3' }, {});
  strokeLine(ctx, cx + 10, cy - 5, cx + 22.5, cy - 5, 'rgba(90,84,74,.35)', 1.2);
  strokeLine(ctx, cx + 10, cy - 10, cx + 22.5, cy - 10, 'rgba(90,84,74,.3)', 1.2);
  // خانه‌ی موتور
  prism(ctx, cx - 2, cy - 1, 0.2, 13, v12Pal('#c8b99c'));
  wallQuad(ctx, [cx - 16, cy - 1], [cx - 2, cy + 6], 0.55, 0.86, 2, 9, '#8e7a5e', 'rgba(40,30,20,.35)', 0.7);
  // پایه‌ی بتنی و دکل مکشی
  fillEllipse(ctx, cx - 6, cy + 4, 14, 6.5, '#c2bdb0');
  fillEllipse(ctx, cx - 6, cy + 2.5, 14, 6.5, '#ddd8ca');
  const px = cx - 8, py = cy + 1;
  strokeLine(ctx, px - 8, py, px - 2, py - 32, '#6e7a80', 2.4);
  strokeLine(ctx, px + 8, py + 1, px + 2, py - 32, '#7d898f', 2.4);
  strokeLine(ctx, px - 6, py - 12, px + 6, py - 12, '#6e7a80', 1.6);
  strokeLine(ctx, px - 4, py - 22, px + 4, py - 22, '#6e7a80', 1.4);
  // شاه‌تیر متحرک (مکشی)
  const rock = Math.sin(t * 1.5 + (b.seed || 0)) * 0.08;
  ctx.save();
  ctx.translate(px, py - 32);
  ctx.rotate(-0.22 + rock);
  strokeLine(ctx, 0, 0, 23, 0, '#4c5a62', 3.2);
  strokeLine(ctx, 0, 0, -11, 0, '#4c5a62', 2.8);
  poly(ctx, [[23, -4.5], [30, -2], [30, 3], [23, 5], [20, 0]], '#b8563f', 'rgba(40,20,15,.35)', 0.8);
  poly(ctx, [[-15, 0], [-10, -5], [-10, 5]], '#58666d', 'rgba(30,40,45,.3)', 0.7);
  ctx.restore();
  strokeLine(ctx, px + 11, py - 25, px + 11, py + 2, '#3d4a52', 1.1);
  fillCircle(ctx, px, py - 32, 2.6, '#3b474d');
  fillCircle(ctx, px - 1, py - 33, 0.9, '#a8b6bc');
  // چراغ قرمز بالای دکل
  fillCircle(ctx, px + 2, py - 36, 1.8, '#e86a55');
  if (lvl >= 2) {
    cylinder(ctx, cx + 2, cy + 4, 5.5, 2.6, 6, 2.8, 22, { light: '#e7e2d5', mid: '#cbc5b8', dark: '#9d988d', top: '#f1ecdf', rim: '#b7b1a3' }, {});
  }
  if (lvl >= 3) v12Lamp(ctx, cx + 22, cy - 8, null, 3);
}

/* ---------- معدن زغال: دکل چاه معدن و توده‌ی زغال ---------- */
function drawCoalmine(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const lvl = clamp(b.level || 1, 1, 3);
  if (lit) {
    v12Glow(ctx, cx, cy - 20, 26, 18, 'rgba(255,190,116,.09)');
    v12Lamp(ctx, cx - 10, cy - 14, 'rgba(255,206,120,');
    v12Lamp(ctx, cx + 16, cy + 1, 'rgba(255,180,100,', 4);
    fillEllipse(ctx, cx - 2, cy - 42, 8, 5, 'rgba(255,190,110,.24)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.35, 0.23);
  drawFootprint(ctx, cx, cy, 0.36, '#8c8a80');
  // توده‌های زغال
  for (const [ox, oy, r] of [[15, 1, 8], [21, 4, 6], [9, 5, 5], [-18, 2, 5]]) {
    poly(ctx, [[cx + ox - r, cy + oy + 1], [cx + ox - r * 0.4, cy + oy - r * 0.8], [cx + ox + r * 0.3, cy + oy - r * 0.7], [cx + ox + r, cy + oy + 1.5], [cx + ox, cy + oy + 3]], '#2e3138', 'rgba(8,10,12,.5)', 0.8);
    strokeLine(ctx, cx + ox - r * 0.5, cy + oy - r * 0.3, cx + ox + r * 0.2, cy + oy - r * 0.1, 'rgba(160,170,180,.3)', 0.8);
  }
  // سوله‌ی چوبی
  const g = prism(ctx, cx - 1, cy - 1, 0.25, 18, v12Pal('#b89f7c'));
  wallQuad(ctx, g.S, g.E, 0.3, 0.7, 0, 12, '#4a4038', 'rgba(20,15,10,.4)', 0.8);
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 12], [g.Wt[0] + 7, g.Wt[1] - 5]], '#6b4f3f', 'rgba(25,15,10,.35)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 12], [g.St[0] + 4, g.St[1] - 7]], '#574033', 'rgba(25,15,10,.35)', 0.8);
  // دکل چاه معدن (چهارپایه با چرخ)
  const tx = cx - 4, ty = cy - 18;
  for (const s of [-1, 1]) {
    strokeLine(ctx, tx + s * 9, ty + 4, tx + s * 2.5, ty - 38, '#5a666c', 2.4);
    strokeLine(ctx, tx + s * 7, ty - 7, tx - s * 7, ty - 7, '#5a666c', 1.5);
    strokeLine(ctx, tx + s * 5, ty - 21, tx - s * 5, ty - 21, '#5a666c', 1.4);
    strokeLine(ctx, tx + s * 8, ty - 1, tx - s * 6, ty - 14, '#5a666c', 1.2);
  }
  // چرخ قرقره
  ctx.save();
  ctx.translate(tx, ty - 40);
  ctx.rotate((typeof View !== 'undefined' ? View.time : 0) * 1.1);
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.strokeStyle = '#7b878d'; ctx.lineWidth = 2.2; ctx.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); ctx.lineTo(-Math.cos(a) * 8, -Math.sin(a) * 8); ctx.stroke(); }
  ctx.restore();
  fillCircle(ctx, tx, ty - 40, 2.4, '#d9c07a');
  strokeLine(ctx, tx + 4, ty - 40, tx + 4, ty + 2, '#3f464b', 1);
  fillCircle(ctx, tx - 12, ty - 31, 1.8, '#ff8e72');
  if (lvl >= 2) {
    prism(ctx, cx + 17, cy + 1, 0.17, 10, v12Pal('#a8947a'));
    poly(ctx, [[cx + 8, cy - 8], [cx + 17, cy - 3], [cx + 26, cy - 8], [cx + 17, cy - 13]], '#4a4a52', 'rgba(255,255,255,.2)', 0.7);
  }
}

/* ---------- معدن آهن: پله‌های خاکی، نوار نقاله و سنگ قهوه‌ای ---------- */
function drawIronmine(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const lvl = clamp(b.level || 1, 1, 3);
  if (lit) {
    v12Glow(ctx, cx, cy - 20, 26, 18, 'rgba(255,186,126,.1)');
    v12Lamp(ctx, cx - 14, cy - 8, 'rgba(255,204,126,');
    v12Lamp(ctx, cx + 15, cy - 2, 'rgba(255,176,110,', 4);
    fillEllipse(ctx, cx + 3, cy - 32, 9, 5, 'rgba(255,190,120,.22)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.35, 0.22);
  drawFootprint(ctx, cx, cy, 0.36, '#b9a58e');
  // تراس‌های معدن (پله‌های قهوه‌ای)
  for (let i = 0; i < 3; i++) {
    const w = 24 - i * 5, yy = cy - 3 - i * 7;
    poly(ctx, [[cx - w, yy + 3], [cx - w + 7, yy - 4], [cx + w - 4, yy - 6], [cx + w, yy + 1], [cx + 4, yy + 7]], i === 0 ? '#b07a58' : (i === 1 ? '#c08a63' : '#cfa07a'), 'rgba(70,40,25,.35)', 0.8);
    poly(ctx, [[cx - w + 7, yy - 4], [cx + w - 4, yy - 6], [cx + w - 10, yy - 9], [cx - w + 2, yy - 8]], '#a86a48', 'rgba(70,40,25,.25)', 0.6);
  }
  // سنگ‌های آهن براق
  for (const [ox, oy, s] of [[11, 7, 5], [-13, 5, 4], [17, 1, 4.5], [0, 6, 4]]) {
    poly(ctx, [[cx + ox - s, cy + oy + 1], [cx + ox - s * 0.4, cy + oy - s], [cx + ox + s * 0.5, cy + oy - s * 0.7], [cx + ox + s, cy + oy + 1.4], [cx + ox, cy + oy + 2.4]], '#8f4f31', 'rgba(50,25,15,.45)', 0.8);
    fillEllipse(ctx, cx + ox - s * 0.1, cy + oy - s * 0.45, s * 0.35, s * 0.18, 'rgba(246,176,124,.65)');
  }
  // خانه‌ی سنگ‌شکن
  const g = prism(ctx, cx - 15, cy - 3, 0.2, 15, v12Pal('#c9b294'));
  pane(ctx, g.W, g.S, 0.25, 0.55, 6, 11, false, { fill: '#7fb3c7', frame: '#8f7251', lw: 0.8 });
  wallQuad(ctx, g.S, g.E, 0.35, 0.65, 0, 9, '#6d543d', 'rgba(35,25,15,.4)', 0.8);
  // نوار نقاله‌ی شیب‌دار
  const ax = cx - 6, ay = cy - 5, bx = cx + 15, by = cy - 25;
  strokeLine(ctx, ax, ay, bx, by, '#4e5a60', 2.6);
  strokeLine(ctx, ax + 4, ay - 2, bx + 4, by - 2, '#8b979c', 1.5);
  for (let i = 1; i < 7; i++) {
    const p = lerpPt([ax, ay], [bx, by], i / 7);
    const p2 = lerpPt([ax + 4, ay - 2], [bx + 4, by - 2], i / 7);
    strokeLine(ctx, p[0], p[1], p2[0], p2[1], '#68757b', 0.9);
  }
  poly(ctx, [[bx - 5, by - 3], [bx + 7, by - 5], [bx + 8, by + 4], [bx, by + 5], [bx - 5, by + 1]], '#7c543c', 'rgba(40,25,15,.4)', 0.8);
  fillCircle(ctx, ax, ay, 2.4, '#3b464c');
  fillCircle(ctx, bx, by, 2.6, '#3b464c');
  if (lvl >= 2) {
    prism(ctx, cx + 18, cy + 3, 0.16, 9, v12Pal('#b9a58c'));
  }
}

/* ---------- چاه آب: پمپ‌خانه و مخزن روی پایه ---------- */
function drawWell(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  if (lit) {
    v12Glow(ctx, cx, cy - 16, 24, 16, 'rgba(170,214,255,.09)');
    v12Lamp(ctx, cx - 12, cy - 2, 'rgba(255,212,142,');
    v12Lamp(ctx, cx + 13, cy + 4, 'rgba(156,214,255,', 4);
    return;
  }
  drawShadow(ctx, cx, cy, 0.3, 0.19);
  drawFootprint(ctx, cx, cy, 0.3, '#c5c1b3');
  // پمپ‌خانه‌ی کوچک
  const g = prism(ctx, cx - 11, cy + 2, 0.2, 16, v12Pal('#d7d3c4'));
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 9], [g.Wt[0] + 6, g.Wt[1] - 4]], '#4e8aa5', 'rgba(20,40,50,.3)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 9], [g.St[0] + 3, g.St[1] - 6]], '#3f7691', 'rgba(20,40,50,.3)', 0.8);
  wallQuad(ctx, g.S, g.E, 0.35, 0.65, 0, 10, '#5a6e78', 'rgba(25,35,40,.4)', 0.8);
  // لوله‌ی چاه و آب فوران‌کننده
  const wx = cx + 7, wy = cy + 7;
  fillEllipse(ctx, wx, wy, 9, 4.4, 'rgba(74,164,210,.32)');
  fillEllipse(ctx, wx, wy, 5.5, 2.6, 'rgba(128,204,236,.55)');
  cylinder(ctx, wx, wy - 1, 2.6, 1.5, 3.2, 1.8, 13, { light: '#d8dde0', mid: '#b4bdc2', dark: '#87949a', top: '#e8eef0', rim: '#9aa6ac' }, {});
  const jet = 4 + Math.sin(t * 3 + b.seed) * 1.2;
  strokeLine(ctx, wx, wy - 14, wx + jet * 0.5, wy - 20, 'rgba(176,226,250,.75)', 1.6);
  strokeLine(ctx, wx, wy - 14, wx - jet * 0.4, wy - 18, 'rgba(176,226,250,.55)', 1.2);
  // مخزن آبی روی پایه‌ی فلزی
  const tx = cx + 15, ty = cy - 5;
  for (const s of [-1, 1]) strokeLine(ctx, tx + s * 6, ty + 11, tx + s * 2.5, ty + 3, '#7e8b92', 1.8);
  strokeLine(ctx, tx - 5, ty + 8, tx + 5, ty + 8, '#7e8b92', 1);
  cylinder(ctx, tx, ty + 5, 10, 4.6, 10, 4.6, 13, { light: '#d7eef6', mid: '#8ec6dc', dark: '#5895b0', top: '#d7eef6', rim: '#4d8ca6' }, { inner: 'rgba(54,132,170,.35)' });
  strokeLine(ctx, tx - 10, ty - 4, tx + 10, ty - 4, 'rgba(52,118,150,.45)', 1.2);
  fillEllipse(ctx, tx - 3, ty - 6.5, 2.4, 1.2, 'rgba(255,255,255,.5)');
}

/* ---------- نیروگاه آبی: دیواره‌ی بتنی، سرریز و توربین ---------- */
function drawHydro(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  if (lit) {
    v12Glow(ctx, cx, cy - 26, 30, 22, 'rgba(176,220,255,.1)');
    v12Lamp(ctx, cx - 16, cy - 12, 'rgba(255,216,150,');
    v12Lamp(ctx, cx + 14, cy - 4, 'rgba(164,218,255,', 4);
    return;
  }
  drawShadow(ctx, cx, cy + 2, 0.38, 0.2);
  // کانال آبی پشت سد
  fillEllipse(ctx, cx - 2, cy - 4, 31, 14, 'rgba(72,154,196,.52)');
  fillEllipse(ctx, cx - 6, cy - 7, 22, 8, 'rgba(126,202,232,.5)');
  // دیواره‌ی بتنی سد (منحنی)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 29, cy - 12);
  ctx.quadraticCurveTo(cx, cy - 20, cx + 28, cy - 10);
  ctx.lineTo(cx + 28, cy + 10);
  ctx.quadraticCurveTo(cx, cy + 2, cx - 29, cy + 12);
  ctx.closePath();
  const gr = ctx.createLinearGradient(cx - 29, 0, cx + 28, 0);
  gr.addColorStop(0, '#e2ded2'); gr.addColorStop(0.45, '#c9c5b9'); gr.addColorStop(1, '#9b988e');
  ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = 'rgba(50,45,40,.28)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  // درزهای بتنی و لکه‌های رطوبت
  for (let i = -2; i <= 2; i++) {
    const x0 = cx + i * 10;
    strokeLine(ctx, x0, cy - 13 + Math.abs(i) * 2, x0 + 1.5, cy + 10 - Math.abs(i) * 2, 'rgba(80,74,66,.22)', 1);
  }
  for (let i = 0; i < 3; i++) {
    const x0 = cx - 19 + i * 17;
    strokeLine(ctx, x0, cy - 8, x0, cy - 2, 'rgba(78,136,152,.35)', 1.4);
  }
  // سرریزها با آب جاری
  for (const ox of [-13, 2, 16]) {
    const w = 7.5;
    const yy = cy + 2 + Math.abs(ox) * 0.12;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + ox - w / 2, cy - 5);
    ctx.quadraticCurveTo(cx + ox - w * 0.2, yy + 6, cx + ox - w * 0.55 - 2, cy + 15);
    ctx.lineTo(cx + ox + w * 0.55 + 2, cy + 15);
    ctx.quadraticCurveTo(cx + ox + w * 0.2, yy + 6, cx + ox + w / 2, cy - 5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(176,228,246,.86)'; ctx.fill();
    ctx.strokeStyle = 'rgba(86,164,196,.5)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const ph = (t * 1.9 + k * 0.33 + ox * 0.07) % 1;
      const fy = cy - 2 + ph * 16;
      fillEllipse(ctx, cx + ox - 2 + k * 2.2, fy, 1.5, 0.9, 'rgba(244,253,255,.75)');
    }
  }
  // خانه‌ی توربین سمت راست
  const g = prism(ctx, cx + 20, cy + 6, 0.19, 14, v12Pal('#e3dccb'));
  pane(ctx, g.W, g.S, 0.25, 0.55, 5, 10, false, { fill: '#7fb7cc', frame: '#8b7252', lw: 0.8 });
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 8], [g.Wt[0] + 6, g.Wt[1] - 4]], '#3f7e9b', 'rgba(20,40,50,.3)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 8], [g.St[0] + 3, g.St[1] - 5]], '#326782', 'rgba(20,40,50,.3)', 0.8);
  fillCircle(ctx, cx - 8, cy + 14, 2.2, '#e9e4d6');
  fillEllipse(ctx, cx - 2, cy + 18, 17, 5, 'rgba(112,188,220,.4)');
}

/* ---------- نیروگاه بادی: سه توربین چرخان ---------- */
function drawWind(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  if (lit) {
    v12Glow(ctx, cx, cy - 40, 28, 26, 'rgba(190,220,255,.07)');
    for (const [ox, oy, h] of [[-13, 1, 62], [1, 6, 84], [15, -4, 72]]) {
      fillCircle(ctx, cx + ox, cy + oy - h - 8, 4.2, 'rgba(255,120,96,.28)');
      fillCircle(ctx, cx + ox, cy + oy - h - 8, 1.7, 'rgba(255,150,124,.94)');
    }
    v12Lamp(ctx, cx - 6, cy + 6, 'rgba(255,216,156,', 4);
    return;
  }
  drawShadow(ctx, cx, cy, 0.34, 0.16);
  drawFootprint(ctx, cx, cy, 0.34, '#c8c8b5');
  const towers = [[-13, 1, 62, 0.8], [1, 7, 84, 0], [15, -4, 71, 2.1]];
  for (const [ox, oy, h, ph] of towers) {
    const bx = cx + ox, by = cy + oy;
    fillEllipse(ctx, bx + 2, by + 2, 7, 3, 'rgba(20,40,30,.18)');
    // برج کشیده‌ی سفید
    poly(ctx, [[bx - 4.4, by], [bx - 1.8, by - h], [bx + 1.8, by - h], [bx + 4.4, by]], '#eef0ec', 'rgba(70,80,84,.3)', 0.85);
    poly(ctx, [[bx + 0.5, by], [bx + 0.8, by - h], [bx + 1.8, by - h], [bx + 4.4, by]], 'rgba(120,136,142,.35)', null, 0);
    // نوار قرمز
    strokeLine(ctx, bx - 1.6, by - h * 0.42, bx + 1.7, by - h * 0.42, '#d45c4a', 2.6);
    // ناسل
    const ny = by - h - 1;
    fillEllipse(ctx, bx + 0.4, ny, 5.2, 3.2, '#e3e8e8');
    fillEllipse(ctx, bx + 0.9, ny - 0.3, 3.2, 1.6, '#f7fbfb');
    // پره‌ها
    const ang = t * 1.25 + ph;
    for (let k = 0; k < 3; k++) {
      const a = ang + k * TAU / 3;
      const ex = bx + 0.6 + Math.cos(a) * 28, ey = ny - 0.6 + Math.sin(a) * 28;
      const mx = bx + 0.6 + Math.cos(a + 0.2) * 14, my = ny - 0.6 + Math.sin(a + 0.2) * 14;
      strokeLine(ctx, bx + 0.6, ny - 0.6, ex, ey, '#f4f6f4', 2.4);
      strokeLine(ctx, mx, my, ex, ey, 'rgba(180,194,196,.85)', 1.1);
    }
    fillCircle(ctx, bx + 0.6, ny - 0.6, 2.3, '#dbe3e4');
    fillCircle(ctx, bx + 0.2, ny - 1, 0.9, '#ffffff');
    fillCircle(ctx, bx + 0.6, ny - 4.6, 1.4, '#e67862');
  }
}

/* ---------- نیروگاه زغالی: برج خنک‌کننده، دودکش، سوله و توده‌ی زغال ---------- */
function drawCoal(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const rx = 0.39 * TW, ry = 0.39 * TH;
  if (lit) {
    v12Glow(ctx, cx, cy - 34, rx, ry * 1.5, 'rgba(255,184,112,.1)');
    drawCoolingTower(ctx, cx + rx * 0.52, cy - ry * 0.3, { h: 46, rxT: 9.4, rxB: 13.4, ryT: 3.9, ryB: 5.7 }, true);
    drawPowerStack(ctx, cx - rx * 0.52, cy + ry * 0.1, { h: 52, r: 4.4 }, true);
    v12Lamp(ctx, cx - 4, cy + 10, 'rgba(255,210,130,');
    wallQuad(ctx, [cx - 18, cy + 2], [cx + 3, cy + 12], 0.25, 0.55, 6, 14, 'rgba(255,200,112,.82)', null, 0);
    return;
  }
  drawShadow(ctx, cx, cy, 0.4, 0.24);
  drawFootprint(ctx, cx, cy, 0.4, '#a9a69c');
  // سوله‌ی دیگ بخار
  const g = prism(ctx, cx - 4, cy + 2, 0.28, 24, v12Pal('#a8a49a'));
  for (let i = 0; i < 4; i++) {
    const t0 = 0.08 + i * 0.22;
    wallQuad(ctx, g.W, g.S, t0, t0 + 0.13, 8, 17, i === 1 ? '#ffd07a' : '#6f95a4', 'rgba(40,40,36,.3)', 0.8);
    wallQuad(ctx, g.S, g.E, t0, t0 + 0.13, 8, 17, i === 2 ? '#ffd07a' : '#5d8394', 'rgba(40,40,36,.3)', 0.8);
  }
  // برج خنک‌کننده
  drawCoolingTower(ctx, cx + rx * 0.52, cy - ry * 0.3, { h: 46, rxT: 9.4, rxB: 13.4, ryT: 3.9, ryB: 5.7 }, false);
  // دودکش
  drawPowerStack(ctx, cx - rx * 0.52, cy + ry * 0.1, { h: 52, r: 4.4 }, false);
  // توده‌ی زغال
  for (const [ox, oy, r] of [[17, 10, 7], [23, 7, 5], [11, 13, 4.5]]) {
    poly(ctx, [[cx + ox - r, cy + oy + 1], [cx + ox - r * 0.3, cy + oy - r * 0.85], [cx + ox + r * 0.4, cy + oy - r * 0.7], [cx + ox + r, cy + oy + 1.5], [cx + ox, cy + oy + 3]], '#2b2e34', 'rgba(8,10,12,.5)', 0.8);
  }
  // نوار نقاله به سمت سوله
  strokeLine(ctx, cx + 8, cy + 6, cx + 3, cy - 12, '#59646a', 2.2);
  strokeLine(ctx, cx + 10, cy + 5, cx + 5, cy - 13, '#8d999e', 1.2);
}

/* ---------- نیروگاه نفتی: مخازن بزرگ، برج تقطیر و دودکش ---------- */
function drawOil(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const rx = 0.39 * TW, ry = 0.39 * TH;
  if (lit) {
    v12Glow(ctx, cx, cy - 28, rx, ry * 1.4, 'rgba(255,196,132,.1)');
    drawPowerStack(ctx, cx - rx * 0.62, cy + ry * 0.05, { h: 46, r: 3.9 }, true);
    v12Lamp(ctx, cx + rx * 0.45, cy + ry * 0.3, 'rgba(255,210,140,');
    v12Lamp(ctx, cx - rx * 0.1, cy + 10, 'rgba(255,198,124,', 4);
    for (const ox of [-14, 12]) fillCircle(ctx, cx + ox, cy - 8, 3, 'rgba(255,210,146,.4)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.4, 0.23);
  drawFootprint(ctx, cx, cy, 0.4, '#a7a69e');
  // سکوی فرآوری
  prism(ctx, cx - 2, cy - 2, 0.22, 20, v12Pal('#d4d0c4'));
  // برج تقطیر بلند
  const dist = { light: '#e7e2d6', mid: '#c8c4b8', dark: '#98958c', top: '#d8d3c8', rim: '#8e8a80' };
  cylinder(ctx, cx - 3, cy - 3, 6.5, 3.0, 7.5, 3.6, 44, dist, {});
  for (const hh of [12, 24, 34]) strokeLine(ctx, cx - 9.5, cy - 3 - hh, cx + 3.5, cy - 3 - hh, 'rgba(95,90,82,.35)', 1.2);
  fillEllipse(ctx, cx - 3, cy - 49, 3.2, 1.5, 'rgba(255,170,100,.35)');
  // دو مخزن نفتی بزرگ
  const tank = { light: '#f0eadc', mid: '#d2ccbe', dark: '#9f9b90', top: '#f6f1e4', rim: '#b3ada0' };
  cylinder(ctx, cx + 17, cy + 5, 10.5, 4.8, 11, 5.2, 19, tank, { inner: 'rgba(52,48,42,.28)' });
  cylinder(ctx, cx + 2, cy + 16, 8.5, 3.8, 9, 4.2, 15, tank, {});
  strokeLine(ctx, cx + 6, cy - 7, cx + 28, cy - 8, 'rgba(100,94,84,.35)', 1.2);
  strokeLine(ctx, cx + 6, cy - 2, cx + 28, cy - 3, 'rgba(100,94,84,.3)', 1.2);
  // دودکش
  drawPowerStack(ctx, cx - rx * 0.62, cy + ry * 0.05, { h: 46, r: 3.9 }, false);
  // لوله‌های رابط نفت
  for (const [a, b2] of [[[cx - 12, cy + 2], [cx - 16, cy + 8]], [[cx - 4, cy + 2], [cx + 7, cy + 5]], [[cx - 8, cy + 4], [cx + 2, cy + 13]]]) {
    strokeLine(ctx, a[0], a[1], b2[0], b2[1], '#78848a', 2.4);
    strokeLine(ctx, a[0], a[1] - 0.8, b2[0], b2[1] - 0.8, 'rgba(255,255,255,.3)', 0.8);
  }
}

/* ---------- سد: دیواره‌ی بزرگ بتنی با دریچه‌های سرریز ---------- */
function drawDam(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  if (lit) {
    v12Glow(ctx, cx, cy - 28, 31, 22, 'rgba(178,222,255,.09)');
    fillCircle(ctx, cx - 20, cy - 30, 6, 'rgba(255,118,92,.28)');
    fillCircle(ctx, cx - 20, cy - 30, 2.2, 'rgba(255,150,122,.94)');
    fillCircle(ctx, cx + 20, cy - 24, 5, 'rgba(255,118,92,.25)');
    fillCircle(ctx, cx + 20, cy - 24, 1.9, 'rgba(255,150,122,.94)');
    v12Lamp(ctx, cx, cy - 8, 'rgba(255,216,150,');
    return;
  }
  drawShadow(ctx, cx, cy + 3, 0.44, 0.22);
  // دریاچه‌ی پشت سد
  fillEllipse(ctx, cx, cy - 12, 36, 15, 'rgba(66,150,194,.6)');
  fillEllipse(ctx, cx - 4, cy - 15, 27, 9, 'rgba(122,200,232,.6)');
  // کوه‌های دو طرف
  poly(ctx, [[cx - 36, cy], [cx - 27, cy - 26], [cx - 17, cy - 10], [cx - 8, cy]], '#b7b3a5', 'rgba(50,45,38,.25)', 0.9);
  poly(ctx, [[cx + 8, cy], [cx + 19, cy - 22], [cx + 29, cy - 8], [cx + 36, cy]], '#a9a699', 'rgba(50,45,38,.25)', 0.9);
  // دیواره‌ی اصلی سد
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy - 16);
  ctx.quadraticCurveTo(cx, cy - 24, cx + 22, cy - 16);
  ctx.lineTo(cx + 27, cy + 14);
  ctx.quadraticCurveTo(cx, cy + 6, cx - 27, cy + 14);
  ctx.closePath();
  const gr = ctx.createLinearGradient(cx - 27, 0, cx + 27, 0);
  gr.addColorStop(0, '#e8e3d6'); gr.addColorStop(0.45, '#cfcabe'); gr.addColorStop(1, '#96938a');
  ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = 'rgba(48,44,38,.3)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  // لبه‌ی بالای سد (جاده)
  strokeLine(ctx, cx - 22, cy - 16, cx, cy - 23, '#f3efe4', 2.4);
  strokeLine(ctx, cx, cy - 23, cx + 22, cy - 16, '#dedacf', 2.2);
  // دریچه‌های سرریز
  for (const [ox, w] of [[-12, 8], [0, 9], [13, 8]]) {
    wallQuad(ctx, [cx - 14, cy + 2], [cx + 14, cy - 3], 0.5 + ox * 0.017, 0.5 + ox * 0.017 + w * 0.03, 1, 11, '#8d9096', 'rgba(50,50,54,.35)', 0.8);
    const bx = cx + ox, by = cy - 2 - Math.abs(ox) * 0.12;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx - w * 0.42, by);
    ctx.quadraticCurveTo(bx - w * 0.25, by + 9, bx - w * 0.6, cy + 24);
    ctx.lineTo(bx + w * 0.6, cy + 24);
    ctx.quadraticCurveTo(bx + w * 0.25, by + 9, bx + w * 0.42, by);
    ctx.closePath();
    ctx.fillStyle = 'rgba(172,226,246,.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(84,160,192,.5)'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const ph = (t * 2.1 + k * 0.34 + ox * 0.09) % 1;
      fillEllipse(ctx, bx - 2 + k * 2.2, by + 2 + ph * 22, 1.7, 1.0, 'rgba(246,253,255,.78)');
    }
  }
  // توربین‌ها در پای دیواره
  for (const ox of [-15, 15]) {
    fillEllipse(ctx, cx + ox, cy + 18, 6, 2.8, '#d9d4c7');
    fillEllipse(ctx, cx + ox, cy + 17, 4.2, 1.9, '#aab4b8');
    fillCircle(ctx, cx + ox, cy + 16.5, 1.5, '#6e7a80');
  }
  // چراغ‌های قرمز
  fillCircle(ctx, cx - 20, cy - 30, 1.8, '#e86a55');
  fillCircle(ctx, cx + 20, cy - 24, 1.8, '#e86a55');
}

/* ---------- پست برق: حیاط ترانسفورماتور، دکل‌های فشار قوی و اتاق فرمان ---------- */
function drawSubstation(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  const rx = 0.37 * TW, ry = 0.37 * TH;
  if (lit) {
    v12Glow(ctx, cx, cy - 18, rx, ry * 1.2, 'rgba(255,220,150,.09)');
    v12Lamp(ctx, cx - 12, cy - 2, 'rgba(255,214,144,');
    v12Lamp(ctx, cx + 15, cy + 4, 'rgba(255,206,132,', 4);
    const gl = 0.45 + 0.4 * Math.sin(t * 3.2);
    fillCircle(ctx, cx - 3, cy - 34, 5, `rgba(255,112,92,${0.22 + gl * 0.16})`);
    fillCircle(ctx, cx - 3, cy - 34, 1.9, 'rgba(255,140,116,.95)');
    fillCircle(ctx, cx + 15, cy - 28, 4, 'rgba(255,112,92,.22)');
    fillCircle(ctx, cx + 15, cy - 28, 1.7, 'rgba(255,140,116,.9)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.36, 0.18);
  drawFootprint(ctx, cx, cy, 0.38, '#b9b7ab');
  // حصار دور حیاط
  const fence = [[-28, 0], [0, 14], [28, 0], [0, -14]];
  for (let s = 0; s < 4; s++) {
    const a = [cx + fence[s][0], cy + fence[s][1]], b2 = [cx + fence[(s + 1) % 4][0], cy + fence[(s + 1) % 4][1]];
    for (let i = 0; i <= 6; i++) {
      const p = lerpPt(a, b2, i / 6);
      strokeLine(ctx, p[0], p[1] + 1, p[0], p[1] - 7, '#89939a', 1.1);
    }
    strokeLine(ctx, a[0], a[1] - 5, b2[0], b2[1] - 5, '#7d878e', 1.1);
  }
  // اتاق فرمان کوچک
  const g = prism(ctx, cx - 15, cy - 3, 0.16, 13, v12Pal('#d8d1c0'));
  pane(ctx, g.W, g.S, 0.25, 0.55, 5, 10, false, { fill: '#7bb0c4', frame: '#8a7456', lw: 0.8 });
  wallQuad(ctx, g.S, g.E, 0.35, 0.65, 0, 9, '#6f7d84', 'rgba(30,40,45,.35)', 0.7);
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 7], [g.Wt[0] + 5, g.Wt[1] - 4]], '#5f7f92', 'rgba(25,40,50,.3)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 7], [g.St[0] + 3, g.St[1] - 5]], '#4c6a7c', 'rgba(25,40,50,.3)', 0.8);
  // ترانسفورماتورها با رادیاتور و بوشینگ
  const tr = { light: '#c7d1cc', mid: '#9eaba8', dark: '#748380', top: '#d4dcd8', rim: '#7e8c89' };
  for (const [ox, oy, sc] of [[6, 5, 1], [17, -1, 0.86], [1, -4, 0.8]]) {
    cylinder(ctx, cx + ox, cy + oy, 6.5 * sc, 3.0 * sc, 6.8 * sc, 3.2 * sc, 15 * sc, tr, {});
    for (const fx of [-1, 1]) strokeLine(ctx, cx + ox + fx * 7 * sc, cy + oy - 1, cx + ox + fx * 7 * sc, cy + oy - 11 * sc, 'rgba(70,80,80,.45)', 1.3);
    for (const fx of [-2.5, 0, 2.5]) strokeLine(ctx, cx + ox + fx * sc, cy + oy - 15 * sc, cx + ox + fx * sc, cy + oy - 21 * sc, '#b86a55', 1.5 * sc);
    fillCircle(ctx, cx + ox - 2.5 * sc, cy + oy - 21 * sc, 1.1 * sc, '#e9d7b8');
    fillCircle(ctx, cx + ox, cy + oy - 21 * sc, 1.1 * sc, '#e9d7b8');
    fillCircle(ctx, cx + ox + 2.5 * sc, cy + oy - 21 * sc, 1.1 * sc, '#e9d7b8');
  }
  // دکل‌های فشار قوی با مقره و کابل
  for (const [ox, oy, h] of [[-20, 5, 38], [21, 3, 34]]) {
    const bx = cx + ox, by = cy + oy;
    strokeLine(ctx, bx - 6, by, bx, by - h, '#66737a', 2);
    strokeLine(ctx, bx + 6, by, bx, by - h, '#77848b', 2);
    for (let k = 1; k <= 3; k++) { const y = by - h * k / 3.2; const w = 7 * k / 3.2 + 2; strokeLine(ctx, bx - w, y, bx + w, y, '#5f6c73', 1.6); strokeLine(ctx, bx - w * 0.6, y, bx + w * 0.6, y + h / 4.5, '#5f6c73', 1); }
    for (const fx of [-1, 0, 1]) { fillCircle(ctx, bx + fx * 8, by - h + 2, 1.4, '#d7cfbf'); }
    fillCircle(ctx, bx, by - h - 1, 1.8, '#e86a55');
  }
  // کابل‌های فشار قوی بین دو دکل
  ctx.save();
  ctx.strokeStyle = 'rgba(70,78,82,.6)';
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 3; k++) {
    const y1 = cy - 33 + k * 2, y2 = cy - 30 + k * 2;
    ctx.beginPath();
    ctx.moveTo(cx - 20, y1 + 7);
    ctx.quadraticCurveTo(cx, y1 + 24 + k * 2, cx + 21, y2 + 6);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- تصفیه‌خانه آب: حوضچه‌های ته‌نشینی گردان و مخزن آبی ---------- */
function drawWaterTreat(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  if (lit) {
    v12Glow(ctx, cx, cy - 16, 28, 17, 'rgba(160,212,255,.09)');
    v12Lamp(ctx, cx - 16, cy + 1, 'rgba(255,216,150,');
    v12Lamp(ctx, cx + 17, cy - 1, 'rgba(166,220,255,', 4);
    fillEllipse(ctx, cx - 4, cy + 2, 14, 6, 'rgba(124,200,238,.2)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.38, 0.18);
  drawFootprint(ctx, cx, cy, 0.38, '#c6c6b8');
  // حوضچه‌های گرد با آب آبی
  for (const [ox, oy, r, ph] of [[-9, 5, 11, 0], [11, 1, 9.5, 1.4]]) {
    const px = cx + ox, py = cy + oy;
    fillEllipse(ctx, px, py + 2, r + 2, (r + 2) * 0.5, '#b9b8ac');
    fillEllipse(ctx, px, py, r + 1.5, (r + 1.5) * 0.5, '#e3e0d4');
    fillEllipse(ctx, px, py, r - 1.5, (r - 1.5) * 0.5, '#66aecd');
    fillEllipse(ctx, px - 2, py - 1, r * 0.55, (r * 0.55) * 0.5, 'rgba(168,224,246,.6)');
    // پل چرخان روی حوضچه
    const a = t * 0.35 + ph;
    const ex = Math.cos(a) * r, ey = Math.sin(a) * r * 0.5;
    strokeLine(ctx, px - ex, py - ey, px + ex, py + ey, '#e9e5d9', 2);
    fillCircle(ctx, px, py, 2.2, '#c9c6ba');
    fillCircle(ctx, px, py - 2.5, 1.4, '#8a9598');
  }
  // مخزن آب پاک (استوانه‌ی آبی)
  cylinder(ctx, cx - 17, cy - 4, 8, 3.8, 8.5, 4.0, 22, { light: '#d8f0f8', mid: '#8ac8de', dark: '#5595b0', top: '#d4edf6', rim: '#4e8ba4' }, { inner: 'rgba(62,142,180,.3)' });
  strokeLine(ctx, cx - 25.5, cy - 13, cx - 8.5, cy - 13, 'rgba(50,114,146,.4)', 1.2);
  strokeLine(ctx, cx - 25.5, cy - 6, cx - 8.5, cy - 6, 'rgba(50,114,146,.35)', 1.2);
  // اتاق کنترل و لوله‌ها
  const g = prism(ctx, cx + 13, cy - 8, 0.18, 15, v12Pal('#dcd6c6'));
  pane(ctx, g.W, g.S, 0.25, 0.55, 6, 11, false, { fill: '#7db7ce', frame: '#8b7252', lw: 0.8 });
  pane(ctx, g.W, g.S, 0.62, 0.86, 6, 11, false, { fill: '#70a9c0', frame: '#8b7252', lw: 0.8 });
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 8], [g.Wt[0] + 6, g.Wt[1] - 4]], '#467f9a', 'rgba(20,40,50,.3)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 8], [g.St[0] + 3, g.St[1] - 5]], '#376b85', 'rgba(20,40,50,.3)', 0.8);
  strokeLine(ctx, cx - 8, cy + 1, cx - 2, cy + 3, '#5f8fa5', 2.6);
  strokeLine(ctx, cx + 2, cy + 1, cx + 6, cy - 1, '#5f8fa5', 2.6);
}

/* ---------- فاضلاب‌خانه: حوضچه‌ی تیره، لوله‌ی خروجی و پساب به آب ---------- */
function drawSewage(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const t = typeof View !== 'undefined' ? View.time : 0;
  if (lit) {
    v12Glow(ctx, cx, cy - 13, 26, 15, 'rgba(255,206,150,.08)');
    v12Lamp(ctx, cx - 15, cy - 2, 'rgba(255,214,150,');
    v12Lamp(ctx, cx + 17, cy + 3, 'rgba(255,190,122,', 4);
    fillEllipse(ctx, cx - 8, cy + 6, 12, 5, 'rgba(198,152,96,.22)');
    return;
  }
  drawShadow(ctx, cx, cy, 0.36, 0.19);
  drawFootprint(ctx, cx, cy, 0.36, '#b6b1a3');
  // حوضچه‌ی ته‌نشینی بزرگ با پساب قهوه‌ای
  const px = cx - 8, py = cy + 5;
  fillEllipse(ctx, px, py + 2, 15, 7.2, '#b0aa9c');
  fillEllipse(ctx, px, py, 14, 6.6, '#d3cdbf');
  fillEllipse(ctx, px, py, 11.8, 5.4, '#8a6f52');
  fillEllipse(ctx, px - 2, py - 1, 7, 3.0, 'rgba(190,158,112,.55)');
  // پل چرخان
  const a = t * 0.3;
  strokeLine(ctx, px - Math.cos(a) * 11, py - Math.sin(a) * 5, px + Math.cos(a) * 11, py + Math.sin(a) * 5, '#e3ddd0', 2);
  fillCircle(ctx, px, py, 2.4, '#bfb9ac');
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.5 + i * 0.25) % 1;
    fillCircle(ctx, px - 6 + i * 4, py - 1 + Math.sin(ph * TAU) * 2, 1.3, 'rgba(232,212,180,.65)');
  }
  // حوضچه‌ی کوچک و اتاق کنترل
  fillEllipse(ctx, cx + 12, cy - 3, 8, 4, '#cfc9ba');
  fillEllipse(ctx, cx + 12, cy - 3, 6, 2.8, '#7a634a');
  const g = prism(ctx, cx + 12, cy - 9, 0.19, 14, v12Pal('#d8cdb9'));
  pane(ctx, g.W, g.S, 0.25, 0.55, 5, 10, false, { fill: '#86b7c8', frame: '#8a7252', lw: 0.8 });
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 8], [g.Wt[0] + 6, g.Wt[1] - 4]], '#6a7b6e', 'rgba(25,35,30,.3)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 8], [g.St[0] + 3, g.St[1] - 5]], '#56665a', 'rgba(25,35,30,.3)', 0.8);
  // لوله‌ی خروجی به سمت آب و پساب جاری
  const ex = cx - 26, ey = cy + 1;
  strokeLine(ctx, cx - 20, cy + 7, ex + 4, ey + 6, '#7f8a8c', 3.4);
  strokeLine(ctx, cx - 20, cy + 7, ex + 4, ey + 6, 'rgba(255,255,255,.22)', 1);
  fillEllipse(ctx, ex + 3, ey + 6, 4.2, 2.2, '#5d686b');
  // فوران و امواج پساب
  for (let i = 0; i < 3; i++) {
    const ph = (t * 1.4 + i * 0.33) % 1;
    ctx.save();
    ctx.globalAlpha = 0.74 - ph * 0.55;
    fillEllipse(ctx, ex - 4 - ph * 12, ey + 8 + ph * 2, 8 + ph * 8, 3.4 + ph * 3, i % 2 ? 'rgba(146,116,82,.85)' : 'rgba(188,158,116,.8)');
    fillEllipse(ctx, ex - 5 - ph * 12, ey + 7 + ph * 2, 4 + ph * 4, 1.4 + ph * 1.2, 'rgba(236,220,192,.5)');
    ctx.restore();
  }
  fillCircle(ctx, cx + 20, cy + 9, 2.2, '#8b7458');
  fillCircle(ctx, cx + 23, cy + 11, 1.4, '#a78d6b');
}
