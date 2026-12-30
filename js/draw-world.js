'use strict';

/* ============================================================
   جهان ایزومتریک: ساختمان‌ها، درخت‌ها، ماشین‌ها و دود
   ============================================================ */
function drawBuilding(ctx, b, cx, cy, opts = {}) {
  switch (b.type) {
    case 'house': drawHouse(ctx, b, cx, cy, opts); break;
    case 'shop': drawShop(ctx, b, cx, cy, opts); break;
    case 'factory': drawFactory(ctx, b, cx, cy, opts); break;
    case 'park': drawPark(ctx, b, cx, cy, opts); break;
    case 'school': drawSchool(ctx, b, cx, cy, opts); break;
    case 'power': drawPower(ctx, b, cx, cy, opts); break;
    case 'water': drawWater(ctx, b, cx, cy, opts); break;
    default: break;
  }
}

function buildingHeight(b) {
  const lvl = b.level || 1;
  switch (b.type) {
    case 'house': return lvl === 1 ? 58 : (lvl === 2 ? 76 : 102);
    case 'shop': return lvl === 1 ? 56 : (lvl === 2 ? 74 : 108);
    case 'factory': {
      const sp = factorySpec(b);
      return sp.h + sp.monH + 30;
    }
    case 'park': return 46;
    case 'school': return 92;
    case 'power': return 96;
    case 'water': return 124;
    case 'road': return 16;
    default: return 60;
  }
}

/* نقاط خروج دود برای کارگاه‌ها و نیروگاه‌ها */
function smokePointsFor(b, cx, cy) {
  const pts = [];
  if (b.type === 'factory') {
    const sp = factorySpec(b);
    for (const ch of sp.ch) {
      pts.push({
        x: cx + ch.x,
        y: cy + ch.baseY - ch.h - 2,
        tint: ch.band ? '#e7ded3' : '#ddd3c6',
        strength: sp.lvl >= 3 ? 1.12 : (sp.lvl === 2 ? 1.0 : 0.88)
      });
    }
  } else if (b.type === 'power') {
    const sp = powerSpec(b);
    const tw = sp.tower, st = sp.stack;
    pts.push({ x: cx + tw.x, y: cy + tw.baseY - tw.h + 2, tint: '#f2f2ee', strength: 1.28 });
    pts.push({ x: cx + st.x, y: cy + st.baseY - st.h - 1, tint: '#d9d4cb', strength: 0.78 });
  }
  return pts;
}

/* انتشار دود به‌صورت پیوسته */
function emitAmbientFx(dt) {
  if (!state) return;
  const step = Math.min(dt, 0.06);
  const rateMul = (typeof Perf !== 'undefined' && Perf.lite) ? 0.55 : 1; // حالت بهینه: دود کمتر
  for (let i = 0; i < state.grid.length; i++) {
    const b = state.grid[i].b;
    if (!b || (b.type !== 'factory' && b.type !== 'power')) continue;
    let rate;
    if (b.type === 'factory') rate = b.level >= 3 ? 2.2 : (b.level === 2 ? 1.65 : 1.15);
    else rate = 1.75;
    let acc = (smokeTimers.get(b.id) || 0) + step * rate * rateMul;
    while (acc >= 1) {
      acc -= 1;
      const p = cellWorld(b.x, b.y);
      const pts = smokePointsFor(b, p.x, p.y);
      for (const pt of pts) FX.smoke(pt.x + fxRange(-1.6, 1.6), pt.y + fxRange(-1, 1), pt.tint, pt.strength);
    }
    smokeTimers.set(b.id, Math.min(acc, 2.5));
  }
}

