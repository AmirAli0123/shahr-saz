'use strict';

/* ============================================================
   جلوه‌های ذره‌ای: گرد و خاک ساخت، کاغذرنگی، امتیاز شناور
   ============================================================ */
const particles = [];
const popups = [];
const screenParticles = [];
const fireworks = [];
const FW_COLORS = ['#ffd66b', '#ff8f6b', '#7fe0d0', '#f7a8c4', '#b9a2ff', '#fff3c2', '#8fe58f'];
const smokeTimers = new Map();
let fxRng = mulberry32(90210);
const fxRand = () => fxRng();
const fxRange = (a, b) => a + (b - a) * fxRng();

const BUILD_COLORS = {
  house: ['#f3e1c1', '#d36a4e', '#fff7e6', '#c95b47'],
  shop: ['#fff0c8', '#2f958a', '#e2644a', '#f3e1c1'],
  factory: ['#c17458', '#8f9a9c', '#ffd27a', '#a95a43'],
  mine: ['#8f8072', '#c98b3f', '#f4c95d', '#b47c49'],
  park: ['#7cc274', '#f0a2bd', '#4ea36b', '#fff7e6'],
  school: ['#f2ddb2', '#ca5b45', '#fff7e6', '#ffd27a'],
  power: ['#d8d5ca', '#7f8a8c', '#ffd66b', '#b5b9b8'],
  water: ['#58b5d6', '#9ad8ea', '#eef7fb', '#2e84a8'],
  road: ['#d9d2c2', '#687078', '#fff7e6']
};

