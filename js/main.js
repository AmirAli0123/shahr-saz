'use strict';

/* ============================================================
   حلقه‌ی بازی، ورودی‌ها (ماوس/لمس/کیبورد) و اتصال موتور به رابط
   ============================================================ */
let lastTs = 0;
let uiAccumulator = 1;
let saveSoonTimer = 0;
let saveAccum = 0;
let lastNonZeroSpeed = 1;
let spaceHeld = false;
let gesture = null;
let pinch = null;
let lastRoadSound = 0;
let lastRoadPopup = 0;
let lastDemolishSound = 0;
let lastInvalidToast = 0;
let lastInvalidMsg = '';
let ambientFwTimer = 9;
let ambientFwNext = 18;
const keysDown = new Set();
const activePointers = new Map();
const TOOL_BY_KEY = {};

for (const type of TOOL_ORDER) {
  for (const k of (DEFS[type].keys || [])) TOOL_BY_KEY[k] = type;
}

function saveSoon() {
  if (saveSoonTimer) return;
  saveSoonTimer = setTimeout(() => { saveSoonTimer = 0; saveGame(); }, 260);
}

/* ---------- ابزار انتخاب‌شده ---------- */
function selectTool(type, opts = {}) {
  if (!state || !DEFS[type]) return;
  if (state.tool === type && !opts.force) {
    if (!opts.silent) Sound.play('click');
    return;
  }
  state.tool = type;
  if (typeof syncToolCatFor === 'function') syncToolCatFor(type);
  if (type !== 'hand') {
    state.selected = null;
    UI.inspSig = '';
  }
  if (!opts.silent) Sound.play('select');
  updateAllUI();
  saveSoon();
}

function clearSelection(silent = false) {
  if (!state || !state.selected) return;
  state.selected = null;
  UI.inspSig = '';
  if (!silent) Sound.play('click');
  updateInspector();
}

function demolishSelected() {
  if (!state || !state.selected) return;
  const { x, y } = state.selected;
  const t = inMap(x, y) ? state.grid[idx(x, y)] : null;
  if (!t || !t.b) { clearSelection(true); return; }
  bulldozeAt(x, y);
  state.selected = null;
  UI.inspSig = '';
  updateAllUI();
}

function setSpeed(v) {
  if (!state || ![0, 1, 2, 4].includes(v)) return;
  if (v > 0) lastNonZeroSpeed = v;
  state.speed = v;
  Sound.unlock();
  Sound.play('speed');
  updateDock();
  saveSoon();
}

function togglePause() {
  if (!state) return;
  setSpeed(state.speed === 0 ? (lastNonZeroSpeed || 1) : 0);
}

function toggleSound() {
  if (!state) return;
  state.sound = !state.sound;
  Sound.setEnabled(state.sound);
  if (state.sound) { Sound.unlock(); Sound.play('click'); }
  updateSoundUI();
  saveSoon();
  toast(state.sound ? 'صدا روشن شد.' : 'صدا خاموش شد.', 'info', state.sound ? 'volume' : 'mute', 1700);
}

function zoomBy(factor) {
  zoomAt(factor, View.w / 2, View.h / 2);
  Sound.play('click');
}

/* ---------- حالت بهینه (روان‌سازی بازی) ---------- */
function toggleOptimize() {
  if (typeof Perf === 'undefined') return;
  const lite = Perf.toggle();
  Sound.unlock();
  Sound.play('click');
  if (lite) {
    toast('حالت بهینه روشن شد: رزولوشن کمتر، ترافیک سبک‌تر، بدون هاله و انیمیشن‌های اضافه.', 'success', 'gauge', 3200);
  } else {
    toast('حالت بهینه خاموش شد: گرافیک کامل با همه‌ی جزئیات.', 'info', 'gauge', 2600);
  }
}

