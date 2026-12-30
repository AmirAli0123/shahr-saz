'use strict';

/* ============================================================
   ساختمان‌ها: معدن (سه سطح)
   صخره‌ی پله‌ای + دهانه‌ی تونل + برج چاه با چرخ قرقره + ارابه‌ی سنگ و کلبه‌ی سرکارگر
   ============================================================ */
function mineSpec(b) {
  const lvl = clamp(b.level || 1, 1, 3);
  const f = lvl === 1 ? 0.335 : (lvl === 2 ? 0.355 : 0.375);
  const h1 = lvl === 1 ? 15 : (lvl === 2 ? 19 : 23);      // صخره‌ی پایین
  const h2 = lvl === 1 ? 13 : (lvl === 2 ? 17 : 21);      // صخره‌ی بالا
  const rx = f * TW, ry = f * TH;
  const ux = -rx * 0.05, uy = -h1 + ry * 0.24;            // مرکز صخره‌ی بالا نسبت به (cx, cy)
  const headH = lvl === 1 ? 26 : (lvl === 2 ? 34 : 44);   // برج چاه
  const shedF = 0.16;
  const shedX = rx * 0.68, shedY = ry * 0.44;             // کلبه‌ی سرکارگر
  const headX = ux, headBase = uy - h2 + 1.5;
  return { lvl, f, rx, ry, h1, h2, ux, uy, headH, headX, headBase, shedF, shedX, shedY, top: h1 + h2 };
}

/* برج چاه: دو پایه‌ی مورب، مهاربند، چرخ قرقره و سطل آویزان */
function drawMineHead(ctx, bx, by, hh, lvl, pal) {
  const w = lvl === 1 ? 9.5 : (lvl === 2 ? 11 : 12.5);
  const tw = w * 0.32;
  const topY = by - hh;
  const leg = (x0, y0, x1, y1, col, lw) => {
    strokeLine(ctx, x0, y0, x1, y1, 'rgba(38,26,16,.32)', lw + 1.6);
    strokeLine(ctx, x0, y0, x1, y1, col, lw);
  };
  // مهاربند ضربدری
  strokeLine(ctx, bx - w * 0.6, by - hh * 0.32, bx + w * 0.6, by - hh * 0.64, pal.woodD, 1.7);
  strokeLine(ctx, bx + w * 0.6, by - hh * 0.32, bx - w * 0.6, by - hh * 0.64, pal.woodD, 1.7);
  // پایه‌ی عقب
  leg(bx - w * 0.42, by - 1, bx - tw * 0.42, topY, pal.woodD, 2.2);
  // دو پایه‌ی اصلی
  leg(bx - w, by, bx - tw, topY, pal.woodL, 3.2);
  leg(bx + w, by, bx + tw, topY, pal.wood, 3.2);
  // تیرهای افقی
  for (const fr of [0.34, 0.66]) {
    const y = by - hh * fr, wx = w + (tw - w) * fr;
    strokeLine(ctx, bx - wx, y, bx + wx, y, pal.wood, 2.2);
  }
  // تیر بالایی
  strokeLine(ctx, bx - tw - 4.5, topY, bx + tw + 4.5, topY, 'rgba(38,26,16,.4)', 4);
  strokeLine(ctx, bx - tw - 4.5, topY, bx + tw + 4.5, topY, pal.woodL, 2.6);
  // چرخ قرقره
  const py = topY - 4.4, pr = lvl === 1 ? 5 : 6;
  fillCircle(ctx, bx, py, pr + 1.8, 'rgba(38,26,16,.38)');
  fillCircle(ctx, bx, py, pr, '#59646a');
  fillCircle(ctx, bx, py, pr * 0.64, '#9aa6ac');
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4 + 0.35;
    strokeLine(ctx, bx - Math.cos(a) * pr * 0.82, py - Math.sin(a) * pr * 0.82, bx + Math.cos(a) * pr * 0.82, py + Math.sin(a) * pr * 0.82, 'rgba(30,38,42,.55)', 0.9);
  }
  fillCircle(ctx, bx, py, 1.7, '#f4c95d');
  // سیم بکسل و سطل
  const cxx = bx - pr - 0.6;
  strokeLine(ctx, cxx, py, cxx, by - 4, 'rgba(40,34,28,.72)', 1.1);
  roundRectPath(ctx, cxx - 2.5, by - 4.4, 5, 4.6, 0.9);
  ctx.fillStyle = '#4b555a'; ctx.fill();
  fillCircle(ctx, cxx - 1.1, by - 2.2, 0.8, '#f4c95d');
}

