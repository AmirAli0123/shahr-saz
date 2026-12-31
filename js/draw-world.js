'use strict';

/* ============================================================
   جهان ایزومتریک: ساختمان‌ها، درخت‌ها، ماشین‌ها و دود
   ============================================================ */
function drawBuilding(ctx, b, cx, cy, opts = {}) {
  switch (b.type) {
    case 'house': drawHouse(ctx, b, cx, cy, opts); break;
    case 'shop': drawShop(ctx, b, cx, cy, opts); break;
    case 'factory': drawFactory(ctx, b, cx, cy, opts); break;
    case 'mine': drawMine(ctx, b, cx, cy, opts); break;
    case 'park': drawPark(ctx, b, cx, cy, opts); break;
    case 'school': drawSchool(ctx, b, cx, cy, opts); break;
    case 'power': drawPower(ctx, b, cx, cy, opts); break;
    case 'water': drawWater(ctx, b, cx, cy, opts); break;
    case 'lowcost': drawLowcost(ctx, b, cx, cy, opts); break;
    case 'midhouse': drawMidhouse(ctx, b, cx, cy, opts); break;
    case 'tower': drawTower(ctx, b, cx, cy, opts); break;
    case 'mall': drawMall(ctx, b, cx, cy, opts); break;
    case 'office': drawOffice(ctx, b, cx, cy, opts); break;
    case 'garbage': drawGarbage(ctx, b, cx, cy, opts); break;
    case 'fire': drawFire(ctx, b, cx, cy, opts); break;
    case 'police': drawPolice(ctx, b, cx, cy, opts); break;
    case 'doctor': drawDoctor(ctx, b, cx, cy, opts); break;
    case 'oilwell': drawOilwell(ctx, b, cx, cy, opts); break;
    case 'coalmine': drawCoalmine(ctx, b, cx, cy, opts); break;
    case 'ironmine': drawIronmine(ctx, b, cx, cy, opts); break;
    case 'well': drawWell(ctx, b, cx, cy, opts); break;
    case 'hydro': drawHydro(ctx, b, cx, cy, opts); break;
    case 'wind': drawWind(ctx, b, cx, cy, opts); break;
    case 'coal': drawCoal(ctx, b, cx, cy, opts); break;
    case 'oil': drawOil(ctx, b, cx, cy, opts); break;
    case 'dam': drawDam(ctx, b, cx, cy, opts); break;
    case 'substation': drawSubstation(ctx, b, cx, cy, opts); break;
    case 'waterTreat': drawWaterTreat(ctx, b, cx, cy, opts); break;
    case 'sewage': drawSewage(ctx, b, cx, cy, opts); break;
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
    case 'mine': {
      const sp = mineSpec(b);
      return sp.h1 + sp.h2 + sp.headH + 30;
    }
    case 'park': return 46;
    case 'school': return 92;
    case 'power': return 96;
    case 'water': return 124;
    case 'road': return 16;
    case 'avenue': return 18;
    case 'roundabout': return 22;
    case 'lowcost': return lvl === 1 ? 52 : (lvl === 2 ? 76 : 102);
    case 'midhouse': return lvl === 1 ? 58 : (lvl === 2 ? 82 : 110);
    case 'tower': return lvl === 1 ? 94 : (lvl === 2 ? 128 : 164);
    case 'mall': return 80;
    case 'office': return lvl === 1 ? 68 : (lvl === 2 ? 94 : 122);
    case 'garbage': return 50;
    case 'fire': return 76;
    case 'police': return 62;
    case 'doctor': return 72;
    case 'oilwell': return 66;
    case 'coalmine': return 88;
    case 'ironmine': return 76;
    case 'well': return 66;
    case 'hydro': return 96;
    case 'wind': return 122;
    case 'coal': return 114;
    case 'oil': return 98;
    case 'dam': return 88;
    case 'substation': return 72;
    case 'waterTreat': return 78;
    case 'sewage': return 70;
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
  } else if (b.type === 'mine') {
    // گرد و غبار سبک از بالای صخره‌ی معدن
    const sp = mineSpec(b);
    pts.push({ x: cx + sp.ux + sp.rx * 0.34, y: cy + sp.uy - sp.h2 - 2, tint: '#cfc4b4', strength: sp.lvl >= 3 ? 0.86 : 0.66 });
  } else if (b.type === 'coal') {
    const rx = 0.39 * TW, ry = 0.39 * TH;
    pts.push({ x: cx + rx * 0.52, y: cy - ry * 0.3 - 48, tint: '#f2f2ee', strength: 1.35 });
    pts.push({ x: cx - rx * 0.52, y: cy + ry * 0.1 - 52, tint: '#b9b4ab', strength: 1.05 });
  } else if (b.type === 'oil') {
    const rx = 0.39 * TW, ry = 0.39 * TH;
    pts.push({ x: cx - rx * 0.62, y: cy + ry * 0.05 - 47, tint: '#c9c5bd', strength: 1.15 });
    pts.push({ x: cx - 3, y: cy - 52, tint: '#e0dbd2', strength: 0.72 });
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
    if (!b || (b.type !== 'factory' && b.type !== 'power' && b.type !== 'mine' && b.type !== 'coal' && b.type !== 'oil')) continue;
    let rate;
    if (b.type === 'factory') rate = b.level >= 3 ? 2.2 : (b.level === 2 ? 1.65 : 1.15);
    else if (b.type === 'mine') rate = b.level >= 3 ? 1.35 : (b.level === 2 ? 1.0 : 0.72);
    else if (b.type === 'coal') rate = 2.25;
    else if (b.type === 'oil') rate = 1.55;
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
const CAR_KINDS = ['sedan', 'sedan', 'hatch', 'hatch', 'taxi', 'van', 'suv', 'pickup', 'pickup', 'sports', 'truck', 'bus', 'compact', 'compact'];
function roadSpeedMul(type) {
  // ضریب سرعت نسبت به خیابان معمولی؛ در حالت بهینه کمی ملایم‌تر تا ترافیک ارزان بماند
  const m = roadSpeed(type || 'road') / 0.27;
  return m < 0.42 ? 0.42 : (m > 2.85 ? 2.85 : m);
}
const RB_R = 0.325;      // شعاع خط گردش میدان (بر حسب کاشی؛ با RB_OUTER/RB_ISLAND در terrain.js هم‌خوان است)
const LANE_OFF = 4.0;    // فاصله‌ی خط عبور از محور (پیکسل جهان؛ رانندگی راست‌رو)
const CAR_GAP = 0.3;     // فاصله‌ی ایمن بین خودروها (بر حسب کاشی)
const CAR_ZONE = 0.2;    // ناحیه‌ی جعبه‌ی تقاطع در دو سر هر یال
const JAM_WAIT = 7;      // بعد از این مقدار انتظار، خودرو برای باز کردن قفل ترافیک وارد تقاطع می‌شود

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
  spawnTimer: 0,
  desired: null,
  fleetRng: null,
  fleetKey: '',
  boxCount: 0,

  rebuild() {
    this.builtRoadVersion = roadVersion;
    this.builtN = N;
    this.dirty = false;
    const edges = [];
    const alleyDirAt = (x, y) => { const fd = alleyFlowDir(x, y); return fd[0] + ',' + fd[1]; };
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
          // کوچه یک‌طرفه است: یال خروجی فقط در جهت فلش ساخته می‌شود
          if (b.type !== 'roundabout') {
            const okA = b.type !== 'alley' || alleyDirAt(x, y) === dx + ',' + dy;
            if (okA) edges.push({ x, y, dx, dy, type: b.type });
          }
          if (nb.type !== 'roundabout') {
            const okB = nb.type !== 'alley' || alleyDirAt(nx, ny) === (-dx) + ',' + (-dy);
            if (okB) edges.push({ x: nx, y: ny, dx: -dx, dy: -dy, type: nb.type });
          }
        }
      }
    }
    // فقط خودروهایی می‌مانند که مسیرشان هنوز روی شبکه‌ی جاده‌هاست (تخریب جاده یا تغییر مسیر کوچه)
    const roadAt = (x, y) => inMap(x, y) ? state.grid[idx(x, y)].b : null;
    const edgeOk = (x, y, dx, dy) => {
      const a = roadAt(x, y), b2 = roadAt(x + dx, y + dy);
      if (!a || !b2 || !isRoadType(a.type) || !isRoadType(b2.type)) return false;
      if (a.type === 'roundabout' && b2.type === 'roundabout') return false;
      if (a.type === 'alley' && alleyDirAt(x, y) !== dx + ',' + dy) return false;
      return true;
    };
    this.cars = this.cars.filter(c => {
      if (c.round) {
        const t = roadAt(c.round.rx, c.round.ry);
        return !!(t && t.type === 'roundabout');
      }
      return edgeOk(c.x, c.y, c.dx, c.dy);
    });
    for (let i = 0; i < this.cars.length; i++) {
      this.cars[i].nextDir = null;
      this.cars[i].nextKey = null;
    }
    this.startEdges = edges;
    this.desired = new Set(edges.map(e => e.x + ',' + e.y + ',' + e.dx + ',' + e.dy));
    const fk = ((state.seed | 0) ^ 0x5bd1e995) >>> 0;
    if (this.fleetKey !== fk || !this.fleetRng) {
      this.fleetKey = fk;
      this.fleetRng = mulberry32(fk);
    }
    // فقط در شروع کار چند خودروی اولیه می‌گذاریم تا خیابان‌ها زنده باشند؛ بقیه کم‌کم اضافه می‌شوند
    if (!this.cars.length) {
      this.fleetRng = mulberry32(fk);
      this.fillFleet(Math.min(this.fleetTarget(), 10), true);
    }
  },

  /* تعداد مطلوب خودرو بر اساس اندازه‌ی شبکه، جمعیت و ساعت شلوغی */
  fleetTarget() {
    const lite = typeof Perf !== 'undefined' && Perf.lite;
    const cap = lite ? 32 : 110;
    const E = this.startEdges.length;
    if (!E) return 0;
    const h = ((state.hour % 24) + 24) % 24;
    const rush = (h >= 6.5 && h <= 9.3) || (h >= 16.3 && h <= 19.5);
    const density = clamp(0.42 + (state.pop || 0) / 650 + (rush ? 0.25 : 0), 0.42, 1.1);
    return Math.min(cap, Math.max(1, Math.round(E * density)));
  },

  /* افزودن یک خودرو در نقطه‌ی خالی خیابان */
  spawnCar() {
    const E = this.startEdges.length;
    if (!E) return false;
    const rng = this.fleetRng || (this.fleetRng = mulberry32((((state.seed | 0) ^ 0x5bd1e995) >>> 0)));
    for (let attempt = 0; attempt < 20; attempt++) {
      const e = this.startEdges[Math.floor(rng() * E) % E];
      const at = 0.34 + rng() * 0.34;
      let busy = false;
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        if (!c.round && c.x === e.x && c.y === e.y && c.dx === e.dx && c.dy === e.dy && Math.abs(c.s - at) < CAR_GAP + 0.06) { busy = true; break; }
      }
      if (busy) continue;
      const kind = CAR_KINDS[Math.floor(rng() * CAR_KINDS.length) % CAR_KINDS.length];
      const col = kind === 'taxi' ? '#f2c13c' : CAR_COLORS[Math.floor(rng() * CAR_COLORS.length) % CAR_COLORS.length];
      const baseSpeed = 0.27 + rng() * 0.1;
      const seed = (Math.floor(rng() * 4294967296) ^ ((this.cars.length + 1) * 2654435761)) >>> 0;
      this.cars.push({
        key: e.x + ',' + e.y + ',' + e.dx + ',' + e.dy,
        x: e.x, y: e.y, dx: e.dx, dy: e.dy, s: at,
        speed: baseSpeed,
        kind, color: col, rng: mulberry32(seed || 1),
        round: null, wait: 0, nextDir: null, nextKey: null
      });
      return true;
    }
    return false;
  },

  fillFleet(target, instant) {
    let guard = instant ? 60 : 2;
    while (this.cars.length < target && guard-- > 0) {
      if (!this.spawnCar()) break;
    }
  },

  /* سازگاری با کدهای قبلی: افزودن خودرو تا سقف مطلوب (بدون حذف خودروهای موجود) */
  syncFleet(immediate) { this.fillFleet(this.fleetTarget(), !!immediate); },

  makeCar(e, avenue, startS) {
    const sig = hash2(e.x * 7 + e.dx, e.y * 11 + e.dy, 811);
    const kind = CAR_KINDS[Math.floor(hash2(e.x + 3, e.y + 7, 419) * CAR_KINDS.length) % CAR_KINDS.length];
    const col = kind === 'taxi' ? '#f2c13c' : CAR_COLORS[Math.floor(sig * CAR_COLORS.length) % CAR_COLORS.length];
    let seed = (Math.floor(hash2(e.x, e.y, 733) * 4294967296) ^ (e.dx * 2654435761) ^ (e.dy * 40503)) >>> 0;
    const baseSpeed = 0.29 + hash2(e.x + 1, e.y + 5, 613) * 0.12;
    return {
      key: e.x + ',' + e.y + ',' + e.dx + ',' + e.dy,
      x: e.x, y: e.y, dx: e.dx, dy: e.dy, s: startS,
      speed: baseSpeed,
      kind, color: col, rng: mulberry32(seed || 1),
      round: null, wait: 0
    };
  },

  /* انتخاب جهت خروج در کاشی معمولی */
  chooseDir(cx, cy, hx, hy) {
    const dirs = roadNeighbors(cx, cy);
    if (!dirs.length) return null;
    const self = state.grid[idx(cx, cy)].b;
    // کوچه یک‌طرفه: خودرو فقط باید جهت فلش (به سمت نزدیک‌ترین خیابان اصلی) را برود
    if (self && self.type === 'alley') {
      const fd = alleyFlowDir(cx, cy);
      for (let i = 0; i < dirs.length; i++) if (dirs[i][0] === fd[0] && dirs[i][1] === fd[1]) return [fd[0], fd[1]];
      return null;
    }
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

  stepCar(car, dt, limit) {
    if (car.round) {
      const rd = car.round;
      const adv = car.speed * dt;
      const step = limit === undefined || limit === null ? adv : Math.min(adv, Math.max(0, limit));
      const remain = (rd.thetaOut - rd.theta) * RB_R;
      if (remain - step <= 0.0006) {
        if (step < adv * 0.4) car.wait += dt; else car.wait = Math.max(0, car.wait - dt * 2);
        // خروج از میدان روی یال خروجی از نقطه‌ی محیط دایره
        car.x = rd.rx; car.y = rd.ry; car.dx = rd.edx; car.dy = rd.edy;
        car.s = RB_R;
        car.key = car.x + ',' + car.y + ',' + car.dx + ',' + car.dy;
        car.round = null;
        car.nextDir = null; car.nextKey = null;
        // اگر کاشی مقصد میدان دیگری باشد، بلافاصله وارد آن می‌شود
        const tx = car.x + car.dx, ty = car.y + car.dy;
        if (inMap(tx, ty)) {
          const tb = state.grid[idx(tx, ty)].b;
          if (tb && tb.type === 'roundabout' && roadNeighbors(car.x, car.y).some(d => d[0] === car.dx && d[1] === car.dy)) {
            this.enterRound(car, tx, ty, car.dx, car.dy);
            car.x = tx; car.y = ty;
          }
        }
        return;
      }
      if (step <= 0.0004) { car.wait += dt; return; }
      rd.theta += step / RB_R;
      if (step < adv * 0.4) car.wait += dt; else car.wait = Math.max(0, car.wait - dt * 2);
      return;
    }
    const tx = car.x + car.dx, ty = car.y + car.dy;
    if (!inMap(tx, ty)) { car.s = 0; return; }
    const tb0 = state.grid[idx(tx, ty)].b;
    const destRound = !!(tb0 && tb0.type === 'roundabout');
    const endS = destRound ? 1 - RB_R : 1;
    const curB = state.grid[idx(car.x, car.y)].b;
    const adv = car.speed * roadSpeedMul(curB && curB.type) * dt;
    let ns = car.s + adv;

    // چراغ راهنمایی مقصد: اگر قرمز است پشت خط توقف بایست
    if (isSignalJunction(tx, ty) && car.s <= STOP_T + 0.02) {
      const axis = car.dx !== 0 ? 'x' : 'y';
      const st = trafficLightState(tx, ty, axis, this.clock);
      if (st !== 'green' && !(st === 'yellow' && car.s >= STOP_T - 0.16)) {
        if (ns > STOP_T) ns = STOP_T;
      }
    }
    if (limit !== undefined && limit !== null && ns > limit) ns = limit;
    if (ns < car.s) ns = car.s;
    const moved = ns - car.s;
    if (moved < adv * 0.4) car.wait += dt; else car.wait = Math.max(0, car.wait - dt * 2.2);

    if (ns >= endS - 1e-6) {
      if (destRound) {
        car.s = endS;
        this.enterRound(car, tx, ty, car.dx, car.dy);
        car.x = tx; car.y = ty;
        car.nextDir = null; car.nextKey = null;
        return;
      }
      // رسیدن به مرکز کاشی مقصد
      const hx = car.dx, hy = car.dy;
      car.x = tx; car.y = ty;
      let nd = car.nextDir;
      const okNext = nd && inMap(car.x + nd[0], car.y + nd[1]) && (() => {
        const nb = state.grid[idx(car.x + nd[0], car.y + nd[1])].b;
        return !!(nb && isRoadType(nb.type));
      })();
      if (!nd || !okNext) {
        this._rng = car.rng;
        nd = this.chooseDir(car.x, car.y, hx, hy);
        this._rng = null;
      }
      car.nextDir = null; car.nextKey = null;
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
    const lite = typeof Perf !== 'undefined' && Perf.lite;
    // حالت بهینه: ناوگان سبک‌تر (بدون حذف در حالت عادی)
    if (lite && this.cars.length > 36) {
      const keep = [];
      let rounds = 0;
      for (let i = 0; i < this.cars.length; i++) {
        const c = this.cars[i];
        if (c.round) { if (rounds < 4) { keep.push(c); rounds++; } }
        else if (keep.length < 36) keep.push(c);
        if (keep.length >= 36) break;
      }
      this.cars = keep;
    }
    // افزودن تدریجی خودرو تا رسیدن به تعداد مطلوب (هرگز کم نمی‌شود)
    const target = this.fleetTarget();
    if (this.cars.length < target) {
      this.spawnTimer += dt;
      let guard = 3;
      while (this.spawnTimer >= 0.18 && this.cars.length < target && guard-- > 0) {
        this.spawnTimer -= 0.18;
        if (!this.spawnCar()) break;
      }
      if (this.spawnTimer > 0.6) this.spawnTimer = 0.6;
    } else {
      this.spawnTimer = 0;
    }
    if (!this.cars.length) return;

    // گروه‌بندی خودروها بر اساس یال و میدان
    const groups = new Map();
    const roundGroups = new Map();
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      let g, gk;
      if (c.round) { gk = c.round.rx + ',' + c.round.ry; g = roundGroups.get(gk); }
      else { gk = c.key; g = groups.get(gk); }
      if (!g) { g = []; if (c.round) roundGroups.set(gk, g); else groups.set(gk, g); }
      g.push(c);
    }
    for (const g of groups.values()) g.sort((a, b) => a.s - b.s);
    for (const g of roundGroups.values()) g.sort((a, b) => a.round.theta - b.round.theta);

    // کاشی‌های اشغال‌شده در جعبه‌ی تقاطع (خودرو در حال عبور از چهارراه)
    const box = new Map();
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      if (c.round) continue;
      if (c.s < CAR_ZONE) {
        const o = idx(c.x, c.y);
        if (!box.has(o)) box.set(o, c.key);
      } else if (c.s > 1 - CAR_ZONE) {
        const tx = c.x + c.dx, ty = c.y + c.dy;
        if (inMap(tx, ty)) {
          const d = idx(tx, ty);
          if (!box.has(d)) box.set(d, c.key);
        }
      }
    }

        // ۱) خودروهای داخل میدان: فاصله‌ی زاویه‌ای را رعایت می‌کنند و در شلوغی صف می‌بندند
    for (const g of roundGroups.values()) {
      const n = g.length;
      for (let i = 0; i < n; i++) {
        const c = g[i], rd = c.round;
        if (!rd || !c.round) continue;
        const remain = Math.max(0, (rd.thetaOut - rd.theta) * RB_R);
        let lim = remain;
        if (n > 1) {
          for (let j = 1; j < n; j++) {
            const nx = g[(i + j) % n];
            if (!nx.round) continue;
            let dTheta = nx.round.theta - rd.theta;
            if (dTheta <= 0) dTheta += TAU;
            const gap = Math.max(0, dTheta * RB_R - CAR_GAP * 0.46);
            if (gap < lim) lim = gap;
            break;
          }
        }
        // خیابان خروجی ابتدایش اشغال است: دم در میدان صبر کن تا دور میدان قفل نشود
        if (lim >= remain - 1e-6) {
          const ek = rd.rx + ',' + rd.ry + ',' + rd.edx + ',' + rd.edy;
          const eg = groups.get(ek) || roundGroups.get(ek);
          const first = eg && eg.length ? eg[0] : null;
          const firstS = first && !first.round ? first.s : null;
          if (firstS !== null && firstS < RB_R + CAR_GAP - 0.04) lim = Math.max(0, remain - 0.012);
        }
        this.stepCar(c, dt, lim);
      }
    }

    // ۲) خودروهای خیابان‌ها: اول جلویی‌ها، بعد عقبی‌ها؛ با فاصله‌ی ایمن و صف تقاطع
    for (const [key, g] of groups) {
      for (let i = g.length - 1; i >= 0; i--) {
        const c = g[i];
        const tx = c.x + c.dx, ty = c.y + c.dy;
        const tb = inMap(tx, ty) ? state.grid[idx(tx, ty)].b : null;
        const destRound = !!(tb && tb.type === 'roundabout');
        const endS = destRound ? 1 - RB_R : 1;
        let lim = endS;

        // فاصله با خودروی جلویی روی همان یال
        const leader = i < g.length - 1 ? g[i + 1] : null;
        if (leader && leader.x === c.x && leader.y === c.y && leader.dx === c.dx && leader.dy === c.dy) {
          const l = leader.s - CAR_GAP;
          if (l < lim) lim = Math.max(c.s, l);
        }

        // چراغ راهنمایی مقصد: قرمز یعنی توقف پشت خط
        if (!destRound && isSignalJunction(tx, ty) && c.s <= STOP_T + 0.02) {
          const axis = c.dx !== 0 ? 'x' : 'y';
          const st = trafficLightState(tx, ty, axis, this.clock);
          if (st !== 'green' && !(st === 'yellow' && c.s >= STOP_T - 0.16)) {
            if (STOP_T < lim) lim = Math.max(c.s, STOP_T);
          }
        }

        if (destRound) {
          // فاصله‌ی ادغام با خودروهایی که همین حالا دور میدان می‌چرخند
          const thetaIn = Math.atan2(-c.dy, -c.dx);
          const rlist = roundGroups.get(tx + ',' + ty);
          if (rlist) {
            let block = false, rcN = 0;
            for (let j = 0; j < rlist.length; j++) {
              const rc = rlist[j];
              if (!rc.round) continue;
              rcN++;
              const d = ((thetaIn - rc.round.theta) % TAU + TAU) % TAU;
              if (d * RB_R < CAR_GAP * 0.78) { block = true; break; }
            }
            // میدان پر است: خودروی تازه وارد نشود تا دور میدان قفل نشود
            if (rcN >= 7) block = true;
            if (block) lim = Math.min(lim, Math.max(c.s, 1 - RB_R - 0.012));
          }
        } else if (c.s <= 1 - CAR_ZONE + 0.002 && tb) {
          // انتخاب مسیر بعدی کمی زودتر، برای بررسی جا و خروجی
          if (!c.nextDir) {
            this._rng = c.rng;
            c.nextDir = this.chooseDir(tx, ty, c.dx, c.dy);
            this._rng = null;
            c.nextKey = c.nextDir ? (tx + ',' + ty + ',' + c.nextDir[0] + ',' + c.nextDir[1]) : null;
          }
          let blocked = false;
          const owner = box.get(idx(tx, ty));
          // اگر خودروی دیگری وسط چهارراه است، وارد نشو (مگر اینکه خیلی طول کشیده باشد)
          if (owner && owner !== c.key && c.wait < JAM_WAIT) blocked = true;
          // اگر ابتدای خیابان خروجی جا ندارد، وارد جعبه نشو تا چهارراه قفل نشود
          // (بعد از انتظار طولانی، اجازه‌ی حرکت بده تا قفل چهارراه‌ها باز شود)
          if (c.nextKey && c.wait < JAM_WAIT) {
            const nl = groups.get(c.nextKey);
            if (nl && nl.length && nl[0].s < CAR_ZONE + CAR_GAP) blocked = true;
          }
          if (blocked) {
            const stop = 1 - CAR_ZONE;
            if (stop < lim) lim = Math.max(c.s, stop);
          }
        }

        this.stepCar(c, dt, lim);
      }
    }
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
    const tb = (typeof state !== 'undefined' && state) ? state.grid[idx(car.x, car.y)].b : null;
    const off = tb && tb.type ? roadLane(tb.type) : LANE_OFF;
    return { x: p.x, y: p.y, ang, alpha: 1, off };
  }
};