/* ---------- رخدادهای موتور ---------- */
function onBuildEvent(payload) {
  const { type, x, y, b, cost } = payload;
  const w = cellWorld(x, y);
  const now = performance.now();
  if (isRoadType(type)) {
    FX.build('road', w.x, w.y);
    if (now - lastRoadSound > 68) { Sound.play('road'); lastRoadSound = now; }
    if (now - lastRoadPopup > 170) {
      FX.popup(w.x, w.y - 10, `−${faNum(cost)}`, 'cost', { life: 0.8, size: 11.5, vy: 24 });
      lastRoadPopup = now;
    }
  } else {
    FX.build(type, w.x, w.y);
    FX.popup(w.x, w.y - 26, `−${faNum(cost)}`, 'cost', { life: 1.45, size: 14 });
    Sound.play('place');
    if (b && !state.coachDismissed) {
      state.coachDismissed = true;
      UI.dom.coach.hidden = true;
    }
  }
  pulseStat('moneyStat');
  uiAccumulator = 10;
}

function onDemolishEvent(payload) {
  const { x, y, refund } = payload;
  const w = cellWorld(x, y);
  FX.demolish(w.x, w.y - 6);
  FX.popup(w.x, w.y - 28, `+${faNum(refund)}`, 'refund', { delay: 0.1, life: 1.5, size: 14 });
  const now = performance.now();
  if (now - lastDemolishSound > 70) { Sound.play('demolish'); lastDemolishSound = now; }
  pulseStat('moneyStat');
  uiAccumulator = 10;
}

function onInvalidEvent(payload) {
  const reason = payload && payload.reason;
  if (!reason) return;
  const now = performance.now();
  if (reason === lastInvalidMsg && now - lastInvalidToast < 1100) return;
  lastInvalidMsg = reason;
  lastInvalidToast = now;
  toast(reason, 'error');
  Sound.play('error');
  if (reason.includes('سکه')) pulseStat('moneyStat');
}

/* ---------- جشن پایانی: آتش‌بازی پیاپی و پنجره‌ی قهرمانی ---------- */
function startFinaleCelebration() {
  FX.confetti(View.w, View.h);
  FX.fireworks(View.w, View.h, 3);
  Sound.play('firework');
  for (let i = 0; i < 7; i++) {
    setTimeout(() => {
      if (!state) return;
      FX.fireworks(View.w, View.h, i % 2 === 0 ? 2 : 3);
      Sound.play('firework');
    }, 650 + i * 720);
  }
  const tryOpen = attempt => {
    if (!state) return;
    if (UI.modalOpen) {
      if (attempt < 12) setTimeout(() => tryOpen(attempt + 1), 900);
      return;
    }
    Sound.play('mission');
    openFinaleModal();
  };
  setTimeout(() => tryOpen(0), 1500);
}

function onMissionEvent(payload) {
  const { mission, reward } = payload;
  const c = screenToWorld(View.w / 2, View.h * 0.4);
  FX.mission(c.x, c.y);
  FX.popup(c.x, c.y - 26, `هدف کامل شد!  +${faNum(reward)} سکه`, 'gold', { life: 2.8, size: 16, delay: 0.16, vy: 22 });
  FX.confetti(View.w, View.h);
  Sound.play('mission');
  toast(`هدف «${mission.title}» کامل شد! ${faNum(reward)} سکه جایزه گرفتی.`, 'gold', 'trophy', 4200);
  bumpObjectives();
  uiAccumulator = 10;
  if (payload.allDone && !state.finaleShown) {
    state.finaleShown = true;
    saveGame();
    startFinaleCelebration();
  }
}

function onDayEvent(d) {
  Sound.play('day');
  toast(`روز ${fa(d.day)} از راه رسید • تراز دیروز: ${faSigned(d.net)} سکه`, d.net >= 0 ? 'success' : 'info', d.net >= 0 ? 'coin' : 'spark', 2700);
  if (d.upgraded && d.upgraded.length) {
    Sound.play('upgrade');
    for (const u of d.upgraded) {
      const w = cellWorld(u.x, u.y);
      FX.upgrade(w.x, w.y - 24);
    }
    const first = d.upgraded[0];
    const extra = d.upgraded.length > 1 ? ` و ${fa(d.upgraded.length - 1)} ساختمان دیگر` : '';
    toast(`نوسازی! «${first.name}»${extra} بزرگ‌تر و زیباتر شد.`, 'success', 'spark', 3500);
  }
  uiAccumulator = 10;
}

function registerEngineEvents() {
  engineEvents.build = onBuildEvent;
  engineEvents.demolish = onDemolishEvent;
  engineEvents.invalid = onInvalidEvent;
  engineEvents.mission = onMissionEvent;
  engineEvents.day = onDayEvent;
}

