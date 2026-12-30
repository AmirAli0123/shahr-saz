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
    case 'avenue': return 18;
    case 'roundabout': return 22;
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

/* ============================================================
   ترافیک: شبیه‌سازی سبک خودروها روی جاده، بلوار و میدان
   - هر خودرو روی یال‌های جهت‌دار بین کاشی‌های جاده‌ای حرکت می‌کند
   - در چهارراه‌های چراغ‌دار پشت خط توقف می‌ایستد و با سبز شدن می‌رود
   - در میدان به‌صورت قوسی دور میدان می‌زند و از خروجی دلخواه بیرون می‌آید
   ============================================================ */
const CAR_COLORS = [
  '#e35d45', '#f5ecdc', '#2a958a', '#f0b443', '#4f86b8', '#e07f9d',
  '#8c6cc0', '#3a9a5f', '#dfe4e6', '#c2473c', '#2f6f9e', '#f2914e',
  '#6b7785', '#f2d16b', '#3fa7b5'
];
const CAR_KINDS = ['sedan', 'sedan', 'sedan', 'hatch', 'hatch', 'taxi', 'van', 'suv', 'pickup'];
const RB_R = 0.325;      // شعاع خط گردش میدان (بر حسب کاشی؛ با RB_OUTER/RB_ISLAND در terrain.js هم‌خوان است)
const LANE_OFF = 4.0;    // فاصله‌ی خط عبور از محور (پیکسل جهان؛ رانندگی راست‌رو)

function isoUV(u, v) {
  return { x: (u - v) * HW, y: (u + v + 1) * HH };
}

