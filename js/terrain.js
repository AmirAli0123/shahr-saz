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

  // نشانه‌ی ذخایر زیرزمینی روی چمن
  if (t.dep) drawDepositDecal(ctx, cx, cy, t.dep, x, y);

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

/* نشانه‌ی تصویری ذخایر زیرزمینی (آب، نفت، زغال، آهن) روی کاشی چمن */
function drawDepositDecal(ctx, cx, cy, dep, x, y) {
  if (dep === 'groundwater') {
    for (let i = 0; i < 3; i++) {
      const a = hash2(x + i, y, 311 + i);
      const dx = (a - 0.5) * HW * 0.9, dy = (hash2(x, y + i, 317 + i) - 0.5) * HH * 0.8;
      ctx.save();
      ctx.globalAlpha = 0.5;
      fillEllipse(ctx, cx + dx, cy + dy, 5.2, 2.7, 'rgba(72,150,192,.35)');
      ctx.strokeStyle = 'rgba(225,246,255,.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, 4.2, 2.1, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  } else if (dep === 'oil') {
    for (let i = 0; i < 4; i++) {
      const dx = (hash2(x + i * 3, y, 331) - 0.5) * HW * 0.9;
      const dy = (hash2(x, y + i * 5, 337) - 0.5) * HH * 0.8;
      fillEllipse(ctx, cx + dx, cy + dy, 5.4 - i * 0.6, 2.6 - i * 0.25, 'rgba(28,31,36,.7)');
      fillEllipse(ctx, cx + dx - 1.2, cy + dy - 0.6, 1.8, 0.7, 'rgba(150,166,180,.4)');
    }
  } else if (dep === 'coal') {
    for (let i = 0; i < 4; i++) {
      const dx = (hash2(x + i * 7, y, 347) - 0.5) * HW * 0.85;
      const dy = (hash2(x, y + i * 3, 353) - 0.5) * HH * 0.75;
      poly(ctx, [[cx + dx - 3.2, cy + dy + 1.6], [cx + dx - 1.2, cy + dy - 2.6], [cx + dx + 2.2, cy + dy - 1.6], [cx + dx + 3.4, cy + dy + 1.8]], '#2c2e34', 'rgba(10,12,14,.45)', 0.8);
      strokeLine(ctx, cx + dx - 1, cy + dy - 2.2, cx + dx + 0.5, cy + dy - 0.8, 'rgba(142,149,158,.55)', 0.9);
    }
  } else if (dep === 'iron') {
    for (let i = 0; i < 4; i++) {
      const dx = (hash2(x + i * 5, y, 359) - 0.5) * HW * 0.85;
      const dy = (hash2(x, y + i * 6, 367) - 0.5) * HH * 0.75;
      poly(ctx, [[cx + dx - 3.6, cy + dy + 1.7], [cx + dx - 1.4, cy + dy - 2.8], [cx + dx + 2.6, cy + dy - 1.9], [cx + dx + 3.7, cy + dy + 1.9]], '#a7613f', 'rgba(74,38,24,.45)', 0.8);
      fillEllipse(ctx, cx + dx - 0.4, cy + dy - 1.1, 1.3, 0.6, 'rgba(242,176,130,.55)');
    }
  } else if (dep === 'oil' || dep === 'gas') {
    fillEllipse(ctx, cx, cy, 7, 3, 'rgba(40,42,48,.4)');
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

/* نقطه‌ی مختصات کاشی روی بازوی جهت (dx,dy) در فاصله‌ی t از مرکز و انحراف off از محور */
function armUV(cx, cy, dx, dy, t, off = 0) {
  if (dx === 1) return roadUV(cx, cy, t, off);
  if (dx === -1) return roadUV(cx, cy, -t, off);
  if (dy === 1) return roadUV(cx, cy, off, t);
  return roadUV(cx, cy, off, -t);
}

/* ---------- جهت یک‌طرفه‌ی کوچه‌ها: به سمت نزدیک‌ترین خیابان غیرکوچه ---------- */
let _alleyCache = { key: '', map: null };
function alleyDirMap() {
  const key = N + '|' + (state ? state.seed : 0) + '|' + roadVersion;
  if (_alleyCache.key === key && _alleyCache.map) return _alleyCache.map;
  const map = new Map();
  if (typeof state === 'undefined' || !state || !state.grid) { _alleyCache = { key, map }; return map; }
  const dist = new Int16Array(N * N); dist.fill(-1);
  const qx = [], qy = [];
  const isAlleyAt = (x, y) => {
    if (!inMap(x, y)) return false;
    const b = state.grid[idx(x, y)].b;
    return !!(b && b.type === 'alley');
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const b = state.grid[idx(x, y)].b;
      if (!b || !isRoadType(b.type) || b.type === 'alley') continue;
      dist[idx(x, y)] = 0;
      qx.push(x); qy.push(y);
    }
  }
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let head = 0;
  while (head < qx.length) {
    const x = qx[head], y = qy[head]; head++;
    const d0 = dist[idx(x, y)];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (!inMap(nx, ny)) continue;
      const ni = idx(nx, ny);
      if (dist[ni] !== -1) continue;
      const nb = state.grid[ni].b;
      if (!nb || !isRoadType(nb.type)) continue;
      dist[ni] = d0 + 1;
      if (nb.type === 'alley') map.set(nx + ',' + ny, [-dx, -dy]);
      qx.push(nx); qy.push(ny);
    }
  }
  _alleyCache = { key, map };
  return map;
}
function alleyFlowDir(x, y) {
  const map = alleyDirMap();
  return map.get(x + ',' + y) || [1, 0];
}

/* ---------- خیابان سبز (حاشیه‌ی چمن و گل) ---------- */
function drawGreenShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];
  // کف سبز با جدول
  poly(ctx, [T, R, B, L], '#8fc97f', 'rgba(60,96,54,.35)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.45)', 1);
  strokeLine(ctx, T[0], T[1], R[0], R[1], 'rgba(255,255,255,.26)', 0.9);
  const hb = hash2(x, y, 441);
  fillCircle(ctx, cx - HW * 0.58, cy - HH * 0.18, 2.2, hb > 0.5 ? '#5fa763' : '#6bb46c');
  fillCircle(ctx, cx + HW * 0.56, cy + HH * 0.2, 2.0, hb > 0.7 ? '#fff1b8' : '#5fa763');
  if (!dirs || !dirs.length) {
    roadIsolated(ctx, cx, cy, 0.62, '#454b53');
    return;
  }
  const W = 0.29;
  roadSurface(ctx, cx, cy, dirs, W, 0.035, '#cec6b3', '#454b53');
  roadTopHighlight(ctx, cx, cy, W, 'rgba(255,255,255,.055)');
  for (const [dx, dy] of dirs) {
    // خط‌کشی وسط
    const p0 = armUV(cx, cy, dx, dy, 0.2, 0), p1 = armUV(cx, cy, dx, dy, 0.46, 0);
    strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(248,224,157,.62)', 1.35, [3.2, 3.4]);
    // بوته و گل روی حاشیه‌ی سبز دو طرف
    for (const off of [-0.39, 0.39]) {
      const q = armUV(cx, cy, dx, dy, 0.3, off);
      const kind = hash2(x + dx * 3, y + dy * 5, off > 0 ? 451 : 457);
      fillCircle(ctx, q[0], q[1], 2.6, kind > 0.5 ? '#5aa362' : '#69b270');
      fillCircle(ctx, q[0] - 0.7, q[1] - 0.8, 1.4, '#8ed08a');
      if (kind > 0.62) fillCircle(ctx, q[0] + 2.4, q[1] + 0.9, 1.25, kind > 0.82 ? '#ffd3de' : '#fff0b5');
    }
  }
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.18)', 1.2);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.22)', 1.2);
}

