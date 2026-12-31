'use strict';

/* ============================================================
   جلوه‌های زیرساخت: خطوط فشار قوی برق و خروجی پساب به آب
   ============================================================ */

/* پلکان کوچک دکل فشار قوی (خیلی سبک) */
function drawMiniPylon(ctx, x, y, h, col) {
  const c = col || '#5a666c';
  strokeLine(ctx, x - 4, y, x, y - h, c, 1.5);
  strokeLine(ctx, x + 4, y, x, y - h, c, 1.5);
  for (let i = 1; i <= 3; i++) {
    const yy = y - (h * i) / 3.4;
    const w = 5.5 - i * 0.9;
    strokeLine(ctx, x - w, yy, x + w, yy, c, 1.2);
    if (i < 3) strokeLine(ctx, x - w, yy, x + w * 0.6, yy - h / 3.4, c, 0.8);
  }
  fillCircle(ctx, x, y - h - 0.6, 1.4, '#e9674f');
}

/* خطوط فشار قوی: از هر نیروگاه به نزدیک‌ترین پست برق (یا نزدیک‌ترین خیابان اگر پست نباشد) */
function drawInfraPowerLines(ctx) {
  if (!state) return;
  const lite = typeof Perf !== 'undefined' && Perf.lite;
  const plantTypes = { power: 1, hydro: 1, wind: 1, coal: 1, oil: 1, dam: 1 };
  const plants = [], subs = [], roads = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const b = state.grid[idx(x, y)].b;
      if (!b) continue;
      if (plantTypes[b.type]) plants.push(b);
      else if (b.type === 'substation') subs.push(b);
      else if (b.type === 'road' || b.type === 'avenue' || b.type === 'highway') roads.push(b);
    }
  }
  if (!plants.length) return;
  const maxN = lite ? 5 : 14;
  let drawn = 0;
  const time = View.time || 0;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < plants.length && drawn < maxN; i++) {
    const p = plants[i];
    let target = null, best = Infinity, targetIsSub = false;
    const list = subs.length ? subs : roads;
    for (let j = 0; j < list.length; j++) {
      const q = list[j];
      const d = (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y);
      if (d > 0 && d < best) { best = d; target = q; }
    }
    if (!target) continue;
    targetIsSub = target.type === 'substation';
    const a = cellWorld(p.x, p.y), b2 = cellWorld(target.x, target.y);
    // نقطه‌ی اتصال روی دکل/پست
    const ax = a.x, ay = a.y - (lite ? 18 : 24);
    const bx = b2.x, by = b2.y - (targetIsSub ? 14 : 16);
    const dist = Math.hypot(bx - ax, by - ay);
    const sag = Math.min(34, 8 + dist * 0.12);
    // سه سیم موازی با افتادگی کاتنری
    const wires = lite ? 1 : 3;
    for (let w = 0; w < wires; w++) {
      const wx = (w - (wires - 1) / 2) * 3.2;
      const wy = Math.abs(w - (wires - 1) / 2) * 1.4;
      ctx.beginPath();
      ctx.moveTo(ax + wx, ay + wy);
      ctx.quadraticCurveTo((ax + bx) / 2 + wx, (ay + by) / 2 + sag + wy, bx + wx, by + wy);
      ctx.strokeStyle = lite ? 'rgba(52,60,66,.55)' : 'rgba(34,42,48,.62)';
      ctx.lineWidth = lite ? 1.1 : 1.3;
      ctx.stroke();
      if (!lite) {
        ctx.beginPath();
        ctx.moveTo(ax + wx, ay + wy - 0.8);
        ctx.quadraticCurveTo((ax + bx) / 2 + wx, (ay + by) / 2 + sag + wy - 0.8, bx + wx, by + wy - 0.8);
        ctx.strokeStyle = 'rgba(255,222,150,.26)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }
    // جرقه‌ی کم‌نور روی سیم‌ها هر چند لحظه
    if (!lite) {
      const ph = (time * 0.18 + i * 0.37) % 1;
      const mx = (ax + bx) / 2, my = (ay + by) / 2 + sag * 0.72;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 3 + i);
      fillCircle(ctx, mx, my, 1.5, 'rgba(255,230,160,.8)');
      ctx.globalAlpha = 1;
    }
    // دکل مبدأ
    drawMiniPylon(ctx, a.x, a.y - 3, ay ? (a.y - 3 - ay) : 20, '#56636a');
    if (targetIsSub) drawMiniPylon(ctx, b2.x, b2.y - 2, 14, '#4f5c63');
    else {
      // تیر برق کوچک شهری
      strokeLine(ctx, b2.x, b2.y, b2.x, b2.y - 17, '#6f7b81', 1.7);
      strokeLine(ctx, b2.x - 4, b2.y - 15, b2.x + 4, b2.y - 15, '#6f7b81', 1.2);
      fillCircle(ctx, b2.x - 4, b2.y - 15, 1.1, '#d8c8a4');
      fillCircle(ctx, b2.x + 4, b2.y - 15, 1.1, '#d8c8a4');
    }
    drawn++;
  }
  ctx.restore();
}

