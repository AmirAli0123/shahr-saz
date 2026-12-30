'use strict';

/* ============================================================
   شهرساز | تپه‌سبز — هسته رندر: دوربین، رنگ و احجام پایه
   ============================================================ */
const TAU = Math.PI * 2;

const View = {
  canvas: null,
  ctx: null,
  dpr: 1,          // تراکم پیکسلی مؤثر (سقف‌دار)
  pxRatio: 1,      // نسبت پیکسل بوم به واحد منطقی (شامل مقیاس حالت بهینه)
  renderScale: 1,  // مقیاس داخلی رندر (در حالت بهینه کمتر از ۱)
  w: 1280,
  h: 720,
  zoom: 0.8,
  minZoom: 0.42,
  maxZoom: 1.55,
  camX: 0,
  camY: 0,
  time: 0,
  cull: null,      // محدوده‌ی دید در مختصات جهان (برای حذف رسم بیرون از کادر)
  sky: { night: 0, dusk: 0, dawn: 0, sunT: -1 },
  hover: { x: -1, y: -1, active: false, valid: false, reason: '' },
  pointer: { x: 0, y: 0, inside: false },
  initialized: false
};

/* ---------- رنگ ---------- */
const _rgbCache = new Map();

function hexToRgb(hex) {
  if (_rgbCache.has(hex)) return _rgbCache.get(hex);
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const num = parseInt(h, 16);
  const arr = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  _rgbCache.set(hex, arr);
  return arr;
}

function toHex2(v) {
  v = clamp(Math.round(v), 0, 255);
  return (v < 16 ? '0' : '') + v.toString(16);
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  t = clamp(t, 0, 1);
  return '#' + toHex2(ca[0] + (cb[0] - ca[0]) * t) + toHex2(ca[1] + (cb[1] - ca[1]) * t) + toHex2(ca[2] + (cb[2] - ca[2]) * t);
}

function shade(hex, amt) {
  return amt >= 0 ? mixHex(hex, '#ffffff', amt) : mixHex(hex, '#000000', -amt);
}

function rgba(hex, a) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

