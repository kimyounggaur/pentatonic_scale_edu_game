/**
 * 소리 계획 (설계서 10.4·10.5절): 무엇을 언제 울릴지의 목록.
 * 소리를 내는 일은 화면 쪽(src/audio)이 한다. 같은 계획으로 막대의 불빛도 맞춘다.
 * 시각은 초. 빠르기의 값은 src/audio/tuning.ts에서 넘겨준다(여기의 기본값은 출발값이다).
 */
import { baseMidi, byInterval, forestCells, kindOf, mod, pitchClass, pretty, rootOf } from "./music";
import type { Cell, Q09, Question, ScaleId, Window } from "./types";

/**
 * 문제의 '집' 음. 정답 소리(집 막대와 그 5음)와 오답 소리(한 옥타브 아래의 통)에 쓴다.
 * 집 창은 첫 막대, 숲 창은 '도' 막대, 실로폰이 없는 문제는 C5(72).
 */
export function homeMidi(q: Question): number {
  if (q.type === "Q-07" || q.type === "Q-08") return 72;
  if (q.window.kind === "forest" && q.window.variant) return q.window.base + forestCells(q.window.variant).도;
  return q.window.base;
}

/** 화음과 통을 울릴 음: 그 자리의 막대보다 한 옥타브 아래 (10.3절) */
export function lowMidis(window: Window, cells: readonly Cell[]): number[] {
  return cells.map((c) => window.base + c - 12);
}

/** 막대 하나를 치는 일 */
export interface NoteEvent {
  /** 연출이 시작된 때부터의 시각(초) */
  at: number;
  cell: Cell;
  midi: number;
}

/** 메아리의 가락 (R-56): 한 음씩 gap초 간격으로 */
export function echoPlan(q: Q09, gap: number = 0.6): NoteEvent[] {
  return q.answer.map((cell, i) => ({ at: i * gap, cell, midi: q.window.base + cell }));
}

/**
 * 바람 (9.6절): 선 막대 가운데 무작위로 count번, gap초 간격으로. 같은 막대를 잇달아 치지 않는다.
 * random은 연출용 난수다(앱에서는 Math.random). 문제지의 난수와 섞지 않는다.
 */
export function windPlan(
  window: Window,
  up: readonly Cell[],
  random: () => number,
  count: number = 8,
  gap: number = 0.18,
  lead: number = 0.08,
): NoteEvent[] {
  const out: NoteEvent[] = [];
  let last = -1;
  for (let i = 0; i < count; i++) {
    let pool = up.filter((c) => c !== last);
    if (!pool.length) pool = up.slice();
    if (!pool.length) break;
    const cell = pool[Math.floor(random() * pool.length)] as Cell;
    last = cell;
    out.push({ at: lead + i * gap, cell, midi: window.base + cell });
  }
  return out;
}

/** 붙은 쌍을 함께 울리는 일 */
export interface ClashEvent {
  at: number;
  cells: [Cell, Cell];
  midis: [number, number];
}

/** 틀림 표시 (9.6절): gap초 간격으로 두 번. 붙은 쌍이 둘이면 한 번에 한 쌍씩 번갈아 울린다 */
export function clashPlan(window: Window, pairs: readonly [Cell, Cell][], gap: number = 0.5): ClashEvent[] {
  if (!pairs.length) return [];
  return [0, 1].map((i) => {
    const [a, b] = pairs[i % pairs.length] as [Cell, Cell];
    return { at: i * gap, cells: [a, b], midis: [window.base + a, window.base + b] };
  });
}

/** 잼 반주의 한 마디 (10.5절) */
export interface BackingBar {
  /** 화음 기호 ("C", "Am", "A7"). 철자는 그 조의 음이름을 따른다 */
  symbol: string;
  /** 통이 치는 근음 (집 막대의 한 옥타브 아래 음역) */
  root: number;
  /** 통이 치는 5음 */
  fifth: number;
  /** 화음의 음 (셋, 블루스는 넷) */
  tones: number[];
}

/**
 * 잼의 화음 차례 (10.5절).
 * 메이저 I–vi–IV–I, 마이너 i–iv–i–i, 블루스는 열두 마디(I7 ×4, IV7 ×2, I7 ×2, V7, IV7, I7 ×2).
 */
export function backingBars(s: ScaleId): BackingBar[] {
  const root = rootOf(s);
  const kind = kindOf(s);
  const low = baseMidi(pitchClass(root)) - 12;
  const bar = (letters: number, semis: number, minor: boolean, seventh: boolean): BackingBar => {
    const r = low + mod(semis, 12);
    const tones = [r, r + (minor ? 3 : 4), r + 7];
    if (seventh) tones.push(r + 10);
    const name = pretty(byInterval(root, [[letters, semis]])[0] as string);
    return {
      symbol: `${name}${minor ? "m" : ""}${seventh ? "7" : ""}`,
      root: r,
      fifth: r + 7 > low + 12 ? r - 5 : r + 7,
      tones,
    };
  };
  if (kind === "M") return [bar(0, 0, false, false), bar(5, 9, true, false), bar(3, 5, false, false), bar(0, 0, false, false)];
  if (kind === "m") return [bar(0, 0, true, false), bar(3, 5, true, false), bar(0, 0, true, false), bar(0, 0, true, false)];
  const i7 = bar(0, 0, false, true);
  const iv7 = bar(3, 5, false, true);
  const v7 = bar(4, 7, false, true);
  return [i7, i7, i7, i7, iv7, iv7, i7, i7, v7, iv7, i7, i7];
}

/** 반주의 한 박 */
export interface BackingEvent {
  at: number;
  /** 몇째 마디 (0부터) */
  bar: number;
  /** 몇째 박 (1~4) */
  beat: number;
  /** 통(토닉)인가 화음인가 */
  kind: "drum" | "chord";
  midis: number[];
  symbol: string;
}

/**
 * 잼 반주의 한 바퀴 (10.5절). 한 마디 네 박: 통(근음), 화음, 통(5음), 화음.
 * length초가 지나면 처음부터 되풀이한다.
 */
export function backingPlan(s: ScaleId, beat: number = 0.6): { bars: BackingBar[]; events: BackingEvent[]; length: number } {
  const bars = backingBars(s);
  const events: BackingEvent[] = [];
  bars.forEach((b, i) => {
    const t = i * 4 * beat;
    events.push({ at: t, bar: i, beat: 1, kind: "drum", midis: [b.root], symbol: b.symbol });
    events.push({ at: t + beat, bar: i, beat: 2, kind: "chord", midis: b.tones, symbol: b.symbol });
    events.push({ at: t + 2 * beat, bar: i, beat: 3, kind: "drum", midis: [b.fifth], symbol: b.symbol });
    events.push({ at: t + 3 * beat, bar: i, beat: 4, kind: "chord", midis: b.tones, symbol: b.symbol });
  });
  return { bars, events, length: bars.length * 4 * beat };
}
