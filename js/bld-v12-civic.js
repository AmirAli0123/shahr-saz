'use strict';

/* ============================================================
   ساختمان‌های نسخه ۱٫۲: خدمات شهری (آشغالی، آتش‌نشانی، پلیس، درمانگاه)
   ============================================================ */
function v12SignBadge(ctx, x, y, r, fill, glyph) {
  fillCircle(ctx, x, y, r, 'rgba(20,30,30,.22)');
  fillCircle(ctx, x, y - 0.6, r, fill);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.arc(x, y - 0.6, r - 0.7, 0, TAU); ctx.stroke();
  if (glyph === 'recycle') {
    strokeLine(ctx, x - r * 0.42, y - 0.2, x, y - r * 0.62, '#2e7d4f', 1.4);
    strokeLine(ctx, x, y - r * 0.62, x + r * 0.44, y - 0.1, '#2e7d4f', 1.4);
    strokeLine(ctx, x + r * 0.44, y - 0.1, x - r * 0.04, y + r * 0.48, '#2e7f52', 1.4);
    strokeLine(ctx, x - r * 0.04, y + r * 0.48, x - r * 0.42, y - 0.2, '#2e7f52', 1.4);
  } else if (glyph === 'cross') {
    strokeLine(ctx, x - r * 0.48, y - 0.6, x + r * 0.48, y - 0.6, '#2f9c62', 2.4);
    strokeLine(ctx, x, y - r * 0.6, x, y - 0.6 + r * 0.6, '#2f9c62', 2.4);
  } else if (glyph === 'shield') {
    poly(ctx, [[x, y - r * 0.7], [x + r * 0.48, y - r * 0.4], [x + r * 0.36, y + r * 0.42], [x, y + r * 0.72], [x - r * 0.36, y + r * 0.42], [x - r * 0.48, y - r * 0.4]], '#2f5d8f', 'rgba(255,255,255,.8)', 0.8);
  } else if (glyph === 'flame') {
    poly(ctx, [[x, y - r * 0.66], [x + r * 0.34, y - r * 0.05], [x + r * 0.26, y + r * 0.46], [x, y + r * 0.64], [x - r * 0.28, y + r * 0.46], [x - r * 0.36, y - r * 0.08]], '#ffd066', 'rgba(130,50,20,.35)', 0.7);
    poly(ctx, [[x, y - r * 0.18], [x + r * 0.16, y + r * 0.26], [x, y + r * 0.6], [x - r * 0.18, y + r * 0.24]], '#f0743e', null, 0);
  }
}

