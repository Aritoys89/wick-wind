// audio.js — every sound is synthesized with WebAudio at play time; the
// game ships no audio assets. The context is created lazily on the first
// user gesture, as browser autoplay rules require, and M mutes.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  /** Call from any click/key handler; safe to call every time. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 1;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freqFrom, freqTo, seconds, type = 'sine', gainPeak = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, filterFreq, gainPeak = 0.2, type = 'lowpass', when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + seconds * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + seconds + 0.05);
  }

  ember(combo) {
    const lift = Math.min(combo, 2) * 90;
    this.tone(660 + lift, 990 + lift, 0.14, 'sine', 0.14);
    this.tone(1320 + lift, 1760 + lift, 0.1, 'triangle', 0.05, 0.03);
  }

  closeCall() {
    this.tone(1180, 1420, 0.08, 'triangle', 0.06);
  }

  rainHit() {
    this.noise(0.28, 900, 0.28);
    this.tone(300, 90, 0.3, 'sawtooth', 0.1);
  }

  gust() {
    this.noise(2.1, 480, 0.16, 'bandpass');
  }

  moth() {
    this.tone(880, 880, 0.09, 'square', 0.05);
    this.tone(1174, 1174, 0.09, 'square', 0.05, 0.1);
    this.tone(1568, 1568, 0.16, 'square', 0.05, 0.2);
  }

  waveHorn() {
    this.tone(523, 523, 0.12, 'triangle', 0.1);
    this.tone(784, 784, 0.2, 'triangle', 0.1, 0.1);
  }

  wickLost() {
    this.tone(420, 60, 0.7, 'sine', 0.22);
    this.noise(0.5, 500, 0.12);
  }

  relight() {
    this.noise(0.12, 2400, 0.1, 'highpass');
    this.tone(392, 784, 0.22, 'triangle', 0.12, 0.05);
  }
}
