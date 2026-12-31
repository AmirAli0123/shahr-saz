'use strict';

/* ============================================================
   ساختمان‌ها: خانه (سه سطح)
   ============================================================ */
function drawHouse(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const lvl = clamp(b.level, 1, 3);
  const s = (b.seed >>> 0) || 1;
  const sn = (s % 1000) / 1000;

  const wallOpts = ['#f4e3c4', '#f6e7cb', '#efd9b8', '#f3dfc9', '#ecd5ad', '#f7ead2'];
  const roofOpts = ['#d2694c', '#c75a45', '#d87b52', '#bb5840', '#cf6d4d'];
  const aptWalls = ['#f1d9c2', '#efd3b8', '#f4dfcb', '#eacbae'];
  const accents = ['#3c8d86', '#d4785d', '#4e7090', '#c79a3e', '#5a9a78'];
  const doorCols = ['#3c887f', '#b25a45', '#4e6f95', '#7b5a3e', '#5d8c6e'];

  let f, h, wall, roof, accent;
  // مدل هر خانه بر اساس seed متفاوت است: ارتفاع، مدل بام، پیش‌خوان، باغچه و جزئیات دیگر
  const variant = (s >>> 5) % 4;
  if (lvl === 1) {
    f = variant === 3 ? 0.29 : 0.305;
    h = 21 + ((s >>> 9) % 3) * 2;
    wall = wallOpts[Math.floor(sn * wallOpts.length) % wallOpts.length];
    roof = roofOpts[(s >>> 3) % roofOpts.length];
    accent = accents[(s >>> 7) % accents.length];
  } else if (lvl === 2) {
    f = 0.33;
    h = 35 + ((s >>> 9) % 3) * 2.5;
    wall = wallOpts[(Math.floor(sn * 17) + 2) % wallOpts.length];
    roof = roofOpts[(s >>> 4) % roofOpts.length];
    accent = accents[(s >>> 9) % accents.length];
  } else {
    f = 0.36;
    h = 57 + ((s >>> 9) % 3) * 3.5;
    wall = aptWalls[Math.floor(sn * aptWalls.length) % aptWalls.length];
    roof = shade(wall, -0.07);
    accent = accents[(s >>> 6) % accents.length];
  }
  const pal = { left: wall, right: shade(wall, -0.15), top: shade(wall, 0.09) };
  const frame = '#6c5038';
  const doorCol = doorCols[(s >>> 11) % doorCols.length];

  if (lit) {
    ctx.save();
    drawHousePanes(ctx, cx, cy, lvl, f, h, true, accent, roof, frame, s);
    ctx.restore();
    return;
  }

  drawShadow(ctx, cx, cy, f, 0.2, 5, 4);

  // مسیر سنگی کوچک تا در
  if (lvl <= 2) {
    const d0 = lerpPt([cx, cy + f * TH], [cx + f * TW, cy], 0.18);
    poly(ctx, [[d0[0] - 4, d0[1] + 2], [d0[0] + 5, d0[1] - 1], [d0[0] + 10, d0[1] + 4], [d0[0] + 1, d0[1] + 7]], 'rgba(238,227,204,.72)');
  }

  const g = prism(ctx, cx, cy, f, h, pal);
  const A = g.S, B = g.E, LA = g.W;

  if (lvl === 3) {
    // نوار عمودی رنگی
    wallQuad(ctx, LA, g.S, 0.47, 0.535, 0, h, accent, null, 0);
    wallQuad(ctx, g.S, B, 0.11, 0.16, 0, h, accent, null, 0);
  }

  if (lvl === 2) {
    // کمربند بین طبقات
    wallQuad(ctx, LA, g.S, 0, 1, 20.2, 21.5, shade(wall, -0.06), null, 0);
    wallQuad(ctx, g.S, B, 0, 1, 20.2, 21.5, shade(wall, -0.13), null, 0);
  }

  drawHousePanes(ctx, cx, cy, lvl, f, h, false, accent, roof, frame, s);

  // در ورودی
  const doorH = lvl === 1 ? 15 : 15.5;
  const dT0 = 0.17, dT1 = lvl === 3 ? 0.40 : 0.43;
  wallQuad(ctx, A, B, dT0 - 0.035, dT1 + 0.035, 0, doorH + 1.6, shade(wall, 0.18), 'rgba(50,35,25,.25)', 0.9);
  wallQuad(ctx, A, B, dT0, dT1, 0, doorH, doorCol, shade(doorCol, -0.28), 1);
  wallQuad(ctx, A, B, dT0 + 0.07, dT1 - 0.07, doorH * 0.55, doorH - 2.2, 'rgba(255,255,255,.16)', rgba('#ffffff', 0.2), 0.8);
  const kp = lerpPt(A, B, dT1 - 0.055);
  fillCircle(ctx, kp[0], kp[1] - doorH * 0.45, 1.15, '#f5cf72');
  // پله‌ی ورودی
  const stepA = lerpPt(A, B, dT0 - 0.07), stepB = lerpPt(A, B, dT1 + 0.07);
  poly(ctx, [[stepA[0], stepA[1] + 0.5], [stepB[0], stepB[1] + 0.5], [stepB[0] + 2, stepB[1] + 2.8], [stepA[0] + 2, stepA[1] + 2.8]], '#d7ccba', 'rgba(50,40,30,.16)', 0.8);

  // جزئیات مدل بر اساس variant: پیش‌خوان، حصار باغچه، بوته‌ها یا درخت کوچک
  if (lvl <= 2) {
    if (variant === 1) {
      // سایبان راه‌راه بالای در
      wallQuad(ctx, A, B, dT0 - 0.09, dT1 + 0.09, doorH + 0.8, doorH + 3.4, accent, 'rgba(40,28,18,.3)', 0.85);
      wallQuad(ctx, A, B, dT0 - 0.09, dT0 + 0.04, doorH + 0.8, doorH + 3.4, shade(accent, 0.24), null, 0);
      wallQuad(ctx, A, B, dT1 - 0.04, dT1 + 0.09, doorH + 0.8, doorH + 3.4, shade(accent, 0.24), null, 0);
      const pL = lerpPt(A, B, dT0 - 0.05), pR = lerpPt(A, B, dT1 + 0.05);
      strokeLine(ctx, pL[0], pL[1], pL[0], pL[1] - doorH - 0.8, shade(wall, -0.28), 1.5);
      strokeLine(ctx, pR[0], pR[1], pR[0], pR[1] - doorH - 0.8, shade(wall, -0.28), 1.5);
    } else if (variant === 2) {
      // حصار چوبی کوتاه جلوی حیاط
      for (let i = 0; i < 6; i++) {
        const q = lerpPt([cx - g.rx * 0.9, cy + g.ry * 0.95], [cx + g.rx * 0.1, cy + g.ry * 0.95 + g.ry * 0.0], i / 5);
        strokeLine(ctx, q[0], q[1], q[0], q[1] - 7, '#b99770', 1.3);
      }
      strokeLine(ctx, cx - g.rx * 0.9, cy + g.ry * 0.95 - 4.4, cx + g.rx * 0.1, cy + g.ry * 0.95 - 4.4, '#a5825d', 1.1);
      fillCircle(ctx, cx - g.rx * 0.62, cy + g.ry * 0.9 - 8.4, 3.2, '#4e9a63');
      fillCircle(ctx, cx - g.rx * 0.56, cy + g.ry * 0.9 - 10.4, 2.1, '#6cb97e');
    } else if (variant === 3) {
      // درخت کوچک حیاط گوشه‌ی خانه
      const tx = cx + g.rx * 0.92, ty = cy + g.ry * 0.78;
      strokeLine(ctx, tx, ty, tx, ty - 11, '#8a6748', 2.2);
      fillCircle(ctx, tx, ty - 16, 6.4, '#4f9b66');
      fillCircle(ctx, tx - 4.2, ty - 14, 4.4, '#66b27c');
      fillCircle(ctx, tx + 3.8, ty - 18.4, 4.0, '#5da974');
    }
    // دودکش پشت بام (جای متغیر)
    const chPal = { left: '#b86a50', right: '#95513d', top: '#d48b6e' };
    const chX = variant === 2 ? -g.rx * 0.4 : g.rx * 0.42;
    if (variant !== 3 || lvl === 2) prism(ctx, cx + chX, cy - h - 3, 0.078, 12 + lvl * 1.5, chPal, { edge: false, highlight: false });
    // سقف: شیب‌دار یا شیروانی بلندتر بسته به مدل
    const roofH = lvl === 1 ? (variant === 3 ? 18 : (variant === 2 ? 26 : 22)) : (variant === 3 ? 17.5 : (variant === 1 ? 24 : 20.5));
    const apex = pyramidRoof(ctx, g, roofH, roof, { overhang: lvl === 1 ? 3.1 : (variant === 3 ? 2.6 : 3.3) });
    if (variant !== 3) {
      // پنجره‌ی شیروانی کوچک (در مدل‌های شیروانی‌دار)
      const dwx = variant === 1 ? -g.rx * 0.22 : 0;
      const dwy = apex[1] + roofH * 0.5;
      fillCircle(ctx, apex[0] + dwx, dwy, 2.6, shade(roof, -0.25));
      fillCircle(ctx, apex[0] + dwx, dwy, 1.6, '#8fb9c8');
    } else {
      // مدل مدرن: پنل خورشیدی روی شیب بام
      const sx = apex[0] + g.rx * 0.3, sy = apex[1] + roofH * 0.62;
      poly(ctx, [[sx - 6, sy + 1.4], [sx + 4, sy - 2.4], [sx + 6.4, sy + 1.8], [sx - 3.6, sy + 5.6]], '#3d6e8c', 'rgba(230,240,244,.8)', 0.7);
      strokeLine(ctx, sx - 1, sy - 0.4, sx + 1.6, sy + 3.8, 'rgba(231,238,240,.5)', 0.6);
    }
    // تاج دودکش
    if (variant !== 3 || lvl === 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(60,40,32,.35)';
      ctx.beginPath();
      ctx.ellipse(cx + chX, cy - h - 15 - lvl * 1.5, 4.4, 2.1, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // پشت‌بام آپارتمان
    drawApartmentRoof(ctx, g, cx, cy, h, wall, accent, s);
    // بالکن‌ها
    drawBalcony(ctx, LA, g.S, 0.09, 0.9, 26.2, [-4.6, 3.2], shade(wall, 0.12), accent);
    drawBalcony(ctx, LA, g.S, 0.09, 0.9, 44.3, [-4.6, 3.2], shade(wall, 0.12), accent);
    // گلدان‌های بالکن
    drawBalconyPlants(ctx, LA, g.S, [-4.6, 3.2], 28.0);
    drawBalconyPlants(ctx, LA, g.S, [-4.6, 3.2], 46.1);
    // چراغ بالای در
    fillCircle(ctx, A[0] + (B[0] - A[0]) * 0.29, A[1] + (B[1] - A[1]) * 0.29 - 18.2, 1.5, '#ffe6a4');
  }
}

/* پنجره‌های خانه؛ هم در حالت روز و هم برای نورپردازی شب */
function drawHousePanes(ctx, cx, cy, lvl, f, h, lit, accent, roof, frame, seed = 1) {
  const p = cellWorld(0, 0); // فقط برای هم‌شکلی امضا
  void p;
  // مختصات پایه‌ی دیوارها بدون نیاز به شیء منشور
  const rx = f * TW, ry = f * TH;
  // مرکز کاشی در مختصات واقعی ورودی است
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
  const A = S, B = E, LA = W;
  const fill = lit ? '#ffc664' : '#98c4d5';
  const fr = lit ? 'rgba(96,60,28,.62)' : frame;
  // در شب همه‌ی پنجره‌ها روشن نیستند؛ هر خانه الگوی نورپردازی خودش را دارد:
  // بعضی خانه‌ها کاملاً خاموش‌اند و بعضی فقط یکی دو پنجره‌ی روشن دارند.
  const sn = ((seed >>> 0) % 9973) + 1;
  const awake = hash2(sn, 5, 29) < 0.72;
  const on = i => !lit || (i === 0 ? awake : awake && hash2(sn, i * 7 + 3, 31) < 0.36);

  if (lvl === 1) {
    if (on(0)) pane(ctx, LA, S, 0.26, 0.68, 8, 18, lit, { fill, frame: fr });
    if (on(1)) pane(ctx, S, E, 0.6, 0.86, 8, 18, lit, { fill, frame: fr });
    if (!lit) {
      // جعبه‌ی گل زیر پنجره
      wallQuad(ctx, LA, S, 0.23, 0.71, 4.5, 6.9, '#5b8e56', 'rgba(35,65,35,.3)', 0.8);
      const cols = ['#ffd0da', '#ffe08a', '#ffffff', '#f5a3b8'];
      for (let i = 0; i < 4; i++) {
        const q = lerpPt(LA, S, 0.29 + i * 0.115);
        fillCircle(ctx, q[0], q[1] - 7.5, 1.45, cols[(i + (lvl * 2)) % cols.length]);
      }
    }
  } else if (lvl === 2) {
    if (on(0)) pane(ctx, LA, S, 0.25, 0.67, 8, 17, lit, { fill, frame: fr });
    if (on(1)) pane(ctx, LA, S, 0.25, 0.67, 25, 34, lit, { fill, frame: fr });
    if (on(2)) pane(ctx, S, E, 0.58, 0.86, 8, 17, lit, { fill, frame: fr });
    if (on(3)) pane(ctx, S, E, 0.27, 0.82, 25, 34, lit, { fill, frame: fr });
    if (!lit) {
      wallQuad(ctx, LA, S, 0.22, 0.7, 4.5, 6.8, '#5b8e56', 'rgba(35,65,35,.3)', 0.8);
      for (let i = 0; i < 4; i++) {
        const q = lerpPt(LA, S, 0.28 + i * 0.12);
        fillCircle(ctx, q[0], q[1] - 7.4, 1.4, ['#ffd0da', '#ffe08a', '#ffffff', '#f5a3b8'][i]);
      }
      // سایبان کوچک بالای در
      wallQuad(ctx, S, E, 0.11, 0.5, 16.8, 18.8, roof, 'rgba(40,25,18,.25)', 0.9);
    }
  } else {
    const rows = [[10, 19], [28, 37], [46, 55]];
    const cols = [[0.16, 0.40], [0.60, 0.84]];
    let wi = 0;
    for (const [h0, h1] of rows) {
      for (const [t0, t1] of cols) {
        if (on(wi)) pane(ctx, LA, S, t0, t1, h0, h1, lit, { fill, frame: fr, lw: 1.15 });
        wi++;
      }
      if (on(wi)) pane(ctx, S, E, 0.60, 0.84, h0, h1, lit, { fill, frame: fr, lw: 1.15 });
      wi++;
    }
    if (!lit) {
      // تزئین بالای کادر پنجره‌ها با لهجه‌ی رنگی
      for (const [h0, h1] of rows) {
        wallQuad(ctx, LA, S, 0.14, 0.42, h1 + 1.2, h1 + 2.1, accent, null, 0);
        wallQuad(ctx, LA, S, 0.58, 0.86, h1 + 1.2, h1 + 2.1, accent, null, 0);
        wallQuad(ctx, S, E, 0.58, 0.86, h1 + 1.2, h1 + 2.1, accent, 'rgba(0,0,0,.12)', 0);
      }
    }
  }
}

function drawBalcony(ctx, A, B, t0, t1, lift, out, slabColor, railColor) {
  const p0 = lerpPt(A, B, t0), p1 = lerpPt(A, B, t1);
  const q0 = [p0[0] + out[0], p0[1] + out[1]];
  const q1 = [p1[0] + out[0], p1[1] + out[1]];
  // کف بالکن
  poly(ctx, [[p0[0], p0[1] - lift], [p1[0], p1[1] - lift], [q1[0], q1[1] - lift], [q0[0], q0[1] - lift]], slabColor, 'rgba(45,35,25,.25)', 0.9);
  // لبه‌ی ضخیم
  poly(ctx, [[q0[0], q0[1] - lift], [q1[0], q1[1] - lift], [q1[0], q1[1] - lift + 3.2], [q0[0], q0[1] - lift + 3.2]], shade(slabColor, -0.24));
  poly(ctx, [[p0[0], p0[1] - lift], [q0[0], q0[1] - lift], [q0[0], q0[1] - lift + 3.2], [p0[0], p0[1] - lift + 3.2]], shade(slabColor, -0.16));
  // نرده
  const railH = 8;
  strokeLine(ctx, q0[0], q0[1] - lift - railH, q1[0], q1[1] - lift - railH, railColor, 1.6);
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const q = [q0[0] + (q1[0] - q0[0]) * t, q0[1] + (q1[1] - q0[1]) * t];
    strokeLine(ctx, q[0], q[1] - lift, q[0], q[1] - lift - railH, rgba(railColor, 0.88), 1.15);
  }
  strokeLine(ctx, p0[0], p0[1] - lift, q0[0], q0[1] - lift, railColor, 1.2);
  strokeLine(ctx, p1[0], p1[1] - lift, q1[0], q1[1] - lift, railColor, 1.2);
}

function drawBalconyPlants(ctx, A, B, out, lift) {
  const t = 0.2;
  const q = lerpPt(A, B, t);
  const x = q[0] + out[0] * 0.6, y = q[1] + out[1] * 0.6 - lift;
  fillCircle(ctx, x, y - 3, 2.6, '#4d9a64');
  fillCircle(ctx, x - 2.2, y - 4.6, 1.9, '#6bb77d');
  fillCircle(ctx, x + 2, y - 4.2, 1.7, '#5aa870');
  fillCircle(ctx, x, y - 5.8, 1.2, '#ffd0da');
}

function drawApartmentRoof(ctx, g, cx, cy, h, wall, accent, seed) {
  const topY = cy - h;
  const rx = g.rx, ry = g.ry;
  // جان‌پناه رنگی دور بام
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, topY - ry + 1.2);
  ctx.lineTo(cx + rx - 1.4, topY);
  ctx.lineTo(cx, topY + ry - 1.2);
  ctx.lineTo(cx - rx + 1.4, topY);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // کف بام
  poly(ctx, [[cx, topY - ry * 0.78], [cx + rx * 0.78, topY], [cx, topY + ry * 0.78], [cx - rx * 0.78, topY]], shade(wall, 0.16), 'rgba(255,255,255,.35)', 0.8);

  // پنل خورشیدی
  const sx = cx - rx * 0.34, sy = topY - 0.5;
  poly(ctx, [[sx - 8.5, sy - 2.6], [sx + 3.6, sy + 1.5], [sx + 3.6, sy + 7.2], [sx - 8.5, sy + 3.1]], '#3d6e8c', '#e7eef0', 0.9);
  strokeLine(ctx, sx - 4.5, sy - 1.1, sx - 4.5, sy + 4.7, 'rgba(231,238,240,.5)', 0.7);
  strokeLine(ctx, sx - 0.5, sy + 0.3, sx - 0.5, sy + 6, 'rgba(231,238,240,.5)', 0.7);
  strokeLine(ctx, sx - 8.5, sy + 0.1, sx + 3.6, sy + 4.4, 'rgba(231,238,240,.45)', 0.65);
  strokeLine(ctx, sx - 8.5, sy + 1.6, sx + 3.6, sy + 5.9, 'rgba(231,238,240,.45)', 0.65);

  // مخزن آب کوچک بام
  const tankPal = { light: '#d4dde0', mid: '#a9bbc2', dark: '#758b95', top: '#dfe8ea', rim: '#778d96' };
  cylinder(ctx, cx + rx * 0.38, topY + 1.5, 5.2, 2.4, 5.2, 2.4, 8.5, tankPal);
  strokeLine(ctx, cx + rx * 0.38 - 5.2, topY - 3.5, cx + rx * 0.38 - 5.2, topY + 2, 'rgba(60,80,90,.35)', 0.9);
  strokeLine(ctx, cx + rx * 0.38 + 5.2, topY - 3.5, cx + rx * 0.38 + 5.2, topY + 2, 'rgba(60,80,90,.35)', 0.9);

  // گلدان‌های بام
  const px = cx + rx * 0.05, py = topY + 3.6;
  poly(ctx, [[px - 3, py - 2.4], [px + 3, py - 2.4], [px + 2.2, py + 1.8], [px - 2.2, py + 1.8]], '#c67a5a', 'rgba(60,35,25,.2)', 0.7);
  fillCircle(ctx, px, py - 4.8, 3.4, '#4d9a64');
  fillCircle(ctx, px - 2.2, py - 6.2, 2.1, '#6bb77d');
  fillCircle(ctx, px + 2.2, py - 6, 1.9, '#ffd0da');
  fillCircle(ctx, px - 0.6, py - 8.2, 1.6, '#ffdf8c');
}