/* ---------- آشغالی: انبار بازیافت، سطل‌های رنگی و حیاط ---------- */
function drawGarbage(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const f = 0.36, h = 22, rx = f * TW, ry = f * TH;
  const wall = '#d7d8cc', roof = '#6f9f7c';
  if (lit) {
    const g = { rx, ry, h, W: [cx - rx, cy], S: [cx, cy + ry], E: [cx + rx, cy] };
    v12Glow(ctx, cx, cy - 12, rx * 0.95, ry * 1.15);
    v12WindowLights(ctx, g, 2, 1, 41);
    fillCircle(ctx, cx - rx * 0.7, cy + ry * 0.15, 5, 'rgba(255,222,158,.3)');
    fillCircle(ctx, cx - rx * 0.7, cy + ry * 0.15, 1.7, 'rgba(255,244,212,.95)');
    fillCircle(ctx, cx + rx * 0.72, cy + ry * 0.35, 4.5, 'rgba(255,216,150,.25)');
    return;
  }
  drawShadow(ctx, cx, cy, f, 0.2);
  drawFootprint(ctx, cx, cy, f, '#c9c6b9');
  // نرده‌ی حیاط
  for (let i = 0; i < 7; i++) {
    const t = 0.06 + i * 0.145;
    const p0 = lerpPt([cx - rx, cy], [cx, cy + ry], t);
    strokeLine(ctx, p0[0], p0[1], p0[0], p0[1] - 9, '#9aa39d', 1.2);
  }
  strokeLine(ctx, cx - rx, cy - 7, cx, cy + ry - 7, '#8d9992', 1.3);
  // انبار اصلی
  const g = prism(ctx, cx, cy, f * 0.86, h, v12Pal(wall));
  v12Windows(ctx, { rx: g.rx, ry: g.ry, h, W: g.W, S: g.S, E: g.E }, 2, 1, false, wall, 41);
  // در بزرگ انبار
  wallQuad(ctx, g.S, g.E, 0.3, 0.68, 0, 13, '#7f8f84', 'rgba(40,48,42,.35)', 0.9);
  for (let i = 1; i < 4; i++) warpLine(ctx, g.S, g.E, 0.3, 0.68, i * 3.2, 'rgba(255,255,255,.18)');
  // بام سبز شیب‌دار
  poly(ctx, [[g.Wt[0] - 2, g.Wt[1] + 1], [g.St[0], g.St[1] + 3], [g.apexBase[0], g.apexBase[1] - 11], [g.Wt[0] + 7, g.Wt[1] - 5]], roof, 'rgba(35,70,48,.25)', 0.8);
  poly(ctx, [[g.St[0], g.St[1] + 3], [g.Et[0] + 2, g.Et[1] + 1], [g.apexBase[0], g.apexBase[1] - 11], [g.St[0] + 4, g.St[1] - 7]], shade(roof, -0.16), 'rgba(35,70,48,.25)', 0.8);
  // تابلو بازیافت
  v12SignBadge(ctx, cx + rx * 0.15, cy - h - 13, 7.4, '#f4efdf', 'recycle');
  // سطل‌های بازیافت رنگی جلوی انبار
  const bins = [[-0.66, 0.36, '#4f9b6a'], [-0.42, 0.58, '#4d8fc0'], [-0.18, 0.76, '#e2a13f'], [0.66, 0.28, '#d06852']];
  for (const [bx, by, col] of bins) {
    const x = cx + bx * rx, y = cy + by * ry;
    poly(ctx, [[x - 5, y], [x + 5, y - 1.5], [x + 5, y - 9.5], [x - 5, y - 8]], col, 'rgba(30,35,30,.3)', 0.7);
    poly(ctx, [[x - 5, y - 8], [x + 5, y - 9.5], [x + 8, y - 12], [x - 2, y - 10.5]], shade(col, 0.22), 'rgba(30,35,30,.25)', 0.7);
    strokeLine(ctx, x - 2, y - 6.5, x + 2, y - 7.2, 'rgba(255,255,255,.45)', 1);
    fillEllipse(ctx, x + 5.6, y + 1.6, 6, 2.2, 'rgba(20,30,25,.16)');
  }
  // توده‌ی زباله‌ی جمع‌شده
  fillEllipse(ctx, cx + rx * 0.42, cy + ry * 0.42, 6.5, 4.2, '#a9a28f');
  fillEllipse(ctx, cx + rx * 0.38, cy + ry * 0.38, 4.0, 2.6, '#c0b8a4');
}
function warpLine(ctx, A, B, t0, t1, h, color) {
  const p0 = lerpPt(A, B, t0), p1 = lerpPt(A, B, t1);
  strokeLine(ctx, p0[0], p0[1] - h, p1[0], p1[1] - h, color, 0.8);
}

