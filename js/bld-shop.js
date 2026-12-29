'use strict';

/* ============================================================
   ساختمان‌ها: فروشگاه (سه سطح)
   ============================================================ */
function drawAwning(ctx, A, B, t0, t1, lift, colors, outDx) {
  const n = 8;
  const drop = 4.8;
  for (let i = 0; i < n; i++) {
    const u0 = t0 + (t1 - t0) * (i / n);
    const u1 = t0 + (t1 - t0) * ((i + 1) / n);
    const q0 = lerpPt(A, B, u0), q1 = lerpPt(A, B, u1);
    poly(ctx, [
      [q0[0], q0[1] - lift], [q1[0], q1[1] - lift],
      [q1[0] + outDx, q1[1] - lift + drop], [q0[0] + outDx, q0[1] - lift + drop]
    ], i % 2 === 0 ? colors[0] : colors[1], 'rgba(55,40,28,.16)', 0.55);
  }
  // لبه‌ی بیرونی سایبان
  const a = lerpPt(A, B, t0), b = lerpPt(A, B, t1);
  strokeLine(ctx, a[0] + outDx, a[1] - lift + drop, b[0] + outDx, b[1] - lift + drop, shade(colors[0], -0.22), 2.3);
  // سایه‌ی زیر سایبان روی دیوار
  wallQuad(ctx, A, B, t0, t1, lift - 2.2, lift, 'rgba(40,30,20,.16)', null, 0);
}

function drawShopSigns(ctx, W, S, E, lvl, accent, lit) {
  const bands = lvl === 1
    ? [[W, S, 0.10, 0.84, 19.5, 23.3], [S, E, 0.48, 0.93, 19.5, 23.2]]
    : lvl === 2
      ? [[W, S, 0.08, 0.82, 17.7, 20.0], [S, E, 0.47, 0.94, 17.7, 20.0]]
      : [[S, E, 0.47, 0.95, 17.8, 20.4]];
  const cream = lit ? '#ffeab0' : '#fff4dd';
  for (const [A, B, t0, t1, h0, h1] of bands) {
    if (!lit) wallQuad(ctx, A, B, t0, t1, h0, h1, accent, 'rgba(40,28,20,.22)', 0.9);
    const hm = (h0 + h1) / 2;
    for (let i = 0; i < 3; i++) {
      const q = lerpPt(A, B, t0 + ((i + 0.5) / 3) * (t1 - t0));
      fillCircle(ctx, q[0], q[1] - hm, 1.42, cream);
      if (lit) fillCircle(ctx, q[0], q[1] - hm, 2.7, 'rgba(255,224,140,.28)');
    }
  }
}

