'use strict';

/* ============================================================
   زمین، آب، جاده و درخت‌ها
   ============================================================ */
const GRASS_COLORS = ['#8cc77d', '#86c177', '#92ca82', '#81bb72'];
const WATER_COLORS = ['#4f9fc4', '#4999be', '#54a6ca', '#4694b9'];

function tileDiamond(cx, cy, s = 1) {
  return [[cx, cy - HH * s], [cx + HW * s, cy], [cx, cy + HH * s], [cx - HW * s, cy]];
}

function drawBaseDiamond(ctx) {
  const rx = N * HW, ry = N * HH;
  const offset = 16;
  const base = [[0, offset], [rx, ry + offset], [0, N * TH + offset], [-rx, ry + offset]];

  ctx.save();
  ctx.shadowColor = 'rgba(16,40,31,.4)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 24;
  poly(ctx, base, '#574737');
  ctx.restore();

  // لایه‌ی خاک زیرین
  poly(ctx, [[-rx, ry + offset], [0, N * TH + offset], [0, N * TH + offset + 9], [-rx + 6, ry + offset + 3]], '#4b3d30');
  poly(ctx, [[rx, ry + offset], [0, N * TH + offset], [0, N * TH + offset + 9], [rx - 6, ry + offset + 3]], '#3f342a');
  poly(ctx, base, '#5b4a3a', 'rgba(36,28,22,.25)', 1.2);

  // هاله‌ی روشن دور نقشه
  const g = ctx.createLinearGradient(-rx, ry, rx, ry + N * TH);
  g.addColorStop(0, 'rgba(255,255,255,.10)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,.12)');
  poly(ctx, base, g);
}

function drawTileGround(ctx, x, y, t, time) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  if (t.water) {
    drawWaterTile(ctx, x, y, t, cx, cy, time);
    return;
  }

  const col = GRASS_COLORS[t.variant & 3];
  const dia = tileDiamond(cx, cy);
  poly(ctx, dia, col);

  // لایه‌های نوری ملایم برای حجم‌دار شدن چمن
  poly(ctx, [[cx, cy - HH], [cx, cy], [cx - HW, cy]], 'rgba(255,255,255,.055)');
  poly(ctx, [[cx, cy], [cx + HW, cy], [cx, cy + HH]], 'rgba(20,55,30,.045)');

  // خطوط محو شبکه
  strokeLine(ctx, cx, cy - HH, cx - HW, cy, 'rgba(255,255,255,.13)', 0.9);
  strokeLine(ctx, cx, cy - HH, cx + HW, cy, 'rgba(255,255,255,.08)', 0.9);
  strokeLine(ctx, cx - HW, cy, cx, cy + HH, 'rgba(25,65,40,.10)', 0.9);
  strokeLine(ctx, cx + HW, cy, cx, cy + HH, 'rgba(25,65,40,.10)', 0.9);

  // علف‌ها و گل‌های کوچک
  if (!t.b && !t.tree) {
    const r = hash2(x, y, 37);
    if (r < 0.64) {
      const fx = cx + (hash2(x, y, 51) - 0.5) * HW * 0.95;
      const fy = cy + (hash2(x, y, 67) - 0.5) * HH * 1.05;
      if (r < 0.19) {
        const cols = ['#fff3c2', '#ffd3de', '#f7b3c7', '#fff8e8'];
        const fc = cols[Math.floor(hash2(x, y, 73) * cols.length)];
        fillCircle(ctx, fx, fy, 1.5, fc);
        fillCircle(ctx, fx + 3.1, fy + 1.3, 1.15, fc);
        fillCircle(ctx, fx - 2.4, fy + 2.1, 1.05, fc);
        fillCircle(ctx, fx + 0.9, fy + 2.9, 1, fc);
        fillCircle(ctx, fx + 0.6, fy + 1.2, 1.3, '#f5b540');
      } else {
        strokeLine(ctx, fx - 2, fy + 2.2, fx - 0.3, fy - 2.8, 'rgba(47,103,57,.4)', 1.05);
        strokeLine(ctx, fx + 1, fy + 3, fx + 3, fy - 1.8, 'rgba(47,103,57,.33)', 1);
        if (r > 0.42) strokeLine(ctx, fx + 4.2, fy + 2.8, fx + 4.8, fy + 0.2, 'rgba(47,103,57,.28)', 0.95);
      }
    }
  }
}

