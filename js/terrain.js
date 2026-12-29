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

/* ---------- جاده ---------- */
function drawRoadShape(ctx, x, y, dirs) {
  const p = cellWorld(x, y);
  const cx = p.x, cy = p.y;
  const T = [cx, cy - HH], R = [cx + HW, cy], B = [cx, cy + HH], L = [cx - HW, cy];

  // پیاده‌رو
  poly(ctx, [T, R, B, L], '#d8d1c1', 'rgba(80,68,52,.28)', 1);
  strokeLine(ctx, T[0], T[1], L[0], L[1], 'rgba(255,255,255,.55)', 1);
  strokeLine(ctx, T[0], T[1], R[0], R[1], 'rgba(255,255,255,.35)', 0.9);

  // آسفالت
  const s = 0.8;
  const inner = tileDiamond(cx, cy, s);
  poly(ctx, inner, '#454b53');
  poly(ctx, [[cx, cy - HH * s], [cx + HW * s, cy], [cx, cy], [cx - HW * s, cy]], 'rgba(255,255,255,.055)');

  // بازوهای اتصال به جاده‌های مجاور
  for (const [dx, dy] of dirs) {
    let e0, e1;
    if (dx === 1) { e0 = R; e1 = B; }
    else if (dx === -1) { e0 = T; e1 = L; }
    else if (dy === 1) { e0 = B; e1 = L; }
    else { e0 = T; e1 = R; }
    const a = [cx + (e0[0] - cx) * 0.81, cy + (e0[1] - cy) * 0.81];
    const b = [cx + (e1[0] - cx) * 0.81, cy + (e1[1] - cy) * 0.81];
    poly(ctx, [[cx, cy], a, b], '#454b53');
  }

  // خط‌کشی وسط خیابان
  for (const [dx, dy] of dirs) {
    let e0, e1;
    if (dx === 1) { e0 = R; e1 = B; }
    else if (dx === -1) { e0 = T; e1 = L; }
    else if (dy === 1) { e0 = B; e1 = L; }
    else { e0 = T; e1 = R; }
    const mx = (e0[0] + e1[0]) / 2, my = (e0[1] + e1[1]) / 2;
    strokeLine(ctx, cx + (mx - cx) * 0.18, cy + (my - cy) * 0.18, cx + (mx - cx) * 0.7, cy + (my - cy) * 0.7, 'rgba(248,224,157,.62)', 1.6, [3.4, 3.6]);
  }

  // سایه‌ی لبه‌ی پیاده‌رو
  strokeLine(ctx, L[0], L[1], B[0], B[1], 'rgba(40,35,30,.18)', 1.2);
  strokeLine(ctx, B[0], B[1], R[0], R[1], 'rgba(40,35,30,.22)', 1.2);
}

function drawRoadTile(ctx, x, y) {
  const t = state.grid[idx(x, y)];
  const b = t && t.b;
  const dirs = b && b.type === 'road' ? roadNeighbors(x, y) : [];
  drawRoadShape(ctx, x, y, dirs);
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
