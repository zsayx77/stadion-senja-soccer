// Every sound is synthesised with WebAudio — no audio files, no network.
// One job: whistle, kick, bounce, cheer and UI blips.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, filterFreq, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
    source.stop(t0 + seconds);
  }

  kick() { this.tone(170, 55, 0.09, 'sine', 0.7); this.noise(0.05, 900, 0.25); }
  pass() { this.tone(220, 90, 0.06, 'sine', 0.4); }
  bounce() { this.tone(300, 140, 0.05, 'triangle', 0.18); }
  click() { this.tone(660, 660, 0.05, 'square', 0.12); }
  whistleBlast() {
    this.tone(2350, 2250, 0.35, 'square', 0.16);
    this.tone(2350, 2250, 0.35, 'square', 0.16, 0.4);
  }
  whistleLong() {
    this.tone(2350, 2250, 0.9, 'square', 0.16);
    this.tone(2350, 2250, 0.5, 'square', 0.16, 1.0);
    this.tone(2350, 2250, 0.9, 'square', 0.16, 1.6);
  }
  cheer() {
    this.noise(1.6, 1100, 0.5);
    this.noise(1.1, 1800, 0.3, 0.15);
    this.tone(520, 780, 0.5, 'triangle', 0.1, 0.1);
  }
}
