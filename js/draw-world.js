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
  '#e4694f', '#f4ead6', '#2f958a', '#efb648', '#5a8db5', '#d77e9a',
  '#8c6bb1', '#3d9a5b', '#e9e2d2', '#c9553f', '#3f7fa6', '#f08f5c'
];
const CAR_KINDS = ['sedan', 'sedan', 'hatch', 'taxi', 'van', 'sedan', 'hatch'];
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
function drawCarBody(ctx, car, night, lite) {
  const kind = car.kind;
  const len = kind === 'van' ? 15.2 : (kind === 'hatch' ? 11.2 : 13.2);
  const wid = kind === 'van' ? 6.4 : 6.0;
  const hl = len / 2, hw = wid / 2;
  const col = car.color;
  const dark = shade(col, -0.24), light = shade(col, 0.22);

  // سایه
  fillEllipse(ctx, 1.8, 2.6, hl * 0.98, wid * 0.56, 'rgba(10,24,20,.26)');
  // چرخ‌ها
  if (lite) {
    roundRectPath(ctx, -hl * 0.62, -hw - 0.5, 2.4, wid + 1.2, 1);
    ctx.fillStyle = '#1d2326'; ctx.fill();
    roundRectPath(ctx, hl * 0.34, -hw - 0.5, 2.4, wid + 1.2, 1);
    ctx.fill();
  } else {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      roundRectPath(ctx, sx * hl * 0.56 - 1.2, sy * hw - (sy > 0 ? 0.4 : 0.8), 2.4, 1.4, 0.6);
      ctx.fillStyle = sy < 0 ? '#2a3033' : '#1b2023'; ctx.fill();
    }
  }
  // بدنه‌ی اصلی
  roundRectPath(ctx, -hl, -hw, len, wid, hw * 0.46);
  ctx.fillStyle = col; ctx.fill();
  if (!lite) {
    ctx.strokeStyle = 'rgba(20,32,28,.4)'; ctx.lineWidth = 0.55; ctx.stroke();
  }
  // نوار روشن بالای بدنه
  roundRectPath(ctx, -hl + 1.1, -hw + 0.7, len - 2.2, wid * 0.34, wid * 0.16);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
  // سایه‌ی پایین بدنه
  if (!lite) {
    roundRectPath(ctx, -hl + 1.4, hw * 0.34, len - 2.8, hw * 0.5, 1);
    ctx.fillStyle = 'rgba(8,22,18,.2)'; ctx.fill();
  }

  if (kind === 'van') {
    // کابین جلو و اتاق بار
    roundRectPath(ctx, -hl + 1.4, -hw + 0.8, len * 0.32, wid - 1.6, 1.4);
    ctx.fillStyle = '#2b4457'; ctx.fill();
    roundRectPath(ctx, -hl * 0.12, -hw + 0.9, len * 0.5, wid - 1.8, 1.1);
    ctx.fillStyle = light; ctx.fill();
  } else {
    // کابین و شیشه‌ها
    const cabL = len * (kind === 'hatch' ? 0.42 : 0.38);
    const cabX = -len * 0.16;
    roundRectPath(ctx, cabX, -hw + 0.95, cabL, wid - 1.9, 1.5);
    ctx.fillStyle = '#294153'; ctx.fill();
    // برق شیشه‌ی جلو
    if (!lite) {
      roundRectPath(ctx, cabX + cabL - 2.2, -hw + 1.2, 1.4, wid - 2.4, 0.6);
      ctx.fillStyle = 'rgba(190,226,242,.55)'; ctx.fill();
    }
    // سقف
    roundRectPath(ctx, cabX + 0.7, -hw + 1.55, cabL - 2.3, wid - 3.1, 1.0);
    ctx.fillStyle = kind === 'taxi' ? '#f7d35b' : light; ctx.fill();
    if (kind === 'taxi') {
      roundRectPath(ctx, -1.4, -hw + 2.0, 2.8, wid - 4.0, 0.8);
      ctx.fillStyle = '#2e3b3f'; ctx.fill();
    }
  }

  // چراغ‌های جلو و عقب
  const hx = hl - 0.9, tx = -hl + 0.85, ly = hw * 0.56;
  fillEllipse(ctx, hx, -ly, 0.95, 0.8, night > 0.25 ? '#fff4cc' : '#ffe8ae');
  fillEllipse(ctx, hx, ly, 0.95, 0.8, night > 0.25 ? '#fff4cc' : '#ffe8ae');
  fillEllipse(ctx, tx, -ly, 0.85, 0.72, '#d24a3b');
  fillEllipse(ctx, tx, ly, 0.85, 0.72, '#d24a3b');
  if (night > 0.25) {
    if (lite) {
      fillCircle(ctx, hx + 0.2, -ly, 1.5, 'rgba(255,228,160,.5)');
      fillCircle(ctx, hx + 0.2, ly, 1.5, 'rgba(255,228,160,.5)');
    } else {
      // نور چراغ جلو روی زمین (بیضی‌های محو، بدون shadowBlur)
      fillEllipse(ctx, hl + 5.2, -ly * 0.95, 6.0, 1.45, 'rgba(255,226,150,.17)');
      fillEllipse(ctx, hl + 5.2, ly * 0.95, 6.0, 1.45, 'rgba(255,226,150,.17)');
      fillEllipse(ctx, hl + 2.0, -ly, 2.2, 1.5, 'rgba(255,238,180,.32)');
      fillEllipse(ctx, hl + 2.0, ly, 2.2, 1.5, 'rgba(255,238,180,.32)');
      fillCircle(ctx, hx, -ly, 1.15, '#fff8dc');
      fillCircle(ctx, hx, ly, 1.15, '#fff8dc');
      fillCircle(ctx, tx, -ly, 1.0, '#ff7660');
      fillCircle(ctx, tx, ly, 1.0, '#ff7660');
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
    ctx.rotate(pose.ang);
    drawCarBody(ctx, car, night, simple);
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