const Traffic = {
  dirty: true,
  builtRoadVersion: -1,
  builtN: -1,
  clock: 0,
  cars: [],
  startEdges: [],
  poles: [],
  syncTimer: 0,
  desired: null,

  rebuild() {
    this.builtRoadVersion = roadVersion;
    this.builtN = N;
    this.dirty = false;
    const edges = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const t = state.grid[idx(x, y)];
        const b = t.b;
        if (!b || !isRoadType(b.type)) continue;
        const dirs = roadNeighbors(x, y);
        for (let i = 0; i < dirs.length; i++) {
          const dx = dirs[i][0], dy = dirs[i][1];
          if (!(dx > 0 || (dx === 0 && dy > 0))) continue; // هر یال بین دو کاشی یک‌بار
          const nx = x + dx, ny = y + dy;
          const nb = state.grid[idx(nx, ny)].b;
          if (b.type === 'roundabout' && nb.type === 'roundabout') continue;
          if (b.type !== 'roundabout') edges.push({ x, y, dx, dy });
          if (nb.type !== 'roundabout') edges.push({ x: nx, y: ny, dx: -dx, dy: -dy });
        }
      }
    }
    // حذف خودروهای یتیم (روی جاده‌ای که دیگر وجود ندارد)
    const valid = new Set(edges.map(e => e.x + ',' + e.y + ',' + e.dx + ',' + e.dy));
    this.cars = this.cars.filter(c => c.round || (c.s > 0.02 && valid.has(c.key)));
    this.startEdges = edges;
    this.desired = null;
    this.syncFleet(true);
  },

  /* ترکیب ناوگان بر اساس جمعیت شهر و اندازه‌ی شبکه */
  syncFleet(immediate) {
    if (!this.startEdges.length) { this.cars = []; this.desired = new Set(); return; }
    const lite = typeof Perf !== 'undefined' && Perf.lite;
    const density = clamp(0.36 + (state.pop || 0) / 230, 0.36, 0.95);
    const cap = lite ? 40 : 132;
    const cands = [];
    for (let i = 0; i < this.startEdges.length; i++) {
      const e = this.startEdges[i];
      const tb = state.grid[idx(e.x, e.y)].b;
      const avenue = tb && tb.type === 'avenue';
      const sig = hash2(e.x * 3 + e.dx, e.y * 5 + e.dy, 313);
      const prob = density * (avenue ? 1.12 : 1);
      if (sig < prob) cands.push({ e, sig, avenue });
    }
    cands.sort((a, b) => a.sig - b.sig);
    if (cands.length > cap) cands.length = cap;
    const desired = new Set();
    for (let i = 0; i < cands.length; i++) desired.add(cands[i].e.x + ',' + cands[i].e.y + ',' + cands[i].e.dx + ',' + cands[i].e.dy);
    // حذف خودروهای اضافه
    this.cars = this.cars.filter(c => c.round || desired.has(c.key));
    // افزودن خودروهای تازه (از مرکز کاشی با محوشدگی شروع می‌کنند)
    const have = new Set(this.cars.map(c => c.key));
    let added = 0;
    for (let i = 0; i < cands.length; i++) {
      const e = cands[i].e;
      const key = e.x + ',' + e.y + ',' + e.dx + ',' + e.dy;
      if (have.has(key)) continue;
      this.cars.push(this.makeCar(e, cands[i].avenue, 0));
      added++;
      if (!immediate && added >= 2) break;
    }
    this.desired = desired;
  },

  makeCar(e, avenue, startS) {
    const sig = hash2(e.x * 7 + e.dx, e.y * 11 + e.dy, 811);
    const kind = CAR_KINDS[Math.floor(hash2(e.x + 3, e.y + 7, 419) * CAR_KINDS.length) % CAR_KINDS.length];
    const col = kind === 'taxi' ? '#f2c13c' : CAR_COLORS[Math.floor(sig * CAR_COLORS.length) % CAR_COLORS.length];
    let seed = (Math.floor(hash2(e.x, e.y, 733) * 4294967296) ^ (e.dx * 2654435761) ^ (e.dy * 40503)) >>> 0;
    const baseSpeed = avenue ? 0.4 : 0.3;
    return {
      key: e.x + ',' + e.y + ',' + e.dx + ',' + e.dy,
      x: e.x, y: e.y, dx: e.dx, dy: e.dy, s: startS,
      speed: baseSpeed + hash2(e.x + 1, e.y + 5, 613) * 0.14,
      kind, color: col, rng: mulberry32(seed || 1),
      round: null, wait: 0
    };
  },

  /* انتخاب جهت خروج در کاشی معمولی */
  chooseDir(cx, cy, hx, hy) {
    const dirs = roadNeighbors(cx, cy);
    if (!dirs.length) return null;
    const opts = [];
    let total = 0;
    for (let i = 0; i < dirs.length; i++) {
      const dx = dirs[i][0], dy = dirs[i][1];
      let w;
      if (dx === hx && dy === hy) w = 4.2;
      else if (dx === -hx && dy === -hy) w = 0.35;
      else w = 1.3;
      total += w;
      opts.push({ dx, dy, w });
    }
    let r = this._curRng() * total;
    for (let i = 0; i < opts.length; i++) {
      r -= opts[i].w;
      if (r <= 0) return [opts[i].dx, opts[i].dy];
    }
    const last = opts[opts.length - 1];
    return [last.dx, last.dy];
  },
  _curRng() { return this._rng ? this._rng() : Math.random(); },

  /* ورود به میدان: انتخاب خروجی و شروع حرکت قوسی */
  enterRound(car, rx, ry, hx, hy) {
    const dirs = roadNeighbors(rx, ry);
    const opts = [];
    let total = 0;
    for (let i = 0; i < dirs.length; i++) {
      const dx = dirs[i][0], dy = dirs[i][1];
      if (dx === -hx && dy === -hy) continue; // برگشت به همان خیابان
      let w = (dx === hx && dy === hy) ? 2.6 : 1.2;
      total += w;
      opts.push({ dx, dy, w });
    }
    let choice = null;
    if (opts.length) {
      let r = car.rng() * total;
      for (let i = 0; i < opts.length; i++) {
        r -= opts[i].w;
        if (r <= 0) { choice = opts[i]; break; }
      }
      if (!choice) choice = opts[opts.length - 1];
    } else {
      choice = { dx: -hx, dy: -hy };
    }
    const thetaIn = Math.atan2(-hy, -hx);
    let thetaOut = Math.atan2(choice.dy, choice.dx);
    while (thetaOut <= thetaIn + 0.3) thetaOut += TAU;
    car.round = {
      rx, ry, dinx: hx, diny: hy,
      theta: thetaIn, thetaOut,
      edx: choice.dx, edy: choice.dy, done: 0
    };
    car.round.travel = 0;
  },

  stepCar(car, dt) {
    if (car.round) {
      const rd = car.round;
      rd.theta += (car.speed / RB_R) * dt;
      if (rd.done) return;
      if (rd.theta >= rd.thetaOut) {
        // خروج از میدان روی یال خروجی از نقطه‌ی محیط دایره
        car.x = rd.rx; car.y = rd.ry; car.dx = rd.edx; car.dy = rd.edy;
        car.s = RB_R;
        car.key = car.x + ',' + car.y + ',' + car.dx + ',' + car.dy;
        rd.done = 1;
        car.round = null;
        // اگر کاشی مقصد میدان دیگری باشد، بلافاصله وارد آن می‌شود
        const tx = car.x + car.dx, ty = car.y + car.dy;
        if (inMap(tx, ty)) {
          const tb = state.grid[idx(tx, ty)].b;
          if (tb && tb.type === 'roundabout' && roadNeighbors(car.x, car.y).some(d => d[0] === car.dx && d[1] === car.dy)) {
            this.enterRound(car, tx, ty, car.dx, car.dy);
            car.x = tx; car.y = ty;
          }
        }
      }
      return;
    }
    const tx = car.x + car.dx, ty = car.y + car.dy;
    if (!inMap(tx, ty)) { car.s = 0; return; }
    const tb0 = state.grid[idx(tx, ty)].b;
    const destRound = tb0 && tb0.type === 'roundabout';
    const endS = destRound ? 1 - RB_R : 1;
    const adv = car.speed * dt;
    let ns = car.s + adv;

    // چراغ راهنمایی مقصد: اگر قرمز است پشت خط توقف بایست
    if (isSignalJunction(tx, ty) && car.s <= STOP_T + 0.02) {
      const axis = car.dx !== 0 ? 'x' : 'y';
      const st = trafficLightState(tx, ty, axis, this.clock);
      if (st !== 'green' && !(st === 'yellow' && car.s >= STOP_T - 0.16)) {
        if (ns > STOP_T) { ns = STOP_T; car.wait += dt; }
        else car.wait = 0;
      } else car.wait = 0;
    }

    if (ns >= endS) {
      if (destRound) {
        car.s = endS;
        this.enterRound(car, tx, ty, car.dx, car.dy);
        car.x = tx; car.y = ty;
        return;
      }
      // رسیدن به مرکز کاشی مقصد
      const hx = car.dx, hy = car.dy;
      car.x = tx; car.y = ty;
      this._rng = car.rng;
      const nd = this.chooseDir(car.x, car.y, hx, hy);
      this._rng = null;
      if (!nd) { car.s = 0; return; }
      car.dx = nd[0]; car.dy = nd[1];
      car.s = 0;
      car.key = car.x + ',' + car.y + ',' + car.dx + ',' + car.dy;
      return;
    }
    car.s = ns;
  },

  update(dt) {
    if (!state) return;
    if (this.dirty || this.builtRoadVersion !== roadVersion || this.builtN !== N) this.rebuild();
    this.clock += dt;
    this.syncTimer += dt;
    if (this.syncTimer >= 1.6) {
      this.syncTimer = 0;
      this.syncFleet(false);
    }
    for (let i = 0; i < this.cars.length; i++) this.stepCar(this.cars[i], dt);
  },

  /* موقعیت جهانی و زاویه‌ی خودرو برای رسم */
  pose(car) {
    if (car.round) {
      const rd = car.round;
      const th = Math.min(rd.theta, rd.thetaOut);
      const u = rd.rx + Math.cos(th) * RB_R, v = rd.ry + Math.sin(th) * RB_R;
      const p = isoUV(u, v);
      const du = -Math.sin(th), dv = Math.cos(th);
      const ang = Math.atan2((du + dv) * HH, (du - dv) * HW);
      return { x: p.x, y: p.y, ang, alpha: 1, off: 0.25 };
    }
    const u = car.x + car.dx * car.s, v = car.y + car.dy * car.s;
    const p = isoUV(u, v);
    const ang = Math.atan2((car.dx + car.dy) * HH, (car.dx - car.dy) * HW);
    const tx = car.x + car.dx, ty = car.y + car.dy;
    const tb = inMap(tx, ty) ? state.grid[idx(tx, ty)].b : null;
    const endS = tb && tb.type === 'roundabout' ? 1 - RB_R : 1;
    const alpha = clamp(Math.min(car.s, endS - car.s) * 10, 0, 1);
    return { x: p.x, y: p.y, ang, alpha, off: LANE_OFF };
  }
};

