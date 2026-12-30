'use strict';

/* ============================================================
   شهرساز | تپه‌سبز — پیکربندی بازی
   ============================================================ */
/* اندازه‌ی نقشه (N) در زمان اجرا بر اساس اندازه‌ی شهر انتخاب‌شده تنظیم می‌شود */
const CITY_SIZES = {
  small: { id: 'small', name: 'شهر کوچک', n: 14, desc: 'نقشه‌ی جمع‌وجور و سریع؛ مناسب شروع و بازی روی گوشی' },
  medium: { id: 'medium', name: 'شهر متوسط', n: 20, desc: 'نقشه‌ی کلاسیک تپه‌سبز با فضای کافی برای رشد' },
  large: { id: 'large', name: 'شهر بزرگ', n: 28, desc: 'دشت وسیع با رودخانه‌ی بلند؛ برای امپراتوری‌های بزرگ' }
};
const SIZE_ORDER = ['small', 'medium', 'large'];
const DEFAULT_SIZE = 'medium';
let N = CITY_SIZES[DEFAULT_SIZE].n;
const TW = 68, TH = 34, HW = 34, HH = 17;
const DAY_SECONDS = 22;          // طول یک شبانه‌روز در سرعت عادی
const START_HOUR = 9;
const SAVE_KEY = 'shahr_saz_tapehsabz_v1';
const START_MONEY = 1450;
const REFUND_RATE = 0.35;

const TOOL_ORDER = ['hand', 'road', 'avenue', 'roundabout', 'house', 'shop', 'factory', 'park', 'school', 'power', 'water', 'bulldoze'];
const ROAD_TYPES = ['road', 'avenue', 'roundabout'];
function isRoadType(type) { return type === 'road' || type === 'avenue' || type === 'roundabout'; }
const STOP_T = 0.66; // فاصله‌ی خط توقف از مرکز کاشی مبدأ (بر حسب کاشی)