/* ---------- شروع دوباره ---------- */
function cancelPointerState() {
  activePointers.clear();
  pinch = null;
  gesture = null;
  keysDown.clear();
  spaceHeld = false;
  document.body.classList.remove('panning');
}

function beginFreshGame(size) {
  closeModal();
  cancelPointerState();
  newGame(undefined, size || (state && state.size) || DEFAULT_SIZE);
  state.tool = 'hand';
  state.selected = null;
  state.speed = 1;
  lastNonZeroSpeed = 1;
  Sound.setEnabled(state.sound !== false);
  FX.clear();
  if (typeof Traffic !== 'undefined') { Traffic.cars = []; Traffic.dirty = true; }
  UI.objSig = '';
  UI.inspSig = '';
  UI.objRefs = {};
  fitCamera();
  updateAllUI(true);
  saveGame();
  const sz = CITY_SIZES[state.size] || CITY_SIZES[DEFAULT_SIZE];
  toast(`${sz.name} (${fa(N)}×${fa(N)}) آماده شد؛ از کشیدن جاده شروع کن!`, 'success', 'spark', 3400);
}

/* ---------- نما و اشاره‌گر ---------- */
function getCanvasPos(e) {
  const r = View.canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function refreshHover() {
  if (!state) return;
  const hv = View.hover;
  if (!View.pointer.inside || pinch || (gesture && gesture.mode === 'pan')) {
    hv.active = false;
    return;
  }
  const t = screenToTile(View.pointer.x, View.pointer.y);
  if (!inMap(t.x, t.y)) {
    hv.active = false; hv.x = t.x; hv.y = t.y; hv.valid = false; hv.reason = '';
    return;
  }
  hv.active = true; hv.x = t.x; hv.y = t.y;
  const tile = state.grid[idx(t.x, t.y)];
  const tool = state.tool;
  if (tool === 'hand') {
    hv.valid = true; hv.reason = '';
  } else if (tool === 'bulldoze') {
    hv.valid = !!tile.b;
    hv.reason = tile.b ? '' : (tile.water ? 'روی آب چیزی نیست.' : 'اینجا چیزی برای تخریب نیست.');
  } else {
    const chk = canPlace(tool, t.x, t.y);
    hv.valid = chk.ok;
    hv.reason = chk.reason || '';
  }
}

/* ---------- نوار وضعیت/کشیدن ---------- */
function onTap(pos) {
  if (!state) return;
  const t = screenToTile(pos.x, pos.y);
  if (!inMap(t.x, t.y)) {
    if (state.tool === 'hand') clearSelection();
    return;
  }
  const tool = state.tool;
  if (tool === 'hand') {
    const b = state.grid[idx(t.x, t.y)].b;
    if (!b) {
      if (state.selected) { clearSelection(); }
      return;
    }
    if (state.selected && state.selected.x === t.x && state.selected.y === t.y) {
      clearSelection();
    } else {
      state.selected = { x: t.x, y: t.y };
      Sound.play('select');
      updateAllUI();
    }
    return;
  }
  if (isRoadType(tool) || tool === 'bulldoze') return;
  buildAt(tool, t.x, t.y);
  updateAllUI();
}

function tilesOnLine(x0, y0, x1, y1) {
  const pts = [];
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0, y = y0;
  let guard = 0;
  while (guard++ < 200) {
    pts.push({ x, y });
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return pts;
}

function attemptRoadAt(x, y, first, type) {
  if (!inMap(x, y)) return false;
  const kind = isRoadType(type) ? type : 'road';
  const chk = canPlace(kind, x, y);
  if (!chk.ok) {
    if (first) emitEngine('invalid', { type: kind, x, y, reason: chk.reason });
    return false;
  }
  const res = buildAt(kind, x, y, { quiet: true });
  return !!res.ok;
}

function startRoadDrag(e, pos, type) {
  const kind = isRoadType(type) ? type : 'road';
  gesture = { mode: 'road', pointerId: e.pointerId, lastTile: null, tool: kind };
  const t = screenToTile(pos.x, pos.y);
  if (inMap(t.x, t.y)) {
    attemptRoadAt(t.x, t.y, true, kind);
    gesture.lastTile = { x: t.x, y: t.y };
  }
}

function handleRoadMove(pos) {
  if (!gesture) return;
  const t = screenToTile(pos.x, pos.y);
  if (!inMap(t.x, t.y)) return;
  const last = gesture.lastTile;
  if (last && last.x === t.x && last.y === t.y) return;
  const kind = gesture.tool || 'road';
  if (last) {
    const line = tilesOnLine(last.x, last.y, t.x, t.y);
    for (let i = 1; i < line.length; i++) attemptRoadAt(line[i].x, line[i].y, false, kind);
  } else {
    attemptRoadAt(t.x, t.y, false, kind);
  }
  gesture.lastTile = { x: t.x, y: t.y };
}

function demolishTileQuiet(x, y) {
  if (!inMap(x, y)) return false;
  const tile = state.grid[idx(x, y)];
  if (!tile.b) return false;
  const res = bulldozeAt(x, y, { quiet: true });
  return !!res.ok;
}

function startBulldozeDrag(e, pos) {
  gesture = { mode: 'bulldoze', pointerId: e.pointerId, lastTile: null };
  const t = screenToTile(pos.x, pos.y);
  if (inMap(t.x, t.y)) {
    demolishTileQuiet(t.x, t.y);
    gesture.lastTile = { x: t.x, y: t.y };
  }
}

function handleBulldozeMove(pos) {
  if (!gesture) return;
  const t = screenToTile(pos.x, pos.y);
  if (!inMap(t.x, t.y)) return;
  const last = gesture.lastTile;
  if (last && last.x === t.x && last.y === t.y) return;
  if (last) {
    const line = tilesOnLine(last.x, last.y, t.x, t.y);
    for (let i = 1; i < line.length; i++) demolishTileQuiet(line[i].x, line[i].y);
  } else {
    demolishTileQuiet(t.x, t.y);
  }
  gesture.lastTile = { x: t.x, y: t.y };
}

/* ---------- اشاره‌گرها و لمس ---------- */
function startPan(e, pos, tapCandidate) {
  gesture = {
    mode: 'pan', pointerId: e.pointerId,
    startX: e.clientX, startY: e.clientY,
    lastX: e.clientX, lastY: e.clientY,
    moved: !tapCandidate, tapCandidate: !!tapCandidate
  };
  if (!tapCandidate) document.body.classList.add('panning');
}

function onPointerDown(e) {
  if (!state || UI.modalOpen) return;
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1 && e.button !== 2) return;
  const pos = getCanvasPos(e);
  Sound.unlock();
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pointerType: e.pointerType });
  View.pointer.x = pos.x; View.pointer.y = pos.y; View.pointer.inside = true;
  try { View.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }

  if (activePointers.size === 2) {
    // شروع حرکت دو انگشتی (بزرگ‌نمایی و جابه‌جایی)
    if (gesture && (gesture.mode === 'road' || gesture.mode === 'bulldoze')) saveGame();
    gesture = null;
    pinch = null;
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
    pinch = {
      dist, zoom: View.zoom,
      lastMid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }
    };
    document.body.classList.remove('panning');
    e.preventDefault();
    return;
  }
  if (activePointers.size > 2) return;

  const secondary = e.button === 1 || e.button === 2;
  const tool = state.tool;
  if (secondary || spaceHeld) {
    startPan(e, pos, false);
  } else if (tool === 'hand') {
    startPan(e, pos, true);
  } else if (isRoadType(tool)) {
    startRoadDrag(e, pos, tool);
  } else if (tool === 'bulldoze') {
    startBulldozeDrag(e, pos);
  } else {
    gesture = {
      mode: 'pending', pointerId: e.pointerId,
      startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY
    };
  }
  e.preventDefault();
}

