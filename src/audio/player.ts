/**
 * 소리 내기 (설계서 10.1·10.5절, 13.4절).
 * 소리 장치는 사용자가 처음 누를 때 만든다. 브라우저는 누르기 전에는 소리를 내지 못하게 한다.
 * 시안에서 쓰던 코드를 옮긴 것이다. 엔진의 소리 계획(echoPlan, windPlan, clashPlan, backingBars)을 받아 울린다.
 */
import { makeSynth, type Synth } from "./synth";
import { TUNING } from "./tuning";

/** 잼 반주의 한 마디 (엔진의 backingBars가 돌려주는 모양) */
export interface JamBar {
  symbol: string;
  root: number;
  fifth: number;
  tones: number[];
}

let ctx: AudioContext | null = null;
let synth: Synth | null = null;
let enabled = true;

/** 소리를 켜고 끈다 (설정의 '소리', 수업 링크의 sound=off) */
export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on) stopJam();
}

/**
 * 소리 장치를 만들거나 깨운다. 반드시 사용자가 누른 그 순간(누르기 처리 안)에 부른다.
 * 소리가 꺼져 있거나 브라우저가 소리를 못 내면 null.
 */
export function unlockAudio(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        // 아이폰: 소리의 종류를 '재생'으로 알리면 무음 스위치가 켜져 있어도 소리가 난다고 알려져 있다. 있는 브라우저에서만 쓴다
        const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
        if (session) session.type = "playback";
      } catch {
        // 없는 브라우저
      }
      ctx = new Ctor();
      synth = makeSynth(ctx);
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}

/**
 * 어떤 누르기에서든 소리 장치가 깨어나게 한다. 앱이 뜬 뒤에 한 번 부른다. 돌려주는 함수는 듣기를 그만둔다.
 * 아이폰은 손을 뗄 때(pointerup, touchend)에야 소리 장치가 켜지는 일이 있어 여러 사건을 함께 듣는다.
 */
export function installUnlock(target: Document = document): () => void {
  const events = ["pointerdown", "pointerup", "touchend", "keydown", "click"] as const;
  const wake = (): void => {
    unlockAudio();
  };
  for (const e of events) target.addEventListener(e, wake, { capture: true, passive: true });
  return () => {
    for (const e of events) target.removeEventListener(e, wake, { capture: true });
  };
}

/** 소리 장치의 지금 시각(초). 소리를 낼 수 없으면 null */
export function audioNow(): number | null {
  return ctx && enabled ? ctx.currentTime : null;
}

function schedule(play: (s: Synth, when: number) => void, delay: number): void {
  const c = unlockAudio();
  if (!c || !synth) return;
  try {
    play(synth, c.currentTime + 0.005 + delay);
  } catch {
    // 소리가 안 나도 놀이는 계속된다
  }
}

/** 막대 하나. delay초 뒤에 */
export function playBar(midi: number, delay: number = 0, gain?: number): void {
  schedule((s, t) => s.bar(midi, t, gain), delay);
}

/** 통(토닉) */
export function playDrum(midi: number, delay: number = 0, decay?: number, gain?: number): void {
  schedule((s, t) => s.drum(midi, t, decay, gain), delay);
}

/** 화음 */
export function playChord(midis: readonly number[], delay: number = 0): void {
  schedule((s, t) => s.chord(midis, t), delay);
}

/** 살랑 소리 */
export function playRustle(delay: number = 0, length?: number): void {
  schedule((s, t) => s.rustle(t, length), delay);
}

// ---------- 잼의 반주 (10.5절). 소리 시계로 조금 앞까지 미리 예약한다 ----------

interface Jam {
  bars: readonly JamBar[];
  onBar?: (index: number, symbol: string) => void;
  next: number;
  beat: number;
  timer: ReturnType<typeof setInterval>;
  notices: ReturnType<typeof setTimeout>[];
}

let jam: Jam | null = null;

function jamTick(): void {
  const j = jam;
  if (!j || !ctx || !synth) return;
  while (j.next < ctx.currentTime + TUNING.jam.ahead) {
    const index = Math.floor(j.beat / 4) % j.bars.length;
    const bar = j.bars[index] as JamBar;
    const k = j.beat % 4;
    const when = j.next;
    if (k === 0) synth.drum(bar.root, when);
    else if (k === 2) synth.drum(bar.fifth, when);
    else synth.chord(bar.tones, when);
    if (k === 0 && j.onBar) {
      const onBar = j.onBar;
      const wait = Math.max(0, (when - ctx.currentTime) * 1000);
      j.notices.push(
        setTimeout(() => {
          if (jam === j) onBar(index, bar.symbol);
        }, wait),
      );
    }
    j.next += TUNING.jam.beat;
    j.beat += 1;
  }
}

/** 반주를 시작한다. 한 마디 네 박: 통(근음), 화음, 통(5음), 화음. onBar는 마디가 바뀔 때 불린다(화음 기호를 보이는 데 쓴다) */
export function startJam(bars: readonly JamBar[], onBar?: (index: number, symbol: string) => void): boolean {
  stopJam();
  const c = unlockAudio();
  if (!c || !bars.length) return false;
  jam = { bars, onBar, next: c.currentTime + 0.1, beat: 0, timer: setInterval(jamTick, TUNING.jam.tick * 1000), notices: [] };
  jamTick();
  return true;
}

/** 반주를 멈춘다 */
export function stopJam(): void {
  if (!jam) return;
  clearInterval(jam.timer);
  jam.notices.forEach(clearTimeout);
  jam = null;
}
