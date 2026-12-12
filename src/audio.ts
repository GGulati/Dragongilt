// Synthesize surf, a brass bell and wing-like low gusts after a user gesture.
export class Sound {
  private ctx?: AudioContext;
  private master?: GainNode;
  private source(
    hz: number,
    amp: number,
    time: number,
    decay: number,
    pan: number,
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    osc.frequency.value = hz;
    stereo.pan.value = pan;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.00001, time + decay);
    osc.connect(gain).connect(stereo).connect(this.master!);
    osc.start(time);
    osc.stop(time + decay);
  }
  bell(deep = false) {
    if (!this.ctx) return;
    for (const [i, freq] of [1, 2.01, 2.99, 4.17].entries())
      this.source(
        (deep ? 146 : 440) * freq,
        0.055 / (i + 1),
        this.ctx.currentTime,
        deep ? 4 : 1,
        deep ? -0.55 : 0.25,
      );
  }
  toggle(on: boolean) {
    if (on && this.ctx?.state === "running") return;
    if (on && !this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
      const wave = buffer.getChannelData(0);
      for (let i = 0; i < wave.length; i++)
        wave[i] = (Math.random() - 0.5) * 0.72;
      const wind = ctx.createBufferSource();
      wind.buffer = buffer;
      wind.loop = true;
      const low = ctx.createBiquadFilter();
      low.frequency.value = 460;
      const swell = ctx.createOscillator(),
        depth = ctx.createGain();
      swell.frequency.value = 0.13;
      depth.gain.value = 265;
      swell.connect(depth).connect(low.frequency);
      swell.start();
      wind.connect(low).connect(this.master);
      wind.start();
    }
    if (on) {
      void this.ctx?.resume();
      this.bell(true);
    } else void this.ctx?.suspend();
  }
}
