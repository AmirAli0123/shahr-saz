'use strict';

/* ============================================================
   آسمان پویا: گرادیان، خورشید و ماه، ستاره‌ها، تپه‌ها، ابرها
   ============================================================ */
const Sky = {
  ready: false,
  stars: [],
  clouds: [],
  birds: []
};

const SKY_PALETTES = {
  day: { top: '#6fc1cf', mid: '#bfe3db', bot: '#f8efd9' },
  dusk: { top: '#414f92', mid: '#e38670', bot: '#f7d3a0' },
  night: { top: '#101b3c', mid: '#22345c', bot: '#505a7d' }
};

function initSky() {
  if (Sky.ready) return;
  const rng = mulberry32(7741);
  for (let i = 0; i < 110; i++) {
    Sky.stars.push({
      x: rng(), y: rng() * 0.68,
      r: 0.5 + rng() * 1.35,
      phase: rng() * TAU,
      speed: 0.7 + rng() * 2.1,
      plus: rng() > 0.86
    });
  }
  const cloudDefs = [
    [0.08, 0.20, 1.5, 7], [0.6, 0.12, 1.05, 5], [0.34, 0.34, 0.8, 9],
    [0.86, 0.29, 1.25, 4], [0.47, 0.06, 0.65, 6], [0.18, 0.42, 0.9, 3]
  ];
  cloudDefs.forEach(([x, y, s, sp], i) => {
    Sky.clouds.push({ x, y, s, speed: sp, seed: i * 1.7 });
  });
  for (let i = 0; i < 4; i++) {
    Sky.birds.push({ x: rng(), y: 0.12 + rng() * 0.2, speed: 0.012 + rng() * 0.01, phase: rng() * TAU, size: 0.8 + rng() * 0.5 });
  }
  Sky.ready = true;
}

function currentSkyColors(sky) {
  const d = clamp(sky.dusk + sky.dawn * 0.35, 0, 1);
  const n = clamp(sky.night, 0, 1);
  function blend(key) {
    let c = mixHex(SKY_PALETTES.day[key], SKY_PALETTES.dusk[key], d);
    c = mixHex(c, SKY_PALETTES.night[key], n);
    return c;
  }
  return { top: blend('top'), mid: blend('mid'), bot: blend('bot'), d, n };
}

