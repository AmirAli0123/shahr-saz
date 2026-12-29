'use strict';

/* ============================================================
   ساختمان‌ها: مدرسه
   ============================================================ */
function schoolSpec(b) {
  const f = 0.38, h = 28, roofH = 15;
  const s = (b.seed >>> 0) || 1;
  const walls = ['#f2ddb2', '#f4e2ba', '#eed7aa', '#f0dcb5'];
  const roofs = ['#c75b47', '#bc5440', '#3f8a83', '#c9604b'];
  const doors = ['#37766f', '#3e6f8e', '#8a5b3c'];
  return {
    f, h, roofH,
    towerF: 0.105, towerH: 20, towerRoofH: 11.5,
    wall: walls[s % walls.length],
    roof: roofs[(s >>> 3) % roofs.length],
    door: doors[(s >>> 6) % doors.length],
    frame: '#6b4e37'
  };
}

function drawSchoolPanes(ctx, cx, cy, sp, lit, seed = 1) {
  const rx = sp.f * TW, ry = sp.f * TH;
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
  const fill = lit ? '#ffc96a' : '#9ac6d6';
  const fr = lit ? 'rgba(96,60,28,.62)' : sp.frame;
  const sn = ((seed >>> 0) % 9973) + 1;
  let wi = 0;
  // در شب حدود دوسوم پنجره‌های مدرسه روشن‌اند.
  const on = () => !lit || hash2(sn, wi * 9 + 5, 59) < 0.66;
  const cols = [[0.065, 0.185], [0.235, 0.355], [0.645, 0.765], [0.815, 0.935]];
  for (const [t0, t1] of cols) {
    for (const [h0, h1] of [[8, 14.5], [19.4, 25]]) {
      if (on()) pane(ctx, W, S, t0, t1, h0, h1, lit, { fill, frame: fr, lw: 1.05 });
      wi++;
    }
  }
  const rcols = [[0.06, 0.18], [0.23, 0.35], [0.40, 0.52], [0.57, 0.69], [0.74, 0.86]];
  for (const [t0, t1] of rcols) {
    for (const [h0, h1] of [[8, 14.5], [19.4, 25]]) {
      if (on()) pane(ctx, S, E, t0, t1, h0, h1, lit, { fill, frame: fr, lw: 1.05 });
      wi++;
    }
  }
  // پنجره‌های برج ساعت
  const tf = sp.towerF, trx = tf * TW, try_ = tf * TH;
  const baseY = cy - sp.h - 10.2;
  const TW_ = [cx - trx, baseY], TS_ = [cx, baseY + try_], TE_ = [cx + trx, baseY];
  const top = baseY - sp.towerH;
  const tPaneFill = lit ? '#ffc96a' : '#8fbfd2';
  const qs = [[0.22, 0.78]];
  // پنجره‌های عمودی برج (مستقیم روی دو وجه)
  for (const [A, B] of [[TW_, TS_], [TS_, TE_]]) {
    const p0 = lerpPt(A, B, qs[0][0]), p1 = lerpPt(A, B, qs[0][1]);
    if (lit) {
      ctx.fillStyle = tPaneFill;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1] - top + 2);
      ctx.lineTo(p1[0], p1[1] - top + 2);
      ctx.lineTo(p1[0], p1[1] - top + 8.5);
      ctx.lineTo(p0[0], p0[1] - top + 8.5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawSchoolClock(ctx, cx, cy, sp, lit) {
  const rx = sp.f * TW, ry = sp.f * TH;
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy];
  const p = lerpPt(W, S, 0.5);
  const px = p[0], py = p[1] - 22.7;
  if (lit) {
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, TAU);
    ctx.fillStyle = 'rgba(255,232,168,.95)';
    ctx.fill();
    return;
  }
  fillCircle(ctx, px, py, 4.5, '#f7ecd2');
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = sp.roof;
  ctx.beginPath(); ctx.arc(px, py, 4.5, 0, TAU); ctx.stroke();
  strokeLine(ctx, px, py, px, py - 3, '#4c4037', 1.15);
  strokeLine(ctx, px, py, px + 2.3, py + 1, '#4c4037', 1.05);
  fillCircle(ctx, px, py, 0.8, '#4c4037');
  // ساعت روی وجه راست
  const p2 = lerpPt(S, E, 0.49);
  const qx = p2[0], qy = p2[1] - 22.7;
  fillCircle(ctx, qx, qy, 4.5, '#e9dcc0');
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = shade(sp.roof, -0.08);
  ctx.beginPath(); ctx.arc(qx, qy, 4.5, 0, TAU); ctx.stroke();
  strokeLine(ctx, qx, qy, qx, qy - 3, '#4c4037', 1.1);
  strokeLine(ctx, qx, qy, qx + 2.1, qy + 1.1, '#4c4037', 1);
  fillCircle(ctx, qx, qy, 0.8, '#4c4037');
}

