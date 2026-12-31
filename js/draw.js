'use strict';

/* ============================================================
   صحنه‌آرایی: ترکیب لایه‌ها، پیش‌نمایش ساخت، نشانگرها و جلوه‌ها
   ============================================================ */
const FONT_STACK = 'Vazirmatn, "Segoe UI", Tahoma, sans-serif';

function initRenderer(canvas) {
  initCanvas(canvas);
  initSky();
}

function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/* به‌روزرسانی انیمیشن‌های بصری در هر فریم (مستقل از توقف زمان) */
function advanceFrame(dt) {
  View.time += dt;
  if (state) {
    for (let i = 0; i < state.grid.length; i++) {
      const b = state.grid[i].b;
      if (!b) continue;
      if (b.anim < 1) b.anim = Math.min(1, b.anim + dt * 2.6);
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 0.2);
    }
  }
  FX.update(dt);
  emitAmbientFx(dt);
  if (typeof Traffic !== 'undefined') Traffic.update(dt);
}

/* ---------- لایه‌های زمین ---------- */
function drawGroundLayer(ctx) {
  const c = View.cull;
  for (let d = 0; d <= 2 * N - 2; d++) {
    const x0 = Math.max(0, d - (N - 1));
    const x1 = Math.min(N - 1, d);
    for (let x = x0; x <= x1; x++) {
      const y = d - x;
      if (c) {
        const px = (x - y) * HW, py = (x + y + 1) * HH;
        if (px < c.x0 - 80 || px > c.x1 + 80 || py < c.y0 - 50 || py > c.y1 + 50) continue;
      }
      drawTileGround(ctx, x, y, state.grid[idx(x, y)], View.time);
    }
  }
}

function drawRoadLayer(ctx) {
  for (let i = 0; i < state.grid.length; i++) {
    const b = state.grid[i].b;
    if (!b || !isRoadType(b.type)) continue;
    drawRoadTile(ctx, b.x, b.y);
  }
}

/* ---------- هاله‌ی گرادیانی کش‌شده (یک‌بار ساخته می‌شود؛ ارزان‌تر از گرادیان شعاعی هر فریم) ---------- */
const _glowSprites = new Map();
function glowSprite(rgb) {
  let cv = _glowSprites.get(rgb);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = 96; cv.height = 96;
  const g = cv.getContext('2d');
  const rad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  rad.addColorStop(0, `rgba(${rgb},.92)`);
  rad.addColorStop(0.18, `rgba(${rgb},.52)`);
  rad.addColorStop(0.45, `rgba(${rgb},.2)`);
  rad.addColorStop(0.72, `rgba(${rgb},.06)`);
  rad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = rad;
  g.fillRect(0, 0, 96, 96);
  _glowSprites.set(rgb, cv);
  return cv;
}

/* هاله‌ی چراغ‌های روشن شبانه: اسپرایت گرادیانی کش‌شده به‌جای دایره‌های تخت */
function drawNightRoadLamps(ctx) {
  const c = View.cull;
  const lite = Perf.lite;
  const warm = glowSprite('255,194,104');
  const warmSoft = glowSprite('255,214,132');
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const px = (x - y) * HW, py = (x + y + 1) * HH;
      if (c && (px < c.x0 - 64 || px > c.x1 + 64 || py < c.y0 - 60 || py > c.y1 + 60)) continue;
      const b = state.grid[idx(x, y)].b;
      if (!b || !isRoadType(b.type)) continue;
      const h = hash2(x, y, 977);
      const type = b.type;
      const threshold = type === 'avenue' ? 0.62 : (type === 'roundabout' ? 0.55 :
        (type === 'highway' || type === 'freeway') ? 0.44 : (type === 'green' ? 0.38 : (type === 'alley' ? 0.22 : 0.3)));
      if (h > threshold) continue;
      const side = hash2(x, y, 983) > 0.5 ? 1 : -1;
      const off = type === 'avenue' ? 22 : ((type === 'highway' || type === 'freeway') ? 24 : (type === 'alley' ? 10 : 16));
      const lx = px + side * off, ly = py - (type === 'alley' ? 2 : 3);
      const k = type === 'alley' ? 0.72 : ((type === 'avenue' || type === 'highway' || type === 'freeway') ? 1.2 : 1);
      if (lite) {
        fillCircle(ctx, lx, ly, 11 * k, 'rgba(255,200,112,.15)');
        fillCircle(ctx, lx, ly, 1.5, 'rgba(255,238,196,.92)');
      } else {
        const w = 88 * k, hh = 56 * k;
        ctx.drawImage((x + y) % 3 === 0 ? warmSoft : warm, lx - w / 2, ly - hh / 2, w, hh);
        // چشمه‌ی کوچک چراغ
        fillEllipse(ctx, lx, ly, 2.2, 1.5, 'rgba(255,246,214,.96)');
        // بازتاب عمودی کوتاه روی آسفالت
        const grd = 0.1;
        fillEllipse(ctx, lx, ly + 7 * k, 7 * k, 3.2 * k, `rgba(255,206,124,${grd})`);
      }
    }
  }
}