function drawWaterTile(ctx, x, y, t, cx, cy, time) {
  const dia = tileDiamond(cx, cy);
  const base = WATER_COLORS[t.variant & 3];
  poly(ctx, dia, base);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dia[0][0], dia[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(dia[i][0], dia[i][1]);
  ctx.closePath();
  ctx.clip();

  // لایه‌ی روشن بالا
  poly(ctx, [[cx, cy - HH], [cx + HW, cy], [cx, cy], [cx - HW, cy]], 'rgba(255,255,255,.07)');

  // موج‌های متحرک
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const yy = cy - 7 + k * 6.5;
    ctx.beginPath();
    for (let j = 0; j <= 7; j++) {
      const px = cx - HW + (j / 7) * TW;
      const py = yy + Math.sin(time * 1.15 + x * 0.8 + y * 0.55 + j * 0.85 + k * 1.8) * 1.9;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = k === 1 ? 'rgba(255,255,255,.27)' : 'rgba(255,255,255,.17)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // برق برق آب
  for (let j = 0; j < 2; j++) {
    const h = hash2(x, y, 140 + j);
    const tw = Math.sin(time * (1.35 + j * 0.45) + h * TAU);
    if (tw > 0.45) {
      const px = cx + (hash2(x, y, 160 + j) - 0.5) * HW * 1.15;
      const py = cy + (hash2(x, y, 180 + j) - 0.5) * HH * 1.05;
      ctx.globalAlpha = ((tw - 0.45) / 0.55) * 0.75;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(px, py, 2.6, 1, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();

  // ساحل
  const grid = state.grid;
  const nbr = (dx, dy) => {
    const nx = x + dx, ny = y + dy;
    if (!inMap(nx, ny)) return null;
    return grid[idx(nx, ny)];
  };
  const east = nbr(1, 0), west = nbr(-1, 0), south = nbr(0, 1), north = nbr(0, -1);
  ctx.lineCap = 'round';
  if (!east || !east.water) strokeLine(ctx, cx + HW, cy, cx, cy + HH, 'rgba(241,246,231,.88)', 2.3);
  if (!west || !west.water) strokeLine(ctx, cx, cy - HH, cx - HW, cy, 'rgba(241,246,231,.88)', 2.3);
  if (!south || !south.water) strokeLine(ctx, cx - HW, cy, cx, cy + HH, 'rgba(241,246,231,.88)', 2.3);
  if (!north || !north.water) strokeLine(ctx, cx, cy - HH, cx + HW, cy, 'rgba(241,246,231,.88)', 2.3);
  if (east && !east.water) strokeLine(ctx, cx + HW - 2.6, cy + 1.3, cx - 1.3, cy + HH - 1.3, 'rgba(183,236,247,.42)', 1.1);
  if (south && !south.water) strokeLine(ctx, cx - HW + 2.6, cy + 1.3, cx + 1.3, cy + HH - 1.3, 'rgba(183,236,247,.42)', 1.1);
}

/* ---------- جاده، بلوار و میدان ---------- */
/* دو سر لبه‌ی کاشی که بازوی جهت (dx,dy) به آن وصل می‌شود */
function armEdgePair(dir, T, R, B, L) {
  const dx = dir[0], dy = dir[1];
  if (dx === 1) return [R, B];
  if (dx === -1) return [T, L];
  if (dy === 1) return [B, L];
  return [T, R];
}

/* ---------- مختصات کاشی (u,v در بازه‌ی ±۰٫۵) برای کشیدن آسفالت یکسره ----------
   در این مختصات هر کاشی مربع است و لبه‌ی +u همسایه‌ی +x و لبه‌ی +v همسایه‌ی +y است.
   نوار آسفالتِ هر بازو تا وسط لبه‌ی کاشی می‌رود؛ پس دو کاشی همسایه دقیقاً بی‌درز به هم می‌چسبند. */
function roadUV(cx, cy, u, v) {
  return [cx + (u - v) * HW, cy + (u + v) * HH];
}
function roadRect(ctx, cx, cy, u0, v0, u1, v1, fill) {
  poly(ctx, [roadUV(cx, cy, u0, v0), roadUV(cx, cy, u1, v0), roadUV(cx, cy, u1, v1), roadUV(cx, cy, u0, v1)], fill);
}
function roadStripRect(ctx, cx, cy, dir, half, fill) {
  const dx = dir[0], dy = dir[1];
  if (dx === 1) roadRect(ctx, cx, cy, 0, -half, 0.5, half, fill);
  else if (dx === -1) roadRect(ctx, cx, cy, -0.5, -half, 0, half, fill);
  else if (dy === 1) roadRect(ctx, cx, cy, -half, 0, half, 0.5, fill);
  else roadRect(ctx, cx, cy, -half, -0.5, half, 0, fill);
}
/* جدول دور آسفالت (کمی پهن‌تر) و سپس خود آسفالت در مرکز و بازوها */
function roadSurface(ctx, cx, cy, dirs, half, curbW, curbCol, fill) {
  for (const d of dirs) roadStripRect(ctx, cx, cy, d, half + curbW, curbCol);
  roadRect(ctx, cx, cy, -half - curbW, -half - curbW, half + curbW, half + curbW, curbCol);
  for (const d of dirs) roadStripRect(ctx, cx, cy, d, half, fill);
  roadRect(ctx, cx, cy, -half, -half, half, half, fill);
}
/* روشنایی ملایم نیمه‌ی بالایی آسفالت مرکز */
function roadTopHighlight(ctx, cx, cy, half, col) {
  poly(ctx, [roadUV(cx, cy, -half, -half), roadUV(cx, cy, half, -half), roadUV(cx, cy, half, 0), roadUV(cx, cy, -half, 0)], col);
}
/* کاشی بدون اتصال (پیش‌نمایش یا جاده‌ی تنها): مربع آسفالت ساده */
function roadIsolated(ctx, cx, cy, s, fill) {
  poly(ctx, tileDiamond(cx, cy, s), fill);
  const h = s * 0.56;
  poly(ctx, [roadUV(cx, cy, -h, -h), roadUV(cx, cy, h, -h), roadUV(cx, cy, h, 0), roadUV(cx, cy, -h, 0)], 'rgba(255,255,255,.055)');
}

function drawRoadShape(ctx, x, y, dirs, type = 'road') {
  if (type === 'avenue') { drawAvenueShape(ctx, x, y, dirs); return; }
  if (type === 'roundabout') { drawRoundaboutShape(ctx, x, y, dirs); return; }
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];

  // پیاده‌رو
  poly(ctx, [T, R, B, L], '#d8d1c1', 'rgba(80,68,52,.28)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.55)', 1);
  strokeLine(ctx, T[0], T[1], R[0], R[1], 'rgba(255,255,255,.35)', 0.9);

  if (!dirs || !dirs.length) {
    roadIsolated(ctx, cx, cy, 0.72, '#454b53');
    return;
  }

  // آسفالت و جدول: نوارهای یکسره با کاشی‌های همسایه
  const W = 0.35;
  roadSurface(ctx, cx, cy, dirs, W, 0.035, '#c9c1ae', '#454b53');
  roadTopHighlight(ctx, cx, cy, W, 'rgba(255,255,255,.055)');

  // خط‌کشی وسط خیابان در هر بازو
  for (const [dx, dy] of dirs) {
    const a = 0.24, b = 0.72;
    let p0, p1;
    if (dx === 1) { p0 = roadUV(cx, cy, a, 0); p1 = roadUV(cx, cy, b, 0); }
    else if (dx === -1) { p0 = roadUV(cx, cy, -b, 0); p1 = roadUV(cx, cy, -a, 0); }
    else if (dy === 1) { p0 = roadUV(cx, cy, 0, a); p1 = roadUV(cx, cy, 0, b); }
    else { p0 = roadUV(cx, cy, 0, -b); p1 = roadUV(cx, cy, 0, -a); }
    strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(248,224,157,.66)', 1.5, [3.4, 3.4]);
  }

  // سایه‌ی لبه‌ی پیاده‌رو
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.18)', 1.2);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.22)', 1.2);
}

const AV_W = 0.42;    // نیم‌عرض آسفالت بلوار
const AV_MED = 0.058; // نیم‌عرض نوار سبز میانی

/* بلوار: آسفالت پهن‌تر با دو خط عبوری و نوار سبز میانی */
function drawAvenueShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];

  // پیاده‌رو روشن‌تر و پهن‌تر
  poly(ctx, [T, R, B, L], '#e0d9c8', 'rgba(80,68,52,.3)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.62)', 1.1);
  strokeLine(ctx, T[0], T[1], R[0], R[1], 'rgba(255,255,255,.4)', 1);

  if (!dirs || !dirs.length) {
    roadIsolated(ctx, cx, cy, 0.78, '#3f454d');
    return;
  }

  roadSurface(ctx, cx, cy, dirs, AV_W, 0.035, '#cbc2ae', '#3f454d');
  roadTopHighlight(ctx, cx, cy, AV_W, 'rgba(255,255,255,.06)');

  const has = (dx, dy) => dirs.some(d => d[0] === dx && d[1] === dy);
  const hasX = has(1, 0) || has(-1, 0), hasY = has(0, 1) || has(0, -1);
  const straight = !(hasX && hasY); // فقط در یک راستا امتداد دارد
  const lane = (AV_W + AV_MED) / 2 + 0.012; // فاصله‌ی خط‌کشی عبوری از محور

  if (straight) {
    const alongX = hasX;
    const pos = alongX ? has(1, 0) : has(0, 1);
    const neg = alongX ? has(-1, 0) : has(0, -1);
    const a = neg ? -0.5 : -0.44, b = pos ? 0.5 : 0.44;
    const mc = AV_MED + 0.016;
    // نوار سبز میانی با جدول
    if (alongX) {
      roadRect(ctx, cx, cy, a, -mc, b, mc, '#c9c1ae');
      roadRect(ctx, cx, cy, a, -AV_MED, b, AV_MED, '#7dbb6f');
      roadRect(ctx, cx, cy, a, -AV_MED, b, -AV_MED + 0.02, 'rgba(255,255,255,.17)');
      roadRect(ctx, cx, cy, a, AV_MED - 0.02, b, AV_MED, 'rgba(30,60,40,.15)');
    } else {
      roadRect(ctx, cx, cy, -mc, a, mc, b, '#c9c1ae');
      roadRect(ctx, cx, cy, -AV_MED, a, AV_MED, b, '#7dbb6f');
      roadRect(ctx, cx, cy, -AV_MED, a, -AV_MED + 0.02, b, 'rgba(255,255,255,.17)');
      roadRect(ctx, cx, cy, AV_MED - 0.02, a, AV_MED, b, 'rgba(30,60,40,.15)');
    }
    // خط‌کشی خطوط عبوری در دو طرف نوار میانی (در امتداد بازوها)
    const segs = [];
    if (pos) segs.push([0.14, 0.36], [0.64, 0.86]);
    if (neg) segs.push([-0.36, -0.14], [-0.86, -0.64]);
    for (const side of [-1, 1]) {
      for (const [d0, d1] of segs) {
        const p0 = alongX ? roadUV(cx, cy, d0, side * lane) : roadUV(cx, cy, side * lane, d0);
        const p1 = alongX ? roadUV(cx, cy, d1, side * lane) : roadUV(cx, cy, side * lane, d1);
        strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(250,238,205,.64)', 1.25, [4, 4]);
      }
    }
    // بوته‌ها و گل‌های کوچک روی نوار سبز
    const hb = Math.floor(hash2(x, y, 451) * 3);
    const spots = [[0, 2.6, '#5aa563'], [0.27, 2.0, hb === 0 ? '#ffd3de' : '#6fb872'], [-0.27, 2.0, hb === 1 ? '#ffe9a8' : '#5aa563']];
    for (const [t, r, c] of spots) {
      if (t < a + 0.04 || t > b - 0.04) continue;
      const q = alongX ? roadUV(cx, cy, t, 0) : roadUV(cx, cy, 0, t);
      fillCircle(ctx, q[0], q[1], r, c);
      if (r > 2.4) fillCircle(ctx, q[0] - 0.8, q[1] - 0.9, 1.5, '#8ed08a');
    }
  } else {
    // تقاطع/پیچ بلوار: بدون نوار میانی؛ خطوط راهنمای عبور در هر بازو
    const armLine = (dx, dy, t0, t1, off) => {
      let p0, p1;
      if (dx === 1) { p0 = roadUV(cx, cy, t0, off); p1 = roadUV(cx, cy, t1, off); }
      else if (dx === -1) { p0 = roadUV(cx, cy, -t1, off); p1 = roadUV(cx, cy, -t0, off); }
      else if (dy === 1) { p0 = roadUV(cx, cy, off, t0); p1 = roadUV(cx, cy, off, t1); }
      else { p0 = roadUV(cx, cy, off, -t1); p1 = roadUV(cx, cy, off, -t0); }
      strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(250,238,205,.58)', 1.3, [4, 3.8]);
    };
    for (const [dx, dy] of dirs) {
      armLine(dx, dy, 0.3, 0.86, 0);
      armLine(dx, dy, 0.56, 0.9, lane);
      armLine(dx, dy, 0.56, 0.9, -lane);
    }
  }

  // سایه‌ی لبه‌ی پیاده‌رو
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.18)', 1.2);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.22)', 1.2);
}