/* خودروهای کوچک روی جاده‌ها */
const CAR_COLORS = ['#e4694f', '#f4ead6', '#2f958a', '#efb648', '#5a8db5', '#d77e9a', '#f7f1e3'];
function drawCars(ctx) {
  if (!state || View.zoom < 0.5) return;
  const lite = typeof Perf !== 'undefined' && Perf.lite;
  if (lite && View.zoom < 0.62) return; // حالت بهینه: در نمای دور، خودروها رسم نمی‌شوند
  const time = View.time;
  const night = View.sky.night || 0;
  const cull = View.cull;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (cull) {
        const tx = (x - y) * HW, ty = (x + y + 1) * HH;
        if (tx < cull.x0 - 36 || tx > cull.x1 + 36 || ty < cull.y0 - 36 || ty > cull.y1 + 36) continue;
      }
      const b = state.grid[idx(x, y)].b;
      if (!b || b.type !== 'road') continue;
      const h = hash2(x, y, 313);
      if (h > 0.44) continue;
      const dirs = roadNeighbors(x, y);
      if (!dirs.length) continue;
      const dir = dirs[Math.floor(hash2(x, y, 419) * dirs.length) % dirs.length];
      const forward = hash2(x, y, 521) > 0.46;
      const speed = 0.2 + hash2(x, y, 613) * 0.15;
      const offs = hash2(x, y, 733);
      const phase = (time * speed + offs) % 1;
      const p = cellWorld(x, y);
      const n = cellWorld(x + dir[0], y + dir[1]);
      let t = phase;
      let a = p, c = n;
      if (!forward) { t = 1 - phase; a = n; c = p; }
      const edgeFade = clamp(Math.min(t, 1 - t) * 9, 0, 1);
      if (edgeFade <= 0.02) continue;
      const wx = a.x + (c.x - a.x) * t, wy = a.y + (c.y - a.y) * t;
      const ang = Math.atan2(c.y - a.y, c.x - a.x);
      const col = CAR_COLORS[Math.floor(hash2(x, y, 811) * CAR_COLORS.length) % CAR_COLORS.length];
      ctx.save();
      ctx.globalAlpha = edgeFade;
      ctx.translate(wx, wy);
      fillEllipse(ctx, 1.6, 2.2, 7.2, 3.2, 'rgba(16,32,27,.22)');
      ctx.rotate(ang);
      // بدنه
      fillEllipse(ctx, 0, 0, 5.6, 2.7, col);
      fillEllipse(ctx, -0.6, -0.5, 3.4, 2.2, shade(col, 0.26));
      fillEllipse(ctx, -0.4, -0.7, 1.8, 1.25, 'rgba(40,68,82,.78)');
      fillEllipse(ctx, 1.9, -0.6, 1.05, 1.1, 'rgba(40,68,82,.62)');
      fillCircle(ctx, -4.3, -1.5, 1.05, '#2e3337');
      fillCircle(ctx, 3.9, -1.6, 1.05, '#2e3337');
      fillCircle(ctx, -3.9, 1.7, 1.05, '#262b2e');
      fillCircle(ctx, 4.3, 1.6, 1.05, '#262b2e');
      if (night > 0.25) {
        if (lite) {
          // حالت بهینه: چراغ‌ها بدون سایه‌ی محو (shadowBlur)
          fillCircle(ctx, 5.2, -1, 1.5, 'rgba(255,226,160,.55)');
          fillCircle(ctx, 5.2, 1, 1.5, 'rgba(255,226,160,.55)');
        } else {
          ctx.shadowColor = 'rgba(255,222,150,.95)';
          ctx.shadowBlur = 6;
          fillCircle(ctx, 5.2, -1, 0.9, '#fff3c8');
          fillCircle(ctx, 5.2, 1, 0.9, '#fff3c8');
          ctx.shadowBlur = 0;
        }
        fillCircle(ctx, -5.3, -0.8, 0.7, 'rgba(255,98,72,.85)');
        fillCircle(ctx, -5.3, 0.9, 0.7, 'rgba(255,98,72,.85)');
      }
      ctx.restore();
    }
  }
}