/* ---------- کوچه‌ی یک‌طرفه‌ی تک‌لاین با فلش جهت ---------- */
function drawAlleyShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];
  poly(ctx, [T, R, B, L], '#d7d0c0', 'rgba(80,68,52,.28)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.5)', 1);
  if (!dirs || !dirs.length) {
    roadIsolated(ctx, cx, cy, 0.48, '#454a52');
    return;
  }
  const W = 0.185;
  roadSurface(ctx, cx, cy, dirs, W, 0.028, '#c8c0ae', '#444a52');
  roadTopHighlight(ctx, cx, cy, W, 'rgba(255,255,255,.05)');
  // فلش جهت عبور (سمت نزدیک‌ترین خیابان اصلی)
  const fd = alleyFlowDir(x, y);
  const a0 = armUV(cx, cy, fd[0], fd[1], -0.11, 0), a1 = armUV(cx, cy, fd[0], fd[1], 0.13, 0);
  strokeLine(ctx, a0[0], a0[1], a1[0], a1[1], 'rgba(255,244,214,.72)', 1.7);
  const hl = armUV(cx, cy, fd[0], fd[1], 0.045, 0.065), hr = armUV(cx, cy, fd[0], fd[1], 0.045, -0.065);
  strokeLine(ctx, hl[0], hl[1], a1[0], a1[1], 'rgba(255,244,214,.72)', 1.7);
  strokeLine(ctx, hr[0], hr[1], a1[0], a1[1], 'rgba(255,244,214,.72)', 1.7);
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.18)', 1.1);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.2)', 1.1);
}