function drawShopPanes(ctx, cx, cy, lvl, f, h, lit, accent, frame, seed = 1) {
  const rx = f * TW, ry = f * TH;
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
  const glass = lvl === 3 ? '#b6dbe7' : '#9bc7d8';
  const fill = lit ? '#ffcf70' : glass;
  const fr = lvl === 3 ? (lit ? 'rgba(96,68,40,.6)' : 'rgba(238,248,250,.75)') : (lit ? 'rgba(96,60,28,.62)' : frame);

  function goods(A, B, t0, t1, h0) {
    if (lit) return;
    const cols = ['#ef8d5c', accent, '#f2c14e', '#6eb3c9', '#e66e86', '#8bc47a'];
    for (let i = 0; i < 5; i++) {
      const q = lerpPt(A, B, t0 + (t1 - t0) * (0.14 + i * 0.17));
      fillCircle(ctx, q[0], q[1] - h0 - 1.8, 1.55, cols[(i + lvl) % cols.length]);
    }
  }

  if (lvl === 1) {
    pane(ctx, W, S, 0.16, 0.78, 7, 18, lit, { fill, frame: fr });
    pane(ctx, S, E, 0.54, 0.88, 7, 18, lit, { fill, frame: fr });
    goods(W, S, 0.16, 0.78, 7);
    goods(S, E, 0.54, 0.88, 7);
  } else if (lvl === 2) {
    pane(ctx, W, S, 0.16, 0.40, 23, 31, lit, { fill, frame: fr });
    pane(ctx, W, S, 0.58, 0.82, 23, 31, lit, { fill, frame: fr });
    pane(ctx, S, E, 0.20, 0.45, 23, 31, lit, { fill, frame: fr });
    pane(ctx, S, E, 0.60, 0.85, 23, 31, lit, { fill, frame: fr });
    pane(ctx, W, S, 0.15, 0.75, 7, 16.5, lit, { fill, frame: fr });
    pane(ctx, S, E, 0.52, 0.88, 7, 16.5, lit, { fill, frame: fr });
    goods(W, S, 0.15, 0.75, 7);
    goods(S, E, 0.52, 0.88, 7);
  } else {
    pane(ctx, W, S, 0.14, 0.82, 7, 16.5, lit, { fill, frame: fr });
    pane(ctx, S, E, 0.50, 0.90, 7, 16.5, lit, { fill, frame: fr });
    goods(W, S, 0.14, 0.82, 7);
    goods(S, E, 0.50, 0.90, 7);
    const rows = [[22.2, 31.2], [37.2, 46.2], [51.2, 60.2]];
    const cols = [0.10, 0.30, 0.50, 0.70];
    const sn = ((seed >>> 0) % 9973) + 1;
    let wi = 0;
    for (const [h0, h1] of rows) {
      for (const t0 of cols) {
        // در شب همه‌ی پنجره‌های برج روشن نیستند؛ حدود دوسومشان نور دارند.
        if (!lit || hash2(sn, wi * 13 + 7, 41) < 0.62) {
          pane(ctx, W, S, t0, t0 + 0.165, h0, h1, lit, { fill, frame: fr, lw: 1 });
          pane(ctx, S, E, t0, t0 + 0.165, h0, h1, lit, { fill, frame: fr, lw: 1 });
        }
        wi++;
      }
    }
  }
}

