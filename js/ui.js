'use strict';

/* ============================================================
   رابط کاربری: نوار ابزار، آمار، اهداف، نبض شهر و بازرس
   ============================================================ */
const UI = {
  dom: {},
  toolBtns: new Map(),
  speedBtns: [],
  modalOpen: false,
  objSig: '',
  objRefs: {},
  inspSig: '',
  lastToastAt: 0,
  toolCat: 'roads',
  catBtns: new Map()
};

const UI_IDS = [
  'game', 'moneyStat', 'statMoney', 'statNet', 'popStat', 'statPop', 'statCap',
  'happyStat', 'statHappy', 'statMood', 'powerStat', 'statPower', 'statPowerCap', 'powerBar',
  'waterStat', 'statWater', 'statWaterCap', 'waterBar', 'dayIcon', 'dayLabel', 'clockLabel',
  'perfBtn', 'soundBtn', 'helpBtn', 'resetBtn', 'mobileGoal', 'mgTitle', 'mgDesc', 'mgProgress',
  'objectivesPanel', 'goalCount', 'objectivesToggle', 'objectivesBody',
  'pulsePanel', 'pulseContent', 'pulseSub', 'pulseMood', 'pulseNet', 'pulseNetSub',
  'pulseJobs', 'pulseJobsSub', 'pulseGreenVal', 'pulseGreenBar', 'pulsePollVal', 'pulsePollBar', 'pulseNote',
  'inspectorContent', 'zoomIn', 'zoomOut', 'zoomFit', 'coach', 'coachClose', 'toolCats', 'toasts',
  'dockToolIcon', 'toolName', 'toolDesc', 'tools', 'modalBackdrop', 'modal', 'modalClose', 'modalContent',
  'brandSize'
];

const MISSION_TIPS = {
  pop40: 'خانه‌ی تازه کنار جاده بساز تا ظرفیت جمعیت بالا برود؛ آب و برق را هم چک کن.',
  school: 'مدرسه را کنار جاده و نزدیک خانه‌ها بساز تا شادکامی و رشد خانه‌ها بیشتر شود.',
  shops3: 'فروشگاه‌ها را کنار جاده‌های پرتردد بساز؛ هر فروشگاه هم شغل می‌سازد و هم سود روزانه‌ی خوبی دارد.',
  pop80: 'فروشگاه و خانه‌های بیشتری بساز؛ اگر برق یا آب کم است، نیروگاه یا برج آب اضافه کن.',
  park3: 'پارک‌ها را بین خانه‌ها پخش کن؛ هر خانه‌ای که نزدیک پارک باشد شادتر است و زودتر بزرگ می‌شود.',
  happy75: 'با کلید B بلوار بکش و با کلید C میدان بساز؛ میدان ترافیک را روان و شهر را شیک‌تر می‌کند.',
  boulevard6: 'شش کاشی بلوار (کلید B) کنار خانه‌ها و فروشگاه‌ها بکش؛ بلوار ظرفیت ترافیک بیشتری دارد.',
  factories3: 'کارگاه‌ها را دور از خانه‌ها و کنار جاده بساز؛ کارگاه‌ها پرسودترین کسب‌وکار شهرند.',
  roundabout1: 'میدان (کلید C) را در تقاطع خیابان‌ها بساز و جاده‌ها را از چند طرف به آن وصل کن.',
  pop150: 'ظرفیت خانه‌ها، برق، آب و شغل را هم‌زمان بالا ببر تا شهر بزرگ شود.',
  jobs80: 'فروشگاه و کارگاه بیشتری بساز و مطمئن شو نیروی کار (جمعیت) کافی برای پر کردن شغل‌ها هست.',
  mine1: 'معدن (کلید ۸) را کنار جاده و دور از خانه‌ها بساز تا آلودگی‌اش شادکامی محله را کم نکند.',
  happy90: 'پارک‌های بیشتر، مدرسه‌ی کافی و فاصله‌ی کارگاه‌ها و معدن‌ها از خانه‌ها را رعایت کن تا شادکامی به اوج برسد.'
};

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function fa1(v) {
  const n = Math.round((Number(v) || 0) * 10) / 10;
  return fa(String(n).replace('.', '٫')).replace('-', '−');
}

function svgUse(id, cls = 'ic') {
  return `<svg class="${cls}"><use href="#i-${id}"/></svg>`;
}

function keyLabelFor(k) {
  if (!k) return '';
  if (k.startsWith('Key')) return k.slice(3);
  if (k.startsWith('Digit')) return fa(k.slice(5));
  return k;
}

function moodInfo(h) {
  if (h >= 82) return { label: 'سرزنده', warn: false };
  if (h >= 66) return { label: 'خوشحال', warn: false };
  if (h >= 50) return { label: 'امیدوار', warn: false };
  if (h >= 34) return { label: 'دل‌نگران', warn: true };
  return { label: 'ناراضی', warn: true };
}