/* ارابه‌ی سنگ‌آهن روی ریل، کنار دهانه‌ی تونل */
function drawMineCart(ctx, x, y, lvl) {
  // ریل‌ها
  const outX = -0.894, outY = 0.447;
  const railLen = 15;
  for (const off of [-2.1, 2.1]) {
    const ox = x + off * 0.45, oy = y - off * 0.9;
    strokeLine(ctx, ox - outX * 0.5, oy - outY * 0.5, ox + outX * railLen, oy + outY * railLen, 'rgba(38,30,24,.3)', 2.4);
    strokeLine(ctx, ox - outX * 0.5, oy - outY * 0.5, ox + outX * railLen, oy + outY * railLen, '#6b7378', 1.3);
  }
  for (let i = 0; i < 4; i++) {
    const d = 2.6 + i * 3.4;
    const px = x + outX * d, py = y + outY * d;
    strokeLine(ctx, px - 3.1, py - 0.8, px + 3.1, py + 0.8, '#5a4230', 1.5);
  }
  // بدنه‌ی ارابه
  const cx = x + outX * 8.6, cy = y + outY * 8.6;
  ctx.save();
  ctx.translate(cx, cy);
  fillEllipse(ctx, 0.8, 8.4, 8.4, 2.6, 'rgba(10,20,16,.24)');
  // چرخ‌ها
  fillCircle(ctx, -3.6, 6.2, 2.5, '#23292c');
  fillCircle(ctx, 3.6, 6.2, 2.5, '#23292c');
  fillCircle(ctx, -3.6, 6.2, 1.0, '#9aa4a8');
  fillCircle(ctx, 3.6, 6.2, 1.0, '#9aa4a8');
  // بار سنگ روی ارابه
  fillEllipse(ctx, 0, -7.4, 5.6, 3.0, '#5c5347');
  fillEllipse(ctx, -1.8, -8.2, 3.2, 1.9, '#776b5c');
  fillEllipse(ctx, 2.2, -8.0, 2.4, 1.5, '#6a5f51');
  fillCircle(ctx, -2.6, -8.4, 1.05, '#f4c95d');
  fillCircle(ctx, 0.6, -9.0, 0.95, '#ffd978');
  fillCircle(ctx, 2.6, -7.8, 0.9, '#e0ae42');
  // بدنه‌ی فلزی
  poly(ctx, [[-6.2, -7], [6.2, -7], [4.7, 2.6], [-4.7, 2.6]], '#4f5a60', 'rgba(16,22,24,.55)', 0.9);
  poly(ctx, [[-6.2, -7], [6.2, -7], [6.0, -5.0], [-6.0, -5.0]], '#8c989e', null, 0);
  strokeLine(ctx, -4.2, -3.4, -3.4, 1.2, 'rgba(20,26,28,.35)', 0.9);
  strokeLine(ctx, 4.2, -3.4, 3.4, 1.2, 'rgba(20,26,28,.35)', 0.9);
  fillCircle(ctx, 0, -1.0, 1.3, '#f4c95d');
  ctx.restore();
  return { x: cx, y: cy };
}