/* شعاع‌های میدان در مختصات کاشی (بیضی ایزومتریک تا با مسیر خودروها یکی باشد) */
const RB_OUTER = 0.48, RB_ISLAND = 0.17, RB_GRASS = 0.158, RB_DASH = 0.435, RB_ARM = 0.42;
const RB_KX = Math.SQRT2 * HW, RB_KY = Math.SQRT2 * HH;

/* میدان: حلقه‌ی گردش، جزیره‌ی سبز وسط و درخت */
function drawRoundaboutShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];

  // کف پیاده‌رو
  poly(ctx, tileDiamond(cx, cy, 0.98), '#ddd6c5', 'rgba(80,68,52,.3)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.55)', 1);
  strokeLine(ctx, T[0], T[1], R[0], R[1], 'rgba(255,255,255,.35)', 0.9);

  // بازوهای اتصال (با جدول) تا لبه‌ی کاشی
  if (dirs && dirs.length) {
    for (const d of dirs) roadStripRect(ctx, cx, cy, d, RB_ARM + 0.03, '#c9c1ae');
    for (const d of dirs) roadStripRect(ctx, cx, cy, d, RB_ARM, '#40464e');
  }

  // حلقه‌ی آسفالت: بیضی هم‌راستا با صفحه‌ی ایزومتریک شهر
  fillEllipse(ctx, cx, cy, (RB_OUTER + 0.03) * RB_KX, (RB_OUTER + 0.03) * RB_KY, '#c9c1ae');
  fillEllipse(ctx, cx, cy, RB_OUTER * RB_KX, RB_OUTER * RB_KY, '#40464e');
  fillEllipse(ctx, cx - 1.6, cy - 0.9, RB_OUTER * RB_KX * 0.82, RB_OUTER * RB_KY * 0.78, 'rgba(255,255,255,.055)');
  // خط‌کشی دایره‌ای خط گردش
  ctx.save();
  ctx.strokeStyle = 'rgba(250,238,205,.62)';
  ctx.lineWidth = 1.15;
  ctx.setLineDash([3.4, 3.2]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, RB_DASH * RB_KX, RB_DASH * RB_KY, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // جزیره‌ی سبز وسط با جدول
  fillEllipse(ctx, cx, cy, (RB_ISLAND + 0.018) * RB_KX, (RB_ISLAND + 0.018) * RB_KY, '#ece5d4');
  fillEllipse(ctx, cx, cy, RB_ISLAND * RB_KX, RB_ISLAND * RB_KY, 'rgba(60,50,36,.22)');
  fillEllipse(ctx, cx, cy, RB_GRASS * RB_KX, RB_GRASS * RB_KY, '#7dbb6f');
  fillEllipse(ctx, cx - 1.4, cy - 0.7, RB_GRASS * RB_KX * 0.64, RB_GRASS * RB_KY * 0.56, 'rgba(255,255,255,.1)');
  // گل‌ها
  fillCircle(ctx, cx + 5.0, cy + 0.9, 1.05, '#ffd3de');
  fillCircle(ctx, cx - 5.0, cy + 1.0, 1.0, '#fff3c2');
  fillCircle(ctx, cx + 1.6, cy - 2.0, 0.95, '#ffd3de');
  fillCircle(ctx, cx - 1.8, cy + 2.0, 1.0, '#f7b3c7');
  // درخت کوچک وسط میدان
  const kind = hash2(x, y, 77) < 0.5 ? 1 : 2;
  drawTreeAt(ctx, cx, cy + 1.6, 0.44, kind, x * 31 + y * 17 + 5, 0);

  // سایه‌ی لبه‌ی پیاده‌رو
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.18)', 1.2);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.22)', 1.2);
}