/* ---------- رسم خودروها ---------- */
const CAR_DIMS = {
  sedan: { len: 13.8, wid: 6.1 },
  hatch: { len: 11.8, wid: 6.1 },
  taxi: { len: 13.8, wid: 6.1 },
  van: { len: 16.2, wid: 6.8 },
  suv: { len: 14.6, wid: 7.0 },
  pickup: { len: 14.8, wid: 6.6 }
};

/* بدنه‌ی خودرو با دماغه‌ی کشیده و گوشه‌های نرم */
function carBodyPath(ctx, hl, hw, boxy) {
  const r = hw * 0.68;
  const nose = boxy ? 0.94 : 0.82;
  ctx.beginPath();
  ctx.moveTo(-hl + r, -hw);
  ctx.lineTo(hl * 0.34, -hw);
  ctx.quadraticCurveTo(hl * nose, -hw, hl, -hw * 0.52);
  ctx.quadraticCurveTo(hl * 1.04, 0, hl, hw * 0.52);
  ctx.quadraticCurveTo(hl * nose, hw, hl * 0.34, hw);
  ctx.lineTo(-hl + r, hw);
  ctx.quadraticCurveTo(-hl, hw, -hl, hw - r);
  ctx.lineTo(-hl, -hw + r);
  ctx.quadraticCurveTo(-hl, -hw, -hl + r, -hw);
  ctx.closePath();
}