/* ---------- اتوبان: چهارخطه‌ی سریع، خط زرد دوبل وسط و خط‌چین سفید ---------- */
function drawHighwayShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];
  poly(ctx, [T, R, B, L], '#c9c3b4', 'rgba(70,62,50,.3)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.45)', 1);
  if (!dirs || !dirs.length) {
    roadIsolated(ctx, cx, cy, 0.84, '#3c424a');
    return;
  }
  const W = 0.44;
  roadSurface(ctx, cx, cy, dirs, W, 0.035, '#bdb6a6', '#3e444c');
  roadTopHighlight(ctx, cx, cy, W, 'rgba(255,255,255,.055)');
  const hasX = dirs.some(d => d[0] !== 0), hasY = dirs.some(d => d[1] !== 0);
  for (const [dx, dy] of dirs) {
    // خط زرد دوبل وسط
    for (const off of [-0.03, 0.03]) {
      const p0 = armUV(cx, cy, dx, dy, 0.02, off), p1 = armUV(cx, cy, dx, dy, 0.49, off);
      strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(250,212,112,.8)', 1.2);
    }
    // خط‌چین جداکننده‌ی خطوط در دو طرف
    for (const off of [-0.235, 0.235]) {
      const p0 = armUV(cx, cy, dx, dy, 0.14, off), p1 = armUV(cx, cy, dx, dy, 0.46, off);
      strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(255,255,255,.58)', 1.15, [4.2, 4]);
    }
  }
  if (hasX && hasY) {
    // صفحه‌ی تقاطع: خطوط راهنما در مرکز
    ctx.save();
    ctx.strokeStyle = 'rgba(250,212,112,.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9, 4.5, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.2)', 1.2);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.24)', 1.2);
}

