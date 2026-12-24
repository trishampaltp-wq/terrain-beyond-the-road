import type { Drive } from "./drive.ts";
import idle from "../assets/idle.mp3?inline";
import load from "../assets/load.mp3?inline";
export class Engine {
  ctx?: AudioContext;
  filter?: BiquadFilterNode;
  master?: GainNode;
  layers: { source: AudioBufferSourceNode; gain: GainNode }[] = [];
  gear = 1;
  volume = 0.65;
  muted = false;
  async start() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") await this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    const limiter = ctx.createDynamicsCompressor();
    this.filter.connect(this.master).connect(limiter).connect(ctx.destination);
    await ctx.resume();
    const buffers = await Promise.all(
      [idle, load].map(async (url) =>
        ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()),
      ),
    );
    for (const buffer of buffers) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(this.filter);
      source.start();
      this.layers.push({ source, gain });
    }
  }
  quiet() {
    if (this.master && this.ctx)
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.025);
  }
  update(d: Drive, inside: boolean) {
    if (!this.ctx || this.layers.length !== 2) return;
    const now = this.ctx.currentTime;
    const rpm = d.rpm,
      load = d.throttle,
      blend = Math.min(1, Math.max(0, (rpm - 900) / 1250));
    const shift = this.gear !== d.gear;
    this.gear = d.gear;
    const [base, power] = this.layers;
    base.source.playbackRate.setTargetAtTime(
      Math.min(1.94, rpm / 850),
      now,
      0.093,
    );
    power.source.playbackRate.setTargetAtTime(
      Math.max(0.55, rpm / 2400),
      now,
      0.105,
    );
    base.gain.gain.setTargetAtTime(0.95 - 0.79 * blend, now, 0.08);
    power.gain.gain.setTargetAtTime(
      0.045 + blend * 0.45 + load * 0.61,
      now,
      0.062,
    );
    this.filter!.frequency.setTargetAtTime(
      (inside ? 950 : 4000) * (1 + load * 0.84),
      now,
      0.11,
    );
    const gain = this.master!.gain;
    if (shift) gain.setValueAtTime(gain.value * 0.5, now);
    gain.setTargetAtTime(
      this.muted ? 0 : this.volume * (inside ? 0.78 : 1),
      now,
      shift ? 0.14 : 0.055,
    );
  }
}