/* ---------- رسم‌های پایه ---------- */
function poly(ctx, pts, fill, stroke, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function strokeLine(ctx, x1, y1, x2, y2, color, lw = 1, dash) {
  ctx.save();
  ctx.beginPath();
  if (dash) ctx.setLineDash(dash);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

function fillCircle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function fillEllipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function lerpPt(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/* پنجره روی دیوار ایزومتریک: A و B دو سر پایین دیوار، t0..t1 عرض و h0..h1 ارتفاع از زمین */
function wallQuad(ctx, A, B, t0, t1, h0, h1, fill, stroke, lw = 1) {
  const p0 = lerpPt(A, B, t0), p1 = lerpPt(A, B, t1);
  poly(ctx, [
    [p0[0], p0[1] - h0], [p1[0], p1[1] - h0],
    [p1[0], p1[1] - h1], [p0[0], p0[1] - h1]
  ], fill, stroke, lw);
}

function pane(ctx, A, B, t0, t1, h0, h1, lit, opts = {}) {
  const fill = lit ? '#ffcf70' : (opts.fill || '#95c2d4');
  const frame = lit ? 'rgba(96,60,28,.62)' : (opts.frame || '#6c5039');
  wallQuad(ctx, A, B, t0, t1, h0, h1, fill, frame, opts.lw || 1.05);
  const p0 = lerpPt(A, B, t0), p1 = lerpPt(A, B, t1);
  const tm = (t0 + t1) / 2;
  const pm = lerpPt(A, B, tm);
  if (opts.vbar !== false && (t1 - t0) > 0.13) {
    strokeLine(ctx, pm[0], pm[1] - h0, pm[0], pm[1] - h1, frame, 0.8);
  }
  if (opts.hbar !== false && (h1 - h0) > 6.5) {
    const hm = (h0 + h1) / 2;
    strokeLine(ctx, p0[0], p0[1] - hm, p1[0], p1[1] - hm, frame, 0.75);
  }
}

/* منشور ایزومتریک: پایه در (cx,cy) با نیم‌عرض f از کاشی و ارتفاع h */
function prism(ctx, cx, cy, f, h, pal, opts = {}) {
  const rx = f * TW, ry = f * TH;
  const W = [cx - rx, cy], S = [cx, cy + ry], E = [cx + rx, cy], N = [cx, cy - ry];
  const Wt = [W[0], W[1] - h], St = [S[0], S[1] - h], Et = [E[0], E[1] - h], Nt = [N[0], N[1] - h];
  poly(ctx, [W, S, St, Wt], pal.left, opts.edge === false ? null : 'rgba(28,38,32,.12)', 0.9);
  poly(ctx, [S, E, Et, St], pal.right, opts.edge === false ? null : 'rgba(28,38,32,.12)', 0.9);
  if (!opts.noTop) {
    poly(ctx, [Nt, Et, St, Wt], pal.top, opts.topEdge || 'rgba(255,255,255,.28)', 0.9);
  }
  if (opts.highlight !== false) {
    strokeLine(ctx, Wt[0] + 0.8, Wt[1] + 1.2, St[0] - 0.5, St[1] - 0.9, 'rgba(255,255,255,.3)', 0.9);
    strokeLine(ctx, S[0], S[1] - 1, St[0], St[1] + 1, 'rgba(255,255,255,.14)', 0.8);
  }
  return { cx, cy, f, h, rx, ry, W, S, E, N, Wt, St, Et, Nt, topY: cy - h, apexBase: [cx, cy - h] };
}

/* سقف هرمی با پیش‌آمدگی لبه */
function pyramidRoof(ctx, g, rh, color, opts = {}) {
  const ex = opts.overhang !== undefined ? opts.overhang : 3;
  const W = [g.Wt[0] - ex, g.Wt[1] + ex * 0.55];
  const S = [g.St[0], g.St[1] + ex];
  const E = [g.Et[0] + ex, g.Et[1] + ex * 0.55];
  const apex = [g.cx, g.cy - g.h - rh];
  poly(ctx, [W, S, apex], opts.light || shade(color, 0.12), 'rgba(40,25,18,.16)', 0.85);
  poly(ctx, [S, E, apex], opts.dark || shade(color, -0.17), 'rgba(40,25,18,.16)', 0.85);
  strokeLine(ctx, apex[0], apex[1], S[0], S[1], 'rgba(255,255,255,.2)', 0.9);
  return apex;
}

/* استوانه ایزومتریک؛ baseY مرکز بیضی پایین */
function cylinder(ctx, cx, baseY, rxTop, ryTop, rxBot, ryBot, h, pal, opts = {}) {
  const topY = baseY - h;
  ctx.save();
  ctx.beginPath();
  if (rxTop === rxBot && ryTop === ryBot) {
    ctx.moveTo(cx - rxTop, topY);
    ctx.lineTo(cx - rxBot, baseY);
    ctx.ellipse(cx, baseY, rxBot, ryBot, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rxTop, topY);
    ctx.closePath();
  } else {
    ctx.moveTo(cx - rxTop, topY);
    ctx.lineTo(cx - rxBot, baseY);
    ctx.ellipse(cx, baseY, rxBot, ryBot, 0, Math.PI, 0, true);
    ctx.lineTo(cx + rxTop, topY);
    ctx.closePath();
  }
  const grad = ctx.createLinearGradient(cx - Math.max(rxTop, rxBot), 0, cx + Math.max(rxTop, rxBot), 0);
  grad.addColorStop(0, pal.light);
  grad.addColorStop(0.42, pal.mid);
  grad.addColorStop(1, pal.dark);
  ctx.fillStyle = grad;
  ctx.fill();
  if (opts.edge !== false) {
    ctx.strokeStyle = opts.edgeColor || 'rgba(28,38,32,.18)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.restore();
  // کلاهک بالا
  ctx.beginPath();
  ctx.ellipse(cx, topY, rxTop, ryTop, 0, 0, TAU);
  ctx.fillStyle = pal.top;
  ctx.fill();
  if (pal.rim) {
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  if (opts.inner) {
    ctx.beginPath();
    ctx.ellipse(cx, topY + (opts.innerDy || 0), rxTop * 0.66, ryTop * 0.64, 0, 0, TAU);
    ctx.fillStyle = opts.inner;
    ctx.fill();
  }
  return { topY, cx };
}

/* سایه و کف‌پوش ساختمان */
function drawShadow(ctx, cx, cy, f, alpha = 0.2, dx = 6, dy = 4) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx + dx, cy + dy, f * TW * 1.02, f * TH * 0.86, 0, 0, TAU);
  ctx.fillStyle = `rgba(22,42,32,${alpha})`;
  ctx.fill();
  ctx.restore();
}

function drawFootprint(ctx, cx, cy, f, color = '#e9dfc7') {
  const rx = f * TW * 1.12, ry = f * TH * 1.12;
  poly(ctx, [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]], color, 'rgba(255,255,255,.3)', 0.8);
}

/* ---------- دوربین ---------- */
function initCanvas(canvas) {
  View.canvas = canvas;
  View.ctx = canvas.getContext('2d', { alpha: false });
  View.minZoom = (typeof Device !== 'undefined' && Device.isMobile) ? 0.34 : 0.42;
  resizeCanvas();
  window.addEventListener('resize', () => {
    resizeCanvas();
    if (View.initialized) clampCamera();
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      resizeCanvas();
      if (View.initialized) clampCamera();
    }, 120);
  });
  // نوار آدرس مرورگر گوشی با ظاهر/محو شدن، visualViewport را تغییر می‌دهد
  if (window.visualViewport) {
    let vvTimer = 0;
    window.visualViewport.addEventListener('resize', () => {
      if (vvTimer) clearTimeout(vvTimer);
      vvTimer = setTimeout(() => {
        vvTimer = 0;
        resizeCanvas();
        if (View.initialized) clampCamera();
      }, 90);
    });
  }
  View.initialized = true;
}

