'use strict';

/* ============================================================
   ساختمان‌ها: کارگاه / کارخانه (سه سطح)
   ============================================================ */
function factorySpec(b) {
  const lvl = clamp(b.level || 1, 1, 3);
  const f = lvl === 1 ? 0.35 : (lvl === 2 ? 0.36 : 0.37);
  const h = lvl === 1 ? 25 : (lvl === 2 ? 34 : 43);
  const rx = f * TW, ry = f * TH;
  const ch = [];
  if (lvl === 1) {
    ch.push({ x: rx * 0.74, baseY: -h - ry * 0.24, h: 28, r: 5.4, band: false });
  } else if (lvl === 2) {
    ch.push({ x: rx * 0.74, baseY: -h - ry * 0.24, h: 35, r: 6.0, band: true });
    ch.push({ x: -rx * 0.46, baseY: -h - ry * 0.2, h: 20, r: 3.9, band: false });
  } else {
    ch.push({ x: rx * 0.76, baseY: -h - ry * 0.24, h: 46, r: 6.8, band: true });
    ch.push({ x: -rx * 0.52, baseY: -h - ry * 0.2, h: 32, r: 5.0, band: true });
  }
  return {
    lvl, f, h, rx, ry, ch,
    monF: f * 0.77,
    monH: lvl === 1 ? 9 : (lvl === 2 ? 11.5 : 14)
  };
}

function drawChimney(ctx, bx, by, ch) {
  const r = ch.r, h = ch.h;
  const pal = {
    light: ch.band ? '#d9b6a0' : '#c7a591',
    mid: ch.band ? '#b58a74' : '#a47c68',
    dark: ch.band ? '#7f5d4e' : '#735446',
    top: '#4a3932', rim: '#8a6a59'
  };
  const rxB = r, ryB = r * 0.46, rxT = r * 0.84, ryT = r * 0.38;
  const res = cylinder(ctx, bx, by, rxT, ryT, rxB, ryB, h, pal, { edgeColor: 'rgba(40,28,22,.25)' });
  const topY = res.topY;
  // دهانه‌ی دودکش
  ctx.beginPath();
  ctx.ellipse(bx, topY + 0.3, rxT * 0.62, ryT * 0.62, 0, 0, TAU);
  ctx.fillStyle = '#2f2622';
  ctx.fill();
  // نوارهای رنگی دودکش
  if (ch.band) {
    ctx.save();
    ctx.lineCap = 'butt';
    const bands = [[0.10, 0.095, '#f1e7db'], [0.27, 0.055, '#cf5a45'], [0.52, 0.05, '#f1e7db'], [0.82, 0.055, '#cf5a45']];
    for (const [f, w, col] of bands) {
      const y = topY + h * f;
      const t = f;
      const rx = rxT + (rxB - rxT) * t;
      const ry = ryT + (ryB - ryT) * t;
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2.6, h * w);
      ctx.beginPath();
      ctx.ellipse(bx, y, rx + 0.2, ry + 0.2, 0, 0.07, Math.PI - 0.07);
      ctx.stroke();
    }
    ctx.restore();
  }
  // لبه‌ی بالایی
  ctx.beginPath();
  ctx.ellipse(bx, topY, rxT, ryT, 0, 0.05, Math.PI - 0.05);
  ctx.strokeStyle = 'rgba(60,42,34,.28)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

function drawFactoryPanes(ctx, cx, cy, lvl, f, h, lit, frame, seed = 1) {
  const rx = f * TW, ry = f * TH;
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
  const fill = lit ? '#ffcb6c' : '#9cc5d2';
  const fr = lit ? 'rgba(96,60,28,.62)' : frame;
  const sn = ((seed >>> 0) % 9973) + 1;
  let wi = 0;
  const on = () => !lit || hash2(sn, wi * 11 + 3, 53) < 0.7;
  let rows, leftCols, rightCols;
  if (lvl === 1) {
    rows = [[9, 17]];
    leftCols = [[0.08, 0.22], [0.27, 0.41], [0.46, 0.6], [0.65, 0.79]];
    rightCols = [[0.62, 0.76], [0.80, 0.93]];
  } else if (lvl === 2) {
    rows = [[8, 14.5], [21, 27.5]];
    leftCols = [[0.07, 0.19], [0.23, 0.35], [0.39, 0.51], [0.72, 0.84]];
    rightCols = [[0.62, 0.74], [0.78, 0.9]];
  } else {
    rows = [[7.5, 13], [19, 24.5], [31, 36.5]];
    leftCols = [[0.07, 0.19], [0.23, 0.35], [0.64, 0.76], [0.80, 0.92]];
    rightCols = [[0.62, 0.73], [0.77, 0.88]];
  }
  for (const [h0, h1] of rows) {
    for (const [t0, t1] of leftCols) {
      if (on()) pane(ctx, W, S, t0, t1, h0, h1, lit, { fill, frame: fr, lw: 1 });
      wi++;
    }
    for (const [t0, t1] of rightCols) {
      if (on()) pane(ctx, S, E, t0, t1, h0, h1, lit, { fill, frame: fr, lw: 1 });
      wi++;
    }
  }
}

