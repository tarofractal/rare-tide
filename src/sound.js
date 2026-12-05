const settings = { volume: .28, highCut: 5100 };
const arpeggios = [
  [],
  [523, 659],
  [523, 659, 784, 1047],
  [392, 523, 659, 784, 1047, 1319],
  [523, 659, 784, 1047, 1319, 1568, 2093]
];
const passages = [
  [392, 523, 659], [392, 587, 784], [523, 659, 784], [392, 494, 587],
  [494, 587, 784, 988], [196, 294, 392, 587]
];

export class Sound {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
    this.air = null;
  }

  setEnabled(value) {
    this.enabled = value;
    if (this.master) {
      this.master.gain.setTargetAtTime(value ? settings.volume : 0, this.context.currentTime, .012);
    }
    if (value) this.unlock();
  }

  unlock() {
    if (!this.enabled) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!this.context) {
        this.context = new Audio();
        this.master = this.context.createGain();
        this.master.gain.value = settings.volume;
        const filter = this.context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = settings.highCut;
        const limiter = this.context.createDynamicsCompressor();
        limiter.threshold.value = -9;
        limiter.knee.value = 10;
        limiter.ratio.value = 8;
        limiter.attack.value = .003;
        limiter.release.value = .16;
        this.master.connect(filter).connect(limiter).connect(this.context.destination);
      }
      if (this.context.state !== 'running') this.context.resume().catch(() => {});
    } catch {
      this.context = null;
      this.air = null;
    }
  }

  tone(at, from, to, length, level, type = 'triangle') {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length * .65);
    gain.gain.setValueAtTime(.001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + Math.min(.013, length * .24));
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(at);
    oscillator.stop(at + length + .015);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  sweep(at, quality) {
    const audio = this.context;
    if (!this.air) {
      this.air = audio.createBuffer(1, Math.ceil(audio.sampleRate * 1.1), audio.sampleRate);
      const samples = this.air.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const volume = audio.createGain();
    const duration = .14 + quality * .045;
    source.buffer = this.air;
    filter.type = 'bandpass';
    filter.Q.value = 1.15;
    filter.frequency.setValueAtTime(2350, at);
    filter.frequency.exponentialRampToValueAtTime(530, at + duration * .87);
    volume.gain.setValueAtTime(.001, at);
    volume.gain.exponentialRampToValueAtTime(.10 + quality * .054, at + duration * .20);
    volume.gain.exponentialRampToValueAtTime(.001, at + duration);
    source.connect(filter).connect(volume).connect(this.master);
    source.start(at, 0, duration);
    source.onended = () => { source.disconnect(); filter.disconnect(); volume.disconnect(); };
  }

  play(kind, quality = 0, detail = 0) {
    if (!this.enabled || !this.context) return;
    const at = this.context.currentTime + .012;
    if (kind === 'danger') {
      const pitch = quality <= 3 ? 174 : 110;
      this.tone(at, pitch, pitch * .82, .12, .09, 'sine');
      this.tone(at + .15, pitch * .8, pitch * .7, .13, .065, 'sine');
    } else if (kind === 'wreck') {
      this.sweep(at, 4);
      this.tone(at, 155, 38, .55, .3, 'triangle');
      this.tone(at + .06, 390, 86, .27, .12, 'triangle');
      this.tone(at + .23, 92, 46, .38, .17, 'sine');
    } else if (kind === 'bite') {
      this.tone(at, quality ? 260 : 180, 120, .1 + quality * .015, .10 + quality * .04, 'sine');
      if (quality >= 2) this.tone(at + .034, 650, 470, .075, .094);
    } else if (kind === 'reel') {
      this.sweep(at, quality);
    } else if (kind === 'strain') {
      const pitch = 142 + detail * 22;
      this.tone(at, pitch, pitch * .68, .15, .09 + quality * .016, 'triangle');
      this.tone(at + .032, pitch * 2.3, pitch * 1.3, .088, .045);
    } else if (kind === 'breach') {
      this.sweep(at, quality + 1);
      this.tone(at, 111, 57, .28, .23 + quality * .037, 'sine');
      this.tone(at + .025, 370, 600, .14, .10, 'triangle');
    } else if (kind === 'junk') {
      // Inharmonic, hollow clank for the can. The boot lands with a duller knock.
      const boot = detail === 'old-boot';
      const pitch = boot ? 460 : 1260;
      this.tone(at, pitch, pitch * .88, .20, boot ? .23 : .185, boot ? 'triangle' : 'sine');
      this.tone(at + .02, pitch * 1.64, pitch * 1.48, .17, .079, 'sine');
      this.tone(at + .19, pitch * .83, pitch * .77, .29, .046, 'sine');
    } else if (kind === 'catch') {
      if (quality < 2) this.sweep(at, quality);
      arpeggios[quality].forEach((note, i) => {
        this.tone(at + .028 + i * .056, note, note * .998, .15 + quality * .04, .19 - i * .013);
        if (quality >= 3) this.tone(at + .035 + i * .056, note * 2, note * 1.997, .12, .035, 'sine');
      });
      if (quality === 4) {
        this.tone(at + .08, 130.81, 130.81, .50, .24, 'sine');
        [523.25, 659.25, 783.99].forEach(note => this.tone(at + .43, note, note, .72, .10, 'sine'));
      }
    } else if (kind === 'score') {
      const note = 784 * 2 ** (Math.floor(detail * 7) / 12);
      this.tone(at, note, note * 1.015, .045, .075 + quality * .008, 'sine');
    } else if (kind === 'settled') {
      this.tone(at, 1047, 1047, .17, .09, 'triangle');
      if (quality >= 2) this.tone(at + .015, 1568, 1568, .24, .07, 'sine');
    } else if (kind === 'wrong') {
      this.tone(at, 232, 145, .18, .37);
      this.tone(at + .06, 152, 121, .17, .15, 'sine');
    } else if (kind === 'upgrade') {
      if (quality === 5) {
        this.tone(at, 98, 76, .46, .22, 'triangle');
        this.tone(at + .29, 1047, 1047, .16, .071, 'sine');
      }
      passages[quality].forEach((frequency, i) => {
        this.tone(at + i * .08, frequency, frequency * .994, .31, .14);
      });
    } else if (kind === 'win') {
      [392, 494, 587, 784].forEach((frequency, i) => this.tone(at + i * .088, frequency, frequency * .996, .39, .21));
    } else {
      this.tone(at, 360, 326, .108, .21);
    }
  }
}