/* ---------- چراغ راهنمایی ---------- */
/* مشخصات پایه‌های چراغ برای کاشی چهارراه/سه‌راه (برای بافت جاده و چراغ‌های پویا یکسان است) */
function trafficPoleSpecs(x, y) {
  if (typeof isSignalJunction !== 'function' || !isSignalJunction(x, y)) return [];
  const dirs = roadNeighbors(x, y);
  const has = (dx, dy) => dirs.some(d => d[0] === dx && d[1] === dy);
  const p = cellWorld(x, y);
  const corners = {
    T: [p.x, p.y - HH], R: [p.x + HW, p.y], B: [p.x, p.y + HH], L: [p.x - HW, p.y]
  };
  const list = [];
  const add = (name, axis) => {
    const c = corners[name];
    const px = p.x + (c[0] - p.x) * 0.84, py = p.y + (c[1] - p.y) * 0.84;
    list.push({ x, y, axis, px, py, hx: px, hy: py - 16 });
  };
  if (dirs.length >= 4) {
    add('T', 'x');
    add('B', 'y');
  } else {
    const axis = (has(1, 0) && has(-1, 0)) ? 'x' : ((has(0, 1) && has(0, -1)) ? 'y' : ((has(1, 0) || has(-1, 0)) ? 'x' : 'y'));
    const miss = [[-1, 0, 'T'], [0, -1, 'R'], [1, 0, 'B'], [0, 1, 'L']];
    for (const [dx, dy, corner] of miss) {
      if (!has(dx, dy)) { add(corner, axis); break; }
    }
  }
  return list;
}