/* کابین: شیشه‌های تیره دور تا دور + سقف هم‌رنگ بدنه + برق شیشه‌ی جلو */
function carPaintCabin(ctx, gx0, gx1, gy0, gy1, rx0, rx1, ry, roofFill, lite) {
  roundRectPath(ctx, gx0, gy0, gx1 - gx0, gy1 - gy0, 1.35);
  ctx.fillStyle = '#213649'; ctx.fill();
  if (!lite) {
    // نوار نور روی شیشه‌ی جلو
    roundRectPath(ctx, gx1 - 1.45, gy0 + 0.45, 0.62, (gy1 - gy0) - 0.9, 0.3);
    ctx.fillStyle = 'rgba(190,226,246,.6)'; ctx.fill();
  }
  const roofW = Math.max(0.9, rx1 - rx0);
  roundRectPath(ctx, rx0, gy0 + ry, roofW, Math.max(0.5, (gy1 - gy0) - ry * 2), 0.95);
  ctx.fillStyle = roofFill; ctx.fill();
  if (!lite && roofW > 1.6) {
    roundRectPath(ctx, rx0 + 0.5, gy0 + ry + 0.42, roofW - 1.0, 0.62, 0.3);
    ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fill();
  }
}

function drawCarBody(ctx, car, night, lite, braking) {
  const kind = car.kind;
  const dim = CAR_DIMS[kind] || CAR_DIMS.sedan;
  const len = dim.len, wid = dim.wid;
  const hl = len / 2, hw = wid / 2;
  const col = car.color;
  const dark = shade(col, -0.28), light = shade(col, 0.26);
  const boxy = kind === 'van' || kind === 'suv' || kind === 'pickup';

  // سایه‌ی نرم زیر خودرو
  fillEllipse(ctx, 1.5, 2.3, hl * 1.0, wid * 0.58, 'rgba(8,22,18,.27)');

  // چرخ‌ها
  if (lite) {
    roundRectPath(ctx, -hl * 0.68, -hw - 0.55, 2.7, wid + 1.1, 1.1);
    ctx.fillStyle = '#1c2226'; ctx.fill();
    roundRectPath(ctx, hl * 0.42, -hw - 0.55, 2.7, wid + 1.1, 1.1);
    ctx.fill();
  } else {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const wy = sy < 0 ? -hw - 0.62 : hw - 0.78;
      roundRectPath(ctx, sx * hl * 0.58 - 1.45, wy, 2.9, 1.4, 0.65);
      ctx.fillStyle = sy < 0 ? '#2a3236' : '#171c20'; ctx.fill();
      fillEllipse(ctx, sx * hl * 0.58, wy + 0.7, 0.5, 0.36, 'rgba(190,200,205,.72)');
    }
  }

  // بدنه‌ی اصلی
  carBodyPath(ctx, hl, hw, boxy);
  ctx.fillStyle = col; ctx.fill();
  if (!lite) {
    ctx.strokeStyle = 'rgba(14,26,24,.5)'; ctx.lineWidth = 0.6; ctx.lineJoin = 'round'; ctx.stroke();
    // سایه‌ی پایین بدنه (حجم)
    roundRectPath(ctx, -hl + 1.7, hw * 0.34, len - 3.6, hw * 0.46, 0.9);
    ctx.fillStyle = 'rgba(6,18,16,.2)'; ctx.fill();
  }
  // نوار روشن بالای بدنه (کاپوت و صندوق عقب)
  roundRectPath(ctx, -hl + 1.4, -hw + 0.55, len - 2.9, wid * 0.26, wid * 0.13);
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();

  let mirrorX = hl * 0.2;
  if (kind === 'van') {
    // شیشه‌ی جلو و سقف بلند باربری
    roundRectPath(ctx, hl * 0.16, -hw + 0.95, hl * 0.2, wid - 1.9, 1.0);
    ctx.fillStyle = '#213649'; ctx.fill();
    const rx0 = -hl + 1.5, rx1 = hl * 0.11, ry0 = -hw + 1.15, rh = wid - 2.3;
    roundRectPath(ctx, rx0, ry0, rx1 - rx0, rh, 1.1);
    ctx.fillStyle = light; ctx.fill();
    if (!lite) {
      roundRectPath(ctx, hl * 0.2, -hw + 1.3, 0.55, wid - 2.6, 0.28);
      ctx.fillStyle = 'rgba(190,226,246,.55)'; ctx.fill();
      // خطوط سقف و درز درهای عقب
      ctx.strokeStyle = 'rgba(10,22,20,.15)'; ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(rx0 + 1.0, -hw + 1.95); ctx.lineTo(rx1 - 0.8, -hw + 1.95);
      ctx.moveTo(rx0 + 1.0, hw - 1.95); ctx.lineTo(rx1 - 0.8, hw - 1.95);
      ctx.moveTo(-hl + 1.75, -hw + 1.5); ctx.lineTo(-hl + 1.75, hw - 1.5);
      ctx.stroke();
    }
    mirrorX = hl * 0.34;
  } else if (kind === 'pickup') {
    // اتاق بار باز در عقب
    roundRectPath(ctx, -hl + 1.1, -hw + 0.85, hl * 0.62, wid - 1.7, 0.9);
    ctx.fillStyle = 'rgba(8,18,16,.42)'; ctx.fill();
    if (!lite) {
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 0.45;
      ctx.beginPath();
      ctx.moveTo(-hl + 2.6, -hw + 1.15); ctx.lineTo(-hl + 2.6, hw - 1.15);
      ctx.moveTo(-hl + 3.9, -hw + 1.15); ctx.lineTo(-hl + 3.9, hw - 1.15);
      ctx.stroke();
    }
    const gx0 = -hl + 1.1 + hl * 0.62 + 0.35, gx1 = hl * 0.48, gy0 = -hw + 0.95, gy1 = hw - 0.95;
    carPaintCabin(ctx, gx0, gx1, gy0, gy1, gx0 + 0.9, gx1 - 1.5, 0.72, light, lite);
    mirrorX = gx1 - 0.55;
  } else {
    // سدان، تاکسی، هاچبک و شاسی‌بلند
    let gx0, gx1, gy0, gy1, rx0, rx1, ry = 0.72;
    if (kind === 'hatch') {
      gx0 = -hl * 0.76; gx1 = hl * 0.27; gy0 = -hw + 0.92; gy1 = hw - 0.92; rx0 = gx0 + 1.3; rx1 = gx1 - 1.95; ry = 0.7;
    } else if (kind === 'suv') {
      gx0 = -hl * 0.64; gx1 = hl * 0.3; gy0 = -hw + 1.0; gy1 = hw - 1.0; rx0 = gx0 + 1.4; rx1 = gx1 - 1.95; ry = 0.78;
    } else {
      gx0 = -hl * 0.46; gx1 = hl * 0.38; gy0 = -hw + 0.92; gy1 = hw - 0.92; rx0 = gx0 + 1.15; rx1 = gx1 - 1.75; ry = 0.72;
    }
    carPaintCabin(ctx, gx0, gx1, gy0, gy1, rx0, rx1, ry, light, lite);
    if (!lite && kind === 'suv') {
      // ریل‌های سقف
      strokeLine(ctx, rx0 + 0.6, -hw + 1.62, rx1 - 0.6, -hw + 1.62, '#2d3639', 0.55);
      strokeLine(ctx, rx0 + 0.6, hw - 1.62, rx1 - 0.6, hw - 1.62, '#2d3639', 0.55);
    }
    if (kind === 'taxi') {
      // تابلوی تاکسی روی سقف
      const cx = (rx0 + rx1) / 2;
      roundRectPath(ctx, cx - 1.1, -0.95, 2.2, 1.9, 0.65);
      ctx.fillStyle = '#243237'; ctx.fill();
      if (!lite) {
        roundRectPath(ctx, cx - 0.75, -0.55, 1.5, 1.1, 0.38);
        ctx.fillStyle = '#ffe27a'; ctx.fill();
      }
    }
    mirrorX = gx1 - 0.55;
  }

  // آینه‌های بغل (فقط حالت کامل)
  if (!lite) {
    fillEllipse(ctx, mirrorX, -hw - 0.3, 0.85, 0.52, dark);
    fillEllipse(ctx, mirrorX, hw + 0.3, 0.85, 0.52, dark);
  }

  // چراغ‌های جلو و عقب
  const hx = hl * 0.85, tx = -hl + 0.48, ly = hw * 0.5;
  if (lite) {
    fillEllipse(ctx, hx, -ly, 1.1, 0.85, '#fff2c2');
    fillEllipse(ctx, hx, ly, 1.1, 0.85, '#fff2c2');
    fillEllipse(ctx, tx + 0.25, -ly, 1.0, 0.8, braking ? '#ff5a44' : '#d84b3b');
    fillEllipse(ctx, tx + 0.25, ly, 1.0, 0.8, braking ? '#ff5a44' : '#d84b3b');
  } else {
    // قاب تیره و عدسی چراغ جلو
    fillEllipse(ctx, hx, -ly, 1.25, 0.95, '#283134');
    fillEllipse(ctx, hx, ly, 1.25, 0.95, '#283134');
    fillEllipse(ctx, hx + 0.15, -ly, 0.92, 0.72, night > 0.25 ? '#fff6d6' : '#ffeab6');
    fillEllipse(ctx, hx + 0.15, ly, 0.92, 0.72, night > 0.25 ? '#fff6d6' : '#ffeab6');
    // چراغ‌های عقب
    roundRectPath(ctx, tx - 0.15, -ly - 0.7, 1.05, 1.4, 0.5);
    ctx.fillStyle = braking ? '#ff6047' : '#cf4334'; ctx.fill();
    roundRectPath(ctx, tx - 0.15, ly - 0.7, 1.05, 1.4, 0.5);
    ctx.fill();
  }

  // نور چراغ‌ها در شب و هاله‌ی چراغ ترمز
  if (night > 0.25) {
    if (lite) {
      fillCircle(ctx, hx + 0.4, -ly, 1.5, 'rgba(255,228,160,.5)');
      fillCircle(ctx, hx + 0.4, ly, 1.5, 'rgba(255,228,160,.5)');
    } else {
      fillEllipse(ctx, hl + 5.4, -ly * 0.95, 6.4, 1.5, 'rgba(255,226,150,.16)');
      fillEllipse(ctx, hl + 5.4, ly * 0.95, 6.4, 1.5, 'rgba(255,226,150,.16)');
      fillEllipse(ctx, hl + 2.2, -ly, 2.3, 1.55, 'rgba(255,238,180,.34)');
      fillEllipse(ctx, hl + 2.2, ly, 2.3, 1.55, 'rgba(255,238,180,.34)');
      fillCircle(ctx, hx + 0.35, -ly, 1.05, '#fffbe6');
      fillCircle(ctx, hx + 0.35, ly, 1.05, '#fffbe6');
    }
  }
  if (braking && !lite) {
    fillCircle(ctx, tx - 0.55, -ly, 2.1, 'rgba(255,84,56,.3)');
    fillCircle(ctx, tx - 0.55, ly, 2.1, 'rgba(255,84,56,.3)');
  }
}