/* ---------- خط دور کاشی ---------- */
function drawTileOutline(ctx, x, y, stroke, fill, opts = {}) {
  const p = cellWorld(x, y);
  const dia = tileDiamond(p.x, p.y, opts.scale || 0.95);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dia[0][0], dia[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(dia[i][0], dia[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.lineWidth = (opts.lw || 2.2) / View.zoom;
  ctx.strokeStyle = stroke;
  if (opts.dash) {
    ctx.setLineDash(opts.dash.map(v => v / View.zoom));
    ctx.lineDashOffset = (opts.dashOffset || 0) / View.zoom;
  }
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/* ---------- متن روی بوم ---------- */
function drawChip(ctx, wx, wy, text, textColor, bg, size, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 ${size}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  const tw = ctx.measureText(text).width;
  const pw = tw + 18, ph = size + 11;
  rrect(ctx, wx - pw / 2, wy - ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.fillText(text, wx, wy + 0.5);
  ctx.restore();
}

/* ---------- نشانگر انتخاب ---------- */
function drawSelection(ctx) {
  const sel = state.selected;
  if (!sel || !inMap(sel.x, sel.y)) return;
  const t = state.grid[idx(sel.x, sel.y)];
  if (!t.b) return;
  const b = t.b;
  const pulse = 0.5 + 0.5 * Math.sin(View.time * 4.2);
  drawTileOutline(ctx, sel.x, sel.y, `rgba(255,226,150,${0.8 + 0.2 * pulse})`, `rgba(255,216,120,${0.07 + 0.05 * pulse})`, {
    lw: 2.6, dash: [9, 5], dashOffset: -View.time * 16
  });
  if (b.flash > 0.02) {
    const fl = clamp(b.flash, 0, 1);
    drawTileOutline(ctx, sel.x, sel.y, `rgba(255,236,170,${fl * 0.9})`, `rgba(255,220,130,${fl * 0.12})`, { scale: 1.02 + (1 - fl) * 0.25, lw: 2 });
  }
  const p = cellWorld(sel.x, sel.y);
  const bob = Math.sin(View.time * 3.4) * 3;
  const my = p.y - buildingHeight(b) - 12 + bob;
  ctx.save();
  // سایه‌ی نشانگر (به‌جای shadowBlur پرهزینه، یک دایره‌ی محو ساده)
  fillEllipse(ctx, p.x + 1, my + 14, 8, 3, 'rgba(15,32,27,.22)');
  fillEllipse(ctx, p.x + 1, my + 3.5, 10.5, 9.5, 'rgba(15,32,27,.18)');
  // سوزن نشانگر
  poly(ctx, [[p.x - 7, my + 6], [p.x + 7, my + 6], [p.x, my + 16]], '#1c3932', 'rgba(255,255,255,.3)', 1);
  fillCircle(ctx, p.x, my, 9.5, '#1f4a41');
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd77a';
  ctx.beginPath();
  ctx.arc(p.x, my, 9.5, 0, TAU);
  ctx.stroke();
  fillCircle(ctx, p.x, my, 3.4, '#ffe29a');
  ctx.restore();
}

/* ---------- پیش‌نمایش ساخت ---------- */
function drawGhost(ctx) {
  if (!View.hover.active || !state) return;
  const x = View.hover.x, y = View.hover.y;
  if (!inMap(x, y)) return;
  const tool = state.tool;
  const t = state.grid[idx(x, y)];

  if (tool === 'hand') {
    if (t.b) {
      drawTileOutline(ctx, x, y, 'rgba(255,251,238,.86)', 'rgba(255,250,235,.09)', {
        lw: 1.9, dash: [7, 5], dashOffset: -View.time * 12
      });
    }
    return;
  }

  if (tool === 'bulldoze') {
    if (t.b) {
      const pulse = 0.5 + 0.5 * Math.sin(View.time * 6.2);
      drawTileOutline(ctx, x, y, `rgba(255,196,172,${0.85 + 0.15 * pulse})`, `rgba(222,84,60,${0.22 + 0.08 * pulse})`, { lw: 2.5, scale: 0.97 });
      const p = cellWorld(x, y);
      const refund = Math.round(t.b.invested * REFUND_RATE);
      const my = p.y - buildingHeight(t.b) - 15;
      drawChip(ctx, p.x, my, `تخریب  +${faNum(refund)}`, '#ffd8c8', 'rgba(96,32,23,.9)', 12);
    } else if (!t.water) {
      drawTileOutline(ctx, x, y, 'rgba(255,214,196,.35)', null, { lw: 1.5, dash: [4, 6] });
    }
    return;
  }

  const valid = View.hover.valid;
  const pulse = 0.5 + 0.5 * Math.sin(View.time * 6);
  drawTileOutline(ctx, x, y,
    valid ? 'rgba(255,252,236,.95)' : 'rgba(255,180,156,.95)',
    valid ? `rgba(255,245,208,${0.09 + 0.08 * pulse})` : 'rgba(229,86,64,.25)',
    { lw: 2.3, dash: valid ? [8, 5] : [5, 4], dashOffset: -View.time * 20 });

  if (t.b || t.water) return;
  if (isRoadType(tool)) {
    ctx.save();
    ctx.globalAlpha = valid ? 0.72 : 0.34;
    drawRoadShape(ctx, x, y, [], tool);
    ctx.restore();
    return;
  }

  const p = cellWorld(x, y);
  const gb = { type: tool, level: 1, seed: 20240607, anim: 1, flash: 0 };
  ctx.save();
  ctx.globalAlpha = valid ? 0.82 : 0.34;
  if (!valid && !Perf.lite && ctx.filter !== undefined) ctx.filter = 'grayscale(65%)';
  drawBuilding(ctx, gb, p.x, p.y, { time: View.time });
  ctx.restore();

  if (valid) {
    const def = DEFS[tool];
    if (def && def.cost > 0) {
      const my = p.y - buildingHeight(gb) - 12 + Math.sin(View.time * 3) * 2;
      drawChip(ctx, p.x, my, `−${faNum(def.cost)} سکه`, '#ffe4a3', 'rgba(16,40,34,.82)', 11.5, 0.92);
    }
  }
}

/* ---------- ذره‌ها ---------- */
function drawStar(ctx, x, y, r, inner, rot) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + i * Math.PI / 4;
    const rr = i % 2 === 0 ? r : inner;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawParticles(ctx) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const k = clamp(p.life / p.max, 0, 1);
    let a;
    if (p.kind === 'smoke' || p.kind === 'puff') {
      a = (p.alpha || 0.4) * clamp((1 - k) * 4.5, 0, 1) * clamp(k * 2.2, 0, 1);
    } else {
      a = (p.alpha === undefined ? 0.95 : p.alpha) * clamp(k * 1.6, 0, 1);
    }
    if (a <= 0.004) continue;
    ctx.save();
    ctx.globalAlpha = clamp(a, 0, 1);
    if (p.kind === 'smoke' || p.kind === 'puff') {
      fillCircle(ctx, p.x, p.y, p.size, rgba(p.color, p.kind === 'smoke' ? 0.72 : 0.85));
      fillCircle(ctx, p.x - p.size * 0.28, p.y - p.size * 0.26, p.size * 0.62, 'rgba(255,255,255,.24)');
      if (p.kind === 'smoke') fillCircle(ctx, p.x + p.size * 0.3, p.y + p.size * 0.22, p.size * 0.5, rgba(p.color, 0.45));
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      drawStar(ctx, p.x, p.y, p.size * (1.25 + 0.45 * k), p.size * 0.36, p.rot);
      ctx.fill();
      fillCircle(ctx, p.x, p.y, p.size * 0.55, '#ffffff');
    } else if (p.kind === 'rect') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size, -p.size * 0.62, p.size * 2, p.size * 1.24);
    } else {
      fillCircle(ctx, p.x, p.y, p.size, p.color);
      fillCircle(ctx, p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.38, 'rgba(255,255,255,.45)');
    }
    ctx.restore();
  }
}

function drawPopups(ctx) {
  for (let i = 0; i < popups.length; i++) {
    const p = popups[i];
    if (p.delay > 0) continue;
    const age = 1 - p.life / p.maxLife;
    const pop = age < 0.2 ? easeOutBack(age / 0.2) : 1;
    const fade = clamp((p.life / p.maxLife) * 3.2, 0, 1);
    const isGold = p.kind === 'gold';
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(p.x, p.y);
    ctx.scale(pop, pop);
    ctx.font = `800 ${p.size + (isGold ? 3 : 0)}px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    const tw = ctx.measureText(p.text).width;
    const pw = tw + 20, ph = p.size + (isGold ? 18 : 12);
    rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = isGold ? 'rgba(72,46,10,.92)' : 'rgba(16,38,34,.84)';
    ctx.fill();
    ctx.strokeStyle = isGold ? 'rgba(255,214,120,.65)' : 'rgba(255,255,255,.2)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 0.5);
    ctx.restore();
  }
}

function drawScreenParticles(ctx) {
  for (let i = 0; i < screenParticles.length; i++) {
    const p = screenParticles[i];
    const a = clamp(p.life / 0.8, 0, 1);
    if (a <= 0.005) continue;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    const squash = 0.35 + 0.65 * Math.abs(Math.cos(p.phase + p.life * p.sway * 1.6));
    ctx.scale(1, squash);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
}

/* آتش‌بازی: راکت در حال اوج‌گیری و جرقه‌های دنباله‌دار */
function drawFireworks(ctx) {
  if (!fireworks.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < fireworks.length; i++) {
    const p = fireworks[i];
    if (p.delay > 0) continue;
    if (p.kind === 'rocket') {
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * 0.04, p.y + 13);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      fillCircle(ctx, p.x, p.y, 2.3, '#fff8e0');
    } else {
      const k = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = clamp(k * 1.3 + 0.12, 0, 1);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * (0.5 + 0.5 * k);
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * 0.075, p.y - p.vy * 0.075);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      if (k > 0.5) fillCircle(ctx, p.x, p.y, p.size * 0.7, '#fffbe8');
    }
  }
  ctx.restore();
}

/* ---------- ترکیب نهایی صحنه ---------- */
function drawScene() {
  if (!View.ctx || !state) return;
  const ctx = View.ctx;
  const sky = skyState(state.hour);
  View.sky = sky;
  const w = View.w, h = View.h;

  ctx.setTransform(View.pxRatio, 0, 0, View.pxRatio, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  drawSky(ctx, w, h, sky, View.time);

  // محدوده‌ی دید در مختصات جهان؛ اشیای بیرون کادر رسم نمی‌شوند
  const w0 = screenToWorld(0, 0), w1 = screenToWorld(w, h);
  View.cull = { x0: w0.x, y0: w0.y, x1: w1.x, y1: w1.y };

  // --- لایه‌ی جهان ---
  ctx.save();
  ctx.translate(View.camX, View.camY);
  ctx.scale(View.zoom, View.zoom);
  // زمین، آب و جاده‌ها به‌صورت بافت آماده (Bake) کپی می‌شوند؛ نه صدها کاشی در هر فریم
  WorldBake.drawGround(ctx);
  WorldBake.drawWaterSparkle(ctx, View.time);
  WorldBake.drawRoads(ctx);
  if (typeof drawSewageOutfalls === 'function') drawSewageOutfalls(ctx);
  if (typeof Traffic !== 'undefined') drawTrafficLamps(ctx, Traffic.poles, Traffic.clock, Perf.lite);
  drawCars(ctx);
  drawRiverBoats(ctx);
  drawInfluence(ctx);
  drawSceneObjects(ctx, false);
  if (typeof drawInfraPowerLines === 'function') drawInfraPowerLines(ctx);
  drawParticles(ctx);
  ctx.restore();

  // --- ته‌رنگ شب و غروب ---
  drawLightingOverlay(ctx, w, h, sky);

  // --- چراغ‌ها در شب ---
  const nightA = clamp((sky.night - 0.06) * 1.55, 0, 1);
  if (nightA > 0.012) {
    ctx.save();
    ctx.translate(View.camX, View.camY);
    ctx.scale(View.zoom, View.zoom);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = nightA;
    drawNightRoadLamps(ctx);
    drawSceneObjects(ctx, true);
    ctx.restore();
  }

  // --- نشانگرها و متن‌ها (روی ته‌رنگ شب، شفاف و خوانا) ---
  ctx.save();
  ctx.translate(View.camX, View.camY);
  ctx.scale(View.zoom, View.zoom);
  drawSelection(ctx);
  drawGhost(ctx);
  drawPopups(ctx);
  ctx.restore();

  drawScreenParticles(ctx);
  drawFireworks(ctx);
  if (!Perf.lite) drawVignette(ctx, w, h);
}
