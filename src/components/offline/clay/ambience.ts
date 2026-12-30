// Faint, synthesised city ambience for the open window: a steady traffic wash with passing cars, now and then a horn or a
// far-off siren, and a bird by day or crickets by night. Everything is generated with Web Audio (nothing is downloaded),
// and nothing plays until the visitor turns the sound on.

export type Ambience = {
  setOn: (on: boolean) => void;
  setNight: (night: boolean) => void;
  dispose: () => void;
};

export function createAmbience(): Ambience {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let birdGain: GainNode | null = null;
  let cricketGain: GainNode | null = null;
  let cityBus: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let on = false;
  let night = false;
  const timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {};
  let suspendTimer: ReturnType<typeof setTimeout> | undefined;

  // pink-ish noise (Paul Kellet's filter) that loops seamlessly: the tail is cross-faded into the head, so there is no click or dip
  const makeNoise = (c: AudioContext) => {
    const L = Math.floor(c.sampleRate * 12);
    const X = Math.floor(c.sampleRate * 1.5);
    const raw = new Float32Array(L + X);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    const buf = c.createBuffer(1, L, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < L; i++) d[i] = raw[i];
    for (let i = 0; i < X; i++) {
      const a = (i / X) * Math.PI * 0.5;
      d[i] = raw[i] * Math.sin(a) + raw[L + i] * Math.cos(a);
    }
    return buf;
  };

  const build = () => {
    const c = new AudioContext();
    ctx = c;
    master = c.createGain();
    master.gain.value = 0;
    master.connect(c.destination);
    noiseBuf = makeNoise(c);

    cityBus = c.createGain();
    cityBus.gain.value = 1;
    cityBus.connect(master);

    // two noise sources at different points in the loop so the wash never repeats in step
    const mkSrc = (offset: number) => {
      const s = c.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      s.start(0, offset);
      return s;
    };
    const a = mkSrc(0);
    const b = mkSrc(5.3);

    // the avenue: a low, constant rumble
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 380;
    const lowG = c.createGain();
    lowG.gain.value = 0.1;
    a.connect(low).connect(lowG).connect(cityBus);

    // the body of the traffic, swelling slowly
    const mid = c.createBiquadFilter();
    mid.type = "bandpass";
    mid.frequency.value = 650;
    mid.Q.value = 0.5;
    const midG = c.createGain();
    midG.gain.value = 0.03;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoG = c.createGain();
    lfoG.gain.value = 0.018;
    lfo.connect(lfoG).connect(midG.gain);
    lfo.start();
    b.connect(mid).connect(midG).connect(cityBus);

    // a thin, airy layer of far-off city hiss
    const hi = c.createBiquadFilter();
    hi.type = "bandpass";
    hi.frequency.value = 2400;
    hi.Q.value = 0.4;
    const hiG = c.createGain();
    hiG.gain.value = 0.006;
    b.connect(hi).connect(hiG).connect(cityBus);

    birdGain = c.createGain();
    birdGain.gain.value = 1;
    birdGain.connect(master);
    cricketGain = c.createGain();
    cricketGain.gain.value = 0;
    cricketGain.connect(master);
  };

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  // ---- one-off city sounds
  const carPass = () => {
    if (!ctx || !cityBus || !noiseBuf) return;
    const t = ctx.currentTime + 0.05;
    const dur = rnd(3.5, 6);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.1;
    const up = Math.random() < 0.5;
    f.frequency.setValueAtTime(up ? 260 : 700, t);
    f.frequency.linearRampToValueAtTime(up ? 700 : 260, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(rnd(0.05, 0.1), t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(cityBus);
    s.start(t, rnd(0, 8));
    s.stop(t + dur + 0.1);
  };

  const honk = () => {
    if (!ctx || !cityBus) return;
    const t = ctx.currentTime + 0.05;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.value = 0;
    lp.connect(g).connect(cityBus);
    const n = Math.random() < 0.4 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const st = t + k * 0.42;
      for (const fq of [392, 494]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = fq * rnd(0.97, 1.03);
        o.connect(lp);
        o.start(st);
        o.stop(st + 0.3);
      }
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.012, st + 0.03);
      g.gain.setValueAtTime(0.012, st + 0.22);
      g.gain.linearRampToValueAtTime(0.0001, st + 0.28);
    }
  };

  const siren = () => {
    if (!ctx || !cityBus) return;
    const t = ctx.currentTime + 0.05;
    const dur = rnd(7, 11);
    const o = ctx.createOscillator();
    o.type = "triangle";
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.007, t + dur * 0.45);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.frequency.setValueAtTime(780, t);
    for (let k = 0; k * 1.6 < dur; k++) {
      o.frequency.linearRampToValueAtTime(k % 2 ? 780 : 1120, t + (k + 1) * 0.8);
    }
    o.connect(lp).connect(g).connect(cityBus);
    o.start(t);
    o.stop(t + dur + 0.1);
  };

  // ---- birds and crickets
  const chirp = (when: number, f0: number, f1: number, dur: number, vol: number) => {
    if (!ctx || !birdGain) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, when);
    o.frequency.exponentialRampToValueAtTime(f1, when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g).connect(birdGain);
    o.start(when);
    o.stop(when + dur + 0.02);
  };

  const cricket = (when: number) => {
    if (!ctx || !cricketGain) return;
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 4300 + Math.random() * 120;
      const t = when + i * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.02);
      g.gain.linearRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g).connect(cricketGain);
      o.start(t);
      o.stop(t + 0.08);
    }
  };

  const every = (name: string, min: number, max: number, fn: () => void, first = min) => {
    const run = () => {
      if (!on) return;
      fn();
      timers[name] = setTimeout(run, rnd(min, max) * 1000);
    };
    clearTimeout(timers[name]);
    timers[name] = setTimeout(run, first * 1000);
  };

  const wildlife = () => {
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;
    if (!night) {
      const base = rnd(2400, 4000);
      const notes = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < notes; i++) {
        const up = Math.random() < 0.6;
        chirp(now + i * rnd(0.11, 0.16), base * (up ? 0.85 : 1.1), base * (up ? 1.15 : 0.9), rnd(0.07, 0.11), 0.05);
      }
    } else {
      cricket(now);
    }
  };

  const applyNight = () => {
    if (!ctx || !birdGain || !cricketGain) return;
    birdGain.gain.setTargetAtTime(night ? 0 : 1, ctx.currentTime, 0.6);
    cricketGain.gain.setTargetAtTime(night ? 0.09 : 0, ctx.currentTime, 0.6);
  };

  const stopTimers = () => {
    for (const k of Object.keys(timers)) clearTimeout(timers[k]);
  };

  return {
    setOn(next) {
      on = next;
      stopTimers();
      clearTimeout(suspendTimer);
      if (next) {
        if (!ctx) build();
        const c = ctx!;
        void c.resume();
        applyNight();
        master!.gain.cancelScheduledValues(c.currentTime);
        master!.gain.setTargetAtTime(0.6, c.currentTime, 0.9);
        every("wild", 3.5, 10, wildlife, 1.2);
        every("car", 5, 12, carPass, 2);
        every("honk", 18, 45, honk, 9);
        every("siren", 55, 110, siren, 30);
      } else if (ctx && master) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
        suspendTimer = setTimeout(() => void ctx?.suspend(), 1800);
      }
    },
    setNight(n) {
      night = n;
      applyNight();
    },
    dispose() {
      on = false;
      stopTimers();
      clearTimeout(suspendTimer);
      void ctx?.close();
      ctx = null;
    },
  };
}
