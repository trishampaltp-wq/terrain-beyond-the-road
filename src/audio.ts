import { RallyRoar, roarPitch } from "./roar.ts";
const rally = import.meta.glob<string>("../assets/tempest.mp3", {
  eager: true,
  query: "?inline",
  import: "default",
})["../assets/tempest.mp3"];
import climb from "../assets/climb.mp3?inline";
import type { Drive } from "./drive.ts";
import idle from "../assets/idle.mp3?inline";
import load from "../assets/load.mp3?inline";
export class Engine {
  ctx?: AudioContext;
  filter?: BiquadFilterNode;
  master?: GainNode;
  layers: { source: AudioBufferSourceNode; gain: GainNode }[] = [];
  roar?: RallyRoar;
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
      [idle, load, climb].map(async (url) =>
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
    if (!rally) {
      this.roar = new RallyRoar(ctx, null, this.filter);
      return;
    }
    try {
      const decoded = await ctx.decodeAudioData(
        await (await fetch(rally)).arrayBuffer(),
      );
      this.roar = new RallyRoar(ctx, decoded, this.filter);
    } catch {
      console.warn("Tempest sample unavailable. Using standard engine.");
    }
  }
  quiet() {
    if (this.master && this.ctx)
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.025);
  }
  update(d: Drive, inside: boolean) {
    if (!this.ctx || this.layers.length !== 3) return;
    const now = this.ctx.currentTime;
    const rpm =
        !rally && d.vehicle === "tempest"
          ? 850 * roarPitch(d.rpm)
          : d.rpm * d.engine.spec.pitch,
      load = d.engine.cut ? 0 : d.throttle * (0.74 + 0.26 * d.engine.boost),
      blend = Math.min(1, Math.max(0, (rpm - 900) / 1250));
    const truck = d.vehicle === "tempest" && !!this.roar;
    this.roar?.update(
      truck,
      d.rpm,
      load,
      d.grade,
      d.engine.boost,
      d.engine.drag,
    );
    const stock = truck ? (rally ? 0.21 : 0.68) : 1;
    const shift = this.gear !== d.gear;
    this.gear = d.gear;
    const [base, power, exhaust] = this.layers;
    const effort =
      load *
      Math.min(
        1,
        0.28 +
          Math.max(0, d.grade) * 1.6 +
          (d.low ? 0.13 : 0) +
          Math.min(
            0.24,
            d.car.tyres.reduce((a, t) => a + Math.abs(t.slip), 0) * 0.16,
          ),
      );
    exhaust.source.playbackRate.setTargetAtTime(
      Math.min(1.75, Math.max(0.7, rpm / 1750)),
      now,
      0.12,
    );
    exhaust.gain.gain.setTargetAtTime(
      stock * effort * (1.08 - 0.3 * blend),
      now,
      0.085,
    );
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
    base.gain.gain.setTargetAtTime(stock * (0.95 - 0.79 * blend), now, 0.08);
    power.gain.gain.setTargetAtTime(
      stock *
        (0.045 +
          Math.min(0.2, d.engine.drag / 300) +
          blend * 0.45 +
          load * 0.52 -
          effort * 0.21),
      now,
      0.062,
    );
    this.filter!.frequency.setTargetAtTime(
      (inside ? 950 : 4000) * (1 + load * 0.84) * d.engine.spec.pitch,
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
