// audio.js — synthesized sound for Kartu Penjaga Rimba.
// One job: WebAudio bleeps, no audio files. Every effect is an oscillator
// (or a short noise burst) through a gain envelope. M toggles mute.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** A tone that slides from `from` to `to` Hz over `dur` seconds. */
  tone(from, to, dur, type = 'sine', vol = 0.12, when = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** Short filtered noise burst (a whoosh / thud). */
  noise(dur, vol = 0.1, freq = 800) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  play() { this.ensure(); this.tone(520, 880, 0.09, 'triangle', 0.1); this.noise(0.08, 0.05, 2400); }
  kill() { this.ensure(); this.tone(220, 55, 0.25, 'sawtooth', 0.12); this.noise(0.15, 0.08, 500); }
  enemy() { this.ensure(); this.tone(160, 90, 0.18, 'square', 0.06); }
  deny() { this.ensure(); this.tone(140, 110, 0.12, 'square', 0.08); }
  endTurn() { this.ensure(); this.tone(330, 220, 0.12, 'triangle', 0.08); }
  heal() { this.ensure(); this.tone(660, 990, 0.18, 'sine', 0.09); this.tone(990, 1320, 0.22, 'sine', 0.07, 0.12); }
  reward() { this.ensure(); this.tone(523, 523, 0.1, 'triangle', 0.1); this.tone(659, 659, 0.1, 'triangle', 0.1, 0.09); this.tone(784, 784, 0.16, 'triangle', 0.1, 0.18); }
  rest() { this.ensure(); this.tone(392, 330, 0.4, 'sine', 0.07); this.tone(330, 262, 0.5, 'sine', 0.06, 0.2); }
  battle() { this.ensure(); this.tone(98, 196, 0.3, 'sawtooth', 0.08); this.noise(0.2, 0.06, 900); }
  start() { this.ensure(); this.tone(262, 392, 0.15, 'triangle', 0.1); this.tone(392, 523, 0.15, 'triangle', 0.1, 0.12); }
  victory() {
    this.ensure();
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.11, i * 0.13));
  }
  defeat() { this.ensure(); this.tone(220, 55, 0.9, 'sawtooth', 0.1); this.tone(110, 40, 1.1, 'sine', 0.09, 0.1); }
}