function handlePinchMove() {
  if (!pinch) return;
  const pts = Array.from(activePointers.values());
  if (pts.length < 2) return;
  const a = pts[0], b = pts[1];
  const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  View.camX += mid.x - pinch.lastMid.x;
  View.camY += mid.y - pinch.lastMid.y;
  const targetZoom = clamp(pinch.zoom * (dist / pinch.dist), View.minZoom, View.maxZoom);
  zoomAt(targetZoom / View.zoom, mid.x, mid.y);
  clampCamera();
  pinch.lastMid = mid;
}

function onPointerMove(e) {
  if (!state) return;
  const rec = activePointers.get(e.pointerId);
  if (rec) { rec.x = e.clientX; rec.y = e.clientY; }
  const pos = getCanvasPos(e);
  View.pointer.x = pos.x; View.pointer.y = pos.y; View.pointer.inside = true;

  if (pinch && activePointers.size >= 2 && rec) {
    handlePinchMove();
    e.preventDefault();
    return;
  }
  if (!gesture || gesture.pointerId !== e.pointerId) return;

  if (gesture.mode === 'pending') {
    const dist = Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY);
    if (dist <= 7) return;
    gesture.lastX = e.clientX; gesture.lastY = e.clientY;
    gesture.mode = 'pan'; gesture.moved = true; gesture.tapCandidate = false;
    document.body.classList.add('panning');
  }
  if (gesture.mode === 'pan') {
    if (gesture.tapCandidate && !gesture.moved) {
      const dist = Math.hypot(e.clientX - gesture.startX, e.clientY - gesture.startY);
      if (dist <= 5) return;
      gesture.moved = true;
      gesture.lastX = e.clientX; gesture.lastY = e.clientY;
      document.body.classList.add('panning');
      return;
    }
    const dx = e.clientX - gesture.lastX, dy = e.clientY - gesture.lastY;
    gesture.lastX = e.clientX; gesture.lastY = e.clientY;
    if (dx || dy) {
      View.camX += dx; View.camY += dy;
      clampCamera();
    }
    e.preventDefault();
    return;
  }
  if (gesture.mode === 'road') {
    handleRoadMove(pos);
    e.preventDefault();
    return;
  }
  if (gesture.mode === 'bulldoze') {
    handleBulldozeMove(pos);
    e.preventDefault();
  }
}

