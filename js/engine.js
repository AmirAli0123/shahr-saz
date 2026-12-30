'use strict';

/* ============================================================
   شهرساز | تپه‌سبز — موتور شبیه‌سازی شهر
   ============================================================ */
let state = null;
// هر بار که چیدمان ساختمان‌ها/درخت‌ها عوض شود زیاد می‌شود تا فهرست عمق‌محور صحنه بازسازی شود
let sceneVersion = 0;

/* رخدادهایی که لایه رابط کاربری به آن‌ها گوش می‌دهد */
const engineEvents = {
  build: null,
  demolish: null,
  invalid: null,
  day: null,
  mission: null,
  upgraded: null
};

function emitEngine(name, payload) {
  const fn = engineEvents[name];
  if (typeof fn === 'function') {
    try { fn(payload || {}); } catch (err) { console.error(err); }
  }
}

/* ---------- ساخت زمین ---------- */
function generateTerrain(seed) {
  const rng = mulberry32(seed);
  const phase = rng() * Math.PI * 2;
  const grid = new Array(N * N);

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let water = false;
      // رودخانه‌ی سمت راست نقشه
      const edge = 17.05 + 0.72 * Math.sin(y * 0.68 + phase) + 0.22 * Math.sin(y * 1.7 + phase * 2);
      if (x > edge) water = true;
      // برکه‌ی کوچک پایین سمت چپ
      const pdx = (x - 3.0) / 2.55, pdy = (y - 16.3) / 1.85;
      if (pdx * pdx + pdy * pdy < 1) water = true;

      grid[idx(x, y)] = {
        water,
        tree: 0,
        variant: Math.floor(rng() * 4),
        b: null
      };
    }
  }

  // درخت‌های پراکنده دور از محدوده‌ی اولیه
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const t = grid[idx(x, y)];
      if (t.water) continue;
      const nearStart = x >= 6 && x <= 13 && y >= 6 && y <= 13;
      if (nearStart) continue;
      const r = rng();
      if (r < 0.105) {
        const k = rng();
        t.tree = k < 0.56 ? 1 : (k < 0.78 ? 2 : 3);
      }
    }
  }

  // چند درخت دست‌چین برای قاب‌بندی شهرک اولیه
  const scenicTrees = [
    [6, 7, 1], [13, 7, 3], [12, 6, 2], [6, 12, 2], [13, 12, 1],
    [7, 13, 3], [11, 14, 2], [5, 10, 1], [14, 9, 2], [15, 8, 1],
    [4, 8, 3], [15, 12, 1], [6, 5, 1], [12, 4, 2], [3, 4, 3],
    [15, 15, 1], [13, 4, 1], [5, 14, 1], [7, 5, 2], [14, 13, 3]
  ];
  scenicTrees.forEach(([x, y, kind]) => {
    const t = grid[idx(x, y)];
    if (t && !t.water && !isStartTile(x, y)) t.tree = kind;
  });

  return grid;
}

function isStartTile(x, y) {
  for (const [rx, ry] of START_ROADS) if (rx === x && ry === y) return true;
  for (const [, bx, by] of START_BUILDINGS) if (bx === x && by === y) return true;
  return false;
}

/* ---------- ساختن بازی تازه ---------- */
function newGame(seedOverride) {
  const previousSound = state ? state.sound : true;
  const previousCoach = state ? state.coachDismissed : false;
  const seed = (seedOverride !== undefined ? seedOverride : Math.floor(Math.random() * 1e9)) >>> 0;

  state = {
    version: 1,
    seed,
    money: START_MONEY,
    day: 1,
    hour: START_HOUR + 0.5,
    pop: 16,
    speed: 1,
    tool: 'hand',
    selected: null,
    sound: previousSound,
    coachDismissed: previousCoach,
    objectivesCollapsed: false,
    grid: generateTerrain(seed),
    nextId: 1,
    missions: { done: {} },
    lastNet: 0,
    stats: null
  };

  START_ROADS.forEach(([x, y]) => {
    const t = state.grid[idx(x, y)];
    t.tree = 0;
    t.water = false;
    t.b = makeBuilding('road', x, y, { age: 0, anim: 1 });
  });
  START_BUILDINGS.forEach(([type, x, y]) => {
    const t = state.grid[idx(x, y)];
    t.tree = 0;
    t.water = false;
    t.b = makeBuilding(type, x, y, { age: 1, anim: 1 });
  });

  computeStats();
  state.lastNet = state.stats.net;
  state.coachDismissed = false;
  sceneVersion++;
  saveGame();
  return state;
}