function resizeCanvas() {
  const w = Math.max(320, window.innerWidth || 320);
  const h = Math.max(360, window.innerHeight || 360);
  View.w = w;
  View.h = h;
  const lite = typeof Perf !== 'undefined' && Perf.lite;
  const rawDpr = window.devicePixelRatio || 1;
  // سقف تراکم پیکسلی + سقف تعداد پیکسل کل بوم:
  // حالت عادی: حداکثر ۱٫۵ برابر (به‌جای ۲) و حداکثر ~۴ میلیون پیکسل
  // حالت بهینه: حداکثر ۱ برابر × ۰٫۷۲ و حداکثر ~۶۵۰ هزار پیکسل → بار بسیار کمتر روی GPU/CPU
  let ratio = lite ? Math.min(rawDpr, 1) * 0.72 : Math.min(rawDpr, 1.5);
  const maxPixels = lite ? 650000 : 4000000;
  const area = Math.max(1, w * h);
  if (area * ratio * ratio > maxPixels) ratio = Math.sqrt(maxPixels / area);
  ratio = Math.max(0.4, ratio);
  View.dpr = lite ? Math.min(rawDpr, 1) : Math.min(rawDpr, 1.5);
  View.renderScale = ratio / (lite ? Math.min(rawDpr, 1) : Math.min(rawDpr, 1.5));
  View.pxRatio = ratio;
  const c = View.canvas;
  const bw = Math.max(1, Math.round(w * View.pxRatio));
  const bh = Math.max(1, Math.round(h * View.pxRatio));
  if (c.width !== bw) c.width = bw;
  if (c.height !== bh) c.height = bh;
}

function screenToWorld(sx, sy) {
  return { x: (sx - View.camX) / View.zoom, y: (sy - View.camY) / View.zoom };
}

function worldToScreen(wx, wy) {
  return { x: wx * View.zoom + View.camX, y: wy * View.zoom + View.camY };
}

function screenToTile(sx, sy) {
  const w = screenToWorld(sx, sy);
  const u = w.x / HW, v = w.y / HH;
  return { x: Math.floor((v + u) / 2), y: Math.floor((v - u) / 2) };
}

function tileScreenPoint(x, y) {
  const p = cellWorld(x, y);
  return worldToScreen(p.x, p.y);
}

function clampCamera() {
  if (!state) return;
  let wx = clamp((View.w / 2 - View.camX) / View.zoom, -N * HW - 130, N * HW + 130);
  let wy = clamp((View.h / 2 - View.camY) / View.zoom, -70, N * TH + 150);
  View.camX = View.w / 2 - wx * View.zoom;
  View.camY = View.h / 2 - wy * View.zoom;
}

function fitCamera() {
  const w = View.w, h = View.h;
  const compact = w <= 940;
  const short = compact && h < 540; // گوشی در حالت افقی
  const topPad = compact ? (short ? 102 : 178) : 96;
  const bottomPad = compact ? (short ? 112 : 146) : 162;
  const availW = w * (compact ? 0.98 : 0.9);
  const availH = Math.max(160, h - topPad - bottomPad);
  const fit = Math.min(availW / (N * TW), availH / (N * TH));
  View.zoom = clamp(fit, View.minZoom, 1.04);
  const targetY = (topPad + h - bottomPad) / 2;
  // مرکز دوربین روی مرکز شهرک آغازین (برای نقشه‌ی متوسط همان کاشی ۹،۹ قبلی)
  const sc = typeof startCenter === 'function' ? startCenter() : { x: Math.floor(N / 2) - 1, y: Math.floor(N / 2) - 1 };
  const center = cellWorld(sc.x, sc.y);
  View.camX = w / 2 - center.x * View.zoom;
  View.camY = targetY - center.y * View.zoom;
  clampCamera();
}

function zoomAt(factor, sx, sy) {
  const nz = clamp(View.zoom * factor, View.minZoom, View.maxZoom);
  if (nz === View.zoom) return;
  const wx = (sx - View.camX) / View.zoom;
  const wy = (sy - View.camY) / View.zoom;
  View.zoom = nz;
  View.camX = sx - wx * nz;
  View.camY = sy - wy * nz;
  clampCamera();
}

function setZoomFromCenter(factor) {
  zoomAt(factor, View.w / 2, View.h / 2);
}
