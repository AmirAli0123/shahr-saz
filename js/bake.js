'use strict';

/* ============================================================
   بافت ایستا (Bake): زمین، رودخانه و جاده‌ها یک‌بار روی بوم‌های
   جدا رسم می‌شوند و هر فریم فقط تصویر آماده روی صحنه کپی می‌شود.
   این کار بار اصلی رندر (صدها کاشی، خطوط و سایه‌ها) را حذف می‌کند.
   ============================================================ */
const WorldBake = {
  key: '',
  roadKey: '',
  g: null,        // بوم زمین: کف الماسی + چمن + آب + ساحل
  r: null,        // بوم جاده‌ها: جاده، بلوار، میدان، خط توقف و پایه‌ی چراغ‌ها
  gx: 0, gy: 0, gw: 0, gh: 0, scale: 1,
  waterTiles: [],
  groundMs: 0, roadMs: 0,

  ensure() {
    if (!state || !state.grid) return;
    const lite = typeof Perf !== 'undefined' && Perf.lite;
    const marginX = 170, top = 120, bottom = 210;
    const gw = 2 * N * HW + marginX * 2;
    const gh = N * TH + top + bottom;
    const gx = -N * HW - marginX, gy = -top;
    // سقف اندازه‌ی بافت: بوم‌های خیلی بزرگ (بیش از ~۲٫۶ مگاپیکسل) در بعضی مرورگرها
    // و پردازنده‌های گرافیکی نرم‌افزاری هنگام کپی هر فریم کند می‌شوند؛ این سقف آن را حذف می‌کند.
    const maxPixels = lite ? 2200000 : 2600000;
    const maxDim = lite ? 2048 : 2280;
    const want = lite ? 1.15 : Math.max(1.3, Math.min(2.1, View.pxRatio * 1.35));
    let scale = Math.min(want, Math.sqrt(maxPixels / (gw * gh)), maxDim / Math.max(gw, gh));
    scale = clamp(scale, 0.7, 2.2);
    const key = N + '|' + state.seed + '|' + scale.toFixed(2);
    if (this.key !== key || !this.g || this.gw !== gw || this.gh !== gh) {
      this.bakeGround(key, gx, gy, gw, gh, scale);
    }
    const rkey = key + '|' + roadVersion;
    if (this.roadKey !== rkey || !this.r) {
      this.bakeRoads(rkey, gx, gy, gw, gh, scale);
    }
  },

  makeCanvas(gw, gh, scale) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(gw * scale));
    c.height = Math.max(1, Math.ceil(gh * scale));
    const ctx = c.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, -this.gx * scale, -this.gy * scale);
    return { c, ctx };
  },

  bakeGround(key, gx, gy, gw, gh, scale) {
    this.gx = gx; this.gy = gy; this.gw = gw; this.gh = gh; this.scale = scale;
    const { c, ctx } = this.makeCanvas(gw, gh, scale);
    const t0 = performance.now();
    drawBaseDiamond(ctx);
    const waterTiles = [];
    for (let d = 0; d <= 2 * N - 2; d++) {
      const x0 = Math.max(0, d - (N - 1)), x1 = Math.min(N - 1, d);
      for (let x = x0; x <= x1; x++) {
        const y = d - x;
        const tile = state.grid[idx(x, y)];
        drawTileGround(ctx, x, y, tile, 0);
        if (tile.water) {
          waterTiles.push([x, y, hash2(x, y, 140), hash2(x, y, 160), hash2(x, y, 180)]);
        }
      }
    }
    this.g = c;
    this.waterTiles = waterTiles;
    this.key = key;
    this.groundMs = performance.now() - t0;
    if (typeof Perf !== 'undefined') Perf.bakeMs = this.groundMs;
  },

  bakeRoads(rkey, gx, gy, gw, gh, scale) {
    const { c, ctx } = this.makeCanvas(gw, gh, scale);
    const t0 = performance.now();
    const traffic = [];
    for (let d = 0; d <= 2 * N - 2; d++) {
      const x0 = Math.max(0, d - (N - 1)), x1 = Math.min(N - 1, d);
      for (let x = x0; x <= x1; x++) {
        const y = d - x;
        const b = state.grid[idx(x, y)].b;
        if (!b || !isRoadType(b.type)) continue;
        drawRoadTile(ctx, x, y);
        if (typeof trafficPoleSpecs === 'function') {
          const poles = trafficPoleSpecs(x, y);
          for (let i = 0; i < poles.length; i++) traffic.push(poles[i]);
        }
      }
    }
    this.r = c;
    this.roadKey = rkey;
    this.roadMs = performance.now() - t0;
    if (typeof Traffic !== 'undefined' && Traffic) {
      Traffic.poles = traffic;
      Traffic.dirty = true;
    }
  },

  drawGround(ctx) {
    this.ensure();
    if (this.g) ctx.drawImage(this.g, this.gx, this.gy, this.gw, this.gh);
  },

  drawRoads(ctx) {
    if (this.r) ctx.drawImage(this.r, this.gx, this.gy, this.gw, this.gh);
  },

  /* برق‌برق ملایم آب روی بافت ایستا (فقط حالت کامل و نمای نزدیک) */
  drawWaterSparkle(ctx, time) {
    if (typeof Perf !== 'undefined' && Perf.lite) return;
    if (View.zoom < 0.5 || !this.waterTiles.length) return;
    const c = View.cull;
    for (let i = 0; i < this.waterTiles.length; i++) {
      const w = this.waterTiles[i];
      const cx = (w[0] - w[1]) * HW, cy = (w[0] + w[1] + 1) * HH;
      if (c && (cx < c.x0 - 30 || cx > c.x1 + 30 || cy < c.y0 - 24 || cy > c.y1 + 24)) continue;
      const tw = Math.sin(time * 1.35 + w[2] * TAU);
      if (tw > 0.55) {
        const px = cx + (w[3] - 0.5) * HW * 1.15, py = cy + (w[4] - 0.5) * HH * 1.05;
        fillEllipse(ctx, px, py, 2.8, 1.05, `rgba(255,255,255,${((tw - 0.55) / 0.45 * 0.7).toFixed(3)})`);
      }
      const tw2 = Math.sin(time * 1.75 + w[4] * TAU + 1.3);
      if (tw2 > 0.62) {
        const px = cx + (w[2] - 0.5) * HW * 0.9, py = cy + (w[3] - 0.5) * HH * 0.9;
        fillEllipse(ctx, px, py, 2.2, 0.9, `rgba(255,255,255,${((tw2 - 0.62) / 0.38 * 0.55).toFixed(3)})`);
      }
    }
  }
};