/* ---------- ذخیره و بارگذاری ---------- */
function saveGame() {
  if (!state) return false;
  try {
    const snapshot = {
      version: state.version,
      seed: state.seed,
      money: state.money,
      day: state.day,
      hour: state.hour,
      pop: state.pop,
      speed: state.speed,
      tool: state.tool,
      sound: state.sound,
      coachDismissed: state.coachDismissed,
      objectivesCollapsed: state.objectivesCollapsed,
      grid: state.grid,
      nextId: state.nextId,
      missions: state.missions,
      selected: null
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    return true;
  } catch (err) {
    return false;
  }
}

function loadGame() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (err) { return false; }
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.grid) || data.grid.length !== N * N) return false;
    if (typeof data.money !== 'number' || !isFinite(data.money)) return false;

    // اعتبارسنجی سبک سلول‌ها
    for (const t of data.grid) {
      if (!t || typeof t.water !== 'boolean' || typeof t.variant !== 'number') return false;
      if (!('tree' in t)) t.tree = 0;
      if (!('b' in t)) t.b = null;
      if (t.b) {
        if (!t.b.type || !DEFS[t.b.type] || t.b.type === 'hand' || t.b.type === 'bulldoze') return false;
        t.b.level = clamp(t.b.level || 1, 1, DEFS[t.b.type].maxLevel || 1);
        t.b.anim = 1;
        t.b.flash = 0;
        t.b.upgraded = false;
      }
    }

    state = {
      version: 1,
      seed: data.seed >>> 0,
      money: Math.round(data.money),
      day: Math.max(1, data.day | 0 || 1),
      hour: typeof data.hour === 'number' ? ((data.hour % 24) + 24) % 24 : START_HOUR + 0.5,
      pop: Math.max(0, data.pop | 0),
      speed: [0, 1, 2, 4].includes(data.speed) ? data.speed : 1,
      tool: DEFS[data.tool] ? data.tool : 'hand',
      selected: null,
      sound: data.sound !== false,
      coachDismissed: data.coachDismissed !== false,
      objectivesCollapsed: !!data.objectivesCollapsed,
      grid: data.grid,
      nextId: Math.max(1, data.nextId | 0 || 1),
      missions: { done: (data.missions && data.missions.done) || {} },
      lastNet: 0,
      stats: null
    };
    computeStats();
    state.lastNet = state.stats.net;
    sceneVersion++;
    return true;
  } catch (err) {
    return false;
  }
}

/* ---------- ساختمان‌ها ---------- */
function makeBuilding(type, x, y, opts = {}) {
  const def = DEFS[type];
  return {
    id: state.nextId++,
    type, x, y,
    level: 1,
    age: opts.age || 0,
    invested: def.cost,
    seed: (Math.imul(x + 7, 73856093) ^ Math.imul(y + 13, 19349663) ^ Math.imul(state.nextId, 83492791)) >>> 0,
    anim: opts.anim !== undefined ? opts.anim : 0,
    flash: 0,
    upgraded: false
  };
}

function hasAdjacentRoad(x, y) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of dirs) {
    const nx = x + dx, ny = y + dy;
    if (!inMap(nx, ny)) continue;
    const b = state.grid[idx(nx, ny)].b;
    if (b && b.type === 'road') return true;
  }
  return false;
}

function roadNeighbors(x, y) {
  const list = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of dirs) {
    const nx = x + dx, ny = y + dy;
    if (!inMap(nx, ny)) continue;
    const b = state.grid[idx(nx, ny)].b;
    if (b && b.type === 'road') list.push([dx, dy]);
  }
  return list;
}

/* ---------- محاسبه وضعیت شهر ---------- */
const RADII = { park: 3.8, school: 4.2, factory: 3.3, power: 3.6 };

function localAround(x, y, buildingsList) {
  const list = buildingsList || activeBuildings();
  let parks = 0, schools = 0, factories = 0, powers = 0;
  const pR = RADII.park * RADII.park;
  const sR = RADII.school * RADII.school;
  const fR = RADII.factory * RADII.factory;
  const eR = RADII.power * RADII.power;
  for (const b of list) {
    const dx = b.x - x, dy = b.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > sR) continue;
    if (b.type === 'park' && d2 <= pR) parks++;
    else if (b.type === 'school' && d2 <= sR) schools++;
    else if (b.type === 'factory' && d2 <= fR) factories++;
    else if (b.type === 'power' && d2 <= eR) powers++;
  }
  const amenity = Math.min(14, parks * 7) + Math.min(8, schools * 8);
  const pollution = Math.min(24, Math.min(10, factories * 5) + Math.min(18, powers * 9));
  return { parks, schools, factories, powers, amenity, pollution, score: amenity - pollution };
}

