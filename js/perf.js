'use strict';

/* ============================================================
   تشخیص دستگاه (گوشی/لمسی) و حالت بهینه‌سازی (روان‌سازی بازی)
   ============================================================ */
const PERF_KEY = 'shahr_saz_perf_tapehsabz_v1';

const Device = {
  isMobile: false,   // گوشی/تبلت لمسی → رابط موبایل + حالت بهینه‌ی پیش‌فرض
  isTouch: false,    // ورودی لمسی دارد
  isIOS: false,
  isAndroid: false,
  lowEnd: false      // سخت‌افزار ضعیف‌تر (تشخیص تقریبی)
};

const Perf = {
  lite: false,        // حالت بهینه روشن است؟
  auto: false,        // به‌صورت خودکار (تشخیص لگ) روشن شده
  userChoice: false,  // کاربر خودش دستی انتخاب کرده
  autoTried: false,
  frameAvg: 16.7,
  drawMs: 0,        // میانگین زمان رسم هر فریم (برای پایش)
  bakeMs: 0,        // زمان آخرین بافت‌گیری ایستا
  slowTime: 0,
  warmup: 0,

  /* ---------- تشخیص گوشی ---------- */
  detect() {
    const ua = navigator.userAgent || '';
    const touchPoints = navigator.maxTouchPoints || 0;
    const mq = (q) => {
      try { return typeof window.matchMedia === 'function' && window.matchMedia(q).matches; } catch (err) { return false; }
    };
    const uaPhone = /iPhone|iPod|Windows Phone|IEMobile|Opera Mini|BlackBerry/i.test(ua) ||
      (/Android/i.test(ua) && /Mobile/i.test(ua)) || /Mobi/i.test(ua);
    const uaTablet = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1);
    const coarse = mq('(pointer: coarse)');
    const noHover = mq('(hover: none)');
    const touch = ('ontouchstart' in window) || touchPoints > 0 || coarse || noHover;
    const scrW = (window.screen && window.screen.width) || 9999;
    const scrH = (window.screen && window.screen.height) || 9999;
    const shortSide = Math.min(scrW, scrH);

    Device.isTouch = touch;
    Device.isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1);
    Device.isAndroid = /Android/i.test(ua);
    // گوشی/تبلت: از روی UA، یا صفحه‌نمایش کوچک با ورودی لمسی (حتی وقتی UA تغییر کرده باشد)
    Device.isMobile = uaPhone || uaTablet || (coarse && touch && shortSide <= 1366 && (noHover || shortSide <= 820));
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 8;
    Device.lowEnd = Device.isMobile && (cores <= 4 || mem <= 4);

    const htmlCl = document.documentElement.classList;
    htmlCl.toggle('is-mobile', Device.isMobile);
    htmlCl.toggle('is-touch', Device.isTouch);
    if (document.body) {
      document.body.classList.toggle('is-mobile', Device.isMobile);
      document.body.classList.toggle('is-touch', Device.isTouch);
      document.body.dataset.device = Device.isMobile ? 'mobile' : (Device.isTouch ? 'touch' : 'desktop');
    }
  },

  /* ---------- راه‌اندازی اولیه (قبل از ساخت بوم) ---------- */
  init() {
    this.detect();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(PERF_KEY) || 'null'); } catch (err) { saved = null; }
    if (saved && saved.userChoice && typeof saved.lite === 'boolean') {
      this.lite = saved.lite;
      this.userChoice = true;
    } else {
      // پیش‌فرض: روی گوشی حالت بهینه روشن است تا بازی روان باشد
      this.lite = Device.isMobile;
    }
    this.auto = false;
    this.apply();
  },

  apply() {
    const htmlCl = document.documentElement.classList;
    htmlCl.toggle('perf-lite', this.lite);
    htmlCl.toggle('perf-high', !this.lite);
    if (document.body) {
      document.body.classList.toggle('perf-lite', this.lite);
      document.body.classList.toggle('perf-high', !this.lite);
    }
    // اگر رندرر آماده است، رزولوشن بوم را همین حالا به‌روز کن
    if (typeof View !== 'undefined' && View.initialized) {
      resizeCanvas();
      if (typeof state !== 'undefined' && state) clampCamera();
    }
    if (typeof UI !== 'undefined' && UI.dom && UI.dom.perfBtn && typeof updatePerfUI === 'function') updatePerfUI();
  },

  persist() {
    try {
      localStorage.setItem(PERF_KEY, JSON.stringify({ lite: this.lite, userChoice: true }));
    } catch (err) { /* ignore */ }
  },

  setLite(on, opts = {}) {
    const next = !!on;
    const changed = next !== this.lite;
    this.lite = next;
    if (opts.user) {
      this.userChoice = true;
      this.auto = false;
      this.persist();
    } else {
      this.auto = true;
    }
    this.apply();
    return changed;
  },

  toggle() {
    this.setLite(!this.lite, { user: true });
    return this.lite;
  },

  /* ---------- پایش لگ: اگر بازی روی حالت کامل کند بود، خودکار بهینه کن ---------- */
  noteFrame(ms) {
    if (!(ms > 0) || ms > 240) return; // جهش‌های غیرعادی (تب پنهان، اسکرین‌شات و…) نادیده گرفته می‌شوند
    this.warmup += ms;
    this.frameAvg = this.frameAvg * 0.94 + ms * 0.06;
    if (this.lite || this.userChoice || this.autoTried) return;
    if (this.warmup < 3000) return;
    if (document.visibilityState && document.visibilityState !== 'visible') { this.slowTime = 0; return; }
    if (this.frameAvg > 27) {
      this.slowTime += ms;
      if (this.slowTime > 1800) {
        this.autoTried = true;
        this.setLite(true, { auto: true });
        if (typeof toast === 'function') {
          toast('بازی روی حالت کامل کند بود؛ حالت بهینه خودکار روشن شد.', 'info', 'gauge', 4200);
        }
      }
    } else {
      this.slowTime = Math.max(0, this.slowTime - ms * 0.5);
    }
  }
};

Perf.init();