function drawShop(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const lvl = clamp(b.level, 1, 3);
  const s = (b.seed >>> 0) || 1;
  const sn = (s % 1000) / 1000;

  const wallOpts = ['#f5e6cb', '#f8ead2', '#f1dec0', '#f4e3cf', '#f3dfc2'];
  const awnings = [['#e2664d', '#fff3dd'], ['#2f958a', '#fff3dd'], ['#e8a63b', '#fff3dd'], ['#5277a8', '#fff3dd'], ['#cf6d86', '#fff3dd']];
  const accents = ['#1f7c73', '#bf523d', '#b17d1d', '#3e608d', '#a04a67'];
  const roofTops = ['#d9c8ad', '#e3d2b7', '#cdbb9f'];

  let f, h, wall, roofTop, accent, awn, frame;
  if (lvl === 1) {
    f = 0.32; h = 25; wall = wallOpts[Math.floor(sn * wallOpts.length) % wallOpts.length];
    accent = accents[(s >>> 5) % accents.length]; awn = awnings[(s >>> 8) % awnings.length];
    roofTop = roofTops[(s >>> 11) % roofTops.length]; frame = '#6b4f37';
  } else if (lvl === 2) {
    f = 0.34; h = 36; wall = wallOpts[(Math.floor(sn * 13) + 1) % wallOpts.length];
    accent = accents[(s >>> 6) % accents.length]; awn = awnings[(s >>> 10) % awnings.length];
    roofTop = roofTops[(s >>> 12) % roofTops.length]; frame = '#6b4f37';
  } else {
    f = 0.36; h = 64; wall = null;
    accent = accents[(s >>> 4) % accents.length]; awn = [accent, '#fff3dd'];
    roofTop = '#d6d9d2'; frame = '#5d4936';
  }
  const glassPal = { left: '#78aec7', right: '#4d83a2', top: '#d5dad4' };
  const pal = lvl === 3 ? glassPal : { left: wall, right: shade(wall, -0.15), top: roofTop };

  if (lit) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,192,86,.6)';
    ctx.shadowBlur = 6;
    const rx = f * TW, ry = f * TH;
    drawShopPanes(ctx, cx, cy, lvl, f, h, true, accent, frame, s);
    drawShopSigns(ctx, [cx - rx, cy], [cx, cy + ry], [cx + rx, cy], lvl, accent, true);
    if (lvl === 3) {
      const blink = 0.55 + 0.45 * Math.sin(View.time * 3.1);
      ctx.shadowColor = 'rgba(255,110,90,.85)';
      ctx.shadowBlur = 7;
      fillCircle(ctx, cx + 9, cy - h - 19, 1.8, `rgba(255,120,96,${0.55 + 0.45 * blink})`);
    }
    ctx.restore();
    return;
  }

  drawShadow(ctx, cx, cy, f, 0.22, 6, 4);
  if (lvl !== 3) drawFootprint(ctx, cx, cy, f + 0.035, '#eadfc9');
  const g = prism(ctx, cx, cy, f, h, pal);
  const W = g.W, S = g.S, E = g.E;

  if (lvl === 2) {
    // کمربند میانی
    wallQuad(ctx, W, S, 0, 1, 20.4, 21.7, shade(wall, -0.05), null, 0);
    wallQuad(ctx, S, E, 0, 1, 20.4, 21.7, shade(wall, -0.13), null, 0);
  }
  if (lvl === 3) {
    // نوارهای طبقات روی برج شیشه‌ای
    wallQuad(ctx, W, S, 0, 1, 0, 3.2, accent, null, 0);
    wallQuad(ctx, S, E, 0, 1, 0, 3.2, shade(accent, -0.12), null, 0);
    [19.1, 34.1, 48.8].forEach(y => {
      wallQuad(ctx, W, S, 0, 1, y, y + 1.5, 'rgba(235,246,248,.62)', null, 0);
      wallQuad(ctx, S, E, 0, 1, y, y + 1.5, 'rgba(225,239,243,.48)', null, 0);
    });
    wallQuad(ctx, W, S, 0, 1, 61.3, 64, 'rgba(230,242,245,.6)', null, 0);
    wallQuad(ctx, S, E, 0, 1, 61.3, 64, 'rgba(215,232,238,.48)', null, 0);
  }

  drawShopPanes(ctx, cx, cy, lvl, f, h, false, accent, frame);

  // در ورودی
  const dT0 = 0.11, dT1 = lvl === 3 ? 0.36 : 0.41;
  if (lvl === 3) {
    wallQuad(ctx, S, E, dT0 - 0.03, dT1 + 0.03, 0, 16.8, '#314b5d', 'rgba(15,25,30,.35)', 1);
    wallQuad(ctx, S, E, dT0 + 0.02, dT1 - 0.02, 0, 15.7, '#8ec3d7', 'rgba(235,246,249,.7)', 0.9);
    const q = lerpPt(S, E, (dT0 + dT1) / 2);
    strokeLine(ctx, q[0], q[1] - 0.5, q[0], q[1] - 15.7, 'rgba(49,75,93,.8)', 1);
  } else {
    wallQuad(ctx, S, E, dT0 - 0.04, dT1 + 0.04, 0, 17.2, shade(wall, 0.18), 'rgba(50,35,25,.25)', 0.9);
    wallQuad(ctx, S, E, dT0, dT1, 0, 16.2, frame, shade(frame, -0.2), 1);
    wallQuad(ctx, S, E, dT0 + 0.055, dT1 - 0.055, 6.4, 14.4, '#a8d0dd', frame, 0.85);
    wallQuad(ctx, S, E, dT0 + 0.06, dT1 - 0.06, 0.5, 5.2, shade(frame, -0.1), null, 0);
    const kp = lerpPt(S, E, dT1 - 0.06);
    fillCircle(ctx, kp[0], kp[1] - 8.2, 1.15, '#f5cf72');
  }
  // پله‌ی ورودی
  const st0 = lerpPt(S, E, dT0 - 0.07), st1 = lerpPt(S, E, dT1 + 0.07);
  poly(ctx, [[st0[0], st0[1] + 0.5], [st1[0], st1[1] + 0.5], [st1[0] + 2.5, st1[1] + 2.8], [st0[0] + 2.5, st0[1] + 2.8]], '#d8ccb8', 'rgba(50,40,28,.18)', 0.8);

  drawShopSigns(ctx, W, S, E, lvl, accent, false);

  // سایبان‌های راه‌راه
  if (lvl === 1) {
    drawAwning(ctx, W, S, 0.10, 0.84, 18.5, awn, -4.4);
    drawAwning(ctx, S, E, 0.50, 0.93, 18.5, awn, 4.4);
  } else if (lvl === 2) {
    drawAwning(ctx, W, S, 0.10, 0.80, 17.0, awn, -4.4);
    drawAwning(ctx, S, E, 0.47, 0.93, 17.0, awn, 4.4);
  } else {
    drawAwning(ctx, W, S, 0.09, 0.88, 17.2, awn, -4.6);
    drawAwning(ctx, S, E, 0.43, 0.95, 17.2, awn, 4.6);
  }

  const topY = cy - h;
  // جزئیات پشت‌بام
  if (lvl === 1) {
    poly(ctx, [[cx, topY - g.ry * 0.78], [cx + g.rx * 0.78, topY], [cx, topY + g.ry * 0.78], [cx - g.rx * 0.78, topY]], shade(roofTop, 0.14), 'rgba(255,255,255,.32)', 0.8);
    prism(ctx, cx - 8, topY - 1.5, 0.085, 6.5, { left: '#e8ddca', right: '#c9bca6', top: '#f2e8d7' }, { edge: false, highlight: false });
    fillCircle(ctx, cx + 10, topY + 1.5, 3.3, '#c97b5a');
    fillCircle(ctx, cx + 9, topY - 1.5, 2.8, '#4d9a64');
    fillCircle(ctx, cx + 12, topY - 0.5, 2.1, '#6bb77d');
  } else if (lvl === 2) {
    poly(ctx, [[cx, topY - g.ry * 0.8], [cx + g.rx * 0.8, topY], [cx, topY + g.ry * 0.8], [cx - g.rx * 0.8, topY]], shade(roofTop, 0.13), 'rgba(255,255,255,.32)', 0.8);
    // بیلبورد کوچک بام
    strokeLine(ctx, cx - 8, topY - 1, cx - 8, topY - 18, '#6f5a47', 1.7);
    strokeLine(ctx, cx + 9, topY + 2, cx + 9, topY - 13, '#6f5a47', 1.7);
    poly(ctx, [[cx - 13, topY - 20], [cx + 13, topY - 14], [cx + 13, topY - 2], [cx - 13, topY - 8]], accent, 'rgba(255,247,230,.75)', 1.2);
    for (let i = 0; i < 3; i++) fillCircle(ctx, cx - 6 + i * 6.4, topY - 12.4 + i * 1.5, 1.7, '#fff2d6');
    // جعبه‌ی تهویه
    prism(ctx, cx - 10, topY + 2.5, 0.085, 6, { left: '#e7dcc9', right: '#c7baa4', top: '#f1e7d5' }, { edge: false, highlight: false });
    fillCircle(ctx, cx + 3, topY + 4.2, 3.1, '#c97b5a');
    fillCircle(ctx, cx + 2, topY + 1.2, 2.9, '#4d9a64');
    fillCircle(ctx, cx + 5.2, topY + 1.8, 2, '#6bb77d');
  } else {
    poly(ctx, [[cx, topY - g.ry * 0.82], [cx + g.rx * 0.82, topY], [cx, topY + g.ry * 0.82], [cx - g.rx * 0.82, topY]], '#c9cec8', 'rgba(255,255,255,.34)', 0.9);
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx, topY - g.ry + 1.2);
    ctx.lineTo(cx + g.rx - 1.4, topY);
    ctx.lineTo(cx, topY + g.ry - 1.2);
    ctx.lineTo(cx - g.rx + 1.4, topY);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    prism(ctx, cx - 8, topY - 2, 0.085, 7, { left: '#e4e5df', right: '#bcc2c0', top: '#f0f1ec' }, { edge: false, highlight: false });
    // دکل آنتن
    strokeLine(ctx, cx + 9, topY + 1, cx + 9, topY - 17.5, '#d8dedc', 1.8);
    strokeLine(ctx, cx + 5.5, topY - 12.5, cx + 12.5, topY - 12.5, '#d8dedc', 1.3);
    fillCircle(ctx, cx + 9, topY - 19, 1.7, '#f07861');
  }
}