function activeBuildings() {
  const list = [];
  for (let i = 0; i < state.grid.length; i++) {
    const b = state.grid[i].b;
    if (b) list.push(b);
  }
  return list;
}

function computeStats() {
  if (!state) return null;
  const counts = { house: 0, shop: 0, factory: 0, park: 0, school: 0, power: 0, water: 0, road: 0 };
  const houses = [];
  const buildings = [];
  let popCap = 0, jobs = 0, powerDemand = 0, waterDemand = 0, powerCap = 0, waterCap = 0;
  let upkeepExact = 0, disconnected = 0, shopPotential = 0, factoryPotential = 0;
  let connectedBuildings = 0;

  for (let i = 0; i < state.grid.length; i++) {
    const b = state.grid[i].b;
    if (!b) continue;
    counts[b.type] = (counts[b.type] || 0) + 1;
    if (b.type === 'road') {
      upkeepExact += 0.35;
      connectedBuildings++;
      continue;
    }
    buildings.push(b);
    const def = DEFS[b.type];
    const lv = clamp(b.level, 1, def.maxLevel || 1);
    upkeepExact += levelValue(def.upkeep, lv);
    powerDemand += levelValue(def.power, lv);
    waterDemand += levelValue(def.water, lv);
    if (def.powerCap) powerCap += def.powerCap;
    if (def.waterCap) waterCap += def.waterCap;

    const connected = !def.requiresRoad || hasAdjacentRoad(b.x, b.y);
    if (connected) connectedBuildings++;
    if (def.requiresRoad && !connected) disconnected++;
    const connFactor = connected ? 1 : 0.45;

    if (b.type === 'house') {
      popCap += levelValue(def.cap, lv);
      houses.push(b);
    } else if (b.type === 'shop') {
      jobs += levelValue(def.jobs, lv);
      shopPotential += levelValue(def.income, lv) * connFactor;
    } else if (b.type === 'factory') {
      jobs += levelValue(def.jobs, lv);
      factoryPotential += levelValue(def.income, lv) * connFactor;
    }
  }

  const powerRatio = powerDemand > 0 ? Math.min(1, powerCap / powerDemand) : 1;
  const waterRatio = waterDemand > 0 ? Math.min(1, waterCap / waterDemand) : 1;
  const utility = Math.min(powerRatio, waterRatio);

  const workforce = state.pop * 0.6;
  const filledJobs = Math.min(jobs, workforce);
  const jobFill = jobs > 0 ? filledJobs / jobs : 1;
  const unemployment = workforce > 0 ? Math.max(0, 1 - filledJobs / workforce) : 0;
  const laborShortage = jobs > 0 ? Math.max(0, 1 - filledJobs / jobs) : 0;

  let amenitySum = 0, pollutionSum = 0;
  for (const h of houses) {
    const loc = localAround(h.x, h.y, buildings);
    amenitySum += loc.amenity;
    pollutionSum += loc.pollution;
  }
  const houseCount = houses.length;
  const avgAmenity = houseCount ? amenitySum / houseCount : 0;
  const avgPollution = houseCount ? pollutionSum / houseCount : 0;

  let happiness = 68;
  happiness += Math.min(20, avgAmenity * 0.95);
  happiness -= Math.min(26, avgPollution * 1.15);
  happiness -= (1 - utility) * 28;
  happiness -= unemployment * 22;
  happiness -= Math.min(6, disconnected * 1.3);
  if (state.money < 0) happiness -= 8;
  if (houseCount === 0) happiness -= 8;
  happiness = clamp(Math.round(happiness), 0, 100);

  const taxRate = 1.8 + 1.4 * (happiness / 100);
  const resIncomeExact = state.pop * taxRate;
  const shopIncomeExact = shopPotential * utility * jobFill;
  const factoryIncomeExact = factoryPotential * utility * jobFill;
  const gross = Math.round(resIncomeExact + shopIncomeExact + factoryIncomeExact);
  const upkeep = Math.round(upkeepExact);
  const net = gross - upkeep;

  const targetPop = Math.round(popCap * utility * (happiness < 38 ? 0.82 : 1));

  const st = {
    counts,
    houseCount,
    popCap,
    jobs,
    filledJobs,
    workforce,
    jobFill,
    unemployment,
    laborShortage,
    powerDemand,
    waterDemand,
    powerCap,
    waterCap,
    powerRatio,
    waterRatio,
    utility,
    avgAmenity,
    avgPollution,
    greenScore: clamp(Math.round((avgAmenity / 22) * 100), 0, 100),
    pollutionScore: clamp(Math.round((avgPollution / 24) * 100), 0, 100),
    happiness,
    pop: state.pop,
    targetPop,
    taxRate,
    resIncome: Math.round(resIncomeExact),
    shopIncome: Math.round(shopIncomeExact),
    factoryIncome: Math.round(factoryIncomeExact),
    gross,
    upkeep,
    net,
    connectedBuildings,
    disconnected,
    buildingsCount: buildings.length + counts.road,
    greenPct: 0,
    pollPct: 0
  };
  st.greenPct = st.greenScore;
  st.pollPct = st.pollutionScore;
  state.stats = st;
  state.happiness = st.happiness;
  return st;
}