function onPointerUp(e) {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.delete(e.pointerId);
  try { View.canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }

  if (pinch) {
    pinch = null;
    if (activePointers.size === 1) {
      // ادامه‌ی جابه‌جایی با انگشت باقی‌مانده
      const entry = activePointers.entries().next().value;
      gesture = {
        mode: 'pan', pointerId: entry[0],
        startX: entry[1].x, startY: entry[1].y, lastX: entry[1].x, lastY: entry[1].y,
        moved: true, tapCandidate: false
      };
      document.body.classList.add('panning');
    } else {
      gesture = null;
      document.body.classList.remove('panning');
    }
    return;
  }

  if (gesture && gesture.pointerId === e.pointerId) {
    const g = gesture;
    gesture = null;
    if (!spaceHeld) document.body.classList.remove('panning');
    if (e.type === 'pointercancel') {
      if (g.mode === 'road' || g.mode === 'bulldoze') saveGame();
    } else if (g.mode === 'pending') {
      onTap(getCanvasPos(e));
    } else if (g.mode === 'pan') {
      if (g.tapCandidate && !g.moved) onTap(getCanvasPos(e));
    } else if (g.mode === 'road' || g.mode === 'bulldoze') {
      saveGame();
    }
  }
  if (e.pointerType !== 'mouse' && activePointers.size === 0) View.pointer.inside = false;
}

function onPointerLeave(e) {
  if (e.pointerType === 'mouse' && !activePointers.has(e.pointerId)) {
    View.pointer.inside = false;
  }
}

function onWheel(e) {
  if (!state || UI.modalOpen) return;
  e.preventDefault();
  Sound.unlock();
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 32;
  else if (e.deltaMode === 2) dy *= 320;
  const factor = Math.exp(-clamp(dy, -420, 420) * 0.0015);
  const pos = getCanvasPos(e);
  zoomAt(factor, pos.x, pos.y);
}

function onBlurCancel() {
  keysDown.clear();
  if (spaceHeld) {
    spaceHeld = false;
    if (!(gesture && gesture.mode === 'pan')) document.body.classList.remove('panning');
  }
  activePointers.clear();
  pinch = null;
  gesture = null;
  document.body.classList.remove('panning');
  // با رفتن فوکوس (سوییچ اپ، قفل گوشی و…) وضعیت را ذخیره کن
  if (state) saveGame();
}

