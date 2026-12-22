export type Cue =
  "buy" | "sell" | "tick" | "depart" | "open" | "work" | "stamp";
export class Sound {
  private ctx?: AudioContext;
  private master?: GainNode;
  private lastTick = -1;
  private breeze?: AudioBufferSourceNode;
  private rainfall?: GainNode;
  private intensity = 0;

  // Reuse the wind noise above the treetops, opening a separate, higher
  // band for rain on tiles. Only the city scene requests this layer.
  shower(amount: number) {
    const ctx = this.ctx;
    if (!ctx || !this.breeze || amount === this.intensity) return;
    if (!this.rainfall) {
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 3200;
      band.Q.value = 0.64;
      this.rainfall = ctx.createGain();
      this.rainfall.gain.value = 0;
      this.breeze.connect(band).connect(this.rainfall).connect(this.master!);
    }
    this.intensity = amount;
    this.rainfall.gain.setTargetAtTime(amount * 0.33, ctx.currentTime, 0.26);
  }

  private tone(hz: number, amp: number, delay: number, decay: number, pan = 0) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    const time = ctx.currentTime + delay;
    osc.frequency.value = hz;
    stereo.pan.value = pan;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.00001, time + decay);
    osc.connect(gain).connect(stereo).connect(this.master!);
    osc.start(time);
    osc.stop(time + decay);
  }
  play(cue: Cue) {
    if (!this.ctx) return;
    if (cue === "buy" || cue === "sell") {
      const notes = cue === "buy" ? [1175, 880] : [880, 1175, 1760];
      notes.forEach((f, i) => {
        this.tone(f, 0.086, i * 0.072, 0.34, i * 0.26 - 0.26);
        this.tone(f * 2.53, 0.028, i * 0.072, 0.135, i * 0.26 - 0.26);
        this.tone(184, 0.075, i * 0.072, 0.07);
      });
    } else if (cue === "stamp") {
      // The die striking the desk, followed by a short brass ring.
      this.tone(132, 0.16, 0, 0.16);
      this.tone(254, 0.09, 0, 0.09);
      this.tone(1230, 0.045, 0.002, 0.05);
      this.tone(1850, 0.018, 0.008, 0.17);
    } else if (cue === "depart") {
      for (const [i, f] of [146, 293, 439, 609].entries())
        this.tone(f, 0.09 / (i + 1), 0, 3, -0.35);
      this.tone(220, 0.04, 0.17, 1.8, 0.35);
    } else if (cue === "tick") {
      if (this.ctx.currentTime - this.lastTick < 0.045) return;
      this.lastTick = this.ctx.currentTime;
      this.tone(610, 0.04, 0, 0.06);
    } else {
      this.tone(290, 0.06, 0, 0.12);
      this.tone(cue === "work" ? 590 : 435, 0.045, 0.04, 0.14);
    }
  }
  toggle(on: boolean) {
    if (!on) {
      void this.ctx?.suspend();
      return;
    }
    if (this.ctx?.state === "running" || !window.AudioContext) return;
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
      const wave = buffer.getChannelData(0);
      for (let i = 0; i < wave.length; i++)
        wave[i] = (Math.random() - 0.5) * 0.32;
      const wind = ctx.createBufferSource();
      this.breeze = wind;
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
    void this.ctx.resume();
  }
}