/* ---------- ساخت‌وساز ---------- */
function canPlace(type, x, y) {
  if (!inMap(x, y)) return { ok: false, reason: 'خارج از محدوده شهر است.' };
  if (type === 'hand' || type === 'bulldoze') return { ok: false, reason: '' };
  const t = state.grid[idx(x, y)];
  if (t.water) return { ok: false, reason: 'روی آب نمی‌شود ساخت.' };
  if (t.b) return { ok: false, reason: 'این زمین قبلاً ساخته شده است.' };
  const def = DEFS[type];
  if (state.money < def.cost) return { ok: false, reason: 'سکه کافی نداری!' };
  if (def.requiresRoad && !hasAdjacentRoad(x, y)) return { ok: false, reason: 'باید کنار جاده باشد.' };
  return { ok: true };
}

function buildAt(type, x, y, opts = {}) {
  if (!DEFS[type] || type === 'hand' || type === 'bulldoze') return { ok: false, reason: '' };
  const check = canPlace(type, x, y);
  if (!check.ok) {
    if (!opts.quiet) emitEngine('invalid', { type, x, y, reason: check.reason });
    return check;
  }
  const t = state.grid[idx(x, y)];
  const def = DEFS[type];
  state.money -= def.cost;
  const b = makeBuilding(type, x, y, { age: 0, anim: 0 });
  t.b = b;
  t.tree = 0;
  sceneVersion++;

  computeStats();
  emitEngine('build', { type, x, y, b, cost: def.cost });
  checkMissions();
  if (!opts.quiet) saveGame();
  return { ok: true, b };
}

function bulldozeAt(x, y, opts = {}) {
  if (!inMap(x, y)) return { ok: false };
  const t = state.grid[idx(x, y)];
  const b = t.b;
  if (!b) return { ok: false };
  const refund = Math.round(b.invested * REFUND_RATE);
  state.money += refund;
  t.b = null;
  sceneVersion++;
  if (state.selected && state.selected.x === x && state.selected.y === y) state.selected = null;

  let st = computeStats();
  if (state.pop > st.popCap) {
    state.pop = st.popCap;
    st = computeStats();
  }
  emitEngine('demolish', { x, y, type: b.type, refund, b });
  if (!opts.quiet) saveGame();
  return { ok: true, refund, type: b.type };
}

/* ---------- ارتقای ساختمان‌ها ---------- */
function ageNeedFor(level) { return level === 1 ? 4 : 5; }

function tryUpgrades() {
  const st = computeStats();
  const upgraded = [];
  for (let i = 0; i < state.grid.length; i++) {
    const b = state.grid[i].b;
    if (!b) continue;
    const def = DEFS[b.type];
    if (!def.maxLevel || def.maxLevel < 2 || b.level >= def.maxLevel) continue;
    if (b.age < ageNeedFor(b.level)) continue;
    if (st.utility < 0.95) continue;
    if (def.requiresRoad && !hasAdjacentRoad(b.x, b.y)) continue;

    let ok = false;
    if (b.type === 'house') {
      const loc = localAround(b.x, b.y);
      const needScore = b.level === 1 ? 3 : 8;
      const needHappy = b.level === 1 ? 58 : 68;
      ok = loc.score >= needScore && st.happiness >= needHappy;
    } else {
      const needHappy = b.level === 1 ? 56 : 64;
      ok = st.jobFill >= 0.8 && st.happiness >= needHappy;
    }
    if (!ok) continue;

    b.level += 1;
    b.age = 0;
    b.upgraded = true;
    b.anim = 0;
    b.flash = 1;
    upgraded.push(b);
  }
  if (upgraded.length) sceneVersion++;
  return upgraded;
}

