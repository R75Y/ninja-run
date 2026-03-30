// ── Procedural Web Audio sound effects (no extra files needed) ────────────────
class AudioManager {
  constructor() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch(e) { this.ctx = null; }
  }

  _resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, duration, type = 'square', vol = 0.25, freqEnd = null) {
    if (!this.ctx) return;
    this._resume();
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, this.ctx.currentTime + duration);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  _delay(fn, ms) { setTimeout(fn, ms); }

  slash() {
    this._tone(900, 0.07, 'sawtooth', 0.18, 300);
    this._delay(() => this._tone(400, 0.06, 'square', 0.1), 60);
  }

  hit() {
    this._tone(200, 0.1, 'sawtooth', 0.3, 80);
  }

  guardDeath() {
    this._tone(350, 0.08, 'square', 0.25, 80);
    this._delay(() => this._tone(120, 0.25, 'sawtooth', 0.2, 50), 80);
  }

  playerHit() {
    this._tone(160, 0.18, 'sawtooth', 0.35, 60);
    this.ctx && this._delay(() => this._tone(80, 0.12, 'square', 0.2), 60);
  }

  keyPickup() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this._delay(() => this._tone(f, 0.14, 'sine', 0.28), i * 75));
  }

  floorCleared() {
    [392, 523, 659, 784, 1047].forEach((f, i) =>
      this._delay(() => this._tone(f, 0.18, 'sine', 0.3), i * 90));
  }

  alert() {
    this._tone(880,  0.09, 'square', 0.2);
    this._delay(() => this._tone(1100, 0.09, 'square', 0.2), 110);
  }

  vaultOpen() {
    [261, 329, 392, 523, 659, 784].forEach((f, i) =>
      this._delay(() => this._tone(f, 0.2, 'sine', 0.35), i * 70));
  }

  step() {
    this._tone(80 + Math.random() * 20, 0.04, 'square', 0.04);
  }
}

window.sfx = new AudioManager();