function drawSchoolShrub(ctx, x, y, sc, seed) {
  const s = seed >>> 0;
  fillEllipse(ctx, x + 1.5, y + 1.5, 6 * sc, 2.8 * sc, 'rgba(20,45,28,.2)');
  strokeLine(ctx, x, y, x, y - 9 * sc, '#75543a', 2.2 * sc);
  fillCircle(ctx, x, y - 12 * sc, 6.2 * sc, '#3f8c5b');
  fillCircle(ctx, x - 3.6 * sc, y - 10 * sc, 4.4 * sc, '#4f9e68');
  fillCircle(ctx, x + 3.8 * sc, y - 10.2 * sc, 4.2 * sc, '#59aa73');
  fillCircle(ctx, x - 1.5 * sc, y - 14.4 * sc, 3.6 * sc, '#6cbb81');
  if ((s & 1) === 0) {
    fillCircle(ctx, x + 2 * sc, y - 15 * sc, 1.15 * sc, '#ffe2ea');
    fillCircle(ctx, x - 3 * sc, y - 11.8 * sc, 1 * sc, '#fff3c6');
  }
}

function drawSchool(ctx, b, cx, cy, opts = {}) {
  const lit = !!opts.lightsOnly;
  const sp = schoolSpec(b);
  const f = sp.f, h = sp.h, rx = f * TW, ry = f * TH;
  const wall = sp.wall;
  const pal = { left: wall, right: shade(wall, -0.14), top: shade(wall, 0.08) };

  if (lit) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,188,82,.6)';
    ctx.shadowBlur = 6;
    drawSchoolPanes(ctx, cx, cy, sp, true, b.seed);
    ctx.restore();
    drawSchoolClock(ctx, cx, cy, sp, true);
    // چراغ بالای در
    fillCircle(ctx, cx + rx * 0.13, cy + ry * 0.87 - 21, 2.4, '#ffe7a6');
    return;
  }

  drawShadow(ctx, cx, cy, f, 0.23, 6, 4);
  drawFootprint(ctx, cx, cy, f + 0.045, '#e7dbc2');
  const g = prism(ctx, cx, cy, f, h, pal);
  const W = g.W, S = g.S, E = g.E;

  // قرنیز و کمربند میانی
  wallQuad(ctx, W, S, 0, 1, 0, 3.2, shade(wall, -0.13), null, 0);
  wallQuad(ctx, S, E, 0, 1, 0, 3.2, shade(wall, -0.22), null, 0);
  wallQuad(ctx, W, S, 0, 1, 16.6, 18.0, sp.roof, 'rgba(45,28,20,.2)', 0.7);
  wallQuad(ctx, S, E, 0, 1, 16.6, 18.0, shade(sp.roof, -0.12), 'rgba(45,28,20,.2)', 0.7);
  wallQuad(ctx, W, S, 0, 1, h - 1.9, h, shade(wall, 0.16), 'rgba(60,40,25,.18)', 0.8);
  wallQuad(ctx, S, E, 0, 1, h - 1.9, h, shade(wall, -0.03), 'rgba(60,40,25,.18)', 0.8);

  drawSchoolPanes(ctx, cx, cy, sp, false);

  // ورودی اصلی
  const d0 = 0.405, d1 = 0.595, dh = 17.6;
  wallQuad(ctx, W, S, d0 - 0.045, d1 + 0.045, 0, dh + 2.4, shade(wall, 0.18), 'rgba(55,38,25,.28)', 0.95);
  wallQuad(ctx, W, S, d0 - 0.02, d1 + 0.02, dh + 2.2, dh + 3.1, sp.roof, 'rgba(40,25,18,.25)', 0.8);
  wallQuad(ctx, W, S, d0, d1, 0, dh, sp.door, shade(sp.door, -0.3), 1.05);
  // لنگه‌های در و شیشه‌ی بالای آن
  const dm = (d0 + d1) / 2;
  strokeLine(ctx, cx - rx + 2 * rx * dm, cy + 2 * ry * dm, cx - rx + 2 * rx * dm, cy + 2 * ry * dm - dh, 'rgba(25,35,32,.45)', 1.1);
  wallQuad(ctx, W, S, d0 + 0.02, dm - 0.01, dh * 0.48, dh * 0.8, 'rgba(255,224,150,.72)', 'rgba(45,35,25,.45)', 0.8);
  wallQuad(ctx, W, S, dm + 0.01, d1 - 0.02, dh * 0.48, dh * 0.8, 'rgba(255,224,150,.72)', 'rgba(45,35,25,.45)', 0.8);
  for (const t of [dm - 0.035, dm + 0.035]) {
    const q = lerpPt(W, S, t);
    fillCircle(ctx, q[0], q[1] - dh * 0.44, 1.05, '#f3d07c');
  }
  // پله‌ها
  const sA = lerpPt(W, S, d0 - 0.085), sB = lerpPt(W, S, d1 + 0.085);
  poly(ctx, [[sA[0], sA[1] + 0.5], [sB[0], sB[1] + 0.5], [sB[0] + 3.2, sB[1] + 3.6], [sA[0] + 3.2, sA[1] + 3.6]], '#e7dac1', 'rgba(50,38,28,.22)', 0.85);
  poly(ctx, [[sA[0] + 3.2, sA[1] + 3.6], [sB[0] + 3.2, sB[1] + 3.6], [sB[0] + 5.4, sB[1] + 5.3], [sA[0] + 5.4, sA[1] + 5.3]], '#d9cbb2', 'rgba(50,38,28,.18)', 0.8);
  // چراغ بالای در
  fillCircle(ctx, cx + (S[0] - W[0]) * dm + (S[0] - W[0]) * 0.02, W[1] + (S[1] - W[1]) * dm - dh - 4.2, 2.1, '#ffe19a');

  // سقف شیب‌دار
  const roofG = { Wt: g.Wt, St: g.St, Et: g.Et, cx, cy, h, rx, ry };
  pyramidRoof(ctx, roofG, sp.roofH, sp.roof, { overhang: 3.4 });

  // برج ساعت وسط بام
  const towerBaseY = cy - h - 10.2;
  const tPal = { left: shade(wall, 0.06), right: shade(wall, -0.09), top: shade(wall, 0.14) };
  const tg = prism(ctx, cx, towerBaseY, sp.towerF, sp.towerH, tPal, { highlight: false });
  // پنجره‌های نورگیر برج
  const tPanFill = '#8fbfd2', tFrame = sp.frame;
  pane(ctx, tg.W, tg.S, 0.2, 0.8, 2.2, 8.6, false, { fill: tPanFill, frame: tFrame, lw: 0.9 });
  pane(ctx, tg.S, tg.E, 0.2, 0.8, 2.2, 8.6, false, { fill: tPanFill, frame: tFrame, lw: 0.9 });
  wallQuad(ctx, tg.W, tg.S, 0, 1, 11.4, 12.4, sp.roof, null, 0);
  wallQuad(ctx, tg.S, tg.E, 0, 1, 11.4, 12.4, shade(sp.roof, -0.12), null, 0);
  // سقف برج
  const tRoofApex = pyramidRoof(ctx, { Wt: tg.Wt, St: tg.St, Et: tg.Et, cx, cy: towerBaseY, h: sp.towerH, rx: tg.rx, ry: tg.ry }, sp.towerRoofH, sp.roof, { overhang: 2.2 });
  // میل و پرچم
  strokeLine(ctx, tRoofApex[0], tRoofApex[1], tRoofApex[0], tRoofApex[1] - 15.5, '#7b6a55', 1.5);
  fillCircle(ctx, tRoofApex[0], tRoofApex[1] - 16.4, 1.8, '#f0b648');
  const wave = Math.sin(View.time * 3.2 + (b.seed || 0)) * 1.2;
  poly(ctx, [[tRoofApex[0], tRoofApex[1] - 15], [tRoofApex[0] + 13.5, tRoofApex[1] - 12.4 + wave], [tRoofApex[0], tRoofApex[1] - 8.3]], '#e2644d', 'rgba(80,35,25,.25)', 0.8);
  poly(ctx, [[tRoofApex[0], tRoofApex[1] - 15], [tRoofApex[0] + 13.5, tRoofApex[1] - 12.4 + wave], [tRoofApex[0] + 0.5, tRoofApex[1] - 12.2 + wave * 0.5]], 'rgba(255,255,255,.55)');

  // ساعت‌ها
  drawSchoolClock(ctx, cx, cy, sp, false);

  // بوته‌های تزئینی دو طرف
  drawSchoolShrub(ctx, cx - rx + 5, cy + ry * 0.62, 0.58, b.seed || 1);
  drawSchoolShrub(ctx, cx + rx - 4, cy + ry * 0.48, 0.6, (b.seed || 1) + 3);
}