/* توده‌ی سنگ معدن و طلا روی زمین */
function drawMineOre(ctx, x, y, big) {
  fillEllipse(ctx, x + 1.2, y + 3.2, big ? 11 : 8.5, big ? 3.6 : 2.8, 'rgba(10,20,16,.22)');
  fillEllipse(ctx, x - 3.4, y + 1.2, big ? 7 : 5.6, big ? 4.4 : 3.5, '#7d7062');
  fillEllipse(ctx, x + 3.2, y + 1.6, big ? 6.4 : 5.2, big ? 4.0 : 3.3, '#8e8071');
  fillEllipse(ctx, x, y - 1.4, big ? 7.2 : 5.8, big ? 4.8 : 3.9, '#a39483');
  fillEllipse(ctx, x - 1.6, y - 2.2, big ? 3.6 : 2.8, big ? 2.2 : 1.8, '#bdae9c');
  // رگه‌های طلا
  const nug = [[-3.6, 0.4], [1.2, -1.0], [3.6, 0.6], [-0.8, 2.2], [0.6, -3.4]];
  for (let i = 0; i < (big ? nug.length : 3); i++) {
    fillCircle(ctx, x + nug[i][0], y + nug[i][1], i === 1 ? 1.35 : 1.1, i % 2 ? '#ffd978' : '#f4c95d');
  }
}

