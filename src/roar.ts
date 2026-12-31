// Move the loop boundary inside the recording and crossfade the tail into the lead-in.
export function loopSamples(
  samples: Float32Array,
  rate: number,
  start: number,
  end: number,
) {
  const first = Math.round(start * rate),
    last = Math.round(end * rate),
    fade = Math.round(0.105 * rate);
  const clip = samples.slice(first + fade, last);
  for (let i = 0; i < fade; i++) {
    const angle = ((i / (fade - 1)) * Math.PI) / 2;
    const k = clip.length - fade + i;
    clip[k] = clip[k] * Math.cos(angle) + samples[first + i] * Math.sin(angle);
  }
  return clip;
}
export class RallyRoar {
  private bus: GainNode;
  private tone: BiquadFilterNode;
  private loops: AudioBufferSourceNode[] = [];
  private levels: GainNode[] = [];
  private pressed = false;
  private last = -Infinity;
  private next = 0;
  private ctx: AudioContext;
  private buffer: AudioBuffer;
  constructor(ctx: AudioContext, buffer: AudioBuffer, output: AudioNode) {
    this.ctx = ctx;
    this.buffer = buffer;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    const bass = ctx.createBiquadFilter();
    bass.type = "lowshelf";
    bass.frequency.value = 145;
    bass.gain.value = 2.3;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.Q.value = 0.44;
    this.bus.connect(bass).connect(this.tone).connect(output);
    for (const [a, b] of [
      [0.28, 2.96],
      [10.55, 12.48],
    ]) {
      const data = loopSamples(
        buffer.getChannelData(0),
        buffer.sampleRate,
        a,
        b,
      );
      const clip = ctx.createBuffer(1, data.length, buffer.sampleRate);
      clip.getChannelData(0).set(data);
      const src = ctx.createBufferSource(),
        level = ctx.createGain();
      src.buffer = clip;
      src.loop = true;
      level.gain.value = 0;
      src.connect(level).connect(this.bus);
      src.start();
      this.loops.push(src);
      this.levels.push(level);
    }
  }
  update(
    active: boolean,
    rpm: number,
    load: number,
    grade = 0,
    boost = 0,
    drag = 0,
  ) {
    const now = this.ctx.currentTime;
    this.bus.gain.setTargetAtTime(active ? 1 : 0, now, 0.024);
    if (!active) {
      this.pressed = false;
      return;
    }
    const spin = Math.max(0, Math.min(1, (rpm - 800) / 2500));
    const strain = Math.min(
      1,
      load * (0.75 + 0.65 * Math.max(0, grade) + 0.24 * boost),
    );
    const overrun = (1 - load) * Math.min(1, drag / 180) * spin;
    this.tone.frequency.setTargetAtTime(
      1250 + 1900 * spin + 2800 * strain,
      now,
      0.085,
    );
    this.loops[0].playbackRate.setTargetAtTime(0.9 + 0.77 * spin, now, 0.08);
    this.loops[1].playbackRate.setTargetAtTime(0.72 + 0.66 * spin, now, 0.09);
    this.levels[0].gain.setTargetAtTime(
      0.68 * (1 - 0.83 * spin) * (1 - 0.53 * load),
      now,
      0.06,
    );
    this.levels[1].gain.setTargetAtTime(
      0.075 * spin + strain * (0.43 + 0.24 * spin) + 0.16 * overrun,
      now,
      0.08,
    );
    if (!this.pressed && load > 0.38 && now - this.last > 1.2) {
      const src = this.ctx.createBufferSource(),
        env = this.ctx.createGain();
      src.buffer = this.buffer;
      const rate = 0.89 + 0.29 * spin;
      src.playbackRate.value = rate;
      const end = now + 1.16 / rate;
      env.gain.setValueAtTime(0, now);
      env.gain.linearRampToValueAtTime(0.46 * strain, now + 0.09);
      env.gain.setValueAtTime(0.32 * strain, now + 0.46);
      env.gain.linearRampToValueAtTime(0, end - 0.01);
      src.connect(env).connect(this.bus);
      src.onended = () => {
        src.disconnect();
        env.disconnect();
      };
      src.start(now, [3.44, 7.55, 14.68][this.next], 1.16);
      this.next = (this.next + 1) % 3;
      this.last = now;
    }
    this.pressed = load > (this.pressed ? 0.16 : 0.38);
  }
}