/* چراغ خاموش (پایه، تیرک و قاب) که یک‌بار در بافت جاده رسم می‌شود */
function drawTrafficPoleBase(ctx, pole) {
  fillCircle(ctx, pole.px, pole.py, 2.6, 'rgba(40,36,30,.25)');
  fillCircle(ctx, pole.px, pole.py, 1.9, '#5c6368');
  strokeLine(ctx, pole.px, pole.py - 1, pole.hx, pole.hy + 8, '#3a4246', 1.7);
  rrect(ctx, pole.hx - 2.5, pole.hy - 2.4, 5, 10.6, 1.8);
  ctx.fillStyle = '#232b2d';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.lineWidth = 0.7;
  ctx.stroke();
  fillCircle(ctx, pole.hx, pole.hy + 0.6, 1.35, '#5a2c2a');
  fillCircle(ctx, pole.hx, pole.hy + 3.6, 1.35, '#5c4a26');
  fillCircle(ctx, pole.hx, pole.hy + 6.6, 1.35, '#244d35');
}

/* چراغ‌های روشن: قرمز/زرد/سبز بر اساس چرخه‌ی زمانی */
function trafficLightState(x, y, axis, t) {
  const c = (((t + hash2(x, y, 911) * 9) % 9) + 9) % 9;
  if (axis === 'x') return c < 3.5 ? 'green' : (c < 4.3 ? 'yellow' : 'red');
  if (c < 4.5) return 'red';
  if (c < 8.0) return 'green';
  if (c < 8.8) return 'yellow';
  return 'red';
}