/* ---------- آزادراه: عریض‌ترین مسیر، دو خط در هر جهت با جداکننده‌ی بتنی ---------- */
function drawFreewayShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];
  poly(ctx, [T, R, B, L], '#9a978b', 'rgba(50,48,42,.35)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.3)', 1);
  if (!dirs || !dirs.length) {
    roadIsolated(ctx, cx, cy, 0.92, '#333941');
    roadRect(ctx, cx, cy, -0.05, -0.5, 0.05, 0.5, '#d6d1c3');
    return;
  }
  const W = 0.47;
  roadSurface(ctx, cx, cy, dirs, W, 0.012, '#77776f', '#343a42');
  roadTopHighlight(ctx, cx, cy, W, 'rgba(255,255,255,.05)');
  // جداکننده‌ی میانی بتنی
  for (const [dx, dy] of dirs) {
    const b0 = armUV(cx, cy, dx, dy, -0.02, 0.038), b1 = armUV(cx, cy, dx, dy, 0.5, 0.038);
    const b2 = armUV(cx, cy, dx, dy, 0.5, -0.038), b3 = armUV(cx, cy, dx, dy, -0.02, -0.038);
    poly(ctx, [b0, b1, b2, b3], '#d9d4c7', 'rgba(40,38,34,.35)', 0.7);
    strokeLine(ctx, b0[0], b0[1], b1[0], b1[1], 'rgba(255,255,255,.65)', 1);
    // خط‌چین جداکننده‌ی دو خط هر جهت
    for (const off of [-0.26, 0.26]) {
      const p0 = armUV(cx, cy, dx, dy, 0.12, off), p1 = armUV(cx, cy, dx, dy, 0.47, off);
      strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(255,255,255,.6)', 1.2, [5, 4.4]);
    }
  }
  // صفحه‌ی مرکزی جداکننده
  roadRect(ctx, cx, cy, -0.085, -0.085, 0.085, 0.085, '#d9d4c7');
  roadRect(ctx, cx, cy, -0.05, -0.05, 0.05, 0.05, '#c5bfb0');
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(20,20,18,.25)', 1.3);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(20,20,18,.3)', 1.3);
}

/* ---------- تزئینات مشترک آسفالت: لکه‌های سنگ، لوله‌ی آب/فاضلاب و کابل برق زیر آسفالت ---------- */
function roadHalfWidth(type) {
  switch (type) {
    case 'green': return 0.29;
    case 'alley': return 0.185;
    case 'avenue': return AV_W;
    case 'highway': return 0.44;
    case 'freeway': return 0.47;
    default: return 0.35;
  }
}

function drawEmbeddedUtilities(ctx, cx, cy, dirs, half, x, y) {
  const offA = Math.max(0.045, half - 0.045);
  const offB = -offA;
  for (const [dx, dy] of dirs) {
    const t0 = 0.06, t1 = 0.47;
    // لوله‌ی آب آبی و لوله‌ی فاضلاب مسی-خاکی
    const w0 = armUV(cx, cy, dx, dy, t0, offA), w1 = armUV(cx, cy, dx, dy, t1, offA);
    strokeLine(ctx, w0[0], w0[1], w1[0], w1[1], 'rgba(86,175,226,.52)', 1.15);
    const s0 = armUV(cx, cy, dx, dy, t0, offB), s1 = armUV(cx, cy, dx, dy, t1, offB);
    strokeLine(ctx, s0[0], s0[1], s1[0], s1[1], 'rgba(206,145,92,.5)', 1.15);
    // کابل برق زیر آسفالت
    const e0 = armUV(cx, cy, dx, dy, t0, 0), e1 = armUV(cx, cy, dx, dy, t1, 0);
    strokeLine(ctx, e0[0], e0[1], e1[0], e1[1], 'rgba(250,210,96,.36)', 0.95, [2.2, 3.4]);
    // شیر فلکه‌ی آبی و دریچه‌ی فاضلاب
    const v = armUV(cx, cy, dx, dy, 0.4, offA);
    fillCircle(ctx, v[0], v[1], 1.45, 'rgba(86,175,226,.85)');
    fillCircle(ctx, v[0] - 0.3, v[1] - 0.3, 0.55, 'rgba(240,252,255,.8)');
    const m = armUV(cx, cy, dx, dy, 0.4, offB);
    fillEllipse(ctx, m[0], m[1], 2.1, 1.05, 'rgba(74,64,54,.55)');
    fillEllipse(ctx, m[0], m[1], 1.15, 0.58, 'rgba(28,30,30,.7)');
  }
  // دریچه‌ی مرکزی کابل برق
  const h = hash2(x, y, 479);
  if (h > 0.35) {
    fillEllipse(ctx, cx, cy, 3.2, 1.65, 'rgba(36,38,40,.5)');
    fillEllipse(ctx, cx, cy, 2.1, 1.05, 'rgba(244,206,102,.6)');
    fillEllipse(ctx, cx, cy, 1.15, 0.58, 'rgba(40,38,30,.7)');
  }
}