/* فهرست اشیای صحنه (ساختمان‌ها و درخت‌ها) برای رسم عمق‌محور
   فهرست مرتب‌شده کش می‌شود و فقط وقتی نقشه عوض شود دوباره ساخته می‌شود */
let _sceneCacheKey = null;
let _sceneCacheObjs = null;

function collectSceneObjects() {
  if (_sceneCacheObjs && _sceneCacheKey === sceneVersion) return _sceneCacheObjs;
  const objs = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const t = state.grid[idx(x, y)];
      if (t.water) continue;
      if (t.b) {
        if (t.b.type === 'road') continue;
        objs.push({ kind: 'b', b: t.b, x, y, d: x + y, k: x - y });
      } else if (t.tree) {
        objs.push({ kind: 't', tree: t.tree, x, y, d: x + y, k: x - y });
      }
    }
  }
  objs.sort((a, b) => (a.d - b.d) || (a.k - b.k));
  _sceneCacheKey = sceneVersion;
  _sceneCacheObjs = objs;
  return objs;
}

function drawSceneObjects(ctx, lightsOnly) {
  const objs = collectSceneObjects();
  const c = View.cull;
  if (lightsOnly) {
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.kind !== 'b') continue;
      const px = (o.x - o.y) * HW, py = (o.x + o.y + 1) * HH;
      if (c && (px < c.x0 - 96 || px > c.x1 + 96 || py < c.y0 - 200 || py > c.y1 + 60)) continue;
      const b = o.b;
      if (b.type === 'water' || b.type === 'factory' || b.type === 'power' || b.type === 'shop' || b.type === 'house' || b.type === 'school' || b.type === 'park') {
        drawBuilding(ctx, b, px, py, { lightsOnly: true, time: View.time });
      }
    }
    return;
  }
  for (let i = 0; i < objs.length; i++) {
    const o = objs[i];
    const px = (o.x - o.y) * HW, py = (o.x + o.y + 1) * HH;
    if (c && (px < c.x0 - 96 || px > c.x1 + 96 || py < c.y0 - 200 || py > c.y1 + 60)) continue;
    if (o.kind === 't') {
      drawTileTree(ctx, o.x, o.y, { tree: o.tree }, View.time);
      continue;
    }
    const b = o.b;
    const popT = clamp((b.anim === undefined ? 1 : b.anim) / 0.48, 0, 1);
    const sc = 0.42 + 0.58 * easeOutBack(popT);
    if (sc < 0.995) {
      ctx.save();
      ctx.translate(px, py + 2);
      ctx.scale(sc, sc);
      ctx.translate(-px, -(py + 2));
      drawBuilding(ctx, b, px, py, { lightsOnly: false, time: View.time });
      ctx.restore();
    } else {
      drawBuilding(ctx, b, px, py, { lightsOnly: false, time: View.time });
    }
  }
}

/* محدوده‌ی تأثیر ساختمان‌های خدماتی/صنعتی روی نقشه */
function drawInfluence(ctx) {
  const tool = state.tool;
  const r = RADII[tool];
  if (!r || !View.hover.active || !inMap(View.hover.x, View.hover.y)) return;
  const c = cellWorld(View.hover.x, View.hover.y);
  const good = tool === 'park' || tool === 'school';
  const n = 64;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const ta = Math.cos(a) * r, tb = Math.sin(a) * r;
    const wx = c.x + (ta - tb) * HW, wy = c.y + (ta + tb) * HH;
    if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
  }
  ctx.closePath();
  ctx.fillStyle = good ? 'rgba(111,196,132,.09)' : 'rgba(229,107,77,.075)';
  ctx.fill();
  const px = 1 / View.zoom;
  ctx.setLineDash([8 * px, 7 * px]);
  ctx.lineDashOffset = -View.time * 18 * px;
  ctx.lineWidth = 1.7 * px;
  ctx.strokeStyle = good ? 'rgba(244,255,238,.72)' : 'rgba(255,225,210,.66)';
  ctx.stroke();
  ctx.restore();
}