function drawTrafficLamps(ctx, poles, t, lite) {
  if (!poles || !poles.length) return;
  const c = View.cull;
  for (let i = 0; i < poles.length; i++) {
    const pl = poles[i];
    if (c && (pl.px < c.x0 - 30 || pl.px > c.x1 + 30 || pl.py < c.y0 - 40 || pl.py > c.y1 + 30)) continue;
    const st = trafficLightState(pl.x, pl.y, pl.axis, t);
    const yi = st === 'red' ? 0.6 : (st === 'yellow' ? 3.6 : 6.6);
    const col = st === 'red' ? '#ff5a44' : (st === 'yellow' ? '#ffd24d' : '#4be08a');
    const ly = pl.hy + yi;
    if (lite) {
      fillCircle(ctx, pl.hx, ly, 2.3, col);
    } else {
      fillCircle(ctx, pl.hx, ly, 5.2, st === 'red' ? 'rgba(255,90,68,.26)' : (st === 'yellow' ? 'rgba(255,210,77,.24)' : 'rgba(75,224,138,.24)'));
      fillCircle(ctx, pl.hx, ly, 2.4, col);
      fillCircle(ctx, pl.hx - 0.5, ly - 0.5, 0.9, 'rgba(255,255,255,.75)');
    }
  }
}

