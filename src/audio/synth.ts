/**
 * 소리 만들기 (설계서 10.2절). 소리 파일 없이 브라우저에서 만든다(Web Audio).
 * 실제 재생(AudioContext)과 세기 재기(OfflineAudioContext)에 같이 쓴다.
 * 시안에서 쓰던 코드를 옮긴 것이다. 수치는 tuning.ts에 있다.
 */
import { TUNING } from "./tuning";

export interface Synth {
  /** 막대 하나를 친다. when은 소리 장치의 시각(초) */
  bar(midi: number, when: number, gain?: number): void;
  /** 통(토닉)을 친다 */
  drum(midi: number, when: number, decay?: number, gain?: number): void;
  /** 화음을 친다 */
  chord(midis: readonly number[], when: number): void;
  /** 살랑 소리 */
  rustle(when: number, length?: number): void;
}

/** MIDI 번호의 주파수 (R-01) */
const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

/** 잡음 1초. 늘 같은 잡음이 나오게 간단한 식으로 만든다 */
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const n = Math.floor(ctx.sampleRate);
  const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let s = 12345;
  for (let i = 0; i < n; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    data[i] = s / 2147483648 - 1;
  }
  return buffer;
}

export function makeSynth(ctx: BaseAudioContext): Synth {
  const out = ctx.createGain();
  out.gain.value = TUNING.master;
  out.connect(ctx.destination);
  const noise = noiseBuffer(ctx);

  /**
   * 세기의 모양: 0에서 시작해 attack초 동안 커지고, 그 뒤로 decay의 빠르기로 사라진다.
   * 세기 값은 반드시 처음부터 0으로 둔다. 기본값 1인 채로 예약하면,
   * 소리가 예약 시각보다 아주 조금 먼저 시작될 때 큰 딸깍 소리가 난다(시안에서 겪은 일).
   */
  const envelope = (gain: GainNode, when: number, peak: number, decay: number, attack: number): void => {
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak * Math.exp(-attack / decay), when + attack);
    gain.gain.setTargetAtTime(0, when + attack, decay);
  };

  const tone = (frequency: number, when: number, peak: number, decay: number, attack: number): void => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    envelope(gain, when, peak, decay, attack);
    osc.connect(gain);
    gain.connect(out);
    osc.start(when);
    osc.stop(when + attack + decay * 7);
  };

  return {
    bar(midi, when, gain) {
      const b = TUNING.bar;
      const a = gain ?? b.gain;
      const f = hz(midi);
      tone(f, when, a, b.decay, b.attack);
      tone(4 * f, when, a * b.overtone, b.overtoneDecay, b.attack);
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = noise;
      g.gain.value = 0;
      g.gain.setValueAtTime(a * b.click, when);
      g.gain.linearRampToValueAtTime(0, when + b.clickLength);
      src.connect(g);
      g.connect(out);
      src.start(when, (midi % 12) * 0.05);
      src.stop(when + b.clickLength + 0.005);
    },
    drum(midi, when, decay, gain) {
      const d = TUNING.drum;
      const a = gain ?? d.gain;
      const tau = decay ?? d.decay;
      const f = hz(midi);
      tone(f, when, a, tau, d.attack);
      tone(2 * f, when, a * d.second, tau, d.attack);
      tone(3 * f, when, a * d.third, tau, d.attack);
    },
    chord(midis, when) {
      const c = TUNING.chord;
      for (const m of midis) {
        tone(hz(m), when, c.gain, c.decay, c.attack);
        tone(2 * hz(m), when, c.gain * c.second, c.decay, c.attack);
      }
    },
    rustle(when, length) {
      const r = TUNING.rustle;
      const len = length ?? r.length;
      const src = ctx.createBufferSource();
      const band = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = noise;
      src.loop = true;
      band.type = "bandpass";
      band.frequency.value = r.frequency;
      band.Q.value = r.q;
      g.gain.value = 0;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(r.gain, when + len * 0.45);
      g.gain.linearRampToValueAtTime(0, when + len);
      src.connect(band);
      band.connect(g);
      g.connect(out);
      src.start(when);
      src.stop(when + len + 0.02);
    },
  };
}