function drawCars(ctx) {
  if (!state || typeof Traffic === 'undefined') return;
  const lite = typeof Perf !== 'undefined' && Perf.lite;
  if (View.zoom < (lite ? 0.56 : 0.46)) return; // در نمای دور خودروها رسم نمی‌شوند
  // در نمای دور جزئیات ریز خودرو (چرخ‌ها، برق شیشه، نور چراغ) دیده نمی‌شود؛ نسخه‌ی ساده رسم می‌شود
  const simple = lite || View.zoom < 0.9;
  const cars = Traffic.cars;
  if (!cars.length) return;
  const night = View.sky.night || 0;
  const cull = View.cull;
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    const pose = Traffic.pose(car);
    if (pose.alpha <= 0.02) continue;
    const wx = pose.x + Math.cos(pose.ang + Math.PI / 2) * pose.off;
    const wy = pose.y + Math.sin(pose.ang + Math.PI / 2) * pose.off;
    if (cull && (wx < cull.x0 - 40 || wx > cull.x1 + 40 || wy < cull.y0 - 30 || wy > cull.y1 + 30)) continue;
    ctx.save();
    if (pose.alpha < 1) ctx.globalAlpha = pose.alpha;
    ctx.translate(wx, wy);
    ctx.rotate(pose.ang);
    drawCarBody(ctx, car, night, simple, car.wait > 0.12);
    ctx.restore();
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
        if (isRoadType(t.b.type)) continue;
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
        // هاله‌ی گرم ارزان‌قیمت به‌جای shadowBlur روی هر پنجره (در حالت بهینه حذف می‌شود)
        if (!Perf.lite) fillEllipse(ctx, px + 1, py - 20, 23, 17, 'rgba(255,193,104,.11)');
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

/* ---------- قایق‌های رودخانه ---------- */
/* مسیر میان‌خط رودخانه برای هر ردیف نقشه؛ فقط یک‌بار برای هر نقشه حساب می‌شود */
const _boatPath = { key: '', rows: [] };
function riverBoatRows() {
  const key = N + '|' + state.seed;
  if (_boatPath.key === key) return _boatPath.rows;
  const rows = [];
  const xMin = Math.floor(N * 0.55);
  for (let y = 0; y < N; y++) {
    let sum = 0, cnt = 0;
    for (let x = xMin; x < N; x++) {
      if (state.grid[idx(x, y)].water) { sum += x; cnt++; }
    }
    if (cnt > 0) rows.push({ y, x: sum / cnt });
  }
  _boatPath.key = key;
  _boatPath.rows = rows;
  return rows;
}

function riverBoatXAt(rows, fy) {
  if (fy <= rows[0].y) return rows[0].x;
  const last = rows[rows.length - 1];
  if (fy >= last.y) return last.x;
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    if (fy >= a.y && fy <= b.y) {
      const t = (fy - a.y) / Math.max(0.001, b.y - a.y);
      return lerp(a.x, b.x, t);
    }
  }
  return last.x;
}