function drawMine(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const S = mineSpec(b);
  const lvl = S.lvl, f = S.f, rx = S.rx, ry = S.ry, h1 = S.h1, h2 = S.h2;
  const ux = cx + S.ux, uy = cy + S.uy;
  const W = [cx - rx, cy], Sp = [cx, cy + ry], E = [cx + rx, cy];
  const rock = { left: '#8f8072', right: '#6f6257', top: '#ad9d8d' };
  const rock2 = { left: '#a89887', right: '#85786a', top: '#c7b8a7' };
  const wood = '#8a5a33', woodL = '#b47c49', woodD = '#5e3d25';
  const gold = '#f4c95d';
  const goldL = '#ffd978';
  const t0 = 0.38, t1 = 0.7;
  const wallLen = Math.hypot(rx, ry);

  if (lit) {
    // ۱) فانوس‌های دو طرف دهانه‌ی تونل
    for (const tt of [t0 - 0.07, t1 + 0.07]) {
      const q = lerpPt(W, Sp, tt);
      fillCircle(ctx, q[0], q[1] - 11, 8, 'rgba(255,190,96,.2)');
      fillCircle(ctx, q[0], q[1] - 11, 2.8, '#ffe6a8');
    }
    // ۲) چراغ چشمک‌زن بالای برج چاه
    const hx = cx + S.headX, hy = cy + S.headBase;
    fillCircle(ctx, hx, hy - S.headH - 9, 6.4, 'rgba(255,96,72,.24)');
    fillCircle(ctx, hx, hy - S.headH - 9, 2.4, '#ff8a6c');
    // ۳) پنجره‌ی کلبه‌ی سرکارگر
    const sg = prism(ctx, cx + S.shedX, cy + S.shedY, S.shedF, 10, { left: wood, right: '#8f6c4a', top: '#c9a57c' }, { noTop: true, edge: false });
    const wm = lerpPt(sg.W, sg.S, 0.52);
    fillCircle(ctx, wm[0], wm[1] - 6.5, 9, 'rgba(255,196,104,.2)');
    pane(ctx, sg.W, sg.S, 0.34, 0.72, 4, 8.2, true);
    // ۴) نورافکن‌های محوطه در سطح‌های بالا
    if (lvl >= 2) {
      for (const q of [[cx + rx * 0.12, cy + ry * 0.78], [cx - rx * 0.62, cy - 2]]) {
        fillCircle(ctx, q[0], q[1] - 2, 10, 'rgba(255,220,150,.13)');
        fillCircle(ctx, q[0], q[1] - 2, 2.2, '#fff0c4');
      }
    }
    // ۵) برق طلا در شب
    fillCircle(ctx, cx + rx * 0.56, cy + ry * 0.34 - 1, 2.2, 'rgba(255,214,120,.55)');
    return;
  }

  // سایه و محوطه‌ی خاکی
  drawShadow(ctx, cx, cy, f, 0.24, 6, 4);
  drawFootprint(ctx, cx, cy, f + 0.03, '#cbbca4');

  // صخره‌ی پایین
  prism(ctx, cx, cy, f, h1, rock);
  // رگه‌های سنگی روی دیوارهای صخره
  wallQuad(ctx, W, Sp, 0.08, 0.3, 2, 4.2, 'rgba(255,255,255,.07)', null, 0);
  wallQuad(ctx, Sp, E, 0.62, 0.9, h1 * 0.42, h1 * 0.42 + 2.2, 'rgba(30,22,16,.16)', null, 0);
  wallQuad(ctx, Sp, E, 0.15, 0.3, 4, 6, 'rgba(255,255,255,.06)', null, 0);

  // صخره‌ی بالا (پله‌ی دوم)
  const g2 = prism(ctx, ux, uy, f * 0.64, h2, rock2);
  // رگه‌ی طلا روی دیوار صخره‌ی بالا
  for (const [tt, hh, rr] of [[0.26, 0.42, 1.5], [0.38, 0.56, 1.2], [0.5, 0.38, 1.35], [0.62, 0.62, 1.05]]) {
    const q = lerpPt(g2.S, g2.E, tt);
    fillCircle(ctx, q[0], q[1] - h2 * hh, rr, gold);
    fillCircle(ctx, q[0] - 0.3, q[1] - h2 * hh - 0.3, rr * 0.42, goldL);
  }
  const q3 = lerpPt(g2.W, g2.S, 0.55);
  fillCircle(ctx, q3[0], q3[1] - h2 * 0.44, 1.3, gold);

  // تخته‌سنگ‌های روی صخره‌ی پایین (بال‌های نمایان)
  fillEllipse(ctx, cx + rx * 0.56, cy - h1 + 1.6, 5.4, 2.8, '#b3a493');
  fillEllipse(ctx, cx - rx * 0.62, cy - h1 + 2.2, 4.4, 2.4, '#a9998a');
  fillEllipse(ctx, cx - rx * 0.52, cy - h1 + 0.9, 2.4, 1.3, '#c4b5a3');
  // بوته‌های خشک
  for (const [fx, fy] of [[-0.58, -0.1], [0.72, 0.12]]) {
    strokeLine(ctx, cx + rx * fx, cy - h1 + 1 + ry * fy, cx + rx * fx - 2, cy - h1 - 3 + ry * fy, '#7f9a5b', 1.3);
    strokeLine(ctx, cx + rx * fx, cy - h1 + 1 + ry * fy, cx + rx * fx + 2.2, cy - h1 - 2.4 + ry * fy, '#6d8a4f', 1.3);
  }

  // برج چاه روی صخره‌ی بالا
  const hx = cx + S.headX, hy = cy + S.headBase;
  drawMineHead(ctx, hx, hy, S.headH, lvl, { wood, woodL, woodD });
  // چراغ قرمز کوچک بالای برج (روشن در شب توسط لایه‌ی نور)
  fillCircle(ctx, hx, hy - S.headH - 9, 2.0, '#c9584a');

  // دهانه‌ی تونل روی دیوار W-S
  const eh = h1 - 3.2;
  wallQuad(ctx, W, Sp, t0 - 0.05, t1 + 0.05, 0, eh + 2.6, 'rgba(46,34,26,.3)', null, 0);
  wallQuad(ctx, W, Sp, t0, t1, 0, eh, '#241d1a', 'rgba(14,10,8,.6)', 1);
  // قوس بالای تونل
  const cTop = lerpPt(W, Sp, (t0 + t1) / 2);
  fillEllipse(ctx, cTop[0], cTop[1] - eh, ((t1 - t0) * wallLen) / 2, 2.6, '#241d1a');
  // نور ته تونل
  fillEllipse(ctx, cTop[0] + 0.6, cTop[1] - 2.4, ((t1 - t0) * wallLen) * 0.3, 1.5, 'rgba(255,214,140,.16)');
  // چارچوب چوبی دهانه
  wallQuad(ctx, W, Sp, t0 - 0.055, t0, 0, eh + 3.4, woodL, 'rgba(38,26,16,.45)', 0.9);
  wallQuad(ctx, W, Sp, t1, t1 + 0.055, 0, eh + 3.4, wood, 'rgba(38,26,16,.45)', 0.9);
  wallQuad(ctx, W, Sp, t0 - 0.075, t1 + 0.075, eh + 2.4, eh + 3.9, woodL, 'rgba(38,26,16,.45)', 0.9);
  // فانوس‌های روز (خاموش)
  for (const tt of [t0 - 0.07, t1 + 0.07]) {
    const q = lerpPt(W, Sp, tt);
    fillCircle(ctx, q[0], q[1] - 11, 2.3, '#3a312a');
    fillCircle(ctx, q[0], q[1] - 11, 1.5, '#ffe0a0');
  }
  // ریل‌ها و ارابه‌ی سنگ
  const mouth = lerpPt(W, Sp, (t0 + t1) / 2);
  const cart = drawMineCart(ctx, mouth[0], mouth[1] - 0.5, lvl);

  // توده‌ی سنگ معدن کنار محوطه
  drawMineOre(ctx, cx + rx * 0.2, cy + ry * 0.72, lvl >= 3);

  // کلبه‌ی سرکارگر
  const sx = cx + S.shedX, sy = cy + S.shedY;
  const sh = prism(ctx, sx, sy, S.shedF, 10, { left: '#b08a62', right: '#93714e', top: '#cba77e' });
  pyramidRoof(ctx, sh, 7.5, '#9a4a3c', { overhang: 3 });
  // در و پنجره
  wallQuad(ctx, sh.S, sh.E, 0.14, 0.42, 0, 7.2, '#5a3c24', 'rgba(30,20,12,.5)', 0.9);
  fillCircle(ctx, lerpPt(sh.S, sh.E, 0.38)[0], lerpPt(sh.S, sh.E, 0.38)[1] - 3.6, 0.8, gold);
  pane(ctx, sh.W, sh.S, 0.34, 0.72, 4, 8.2, false, { fill: '#9fc8d6', frame: '#5c4028', lw: 0.9 });
  strokeLine(ctx, sx, sy - 17.5, sx, sy - 24, '#6b4a2e', 1.2);
  fillCircle(ctx, sx + 0.6, sy - 24.4, 1.5, '#e9b24a');

  // دکل چراغ محوطه
  const lpx = cx + rx * 0.12, lpy = cy + ry * 0.78;
  strokeLine(ctx, lpx, lpy + 1, lpx, lpy - 14, '#58635f', 1.6);
  fillCircle(ctx, lpx, lpy - 14.6, 2.3, '#3d4744');
  fillCircle(ctx, lpx, lpy - 14.6, 1.5, '#ffe8b0');
  if (lvl >= 2) {
    const l2x = cx - rx * 0.62, l2y = cy - 2;
    strokeLine(ctx, l2x, l2y, l2x, l2y - 15, '#58635f', 1.5);
    fillCircle(ctx, l2x, l2y - 15.6, 2.1, '#3d4744');
    fillCircle(ctx, l2x, l2y - 15.6, 1.4, '#ffe8b0');
  }

  // نوار نقاله‌ی سطح ۳: از صخره‌ی بالا تا توده‌ی سنگ
  if (lvl >= 3) {
    const a = [ux + rx * 0.3, uy - h2 + 2.5], b = [cx + rx * 0.42, cy + ry * 0.52 - 7];
    strokeLine(ctx, a[0], a[1], b[0], b[1], 'rgba(30,26,22,.4)', 5.4);
    strokeLine(ctx, a[0], a[1], b[0], b[1], '#68747a', 3.2);
    strokeLine(ctx, a[0], a[1] - 0.8, b[0], b[1] - 0.8, '#9aa6ac', 1);
    for (const fr of [0.48, 0.82]) {
      const px = a[0] + (b[0] - a[0]) * fr, py = a[1] + (b[1] - a[1]) * fr;
      strokeLine(ctx, px, py + 1, px, py + 17, '#5e3d25', 2);
      fillEllipse(ctx, px + 0.8, py + 17.4, 3.2, 1.3, 'rgba(10,20,16,.2)');
    }
    fillCircle(ctx, lerpPt(a, b, 0.3)[0], lerpPt(a, b, 0.3)[1] - 1.2, 1.6, gold);
    fillCircle(ctx, lerpPt(a, b, 0.62)[0], lerpPt(a, b, 0.62)[1] - 1.2, 1.4, goldL);
  }
}
