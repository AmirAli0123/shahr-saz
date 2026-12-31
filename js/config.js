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
const GAME_VERSION = '1.2';

const TOOL_ORDER = [
  'hand', 'road', 'alley', 'green', 'avenue', 'highway', 'freeway', 'roundabout',
  'house', 'lowcost', 'midhouse', 'tower',
  'shop', 'mall', 'office', 'garbage', 'fire', 'police', 'doctor', 'park', 'school',
  'factory', 'mine', 'oilwell', 'coalmine', 'ironmine',
  'well', 'power', 'hydro', 'wind', 'coal', 'oil', 'dam', 'substation', 'water', 'waterTreat', 'sewage',
  'bulldoze'
];
const ROAD_TYPES = ['road', 'alley', 'green', 'avenue', 'highway', 'freeway', 'roundabout'];
function isRoadType(type) { return type === 'road' || type === 'alley' || type === 'green' || type === 'avenue' || type === 'highway' || type === 'freeway' || type === 'roundabout'; }
/* سرعت پایه‌ی خودروها بر اساس نوع مسیر (کاشی بر ثانیه) */
function roadSpeed(type) {
  switch (type) {
    case 'alley': return 0.15;
    case 'green': return 0.25;
    case 'avenue': return 0.38;
    case 'highway': return 0.58;
    case 'freeway': return 0.74;
    case 'roundabout': return 0.3;
    default: return 0.27;
  }
}
/* فاصله‌ی خط عبور از محور (پیکسل جهان) */
function roadLane(type) {
  switch (type) {
    case 'avenue': return 5.2;
    case 'highway': return 6.8;
    case 'freeway': return 7.6;
    case 'alley': return 0.0;
    case 'roundabout': return 0.25;
    default: return 4.0;
  }
}
/* آزادراه کنارش ساختمان نمی‌پذیرد */
function roadAllowsBuilding(type) { return type !== 'freeway'; }
function isResidentialDef(def) { return !!(def && (def.residential || def.name === 'خانه')); }

/* دسته‌های نوار ابزار */
const TOOL_CATS = [
  { id: 'roads', name: 'راه‌ها', icon: 'road' },
  { id: 'homes', name: 'مسکونی', icon: 'house' },
  { id: 'city', name: 'خدمات و تجارت', icon: 'shop' },
  { id: 'industry', name: 'صنعت و معدن', icon: 'factory' },
  { id: 'utils', name: 'انرژی و آب', icon: 'plant' }
];

/* ذخایر زیرزمینی نقشه */
const DEPOSITS = {
  groundwater: { name: 'آب زیرزمینی', short: 'آب', icon: 'drop', color: '#4aa9d6' },
  oil: { name: 'نفت خام', short: 'نفت', icon: 'oil', color: '#3b3f46' },
  coal: { name: 'زغال‌سنگ', short: 'زغال', icon: 'coal', color: '#4a4a52' },
  iron: { name: 'سنگ آهن', short: 'آهن', icon: 'iron', color: '#b46a4a' }
};

const STOP_T = 0.66; // فاصله‌ی خط توقف از مرکز کاشی مبدأ (بر حسب کاشی)