const DEFS = {
  hand: {
    name: 'جابه‌جایی', icon: 'hand', cost: 0, keys: ['KeyH'],
    short: 'دست',
    hint: 'نقشه را بکش، بزرگ‌نمایی کن یا روی ساختمان‌ها کلیک کن.',
    touchHint: 'با یک انگشت نقشه را بکش، با دو انگشت بزرگ‌نمایی کن و روی ساختمان ضربه بزن.',
    desc: 'با دست می‌توانی نقشه را جابه‌جا کنی و با کلیک روی هر ساختمان، جزئیاتش را ببینی.'
  },
  road: {
    name: 'جاده', icon: 'road', cost: 12, keys: ['KeyR'], short: 'جاده', upkeep: 0.35,
    hint: 'کلیک کن و بکش تا خیابان بسازی.',
    touchHint: 'انگشتت را روی زمین بکش تا خیابان بسازی.',
    desc: 'جاده‌ها ساختمان‌ها را به شهر وصل می‌کنند. هر واحد ۱۲ سکه. در چهارراه‌ها خودکار چراغ راهنمایی نصب می‌شود.'
  },
  avenue: {
    name: 'بلوار', icon: 'avenue', cost: 26, keys: ['KeyB'], short: 'بلوار', upkeep: 0.7,
    hint: 'بلوار پهن با دو خط عبوری و فضای سبز میانی بکش.',
    touchHint: 'انگشتت را بکش تا بلوار پهن با دو خط بسازی.',
    desc: 'بلوار خیابانی پهن با دو خط عبوری، نوار سبز میانی و چراغ‌های روشن است. گران‌تر است اما شیک‌تر و پرظرفیت‌تر.'
  },
  roundabout: {
    name: 'میدان', icon: 'roundabout', cost: 34, keys: ['KeyC'], short: 'میدان', upkeep: 0.9,
    hint: 'میدان گردش بساز و جاده‌ها را از هر طرف به آن وصل کن.',
    touchHint: 'برای ساخت میدان روی زمین ضربه بزن.',
    desc: 'میدان ترافیک چهارراه‌ها را روان می‌کند و با درخت وسطش جلوه‌ی شهر را زیباتر. خودروها داخل آن دور می‌زنند.'
  },
  house: {
    name: 'خانه', icon: 'house', cost: 65, keys: ['Digit1'], requiresRoad: true, maxLevel: 3, short: 'خانه',
    hint: 'کنار جاده بگذار تا شهروندان بیایند.',
    desc: 'خانه‌های دنج برای زندگی شهروندان. کنار پارک و مدرسه زودتر بزرگ و نوسازی می‌شوند.',
    levelNames: ['خانه حیاط‌دار', 'خانه دوطبقه', 'آپارتمان'],
    cap: [8, 14, 22], power: [2, 3, 4], water: [1.5, 2.5, 3.5], upkeep: [0.7, 1.1, 1.6]
  },
  shop: {
    name: 'فروشگاه', icon: 'shop', cost: 110, keys: ['Digit2'], requiresRoad: true, maxLevel: 3, short: 'فروشگاه',
    hint: 'کنار جاده بساز؛ هم شغل می‌سازد هم درآمد.',
    desc: 'فروشگاه‌ها هم درآمد و هم شغل می‌سازند. برای رونق به نیروی کار کافی نیاز دارند.',
    levelNames: ['بقالی محله', 'فروشگاه مرکزی', 'مرکز تجاری'],
    jobs: [10, 17, 26], income: [10, 17, 26], power: [2, 3.5, 5], water: [1, 2, 3], upkeep: [1.2, 2, 3]
  },
  factory: {
    name: 'کارگاه', icon: 'factory', cost: 150, keys: ['Digit3'], requiresRoad: true, maxLevel: 3, short: 'کارگاه',
    hint: 'دور از خانه‌ها بساز؛ آلودگی ایجاد می‌کند.',
    desc: 'کارگاه‌ها شغل و درآمد بیشتری می‌آورند، اما برای خانه‌های اطراف آلودگی می‌سازند.',
    levelNames: ['کارگاه کوچک', 'کارخانه', 'مجموعه صنعتی'],
    jobs: [12, 20, 32], income: [12, 21, 34], power: [3.5, 5.5, 8], water: [2.5, 4, 6], upkeep: [1.8, 2.8, 4]
  },
  park: {
    name: 'پارک', icon: 'park', cost: 45, keys: ['Digit4'], requiresRoad: false, maxLevel: 1, short: 'پارک',
    hint: 'بین خانه‌ها بگذار تا شادکامی بالا برود.',
    desc: 'پارک‌ها شادکامی خانه‌های اطراف را بالا می‌برند و منظره شهر را قشنگ‌تر می‌کنند.',
    power: [0], water: [0.5], upkeep: [0.8]
  },
  school: {
    name: 'مدرسه', icon: 'school', cost: 180, keys: ['Digit5'], requiresRoad: true, maxLevel: 1, short: 'مدرسه',
    hint: 'کنار جاده و نزدیک خانه‌ها بساز.',
    desc: 'مدرسه شادکامی و رشد خانه‌های اطراف را تقویت می‌کند. برای بچه‌های شهر لازم است!',
    power: [2.5], water: [2], upkeep: [1.5]
  },
  power: {
    name: 'نیروگاه', icon: 'plant', cost: 240, keys: ['Digit6'], requiresRoad: true, maxLevel: 1, short: 'نیروگاه',
    hint: 'دور از خانه‌ها بساز؛ ۴۰ واحد برق تولید می‌کند.',
    desc: 'هر نیروگاه ۴۰ واحد برق تولید می‌کند، اما کمی آلودگی و سر و صدا دارد.',
    power: [1.5], water: [3], upkeep: [3.0], powerCap: 40
  },
  water: {
    name: 'برج آب', icon: 'watertower', cost: 170, keys: ['Digit7'], requiresRoad: true, maxLevel: 1, short: 'برج آب',
    hint: 'برای تأمین آب شهر بساز؛ ۴۰ واحد آب می‌دهد.',
    desc: 'هر برج آب ۴۰ واحد آب برای شهر فراهم می‌کند. بدون آب، شهر تشنه می‌ماند.',
    power: [2], water: [0], upkeep: [1.8], waterCap: 40
  },
  bulldoze: {
    name: 'تخریب', icon: 'trash', cost: 0, keys: ['KeyX'], short: 'تخریب',
    hint: 'روی ساختمان یا جاده بکش تا تخریب شود.',
    touchHint: 'روی ساختمان بکش تا تخریب شود.',
    desc: 'هرچه را بخواهی تخریب کن؛ ۳۵٪ هزینه ساخت به خزانه برمی‌گردد.'
  }
};