/* ---------- آتش‌نشانی: ایستگاه قرمز با دو دهانه‌ی گاراژ و برج خشک ---------- */
function drawFire(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const f = 0.34, h = 33, rx = f * TW, ry = f * TH;
  const wall = '#d95c48', wall2 = '#c44b3a', trim = '#f5e7d2';
  if (lit) {
    const g = { rx, ry, h, W: [cx - rx, cy], S: [cx, cy + ry], E: [cx + rx, cy] };
    v12Glow(ctx, cx, cy - 16, rx, ry * 1.2);
    wallQuad(ctx, g.S, g.E, 0.13, 0.36, 1.5, 12, 'rgba(255,206,120,.88)', null, 0);
    wallQuad(ctx, g.S, g.E, 0.5, 0.73, 1.5, 12, 'rgba(255,206,120,.82)', null, 0);
    wallQuad(ctx, g.W, g.S, 0.58, 0.88, 15, 25, 'rgba(255,214,140,.86)', null, 0);
    wallQuad(ctx, g.S, g.E, 0.82, 0.94, 15, 25, 'rgba(255,210,132,.8)', null, 0);
    fillCircle(ctx, cx + rx * 0.12, cy + ry * 0.9 - 5, 8, 'rgba(255,196,110,.24)');
    fillCircle(ctx, cx - rx * 0.55, cy - 1, 4.2, 'rgba(255,100,80,.35)');
    fillCircle(ctx, cx - rx * 0.55, cy - 1, 1.6, 'rgba(255,150,128,.95)');
    return;
  }
  drawShadow(ctx, cx, cy, f, 0.21);
  drawFootprint(ctx, cx, cy, f, '#d6cbb9');
  const g = prism(ctx, cx, cy, f, h, { left: wall, right: wall2, top: '#e8dbc7' });
  // نوار سفید زیر بام
  wallQuad(ctx, g.W, g.S, 0.02, 0.98, h - 5, h - 2.2, trim, null, 0);
  wallQuad(ctx, g.S, g.E, 0.02, 0.98, h - 5, h - 2.2, shade(trim, -0.12), null, 0);
  // دو دهانه‌ی گاراژ با درهای طنابی قرمز تیره
  for (const [a, b2] of [[0.11, 0.38], [0.48, 0.75]]) {
    wallQuad(ctx, g.S, g.E, a, b2, 0, 14, '#8e3a2c', 'rgba(40,18,14,.45)', 1);
    for (let i = 1; i < 5; i++) wallQuad(ctx, g.S, g.E, a + 0.01, b2 - 0.01, i * 2.8, i * 2.8 + 0.7, 'rgba(255,220,200,.28)', null, 0);
    wallQuad(ctx, g.S, g.E, a + 0.03, b2 - 0.03, 0, 1.4, 'rgba(255,224,160,.35)', null, 0);
  }
  // پنجره‌ها و طبقه‌ی بالا
  pane(ctx, g.W, g.S, 0.56, 0.68, 16, 25, false, { fill: '#8bc0d2', frame: trim, lw: 1 });
  pane(ctx, g.W, g.S, 0.74, 0.86, 16, 25, false, { fill: '#7fb4c8', frame: trim, lw: 1 });
  pane(ctx, g.S, g.E, 0.8, 0.93, 16, 25, false, { fill: '#74a8bd', frame: trim, lw: 1 });
  pane(ctx, g.S, g.E, 0.04, 0.07, 16, 25, false, { fill: '#74a8bd', frame: trim, lw: 1, vbar: false });
  // تابلوی نشان ایستگاه
  v12SignBadge(ctx, cx - rx * 0.2, cy - h * 0.68, 6.8, '#fff3df', 'flame');
  // برج خشک (پشت بام سمت چپ)
  const tx = cx - rx * 0.62, ty = cy - h + 2;
  poly(ctx, [[tx - 6, ty + 2], [tx + 6, ty - 1], [tx + 6, ty - 19], [tx - 6, ty - 16]], '#eadfcc', 'rgba(50,40,32,.28)', 0.8);
  poly(ctx, [[tx + 6, ty - 1], [tx + 12, ty - 4], [tx + 12, ty - 21], [tx + 6, ty - 19]], '#cbbda6', 'rgba(50,40,32,.28)', 0.8);
  poly(ctx, [[tx - 7, ty - 16], [tx + 6, ty - 19.5], [tx + 12.5, ty - 21.5], [tx + 1, ty - 20.5]], '#b7553f', 'rgba(40,20,16,.3)', 0.8);
  pane(ctx, [tx - 6, ty + 2], [tx + 6, ty - 1], 0.3, 0.7, 7, 12, false, { fill: '#83b3c4', frame: '#9a4736', lw: 0.8, hbar: false });
  // نردبان و شیلنگ روی دیوار
  strokeLine(ctx, g.W[0] + 8, g.W[1] - 1, g.Wt[0] + 8, g.Wt[1] + 2, 'rgba(255,236,208,.55)', 1);
  strokeLine(ctx, g.W[0] + 11, g.W[1] - 1, g.Wt[0] + 11, g.Wt[1] + 2, 'rgba(255,236,208,.55)', 1);
  for (let i = 1; i < 6; i++) {
    const p = lerpPt([g.W[0] + 8, g.W[1] - 1], [g.Wt[0] + 8, g.Wt[1] + 2], i / 6);
    const p2 = lerpPt([g.W[0] + 11, g.W[1] - 1], [g.Wt[0] + 11, g.Wt[1] + 2], i / 6);
    strokeLine(ctx, p[0], p[1], p2[0], p2[1], 'rgba(255,236,208,.55)', 0.9);
  }
  // چراغ چشمک‌زن قرمز
  fillCircle(ctx, cx + rx * 0.3, cy - h - 1, 3.6, '#a8322a');
  fillCircle(ctx, cx + rx * 0.3 - 0.7, cy - h - 1.7, 1.4, '#ff9c88');
  // مخزن آب پشت بام
  fillEllipse(ctx, cx + rx * 0.42, cy - h + ry * 0.28, 5, 2.4, '#b9c2c5');
  poly(ctx, [[cx + rx * 0.42 - 5, cy - h + ry * 0.28], [cx + rx * 0.42 + 5, cy - h + ry * 0.28 - 1], [cx + rx * 0.42 + 5, cy - h + ry * 0.28 - 8], [cx + rx * 0.42 - 5, cy - h + ry * 0.28 - 7]], '#c94f3d', 'rgba(40,20,16,.3)', 0.7);
}