function drawAsphaltSpeckle(ctx, cx, cy, half, x, y) {
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const u = (hash2(x + i * 3, y, 491 + i) - 0.5) * half * 1.6;
    const v = (hash2(x, y + i * 7, 499 + i) - 0.5) * half * 1.6;
    const q = roadUV(cx, cy, u, v);
    const r = hash2(x + i, y + i, 503);
    fillEllipse(ctx, q[0], q[1], 1.2 + r * 1.1, 0.55 + r * 0.4, i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.12)');
  }
  ctx.restore();
}

function drawRoadShape(ctx, x, y, dirs, type = 'road') {
  if (type === 'avenue') { drawAvenueShape(ctx, x, y, dirs); return; }
  if (type === 'roundabout') { drawRoundaboutShape(ctx, x, y, dirs); return; }
  if (type === 'green') { drawGreenShape(ctx, x, y, dirs); return; }
  if (type === 'alley') { drawAlleyShape(ctx, x, y, dirs); return; }
  if (type === 'highway') { drawHighwayShape(ctx, x, y, dirs); return; }
  if (type === 'freeway') { drawFreewayShape(ctx, x, y, dirs); return; }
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

/* خط عابر پیاده پیش از خط توقف چهارراه‌های چراغ‌دار */
function drawCrosswalk(ctx, cx, cy, dx, dy, tt, half) {
  const w = Math.max(0.095, half * 0.42);
  const fwd = armUV(cx, cy, dx, dy, 0.03, 0);
  const fx = fwd[0] - cx, fy = fwd[1] - cy;
  for (let i = -2; i <= 2; i++) {
    const off = (i / 2) * w * 0.82;
    const a = armUV(cx, cy, dx, dy, tt - 0.035, off);
    const b = armUV(cx, cy, dx, dy, tt + 0.035, off);
    strokeLine(ctx, a[0], a[1], b[0], b[1], 'rgba(245,246,236,.74)', 1.35);
  }
  const p0 = armUV(cx, cy, dx, dy, tt, -w);
  const p1 = armUV(cx, cy, dx, dy, tt, w);
  strokeLine(ctx, p0[0], p0[1], p1[0], p1[1], 'rgba(245,246,236,.2)', 0.9);
}

function drawRoadTile(ctx, x, y) {
  const t = state.grid[idx(x, y)];
  const b = t && t.b;
  if (!b || !isRoadType(b.type)) { drawRoadShape(ctx, x, y, []); return; }
  const dirs = roadNeighbors(x, y);
  drawRoadShape(ctx, x, y, dirs, b.type);

  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const hw = roadHalfWidth(b.type);
  if (b.type !== 'roundabout' && dirs && dirs.length) {
    drawAsphaltSpeckle(ctx, cx, cy, hw, x, y);
    drawEmbeddedUtilities(ctx, cx, cy, dirs, hw, x, y);
  }

  // خط توقف و خط عابر برای بازوهایی که به چهارراه چراغ‌دار می‌رسند
  if (b.type !== 'roundabout' && dirs.length) {
    const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];
    for (const [dx, dy] of dirs) {
      if (!isSignalJunction(x + dx, y + dy)) continue;
      const [e0, e1] = armEdgePair([dx, dy], T, R, B, L);
      drawStopBar(ctx, cx, cy, e0, e1);
      if (b.type === 'road' || b.type === 'avenue' || b.type === 'green') {
        drawCrosswalk(ctx, cx, cy, dx, dy, STOP_T - 0.1, hw);
      }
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