const FX = {
  clear() {
    particles.length = 0;
    popups.length = 0;
    screenParticles.length = 0;
    fireworks.length = 0;
    smokeTimers.clear();
  },

  spawnParticle(p) {
    const cap = (typeof Perf !== 'undefined' && Perf.lite) ? 200 : 520;
    if (particles.length > cap) particles.shift();
    particles.push(p);
  },

  popup(wx, wy, text, kind = 'cost', opts = {}) {
    const colors = { cost: '#ffb09b', refund: '#a8f0b8', income: '#bdf2a2', gold: '#ffe188', info: '#fff4dd', net: '#c3f3a4' };
    popups.push({
      x: wx, y: wy, text, kind,
      color: opts.color || colors[kind] || colors.info,
      life: opts.life || 1.7, maxLife: opts.life || 1.7,
      delay: opts.delay || 0, vy: opts.vy || 32, size: opts.size || 14.5
    });
  },

  burst(wx, wy, colors, count, opts = {}) {
    if (typeof Perf !== 'undefined' && Perf.lite) count = Math.max(4, Math.round(count * 0.6)); // حالت بهینه: ذرات کمتر
    const jx = opts.jitterX !== undefined ? opts.jitterX : 7;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + fxRange(-1, 1) * (opts.spread || 1.15);
      const sp = fxRange(0.35, 1) * (opts.speed || 58);
      const life = fxRange(opts.lifeMin || 0.55, opts.lifeMax || 0.95);
      this.spawnParticle({
        kind: opts.kind || 'dot',
        x: wx + fxRange(-jx, jx),
        y: wy + fxRange(-2, 2),
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - (opts.up || 0),
        g: opts.gravity !== undefined ? opts.gravity : 150,
        drag: opts.drag || 0.4,
        life, max: life,
        size: fxRange(opts.sizeMin || 1.8, opts.sizeMax || 3.4),
        color: colors[Math.floor(fxRand() * colors.length)],
        rot: fxRange(0, TAU), vr: fxRange(-5, 5),
        alpha: opts.alpha || 0.95, grow: 0, shape: opts.shape || 'dot'
      });
    }
  },

  build(type, wx, wy) {
    const colors = BUILD_COLORS[type] || BUILD_COLORS.house;
    this.burst(wx, wy - 10, colors, type === 'road' ? 5 : 13, {
      speed: 48, up: 18, gravity: 190, sizeMin: 1.6, sizeMax: 3.2, lifeMin: 0.45, lifeMax: 0.85
    });
    if (type !== 'road') {
      this.spawnParticle({
        kind: 'puff', x: wx, y: wy - 5, vx: fxRange(-7, 7), vy: -12, g: -4, drag: 0.8,
        life: 0.55, max: 0.55, size: 11, grow: 18, color: '#f5ecd9', alpha: 0.4, rot: 0, vr: 0
      });
    }
  },

  upgrade(wx, wy) {
    this.burst(wx, wy - 22, ['#ffe188', '#fff3c2', '#f6b84b', '#ffffff'], 20, {
      speed: 78, up: 22, gravity: 40, drag: 1.2, sizeMin: 2.2, sizeMax: 4.2, lifeMin: 0.8, lifeMax: 1.35, kind: 'spark', shape: 'spark'
    });
  },

  demolish(wx, wy) {
    const n = (typeof Perf !== 'undefined' && Perf.lite) ? 7 : 12;
    for (let i = 0; i < n; i++) {
      this.spawnParticle({
        kind: 'puff', x: wx + fxRange(-12, 12), y: wy + fxRange(-8, 6),
        vx: fxRange(-24, 24), vy: fxRange(-26, 2), g: -8, drag: 1.5,
        life: fxRange(0.6, 1.15), max: 1.15, size: fxRange(7, 13), grow: 22,
        color: i % 3 === 0 ? '#e2cfb4' : '#d9c7ac', alpha: 0.55, rot: 0, vr: 0
      });
    }
    this.burst(wx, wy - 8, ['#b99b82', '#8f7d6e', '#d8c7af', '#c17458'], 14, {
      speed: 90, up: 50, gravity: 320, sizeMin: 2.4, sizeMax: 4.8, lifeMin: 0.6, lifeMax: 1.05, shape: 'rect', alpha: 0.9
    });
  },

  coin(wx, wy) {
    this.burst(wx, wy - 20, ['#ffd66b', '#ffe9a8', '#f2b23f'], 7, {
      speed: 42, up: 28, gravity: 120, sizeMin: 2.2, sizeMax: 3.5, lifeMin: 0.6, lifeMax: 0.95, kind: 'spark', shape: 'spark'
    });
  },

  mission(wx, wy) {
    this.burst(wx, wy - 18, ['#ffe188', '#ffb3c7', '#8fe3cf', '#fff6d8', '#f4b04b'], 32, {
      speed: 120, up: 45, gravity: 110, drag: 0.9, sizeMin: 2.6, sizeMax: 5.2, lifeMin: 1.0, lifeMax: 1.7, kind: 'spark'
    });
  },

  smoke(wx, wy, tint = '#eeeae2', strength = 1) {
    if (typeof Perf !== 'undefined' && Perf.lite && particles.length > 110) return; // حالت بهینه: سقف ذرات دود
    this.spawnParticle({
      kind: 'smoke',
      x: wx + fxRange(-2, 2), y: wy + fxRange(-2, 2),
      vx: fxRange(5, 11) * strength, vy: fxRange(-17, -11) * strength,
      g: -1.2, drag: 0.12,
      life: fxRange(2.4, 3.8), max: 3.8,
      size: fxRange(4.5, 7) * strength, grow: fxRange(7, 10) * strength,
      color: tint, alpha: 0.3, rot: fxRange(0, TAU), vr: fxRange(-0.5, 0.5)
    });
  },

  confetti(w, h) {
    const colors = ['#f3b54a', '#e56b4d', '#2b9a8c', '#f7e7b2', '#6ac4da', '#e88aa4', '#9ad48e'];
    const n = (typeof Perf !== 'undefined' && Perf.lite) ? 32 : 76;
    for (let i = 0; i < n; i++) {
      screenParticles.push({
        x: fxRange(0, w), y: fxRange(-h * 0.35, -12),
        vx: fxRange(-34, 34), vy: fxRange(80, 190),
        g: 55, drag: 0.45, rot: fxRange(0, TAU), vr: fxRange(-5, 5),
        w: fxRange(5, 10), h: fxRange(2.6, 5.2),
        color: colors[Math.floor(fxRand() * colors.length)],
        life: fxRange(2.7, 4.2), maxLife: 4.2, sway: fxRange(0.6, 2.2), phase: fxRange(0, TAU)
      });
    }
    if (screenParticles.length > 220) screenParticles.splice(0, screenParticles.length - 220);
  },

  /* آتش‌بازی جشنی: راکت‌ها بالا می‌روند و به فوران‌های رنگی تبدیل می‌شوند */
  fireworks(w, h, count = 2) {
    const lite = typeof Perf !== 'undefined' && Perf.lite;
    const n = lite ? Math.min(count, 2) : count;
    const colors = FW_COLORS;
    for (let i = 0; i < n; i++) {
      fireworks.push({
        kind: 'rocket', delay: i * 0.42 + fxRange(0, 0.12),
        x: w * (0.16 + fxRand() * 0.68), y: h * 0.96 + 8,
        vx: fxRange(-14, 14), vy: -h * fxRange(0.82, 1.08),
        explodeY: h * (0.14 + fxRand() * 0.26), h,
        color: colors[Math.floor(fxRand() * colors.length)],
        life: 4, max: 4, size: 2
      });
    }
  },

  update(dt) {
    if (dt > 0.1) dt = 0.1;
    const fwLite = typeof Perf !== 'undefined' && Perf.lite;
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const p = fireworks[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      if (p.kind === 'rocket') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > p.explodeY) continue;
        fireworks.splice(i, 1);
        const sparks = fwLite ? 14 : 34;
        const inner = fwLite ? 7 : 18;
        const hh = p.h || View.h;
        const alt = FW_COLORS[(FW_COLORS.indexOf(p.color) + 2 + Math.floor(fxRand() * 2)) % FW_COLORS.length];
        for (let k = 0; k < sparks + inner; k++) {
          const outerRing = k < sparks;
          const cnt = outerRing ? sparks : inner;
          const idx = outerRing ? k : k - sparks;
          const a = (idx / cnt) * TAU + fxRange(-0.16, 0.16);
          const sp = (outerRing ? fxRange(hh * 0.2, hh * 0.4) : fxRange(hh * 0.08, hh * 0.18)) * (idx % 2 ? 0.86 : 1);
          const life = outerRing ? fxRange(1.1, 1.8) : fxRange(0.8, 1.25);
          fireworks.push({
            kind: 'spark', delay: 0, x: p.x, y: p.y,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            g: hh * 0.17, drag: outerRing ? 1.05 : 1.3,
            life, max: outerRing ? 1.8 : 1.25,
            color: outerRing ? (idx % 5 === 0 ? '#fff6d8' : p.color) : (idx % 3 === 0 ? '#fff3c8' : alt),
            size: fwLite ? 1.6 : fxRange(2.0, 3.0)
          });
        }
        if (fireworks.length > 320) fireworks.splice(0, fireworks.length - 320);
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) { fireworks.splice(i, 1); continue; }
      const f = Math.max(0, 1 - p.drag * dt);
      p.vx *= f; p.vy = p.vy * f + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (p.drag) {
        const f = Math.max(0, 1 - p.drag * dt);
        p.vx *= f; p.vy *= f;
      }
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += (p.vr || 0) * dt;
      if (p.grow) p.size += p.grow * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt;
      if (p.life <= 0) { popups.splice(i, 1); continue; }
      p.y -= p.vy * dt;
      p.vy *= Math.max(0, 1 - 1.3 * dt);
    }
    for (let i = screenParticles.length - 1; i >= 0; i--) {
      const p = screenParticles[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > View.h + 30) { screenParticles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.vx *= Math.max(0, 1 - p.drag * dt);
      p.x += p.vx * dt + Math.sin(View.time * p.sway + p.phase) * 16 * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  },

  resetTimersFor(b) {
    if (b && b.id) smokeTimers.delete(b.id);
  }
};