/* ---------- کلانتری: ساختمان سرمه‌ای و سفید با چراغ آبی ---------- */
function drawPolice(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const f = 0.33, h = 31, rx = f * TW, ry = f * TH;
  const wall = '#e6e3da', band = '#345d86', dark = '#28496b';
  const pulse = 0.55 + 0.45 * Math.sin((typeof View !== 'undefined' ? View.time : 0) * 6.5);
  if (lit) {
    const g = { rx, ry, h, W: [cx - rx, cy], S: [cx, cy + ry], E: [cx + rx, cy] };
    v12Glow(ctx, cx, cy - 15, rx * 0.95, ry * 1.15);
    wallQuad(ctx, g.W, g.S, 0.18, 0.48, 15, 24, 'rgba(255,210,128,.86)', null, 0);
    wallQuad(ctx, g.W, g.S, 0.56, 0.82, 15, 24, 'rgba(255,204,122,.8)', null, 0);
    wallQuad(ctx, g.S, g.E, 0.16, 0.34, 15, 24, 'rgba(255,204,122,.8)', null, 0);
    wallQuad(ctx, g.S, g.E, 0.4, 0.62, 1, 12, 'rgba(255,210,130,.82)', null, 0);
    // چراغ آبی چشمک‌زن
    const bx = cx - rx * 0.22, by = cy - h - 7;
    fillCircle(ctx, bx, by, 13 + pulse * 6, `rgba(84,164,255,${0.12 + pulse * 0.14})`);
    fillCircle(ctx, bx, by, 5.5, `rgba(120,190,255,${0.55 + pulse * 0.35})`);
    fillCircle(ctx, bx, by, 2.3, '#e8f4ff');
    return;
  }
  drawShadow(ctx, cx, cy, f, 0.21);
  drawFootprint(ctx, cx, cy, f, '#d2ccbf');
  const g = prism(ctx, cx, cy, f, h, v12Pal(wall));
  // نوار سرمه‌ای پایین دیوار و بالای ساختمان
  wallQuad(ctx, g.W, g.S, 0, 1, 0, 4.2, band, null, 0);
  wallQuad(ctx, g.S, g.E, 0, 1, 0, 4.2, dark, null, 0);
  wallQuad(ctx, g.W, g.S, 0, 1, h - 4.5, h - 1.8, band, null, 0);
  wallQuad(ctx, g.S, g.E, 0, 1, h - 4.5, h - 1.8, dark, null, 0);
  // ورودی با سایبان
  wallQuad(ctx, g.S, g.E, 0.38, 0.6, 1, 12.5, '#4f6e8a', 'rgba(25,35,45,.4)', 0.9);
  wallQuad(ctx, g.S, g.E, 0.34, 0.64, 12.5, 14.8, dark, 'rgba(25,35,45,.35)', 0.8);
  // پنجره‌ها
  const gg = { rx: g.rx, ry: g.ry, h, W: g.W, S: g.S, E: g.E };
  v12Windows(ctx, gg, 3, 2, false, '#e9e6de', 57);
  // تابلوی نشان پلیس
  v12SignBadge(ctx, cx, cy + ry * 0.28 - 21, 7.2, '#f6f0e0', 'shield');
  // پشت بام: چراغ آبی و آنتن
  const topY = cy - h;
  poly(ctx, [[cx - rx * 0.44, topY + 1], [cx + rx * 0.44, topY + 1], [cx + rx * 0.4, topY - 2], [cx - rx * 0.4, topY - 2]], '#cfd4d6', 'rgba(40,45,50,.25)', 0.7);
  const bx = cx - rx * 0.22, by = topY - 7;
  strokeLine(ctx, bx, topY - 1, bx, by + 2, '#7e8a92', 1.6);
  fillCircle(ctx, bx, by, 4.6, '#3f7fd0');
  fillCircle(ctx, bx - 1, by - 1.2, 1.8, '#b8dcff');
  fillCircle(ctx, bx, by, 2.2, '#d9efff');
  strokeLine(ctx, cx + rx * 0.3, topY + 1, cx + rx * 0.3, topY - 16, '#8b969c', 1.3);
  strokeLine(ctx, cx + rx * 0.3 - 4, topY - 9, cx + rx * 0.3 + 4, topY - 9, '#8b969c', 1);
  // حصار کوتاه جلوی ساختمان
  for (let i = 0; i < 4; i++) {
    const t = 0.16 + i * 0.2;
    const p = lerpPt([cx, cy + ry], [cx + rx, cy], t);
    strokeLine(ctx, p[0], p[1] + 1, p[0], p[1] - 5, '#7f8b93', 1.1);
  }
}

