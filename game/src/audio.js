// Tiny synthesized sound effects. No audio files: every blip is an
// oscillator shaped by a gain envelope, built lazily on the first user
// gesture so browsers that need one never complain.

var Lumen = window.Lumen || (window.Lumen = {});

Lumen.SoundSynth = class SoundSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      return true;
    } catch (e) {
      return false;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.16;
  }

  tone(freq, dur, type, slideTo, delay) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(1, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  collect(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    this.tone(base, 0.09, 'sine', base * 1.5);
  }

  golden() {
    this.tone(880, 0.12, 'triangle', 1320);
    this.tone(1320, 0.16, 'triangle', 1760, 0.07);
  }

  hit() {
    this.tone(160, 0.28, 'sawtooth', 55);
    this.tone(90, 0.22, 'square', 40, 0.02);
  }

  waveClear() {
    this.tone(523, 0.1, 'triangle');
    this.tone(659, 0.1, 'triangle', null, 0.09);
    this.tone(784, 0.18, 'triangle', null, 0.18);
  }

  gameOver() {
    this.tone(392, 0.22, 'triangle', 330);
    this.tone(311, 0.22, 'triangle', 262, 0.2);
    this.tone(233, 0.4, 'triangle', 175, 0.4);
  }

  click() {
    this.tone(700, 0.05, 'square', 900);
  }
};
