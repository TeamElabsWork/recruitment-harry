/**
 * Procedural sound design for the chamber.
 *
 * Every sound is synthesised in real time with the Web Audio API, so there
 * are no audio files to license and nothing downloads until the visitor
 * turns sound on. The engine stays silent and allocates nothing until
 * `enable()` is called from a user gesture.
 */

export type SfxName =
  | "wand"
  | "click"
  | "gate"
  | "unlock"
  | "parchment"
  | "page"
  | "footstep"
  | "reveal"
  | "seal"
  | "hover";

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private ambienceNodes: AudioScheduledSourceNode[] = [];
  private crackleTimer: number | null = null;
  private levels = { ambience: 0.6, effects: 0.8 };
  enabled = false;

  private ensure() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    // Gentle glue so stacked effects never clip.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.ambienceBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.ambienceBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.applyLevels();

    const len = ctx.sampleRate * 3;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  setLevels(ambience: number, effects: number) {
    this.levels = { ambience, effects };
    this.applyLevels();
  }

  private applyLevels() {
    if (!this.ctx || !this.ambienceBus || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    this.ambienceBus.gain.setTargetAtTime(this.levels.ambience * 0.9, t, 0.2);
    this.sfxBus.gain.setTargetAtTime(this.levels.effects, t, 0.05);
  }

  async enable() {
    const ctx = this.ensure();
    if (ctx.state === "suspended") await ctx.resume();
    this.enabled = true;
    this.master!.gain.setTargetAtTime(0.9, ctx.currentTime, 0.6);
    this.startAmbience();
  }

  disable() {
    if (!this.ctx || !this.master) return;
    this.enabled = false;
    const ctx = this.ctx;
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    window.setTimeout(() => {
      if (!this.enabled) {
        this.stopAmbience();
        void ctx.suspend();
      }
    }, 1200);
  }

  private noiseSource(loop = false) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.loop = loop;
    return src;
  }

  private startAmbience() {
    if (this.ambienceNodes.length || !this.ctx) return;
    const ctx = this.ctx;
    const bus = this.ambienceBus!;

    // Deep stone drone: two detuned low voices through a dark filter.
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.05;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 260;
    droneFilter.connect(droneGain).connect(bus);
    for (const [f, type] of [
      [55, "sine"],
      [82.6, "triangle"],
      [110.4, "sine"],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = Math.random() * 8 - 4;
      o.connect(droneFilter);
      o.start();
      this.ambienceNodes.push(o);
    }
    const droneLfo = ctx.createOscillator();
    const droneLfoGain = ctx.createGain();
    droneLfo.frequency.value = 0.05;
    droneLfoGain.gain.value = 0.025;
    droneLfo.connect(droneLfoGain).connect(droneGain.gain);
    droneLfo.start();
    this.ambienceNodes.push(droneLfo);

    // Wind moving through the arches: band-passed noise with a drifting centre.
    const wind = this.noiseSource(true);
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 480;
    windFilter.Q.value = 0.9;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.045;
    wind.connect(windFilter).connect(windGain).connect(bus);
    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.frequency.value = 0.07;
    windLfoGain.gain.value = 260;
    windLfo.connect(windLfoGain).connect(windFilter.frequency);
    wind.start();
    windLfo.start();
    this.ambienceNodes.push(wind, windLfo);

    // Candle crackle: sparse, tiny, randomised clicks.
    const crackle = () => {
      if (!this.ctx || !this.enabled) return;
      const t = this.ctx.currentTime;
      const src = this.noiseSource();
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 2400 + Math.random() * 3000;
      const g = this.ctx.createGain();
      const peak = 0.012 + Math.random() * 0.03;
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02 + Math.random() * 0.04);
      src.connect(hp).connect(g).connect(bus);
      src.start(t, Math.random() * 2, 0.08);
      this.crackleTimer = window.setTimeout(crackle, 80 + Math.random() * (Math.random() < 0.2 ? 900 : 260));
    };
    crackle();
  }

  private stopAmbience() {
    for (const n of this.ambienceNodes) {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    }
    this.ambienceNodes = [];
    if (this.crackleTimer) window.clearTimeout(this.crackleTimer);
    this.crackleTimer = null;
  }

  /** Short envelope helper. */
  private env(g: GainNode, t: number, attack: number, peak: number, decay: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  private tone(freq: number, t: number, opts: { type?: OscillatorType; attack?: number; peak?: number; decay?: number; to?: number }) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = opts.type ?? "sine";
    o.frequency.setValueAtTime(freq, t);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + (opts.attack ?? 0.01) + (opts.decay ?? 0.4));
    const g = ctx.createGain();
    this.env(g, t, opts.attack ?? 0.01, opts.peak ?? 0.1, opts.decay ?? 0.4);
    o.connect(g).connect(this.sfxBus!);
    o.start(t);
    o.stop(t + (opts.attack ?? 0.01) + (opts.decay ?? 0.4) + 0.05);
  }

  private burst(t: number, opts: { type: BiquadFilterType; freq: number; to?: number; q?: number; attack: number; peak: number; decay: number }) {
    const ctx = this.ctx!;
    const src = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = opts.type;
    f.frequency.setValueAtTime(opts.freq, t);
    if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, t + opts.attack + opts.decay);
    f.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    this.env(g, t, opts.attack, opts.peak, opts.decay);
    src.connect(f).connect(g).connect(this.sfxBus!);
    src.start(t, Math.random() * 1.5, opts.attack + opts.decay + 0.1);
  }

  /** Inharmonic metallic strike, the "clank" of old iron. */
  private clank(t: number, base: number, peak = 0.08) {
    for (const ratio of [1, 2.76, 5.4, 8.93]) {
      this.tone(base * ratio, t, { type: "sine", attack: 0.002, peak: peak / ratio, decay: 0.9 / Math.sqrt(ratio) });
    }
    this.burst(t, { type: "bandpass", freq: base * 6, q: 2, attack: 0.001, peak: peak * 0.6, decay: 0.05 });
  }

  play(name: SfxName) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    switch (name) {
      case "hover":
        this.tone(1760, t, { attack: 0.005, peak: 0.012, decay: 0.18 });
        break;
      case "click":
        this.tone(1320, t, { attack: 0.003, peak: 0.03, decay: 0.12, to: 1980 });
        break;
      case "wand":
        this.tone(660, t, { type: "triangle", attack: 0.02, peak: 0.05, decay: 0.7, to: 1760 });
        for (let i = 0; i < 6; i++) this.tone(2400 + Math.random() * 2600, t + i * 0.045, { attack: 0.004, peak: 0.018, decay: 0.3 });
        this.burst(t, { type: "highpass", freq: 5000, attack: 0.05, peak: 0.02, decay: 0.6 });
        break;
      case "unlock":
        this.clank(t, 190, 0.07);
        this.clank(t + 0.18, 240, 0.05);
        break;
      case "gate": {
        // Long grinding rumble, ratchet clicks and heavy settling clanks.
        this.burst(t, { type: "lowpass", freq: 90, to: 160, attack: 1.2, peak: 0.22, decay: 5.5 });
        const ctx = this.ctx;
        const grind = ctx.createOscillator();
        grind.type = "sawtooth";
        grind.frequency.setValueAtTime(38, t);
        grind.frequency.linearRampToValueAtTime(52, t + 4);
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 220;
        bp.Q.value = 3;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.04, t + 0.8);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
        grind.connect(bp).connect(g).connect(this.sfxBus!);
        grind.start(t);
        grind.stop(t + 5.2);
        for (let i = 0; i < 14; i++) this.clank(t + 0.4 + i * 0.22 + Math.random() * 0.05, 300 + Math.random() * 80, 0.02);
        this.clank(t + 3.9, 120, 0.12);
        this.clank(t + 4.4, 96, 0.1);
        break;
      }
      case "parchment":
        for (let i = 0; i < 9; i++) {
          this.burst(t + i * 0.09 + Math.random() * 0.05, { type: "bandpass", freq: 1400 + Math.random() * 1800, q: 0.8, attack: 0.01, peak: 0.05, decay: 0.12 });
        }
        break;
      case "page":
        this.burst(t, { type: "highpass", freq: 800, to: 4200, attack: 0.08, peak: 0.07, decay: 0.32 });
        break;
      case "footstep":
        this.burst(t, { type: "lowpass", freq: 420, attack: 0.005, peak: 0.08, decay: 0.12 });
        break;
      case "reveal":
        for (const [i, f] of [220, 330, 440, 554.4, 660].entries()) {
          this.tone(f, t + i * 0.06, { type: "sine", attack: 0.4, peak: 0.028, decay: 2.2 });
        }
        this.burst(t, { type: "highpass", freq: 6000, attack: 0.3, peak: 0.015, decay: 1.6 });
        break;
      case "seal":
        this.burst(t, { type: "lowpass", freq: 200, attack: 0.005, peak: 0.18, decay: 0.25 });
        this.burst(t + 0.05, { type: "highpass", freq: 3000, attack: 0.02, peak: 0.03, decay: 0.8 });
        break;
    }
  }
}

export const audio = typeof window === "undefined" ? (null as unknown as AudioEngine) : new AudioEngine();

export function sfx(name: SfxName) {
  audio?.play(name);
}