/* ---------- درمانگاه: ساختمان سفید با صلیب سبز ---------- */
function drawDoctor(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const f = 0.34, h = 35, rx = f * TW, ry = f * TH;
  const wall = '#f0eee6', wall2 = '#dfe2dd', accent = '#3a9c76';
  if (lit) {
    const g = { rx, ry, h, W: [cx - rx, cy], S: [cx, cy + ry], E: [cx + rx, cy] };
    v12Glow(ctx, cx, cy - 18, rx * 0.95, ry * 1.2);
    v12WindowLights(ctx, g, 3, 2, 67);
    wallQuad(ctx, g.S, g.E, 0.38, 0.58, 1, 12, 'rgba(255,222,152,.85)', null, 0);
    const sx = cx, sy = cy - h * 0.62;
    fillCircle(ctx, sx, sy, 13, 'rgba(104,226,168,.24)');
    wallQuad(ctx, g.S, g.E, 0.42, 0.6, 17, 26, 'rgba(116,234,176,.86)', null, 0);
    wallQuad(ctx, g.S, g.E, 0.47, 0.55, 21, 27, 'rgba(116,234,176,.86)', null, 0);
    return;
  }
  drawShadow(ctx, cx, cy, f, 0.2);
  drawFootprint(ctx, cx, cy, f, '#d8d4c8');
  const g = prism(ctx, cx, cy, f, h, { left: wall, right: wall2, top: '#f7f5ee' });
  // نوار سبز پایین
  wallQuad(ctx, g.W, g.S, 0, 1, 0, 3.4, accent, null, 0);
  wallQuad(ctx, g.S, g.E, 0, 1, 0, 3.4, shade(accent, -0.16), null, 0);
  // پنجره‌های بزرگ
  const gg = { rx: g.rx, ry: g.ry, h, W: g.W, S: g.S, E: g.E };
  v12Windows(ctx, gg, 3, 2, false, '#d7dcd8', 67);
  // در ورودی شیشه‌ای و سایبان سبز
  wallQuad(ctx, g.S, g.E, 0.38, 0.58, 1, 12.5, '#8fc6d6', 'rgba(50,75,80,.35)', 0.9);
  wallQuad(ctx, g.S, g.E, 0.34, 0.62, 12.5, 15, accent, 'rgba(25,55,42,.3)', 0.8);
  // صلیب سبز برجسته روی نمای راست
  wallQuad(ctx, g.S, g.E, 0.43, 0.59, 18, 21.4, accent, 'rgba(20,60,44,.25)', 0.6);
  wallQuad(ctx, g.S, g.E, 0.485, 0.535, 15.6, 23.8, accent, 'rgba(20,60,44,.25)', 0.6);
  // پشت بام: صلیب بزرگ و واحد تأسیسات
  const topY = cy - h;
  poly(ctx, [[cx, topY - ry], [cx + rx, topY], [cx, topY + ry], [cx - rx, topY]], '#f5f3ec', 'rgba(255,255,255,.4)', 0.85);
  const bx = cx + rx * 0.1, by = topY - 1;
  poly(ctx, [[bx - 9, by], [bx + 9, by - 2], [bx + 9, by - 12], [bx - 9, by - 10]], '#2f916c', 'rgba(20,50,40,.28)', 0.8);
  poly(ctx, [[bx - 2.8, by - 0.8], [bx + 2.8, by - 1.3], [bx + 2.8, by - 11.2], [bx - 2.8, by - 10.7]], '#f7f3e4', null, 0);
  poly(ctx, [[bx - 6, by - 4.5], [bx + 6, by - 5.5], [bx + 6, by - 8], [bx - 6, by - 7]], '#f7f3e4', null, 0);
  fillEllipse(ctx, cx - rx * 0.48, topY + 1, 6, 2.8, '#cdd6d6');
  poly(ctx, [[cx - rx * 0.48 - 6, topY + 1], [cx - rx * 0.48 + 6, topY - 0.2], [cx - rx * 0.48 + 6, topY - 6.5], [cx - rx * 0.48 - 6, topY - 5.3]], '#b7c4c6', 'rgba(40,50,50,.25)', 0.7);
  // آمبولانس کوچک پارک‌شده
  const ax = cx + rx * 0.68, ay = cy + ry * 0.3;
  fillEllipse(ctx, ax + 2, ay + 3, 10, 3.4, 'rgba(20,30,25,.18)');
  poly(ctx, [[ax - 9, ay + 1], [ax + 6, ay - 2.5], [ax + 8, ay - 8], [ax - 7, ay - 5]], '#f7f5ee', 'rgba(40,50,50,.35)', 0.8);
  poly(ctx, [[ax - 1, ay - 1.5], [ax + 5, ay - 3], [ax + 6, ay - 6.5], [ax - 0.5, ay - 5]], '#7fb5c9', null, 0);
  strokeLine(ctx, ax - 4, ay - 4.2, ax - 1, ay - 4.9, '#d95348', 1.5);
  strokeLine(ctx, ax - 2.5, ay - 5.7, ax - 2.5, ay - 3.4, '#d95348', 1.5);
  fillCircle(ctx, ax - 4, ay + 0.5, 2.2, '#333c40'); fillCircle(ctx, ax + 4.5, ay - 1.2, 2.2, '#333c40');
  fillCircle(ctx, ax - 0.5, ay - 7.7, 1.7, '#5aa4e6');
}