/* ---------- ذخیره‌ی خودکار مطمئن (دسکتاپ و گوشی) ---------- */
function setupAutosave() {
  const flush = () => { if (state) saveGame(); };
  // رویدادهای استاندارد بستن/ترک صفحه؛ pagehide روی موبایل مطمئن‌تر از beforeunload است
  window.addEventListener('beforeunload', flush);
  window.addEventListener('pagehide', flush);
  window.addEventListener('freeze', flush);
  // وقتی تب/برنامه به پس‌زمینه می‌رود (سوییچ اپ روی گوشی، قفل شدن صفحه، بستن تب)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flush();
    } else {
      lastTs = 0; // بعد از برگشت، پرش زمانی نداشته باشیم
    }
  });
}

/* ---------- کیبورد ---------- */
function onKeyDown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!state) return;
  if (UI.modalOpen) {
    if (e.code === 'Escape') { e.preventDefault(); closeModal(); }
    return;
  }
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (e.code === 'Escape') {
    e.preventDefault();
    if (pinch || gesture) {
      if (gesture && (gesture.mode === 'road' || gesture.mode === 'bulldoze')) saveGame();
      gesture = null; pinch = null;
      document.body.classList.remove('panning');
      return;
    }
    if (state.tool !== 'hand') { selectTool('hand'); return; }
    if (state.selected) { clearSelection(); return; }
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) { spaceHeld = true; document.body.classList.add('panning'); }
    return;
  }

  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
    e.preventDefault();
    keysDown.add(e.code);
    return;
  }

  if (e.repeat) return;
  const tool = TOOL_BY_KEY[e.code];
  if (tool) {
    e.preventDefault();
    Sound.unlock();
    selectTool(tool);
    return;
  }
  switch (e.code) {
    case 'KeyP':
      e.preventDefault(); togglePause(); break;
    case 'KeyM':
      e.preventDefault(); Sound.unlock(); toggleSound(); break;
    case 'KeyO':
      e.preventDefault(); toggleOptimize(); break;
    case 'KeyF':
    case 'Home':
      e.preventDefault(); fitCamera(); Sound.play('click'); break;
    case 'Equal':
    case 'NumpadAdd':
      e.preventDefault(); zoomBy(1.2); break;
    case 'Minus':
    case 'NumpadSubtract':
      e.preventDefault(); zoomBy(1 / 1.2); break;
    default:
      break;
  }
}

function onKeyUp(e) {
  keysDown.delete(e.code);
  if (e.code === 'Space') {
    if (spaceHeld) {
      spaceHeld = false;
      const activePan = gesture && gesture.mode === 'pan' && (gesture.tapCandidate || gesture.moved);
      if (!activePan) document.body.classList.remove('panning');
    }
    if (!UI.modalOpen) e.preventDefault();
  }
}

function handleKeyPan(dt) {
  if (UI.modalOpen || !keysDown.size) return;
  let dx = 0, dy = 0;
  if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) dx += 1;
  if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) dx -= 1;
  if (keysDown.has('ArrowUp') || keysDown.has('KeyW')) dy += 1;
  if (keysDown.has('ArrowDown') || keysDown.has('KeyS')) dy -= 1;
  if (!dx && !dy) return;
  const len = Math.hypot(dx, dy) || 1;
  const sp = 540 * dt;
  View.camX += (dx / len) * sp;
  View.camY += (dy / len) * sp;
  clampCamera();
}

function setupInput(canvas) {
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('dragstart', e => e.preventDefault());
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlurCancel);
  // جلوگیری از بزرگ‌نمایی دوضربه‌ای/اشاره‌ای صفحه روی iOS
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('gesturechange', e => e.preventDefault());
  canvas.addEventListener('dblclick', e => e.preventDefault());
}

