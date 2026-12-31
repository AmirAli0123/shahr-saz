'use strict';

/* ============================================================
   ساختمان‌های نسخه ۱٫۲: مسکونی متراکم، تجاری و اداری
   ============================================================ */
function v12Pal(base) {
  return { left: shade(base, -0.12), right: shade(base, -0.27), top: shade(base, 0.18) };
}

/* پنجره‌های شبکه‌ای روی دو نمای رو به بیننده (چپ و راست) */
function v12Windows(ctx, g, cols, rows, lit, wall, seed) {
  const base = (g.h) / (rows + 0.6);
  const y0 = 5, stepY = (g.h - 10) / rows;
  for (let r = 0; r < rows; r++) {
    const h0 = y0 + r * stepY + stepY * 0.2;
    const h1 = h0 + Math.min(stepY * 0.6, g.h * 0.7 - h0);
    if (h1 <= h0 + 1.5) continue;
    for (let c = 0; c < cols; c++) {
      const t0 = 0.1 + (c / cols) * 0.8;
      const t1 = t0 + (0.8 / cols) * 0.62;
      if (t0 > 0.9) continue;
      const on = v12Lit(seed, r, c, 0);
      pane(ctx, g.W, g.S, t0, t1, h0, h1, lit && on, { fill: '#8fc1d6', frame: on ? '#8d6a3f' : wall, lw: 0.8 });
      const on2 = v12Lit(seed, r, c, 1);
      pane(ctx, g.S, g.E, t0 + 0.015, t1 + 0.02, h0, h1, lit && on2, { fill: '#7fb3ca', frame: on2 ? '#8d6a3f' : wall, lw: 0.8 });
    }
  }
}
function v12Lit(seed, r, c, face) {
  const s = (seed >>> 0) || 1;
  return hash2(c * 13 + face * 7 + (s % 97), r * 17 + (s % 31), 1201) > 0.42;
}
function v12WindowLights(ctx, g, cols, rows, seed) {
  const y0 = 5, stepY = (g.h - 10) / rows;
  for (let r = 0; r < rows; r++) {
    const h0 = y0 + r * stepY + stepY * 0.2;
    const h1 = Math.min(h0 + Math.min(stepY * 0.6, g.h * 0.7 - h0), g.h - 5);
    if (h1 <= h0 + 1.5) continue;
    for (let c = 0; c < cols; c++) {
      const t0 = 0.1 + (c / cols) * 0.8;
      const t1 = t0 + (0.8 / cols) * 0.62;
      if (t0 > 0.9) continue;
      if (v12Lit(seed, r, c, 0)) wallQuad(ctx, g.W, g.S, t0, t1, h0, h1, 'rgba(255,205,112,.88)', null, 0);
      if (v12Lit(seed, r, c, 1)) wallQuad(ctx, g.S, g.E, t0 + 0.015, t1 + 0.02, h0, h1, 'rgba(255,198,104,.82)', null, 0);
    }
  }
}
/* هاله‌ی گرم اطراف ساختمان در لایه‌ی چراغ‌ها: گرادیان نرم کش‌شده (بدون دایره‌ی تخت) */
const _v12GlowCache = new Map();
function v12Glow(ctx, cx, cy, rx, ry, color) {
  let rgb = '255,196,108', a = 0.1;
  if (color) {
    const m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?/.exec(color);
    if (m) {
      rgb = `${Math.round(+m[1])},${Math.round(+m[2])},${Math.round(+m[3])}`;
      if (m[4] !== undefined) a = +m[4];
    }
  }
  const lite = typeof Perf !== 'undefined' && Perf.lite;
  if (lite || typeof document === 'undefined') {
    fillEllipse(ctx, cx, cy, rx * 0.62, ry * 0.62, `rgba(${rgb},${(Math.min(1, a * 7) * 0.55).toFixed(3)})`);
    return;
  }
  let cv = _v12GlowCache.get(rgb);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, `rgba(${rgb},.62)`);
    gr.addColorStop(0.22, `rgba(${rgb},.32)`);
    gr.addColorStop(0.5, `rgba(${rgb},.1)`);
    gr.addColorStop(0.78, `rgba(${rgb},.02)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 96, 96);
    _v12GlowCache.set(rgb, cv);
  }
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 9);
  ctx.drawImage(cv, cx - rx, cy - ry, rx * 2, ry * 2);
  ctx.restore();
}

/* ---------- خانه ارزانی: بلوک‌های ساده‌ی بتنی با تراکم زیاد ---------- */
function denseLowSpec(b) {
  const lvl = clamp(b.level || 1, 1, 3);
  const s = (b.seed >>> 0) || 1;
  const walls = ['#d8c9b2', '#cbbfa9', '#d9bfa4', '#c3cac1', '#d4bdae'];
  const accents = ['#b55f47', '#5c8982', '#8b6a4b', '#6d7c96'];
  const f = 0.36;
  const h = lvl === 1 ? 25 : (lvl === 2 ? 42 : 61);
  return {
    b, lvl, f, h, rx: f * TW, ry: f * TH,
    wall: walls[(s >>> 2) % walls.length], accent: accents[(s >>> 6) % accents.length],
    roof: '#b8ada0', seed: s
  };
}
function drawLowcost(ctx, b, cx, cy, opts = {}) {
  const sp = denseLowSpec(b);
  const lit = !!opts.lightsOnly;
  const g = { rx: sp.rx, ry: sp.ry, h: sp.h, W: [cx - sp.rx, cy], S: [cx, cy + sp.ry], E: [cx + sp.rx, cy] };
  const cols = 3, rows = sp.lvl === 1 ? 1 : (sp.lvl === 2 ? 2 : 3);
  if (lit) {
    v12Glow(ctx, cx, cy - sp.h * 0.45, sp.rx * 0.95, sp.ry * 1.2);
    v12WindowLights(ctx, g, cols, rows, sp.seed + 3);
    // لامپ راهرو
    const q = [cx + sp.rx * 0.2, cy + sp.ry * 0.6 - 5];
    fillCircle(ctx, q[0], q[1], 5, 'rgba(255,225,162,.28)');
    fillCircle(ctx, q[0], q[1], 1.7, 'rgba(255,244,210,.95)');
    return;
  }
  drawShadow(ctx, cx, cy, sp.f, 0.2);
  drawFootprint(ctx, cx, cy, sp.f, '#cfc5b4');
  prism(ctx, cx, cy, sp.f, sp.h, v12Pal(sp.wall));
  // نوارهای عمودی ساده (بلوک ارزانی)
  const n = sp.lvl;
  for (let i = 1; i < n; i++) {
    const yy = cy - sp.h * (i / n);
    strokeLine(ctx, cx - sp.rx, yy - 1.5, cx, yy + sp.ry * 0.9, 'rgba(70,58,45,.18)', 1.1);
    strokeLine(ctx, cx, yy + sp.ry * 0.9, cx + sp.rx, yy - 1.5, 'rgba(70,58,45,.22)', 1.1);
  }
  v12Windows(ctx, g, cols, rows, false, sp.wall, sp.seed + 3);
  // در ورودی + سایبان رنگی
  wallQuad(ctx, g.S, g.E, 0.33, 0.47, 0, 12, '#6b5747', 'rgba(40,28,20,.3)', 0.8);
  wallQuad(ctx, g.S, g.E, 0.28, 0.52, 11, 13.5, sp.accent, 'rgba(40,28,20,.25)', 0.7);
  // پشت‌بام: مخزن آب و جعبه‌ی کولر
  const topY = cy - sp.h;
  poly(ctx, [[cx - sp.rx * 0.78, topY], [cx, topY + sp.ry * 0.78], [cx + sp.rx * 0.78, topY], [cx, topY - sp.ry * 0.78]], shade(sp.roof, 0.14), 'rgba(255,255,255,.22)', 0.8);
  fillEllipse(ctx, cx - sp.rx * 0.2, topY + 1.5, 5.2, 2.6, '#7a8d99');
  fillEllipse(ctx, cx - sp.rx * 0.2, topY - 1.2, 5.2, 2.6, '#9fb2bd');
  fillEllipse(ctx, cx - sp.rx * 0.2, topY - 2.2, 2.1, 1.1, '#5d707c');
  poly(ctx, [[cx + 5, topY + 2.5], [cx + 13, topY + 4.5], [cx + 13, topY - 2.5], [cx + 5, topY - 4.5]], '#a9b0b1', 'rgba(40,40,40,.2)', 0.7);
  // بالکن‌های فلزی ساده
  if (sp.lvl >= 2) {
    const by = 10 + (sp.lvl - 1) * 8;
    wallQuad(ctx, g.W, g.S, 0.12, 0.86, sp.h * 0.42, sp.h * 0.42 + 2.2, shade(sp.wall, -0.28), null, 0);
    strokeLine(ctx, cx - sp.rx * 0.72, cy + 1 - sp.h * 0.42, cx, cy + sp.ry * 0.78 - sp.h * 0.42, '#6f665d', 0.9);
  }
}

/* ---------- خانه میان‌رده: آپارتمان‌های خوش‌نما با پشت‌بام سبز ---------- */
function midhouseSpec(b) {
  const lvl = clamp(b.level || 1, 1, 3);
  const s = (b.seed >>> 0) || 1;
  const walls = ['#f1dfc7', '#efd8bf', '#f3e2cf', '#e8d0b6', '#f4e4d0'];
  const accents = ['#4f9a8a', '#d07a55', '#5e86a6', '#c59b48', '#7a9d6e'];
  const f = lvl === 3 ? 0.33 : 0.34;
  const h = lvl === 1 ? 32 : (lvl === 2 ? 52 : 75);
  return {
    b, lvl, f, h, rx: f * TW, ry: f * TH,
    wall: walls[(s >>> 2) % walls.length], accent: accents[(s >>> 5) % accents.length],
    roof: '#c9b9a2', seed: s
  };
}
function drawMidhouse(ctx, b, cx, cy, opts = {}) {
  const sp = midhouseSpec(b);
  const lit = !!opts.lightsOnly;
  const g = { rx: sp.rx, ry: sp.ry, h: sp.h, W: [cx - sp.rx, cy], S: [cx, cy + sp.ry], E: [cx + sp.rx, cy] };
  const cols = 3, rows = sp.lvl === 1 ? 2 : (sp.lvl === 2 ? 3 : 4);
  if (lit) {
    v12Glow(ctx, cx, cy - sp.h * 0.45, sp.rx * 0.95, sp.ry * 1.3);
    v12WindowLights(ctx, g, cols, rows, sp.seed + 11);
    for (let i = 0; i < sp.lvl; i++) {
      const yy = cy - sp.h * (0.28 + i * 0.23);
      fillCircle(ctx, cx - sp.rx * 0.55, yy, 4.5, 'rgba(255,222,150,.3)');
      fillCircle(ctx, cx + sp.rx * 0.55, yy, 4.5, 'rgba(255,222,150,.3)');
    }
    return;
  }
  drawShadow(ctx, cx, cy, sp.f, 0.2);
  drawFootprint(ctx, cx, cy, sp.f, '#d9cfbd');
  prism(ctx, cx, cy, sp.f, sp.h, v12Pal(sp.wall));
  v12Windows(ctx, g, cols, rows, false, sp.wall, sp.seed + 11);
  // بالکن‌های شیشه‌ای روی نمای چپ
  for (let r = 0; r < rows; r++) {
    const yy = 6 + r * ((sp.h - 10) / rows) + 1;
    if (yy + 10 > sp.h) continue;
    wallQuad(ctx, g.W, g.S, 0.16, 0.84, yy, yy + 2.6, shade(sp.wall, -0.2), 'rgba(60,45,30,.2)', 0.6);
    wallQuad(ctx, g.W, g.S, 0.16, 0.84, yy + 2.6, yy + 8.2, 'rgba(160,214,230,.48)', 'rgba(255,255,255,.5)', 0.7);
  }
  // سایبان و ورودی
  wallQuad(ctx, g.S, g.E, 0.36, 0.5, 0, 13, '#6f5848', 'rgba(40,28,20,.3)', 0.8);
  wallQuad(ctx, g.S, g.E, 0.3, 0.56, 13, 16.5, sp.accent, 'rgba(40,28,20,.25)', 0.7);
  // پشت‌بام سبز با پرچین و گل
  const topY = cy - sp.h;
  const topQuads = [[-0.78, 0], [-0.48, 0.26], [-0.1, 0.3]];
  poly(ctx, [[cx - sp.rx * 0.82, topY], [cx, topY + sp.ry * 0.82], [cx + sp.rx * 0.82, topY], [cx, topY - sp.ry * 0.82]], '#c8b7a0', 'rgba(255,255,255,.25)', 0.8);
  poly(ctx, [[cx - sp.rx * 0.68, topY], [cx, topY + sp.ry * 0.68], [cx + sp.rx * 0.38, topY + sp.ry * 0.18], [cx - sp.rx * 0.3, topY - sp.ry * 0.5]], '#7fbd7c', 'rgba(45,90,55,.25)', 0.8);
  const s = sp.seed >>> 0;
  for (let i = 0; i < 5; i++) {
    const fx = cx - sp.rx * 0.5 + ((i * 37 + s) % 100) / 100 * sp.rx * 0.95;
    const fy = topY - sp.ry * 0.42 + ((i * 53 + s) % 100) / 100 * sp.ry * 0.55;
    fillCircle(ctx, fx, fy, 2.2, i % 2 ? '#ffd0dc' : '#fff0ae');
    fillCircle(ctx, fx, fy + 1.5, 2.6, '#5fa566');
  }
  // آبگرمکن خورشیدی
  poly(ctx, [[cx + sp.rx * 0.42, topY + 1.5], [cx + sp.rx * 0.72, topY + 6.5], [cx + sp.rx * 0.52, topY + 10.5], [cx + sp.rx * 0.24, topY + 5.5]], '#3f6a8f', 'rgba(255,255,255,.4)', 0.8);
  strokeLine(ctx, cx + sp.rx * 0.36, topY + 1.8, cx + sp.rx * 0.64, topY + 9.5, 'rgba(255,255,255,.35)', 0.8);
  strokeLine(ctx, cx + sp.rx * 0.5, topY + 1.2, cx + sp.rx * 0.78, topY + 7.5, 'rgba(255,255,255,.35)', 0.8);
}

/* ---------- برج مسکونی: شیشه‌های بلند، عقب‌نشینی و آنتن ---------- */
function towerSpec(b) {
  const lvl = clamp(b.level || 1, 1, 3);
  const s = (b.seed >>> 0) || 1;
  const walls = ['#dfe8ec', '#d4e0e6', '#e8e2d8', '#d9e2e8', '#e3ded2'];
  const glass = ['#69a7c1', '#5c9fbd', '#7db4c8', '#5f9bb5'];
  const f = lvl === 3 ? 0.29 : 0.31;
  const h = lvl === 1 ? 58 : (lvl === 2 ? 86 : 116);
  return {
    b, lvl, f, h, rx: f * TW, ry: f * TH,
    wall: walls[(s >>> 2) % walls.length], glass: glass[(s >>> 4) % glass.length],
    accent: ['#e6a23f', '#4f8fa8', '#d37a5a'][(s >>> 7) % 3], seed: s
  };
}
function drawTower(ctx, b, cx, cy, opts = {}) {
  const sp = towerSpec(b);
  const lit = !!opts.lightsOnly;
  const tx = cx - sp.rx * 0.06, ty = cy - sp.ry * 0.08;
  const g = { rx: sp.rx, ry: sp.ry, h: sp.h, W: [tx - sp.rx, ty], S: [tx, ty + sp.ry], E: [tx + sp.rx, ty] };
  const cols = 4, rows = sp.lvl === 1 ? 7 : (sp.lvl === 2 ? 10 : 13);
  if (lit) {
    v12Glow(ctx, tx, ty - sp.h * 0.5, sp.rx * 1.0, sp.ry * 1.6);
    v12WindowLights(ctx, g, cols, rows, sp.seed + 21);
    fillCircle(ctx, cx, cy - sp.h - 12, 4.5, 'rgba(255,104,82,.28)');
    fillCircle(ctx, cx, cy - sp.h - 12, 1.9, 'rgba(255,132,104,.95)');
    return;
  }
  drawShadow(ctx, cx + 3, cy + 2, sp.f, 0.23);
  drawFootprint(ctx, cx, cy, sp.f * 1.08, '#cfc8bb');
  // سکوی ورودی شیشه‌ای
  prism(ctx, cx, cy, sp.f * 1.07, 12, v12Pal(shade(sp.wall, -0.08)));
  wallQuad(ctx, [tx - sp.rx, ty], [tx, ty + sp.ry], 0.16, 0.84, 2, 10.5, '#7fb4c9', 'rgba(40,55,60,.3)', 0.8);
  wallQuad(ctx, [tx, ty + sp.ry], [tx + sp.rx, ty], 0.16, 0.84, 2, 10.5, '#6da2b9', 'rgba(40,55,60,.3)', 0.8);
  // بدنه‌ی اصلی با دو عقب‌نشینی
  const cuts = sp.lvl === 1 ? [1] : (sp.lvl === 2 ? [1, 0.72] : [1, 0.78, 0.56]);
  let baseY = ty - 10;
  let lastG = null;
  for (let i = 0; i < cuts.length; i++) {
    const w = cuts[i];
    const segH = (sp.h - 10) * (i === 0 ? 0.62 : (i === 1 ? 0.25 : 0.13));
    const rx = sp.rx * w, ry = sp.ry * w;
    const p = { left: shade(sp.wall, -0.08), right: shade(sp.glass, -0.15), top: shade(sp.wall, 0.2) };
    // منشور دستی با مرکز بالاتر (بدون جابه‌جایی پایه‌ی اصلی)
    const W = [tx - rx, baseY], S = [tx, baseY + ry], E = [tx + rx, baseY], N = [tx, baseY - ry];
    const h = segH;
    poly(ctx, [W, S, [S[0], S[1] - h], [W[0], W[1] - h]], p.left, 'rgba(30,40,44,.12)', 0.85);
    poly(ctx, [S, E, [E[0], E[1] - h], [S[0], S[1] - h]], p.right, 'rgba(30,40,44,.16)', 0.85);
    // کف شیشه‌ای (نوار آبی عمودی)
    if (i === 0) {
      wallQuad(ctx, W, S, 0.05, 0.95, 2, h * 0.94, rgba(sp.glass, 0.22), null, 0);
      wallQuad(ctx, S, E, 0.05, 0.95, 2, h * 0.94, 'rgba(30,72,92,.16)', null, 0);
    }
    const gg = { rx, ry, h, W, S, E };
    v12Windows(ctx, gg, cols, Math.max(2, Math.round(rows * segH / sp.h * 2.2)), false, sp.wall, sp.seed + i * 13 + 21);
    poly(ctx, [[N[0], N[1] - h], [E[0], E[1] - h], [S[0], S[1] - h], [W[0], W[1] - h]], shade(sp.wall, 0.2), 'rgba(255,255,255,.35)', 0.85);
    // خط عمودی نما
    strokeLine(ctx, W[0], W[1] - 2, W[0], W[1] - h + 2, 'rgba(255,255,255,.4)', 1.1);
    strokeLine(ctx, S[0], S[1] - 2, S[0], S[1] - h + 2, 'rgba(255,255,255,.2)', 1);
    lastG = gg;
    baseY = ty - 10 - ((sp.h - 10) * (i === 0 ? 0.62 : (i === 1 ? 0.87 : 1)));
  }
  // پشت‌بام: آنتن و چراغ قرمز
  const topY = ty - sp.h;
  const a0 = [tx, topY + 1], a1 = [tx, topY - 18];
  strokeLine(ctx, a0[0], a0[1], a1[0], a1[1], '#8d989d', 1.5);
  strokeLine(ctx, tx - 4, topY - 8, tx + 4, topY - 8, '#8d989d', 1.1);
  strokeLine(ctx, tx - 3, topY - 13, tx + 3, topY - 13, '#8d989d', 1);
  fillCircle(ctx, a1[0], a1[1], 2.6, '#ff6b55');
  fillCircle(ctx, a1[0] - 0.6, a1[1] - 0.6, 0.9, '#ffd9cf');
  // نوار رنگی دور ورودی
  wallQuad(ctx, [tx, ty + sp.ry], [tx + sp.rx, ty], 0.1, 0.9, 11.5, 13.5, sp.accent, 'rgba(40,40,30,.2)', 0.6);
}

/* ---------- پاساژ: مرکز خرید بزرگ با گنبد شیشه‌ای و تابلوی رنگی ---------- */
function drawMall(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const f = 0.42, h = 34, rx = f * TW, ry = f * TH;
  const wall = '#dccab4', accent = '#d9694c', glass = '#6fb2c8';
  if (lit) {
    const g = { rx, ry, h, W: [cx - rx, cy], S: [cx, cy + ry], E: [cx + rx, cy] };
    v12Glow(ctx, cx, cy - 16, rx * 0.95, ry * 1.2);
    for (let i = 0; i < 7; i++) {
      const t0 = 0.06 + i * 0.13;
      wallQuad(ctx, g.W, g.S, t0, t0 + 0.085, 5, 17, 'rgba(255,208,122,.85)', null, 0);
      wallQuad(ctx, g.S, g.E, t0, t0 + 0.085, 5, 17, 'rgba(255,200,112,.78)', null, 0);
    }
    // چراغ‌های رنگی سردر
    for (let i = 0; i < 6; i++) {
      const q = [cx - rx * 0.7 + i * rx * 0.28, cy + ry * 0.72 - 15];
      fillCircle(ctx, q[0], q[1], 4.6, i % 2 ? 'rgba(255,170,120,.35)' : 'rgba(255,226,150,.35)');
      fillCircle(ctx, q[0], q[1], 1.6, '#fff2d0');
    }
    fillEllipse(ctx, cx, cy - h - 2, rx * 0.44, 7.5, 'rgba(255,224,160,.34)');
    fillEllipse(ctx, cx - 4, cy - h - 3, rx * 0.24, 4, 'rgba(255,244,214,.65)');
    return;
  }
  drawShadow(ctx, cx, cy, f, 0.21);
  drawFootprint(ctx, cx, cy, f, '#d4cabb');
  const g = prism(ctx, cx, cy, f, h, v12Pal(wall));
  // سکوی جلو و ویترین‌های بزرگ شیشه‌ای
  for (let i = 0; i < 7; i++) {
    const t0 = 0.06 + i * 0.13;
    pane(ctx, g.W, g.S, t0, t0 + 0.085, 5, 18, i === 3, { fill: glass, frame: '#8a6b4c', lw: 0.9, vbar: false });
    pane(ctx, g.S, g.E, t0, t0 + 0.085, 5, 18, i === 2, { fill: '#5fa5bd', frame: '#8a6b4c', lw: 0.9, vbar: false });
  }
  // نوار سایبان رنگی
  wallQuad(ctx, g.W, g.S, 0.02, 0.98, 19, 22, accent, 'rgba(50,28,22,.25)', 0.7);
  wallQuad(ctx, g.S, g.E, 0.02, 0.98, 19, 22, shade(accent, -0.14), 'rgba(50,28,22,.25)', 0.7);
  // تابلوی پاساژ (مستطیل زرد با نوار)
  wallQuad(ctx, g.S, g.E, 0.32, 0.62, 23, 30, '#ffd77a', '#8c5a2a', 1);
  wallQuad(ctx, g.S, g.E, 0.36, 0.58, 25, 28, '#b4533f', null, 0);
  wallQuad(ctx, g.W, g.S, 0.3, 0.6, 23, 30, '#f5c65c', '#8c5a2a', 1);
  // گنبد شیشه‌ای وسط بام
  const topY = cy - h;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, topY + 2, rx * 0.5, ry * 1.05, 0, Math.PI, TAU);
  ctx.closePath();
  const gr = ctx.createLinearGradient(cx - rx * 0.5, 0, cx + rx * 0.5, 0);
  gr.addColorStop(0, '#c7edf7'); gr.addColorStop(0.5, '#82c4d8'); gr.addColorStop(1, '#4d8ea7');
  ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = 'rgba(35,60,70,.35)'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.restore();
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(cx + i * rx * 0.18, topY + 2, rx * 0.2, ry * 0.92, 0, Math.PI, TAU);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.9; ctx.stroke();
  }
  // بام‌های کناری و تأسیسات
  poly(ctx, [[cx - rx * 0.95, topY - 1], [cx - rx * 0.25, topY + ry * 0.6], [cx - rx * 0.05, topY + ry * 0.42], [cx - rx * 0.72, topY - ry * 0.22]], '#c9b9a5', 'rgba(255,255,255,.25)', 0.8);
  poly(ctx, [[cx + rx * 0.3, topY + ry * 0.5], [cx + rx * 0.88, topY + 2], [cx + rx * 0.62, topY - ry * 0.32], [cx + rx * 0.12, topY + ry * 0.1]], '#bfae9a', 'rgba(255,255,255,.22)', 0.8);
  poly(ctx, [[cx + rx * 0.5, topY + 1], [cx + rx * 0.68, topY + 4], [cx + rx * 0.68, topY - 2], [cx + rx * 0.5, topY - 5]], '#9fa9ad', 'rgba(40,40,40,.2)', 0.7);
}

/* ---------- اداره: ساختمان اداری شیشه‌ای با ستون و پرچم ---------- */
function officeSpec(b) {
  const lvl = clamp(b.level || 1, 1, 3);
  const s = (b.seed >>> 0) || 1;
  const walls = ['#e3e7e6', '#d8dfdf', '#ece6da', '#d6dee4'];
  const glass = ['#5d9cb6', '#4e8eab', '#6ba8bd', '#578fa9'];
  const f = lvl === 3 ? 0.30 : 0.315;
  const h = lvl === 1 ? 44 : (lvl === 2 ? 65 : 88);
  return { b, lvl, f, h, rx: f * TW, ry: f * TH, wall: walls[(s >>> 2) % walls.length], glass: glass[(s >>> 5) % glass.length], accent: ['#2f7f99', '#3d8f7e', '#b56a48'][(s >>> 7) % 3], seed: s };
}
function drawOffice(ctx, b, cx, cy, opts = {}) {
  const sp = officeSpec(b);
  const lit = !!opts.lightsOnly;
  const g = { rx: sp.rx, ry: sp.ry, h: sp.h, W: [cx - sp.rx, cy], S: [cx, cy + sp.ry], E: [cx + sp.rx, cy] };
  const cols = 3, rows = sp.lvl === 1 ? 3 : (sp.lvl === 2 ? 5 : 7);
  if (lit) {
    v12Glow(ctx, cx, cy - sp.h * 0.5, sp.rx, sp.ry * 1.4);
    v12WindowLights(ctx, g, cols, rows, sp.seed + 31);
    fillCircle(ctx, cx, cy - sp.h - 20, 3.6, 'rgba(255,110,86,.28)');
    fillCircle(ctx, cx, cy - sp.h - 20, 1.6, 'rgba(255,132,104,.95)');
    return;
  }
  drawShadow(ctx, cx, cy, sp.f, 0.21);
  drawFootprint(ctx, cx, cy, sp.f * 1.08, '#d0cbc0');
  // سکوی ورودی با ستون‌های سفید
  const g0 = prism(ctx, cx, cy, sp.f * 1.08, 11, v12Pal(shade(sp.wall, -0.06)));
  wallQuad(ctx, g0.W, g0.S, 0.15, 0.85, 1, 10, rgba(sp.glass, 0.7), 'rgba(40,55,60,.25)', 0.7);
  wallQuad(ctx, g0.S, g0.E, 0.15, 0.85, 1, 10, 'rgba(40,84,104,.42)', 'rgba(40,55,60,.25)', 0.7);
  for (const t of [0.16, 0.5, 0.83]) {
    strokeLine(ctx, cx + (t - 0.5) * sp.rx * 2.16, cy + (1 - Math.abs(t - 0.5) * 2) * sp.ry * 1.08 - 1, cx + (t - 0.5) * sp.rx * 2.16, cy + (1 - Math.abs(t - 0.5) * 2) * sp.ry * 1.08 - 11, '#f4ede0', 1.8);
  }
  // بدنه‌ی شیشه‌ای اصلی
  const hBody = sp.h - 11;
  const W = [cx - sp.rx, cy - 11], S = [cx, cy + sp.ry - 11], E = [cx + sp.rx, cy - 11];
  poly(ctx, [W, S, [S[0], S[1] - hBody], [W[0], W[1] - hBody]], v12Pal(sp.glass).left, 'rgba(25,45,55,.2)', 0.85);
  poly(ctx, [S, E, [E[0], E[1] - hBody], [S[0], S[1] - hBody]], v12Pal(sp.glass).right, 'rgba(25,45,55,.24)', 0.85);
  const gg = { rx: sp.rx, ry: sp.ry, h: hBody, W, S, E };
  // نوارهای افقی کف‌ها
  for (let r = 0; r <= rows; r++) {
    const yy = (hBody / rows) * r + 1;
    if (yy > hBody + 1) continue;
    strokeLine(ctx, W[0], W[1] - yy, S[0], S[1] - yy, 'rgba(240,250,252,.55)', 1.1);
    strokeLine(ctx, S[0], S[1] - yy, E[0], E[1] - yy, 'rgba(240,250,252,.42)', 1.1);
  }
  v12Windows(ctx, gg, cols, rows, false, '#e9edf0', sp.seed + 31);
  // ستون‌های باریک نمای شیشه‌ای
  for (let c = 0; c <= cols; c++) {
    const t = 0.1 + (c / cols) * 0.8;
    const p0 = [W[0] + (S[0] - W[0]) * t, W[1] + (S[1] - W[1]) * t];
    strokeLine(ctx, p0[0], p0[1] - 2, p0[0], p0[1] - hBody + 1, 'rgba(242,238,226,.7)', 1.2);
  }
  const topY = cy - 11 - hBody;
  poly(ctx, [[cx, topY - sp.ry], [cx + sp.rx, topY], [cx, topY + sp.ry], [cx - sp.rx, topY]], shade(sp.wall, 0.14), 'rgba(255,255,255,.35)', 0.85);
  // بام: واحد تهویه و پرچم
  poly(ctx, [[cx - 6, topY + 2], [cx + 5, topY + 4], [cx + 5, topY - 3], [cx - 6, topY - 5]], '#aab3b6', 'rgba(40,45,48,.25)', 0.7);
  const fx = cx + sp.rx * 0.52, fy = topY - 2;
  strokeLine(ctx, fx, fy, fx, fy - 26, '#8b9498', 1.5);
  poly(ctx, [[fx, fy - 26], [fx + 15, fy - 22], [fx, fy - 17]], sp.accent, 'rgba(30,30,30,.2)', 0.7);
  strokeLine(ctx, fx + 5, fy - 24.2, fx + 5, fy - 18.4, 'rgba(255,255,255,.6)', 1);
  // سر در ورودی
  wallQuad(ctx, gg.S, gg.E, 0.32, 0.52, 0, 13, '#4e6e7a', 'rgba(25,35,40,.35)', 0.8);
  wallQuad(ctx, g0.S, g0.E, 0.28, 0.56, 11, 14, shade(sp.wall, 0.15), 'rgba(50,50,45,.25)', 0.7);
}