/* خروجی پساب: لوله‌ی تخلیه به رودخانه/دریا با موج‌ها و حباب‌های متحرک */
function drawSewageOutfalls(ctx) {
  if (!state) return;
  const lite = typeof Perf !== 'undefined' && Perf.lite;
  const time = View.time || 0;
  const c = View.cull;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const b = state.grid[idx(x, y)].b;
      if (!b || b.type !== 'sewage') continue;
      // نزدیک‌ترین کاشی آب
      let wd = null;
      for (const [dx, dy] of dirs) {
        if (inMap(x + dx, y + dy) && state.grid[idx(x + dx, y + dy)].water) { wd = [dx, dy]; break; }
      }
      if (!wd) continue;
      const p0 = cellWorld(x, y), p1 = cellWorld(x + wd[0], y + wd[1]);
      if (c && (p0.x < c.x0 - 100 || p0.x > c.x1 + 100 || p0.y < c.y0 - 80 || p0.y > c.y1 + 80)) continue;
      const mx = (p0.x + p1.x) / 2, my = (p0.y + p1.y) / 2;
      // لوله‌ی خروجی روی لبه‌ی آب
      const ex = p1.x - (p1.x - p0.x) * 0.18, ey = p1.y - (p1.y - p0.y) * 0.18;
      strokeLine(ctx, mx, my + 2, ex, ey + 2, '#4b5559', 4.2);
      strokeLine(ctx, mx, my + 1.4, ex, ey + 1.4, '#8c999e', 2.4);
      fillEllipse(ctx, ex, ey + 2.6, 4.2, 2.4, '#394246');
      fillEllipse(ctx, ex, ey + 2.2, 2.6, 1.4, '#6e7a7e');
      // امواج و پساب جاری روی سطح آب
      const waves = lite ? 2 : 4;
      for (let k = 0; k < waves; k++) {
        const ph = ((time * 0.42 + k / waves) % 1 + 1) % 1;
        const r = 3 + ph * (lite ? 10 : 18);
        ctx.save();
        ctx.globalAlpha = (1 - ph) * 0.58;
        ctx.strokeStyle = k % 2 ? 'rgba(150,120,86,.85)' : 'rgba(230,214,186,.68)';
        ctx.lineWidth = 1.5 - ph * 0.7;
        ctx.beginPath();
        ctx.ellipse(ex - wd[0] * ph * 6, ey + 2 + 1.2 - wd[1] * ph * 2.5, r, r * 0.48, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      // لکه‌ی تیره‌ی پساب
      ctx.save();
      ctx.globalAlpha = 0.24;
      fillEllipse(ctx, ex - wd[0] * 7, ey + 3 - wd[1] * 2, 12, 5.2, '#8a6a46');
      ctx.restore();
      // حباب‌های ریز
      if (!lite) {
        for (let k = 0; k < 3; k++) {
          const ph = (time * 0.9 + k * 0.31) % 1;
          fillEllipse(ctx, ex - wd[0] * (4 + ph * 10) + Math.sin(time * 2 + k) * 2, ey + 2.5 - wd[1] * (2 + ph * 6), 1.6, 0.9, 'rgba(236,220,194,.55)');
        }
      }
    }
  }
}