/* ---------- حلقه‌ی اصلی ---------- */
function frame(ts) {
  requestAnimationFrame(frame);
  if (!state) return;
  if (!lastTs) lastTs = ts;
  let rawDt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (!isFinite(rawDt) || rawDt < 0) rawDt = 0;
  Perf.noteFrame(rawDt * 1000); // پایش لگ برای روشن کردن خودکار حالت بهینه
  const dt = Math.min(rawDt, 0.05);

  // گذر زمان بازی
  if (!UI.modalOpen && state.speed > 0) {
    let h = state.hour + dt * state.speed * 24 / DAY_SECONDS;
    let wrapped = false;
    let guard = 0;
    while (h >= 24 && guard++ < 8) { h -= 24; wrapped = true; }
    state.hour = h;
    if (wrapped) endDay();
  }

  handleKeyPan(dt);

  // آتش‌بازی تفریحی شبانه در شهرهای شاد (فقط گرافیک کامل)
  if (!Perf.lite && state.stats && state.stats.happiness >= 78) {
    ambientFwTimer += rawDt;
    if (ambientFwTimer >= ambientFwNext) {
      ambientFwTimer = 0;
      ambientFwNext = 20 + Math.random() * 16;
      if (View.sky && View.sky.night > 0.55 && !UI.modalOpen) {
        FX.fireworks(View.w, View.h, 1);
        Sound.play('firework');
      }
    }
  }

  advanceFrame(Math.min(rawDt, 0.08));
  refreshHover();
  const drawStart = performance.now();
  drawScene();
  Perf.drawMs = Perf.drawMs * 0.9 + (performance.now() - drawStart) * 0.1;

  // ذخیره‌ی خودکار دوره‌ای (حتی اگر کاربر هیچ اقدامی نکند و صفحه ناگهانی بسته شود)
  saveAccum += rawDt;
  if (saveAccum >= 6) {
    saveAccum = 0;
    saveGame();
  }

  uiAccumulator += dt;
  const uiStep = Perf.lite ? 0.3 : 0.18;
  if (uiAccumulator >= uiStep) {
    uiAccumulator = 0;
    updateAllUI();
  }
}

/* ---------- نکته‌ی یک‌بار در هر نشست برای کاربران گوشی ---------- */
function showMobileTipOnce() {
  try {
    if (sessionStorage.getItem('shahr_saz_mobile_tip') === '1') return;
    sessionStorage.setItem('shahr_saz_mobile_tip', '1');
  } catch (err) { /* ignore */ }
  toast('حالت گوشی فعال شد: یک انگشت برای ساخت و کشیدن، دو انگشت برای جابه‌جایی و بزرگ‌نمایی.', 'info', 'hand', 4600);
}

/* ---------- راه‌اندازی ---------- */
function boot() {
  const canvas = document.getElementById('game');

  // متن راهنمای شروع متناسب با ورودی لمسی
  if (typeof Device !== 'undefined' && Device.isTouch) {
    const ct = document.getElementById('coachTitle');
    const cp = document.getElementById('coachText');
    if (ct) ct.textContent = 'به تپه‌سبز خوش آمدی!';
    if (cp) cp.textContent = 'از نوار پایین «جاده» را بردار و با یک انگشت روی زمین بکش تا خیابان ساخته شود؛ بعد روی یک کاشی خالی ضربه بزن و خانه یا فروشگاه بساز. با دو انگشت نقشه را جابه‌جا و بزرگ‌نمایی کن.';
  }

  initRenderer(canvas);

  let loaded = false;
  try { loaded = loadGame(); } catch (err) { loaded = false; }
  if (!loaded) newGame();

  if (!DEFS[state.tool]) state.tool = 'hand';
  lastNonZeroSpeed = state.speed > 0 ? state.speed : 1;
  Sound.setEnabled(state.sound !== false);
  FX.clear();
  registerEngineEvents();
  initUI();
  setupInput(canvas);
  setupAutosave();
  fitCamera();
  updateAllUI(true);

  if (loaded) {
    toast('به تپه‌سبز برگشتی! شهرت همان‌جاست.', 'info', 'spark', 2700);
  }
  // نکته‌ی لمسی فقط وقتی نمایش داده می‌شود که راهنمای اولیه بسته شده باشد
  // (در شروع بازی، خود راهنما حرکت‌های لمسی را توضیح می‌دهد)
  if (typeof Device !== 'undefined' && Device.isMobile) {
    setTimeout(() => {
      if (state && state.coachDismissed) showMobileTipOnce();
    }, loaded ? 900 : 450);
  }

  requestAnimationFrame(frame);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