/* ---------- ساخت اولیه ---------- */
function initUI() {
  for (const id of UI_IDS) UI.dom[id] = document.getElementById(id);
  UI.speedBtns = Array.from(document.querySelectorAll('.speed-btn'));
  buildDockTools();
  UI.dom.mobileGoalIconUse = UI.dom.mobileGoal.querySelector('.mg-ic use');
  UI.dom.dayIconUse = UI.dom.dayIcon.querySelector('use');
  UI.dom.soundUse = UI.dom.soundBtn.querySelector('use');

  UI.dom.tools.addEventListener('click', e => {
    const btn = e.target.closest('.tool');
    if (!btn || !btn.dataset.tool) return;
    Sound.unlock();
    selectTool(btn.dataset.tool);
  });

  if (UI.dom.toolCats) {
    UI.dom.toolCats.addEventListener('click', e => {
      const tab = e.target.closest('[data-cat]');
      if (!tab || !tab.dataset.cat) return;
      Sound.unlock();
      applyToolCat(tab.dataset.cat, true);
      Sound.play('click');
    });
  }

  UI.speedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      Sound.unlock();
      setSpeed(Number(btn.dataset.speed));
    });
  });

  UI.dom.perfBtn.addEventListener('click', () => { toggleOptimize(); });
  UI.dom.soundBtn.addEventListener('click', () => { toggleSound(); });
  UI.dom.helpBtn.addEventListener('click', () => { Sound.play('click'); openHelpModal(); });
  UI.dom.resetBtn.addEventListener('click', () => { Sound.play('click'); openNewGameModal(); });

  UI.dom.zoomIn.addEventListener('click', () => { zoomBy(1.22); });
  UI.dom.zoomOut.addEventListener('click', () => { zoomBy(1 / 1.22); });
  UI.dom.zoomFit.addEventListener('click', () => { fitCamera(); Sound.play('click'); });

  UI.dom.objectivesToggle.addEventListener('click', () => {
    state.objectivesCollapsed = !state.objectivesCollapsed;
    Sound.play('click');
    saveGame();
    updateObjectives(true);
  });

  UI.dom.coachClose.addEventListener('click', () => { dismissCoachUI(false); });
  UI.dom.mobileGoal.addEventListener('click', () => { Sound.play('click'); openHelpModal(); });

  UI.dom.modalClose.addEventListener('click', () => closeModal());
  UI.dom.modalBackdrop.addEventListener('pointerdown', e => {
    if (e.target === UI.dom.modalBackdrop) closeModal();
  });
  UI.dom.modalContent.addEventListener('click', e => {
    // انتخاب اندازه‌ی شهر در پنجره‌ی بازی جدید
    const sizeEl = e.target.closest('[data-size]');
    if (sizeEl) {
      const opts = UI.dom.modalContent.querySelectorAll('[data-size]');
      opts.forEach(o => {
        const on = o === sizeEl;
        o.classList.toggle('active', on);
        o.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      Sound.play('click');
      return;
    }
    const actionEl = e.target.closest('[data-modal-action]');
    if (actionEl) {
      const action = actionEl.dataset.modalAction;
      if (action === 'confirm-new') {
        const sel = UI.dom.modalContent.querySelector('[data-size].active');
        const size = sel ? sel.dataset.size : (state && state.size) || DEFAULT_SIZE;
        beginFreshGame(size);
      }
      return;
    }
    if (e.target.closest('[data-modal-close]')) closeModal();
  });

  UI.dom.inspectorContent.addEventListener('click', e => {
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    if (action === 'demolish') demolishSelected();
    else if (action === 'deselect') clearSelection();
  });

  updatePerfUI();
}

/* ---------- دکمه‌ی بهینه‌سازی ---------- */
function updatePerfUI() {
  const btn = UI.dom.perfBtn;
  if (!btn) return;
  const on = !!(typeof Perf !== 'undefined' && Perf.lite);
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.title = on
    ? 'حالت بهینه روشن است — برای گرافیک کامل کلیک کن'
    : 'بهینه‌سازی: روشن کردن حالت روان و سبک';
  btn.setAttribute('aria-label', on ? 'حالت بهینه روشن است' : 'بهینه‌سازی بازی');
}

function applyToolCat(cat, scrollStart) {
  const list = (typeof TOOL_CATS !== 'undefined' && TOOL_CATS.length) ? TOOL_CATS : [{ id: 'roads' }];
  if (!list.some(c => c.id === cat)) cat = list[0].id;
  UI.toolCat = cat;
  if (UI.dom.toolCats) UI.dom.toolCats.querySelectorAll('[data-cat]').forEach(tab => {
    const on = tab.dataset.cat === cat;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
    tab.setAttribute('tabindex', on ? '0' : '-1');
  });
  for (const [type, btn] of UI.toolBtns) {
    const def = DEFS[type];
    const pinned = !def || !def.cat || type === 'hand' || type === 'bulldoze';
    btn.classList.toggle('cat-off', !pinned && def.cat !== cat);
  }
  if (scrollStart && UI.dom.tools) UI.dom.tools.scrollLeft = 0;
}

/* اگر ابزاری با کلید میان‌بر انتخاب شد، دسته‌ی مربوط به آن باز شود */
function syncToolCatFor(type) {
  const def = DEFS[type];
  if (def && def.cat && def.cat !== UI.toolCat) applyToolCat(def.cat, true);
}

function buildDockTools() {
  const frag = document.createDocumentFragment();
  if (UI.dom.toolCats && typeof TOOL_CATS !== 'undefined') {
    UI.dom.toolCats.innerHTML = TOOL_CATS.map(c =>
      `<button type="button" class="cat-tab" role="tab" data-cat="${c.id}" aria-selected="false">${svgUse(c.icon)}<span>${escHtml(c.name)}</span></button>`
    ).join('');
    UI.dom.toolCats.querySelectorAll('[data-cat]').forEach(tab => UI.catBtns.set(tab.dataset.cat, tab));
  }
  for (const type of TOOL_ORDER) {
    const def = DEFS[type];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tool';
    btn.dataset.tool = type;
    const free = !(def.cost > 0);
    btn.setAttribute('aria-label', `${def.name}${free ? '' : ' — ' + faNum(def.cost) + ' سکه'}`);
    btn.setAttribute('aria-pressed', 'false');
    btn.title = `${def.name}${free ? '' : ' — ' + faNum(def.cost) + ' سکه'} • ${def.hint}`;
    btn.innerHTML =
      `<span class="tool-key">${keyLabelFor(def.keys && def.keys[0])}</span>` +
      `<span class="tool-ic">${svgUse(def.icon)}</span>` +
      `<span class="tool-name">${escHtml(def.short || def.name)}</span>` +
      `<span class="tool-cost${free ? ' free' : ''}" data-cost>${free ? 'رایگان' : faNum(def.cost)}</span>`;
    UI.toolBtns.set(type, btn);
    frag.appendChild(btn);
  }
  UI.dom.tools.innerHTML = '';
  UI.dom.tools.appendChild(frag);
  applyToolCat(UI.toolCat, false);
}

/* ---------- نوار ابزار ---------- */
function updateDock() {
  for (const [type, btn] of UI.toolBtns) {
    const active = state.tool === type;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    const def = DEFS[type];
    if (def.cost > 0) {
      const costEl = btn.querySelector('[data-cost]');
      costEl.textContent = faNum(def.cost);
      costEl.classList.toggle('cant', state.money < def.cost);
    }
  }
  if (UI.dom.brandSize) {
    const sz = CITY_SIZES[state.size] || CITY_SIZES[DEFAULT_SIZE];
    UI.dom.brandSize.textContent = sz.name + ' • ' + fa(N) + '×' + fa(N);
  }
  const cur = DEFS[state.tool] || DEFS.hand;
  document.body.dataset.tool = state.tool;
  UI.dom.dockToolIcon.innerHTML = svgUse(cur.icon);
  UI.dom.toolName.textContent = cur.name;
  UI.dom.toolDesc.textContent = (typeof Device !== 'undefined' && Device.isTouch && cur.touchHint) ? cur.touchHint : cur.hint;
  UI.speedBtns.forEach(btn => btn.classList.toggle('active', Number(btn.dataset.speed) === state.speed));
}

function updateSoundUI() {
  const on = !!state.sound;
  UI.dom.soundBtn.classList.toggle('off', !on);
  UI.dom.soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  UI.dom.soundBtn.title = on ? 'صدا روشن است' : 'صدا خاموش است';
  if (UI.dom.soundUse) UI.dom.soundUse.setAttribute('href', on ? '#i-volume' : '#i-mute');
}

/* ---------- آمار بالا و ساعت ---------- */
function updateTopStats(st) {
  const d = UI.dom;
  d.statMoney.textContent = faNum(state.money);
  const net = st.net;
  d.statNet.textContent = `${faSigned(net)} روزانه`;
  d.statNet.className = net >= 0 ? 'pos' : 'neg';

  d.statPop.textContent = fa(state.pop);
  d.statCap.textContent = `ظرفیت ${fa(st.popCap)}`;

  d.statHappy.textContent = faPercent(st.happiness);
  const mood = moodInfo(st.happiness);
  d.statMood.textContent = mood.label;
  d.statMood.className = mood.warn ? 'neg' : 'pos';

  d.statPower.textContent = fa(Math.round(st.powerDemand));
  d.statPowerCap.textContent = fa(st.powerCap);
  const powerLow = st.powerDemand > st.powerCap + 0.01;
  d.powerStat.classList.toggle('low', powerLow);
  d.powerBar.style.width = (st.powerCap > 0 ? Math.min(100, (st.powerDemand / st.powerCap) * 100) : (st.powerDemand > 0 ? 100 : 0)) + '%';

  d.statWater.textContent = fa(Math.round(st.waterDemand));
  d.statWaterCap.textContent = fa(st.waterCap);
  const waterLow = st.waterDemand > st.waterCap + 0.01;
  d.waterStat.classList.toggle('low', waterLow);
  d.waterBar.style.width = (st.waterCap > 0 ? Math.min(100, (st.waterDemand / st.waterCap) * 100) : (st.waterDemand > 0 ? 100 : 0)) + '%';

  const sky = skyState(state.hour);
  const isNight = sky.night > 0.45;
  d.dayIcon.classList.toggle('night', isNight);
  const href = isNight ? '#i-moon' : '#i-sun';
  if (d.dayIconUse && d.dayIconUse.getAttribute('href') !== href) d.dayIconUse.setAttribute('href', href);
  d.dayLabel.textContent = `روز ${fa(state.day)}`;
  d.clockLabel.textContent = formatHour(state.hour);
}

/* ---------- دفتر اهداف ---------- */
function goalValueText(prog, mission) {
  const v = Math.min(prog.value, prog.target);
  if (mission.unit === 'درصد') return `${fa(Math.max(0, Math.round(v)))}٪ از ${faPercent(prog.target)}`;
  return `${fa(Math.max(0, Math.round(v)))} از ${fa(prog.target)} ${mission.unit}`;
}

function missionDotsHtml(currentIndex, doneCount) {
  let html = '';
  for (let i = 0; i < MISSION_DEFS.length; i++) {
    let cls = '';
    if (i < doneCount) cls = ' done';
    else if (i === currentIndex) cls = ' current';
    html += `<span class="goal-dot${cls}"></span>`;
  }
  return html;
}

function updateObjectives(force = false) {
  const d = UI.dom;
  const cur = currentMission();
  const doneCount = MISSION_DEFS.filter(m => state.missions.done[m.id]).length;
  d.goalCount.textContent = `${fa(doneCount)} از ${fa(MISSION_DEFS.length)} کامل شده`;
  d.objectivesPanel.classList.toggle('collapsed', !!state.objectivesCollapsed);

  // آیکون دکمه‌ی جمع کردن
  const useEl = d.objectivesToggle.querySelector('use');
  const iconHref = state.objectivesCollapsed ? '#i-chevron' : '#i-minus';
  if (useEl && useEl.getAttribute('href') !== iconHref) useEl.setAttribute('href', iconHref);
  d.objectivesToggle.setAttribute('aria-label', state.objectivesCollapsed ? 'باز کردن دفتر اهداف' : 'جمع کردن دفتر اهداف');
  d.objectivesToggle.title = state.objectivesCollapsed ? 'باز کردن' : 'جمع کردن';

  const sig = cur ? `m:${cur.index}:${doneCount}` : `all:${doneCount}`;
  if (force || UI.objSig !== sig) {
    UI.objSig = sig;
    const body = d.objectivesBody;
    if (cur) {
      const prog = missionProgress(cur);
      const dots = missionDotsHtml(cur.index, doneCount);
      const tip = MISSION_TIPS[cur.id] || defHintForMission(cur);
      body.innerHTML =
        `<div class="goal-kicker">${svgUse('flag')}<span>هدف ${fa(cur.index + 1)} از ${fa(MISSION_DEFS.length)} • ${escHtml(cur.kicker || 'قدم بعدی')}</span></div>` +
        `<h3 class="goal-title">${escHtml(cur.title)}</h3>` +
        `<p class="goal-desc">${escHtml(cur.desc)}</p>` +
        `<div class="goal-progress">` +
          `<div class="gp-head"><span>پیشرفت هدف</span><span data-goal-text>${goalValueText(prog, cur)}</span></div>` +
          `<div class="goal-bar"><i data-goal-bar style="width:${prog.percent}%"></i></div>` +
        `</div>` +
        `<div class="goal-reward">` +
          `<span class="reward-chip">${svgUse('coin')} جایزه ${faNum(cur.reward)} سکه</span>` +
          `<div class="goal-dots">${dots}</div>` +
        `</div>` +
        `<p class="goal-desc goals-extra" style="margin-top:10px;font-size:10.5px;line-height:1.85;color:var(--muted)">${escHtml(tip)}</p>`;
      UI.objRefs = { bar: body.querySelector('[data-goal-bar]'), text: body.querySelector('[data-goal-text]') };
    } else {
      body.innerHTML =
        `<div class="goal-all">` +
          `<span class="trophy">${svgUse('trophy')}</span>` +
          `<h3>تپه‌سبز، شهر رؤیاها!</h3>` +
          `<p>هر ${fa(MISSION_DEFS.length)} هدف را کامل کردی؛ حالا شهر را بزرگ‌تر کن، زیباتر بساز و از تماشایش لذت ببر.</p>` +
          `<div class="goal-dots" style="margin-top:10px">${missionDotsHtml(-1, doneCount)}</div>` +
        `</div>`;
      UI.objRefs = {};
    }
  }
  if (cur) {
    const prog = missionProgress(cur);
    if (UI.objRefs.bar) UI.objRefs.bar.style.width = prog.percent + '%';
    if (UI.objRefs.text) UI.objRefs.text.textContent = goalValueText(prog, cur);
  }
  updateMobileGoal(cur, doneCount);
}

function defHintForMission(mission) {
  return mission.desc || '';
}

function bumpObjectives() {
  for (const el of [UI.dom.objectivesBody, UI.dom.mobileGoal]) {
    if (!el) continue;
    el.classList.remove('goal-bump');
    void el.offsetWidth;
    el.classList.add('goal-bump');
    setTimeout(() => el.classList.remove('goal-bump'), 700);
  }
}

function updateMobileGoal(cur, doneCount) {
  const d = UI.dom;
  if (cur) {
    const prog = missionProgress(cur);
    d.mgTitle.textContent = cur.title;
    d.mgDesc.textContent = goalValueText(prog, cur);
    d.mgProgress.textContent = faPercent(prog.percent);
    const href = `#i-${cur.icon}`;
    if (d.mobileGoalIconUse && d.mobileGoalIconUse.getAttribute('href') !== href) d.mobileGoalIconUse.setAttribute('href', href);
  } else {
    d.mgTitle.textContent = 'تپه‌سبز، شهر رؤیاها!';
    d.mgDesc.textContent = 'همه‌ی اهداف کامل شد؛ شهر را بزرگ‌تر کن.';
    d.mgProgress.textContent = '۱۰۰٪';
    if (d.mobileGoalIconUse) d.mobileGoalIconUse.setAttribute('href', '#i-trophy');
  }
}

/* ---------- نبض شهر ---------- */
function updatePulse(st) {
  const d = UI.dom;
  const mood = moodInfo(st.happiness);
  d.pulseSub.textContent = `گزارش امروز • روز ${fa(state.day)}`;
  d.pulseMood.textContent = mood.label;
  d.pulseMood.classList.toggle('warn', mood.warn);

  d.pulseNet.textContent = faSigned(st.net);
  d.pulseNet.classList.toggle('pos', st.net >= 0);
  d.pulseNet.classList.toggle('neg', st.net < 0);
  d.pulseNetSub.textContent = `درآمد ${faNum(st.gross)} − هزینه ${faNum(st.upkeep)}`;

  d.pulseJobs.textContent = `${fa(Math.round(st.filledJobs))} از ${fa(st.jobs)}`;
  d.pulseJobsSub.textContent = `نیروی کار ${fa(Math.round(st.workforce))} نفر`;

  d.pulseGreenVal.textContent = faPercent(st.greenScore);
  d.pulseGreenBar.style.width = st.greenScore + '%';
  d.pulsePollVal.textContent = faPercent(st.pollutionScore);
  d.pulsePollBar.style.width = st.pollutionScore + '%';

  let note = 'شهر در تعادل خوبی است؛ حالا وقت گسترش است.';
  let warn = false;
  if (st.ironIdle && st.idleFactories > 0) { note = 'کارگاه‌ها سنگ آهن ندارند و بیکار شده‌اند؛ یک معدن آهن کنار جاده بساز.'; warn = true; }
  else if (st.coalNeed > 0 && st.coalRatio < 0.98) { note = 'نیروگاه زغالی سوخت کم دارد؛ معدن زغال‌سنگ بساز.'; warn = true; }
  else if (st.oilNeed > 0 && st.oilRatio < 0.98) { note = 'نیروگاه نفتی سوخت کم دارد؛ چاه نفت بساز.'; warn = true; }
  else if (st.powerDemand > st.powerCap + 0.01) { note = 'برق شهر کافی نیست؛ یک نیروگاه تازه (بادی، آبی، حرارتی یا سد) بساز.'; warn = true; }
  else if (st.waterDemand > st.waterCap + 0.01) { note = 'آب شهر کافی نیست؛ برج آب، تصفیه‌خانه یا چاه آب تازه بساز.'; warn = true; }
  else if (state.pop > 36 && st.garbageRatio < 0.98) { note = 'زباله‌ها جمع نمی‌شوند؛ یک آشغالی تازه بساز.'; warn = true; }
  else if (state.pop > 36 && st.sewageRatio < 0.98) { note = 'فاضلاب شهر تصفیه نمی‌شود؛ فاضلاب‌خانه کنار آب بساز.'; warn = true; }
  else if (state.pop > 36 && st.fireRatio < 0.98) { note = 'ایمنی آتش‌سوزی کم است؛ آتش‌نشانی بساز.'; warn = true; }
  else if (state.pop > 36 && st.policeRatio < 0.98) { note = 'امنیت محله‌ها کم است؛ کلانتری پلیس بساز.'; warn = true; }
  else if (state.pop > 36 && st.healthRatio < 0.98) { note = 'بهداشت و درمان کافی نیست؛ درمانگاه بساز.'; warn = true; }
  else if (st.disconnected > 0) { note = `${fa(st.disconnected)} ساختمان به جاده دسترسی ندارد؛ آن‌ها را به خیابان وصل کن.`; warn = true; }
  else if (st.avgPollution > 11) { note = 'آلودگی نزدیک خانه‌ها بالاست؛ کارگاه و نیروگاه را دورتر ببر.'; warn = true; }
  else if (st.jobs > 0 && st.unemployment > 0.38) { note = 'نیروی کار بیکار زیاد است؛ فروشگاه یا کارگاه بیشتری بساز.'; warn = true; }
  else if (st.jobs === 0) { note = 'برای درآمد بیشتر، یک فروشگاه یا کارگاه کنار جاده بساز.'; }
  else if (st.net < 0) { note = 'هزینه‌ها از درآمد پیشی گرفته؛ خزانه را دریاب.'; warn = true; }
  else if (st.avgAmenity < 6) { note = 'کمی پارک و مدرسه، شهر را شادتر و خانه‌ها را زودتر بزرگ می‌کند.'; }
  d.pulseNote.textContent = note;
  d.pulseNote.classList.toggle('warn', warn);
}

/* ---------- بازرس ساختمان ---------- */
const ROAD_INSPECT = {
  road: {
    title: 'خیابان', desc: 'خیابان دوطرفه با دو خط عبور؛ لوله‌های آب و فاضلاب و کابل برق زیر آسفالتش دفن شده‌اند. هر واحد ۱۲ سکه هزینه دارد و در چهارراه‌ها خودکار چراغ راهنمایی نصب می‌شود.'
  },
  alley: {
    title: 'کوچه', desc: 'کوچه یک‌طرفه‌ی تک‌لاین و ارزان است؛ خودروها فقط در جهت فلش‌ها به سمت خیابان اصلی می‌روند. برای محله‌های خلوت و خانه‌های ارزان عالی است اما ترافیکش کند است.'
  },
  green: {
    title: 'خیابان سبز', desc: 'خیابان با سبزه: دو طرف خیابان نوار چمن، بوته و گل کاشته می‌شود و به شادکامی محله کمک می‌کند. چراغ‌های نفتی‌اش شب‌ها زیباست.'
  },
  avenue: {
    title: 'بلوار', desc: 'بلوار خیابانی پهن با دو خط عبوری، نوار سبز میانی و چراغ‌های روشن است. گران‌تر از جاده اما شیک‌تر و پرظرفیت‌تر.'
  },
  highway: {
    title: 'اتوبان', desc: 'اتوبان چهارخطه‌ی سریع بدون چراغ راهنمایی است. کنارش هنوز می‌شود ساختمان ساخت و برای مسیرهای اصلی و پرترافیک عالی است.'
  },
  freeway: {
    title: 'آزادراه', desc: 'آزادراه دوطرفه با دو خط در هر جهت، جداکننده‌ی میانی و سرعت زیاد است. چراغ راهنمایی ندارد و کنارش اجازه‌ی ساخت‌وساز نیست؛ آن را به خیابان‌ها و اتوبان‌ها وصل کن.'
  },
  roundabout: {
    title: 'میدان', desc: 'میدان ترافیک چهارراه‌ها را روان می‌کند؛ خودروها داخل آن دور می‌زنند و از خروجی دلخواه بیرون می‌آیند.'
  }
};

function inspectorHTML(b) {
  const def = DEFS[b.type];
  const isRoad = isRoadType(b.type);
  const roadInfo = isRoad ? (ROAD_INSPECT[b.type] || ROAD_INSPECT.road) : null;
  const x = b.x, y = b.y;
  const level = clamp(b.level || 1, 1, def.maxLevel || 1);
  const refund = Math.round(b.invested * REFUND_RATE);
  const title = isRoad ? roadInfo.title : displayName(b);

  let html = `<div class="insp-head">` +
    `<span class="insp-head-tag">${svgUse('pin')} بازرسی ساختمان</span>` +
    `<button type="button" class="icon-btn tiny" data-action="deselect" aria-label="بستن بازرس" title="بستن">${svgUse('close')}</button>` +
    `</div>`;

  let pips = '';
  if (!isRoad && def.maxLevel > 1) {
    pips = '<div class="lvl-pips">';
    for (let i = 1; i <= def.maxLevel; i++) pips += `<span class="lvl-pip${i <= level ? ' on' : ''}"></span>`;
    pips += '</div>';
  }
  html += `<div class="insp-title-row">` +
    `<span class="insp-icon">${svgUse(def.icon)}</span>` +
    `<div><h3>${escHtml(title)}</h3>` +
    `<div class="insp-sub">${escHtml(roadInfo ? roadInfo.title : def.name)} • زمین (${fa(x + 1)}، ${fa(y + 1)}) • سطح ${fa(level)}</div>${pips}</div>` +
    `</div>`;
  html += `<p class="insp-desc">${escHtml(isRoad ? roadInfo.desc : (def.desc || ''))}</p>`;

  const stats = [];
  if (isRoad) {
    stats.push(['نگهداری روزانه', `${fa1(def.upkeep || 0.35)} سکه`]);
    stats.push(['بازگشت تخریب', `+${faNum(refund)} سکه`]);
    const dirs = roadNeighbors(x, y);
    if (b.type !== 'roundabout') {
      if (dirs.length >= 3) stats.push(['چراغ راهنمایی', 'فعال • چهارراه']);
      else if (dirs.length === 1) stats.push(['وضعیت', 'بن‌بست']);
      else if (dirs.length === 2) stats.push(['وضعیت', 'مسیر پیوسته']);
      else stats.push(['وضعیت', 'بدون اتصال']);
    } else {
      stats.push(['خروجی‌های متصل', `${fa(dirs.length)} مسیر`]);
    }
  } else {
    if (def.cap) stats.push(['ظرفیت ساکنان', `${fa(levelValue(def.cap, level))} نفر`]);
    if (def.jobs) stats.push(['شغل‌ها', `${fa(levelValue(def.jobs, level))} نفر`]);
    if (def.income) stats.push(['درآمد پایه', `${faNum(levelValue(def.income, level))} سکه`]);
    const pw = levelValue(def.power, level), wt = levelValue(def.water, level);
    if (pw > 0) stats.push(['مصرف برق', `${fa1(pw)} واحد`]);
    if (wt > 0) stats.push(['مصرف آب', `${fa1(wt)} واحد`]);
    if (def.powerCap) stats.push(['تولید برق', `${fa(def.powerCap)} واحد`]);
    if (def.waterCap) stats.push(['ظرفیت آب', `${fa(def.waterCap)} واحد`]);
    if (def.garbageCap) stats.push(['ظرفیت جمع‌آوری زباله', `${fa(def.garbageCap)} واحد`]);
    if (def.fireCap) stats.push(['ایمنی آتش‌نشانی', `${fa(def.fireCap)} واحد`]);
    if (def.policeCap) stats.push(['امنیت محله', `${fa(def.policeCap)} واحد`]);
    if (def.healthCap) stats.push(['پوشش درمانی', `${fa(def.healthCap)} واحد`]);
    if (def.sewageCap) stats.push(['ظرفیت تصفیه‌ی فاضلاب', `${fa(def.sewageCap)} واحد`]);
    if (def.gridBonus) stats.push(['تقویت شبکه برق', `+${faPercent(def.gridBonus * 100)}`]);
    if (def.fuelOut) stats.push([def.fuel === 'coal' ? 'استخراج زغال‌سنگ' : 'استخراج نفت', `${fa1(levelValue(def.fuelOut, level))} واحد در روز`]);
    if (def.oreOut) stats.push(['استخراج سنگ آهن', `${fa1(levelValue(def.oreOut, level))} واحد در روز`]);
    if (def.fuelNeed) stats.push(['سوخت مصرفی', `${fa1(def.fuelNeed)} واحد ${def.fuel === 'coal' ? 'زغال‌سنگ' : 'نفت'} در روز`]);
    if (def.ironNeed) stats.push(['نیاز به سنگ آهن', `${fa(levelValue(def.ironNeed, level))} واحد`]);
    if (def.needsDeposit) stats.push(['ذخیره‌ی لازم', DEPOSITS[def.needsDeposit] ? DEPOSITS[def.needsDeposit].name : def.needsDeposit]);
    if (def.needsWater) stats.push(['نیاز به آب', 'کنار رودخانه یا دریا']);
    if (def.upkeep) stats.push(['نگهداری روزانه', `${fa1(levelValue(def.upkeep, level))} سکه`]);
    if (b.type === 'park') stats.push(['تأثیر سبز', 'تا ۷ امتیاز']);
    if (b.type === 'school') stats.push(['شعاع آموزش', '۴٫۲ کاشی']);
  }
  html += '<div class="insp-stats">' + stats.map(([k, v]) => `<div class="insp-stat"><span>${escHtml(k)}</span><strong>${escHtml(v)}</strong></div>`).join('') + '</div>';

  const chips = [];
  const addChip = (text, cls = '', icon = 'check') => { chips.push({ text, cls, icon }); };
  if (isRoad) {
    if (b.type === 'avenue') {
      addChip('دو خط عبوری', '', 'road');
      addChip('نوار سبز میانی', '', 'leaf');
    } else if (b.type === 'roundabout') {
      addChip('گردش روان ترافیک', '', 'road');
      addChip('جزیره‌ی سبز', '', 'leaf');
    } else if (b.type === 'alley') {
      addChip('یک‌طرفه • تک‌لاین', '', 'alley');
      addChip('کند و کم‌ظرفیت', 'neutral', 'gauge');
    } else if (b.type === 'green') {
      addChip('حاشیه‌ی سبز و گل', '', 'leaf');
      addChip('شادی‌بخش محله', '', 'smile');
      if (isSignalJunction(x, y)) addChip('چراغ راهنمایی فعال', '', 'spark');
    } else if (b.type === 'highway') {
      addChip('چهارخطه و سریع', '', 'highway');
      addChip('بدون چراغ راهنمایی', 'neutral', 'spark');
    } else if (b.type === 'freeway') {
      addChip('دو طرفه • دو خط در هر جهت', '', 'freeway');
      addChip('سریع‌ترین مسیر شهر', '', 'highway');
      addChip('کنارش ساخت‌وساز ممنوع', 'bad', 'warning');
    } else {
      addChip('بخشی از شبکه‌ی شهر', '', 'road');
      if (isSignalJunction(x, y)) addChip('چراغ راهنمایی فعال', '', 'spark');
    }
    if (b.type === 'road' || b.type === 'alley' || b.type === 'avenue' || b.type === 'green') addChip('لوله‌ها و کابل زیر آسفالت', 'neutral', 'bolt');
  } else {
    if (def.requiresRoad) {
      if (hasAdjacentRoad(x, y)) addChip('دسترسی به خیابان', '', 'check');
      else addChip('بدون دسترسی به خیابان', 'bad', 'warning');
    }
    const pw = levelValue(def.power, level), wt = levelValue(def.water, level);
    const st = state.stats || computeStats();
    if (pw > 0 || wt > 0) {
      const okP = pw <= 0 || st.powerRatio >= 0.999;
      const okW = wt <= 0 || st.waterRatio >= 0.999;
      if (okP && okW) addChip('برق و آب پایدار', '', 'bolt');
      else addChip(!okP ? 'کمبود برق' : 'کمبود آب', 'bad', 'warning');
    }
    const dep = state.grid[idx(x, y)].dep;
    if (def.needsDeposit) {
      if (dep === def.needsDeposit) addChip('روی ذخیره‌ی ' + (DEPOSITS[dep] ? DEPOSITS[dep].name : dep), '', DEPOSITS[dep] ? DEPOSITS[dep].icon : 'check');
      else addChip('روی ذخیره‌ی مناسب ساخته نشده', 'bad', 'warning');
    }
    if (def.needsWater) addChip(hasAdjacentWater(x, y) ? 'کنار آب' : 'به آب دسترسی ندارد', hasAdjacentWater(x, y) ? '' : 'bad', 'drop');
    if (isResidentialDef(def)) {
      if (b.type === 'lowcost') addChip('تراکم زیاد • هزینه‌ی کم', '', 'lowcost');
      else if (b.type === 'midhouse') addChip('تراکم متوسط', '', 'midhouse');
      else if (b.type === 'tower') addChip('تراکم بالا • برج', '', 'tower');
      else addChip('خانه‌ی حیاط‌دار', '', 'house');
      const loc = localAround(b.x, b.y);
      if (loc.parks > 0) addChip(`نزدیک ${fa(loc.parks)} پارک`, '', 'leaf');
      if (loc.schools > 0) addChip('نزدیک مدرسه', '', 'school');
      if (loc.pollution > 0) addChip('آلودگی در اطراف', 'bad', 'smog');
    } else if (b.type === 'shop' || b.type === 'mall' || b.type === 'factory' || b.type === 'mine' || b.type === 'office') {
      if (st.jobFill < 0.8) addChip('کمبود نیروی کار', 'bad', 'users');
      else addChip('نیروی کار تأمین است', '', 'briefcase');
      if (b.type === 'factory') {
        addChip('منبع آلودگی', 'neutral', 'smog');
        addChip('مصرف‌کننده‌ی سنگ آهن', 'neutral', 'iron');
        if (st.ironNeed > 0 && st.ironIdle) addChip('بی‌کار: سنگ آهن نیست', 'bad', 'warning');
        else if (st.ironNeed > 0 && st.ironRatio < 0.999) addChip('سنگ آهن کم است', 'neutral', 'warning');
        else if (st.ironNeed > 0) addChip('سنگ آهن تأمین است', '', 'check');
      }
      if (b.type === 'mine') {
        addChip('منبع آلودگی و گرد و خاک', 'neutral', 'smog');
        addChip('سود بالا', '', 'coin');
      }
      if (b.type === 'mall') addChip('مرکز خرید بزرگ', '', 'mall');
      if (b.type === 'office') addChip('شغل اداری • بدون آلودگی', '', 'office');
      if (st.ironNeed > 0 && st.ironIdle && (b.type === 'shop' || b.type === 'mall')) addChip('کالا کم است؛ کارگاه‌ها بی‌کارند', 'bad', 'warning');
    } else if (b.type === 'oilwell' || b.type === 'coalmine' || b.type === 'ironmine') {
      addChip('استخراج از ذخیره‌ی نقشه', '', 'factory');
      if (dep !== def.needsDeposit) addChip('ذخیره تمام شده', 'bad', 'warning');
    } else if (b.type === 'well') addChip('پمپاژ آب زیرزمینی', '', 'drop');
    else if (b.type === 'coal') {
      addChip('منبع آلودگی و برق', 'neutral', 'smog');
      if (st.coalNeed > 0 && st.coalRatio < 0.98) addChip('سوخت زغال کم است', 'bad', 'warning');
      else addChip('سوخت زغال تأمین است', '', 'coal');
    } else if (b.type === 'oil') {
      addChip('منبع آلودگی و برق', 'neutral', 'smog');
      if (st.oilNeed > 0 && st.oilRatio < 0.98) addChip('سوخت نفت کم است', 'bad', 'warning');
      else addChip('سوخت نفت تأمین است', '', 'oil');
    } else if (b.type === 'hydro' || b.type === 'wind' || b.type === 'dam') addChip('انرژی پاک', '', 'leaf');
    else if (b.type === 'substation') addChip('فشار قوی به شهری', '', 'substation');
    else if (b.type === 'power') addChip('منبع آلودگی و برق', 'neutral', 'smog');
    else if (b.type === 'garbage') addChip('جمع‌آوری و بازیافت زباله', '', 'garbage');
    else if (b.type === 'fire') addChip('ایمنی در برابر آتش‌سوزی', '', 'fire');
    else if (b.type === 'police') addChip('نظم و امنیت محله', '', 'police');
    else if (b.type === 'doctor') addChip('سلامت و بهداشت شهر', '', 'doctor');
    else if (b.type === 'waterTreat') addChip('تصفیه‌ی آب شهری', '', 'watertreat');
    else if (b.type === 'sewage') addChip('پساب به رودخانه یا دریا', 'neutral', 'sewage');
    else if (b.type === 'park') addChip('شادی‌بخش محله', '', 'leaf');
    else if (b.type === 'school') addChip('آموزش و فرهنگ', '', 'school');
    else if (b.type === 'water') addChip('آب پاک شهر', '', 'drop');
    if (b.flash > 0.05) addChip('تازه نوسازی شد!', '', 'spark');
  }
  html += '<div class="insp-chips">' + chips.map(c => `<span class="chip ${c.cls}">${svgUse(c.icon)}${escHtml(c.text)}</span>`).join('') + '</div>';

  if (!isRoad && def.maxLevel >= 2) {
    const info = getUpgradeInfo(b);
    if (info && info.maxed) {
      html += `<div class="insp-upgrade"><div class="insp-upgrade-top"><span>در بالاترین سطح شهر است</span><strong>سطح ${fa(level)} از ${fa(def.maxLevel)}</strong></div></div>`;
    } else if (info) {
      const nextName = def.levelNames[Math.min(def.levelNames.length - 1, level)] || def.name;
      const pct = Math.round(info.ageRatio * 100);
      const checkChips = info.checks.map(c => `<span class="chip ${c.ok ? '' : 'bad'}">${svgUse(c.ok ? 'check' : 'close')}${escHtml(c.label)}</span>`).join('');
      html += `<div class="insp-upgrade">` +
        `<div class="insp-upgrade-top"><span>نوسازی تا «${escHtml(nextName)}»</span><strong>${fa(Math.min(b.age, info.ageNeed))} از ${fa(info.ageNeed)} روز</strong></div>` +
        `<div class="goal-bar"><i style="width:${pct}%"></i></div>` +
        `<div class="insp-chips">${checkChips}</div>` +
        `</div>`;
    }
  }

  html += `<div class="insp-actions">` +
    `<button type="button" class="btn btn-danger" data-action="demolish">${svgUse('trash')}<span>تخریب • +${faNum(refund)} سکه</span></button>` +
    `</div>`;
  return html;
}

function updateInspector() {
  const d = UI.dom;
  let b = null;
  if (state.selected && inMap(state.selected.x, state.selected.y)) {
    b = state.grid[idx(state.selected.x, state.selected.y)].b;
  }
  if (state.selected && !b) state.selected = null;
  d.pulsePanel.classList.toggle('inspecting', !!b);
  d.pulseContent.hidden = !!b;
  d.inspectorContent.hidden = !b;
  if (!b) {
    UI.inspSig = '';
    return;
  }
  const html = inspectorHTML(b);
  if (html !== UI.inspSig) {
    UI.inspSig = html;
    d.inspectorContent.innerHTML = html;
  }
}

/* ---------- پیام‌ها، راهنما و پنجره‌ها ---------- */
function toast(message, type = 'info', icon = null, life = 3400) {
  const wrap = UI.dom.toasts;
  if (!wrap) return;
  const icons = { success: 'check', error: 'warning', gold: 'trophy', info: 'spark' };
  const ic = icon || icons[type] || 'spark';
  while (wrap.children.length >= 4) wrap.removeChild(wrap.firstElementChild);
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${svgUse(ic)}<span>${escHtml(message)}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
  }, life);
}