/* خط توقف برای بازوهایی که به چهارراه چراغ‌دار می‌رسند */
function drawStopBar(ctx, cx, cy, e0, e1) {
  const mx = (e0[0] - cx) + (e1[0] - cx), my = (e0[1] - cy) + (e1[1] - cy); // ۲ برابر بردار مرکز تا وسط لبه
  const sx = cx + mx * 0.5 * STOP_T, sy = cy + my * 0.5 * STOP_T;
  const hx = (e1[0] - e0[0]) * 0.2, hy = (e1[1] - e0[1]) * 0.2;
  strokeLine(ctx, sx - hx, sy - hy, sx + hx, sy + hy, 'rgba(255,255,255,.8)', 1.9);
}

function drawRoadTile(ctx, x, y) {
  const t = state.grid[idx(x, y)];
  const b = t && t.b;
  if (!b || !isRoadType(b.type)) { drawRoadShape(ctx, x, y, []); return; }
  const dirs = roadNeighbors(x, y);
  drawRoadShape(ctx, x, y, dirs, b.type);

  // خط توقف برای بازوهایی که به چهارراه چراغ‌دار می‌رسند
  if (b.type !== 'roundabout' && dirs.length) {
    const p = cellWorld(x, y);
    const cx = p.x, cy = p.y;
    const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];
    for (const [dx, dy] of dirs) {
      if (!isSignalJunction(x + dx, y + dy)) continue;
      const [e0, e1] = armEdgePair([dx, dy], T, R, B, L);
      drawStopBar(ctx, cx, cy, e0, e1);
    }
  }
  // پایه‌ی چراغ‌های راهنمایی (چراغ‌های روشن در لایه‌ی پویا رسم می‌شوند)
  const poles = trafficPoleSpecs(x, y);
  for (let i = 0; i < poles.length; i++) drawTrafficPoleBase(ctx, poles[i]);
}