const DEFS = {
  hand: {
    name: 'جابه‌جایی', icon: 'hand', cost: 0, keys: ['KeyH'], cat: null,
    short: 'دست',
    hint: 'نقشه را بکش، بزرگ‌نمایی کن یا روی ساختمان‌ها کلیک کن.',
    touchHint: 'با یک انگشت نقشه را بکش، با دو انگشت بزرگ‌نمایی کن و روی ساختمان ضربه بزن.',
    desc: 'با دست می‌توانی نقشه را جابه‌جا کنی و با کلیک روی هر ساختمان، جزئیاتش را ببینی.'
  },
  road: {
    name: 'خیابان', icon: 'road', cost: 12, keys: ['KeyR'], cat: 'roads', short: 'خیابان', upkeep: 0.35,
    hint: 'کلیک کن و بکش تا خیابان دوطرفه بسازی.',
    touchHint: 'انگشتت را روی زمین بکش تا خیابان بسازی.',
    desc: 'خیابان دوطرفه با دو خط عبور، پیاده‌رو و لوله‌های آب، فاضلاب و کابل برق که زیر آسفالت دفن شده‌اند. هر واحد ۱۲ سکه. در چهارراه‌ها خودکار چراغ راهنمایی نصب می‌شود.'
  },
  alley: {
    name: 'کوچه', icon: 'alley', cost: 6, keys: ['KeyV'], cat: 'roads', short: 'کوچه', upkeep: 0.18,
    hint: 'کوچه‌ی یک‌طرفه‌ی تک‌لاین و ارزان بکش؛ ترافیکش کند است.',
    touchHint: 'انگشتت را بکش تا کوچه‌ی یک‌طرفه بسازی.',
    desc: 'کوچه یک‌لاین و یک‌طرفه است؛ خودروها فقط در جهت فلش‌ها حرکت می‌کنند و به سمت خیابان اصلی می‌روند. ارزان است اما کند و کم‌ظرفیت؛ برای محله‌های خلوت و خانه‌های ارزان مناسب است.'
  },
  green: {
    name: 'خیابان سبز', icon: 'green', cost: 18, keys: ['KeyG'], cat: 'roads', short: 'سبزه‌دار', upkeep: 0.5,
    hint: 'خیابانی با حاشیه‌ی سبز و گل بکش؛ محله را شادتر می‌کند.',
    touchHint: 'انگشتت را بکش تا خیابان سبز بسازی.',
    desc: 'خیابان با سبزه: دو طرف خیابان نوار چمن، بوته و گل کاشته می‌شود. کمی گران‌تر از خیابان معمولی است اما به شادکامی محله کمک می‌کند و چراغ‌های نفتی‌اش شب‌ها زیباست.'
  },
  avenue: {
    name: 'بلوار', icon: 'avenue', cost: 26, keys: ['KeyB'], cat: 'roads', short: 'بلوار', upkeep: 0.7,
    hint: 'بلوار پهن با دو خط عبوری و فضای سبز میانی بکش.',
    touchHint: 'انگشتت را بکش تا بلوار پهن با دو خط بسازی.',
    desc: 'بلوار خیابانی پهن با دو خط عبوری، نوار سبز میانی و چراغ‌های روشن است. گران‌تر است اما شیک‌تر و پرظرفیت‌تر.'
  },
  highway: {
    name: 'اتوبان', icon: 'highway', cost: 34, keys: ['KeyT'], cat: 'roads', short: 'اتوبان', upkeep: 0.95,
    hint: 'اتوبان چهارخطه‌ی سریع بکش؛ بدون چراغ راهنمایی و پرتردد.',
    touchHint: 'انگشتت را بکش تا اتوبان بسازی.',
    desc: 'اتوبان چهارخطه با سرعت بالا و بدون چراغ راهنمایی است. کنار اتوبان هنوز می‌شود ساختمان ساخت، اما صدایش کمی آزاردهنده است؛ برای مسیرهای اصلی و پرترافیک عالی است.'
  },
  freeway: {
    name: 'آزادراه', icon: 'freeway', cost: 46, keys: ['KeyY'], cat: 'roads', short: 'آزادراه', upkeep: 1.25,
    hint: 'آزادراه دوطرفه با دو خط در هر سمت؛ سریع و بدون چراغ، اما کنارش نمی‌شود ساختمان ساخت.',
    touchHint: 'انگشتت را بکش تا آزادراه بسازی.',
    desc: 'آزادراه دوطرفه با دو خط در هر جهت، جداکننده‌ی میانی و سرعت زیاد است. چراغ راهنمایی ندارد و کنار آن اجازه‌ی ساخت‌وساز نیست؛ آن را به خیابان‌ها و اتوبان‌های شهر وصل کن تا ترافیک محله‌ها سبک شود.'
  },
  roundabout: {
    name: 'میدان', icon: 'roundabout', cost: 34, keys: ['KeyC'], cat: 'roads', short: 'میدان', upkeep: 0.9,
    hint: 'میدان گردش بساز و جاده‌ها را از هر طرف به آن وصل کن.',
    touchHint: 'برای ساخت میدان روی زمین ضربه بزن.',
    desc: 'میدان ترافیک چهارراه‌ها را روان می‌کند و با درخت وسطش جلوه‌ی شهر را زیباتر. خودروها داخل آن دور می‌زنند.'
  },
  house: {
    name: 'خانه', icon: 'house', cost: 65, keys: ['Digit1'], cat: 'homes', requiresRoad: true, maxLevel: 3, short: 'خانه', residential: true,
    hint: 'کنار خیابان بگذار تا شهروندان بیایند؛ هر خانه شکل و مدل خودش را دارد.',
    desc: 'خانه‌های حیاط‌دار دنج با مدل‌های گوناگون برای زندگی شهروندان. کنار پارک و مدرسه زودتر بزرگ و نوسازی می‌شوند.',
    levelNames: ['خانه حیاط‌دار', 'خانه دوطبقه', 'آپارتمان'],
    cap: [8, 14, 22], power: [2, 3, 4], water: [1.5, 2.5, 3.5], upkeep: [0.7, 1.1, 1.6]
  },
  lowcost: {
    name: 'خانه ارزانی', icon: 'lowcost', cost: 48, keys: ['KeyU'], cat: 'homes', requiresRoad: true, maxLevel: 3, short: 'ارزانی', residential: true,
    hint: 'خانه‌ی ارزان با تراکم زیاد بساز؛ جمعیت زیاد ولی رضایت کمتر.',
    desc: 'خانه‌های ارزان با تراکم زیاد: با هزینه‌ی کم، ساکنان زیادی را جا می‌دهند اما نگهداری و مصرف آب و برق‌شان به‌ازای هر نفر بیشتر است و نمای ساده‌ای دارند. برای رسیدن سریع به جمعیت بالا مناسب‌اند.',
    levelNames: ['خانه ارزانی', 'بلوک ارزانی', 'مجتمع ارزانی'],
    cap: [14, 24, 36], power: [1.4, 2.2, 3.0], water: [1.2, 1.9, 2.6], upkeep: [0.45, 0.7, 0.95]
  },
  midhouse: {
    name: 'خانه میان‌رده', icon: 'midhouse', cost: 95, keys: ['KeyI'], cat: 'homes', requiresRoad: true, maxLevel: 3, short: 'میان‌رده', residential: true,
    hint: 'آپارتمان میان‌رده با تراکم متوسط و تعادل هزینه و جمعیت.',
    desc: 'خانه‌های میان‌رده با تراکم متوسط: آپارتمان‌های خوش‌نما با بالکن و پشت‌بام سبز که تعادل خوبی بین هزینه، مصرف و جمعیت ایجاد می‌کنند.',
    levelNames: ['خانه میان‌رده', 'آپارتمان میان‌رده', 'برج میان‌رده'],
    cap: [20, 34, 52], power: [2.2, 3.4, 4.8], water: [1.8, 2.8, 4.0], upkeep: [0.85, 1.3, 1.9]
  },
  tower: {
    name: 'برج', icon: 'tower', cost: 180, keys: ['KeyN'], cat: 'homes', requiresRoad: true, maxLevel: 3, short: 'برج', residential: true,
    hint: 'برج بلند با تراکم بالا بساز؛ جمعیت زیاد اما برق و آب زیادی می‌خواهد.',
    desc: 'برج‌های مسکونی با تراکم بالا: بیشترین ظرفیت ساکنان را در یک کاشی می‌دهند. شیشه‌ها و آسانسورشان برق زیادی می‌خواهد و به آب فراوان نیاز دارند؛ کنار خیابان‌های اصلی و ایستگاه‌های خدماتی بسازشان.',
    levelNames: ['برج کوچک', 'برج بلند', 'ابربرج'],
    cap: [40, 68, 105], power: [3.6, 5.4, 7.6], water: [2.8, 4.2, 6.0], upkeep: [1.7, 2.6, 3.8]
  },
  shop: {
    name: 'فروشگاه', icon: 'shop', cost: 110, keys: ['Digit2'], cat: 'city', requiresRoad: true, maxLevel: 3, short: 'فروشگاه',
    hint: 'کنار جاده بساز؛ هم شغل می‌سازد هم سود خوبی دارد.',
    desc: 'فروشگاه‌ها هم شغل می‌سازند و هم سود پررنگی دارند: از ۲۰ سکه در سطح یک تا ۵۲ سکه در روز در مرکز تجاری. برای رونق به نیروی کار کافی و کالاهای کارگاه‌ها نیاز دارند.',
    levelNames: ['بقالی محله', 'فروشگاه مرکزی', 'مرکز تجاری'],
    jobs: [10, 17, 26], income: [20, 34, 52], power: [2, 3.5, 5], water: [1, 2, 3], upkeep: [1.2, 2, 3]
  },
  mall: {
    name: 'پاساژ', icon: 'mall', cost: 260, keys: [], cat: 'city', requiresRoad: true, maxLevel: 1, short: 'پاساژ',
    hint: 'پاساژ بزرگ بساز؛ فروشگاه‌های زیادی را در خود جا می‌دهد و سود و شغل زیادی دارد.',
    desc: 'پاساژ مرکز خرید بزرگ شهر است: ۳۴ شغل و تا ۷۸ سکه درآمد روزانه دارد، اما به برق و آب زیادی نیاز دارد و برای رونق به کارگاه‌های فعال و سنگ آهن وابسته است.',
    jobs: [34], income: [78], power: [6], water: [4], upkeep: [4.0]
  },
  office: {
    name: 'اداره', icon: 'office', cost: 140, keys: [], cat: 'city', requiresRoad: true, maxLevel: 3, short: 'اداره',
    hint: 'اداره بساز؛ شغل‌های اداری و درآمد ثابت می‌سازد.',
    desc: 'اداره‌ها و دفترهای اداری شغل‌های تمیز و درآمد ثابت می‌سازند و به کارگاه و سنگ آهن وابسته نیستند؛ فقط به برق، آب و نیروی کار نیاز دارند.',
    levelNames: ['دفتر اداری', 'ساختمان اداره', 'مجتمع اداری'],
    jobs: [12, 20, 30], income: [14, 24, 36], power: [2, 3, 4], water: [1.5, 2.5, 3.5], upkeep: [1.3, 2.1, 3.0]
  },
  garbage: {
    name: 'آشغالی', icon: 'garbage', cost: 120, keys: ['KeyZ'], cat: 'city', requiresRoad: true, maxLevel: 1, short: 'آشغالی',
    hint: 'آشغالی بساز تا زباله‌های شهر جمع‌آوری و بازیافت شود.',
    desc: 'آشغالی زباله‌های شهر را جمع می‌کند؛ هر آشغالی ظرفیت ۱۰ واحد دارد. اگر جمعیت زیاد شود و آشغالی کافی نباشد، زباله‌ها می‌مانند و شادکامی و بهداشت شهر کم می‌شود.',
    jobs: [8], power: [1.5], water: [1], upkeep: [1.4], garbageCap: 10
  },
  fire: {
    name: 'آتش‌نشانی', icon: 'fire', cost: 170, keys: ['KeyJ'], cat: 'city', requiresRoad: true, maxLevel: 1, short: 'آتش‌نشانی',
    hint: 'آتش‌نشانی بساز تا شهر در برابر آتش‌سوزی امن بماند.',
    desc: 'ایستگاه آتش‌نشانی با ماشین‌های قرمز و برج خشک: هر ایستگاه ظرفیت ۱۲ واحد ایمنی آتش دارد. در شهرهای بزرگ بدون آن، خطر آتش‌سوزی و نگرانی شهروندان بالا می‌رود.',
    jobs: [12], power: [2], water: [2.5], upkeep: [1.9], fireCap: 12
  },
  police: {
    name: 'پلیس', icon: 'police', cost: 150, keys: ['KeyK'], cat: 'city', requiresRoad: true, maxLevel: 1, short: 'پلیس',
    hint: 'کلانتری بساز تا نظم و امنیت محله‌ها برقرار شود.',
    desc: 'کلانتری پلیس با چراغ آبی چشمک‌زن: هر کلانتری ۱۲ واحد امنیت فراهم می‌کند. در شهرهای پرجمعیت نبود پلیس کافی، آرامش شهروندان را کم می‌کند.',
    jobs: [12], power: [2], water: [1.5], upkeep: [1.7], policeCap: 12
  },
  doctor: {
    name: 'درمانگاه', icon: 'doctor', cost: 160, keys: ['KeyL'], cat: 'city', requiresRoad: true, maxLevel: 1, short: 'درمانگاه',
    hint: 'درمانگاه بساز تا سلامت شهروندان تأمین شود و جمعیت بیشتر رشد کند.',
    desc: 'درمانگاه و مرکز بهداشت با صلیب سبز: هر درمانگاه ۱۲ واحد بهداشت فراهم می‌کند. بهداشت کافی شادکامی را بالا می‌برد و ظرفیت رشد جمعیت را بیشتر می‌کند.',
    jobs: [14], power: [2.5], water: [2], upkeep: [2.0], healthCap: 12
  },
  park: {
    name: 'پارک', icon: 'park', cost: 45, keys: ['Digit4'], cat: 'city', requiresRoad: false, maxLevel: 1, short: 'پارک',
    hint: 'بین خانه‌ها بگذار تا شادکامی بالا برود.',
    desc: 'پارک‌ها شادکامی خانه‌های اطراف را بالا می‌برند و منظره شهر را قشنگ‌تر می‌کنند.',
    power: [0], water: [0.5], upkeep: [0.8]
  },
  school: {
    name: 'مدرسه', icon: 'school', cost: 180, keys: ['Digit5'], cat: 'city', requiresRoad: true, maxLevel: 1, short: 'مدرسه',
    hint: 'کنار جاده و نزدیک خانه‌ها بساز.',
    desc: 'مدرسه شادکامی و رشد خانه‌های اطراف را تقویت می‌کند. برای بچه‌های شهر لازم است!',
    power: [2.5], water: [2], upkeep: [1.5]
  },
  factory: {
    name: 'کارگاه', icon: 'factory', cost: 150, keys: ['Digit3'], cat: 'industry', requiresRoad: true, maxLevel: 3, short: 'کارگاه',
    hint: 'دور از خانه‌ها بساز و با معدن آهن تغذیه‌اش کن؛ بدون سنگ آهن کارگاه تعطیل می‌شود.',
    desc: 'کارگاه‌ها پرسودترین کسب‌وکار شهرند؛ اما برای کار به سنگ آهن نیاز دارند. اگر معدن آهن و سنگ آهن کافی نباشد، کارگاه‌ها تعطیل و کارگرها بیکار می‌شوند و فروشگاه‌ها هم کالای کمتری برای فروش دارند. کارگاه آلودگی هم می‌سازد، پس دور از خانه‌ها بساز.',
    levelNames: ['کارگاه کوچک', 'کارخانه', 'مجموعه صنعتی'],
    jobs: [12, 20, 32], income: [26, 44, 72], power: [3.5, 5.5, 8], water: [2.5, 4, 6], upkeep: [1.8, 2.8, 4]
  },
  mine: {
    name: 'معدن', icon: 'mine', cost: 220, keys: ['Digit8'], cat: 'industry', requiresRoad: true, maxLevel: 3, short: 'معدن',
    hint: 'دور از خانه‌ها بساز؛ سنگ و طلا سود زیادی دارد اما گرد و خاکش زیاد است.',
    desc: 'معدن‌ها سنگ و طلا از دل تپه بیرون می‌کشند: از ۳۰ سکه در سطح یک تا ۸۴ سکه در روز در معدن بزرگ. پرسودتر از کارگاه‌اند اما آلودگی بیشتری دارند، پس دور از خانه‌ها بسازشان.',
    levelNames: ['معدن کوچک', 'معدن سنگی', 'معدن بزرگ'],
    jobs: [14, 24, 36], income: [30, 52, 84], power: [3.5, 5, 7.5], water: [1.5, 2.5, 3.5], upkeep: [1.6, 2.6, 3.8]
  },
  oilwell: {
    name: 'چاه نفت', icon: 'oilwell', cost: 160, keys: [], cat: 'industry', requiresRoad: true, maxLevel: 3, short: 'چاه نفت', needsDeposit: 'oil',
    hint: 'روی ذخیره‌ی نفت (لکه‌های تیره) بساز تا نفت خام برای نیروگاه نفتی استخراج شود.',
    desc: 'چاه نفت فقط روی ذخایر نفت خام ساخته می‌شود و نفت مورد نیاز نیروگاه نفتی را تأمین می‌کند. نفت اضافه هم به فروش می‌رسد و درآمد دارد. بدون نفت، نیروگاه نفتی خاموش می‌شود.',
    levelNames: ['چاه نفت کوچک', 'چاه نفت', 'میدان نفت'],
    jobs: [8, 14, 20], income: [14, 24, 36], fuel: 'oil', fuelOut: [1.2, 2.0, 3.0], power: [2, 3, 4], water: [1, 1.5, 2], upkeep: [1.2, 1.8, 2.6]
  },
  coalmine: {
    name: 'معدن زغال', icon: 'coal', cost: 150, keys: [], cat: 'industry', requiresRoad: true, maxLevel: 3, short: 'زغال', needsDeposit: 'coal',
    hint: 'روی ذخیره‌ی زغال‌سنگ (سنگ‌های سیاه) بساز تا سوخت نیروگاه زغالی تأمین شود.',
    desc: 'معدن زغال روی ذخایر زغال‌سنگ ساخته می‌شود و سوخت نیروگاه زغالی را می‌دهد. بدون زغال کافی، نیروگاه زغالی با ظرفیت کم یا خاموش کار می‌کند.',
    levelNames: ['معدن زغال کوچک', 'معدن زغال', 'معدن زغال بزرگ'],
    jobs: [10, 16, 24], income: [12, 20, 30], fuel: 'coal', fuelOut: [1.2, 2.0, 3.0], power: [2.5, 3.5, 5], water: [1, 1.5, 2], upkeep: [1.2, 1.8, 2.6]
  },
  ironmine: {
    name: 'معدن آهن', icon: 'iron', cost: 170, keys: [], cat: 'industry', requiresRoad: true, maxLevel: 3, short: 'آهن', needsDeposit: 'iron',
    hint: 'روی ذخیره‌ی سنگ آهن (سنگ‌های قهوه‌ای) بساز تا کارگاه‌ها فعال بمانند.',
    desc: 'معدن آهن روی ذخایر سنگ آهن ساخته می‌شود و سنگ آهن کارگاه‌ها را تأمین می‌کند. اگر کارگاه‌ها سنگ آهن کافی نداشته باشند، تعطیل می‌شوند، کارگرها بیکار می‌شوند و فروشگاه‌ها هم رونقشان را از دست می‌دهند.',
    levelNames: ['معدن آهن کوچک', 'معدن آهن', 'معدن آهن بزرگ'],
    jobs: [10, 16, 24], income: [10, 18, 28], oreOut: [1.1, 1.8, 2.7], power: [2.5, 3.5, 5], water: [1, 1.5, 2], upkeep: [1.2, 1.8, 2.6]
  },
  well: {
    name: 'چاه آب', icon: 'well', cost: 110, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'چاه آب', needsDeposit: 'groundwater',
    hint: 'روی ذخیره‌ی آب زیرزمینی (نقطه‌های آبی) بساز؛ ۲۸ واحد آب می‌دهد.',
    desc: 'چاه آب از سفره‌ی آب زیرزمینی شهر آب می‌کشد و ۲۸ واحد آب می‌دهد. فقط روی ذخایر آب زیرزمینی می‌شود چاه زد؛ ارزان‌تر از برج آب است اما به برق نیاز دارد.',
    power: [1.5], water: [0], upkeep: [1.2], waterCap: 28, jobs: [4]
  },
  power: {
    name: 'نیروگاه', icon: 'plant', cost: 240, keys: ['Digit6'], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'نیروگاه',
    hint: 'دور از خانه‌ها بساز؛ ۴۰ واحد برق تولید می‌کند.',
    desc: 'هر نیروگاه گازی ۴۰ واحد برق تولید می‌کند، اما کمی آلودگی و سر و صدا دارد.',
    power: [1.5], water: [3], upkeep: [3.0], powerCap: 40
  },
  hydro: {
    name: 'نیروگاه آبی', icon: 'hydro', cost: 320, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'آبی', needsWater: true,
    hint: 'کنار رودخانه یا دریاچه بساز؛ ۷۰ واحد برق پاک تولید می‌کند.',
    desc: 'نیروگاه آبی باید کنار آب ساخته شود و ۷۰ واحد برق پاک و بدون آلودگی می‌دهد. آبشار و توربین‌هایش از دور هم پیداست.',
    power: [0.5], water: [0.5], upkeep: [2.6], powerCap: 70, jobs: [8]
  },
  wind: {
    name: 'نیروگاه بادی', icon: 'wind', cost: 180, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'بادی',
    hint: 'نیروگاه بادی ارزان و پاک؛ ۳۰ واحد برق می‌دهد.',
    desc: 'توربین‌های بادی ۳۰ واحد برق پاک تولید می‌کنند و آلودگی ندارند؛ ارزان‌اند اما ظرفیتشان کم است و به باد نیاز دارند.',
    power: [0.3], water: [0], upkeep: [1.4], powerCap: 30, jobs: [3]
  },
  coal: {
    name: 'نیروگاه زغالی', icon: 'coalplant', cost: 260, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'زغالی', fuel: 'coal', fuelNeed: 1.0,
    hint: '۶۰ واحد برق می‌دهد اما به زغال‌سنگ نیاز دارد و آلودگی زیادی می‌سازد.',
    desc: 'نیروگاه زغالی ۶۰ واحد برق تولید می‌کند و سوختش زغال‌سنگ معدن زغال است. اگر زغال کافی نباشد، تولیدش کم یا قطع می‌شود. آلودگی و دودش زیاد است، پس دور از خانه‌ها بساز.',
    power: [2], water: [4], upkeep: [2.4], powerCap: 60, jobs: [10]
  },
  oil: {
    name: 'نیروگاه نفتی', icon: 'oilplant', cost: 280, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'نفتی', fuel: 'oil', fuelNeed: 0.85,
    hint: '۵۵ واحد برق می‌دهد اما به نفت خام چاه نفت نیاز دارد.',
    desc: 'نیروگاه نفتی ۵۵ واحد برق تولید می‌کند و با نفت خام چاه‌های نفت کار می‌کند. بدون نفت کافی خاموش می‌شود و دود و آلودگی هم دارد.',
    power: [1.5], water: [3.5], upkeep: [2.7], powerCap: 55, jobs: [9]
  },
  dam: {
    name: 'سد', icon: 'dam', cost: 380, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'سد', needsWater: true,
    hint: 'کنار رودخانه بساز؛ ۹۰ واحد برق پاک و مطمئن تولید می‌کند.',
    desc: 'سد بزرگ با سرریزهای خروشان ۹۰ واحد برق پاک تولید می‌کند؛ گران است اما سوخت نمی‌خواهد و آلودگی ندارد. باید کنار آب ساخته شود.',
    power: [0.8], water: [1], upkeep: [3.0], powerCap: 90, jobs: [6]
  },
  substation: {
    name: 'پست برق', icon: 'substation', cost: 120, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'پست برق',
    hint: 'پست برق بساز تا خطوط فشار قوی به شهر بیاید و ظرفیت برق بیشتر شود.',
    desc: 'پست برق فشار قوی را به فشار ضعیف تبدیل می‌کند: هر پست ظرفیت انتقال نیروگاه‌ها را ۱۵٪ بیشتر می‌کند (حداکثر ۳۰٪) و خطوط فشار قوی را از نیروگاه‌ها به شهر می‌آورد. نیروگاه‌های دور از پست فقط ۶۵٪ ظرفیتشان به شهر می‌رسد.',
    power: [0.5], water: [0], upkeep: [0.9], jobs: [3], gridBonus: 0.15
  },
  water: {
    name: 'برج آب', icon: 'watertower', cost: 170, keys: ['Digit7'], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'برج آب',
    hint: 'برای تأمین آب شهر بساز؛ ۴۰ واحد آب می‌دهد.',
    desc: 'هر برج آب ۴۰ واحد آب برای شهر فراهم می‌کند. بدون آب، شهر تشنه می‌ماند.',
    power: [2], water: [0], upkeep: [1.8], waterCap: 40
  },
  waterTreat: {
    name: 'تصفیه‌خانه آب', icon: 'watertreat', cost: 230, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'تصفیه آب',
    hint: 'تصفیه‌خانه بساز؛ ۵۵ واحد آب پاک و سالم می‌دهد.',
    desc: 'تصفیه‌خانه‌ی آب ۵۵ واحد آب سالم برای شهر فراهم می‌کند. حوضچه‌های ته‌نشینی و مخازن آبی‌اش نمای جالبی دارند؛ برای شهرهای بزرگ بهتر از برج آب است.',
    power: [3], water: [0], upkeep: [2.2], waterCap: 55, jobs: [8]
  },
  sewage: {
    name: 'فاضلاب‌خانه', icon: 'sewage', cost: 110, keys: [], cat: 'utils', requiresRoad: true, maxLevel: 1, short: 'فاضلاب', needsWater: true,
    hint: 'کنار رودخانه بساز تا پساب شهر جمع و به آب برگردد.',
    desc: 'فاضلاب‌خانه پساب شهر را از لوله‌های زیر خیابان جمع می‌کند و پس از تصفیه به رودخانه یا دریاچه می‌ریزد. هر فاضلاب‌خانه ۱۴ واحد ظرفیت دارد؛ اگر ظرفیت کم بیاید، فاضلاب تصفیه‌نشده به آب می‌رود و شادکامی کم می‌شود.',
    power: [1.2], water: [0], upkeep: [1.3], sewageCap: 14, jobs: [4]
  },
  bulldoze: {
    name: 'تخریب', icon: 'trash', cost: 0, keys: ['KeyX'], cat: null, short: 'تخریب',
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
    desc: 'سه کارگاه دور از خانه‌ها بساز و با معدن آهن (روی ذخیره‌ی سنگ آهن) تغذیه‌شان کن؛ بدون سنگ آهن کارگاه‌ها تعطیل و کارگرها بیکار می‌شوند.',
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
    desc: 'در فروشگاه‌ها، اداره‌ها و کارگاه‌ها جمعاً ۸۰ شغل بساز تا همه‌ی شهروندان سر کار بروند و درآمدت چند برابر شود.',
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
