'use strict';

/* ============================================================
   صداهای بازی — کاملاً روی‌خط با Web Audio ساخته می‌شوند
   ============================================================ */
const Sound = (() => {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
      } catch (err) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function getNoise() {
    if (!ctx) return null;
    if (!noiseBuffer) {
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, vol = 0.15, freq = 900, delay = 0, q = 0.8) {
    const c = ensure();
    if (!c) return;
    const buf = getNoise();
    if (!buf) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  function play(name) {
    if (!enabled) return;
    switch (name) {
      case 'click':
        tone(540, 0.06, 'sine', 0.16);
        tone(810, 0.05, 'sine', 0.07, 0.03);
        break;
      case 'select':
        tone(430, 0.08, 'triangle', 0.14, 0, 560);
        break;
      case 'road':
        noise(0.055, 0.07, 1100);
        tone(150, 0.06, 'triangle', 0.12, 0, 120);
        break;
      case 'place':
        tone(330, 0.12, 'triangle', 0.2, 0, 470);
        tone(700, 0.16, 'sine', 0.1, 0.045);
        noise(0.08, 0.05, 1500, 0.01);
        break;
      case 'upgrade':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.2, 'triangle', 0.13, i * 0.075));
        break;
      case 'coin':
        tone(988, 0.08, 'sine', 0.13);
        tone(1318, 0.17, 'sine', 0.11, 0.06);
        break;
      case 'mission':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          tone(f, 0.28, 'triangle', 0.15, i * 0.085);
          tone(f * 2, 0.2, 'sine', 0.045, i * 0.085);
        });
        break;
      case 'firework':
        noise(0.42, 0.13, 560, 0, 0.5);
        tone(130, 0.3, 'sine', 0.09, 0, 48);
        noise(0.3, 0.08, 900, 0.34, 0.6);
        tone(720, 0.16, 'triangle', 0.05, 0.05, 980);
        break;
      case 'error':
        tone(180, 0.11, 'sawtooth', 0.07, 0, 145);
        tone(140, 0.16, 'triangle', 0.13, 0.09, 105);
        break;
      case 'demolish':
        noise(0.26, 0.22, 480, 0, 0.6);
        tone(95, 0.22, 'triangle', 0.18, 0, 55);
        break;
      case 'day':
        tone(440, 0.18, 'sine', 0.07);
        tone(660, 0.22, 'sine', 0.06, 0.09);
        break;
      case 'speed':
        tone(620, 0.05, 'sine', 0.09);
        break;
      default:
        break;
    }
  }

  return {
    setEnabled(v) { enabled = !!v; if (enabled) ensure(); },
    isEnabled() { return enabled; },
    unlock() { ensure(); },
    play
  };
})();
