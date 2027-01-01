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
// Equal RPM increments give equal pitch intervals up to the Tempest governor.
export function roarPitch(rpm: number) {
  return 2 ** (1.85 * Math.max(0, Math.min(1, (rpm - 810) / (4240 - 810))));
}
export class RallyRoar {
  private bus: GainNode;
  private tone: BiquadFilterNode;
  private loops: AudioBufferSourceNode[] = [];
  private levels: GainNode[] = [];
  private firing: OscillatorNode;
  private ctx: AudioContext;

  constructor(
    ctx: AudioContext,
    buffer: AudioBuffer | null,
    output: AudioNode,
  ) {
    this.ctx = ctx;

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
    if (buffer)
      for (const [a, b] of [
        [0.36, 1.56],
        [3.65, 4.24],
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
    // Continuous combustion harmonics hold pitch through throttle changes.
    this.firing = ctx.createOscillator();
    this.firing.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(9),
        new Float32Array([0, 1, 0.54, 0.33, 0.18, 0.09, 0.12, 0.04, 0.05]),
      ),
    );
    const gain = ctx.createGain();
    gain.gain.value = 0;
    this.firing.connect(gain).connect(this.bus);
    this.levels.push(gain);
    this.firing.start();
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
      return;
    }
    const pitch = roarPitch(rpm);
    const spin = Math.log2(pitch) / 1.85;
    this.firing.frequency.setTargetAtTime(40.5 * pitch, now, 0.045);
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
    this.levels[this.levels.length - 1].gain.setTargetAtTime(
      0.025 + 0.105 * strain + 0.04 * overrun,
      now,
      0.04,
    );
    if (!this.loops.length) return;
    this.loops[0].playbackRate.setTargetAtTime(pitch, now, 0.08);
    this.loops[1].playbackRate.setTargetAtTime(0.51 * pitch, now, 0.09);
    this.levels[0].gain.setTargetAtTime(
      0.68 * (1 - 0.83 * spin) * (1 - 0.53 * load),
      now,
      0.06,
    );
    this.levels[1].gain.setTargetAtTime(
      0.075 * spin + strain * (0.34 + 0.15 * spin) + 0.16 * overrun,
      now,
      0.08,
    );
  }
}