function drawRiverBoats(ctx) {
  if (!state || typeof Perf === 'undefined' || Perf.lite) return;
  const rows = riverBoatRows();
  if (rows.length < 5) return;
  const span = N + 3;
  const c = View.cull;
  const t = View.time;
  const boats = [
    { off: 0.08, speed: 0.34, dir: 1, trim: '#d96a4e', phase: 0.4 },
    { off: 0.56, speed: 0.26, dir: -1, trim: '#2f958a', phase: 2.1 }
  ];
  for (let i = 0; i < boats.length; i++) {
    const bt = boats[i];
    let frac = ((t * bt.speed / span + bt.off) % 1 + 1) % 1;
    if (bt.dir < 0) frac = 1 - frac;
    const fy = -1.5 + frac * span;
    if (fy < rows[0].y - 1.2 || fy > rows[rows.length - 1].y + 1.2) continue;
    const fx = riverBoatXAt(rows, clamp(fy, rows[0].y, rows[rows.length - 1].y));
    const p = isoUV(fx, fy);
    if (c && (p.x < c.x0 - 60 || p.x > c.x1 + 60 || p.y < c.y0 - 40 || p.y > c.y1 + 40)) continue;
    const angBase = Math.atan2(HH, -HW);
    const ang = bt.dir > 0 ? angBase : angBase + Math.PI;
    const bob = Math.sin(t * 1.9 + bt.phase) * 0.55;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(ang + Math.sin(t * 1.3 + bt.phase) * 0.03);
    const hw = 2.1;
    // موج پشت قایق
    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.8, -1.1); ctx.lineTo(-11.5, -2.7);
    ctx.moveTo(-6.8, 1.1); ctx.lineTo(-11.5, 2.7);
    ctx.stroke();
    // سایه‌ی روی آب
    fillEllipse(ctx, -0.4, 1.6, 7.2, hw * 0.95, 'rgba(8,40,52,.2)');
    // بدنه
    ctx.beginPath();
    ctx.moveTo(6.8, 0);
    ctx.quadraticCurveTo(4.3, -hw, 1.6, -hw);
    ctx.lineTo(-5.2, -hw * 0.86);
    ctx.quadraticCurveTo(-6.7, -hw * 0.66, -6.7, 0);
    ctx.quadraticCurveTo(-6.7, hw * 0.66, -5.2, hw * 0.86);
    ctx.lineTo(1.6, hw);
    ctx.quadraticCurveTo(4.3, hw, 6.8, 0);
    ctx.closePath();
    ctx.fillStyle = '#fbf5e6'; ctx.fill();
    ctx.strokeStyle = 'rgba(38,58,66,.5)'; ctx.lineWidth = 0.6; ctx.lineJoin = 'round'; ctx.stroke();
    // عرشه‌ی چوبی
    roundRectPath(ctx, -4.4, -hw + 0.55, 8.6, hw * 2 - 1.1, 1.1);
    ctx.fillStyle = '#e6d3ad'; ctx.fill();
    // کابین با سقف رنگی
    roundRectPath(ctx, -2.3, -hw + 0.82, 4.2, hw * 2 - 1.64, 0.95);
    ctx.fillStyle = bt.trim; ctx.fill();
    roundRectPath(ctx, -1.7, -hw + 1.35, 2.9, hw * 2 - 2.7, 0.6);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
    // شیشه‌ی جلو
    roundRectPath(ctx, 2.15, -hw + 1.0, 0.62, hw * 2 - 2.0, 0.3);
    ctx.fillStyle = '#25404f'; ctx.fill();
    ctx.restore();
  }
}