/* ---------- رسم خودروها (زاویه‌دار و حجم‌دار) ---------- */
const CAR_DIMS = {
  sedan:  { len: 14.6, wid: 6.4, belt: 3.0, roof: 5.8, wR: 1.8, boxy: false, bx0: -3.4, bx1: 2.1, bw: 2.72, tx0: -2.3, tx1: 1.0, tw: 2.28 },
  hatch:  { len: 12.4, wid: 6.3, belt: 3.05, roof: 6.0, wR: 1.8, boxy: false, bx0: -3.9, bx1: 1.8, bw: 2.68, tx0: -3.1, tx1: 0.6, tw: 2.22 },
  compact:{ len: 11.2, wid: 6.0, belt: 3.0, roof: 5.7, wR: 1.75, boxy: false, bx0: -3.3, bx1: 1.6, bw: 2.5, tx0: -2.6, tx1: 0.5, tw: 2.1 },
  sports: { len: 14.2, wid: 6.6, belt: 2.45, roof: 4.9, wR: 1.75, boxy: false, bx0: -3.6, bx1: 1.9, bw: 2.62, tx0: -1.6, tx1: 0.6, tw: 2.0, spoiler: true },
  taxi:   { len: 14.6, wid: 6.4, belt: 3.0, roof: 6.0, wR: 1.8, boxy: false, bx0: -3.4, bx1: 2.1, bw: 2.72, tx0: -2.3, tx1: 1.0, tw: 2.28, taxi: true },
  van:    { len: 16.6, wid: 7.0, belt: 3.3, roof: 7.2, wR: 1.95, boxy: true, bx0: -6.3, bx1: 3.2, bw: 2.95, tx0: -5.9, tx1: 2.2, tw: 2.70, pillars: [0.52] },
  suv:    { len: 15.2, wid: 7.0, belt: 3.35, roof: 6.6, wR: 2.0, boxy: true, bx0: -4.6, bx1: 2.3, bw: 2.95, tx0: -4.1, tx1: 1.3, tw: 2.6, rails: true },
  pickup: { len: 15.6, wid: 6.7, belt: 3.2, roof: 6.3, wR: 1.95, boxy: true, bx0: -1.5, bx1: 2.6, bw: 2.86, tx0: -0.7, tx1: 1.5, tw: 2.44, bed: true, pillars: [0.5] },
  truck:  { len: 20.0, wid: 7.6, belt: 3.5, roof: 7.0, wR: 2.25, boxy: true, bx0: 3.0, bx1: 8.9, bw: 3.1, tx0: 3.7, tx1: 8.1, tw: 2.78, cargo: true, cargoH: 8.4, pillars: [0.5] },
  bus:    { len: 21.0, wid: 7.6, belt: 3.7, roof: 7.6, wR: 2.25, boxy: true, bx0: -9.3, bx1: 9.4, bw: 3.05, tx0: -9.0, tx1: 9.0, tw: 2.86, bus: true, pillars: [0.24, 0.5, 0.76] }
};