function pulseStat(id) {
  const el = UI.dom[id];
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 430);
}

function updateCoach() {
  const show = !!state && !state.coachDismissed && !UI.modalOpen;
  UI.dom.coach.hidden = !show;
}

function dismissCoachUI(silent = false) {
  if (!state) return;
  if (!state.coachDismissed) {
    state.coachDismissed = true;
    saveGame();
  }
  UI.dom.coach.hidden = true;
  if (!silent) Sound.play('click');
}

function openModal(html) {
  UI.modalOpen = true;
  UI.dom.modalContent.innerHTML = html;
  UI.dom.modalBackdrop.hidden = false;
  UI.dom.modal.scrollTop = 0;
  updateCoach();
  setTimeout(() => {
    const focusBtn = UI.dom.modal.querySelector('[data-modal-close]') || UI.dom.modalClose;
    if (focusBtn) { try { focusBtn.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  }, 40);
}

function closeModal() {
  if (!UI.modalOpen) return;
  UI.modalOpen = false;
  UI.dom.modalBackdrop.hidden = true;
  UI.dom.modalContent.innerHTML = '';
  updateCoach();
}

function openHelpModal() {
  const cards = [
    ['hand', 'دست و جابه‌جایی', 'با ابزار دست، نقشه را بکش و جابه‌جا کن؛ روی هر ساختمان کلیک کن تا جزئیاتش را ببینی.'],
    ['road', 'خیابان و کوچه', 'خیابان دوطرفه با لوله‌های آب، فاضلاب و کابل برق که زیر آسفالت دفن شده‌اند. کوچه‌ی یک‌طرفه‌ی تک‌لاین ارزان است و خودروها فقط در جهت فلش‌ها به سمت خیابان اصلی می‌روند.'],
    ['avenue', 'اتوبان، آزادراه و میدان', 'بلوار دو خط عبوری و نوار سبز میانی دارد، اتوبان چهارخطه و سریع است و بدون چراغ راهنمایی کار می‌کند. آزادراه دوطرفه با دو خط در هر جهت سریع‌ترین مسیر شهر است، اما کنارش نمی‌شود ساختمان ساخت. میدان ترافیک را دور خودش می‌چرخاند.'],
    ['roundabout', 'ترافیک و چراغ راهنمایی', 'خودروها همیشه در خیابان‌ها می‌مانند و در ساعت‌های شلوغ صبح و عصر راه‌بندان می‌شود؛ در چهارراه‌ها چراغ راهنمایی خودکار نصب می‌شود و ماشین‌ها پشت چراغ قرمز می‌ایستند. برای روان‌شدن ترافیک کوچه و خیابان سبز، اتوبان یا آزادراه بکش.'],
    ['house', 'خانه‌ها و تراکم', 'خانه‌ی حیاط‌دار هر کدام شکل و مدل خودش را دارد. برای جمعیت بیشتر خانه‌ی ارزانی با تراکم زیاد (جمعیت زیاد، رضایت کمتر)، خانه‌ی میان‌رده با تراکم متوسط یا برج با تراکم بالا بساز؛ تراکم بالا برق و آب بیشتری می‌خواهد.'],
    ['mine', 'معدن و سنگ آهن', 'معدن (کلید ۸) سنگ و طلا استخراج می‌کند، اما آلودگی زیادی می‌سازد. کارگاه‌ها برای کار به سنگ آهن نیاز دارند؛ معدن آهن کنار جاده بساز وگرنه کارگاه‌ها بیکار می‌شوند و فروشگاه‌ها هم ضرر می‌کنند.'],
    ['coin', 'اقتصاد روزانه', 'هر روز درآمد و هزینه‌ها حساب می‌شود. فروشگاه، پاساژ، اداره، کارگاه و معدن با نیروی کار کافی سود می‌سازند و خانه‌ها مالیات می‌دهند؛ هرچه شهر شادتر باشد مالیات بیشتری برمی‌گردد.'],
    ['trophy', 'جشن و شگفتی‌ها', 'با کامل کردن همه‌ی هدف‌های دفتر اهداف، آتش‌بازی جشن در آسمان شهر روشن می‌شود. در روزهای آفتابی هم بالن‌های هوای گرم و قایق‌های رودخانه را تماشا کن؛ شب‌ها چراغ‌ها و آتش‌بازی زیباترند.'],
    ['spark', 'نوسازی ساختمان‌ها', 'ساختمان‌ها با گذر روزها و فراهم بودن جاده، برق و آب، فضای سبز و شادکامی، خودشان بزرگ‌تر و مدرن‌تر می‌شوند.'],
    ['garbage', 'خدمات شهری', 'آشغالی زباله‌ها را جمع می‌کند، آتش‌نشانی ایمنی می‌آورد، پلیس امنیت می‌سازد و درمانگاه سلامت را بالا می‌برد. در شهرهای پرجمعیت اگر این خدمات کم باشند شادکامی پایین می‌آید.'],
    ['factory', 'کارگاه، پاساژ و اداره', 'کارگاه با سنگ آهن کالا می‌سازد، فروشگاه و پاساژ آن را می‌فروشند و اداره‌ها شغل‌های اداری و درآمد ثابت می‌سازند. فروشگاه‌ها و پاساژها بدون کالای کارگاه‌ها رونق کمتری دارند.'],
    ['plant', 'نیروگاه‌ها و شبکه‌ی برق', 'نیروگاه بادی و آبی پاک‌اند؛ نیروگاه زغالی به معدن زغال و نیروگاه نفتی به چاه نفت نیاز دارد. سد باید کنار آب ساخته شود. پست برق برق نیروگاه‌های اطراف را تقویت می‌کند و خطوط فشار قوی برق را به شهر می‌آورند.'],
    ['drop', 'آب، فاضلاب و لوله‌ها', 'برج آب، تصفیه‌خانه و چاه آب (روی آب زیرزمینی) آب شهر را تأمین می‌کنند. فاضلاب‌خانه باید کنار رودخانه یا دریا باشد تا پساب را به آب بریزد. لوله‌های آب و فاضلاب و کابل برق زیر آسفالت خیابان‌ها دفن شده‌اند.'],
    ['oilwell', 'ذخایر زیرزمینی', 'زیر نقشه ذخایر آب زیرزمینی، نفت، زغال‌سنگ و سنگ آهن پنهان است؛ نشانه‌های کم‌رنگ روی زمین جای آن‌ها را نشان می‌دهد. چاه آب، چاه نفت، معدن زغال و معدن آهن را فقط روی ذخیره‌ی خودش بساز.'],
    ['target', 'اندازه‌ی شهر', 'وقتی «بازی جدید» را بزنی می‌توانی شهر کوچک (۱۴×۱۴)، متوسط (۲۰×۲۰) یا بزرگ (۲۸×۲۸) را انتخاب کنی. شهر کوچک روی گوشی‌های ضعیف‌تر روان‌تر است.'],
    ['gauge', 'گوشی و حالت بهینه', 'اگر با گوشی وارد شوی، بازی خودکار حالت لمسی و بهینه را فعال می‌کند: یک انگشت برای ساخت و کشیدن، دو انگشت برای جابه‌جایی و بزرگ‌نمایی. حالت بهینه گرافیک را سبک‌تر، انیمیشن‌ها را کمتر و بازی را بسیار روان‌تر می‌کند. با دکمه‌ی سرعت‌سنجِ بالا (یا کلید O) هر وقت خواستی روشن یا خاموشش کن.']
  ];
  const helpHtml =
    `<div class="modal-kicker">${svgUse('spark')} راهنمای شهرساز • نسخه ${fa(GAME_VERSION)}</div>` +
    `<h2 id="modalTitle">شهرت را از همین‌جا بساز!</h2>` +
    `<p class="modal-lead">در تپه‌سبز زمین را با ابزارها شکل بده، خیابان بکش، خانه و فروشگاه بساز و هر ${fa(MISSION_DEFS.length)} هدف دفتر اهداف را کامل کن تا جشن بزرگ شهر را ببینی! بازی روی همین مرورگر خودکار ذخیره می‌شود.</p>` +
    `<div class="help-grid">` + cards.map(([ic, t, p]) =>
      `<div class="help-card"><span class="hc-ic">${svgUse(ic)}</span><div><strong>${escHtml(t)}</strong><p>${escHtml(p)}</p></div></div>`
    ).join('') + `</div>` +
    `<div class="help-keys">` +
      `<span><kbd>H</kbd> دست</span><span><kbd>R</kbd> خیابان</span><span><kbd>V</kbd> کوچه</span><span><kbd>G</kbd> سبزه‌دار</span><span><kbd>B</kbd> بلوار</span><span><kbd>T</kbd> اتوبان</span><span><kbd>Y</kbd> آزادراه</span><span><kbd>C</kbd> میدان</span>` +
      `<span><kbd>۱</kbd> تا <kbd>۸</kbd> ساختمان‌ها</span><span><kbd>U</kbd> <kbd>I</kbd> <kbd>N</kbd> خانه‌های تراکمی</span><span><kbd>Z</kbd> <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> خدمات شهری</span>` +
      `<span><kbd>X</kbd> تخریب</span><span><kbd>Space</kbd> جابه‌جایی موقت</span><span><kbd>P</kbd> توقف / ادامه</span>` +
      `<span><kbd>O</kbd> حالت بهینه</span><span><kbd>F</kbd> نمای کلی</span><span><kbd>+</kbd> / <kbd>−</kbd> بزرگ‌نمایی</span><span><kbd>Esc</kbd> لغو</span>` +
    `</div>` +
    `<div class="modal-actions"><button type="button" class="btn btn-primary" data-modal-close>${svgUse('check')} بزن بریم!</button></div>`;
  openModal(helpHtml);
}

function openNewGameModal() {
  const current = (state && state.size) || DEFAULT_SIZE;
  const sizeBtns = SIZE_ORDER.map(id => {
    const sz = CITY_SIZES[id];
    const on = id === current;
    return `<button type="button" class="size-opt${on ? ' active' : ''}" role="radio" aria-checked="${on ? 'true' : 'false'}" data-size="${id}">` +
      `<span class="so-name">${escHtml(sz.name)}</span>` +
      `<span class="so-dims">${fa(sz.n)}×${fa(sz.n)} زمین</span>` +
      `<span class="so-desc">${escHtml(sz.desc)}</span>` +
    `</button>`;
  }).join('');
  const html =
    `<div class="confirm-art">${svgUse('reset')}</div>` +
    `<div class="modal-kicker">${svgUse('reset')} شروع تازه</div>` +
    `<h2 id="modalTitle">تپه‌سبز را از نو بسازیم؟</h2>` +
    `<p class="modal-lead">اگر بازی جدید را شروع کنی، شهر فعلی و پیشرفت اهدافت پاک می‌شود و یک شهرک تازه با نقشه‌ای نو در انتظارت خواهد بود. اول اندازه‌ی شهر را انتخاب کن:</p>` +
    `<div class="size-options" role="radiogroup" aria-label="اندازه‌ی شهر">${sizeBtns}</div>` +
    `<ul class="confirm-points">` +
      `<li>${svgUse('check')} سرمایه‌ی آغازین: ۱۴۵۰ سکه</li>` +
      `<li>${svgUse('check')} نقشه و رودخانه‌ی تازه</li>` +
      `<li>${svgUse('check')} اهداف از نو، برای ساختن شهر رؤیایی</li>` +
    `</ul>` +
    `<div class="modal-actions">` +
      `<button type="button" class="btn btn-danger" data-modal-action="confirm-new">${svgUse('reset')} شروع بازی جدید</button>` +
      `<button type="button" class="btn btn-soft" data-modal-close>انصراف</button>` +
    `</div>`;
  openModal(html);
}

/* ---------- پنجره‌ی جشن پایانی ---------- */
function openFinaleModal() {
  if (!state) return;
  const st = state.stats || computeStats();
  const built = state.grid.filter(t => t.b && !isRoadType(t.b.type)).length;
  const roads = state.grid.filter(t => t.b && isRoadType(t.b.type)).length;
  const stats = [
    ['روزهای شهرسازی', `${fa(state.day)} روز`],
    ['جمعیت', `${fa(state.pop)} نفر`],
    ['شادکامی', faPercent(st.happiness)],
    ['تراز روزانه', `${faSigned(st.net)} سکه`],
    ['ساختمان‌ها', `${fa(built)} بنا`],
    ['مسیرها', `${fa(roads)} کاشی`]
  ];
  const html =
    `<div class="confirm-art finale-art">${svgUse('trophy')}</div>` +
    `<div class="modal-kicker finale-kicker">${svgUse('spark')} شهر رؤیاها کامل شد!</div>` +
    `<h2 id="modalTitle">جشن بزرگ تپه‌سبز!</h2>` +
    `<p class="modal-lead">هر ${fa(MISSION_DEFS.length)} هدف دفتر اهداف را کامل کردی و تپه‌سبز را به شهری آباد، شاد و پررونق تبدیل کردی. آتش‌بازی به احترام تو در آسمان شهر روشن است!</p>` +
    `<div class="finale-stats">` + stats.map(([k, v]) =>
      `<div class="finale-stat"><span>${escHtml(k)}</span><strong>${escHtml(v)}</strong></div>`
    ).join('') + `</div>` +
    `<p class="modal-lead" style="margin-top:12px">حالا می‌توانی بی‌دغدغه شهرت را بزرگ‌تر کنی، محله‌های تازه بسازی و از تماشای زندگی در تپه‌سبز لذت ببری.</p>` +
    `<div class="modal-actions">` +
      `<button type="button" class="btn btn-primary" data-modal-close>${svgUse('spark')} ادامه‌ی جشن و شهرسازی</button>` +
    `</div>`;
  openModal(html);
}

/* ---------- به‌روزرسانی کلی ---------- */
function updateAllUI(force = false) {
  if (!state) return;
  const st = state.stats || computeStats();
  updateSoundUI();
  updateTopStats(st);
  updateDock();
  updateObjectives(force);
  updatePulse(st);
  updateInspector();
  updateCoach();
}