/* ---------- درخت‌ها ---------- */
function drawTreeAt(ctx, wx, wy, scale, kind, seed, time) {
  const s = scale;
  const sway = Math.sin(time * 1.15 + (seed % 97) * 0.37) * 0.9 * s;
  const seedN = (seed % 1000) / 1000;

  fillEllipse(ctx, wx + 3.5 * s, wy + 1.8 * s, 11 * s, 4.8 * s, 'rgba(20,48,30,.2)');

  // تنه
  strokeLine(ctx, wx, wy, wx + sway * 0.28, wy - 15 * s, '#785639', 3.3 * s);
  strokeLine(ctx, wx - 0.7 * s, wy, wx - 0.7 * s + sway * 0.28, wy - 13 * s, 'rgba(160,116,78,.7)', 1 * s);

  let dark, mid, light, hi;
  if (kind === 2) {
    dark = '#2f7754'; mid = '#3d8d61'; light = '#58a875'; hi = '#76bf8a';
  } else if (kind === 3) {
    dark = '#d4749a'; mid = '#ea97b5'; light = '#f9bdd2'; hi = '#ffe0ea';
  } else {
    dark = '#2f7751'; mid = '#43945f'; light = '#5cae73'; hi = '#7fc58a';
  }
  // تغییر جزئی ته‌رنگ بر اساس seed
  dark = shade(dark, (seedN - 0.5) * 0.1);
  mid = shade(mid, (seedN - 0.5) * 0.1);

  if (kind === 2) {
    // سرو
    fillEllipse(ctx, wx + sway * 0.4, wy - 22 * s, 7.4 * s, 13.5 * s, dark);
    fillEllipse(ctx, wx - 1.2 * s + sway * 0.6, wy - 26.5 * s, 5.6 * s, 11 * s, mid);
    fillEllipse(ctx, wx - 2.2 * s + sway * 0.8, wy - 31 * s, 3.6 * s, 8.5 * s, light);
    fillEllipse(ctx, wx - 3 * s + sway * 0.8, wy - 33 * s, 1.7 * s, 4.6 * s, hi);
    return;
  }

  const cy = wy - 24 * s;
  fillCircle(ctx, wx + sway * 0.35, cy, 11.6 * s, dark);
  fillCircle(ctx, wx - 6.8 * s + sway * 0.7, cy + 3.6 * s, 8.4 * s, dark);
  fillCircle(ctx, wx + 7.2 * s + sway * 0.65, cy + 3.2 * s, 8.2 * s, mid);
  fillCircle(ctx, wx - 2.4 * s + sway * 0.95, cy - 4.4 * s, 8.8 * s, mid);
  fillCircle(ctx, wx + 3.2 * s + sway, cy - 3.2 * s, 6.6 * s, light);
  fillCircle(ctx, wx - 4.4 * s + sway * 1.05, cy - 5.8 * s, 4.2 * s, hi);
  fillCircle(ctx, wx + 1.4 * s + sway, cy - 7.8 * s, 2.7 * s, hi);
  if (kind === 3) {
    fillCircle(ctx, wx + 6 * s + sway, cy - 1.5 * s, 1.3 * s, '#fff3f8');
    fillCircle(ctx, wx - 5 * s + sway, cy + 1 * s, 1.1 * s, '#fff3f8');
    fillCircle(ctx, wx + 1 * s + sway, cy + 4.5 * s, 1.2 * s, '#ffe3ee');
  } else {
    fillCircle(ctx, wx + 5.4 * s + sway, cy + 1.6 * s, 1.25 * s, 'rgba(255,255,255,.14)');
    fillCircle(ctx, wx - 6.2 * s + sway, cy - 0.4 * s, 1.1 * s, 'rgba(255,255,255,.13)');
    fillCircle(ctx, wx + 0.5 * s + sway, cy - 2.2 * s, 1.5 * s, 'rgba(255,255,255,.12)');
  }
}

function drawTileTree(ctx, x, y, t, time) {
  const p = cellWorld(x, y);
  const kind = t.tree;
  const scale = kind === 2 ? 0.92 + hash2(x, y, 9) * 0.2 : 0.9 + hash2(x, y, 9) * 0.22;
  drawTreeAt(ctx, p.x + (hash2(x, y, 3) - 0.5) * 10, p.y + (hash2(x, y, 5) - 0.5) * 6, scale, kind, (x * 53 + y * 97 + 11), time);
}