function getUpgradeInfo(b) {
  const def = DEFS[b.type];
  if (!def || !def.maxLevel || def.maxLevel < 2) return null;
  if (b.level >= def.maxLevel) return { maxed: true, checks: [], ageNeed: 0, ageRatio: 1 };
  const st = computeStats();
  const ageNeed = ageNeedFor(b.level);
  const hasRoad = hasAdjacentRoad(b.x, b.y);
  const checks = [];
  checks.push({ label: 'دسترسی به جاده', ok: hasRoad });
  checks.push({ label: 'برق و آب کافی', ok: st.utility >= 0.95 });
  if (b.type === 'house') {
    const loc = localAround(b.x, b.y);
    const needScore = b.level === 1 ? 3 : 8;
    const needHappy = b.level === 1 ? 58 : 68;
    checks.push({ label: 'فضای سبز اطراف', ok: loc.score >= needScore });
    checks.push({ label: 'شادکامی شهر', ok: st.happiness >= needHappy });
  } else {
    const needHappy = b.level === 1 ? 56 : 64;
    checks.push({ label: 'نیروی کار کافی', ok: st.jobFill >= 0.8 });
    checks.push({ label: 'شادکامی شهر', ok: st.happiness >= needHappy });
  }
  checks.push({ label: `سابقه‌ی آبادانی (${fa(Math.min(b.age, ageNeed))} از ${fa(ageNeed)} روز)`, ok: b.age >= ageNeed });
  return { maxed: false, checks, ageNeed, ageRatio: clamp(b.age / ageNeed, 0, 1) };
}

/* ---------- مأموریت‌ها ---------- */
function currentMissionIndex() {
  for (let i = 0; i < MISSION_DEFS.length; i++) {
    if (!state.missions.done[MISSION_DEFS[i].id]) return i;
  }
  return -1;
}

function currentMission() {
  const i = currentMissionIndex();
  if (i < 0) return null;
  return { ...MISSION_DEFS[i], index: i };
}

function missionValue(mission, st) {
  return mission.value(st || state.stats || computeStats());
}

function missionProgress(mission) {
  const val = missionValue(mission);
  return {
    value: val,
    target: mission.target,
    ratio: clamp(val / mission.target, 0, 1),
    percent: Math.round(clamp(val / mission.target, 0, 1) * 100),
    done: val >= mission.target
  };
}

function checkMissions() {
  const completed = [];
  let guard = 0;
  while (guard++ < MISSION_DEFS.length + 1) {
    const mission = currentMission();
    if (!mission) break;
    const val = missionValue(mission);
    if (val < mission.target) break;
    state.missions.done[mission.id] = true;
    state.money += mission.reward;
    completed.push(mission);
    emitEngine('mission', { mission, reward: mission.reward });
  }
  return completed;
}

/* ---------- پایان روز ---------- */
function endDay() {
  if (!state) return;
  const before = computeStats();

  // ۱) درآمد و هزینه
  state.money += before.net;
  const moneyAfterIncome = state.money;

  // ۲) رشد یا کاهش جمعیت
  const gap = before.targetPop - state.pop;
  if (gap > 0) {
    state.pop = Math.min(before.targetPop, state.pop + Math.max(1, Math.ceil(gap * 0.38)));
  } else if (gap < 0) {
    state.pop = Math.max(before.targetPop, state.pop - Math.max(1, Math.ceil(-gap * 0.5)));
  }
  state.pop = Math.max(0, state.pop);

  // ۳) بزرگ‌تر شدن ساختمان‌ها
  for (let i = 0; i < state.grid.length; i++) {
    const b = state.grid[i].b;
    if (!b) continue;
    b.age += 1;
    b.upgraded = false;
    if (b.flash > 0) b.flash = Math.max(0, b.flash - 0.35);
  }
  computeStats();
  const upgraded = tryUpgrades();
  if (state.pop > state.stats.popCap) state.pop = state.stats.popCap;

  // ۴) روز بعد
  state.day += 1;
  computeStats();
  const missionDone = checkMissions();
  computeStats();
  state.lastNet = state.stats.net;

  emitEngine('day', {
    day: state.day,
    income: before.gross,
    upkeep: before.upkeep,
    net: before.net,
    gross: before.gross,
    happinessBefore: before.happiness,
    happinessAfter: state.stats.happiness,
    popBefore: before.pop,
    popAfter: state.pop,
    moneyAfterIncome,
    upgraded: upgraded.map(b => ({ type: b.type, level: b.level, name: displayName(b), x: b.x, y: b.y })),
    missions: missionDone.map(m => m.id)
  });
  saveGame();
}