function carFace(ctx, pts, fill, stroke, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw || 0.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

/* پلان بدنه از بالا (ساعت‌گرد در مختصات محلی رو به جلو) */
function carPlanPts(hl, hw, boxy) {
  const fr = boxy ? 0.9 : 0.76, rr = boxy ? 0.86 : 0.8, sh = boxy ? 0.8 : 1.25;
  return [
    [-hl, -hw * rr], [-hl + sh, -hw], [hl * 0.62, -hw], [hl, -hw * fr],
    [hl, hw * fr], [hl * 0.62, hw], [-hl + sh, hw], [-hl, hw * rr]
  ];
}

function carLerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

/* خودرو با نمای سه‌ربعی مایل: بدنه‌ی برجسته، کابین شیب‌دار، شیشه‌ها، چرخ‌های نمایان و چراغ‌ها */
function drawCarBody(ctx, car, night, lite, braking, ang) {
  ang = ang || 0;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const dim = CAR_DIMS[car.kind] || CAR_DIMS.sedan;
  const hl = dim.len * 0.5, hw = dim.wid * 0.5;
  const col = car.color;
  const belt = dim.belt, roof = dim.roof;
  const side = ca >= 0 ? 1 : -1;
  // تصویر مایل نقطه‌ی (x جلو، y پهلو، z ارتفاع) روی صفحه‌ی نمایش
  const P = (x, y, z) => [x * ca - y * sa, x * sa + y * ca - z];
  // خط دور تیره‌ی کارتونی برای همه‌ی خودروها (در حالت ساده کمی نازک‌تر)
  const edge = lite ? 'rgba(10,20,24,.62)' : 'rgba(9,18,22,.88)';
  const edgeW = lite ? 0.62 : 0.9;

  // سایه‌ی نرم روی زمین
  ctx.save();
  ctx.translate(1.3, 2.1);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.ellipse(0, 0, hl * 1.03, hw * 1.12, 0, 0, TAU);
  ctx.fillStyle = 'rgba(8,22,18,.26)';
  ctx.fill();
  ctx.restore();

  // بدنه‌ی پایینی (یک منشور کوتاه با سقف رنگی)
  const z0 = 1.05, z1 = belt;
  const plan = carPlanPts(hl, hw, dim.boxy);
  const n = plan.length;
  const topPts = plan.map(p => P(p[0], p[1], z1));
  const botPts = plan.map(p => P(p[0], p[1], z0));
  for (let i = 0; i < n; i++) {
    const a = plan[i], b = plan[(i + 1) % n];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const nx = ey, ny = -ex;
    const len = Math.hypot(nx, ny) || 1;
    const nsy = (nx * sa + ny * ca) / len;
    if (nsy <= 0.02) continue;
    carFace(ctx, [botPts[i], botPts[(i + 1) % n], topPts[(i + 1) % n], topPts[i]], shade(col, -0.32 + 0.2 * nsy), edge, edgeW);
    if (!lite) {
      const l0 = P(a[0], a[1], z0), l1 = P(b[0], b[1], z0), l2 = P(b[0], b[1], z0 + 0.42), l3 = P(a[0], a[1], z0 + 0.42);
      carFace(ctx, [l0, l1, l2, l3], 'rgba(8,18,18,.28)');
    }
  }
  carFace(ctx, topPts, shade(col, 0.12), edge, edgeW);
  // نوار رنگی بدنه (اتوبوس و ون): خط تیره‌ی افقی روی پهلو
  if (dim.bus || dim.van) {
    const sy = side * (hw + 0.02);
    carFace(ctx, [P(-hl + 0.8, sy, z0 + 0.55), P(hl - 0.8, sy, z0 + 0.55), P(hl - 0.8, sy, z0 + 1.15), P(-hl + 0.8, sy, z0 + 1.15)], dim.bus ? 'rgba(255,244,214,.82)' : 'rgba(255,255,255,.35)', edge, 0.35);
  }
  // اتاق بار بزرگ کامیون (پشت کابین)
  if (dim.cargo) {
    const xr = -hl + 0.35, xf = dim.bx0 - 0.5, by = hw - 0.1, zb = belt - 0.15, zt = dim.cargoH;
    const boxCol = '#dfe6e8';
    // وجه عقب
    if (-sa > 0.02) carFace(ctx, [P(xr, -by, zb), P(xr, by, zb), P(xr, by, zt), P(xr, -by, zt)], shade(boxCol, -0.3), edge, edgeW);
    // وجه پهلو
    const sy = side * by;
    carFace(ctx, [P(xr, sy, zb), P(xf, sy, zb), P(xf, sy, zt), P(xr, sy, zt)], shade(boxCol, side > 0 ? -0.12 : -0.22), edge, edgeW);
    // سقف
    carFace(ctx, [P(xr, -by, zt), P(xf, -by, zt), P(xf, by, zt), P(xr, by, zt)], shade(boxCol, 0.16), edge, edgeW);
    if (!lite) {
      // نوار رنگی شرکت حمل‌ونقل
      carFace(ctx, [P(xr + 0.6, sy - side * 0.04, zb + 1.1), P(xf - 0.6, sy - side * 0.04, zb + 1.1), P(xf - 0.6, sy - side * 0.04, zb + 2.3), P(xr + 0.6, sy - side * 0.04, zb + 2.3)], col, null, 0);
      strokeLine(ctx, P(xr + 1.2, sy - side * 0.04, zt - 0.5)[0], P(xr + 1.2, sy - side * 0.04, zt - 0.5)[1], P(xf - 1.2, sy - side * 0.04, zt - 0.5)[0], P(xf - 1.2, sy - side * 0.04, zt - 0.5)[1], 'rgba(255,255,255,.5)', 0.7);
      // درهای عقب
      strokeLine(ctx, P(xr - 0.02, 0, zb + 0.4)[0], P(xr - 0.02, 0, zb + 0.4)[1], P(xr - 0.02, 0, zt - 0.4)[0], P(xr - 0.02, 0, zt - 0.4)[1], 'rgba(50,60,64,.45)', 0.8);
    }
  }
  if (!lite) {
    // برق سطح کاپوت و صندوق
    const g0 = P(hl * 0.72, -hw * 0.46, z1 + 0.01), g1 = P(hl * 0.16, -hw * 0.46, z1 + 0.01);
    const g2 = P(hl * 0.16, -hw * 0.12, z1 + 0.01), g3 = P(hl * 0.72, -hw * 0.12, z1 + 0.01);
    carFace(ctx, [g0, g1, g2, g3], 'rgba(255,255,255,.16)');
  }
  // اتاق بار باز پیکاپ
  if (dim.bed) {
    const bx = hl - 0.3, ex = dim.bx0 - 0.35, by = hw - 0.7;
    carFace(ctx, [P(-bx, -by, z1 + 0.02), P(ex, -by, z1 + 0.02), P(ex, by, z1 + 0.02), P(-bx, by, z1 + 0.02)], 'rgba(10,20,20,.46)');
    // بار و جعبه‌های داخل اتاقک پیکاپ (بر اساس رنگ خودرو)
    const cargoCols = ['#d9b06a', '#9fc2d8', '#cf8d62', '#c7d3a8'];
    const ci = (col.charCodeAt(1) + col.charCodeAt(3)) % cargoCols.length;
    if (hl > 6) {
      const cxc = -hl + 2.4, cy0 = -by * 0.42, cz = z1;
      carFace(ctx, [P(cxc - 1.5, cy0, cz), P(cxc + 1.1, cy0, cz), P(cxc + 1.1, cy0 + by * 0.9, cz), P(cxc - 1.5, cy0 + by * 0.9, cz)], shade(cargoCols[ci], -0.08), 'rgba(20,24,26,.65)', 0.55);
      carFace(ctx, [P(cxc - 1.5, cy0, cz + 1.6), P(cxc + 1.1, cy0, cz + 1.6), P(cxc + 1.1, cy0 + by * 0.9, cz + 1.6), P(cxc - 1.5, cy0 + by * 0.9, cz + 1.6)], shade(cargoCols[ci], 0.16), 'rgba(20,24,26,.65)', 0.55);
      carFace(ctx, [P(cxc - 1.5, cy0, cz), P(cxc - 1.5, cy0 + by * 0.9, cz), P(cxc - 1.5, cy0 + by * 0.9, cz + 1.6), P(cxc - 1.5, cy0, cz + 1.6)], shade(cargoCols[ci], -0.24), 'rgba(20,24,26,.55)', 0.5);
    }
    if (!lite) {
      for (const tx of [-bx + 1.1, bx - 1.4]) {
        const q0 = P(-tx, -by, z1 + 0.03), q1 = P(-tx, by, z1 + 0.03);
        strokeLine(ctx, q0[0], q0[1], q1[0], q1[1], 'rgba(0,0,0,.2)', 0.6);
      }
    }
  }

  // چرخ‌های نمایان (سمت رو به بیننده) با طوقه
  const axle = hl * 0.6;
  const wy = side * (hw - 0.12);
  const rim = shade(col, 0.34);
  for (const wx of [axle, -axle]) {
    if (!lite) {
      const arch = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        arch.push(P(wx + Math.cos(a) * (dim.wR + 0.3), wy, dim.wR + Math.sin(a) * (dim.wR + 0.3)));
      }
      carFace(ctx, arch, 'rgba(10,16,18,.88)');
    }
    const seg = lite ? 6 : 10;
    const tire = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * TAU;
      tire.push(P(wx + Math.cos(a) * dim.wR, wy, dim.wR + Math.sin(a) * dim.wR));
    }
    carFace(ctx, tire, '#1a2023', lite ? 'rgba(4,8,10,.7)' : 'rgba(4,8,10,.92)', 0.8);
    if (!lite) {
      const hub = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        hub.push(P(wx + Math.cos(a) * dim.wR * 0.46, wy, dim.wR + Math.sin(a) * dim.wR * 0.46));
      }
      carFace(ctx, hub, rim, 'rgba(15,22,24,.65)', 0.5);
      fillCircle(ctx, P(wx, wy - 0.1, dim.wR)[0], P(wx, wy - 0.1, dim.wR)[1], dim.wR * 0.15, 'rgba(30,38,42,.75)');
    }
  }

  // کابین: شیشه‌های شیب‌دار + ستون‌ها + سقف
  const bz = z1 + 0.02;
  const cabBase = [[dim.bx0, -dim.bw], [dim.bx1, -dim.bw], [dim.bx1, dim.bw], [dim.bx0, dim.bw]];
  const cabTop = [[dim.tx0, -dim.tw], [dim.tx1, -dim.tw], [dim.tx1, dim.tw], [dim.tx0, dim.tw]];
  for (let i = 0; i < 4; i++) {
    const a = cabBase[i], b = cabBase[(i + 1) % 4];
    const a2 = cabTop[i], b2 = cabTop[(i + 1) % 4];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const nx = ey, ny = -ex;
    const nl = Math.hypot(nx, ny) || 1;
    const nsy = (nx * sa + ny * ca) / nl;
    if (nsy <= 0.02) continue;
    const isFront = i === 1, isRear = i === 3, isSide = (i === 0 || i === 2);
    let glass;
    if (isFront) glass = nsy > 0.6 ? '#375a73' : '#2b475c';
    else if (isRear) glass = '#22394b';
    else glass = nsy > 0.45 ? '#31526b' : '#223a4b';
    const q = [P(a[0], a[1], bz), P(b[0], b[1], bz), P(b2[0], b2[1], roof), P(a2[0], a2[1], roof)];
    carFace(ctx, q, glass, edge, edgeW * 0.8);
    if (!lite) {
      if (isFront) {
        // برق شیشه‌ی جلو
        const h0 = carLerp2(a, b, 0.16), h1 = carLerp2(a, b, 0.42), h2 = carLerp2(a2, b2, 0.3), h3 = carLerp2(a2, b2, 0.56);
        carFace(ctx, [P(h0[0], h0[1], bz), P(h1[0], h1[1], bz), P(h2[0], h2[1], roof), P(h3[0], h3[1], roof)], 'rgba(190,226,246,.34)');
      } else if (isSide) {
        // ستون‌های وسط شیشه
        const pillars = dim.pillars || [0.44];
        const pw = dim.pillars ? 0.07 : 0.1;
        for (const p0 of pillars) {
          const pa = carLerp2(a, b, p0 - pw), pb = carLerp2(a, b, p0 + pw);
          const pc = carLerp2(a2, b2, p0 - pw + 0.03), pd = carLerp2(a2, b2, p0 + pw + 0.03);
          carFace(ctx, [P(pa[0], pa[1], bz), P(pb[0], pb[1], bz), P(pd[0], pd[1], roof), P(pc[0], pc[1], roof)], shade(col, -0.16));
        }
        // نوار برق شیشه‌ی بغل
        const s0 = carLerp2(a, b, 0.06), s1 = carLerp2(a, b, 0.3), s2 = carLerp2(a2, b2, 0.12), s3 = carLerp2(a2, b2, 0.34);
        carFace(ctx, [P(s0[0], s0[1], bz + 1.5), P(s1[0], s1[1], bz + 1.5), P(s2[0], s2[1], roof - 0.25), P(s3[0], s3[1], roof - 0.25)], 'rgba(190,226,246,.2)');
      }
    }
  }
  const roofPts = cabTop.map(p => P(p[0], p[1], roof));
  const roofFill = dim.sports ? shade(col, 0.08) : shade(col, 0.2);
  carFace(ctx, roofPts, roofFill, edge, edgeW);
  if (!lite) {
    const r0 = P(dim.tx0 + 0.7, -dim.tw * 0.45, roof + 0.01), r1 = P(dim.tx1 - 0.7, -dim.tw * 0.45, roof + 0.01);
    const r2 = P(dim.tx1 - 0.7, -dim.tw * 0.05, roof + 0.01), r3 = P(dim.tx0 + 0.7, -dim.tw * 0.05, roof + 0.01);
    carFace(ctx, [r0, r1, r2, r3], 'rgba(255,255,255,.14)');
  }

  // جزئیات سقف
  if (dim.rails) {
    for (const ry of [-1, 1]) {
      const q0 = P(dim.tx0 + 0.5, ry * (dim.tw - 0.32), roof + 0.22), q1 = P(dim.tx1 - 0.4, ry * (dim.tw - 0.32), roof + 0.22);
      strokeLine(ctx, q0[0], q0[1], q1[0], q1[1], '#2d3639', lite ? 0.8 : 0.6);
    }
  }
  if (dim.taxi) {
    const cxm = (dim.tx0 + dim.tx1) * 0.5;
    const q = P(cxm, 0, roof + 0.55);
    fillEllipse(ctx, q[0], q[1] + 0.35, 1.55, 0.95, '#2b3639');
    fillEllipse(ctx, q[0], q[1], 1.25, 0.72, '#ffe27a');
    if (!lite) fillEllipse(ctx, q[0] - 0.3, q[1] - 0.15, 0.45, 0.25, 'rgba(255,255,255,.7)');
  }

  // آینه‌های بغل
  if (!lite) {
    const m = P(dim.bx1 - 0.35, side * (dim.bw + 0.55), belt + 0.35);
    fillEllipse(ctx, m[0], m[1], 0.95, 0.62, shade(col, -0.34));
    const m2 = P(dim.bx1 - 0.35, -side * (dim.bw + 0.3), belt + 0.45);
    fillEllipse(ctx, m2[0], m2[1], 0.6, 0.42, shade(col, -0.38));
  }

  // چراغ‌های جلو (درشت و کارتونی با حاشیه‌ی تیره)
  for (const sy of [-1, 1]) {
    const q = P(hl * 0.95, sy * hw * 0.6, belt - 0.62);
    fillEllipse(ctx, q[0], q[1], lite ? 1.35 : 1.65, 0.95, 'rgba(18,24,26,.85)');
    fillEllipse(ctx, q[0], q[1], lite ? 1.05 : 1.3, 0.7, lite ? '#fff2c2' : '#ffeab6');
    if (!lite) fillEllipse(ctx, q[0] - 0.3, q[1] - 0.22, 0.55, 0.32, 'rgba(255,255,255,.85)');
  }
  // گلگیرهای برجسته و سپر جلو/عقب
  if (!lite) {
    for (const wx of [axle, -axle]) {
      const gg = P(wx, side * (hw + 0.02), belt - 0.05);
      fillEllipse(ctx, gg[0], gg[1] + 1.0, 2.6, 1.2, 'rgba(10,16,18,.28)');
    }
    const bf = P(hl + 0.12, 0, 1.35);
    const bb = P(-hl - 0.12, 0, 1.35);
    fillEllipse(ctx, bf[0], bf[1], 2.0, 0.9, 'rgba(20,26,28,.5)');
    fillEllipse(ctx, bb[0], bb[1], 2.0, 0.9, 'rgba(20,26,28,.5)');
  }
  // چراغ‌های عقب
  for (const sy of [-1, 1]) {
    const q = P(-hl * 0.97, sy * hw * 0.6, belt - 0.52);
    fillEllipse(ctx, q[0], q[1], 1.15, 0.72, braking ? '#ff6a50' : '#cf4334');
    if (braking && !lite) fillEllipse(ctx, q[0] - 0.3, q[1] + 0.25, 2.2, 1.5, 'rgba(255,84,56,.28)');
  }

  // نور چراغ‌ها در شب
  if (night > 0.25) {
    const front = P(hl + 1.2, 0, 0.4);
    for (const sy of [-1, 1]) {
      const q = P(hl + 2.4, sy * hw * 0.55, belt - 0.62);
      fillCircle(ctx, q[0], q[1], lite ? 1.7 : 2.4, 'rgba(255,232,168,.34)');
    }
    if (!lite) {
      ctx.save();
      ctx.translate(front[0], front[1]);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(lite ? 2.6 : 5.4, 0, lite ? 2.6 : 5.6, 1.5, 0, 0, TAU);
      ctx.fillStyle = 'rgba(255,226,150,.14)';
      ctx.fill();
      ctx.restore();
      const q = P(hl * 0.7, side * hw * 0.5, z0 - 0.55);
      fillEllipse(ctx, q[0], q[1], 2.4, 1.0, 'rgba(255,244,210,.2)');
    }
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
    drawCarBody(ctx, car, night, simple, car.wait > 0.12, pose.ang);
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
      if (!isRoadType(b.type)) {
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