function drawSky(ctx, w, h, sky, time) {
  initSky();
  const cols = currentSkyColors(sky);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, cols.top);
  grad.addColorStop(0.52, cols.mid);
  grad.addColorStop(1, cols.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const lite = typeof Perf !== 'undefined' && Perf.lite;

  // ستاره‌ها
  const starAlpha = clamp((sky.night - 0.08) * 1.4, 0, 1);
  if (starAlpha > 0.01) {
    const step = lite ? 2 : 1;
    ctx.save();
    for (let i = 0; i < Sky.stars.length; i += step) {
      const s = Sky.stars[i];
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * s.speed + s.phase));
      const a = starAlpha * tw * 0.9;
      const x = s.x * w, y = s.y * h;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff8e6';
      if (s.plus) {
        ctx.fillRect(x - s.r * 3, y - 0.5, s.r * 6, 1.1);
        ctx.fillRect(x - 0.5, y - s.r * 3, 1.1, s.r * 6);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // خورشید
  if (sky.sunT >= 0 && sky.sunT <= 1) {
    const sx = w * (0.1 + 0.8 * sky.sunT);
    const sy = h * (0.3 - 0.17 * Math.sin(sky.sunT * Math.PI));
    const warm = clamp(1 - Math.abs(sky.sunT - 0.5) * 2, 0, 1);
    if (!lite) {
      const halo = ctx.createRadialGradient(sx, sy, 6, sx, sy, 150 + 40 * warm);
      halo.addColorStop(0, 'rgba(255,236,170,.85)');
      halo.addColorStop(0.35, 'rgba(255,213,130,.28)');
      halo.addColorStop(1, 'rgba(255,205,120,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, 195, 0, TAU);
      ctx.fill();
    } else {
      fillCircle(ctx, sx, sy, 44, 'rgba(255,226,150,.18)');
    }
    ctx.beginPath();
    ctx.arc(sx, sy, 23, 0, TAU);
    ctx.fillStyle = '#fff2bc';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx - 5, sy - 5, 12, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fill();
  }

  // ماه
  if (sky.night > 0.1) {
    const nightT = clamp(((state.hour - 20 + 24) % 24) / 10, 0, 1);
    const mx = w * (0.16 + 0.68 * nightT);
    const my = h * (0.27 - 0.13 * Math.sin(nightT * Math.PI));
    ctx.save();
    ctx.globalAlpha = clamp(sky.night * 1.1, 0, 1);
    if (!lite) {
      const halo = ctx.createRadialGradient(mx, my, 5, mx, my, 95);
      halo.addColorStop(0, 'rgba(217,226,255,.5)');
      halo.addColorStop(0.4, 'rgba(170,190,255,.14)');
      halo.addColorStop(1, 'rgba(160,180,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 100, 0, TAU);
      ctx.fill();
    } else {
      fillCircle(ctx, mx, my, 36, 'rgba(190,205,255,.12)');
    }
    ctx.beginPath();
    ctx.arc(mx, my, 19, 0, TAU);
    ctx.fillStyle = '#f1f1df';
    ctx.fill();
    fillCircle(ctx, mx + 6, my - 5, 16, cols.top);
    fillCircle(ctx, mx - 8, my + 5, 2.2, 'rgba(130,150,190,.25)');
    ctx.restore();
  }

  // ابرها
  ctx.save();
  const cloudCount = lite ? 4 : Sky.clouds.length;
  for (let ci = 0; ci < cloudCount; ci++) {
    const c = Sky.clouds[ci];
    const cw = w + 340;
    const cx = ((c.x * cw + time * c.speed) % cw) - 170;
    const cy = c.y * h;
    const s = c.s * clamp(w / 900, 0.6, 1.25);
    const alpha = (0.3 - sky.night * 0.16) * (0.86 + 0.14 * Math.sin(time * 0.2 + c.seed));
    ctx.fillStyle = `rgba(255,252,244,${Math.max(0.04, alpha)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 54 * s, 16 * s, 0, 0, TAU);
    ctx.ellipse(cx - 34 * s, cy + 4 * s, 30 * s, 12 * s, 0, 0, TAU);
    ctx.ellipse(cx + 38 * s, cy + 3 * s, 33 * s, 13 * s, 0, 0, TAU);
    ctx.ellipse(cx - 8 * s, cy - 12 * s, 28 * s, 15 * s, 0, 0, TAU);
    ctx.ellipse(cx + 18 * s, cy - 10 * s, 23 * s, 13 * s, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // پرنده‌ها
  if (!lite && sky.night < 0.7) {
    ctx.save();
    ctx.strokeStyle = `rgba(36,62,61,${0.26 * (1 - sky.night)})`;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    for (const b of Sky.birds) {
      const span = w + 120;
      const bx = ((b.x * span + time * b.speed * span) % span) - 60;
      const by = (b.y + Math.sin(time * 0.4 + b.phase) * 0.018) * h;
      const flap = Math.sin(time * 4.2 + b.phase) * 2.4;
      const sc = b.size * 1.1;
      ctx.beginPath();
      ctx.moveTo(bx - 7 * sc, by - flap);
      ctx.quadraticCurveTo(bx - 2.5 * sc, by - 3.5 * sc, bx, by);
      ctx.quadraticCurveTo(bx + 2.5 * sc, by - 3.5 * sc, bx + 7 * sc, by - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // تپه‌های دوردست
  const hillBack = mixHex(cols.bot, sky.night > 0.5 ? '#263e55' : '#4c8a74', 0.42 + 0.18 * sky.night);
  const hillFront = mixHex(cols.bot, sky.night > 0.5 ? '#1c3145' : '#316b5a', 0.55 + 0.16 * sky.night);
  ctx.fillStyle = hillBack;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.bezierCurveTo(w * 0.13, h * 0.62, w * 0.25, h * 0.76, w * 0.4, h * 0.69);
  ctx.bezierCurveTo(w * 0.55, h * 0.61, w * 0.68, h * 0.76, w * 0.83, h * 0.67);
  ctx.bezierCurveTo(w * 0.92, h * 0.62, w * 0.97, h * 0.68, w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hillFront;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.82);
  ctx.bezierCurveTo(w * 0.16, h * 0.74, w * 0.29, h * 0.87, w * 0.46, h * 0.79);
  ctx.bezierCurveTo(w * 0.61, h * 0.72, w * 0.74, h * 0.86, w * 0.88, h * 0.78);
  ctx.bezierCurveTo(w * 0.94, h * 0.75, w * 0.98, h * 0.8, w, h * 0.8);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
}

/* سایه‌ی شبانه و ته‌رنگ غروب که روی جهان کشیده می‌شود */
function drawLightingOverlay(ctx, w, h, sky) {
  const dark = clamp(sky.night * 0.44, 0, 0.5);
  if (dark > 0.005) {
    ctx.fillStyle = `rgba(10,20,48,${dark})`;
    ctx.fillRect(0, 0, w, h);
  }
  const warm = clamp(sky.dusk * 0.09 + sky.dawn * 0.07, 0, 0.12);
  if (warm > 0.004) {
    ctx.fillStyle = `rgba(255,136,84,${warm})`;
    ctx.fillRect(0, 0, w, h);
  }
}

let _vignetteKey = '';
let _vignetteGrad = null;
function drawVignette(ctx, w, h) {
  const key = w + '×' + h;
  if (key !== _vignetteKey || !_vignetteGrad) {
    _vignetteGrad = ctx.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.35, w / 2, h * 0.48, Math.max(w, h) * 0.78);
    _vignetteGrad.addColorStop(0, 'rgba(10,30,25,0)');
    _vignetteGrad.addColorStop(1, 'rgba(10,30,25,.18)');
    _vignetteKey = key;
  }
  ctx.fillStyle = _vignetteGrad;
  ctx.fillRect(0, 0, w, h);
}