function drawFactoryMonitor(ctx, cx, baseY, spec, pal, lit) {
  const g = prism(ctx, cx, baseY, spec.monF, spec.monH, pal, { highlight: false });
  const glass = lit ? '#ffcb6c' : '#8fc0d0';
  const fr = lit ? 'rgba(96,60,28,.62)' : '#5f4a3b';
  ctx.save();
  if (lit) {
    ctx.shadowColor = 'rgba(255,188,82,.6)';
    ctx.shadowBlur = 5;
  }
  for (let i = 0; i < 3; i++) {
    const t0 = 0.08 + i * 0.3, t1 = t0 + 0.22;
    pane(ctx, g.W, g.S, t0, t1, 2.2, spec.monH - 2.2, lit, { fill: glass, frame: fr, lw: 1, vbar: false });
  }
  if (!lit) {
    wallQuad(ctx, g.S, g.E, 0.15, 0.85, 3.1, spec.monH - 3.4, shade(pal.right, -0.12), 'rgba(30,25,20,.2)', 0.8);
    for (let i = 0; i < 4; i++) {
      const q = lerpPt(g.S, g.E, 0.24 + i * 0.17);
      strokeLine(ctx, q[0], q[1] - 3.6, q[0], q[1] - spec.monH + 3.8, 'rgba(20,24,28,.35)', 0.9);
    }
    // دریچه‌های بام
    poly(ctx, [[g.cx, g.topY - g.ry * 0.55], [g.cx + g.rx * 0.5, g.topY], [g.cx, g.topY + g.ry * 0.55], [g.cx - g.rx * 0.5, g.topY]], shade(pal.top, -0.18), 'rgba(255,255,255,.2)', 0.7);
    for (let i = 0; i < 3; i++) {
      const y = g.topY - 2.2 + i * 2.2;
      strokeLine(ctx, g.cx - 6, y, g.cx + 6, y, 'rgba(30,32,32,.35)', 1);
    }
  }
  ctx.restore();
}

