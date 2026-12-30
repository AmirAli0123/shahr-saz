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
const GAME_VERSION = '1.1';

const TOOL_ORDER = ['hand', 'road', 'avenue', 'roundabout', 'house', 'shop', 'factory', 'mine', 'park', 'school', 'power', 'water', 'bulldoze'];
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
    hint: 'کنار جاده بساز؛ هم شغل می‌سازد هم سود خوبی دارد.',
    desc: 'فروشگاه‌ها هم شغل می‌سازند و هم سود پررنگی دارند: از ۲۰ سکه در سطح یک تا ۵۲ سکه در روز در مرکز تجاری. برای رونق به نیروی کار کافی نیاز دارند.',
    levelNames: ['بقالی محله', 'فروشگاه مرکزی', 'مرکز تجاری'],
    jobs: [10, 17, 26], income: [20, 34, 52], power: [2, 3.5, 5], water: [1, 2, 3], upkeep: [1.2, 2, 3]
  },
  factory: {
    name: 'کارگاه', icon: 'factory', cost: 150, keys: ['Digit3'], requiresRoad: true, maxLevel: 3, short: 'کارگاه',
    hint: 'دور از خانه‌ها بساز؛ سودش زیاد است اما آلودگی ایجاد می‌کند.',
    desc: 'کارگاه‌ها پرسودترین کسب‌وکار شهرند: از ۲۶ سکه در سطح یک تا ۷۲ سکه در روز در مجموعه صنعتی؛ اما برای خانه‌های اطراف آلودگی می‌سازند، پس دورشان بساز.',
    levelNames: ['کارگاه کوچک', 'کارخانه', 'مجموعه صنعتی'],
    jobs: [12, 20, 32], income: [26, 44, 72], power: [3.5, 5.5, 8], water: [2.5, 4, 6], upkeep: [1.8, 2.8, 4]
  },
  mine: {
    name: 'معدن', icon: 'mine', cost: 220, keys: ['Digit8'], requiresRoad: true, maxLevel: 3, short: 'معدن',
    hint: 'دور از خانه‌ها بساز؛ سنگ و طلا سود زیادی دارد اما گرد و خاکش زیاد است.',
    desc: 'معدن‌ها سنگ و طلا از دل تپه بیرون می‌کشند: از ۳۰ سکه در سطح یک تا ۸۴ سکه در روز در معدن بزرگ. پرسودتر از کارگاه‌اند اما آلودگی بیشتری دارند، پس دور از خانه‌ها بسازشان.',
    levelNames: ['معدن کوچک', 'معدن سنگی', 'معدن بزرگ'],
    jobs: [14, 24, 36], income: [30, 52, 84], power: [3.5, 5, 7.5], water: [1.5, 2.5, 3.5], upkeep: [1.6, 2.6, 3.8]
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
    id: 'school', title: 'مدرسه‌ای برای بچه‌ها', kicker: 'آموزش',
    desc: 'یک مدرسه در شهر بساز تا آموزش رونق بگیرد و خانواده‌های بیشتری به تپه‌سبز بیایند.',
    reward: 150, target: 1, icon: 'school', unit: 'مدرسه',
    value: s => s.counts.school || 0
  },
  {
    id: 'shops3', title: 'رونق بازار', kicker: 'کسب‌وکار',
    desc: 'سه فروشگاه کنار جاده بساز تا شهر هم شغل داشته باشد و هم درآمد روزانه‌اش بالا برود.',
    reward: 200, target: 3, icon: 'shop', unit: 'فروشگاه',
    value: s => s.counts.shop || 0
  },
  {
    id: 'pop80', title: 'شهرک پررونق', kicker: 'رشد',
    desc: 'جمعیت را به ۸۰ نفر برسان. حالا وقت آن است که فروشگاه و خانه‌های بیشتری بسازی.',
    reward: 280, target: 80, icon: 'house', unit: 'نفر',
    value: s => s.pop
  },
  {
    id: 'park3', title: 'نفس تازه', kicker: 'شهر سبز',
    desc: 'سه پارک بین خانه‌ها بساز تا هوای محله تازه شود و شادکامی بالا برود.',
    reward: 200, target: 3, icon: 'park', unit: 'پارک',
    value: s => s.counts.park || 0
  },
  {
    id: 'happy75', title: 'شهر لبخند', kicker: 'شادکامی',
    desc: 'شادکامی شهروندان را به ۷۵٪ برسان: پارک و مدرسه بساز و آلودگی را از خانه‌ها دور کن.',
    reward: 240, target: 75, icon: 'smile', unit: 'درصد',
    value: s => Math.round(s.happiness)
  },
  {
    id: 'boulevard6', title: 'خیابان‌های شیک', kicker: 'عمران',
    desc: 'شش کاشی بلوار بکش تا خیابان اصلی تپه‌سبز شکل بگیرد؛ بلوار را با کلید B یا دکمه‌ی «بلوار» بساز.',
    reward: 260, target: 6, icon: 'avenue', unit: 'بلوار',
    value: s => s.counts.avenue || 0
  },
  {
    id: 'factories3', title: 'کارگاه‌های پرکار', kicker: 'صنعت',
    desc: 'سه کارگاه دور از خانه‌ها بساز؛ کارگاه‌ها پرسودترین کسب‌وکار شهرند اما آلودگی هم می‌سازند.',
    reward: 320, target: 3, icon: 'factory', unit: 'کارگاه',
    value: s => s.counts.factory || 0
  },
  {
    id: 'roundabout1', title: 'گره‌گشا', kicker: 'ترافیک',
    desc: 'یک میدان (کلید C) در شهر بساز و جاده‌ها را از چند طرف به آن وصل کن تا ترافیک روان شود.',
    reward: 280, target: 1, icon: 'roundabout', unit: 'میدان',
    value: s => s.counts.roundabout || 0
  },
  {
    id: 'pop150', title: 'رؤیای بزرگ', kicker: 'کلان‌شهر',
    desc: 'جمعیت را به ۱۵۰ نفر برسان و تپه‌سبز را به یک شهر کوچک و دوست‌داشتنی تبدیل کن.',
    reward: 600, target: 150, icon: 'trophy', unit: 'نفر',
    value: s => s.pop
  },
  {
    id: 'jobs80', title: 'شهرِ کار', kicker: 'اشتغال',
    desc: 'در فروشگاه‌ها و کارگاه‌ها جمعاً ۸۰ شغل بساز تا همه‌ی شهروندان سر کار بروند و درآمدت چند برابر شود.',
    reward: 420, target: 80, icon: 'briefcase', unit: 'شغل',
    value: s => s.jobs
  },
  {
    id: 'mine1', title: 'گنج زیر خاک', kicker: 'معدن',
    desc: 'یک معدن (کلید ۸) دور از خانه‌ها و کنار جاده بساز؛ معدن سنگ و طلا سود خوبی دارد اما گرد و خاکش برای خانه‌های اطراف آزاردهنده است.',
    reward: 300, target: 1, icon: 'mine', unit: 'معدن',
    value: s => s.counts.mine || 0
  },
  {
    id: 'happy90', title: 'قله‌ی شادکامی', kicker: 'شهر آرمانی',
    desc: 'شادکامی شهر را به ۹۰٪ برسان: پارک‌های بیشتر، مدرسه‌ی کافی و فاصله‌ی کارگاه‌ها از خانه‌ها.',
    reward: 550, target: 90, icon: 'spark', unit: 'درصد',
    value: s => Math.round(s.happiness)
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
