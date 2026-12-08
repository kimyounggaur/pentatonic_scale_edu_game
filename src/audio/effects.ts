/**
 * 소리와 화면의 불빛을 한 시간표에서 실행한다(10.4절, R-27).
 * 엔진의 계획과 TUNING의 값만 사용한다. 예약음이 건너뛰기 이후에
 * 새로 시작되는 일을 막기 위해 각 음은 해당 시각에 player에게 전달한다.
 * 이미 울린 음은 자연스레 사라지고 다음 음부터 취소된다.
 */
import {
  clashPlan, echoPlan, homeMidi, lowMidis, windPlan,
  type Cell, type NoteEvent, type Q09, type Question, type Window,
} from "../engine";
import { playBar, playChord, playDrum, playRustle } from "./player";
import { TUNING } from "./tuning";

export type Glow = (cells: Cell[]) => void;
export interface EffectHandle {
  /** 전체 연출 길이(초). 화면 전환의 기준으로도 쓸 수 있다. */
  duration: number;
  cancel: () => void;
}
interface Event {
  at: number;
  run: () => void;
}

const active = new Set<EffectHandle>();

function timeline(events: Event[], duration: number, finish?: () => void): EffectHandle {
  const timers: ReturnType<typeof setTimeout>[] = [];
  let stopped = false;
  const handle: EffectHandle = {
    duration,
    cancel: () => {
      if (stopped) return;
      stopped = true;
      timers.forEach(clearTimeout);
      active.delete(handle);
      finish?.();
    },
  };
  active.add(handle);
  for (const event of events) {
    if (event.at <= 0) event.run();
    else timers.push(setTimeout(() => {
      if (!stopped) event.run();
    }, event.at * 1000));
  }
  timers.push(setTimeout(handle.cancel, duration * 1000));
  return handle;
}

/** 판에서 나가거나 화면의 연출을 건너뛸 때 남은 음·불빛을 정리한다. */
export function cancelEffects(): void {
  for (const effect of [...active]) effect.cancel();
}
export const stopEffects = cancelEffects;

/** 여러 음을 울리는 순서와 불빛을 함께 관리한다. 불빛끼리 겹칠 수 있다. */
function noteSequence(
  plan: readonly NoteEvent[],
  duration: number,
  glow?: Glow,
  glowLength: number = TUNING.echo.glow,
  prefix: Event[] = [],
): EffectHandle {
  const lit = new Map<Cell, number>();
  const events: Event[] = [...prefix];
  const update = () => glow?.([...lit.keys()]);
  for (const note of plan) {
    events.push({ at: note.at, run: () => {
      playBar(note.midi);
      lit.set(note.cell, (lit.get(note.cell) ?? 0) + 1);
      update();
    } });
    events.push({ at: note.at + glowLength, run: () => {
      const remaining = (lit.get(note.cell) ?? 1) - 1;
      if (remaining <= 0) lit.delete(note.cell);
      else lit.set(note.cell, remaining);
      update();
    } });
  }
  return timeline(events, duration, () => glow?.([]));
}

/** 메아리: 불빛은 무음 설정에서도 가락의 차례를 보여 준다. */
export function playEcho(q: Q09, glow?: Glow, gap: number = TUNING.echo.gap): EffectHandle {
  const plan = echoPlan(q, gap);
  const duration = (plan.at(-1)?.at ?? 0) + TUNING.echo.glow;
  return noteSequence(plan, duration, glow);
}

/** 바람: 난수는 문제지를 만드는 난수와 별개. */
export function playWind(window: Window, up: readonly Cell[], glow?: Glow): EffectHandle {
  return noteSequence(
    windPlan(window, up, Math.random, TUNING.wind.count, TUNING.wind.gap, TUNING.wind.lead),
    TUNING.wind.length,
    glow,
    TUNING.wind.gap,
    [{ at: 0, run: () => playRustle(0, TUNING.rustle.length) }],
  );
}

/** 붙은 쌍 두 번: 보이는 표시는 모든 쌍, 소리는 한 번에 한 쌍. */
export function playClash(window: Window, pairs: readonly [Cell, Cell][], glow?: Glow): EffectHandle {
  const all = [...new Set(pairs.flat())];
  const events: Event[] = [];
  for (const item of clashPlan(window, pairs, TUNING.clash.gap)) {
    events.push({ at: item.at, run: () => {
      item.midis.forEach(midi => playBar(midi));
      glow?.(all);
    } });
    events.push({ at: item.at + TUNING.echo.glow, run: () => glow?.([]) });
  }
  return timeline(events, TUNING.clash.gap * 2, () => glow?.([]));
}

/** 정답: 집과 그 5음. */
export function playCorrect(q: Question, glow?: Glow): EffectHandle {
  const home = homeMidi(q);
  const base = "window" in q ? q.window.base : home;
  const notes = [home, home + 7].map((midi, index) => ({
    at: index * TUNING.correct.gap, cell: midi - base, midi,
  }));
  return noteSequence(notes, TUNING.correct.gap + TUNING.echo.glow, glow);
}

/** 첫 오답: 집의 통을 짧게. */
export function playWrong(q: Question): EffectHandle {
  return timeline([
    { at: 0, run: () => playDrum(homeMidi(q) - 12, 0, TUNING.wrong.decay) },
  ], TUNING.wrong.decay);
}

/** 먹기 소리는 연출 시작 뒤 두 번. */
export function playEat(q: Question): EffectHandle {
  return timeline(
    TUNING.eat.times.map(at => ({
      at,
      run: () => playDrum(homeMidi(q) - 12, 0, TUNING.eat.decay),
    })),
    0.8, // 9.6절의 먹기 연출 길이
  );
}

/** 숲의 숨은 화음: 동시에 울리며 막대의 불빛은 아래에서부터 차례로 나타난다. */
export function playHarmony(window: Window, cells: readonly Cell[], glow?: Glow): EffectHandle {
  const sorted = [...cells].sort((a, b) => a - b);
  return timeline([
    { at: 0, run: () => playChord(lowMidis(window, sorted)) },
    ...sorted.map((_, i) => ({ at: i * 0.03, run: () => glow?.(sorted.slice(0, i + 1)) })),
  ], 0.9, () => glow?.([])); // 9.6절의 시각 연출 길이
}

/** 파란 막대: 4음, 블루 노트, 5음. */
export function playBlue(q: Question, glow?: Glow): EffectHandle {
  const home = homeMidi(q);
  const base = "window" in q ? q.window.base : home;
  const plan = [5, 6, 7].map((interval, i) => ({
    at: i * TUNING.blue.gap, cell: home + interval - base, midi: home + interval,
  }));
  return noteSequence(plan, 1.2, glow);
}

/** 받은 별을 한 칸씩 밝힌다. */
export function playStars(count: number, midi = 84, onStar?: (count: number) => void): EffectHandle {
  const events: Event[] = Array.from({ length: Math.max(0, Math.min(3, count)) }, (_, i) => ({
    at: i * TUNING.star.gap,
    run: () => { playBar(midi); onStar?.(i + 1); },
  }));
  return timeline(events, events.length * TUNING.star.gap);
}

/** 수첩·놀이터: 보여 주는 음계를 순서대로 울린다. */
export function playScale(window: Window, cells: readonly Cell[], glow?: Glow): EffectHandle {
  const plan = [...cells].sort((a, b) => a - b).map((cell, i) => ({
    at: i * TUNING.wind.gap, cell, midi: window.base + cell,
  }));
  return noteSequence(plan, (plan.at(-1)?.at ?? 0) + TUNING.echo.glow, glow);
}