function drawFactory(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const spec = factorySpec(b);
  const lvl = spec.lvl, f = spec.f, h = spec.h, rx = spec.rx, ry = spec.ry;
  const s = (b.seed >>> 0) || 1;
  const walls = ['#c98b69', '#d09573', '#c58363', '#d29c79', '#c78e70'];
  const roofs = ['#7d5d50', '#84625a', '#72564f', '#8a665c'];
  const trims = ['#f1e3cd', '#ece0cd', '#f4e8d2'];
  const wall = walls[s % walls.length];
  const roofC = roofs[(s >>> 3) % roofs.length];
  const trim = trims[(s >>> 5) % trims.length];
  const frame = '#5c4738';
  const metal = '#3f6f70';

  if (lit) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,188,82,.6)';
    ctx.shadowBlur = 6;
    drawFactoryPanes(ctx, cx, cy, lvl, f, h, true, frame, s);
    drawFactoryMonitor(ctx, cx, cy - h + 1, spec, { left: roofC, right: shade(roofC, -0.14), top: shade(roofC, 0.06) }, true);
    ctx.restore();
    // چراغ قرمز دودکش‌ها
    for (const ch of spec.ch) {
      const bx = cx + ch.x, by = cy + ch.baseY - ch.h - 1.2;
      ctx.save();
      ctx.shadowColor = 'rgba(255,96,72,.9)';
      ctx.shadowBlur = 9;
      fillCircle(ctx, bx, by, 2.1, 'rgba(255,124,94,.95)');
      ctx.restore();
      fillCircle(ctx, bx, by, 1.1, '#fff0d2');
    }
    return;
  }

  drawShadow(ctx, cx, cy, f, 0.24, 6, 4);
  // محوطه‌ی بتنی
  drawFootprint(ctx, cx, cy, f + 0.02, '#cfc6b6');
  const pal = { left: wall, right: shade(wall, -0.16), top: shade(wall, 0.05) };

  // سالن اصلی
  const g = prism(ctx, cx, cy, f, h, pal);
  const W = g.W, S = g.S, E = g.E;

  // ازاره و قرنیز
  wallQuad(ctx, W, S, 0, 1, 0, 3.1, shade(wall, -0.2), null, 0);
  wallQuad(ctx, S, E, 0, 1, 0, 3.1, shade(wall, -0.28), null, 0);
  wallQuad(ctx, W, S, 0, 1, h - 2.2, h, trim, 'rgba(50,35,25,.2)', 0.8);
  wallQuad(ctx, S, E, 0, 1, h - 2.2, h, shade(trim, -0.12), 'rgba(50,35,25,.2)', 0.8);

  // ستون‌های تزئینی
  for (const t of [0.035, 0.665]) {
    wallQuad(ctx, W, S, t, t + 0.04, 3.1, h - 2.2, shade(wall, 0.08), null, 0);
  }
  wallQuad(ctx, S, E, 0.56, 0.6, 3.1, h - 2.2, shade(wall, -0.08), null, 0);

  drawFactoryPanes(ctx, cx, cy, lvl, f, h, false, frame);

  // درب بزرگ آهنی روی دیوار راست
  const d0 = 0.12, d1 = lvl === 3 ? 0.43 : 0.5, dh = lvl === 1 ? 17 : 18.5;
  wallQuad(ctx, S, E, d0 - 0.04, d1 + 0.04, 0, dh + 1.8, shade(trim, -0.05), 'rgba(50,35,25,.22)', 0.9);
  wallQuad(ctx, S, E, d0, d1, 0, dh, metal, shade(metal, -0.3), 1);
  for (let i = 1; i < 5; i++) {
    const q0 = lerpPt(S, E, d0), q1 = lerpPt(S, E, d1);
    const y = (i / 5) * dh;
    strokeLine(ctx, q0[0] + 1, q0[1] - y, q1[0] - 1, q1[1] - y, 'rgba(20,36,38,.35)', 1);
  }
  wallQuad(ctx, S, E, d0 + 0.02, d1 - 0.02, dh * 0.78, dh * 0.78 + 1.6, 'rgba(245,201,98,.8)', null, 0);
  const hq = lerpPt(S, E, d1 - 0.04);
  fillCircle(ctx, hq[0], hq[1] - dh * 0.45, 1.2, '#f2cf7c');

  // تابلوی کارخانه
  wallQuad(ctx, W, S, 0.72, 0.95, h - 8.4, h - 5.6, '#f0b648', 'rgba(55,38,22,.35)', 0.9);
  for (let i = 0; i < 3; i++) {
    const q = lerpPt(W, S, 0.765 + i * 0.058);
    fillCircle(ctx, q[0], q[1] - (h - 7), 1.25, '#5b4127');
  }

  // دودکش‌ها پشت سر سالن
  for (const ch of spec.ch) drawChimney(ctx, cx + ch.x, cy + ch.baseY, ch);

  // بخش بالایی سقف (نورگیر اره‌ای)
  const monPal = { left: roofC, right: shade(roofC, -0.15), top: shade(roofC, 0.08) };
  drawFactoryMonitor(ctx, cx, cy - h + 1, spec, monPal, false);

  // لوله‌های کنار دیوار
  strokeLine(ctx, W[0] + (S[0] - W[0]) * 0.96, W[1] + (S[1] - W[1]) * 0.96 - 0.5, W[0] + (S[0] - W[0]) * 0.96, W[1] + (S[1] - W[1]) * 0.96 - h + 3, '#8d9b9c', 2.2);
  // مخزن کوچک کنار در
  const tankPal = { light: '#dfd6c8', mid: '#b9ada0', dark: '#887e74', top: '#e9e1d4', rim: '#8f8579' };
  if (lvl >= 2) cylinder(ctx, cx + rx * 0.88, cy + ry * 0.5, 4.4, 2.2, 4.4, 2.2, lvl === 3 ? 15 : 12, tankPal, { edgeColor: 'rgba(45,38,30,.25)' });

  // چراغ‌های دیواری (روشن در شب توسط لایه‌ی نورها)
  fillCircle(ctx, cx + (E[0] - S[0]) * 0.52, cy + (E[1] - S[1]) * 0.52 - dh - 3.2, 1.8, '#ffe5a0');
}