const MISSION_DEFS = [
  {
    id: 'pop40', title: 'نخستین محله', kicker: 'قدم اول',
    desc: 'جمعیت تپه‌سبز را به ۴۰ نفر برسان تا محله‌ی کوچک ما جان بگیرد.',
    reward: 150, target: 40, icon: 'users', unit: 'نفر',
    value: s => s.pop
  },
  {
    id: 'school', title: 'مدرسه‌ای برای بچه‌ها',
    desc: 'یک مدرسه در شهر بساز تا آموزش رونق بگیرد و خانواده‌ها بیشتری به تپه‌سبز بیایند.',
    reward: 130, target: 1, icon: 'school', unit: 'مدرسه',
    value: s => s.counts.school || 0
  },
  {
    id: 'pop80', title: 'شهرک پررونق',
    desc: 'جمعیت را به ۸۰ نفر برسان. حالا وقت آن است که فروشگاه و خانه‌های بیشتری بسازی.',
    reward: 260, target: 80, icon: 'house', unit: 'نفر',
    value: s => s.pop
  },
  {
    id: 'happy80', title: 'شهر لبخند',
    desc: 'شادکامی شهروندان را به ۸۰٪ برسان: پارک و مدرسه بساز و آلودگی را از خانه‌ها دور کن.',
    reward: 180, target: 80, icon: 'smile', unit: 'درصد',
    value: s => Math.round(s.happiness)
  },
  {
    id: 'pop150', title: 'رؤیای بزرگ',
    desc: 'جمعیت را به ۱۵۰ نفر برسان و تپه‌سبز را به یک شهر کوچک و دوست‌داشتنی تبدیل کن.',
    reward: 500, target: 150, icon: 'trophy', unit: 'نفر',
    value: s => s.pop
  }
];

/* چیدمان آغازین شهرک */
const START_ROADS = [
  [7, 9], [8, 9], [9, 9], [10, 9], [11, 9], [12, 9],
  [9, 7], [9, 8], [9, 10], [9, 11], [9, 12]
];
const START_BUILDINGS = [
  ['house', 8, 8], ['shop', 10, 8], ['house', 11, 8],
  ['park', 8, 10], ['power', 8, 12], ['water', 10, 12]
];

/* ---------- ابزارهای کمکی ---------- */
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const idx = (x, y) => y * N + x;
const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeOutBack = t => {
  t = clamp(t, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function fa(value) {
  return String(value).replace(/\d/g, d => FA_DIGITS[+d]);
}

function faNum(value) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? '−' : '';
  const body = Math.abs(n).toLocaleString('en-US').replace(/,/g, '٬');
  return sign + fa(body);
}

function faSigned(value) {
  const n = Math.round(Number(value) || 0);
  return (n >= 0 ? '+' : '−') + fa(Math.abs(n).toLocaleString('en-US').replace(/,/g, '٬'));
}

function faPercent(value) {
  return fa(Math.round(clamp(Number(value) || 0, 0, 100))) + '٪';
}

function formatHour(h) {
  h = ((h % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 6) * 10; // گام‌های ۱۰ دقیقه‌ای
  return fa(String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'));
}

function hash2(x, y, salt = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cellWorld(x, y) {
  return { x: (x - y) * HW, y: (x + y + 1) * HH };
}

function cellKey(x, y) { return x + ',' + y; }

function getDef(type) { return DEFS[type]; }

function levelValue(arr, level) {
  if (!arr) return 0;
  return arr[Math.min(arr.length - 1, Math.max(0, (level || 1) - 1))] || 0;
}

function displayName(b) {
  const def = DEFS[b.type];
  if (def.levelNames) return def.levelNames[clamp(b.level, 1, def.levelNames.length) - 1];
  return def.name;
}

/* روز‌آوری بر اساس ساعت (۰ تا ۲۴) — غروب دیرتر شروع می‌شود تا روز طولانی‌تر باشد */
function skyState(hour) {
  const h = ((hour % 24) + 24) % 24;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const night = h >= 12
    ? smooth(20.0, 22.2, h)
    : 1 - smooth(4.8, 7.0, h);
  const dusk = (h >= 12 ? smooth(18.6, 20.8, h) * (1 - smooth(21.2, 22.8, h)) : smooth(4.6, 6.2, h) * (1 - smooth(6.4, 8.2, h)));
  const dawn = (h >= 0 && h < 12) ? smooth(4.8, 6.4, h) * (1 - smooth(6.6, 8.4, h)) : 0;
  const sunT = h >= 6.2 && h <= 20.0 ? (h - 6.2) / 13.8 : -1;
  return { night, dusk, dawn, sunT };
}
