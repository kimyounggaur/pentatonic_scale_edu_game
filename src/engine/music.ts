/** 음, 음계, 이름표, 창 (설계서 6.1·6.2절, R-01~R-13). */
import type { Cell, Kind, Quality, ScaleId, Solfege, Variant, Window } from "./types";

export const mod = (a: number, n: number): number => ((a % n) + n) % n;
export const numSort = (a: readonly number[]): number[] => a.slice().sort((x, y) => x - y);
export const without = <T>(a: readonly T[], b: readonly T[]): T[] => a.filter((x) => !b.includes(x));

const LETTERS = "CDEFGAB";
const NATURAL: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const WHITE_NAME: Record<number, string> = { 0: "C", 2: "D", 4: "E", 5: "F", 7: "G", 9: "A", 11: "B" };
const BLACK_NAME: Record<number, [string, string]> = {
  1: ["C#", "Db"],
  3: ["D#", "Eb"],
  6: ["F#", "Gb"],
  8: ["G#", "Ab"],
  10: ["A#", "Bb"],
};

/** 음높이류마다의 조 이름 (R-03) */
export const MAJOR_NAME: Record<number, string> = {
  0: "C", 7: "G", 2: "D", 9: "A", 4: "E", 11: "B", 6: "F#", 1: "Db", 8: "Ab", 3: "Eb", 10: "Bb", 5: "F",
};
export const MINOR_NAME: Record<number, string> = {
  9: "A", 4: "E", 11: "B", 6: "F#", 1: "C#", 8: "G#", 3: "D#", 10: "Bb", 5: "F", 0: "C", 7: "G", 2: "D",
};
/** 조의 차례 (R-03) */
export const MAJOR_ORDER = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
export const MINOR_ORDER = ["A", "E", "B", "F#", "C#", "G#", "D#", "Bb", "F", "C", "G", "D"];

/** 집에서 센 자리 (R-02) */
export const CELLS: Record<Kind, Cell[]> = {
  M: [0, 2, 4, 7, 9],
  m: [0, 3, 5, 7, 10],
  b: [0, 3, 5, 6, 7, 10],
};
/** 일곱 음 음계의 자리 (장음계, 자연단음계) */
export const SEVEN: Record<Kind, Cell[]> = {
  M: [0, 2, 4, 5, 7, 9, 11],
  m: [0, 2, 3, 5, 7, 8, 10],
  b: [0, 2, 3, 5, 7, 8, 10],
};
/** [글자 차이, 반음 차이] */
type Interval = [number, number];
const INTERVALS: Record<Kind, Interval[]> = {
  M: [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]],
  m: [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]],
  b: [[0, 0], [2, 3], [3, 5], [4, 6], [4, 7], [6, 10]],
};
export const SEVEN_INTERVALS: Record<Quality, Interval[]> = {
  M: [[0, 0], [1, 2], [2, 4], [3, 5], [4, 7], [5, 9], [6, 11]],
  m: [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 10]],
};
export const KIND_NAME: Record<Kind, string> = {
  M: "메이저 펜타토닉",
  m: "마이너 펜타토닉",
  b: "블루스 스케일",
};
const DEGREE: Record<Kind, Record<number, string>> = {
  M: { 0: "1음", 2: "2음", 4: "3음", 7: "5음", 9: "6음" },
  m: { 0: "1음", 3: "♭3음", 5: "4음", 7: "5음", 10: "♭7음" },
  b: { 0: "1음", 3: "♭3음", 5: "4음", 6: "♭5음", 7: "5음", 10: "♭7음" },
};
const SOLFEGE: Record<Quality, Record<number, Solfege>> = {
  M: { 0: "도", 2: "레", 4: "미", 7: "솔", 9: "라" },
  m: { 0: "라", 3: "도", 5: "레", 7: "미", 10: "솔" },
};

// ---------- 음 이름 ----------

/** 음 이름("F#", "Bb")의 음높이류 (C = 0 … B = 11) */
export function pitchClass(name: string): number {
  let acc = 0;
  for (const ch of name.slice(1)) {
    if (ch === "#") acc += 1;
    else if (ch === "b") acc -= 1;
  }
  return mod((NATURAL[name[0] as string] as number) + acc, 12);
}

function nameAt(letter: string, target: number): string {
  let d = mod(target - (NATURAL[letter] as number), 12);
  if (d > 6) d -= 12;
  return letter + (d > 0 ? "#".repeat(d) : "b".repeat(-d));
}

/** 근음에서 [글자 차이, 반음 차이]만큼 떨어진 음들의 이름 */
export function byInterval(root: string, intervals: readonly Interval[]): string[] {
  const i = LETTERS.indexOf(root[0] as string);
  const p = pitchClass(root);
  return intervals.map(([letters, semis]) => nameAt(LETTERS[(i + letters) % 7] as string, mod(p + semis, 12)));
}

/** "F#" → "F♯", "Bb" → "B♭" */
export function pretty(name: string): string {
  return name.replace(/#/g, "♯").replace(/b/g, "♭");
}

// ---------- 음계 ----------

export function scaleId(root: string, kind: Kind): ScaleId {
  return `${root}:${kind}`;
}
export function rootOf(s: ScaleId): string {
  return s.split(":")[0] as string;
}
export function kindOf(s: ScaleId): Kind {
  return s.split(":")[1] as Kind;
}

export const MAJOR: ScaleId[] = MAJOR_ORDER.map((r) => scaleId(r, "M"));
export const MINOR: ScaleId[] = MINOR_ORDER.map((r) => scaleId(r, "m"));
export const BLUES: ScaleId[] = MINOR_ORDER.map((r) => scaleId(r, "b"));
/** 36개 음계 */
export const SCALES: ScaleId[] = [...MAJOR, ...MINOR, ...BLUES];

/** 음계의 자리 (집에서 센 칸. 높은 집 12는 들어 있지 않다) */
export function cellsOf(s: ScaleId): Cell[] {
  return CELLS[kindOf(s)].slice();
}

function spellAscii(s: ScaleId): string[] {
  // R-05: 블루 노트가 F♭·C♭이 되면 흰 막대 이름 E·B로 적는다
  return byInterval(rootOf(s), INTERVALS[kindOf(s)]).map((x) => (x === "Fb" ? "E" : x === "Cb" ? "B" : x));
}

/** 음계의 철자 (R-04, R-05). 자리 차례대로 */
export function spell(s: ScaleId): string[] {
  return spellAscii(s).map(pretty);
}

/** "C 메이저 펜타토닉" */
export function scaleName(s: ScaleId): string {
  return `${pretty(rootOf(s))} ${KIND_NAME[kindOf(s)]}`;
}

/** 음계의 음높이류 */
export function pitchClasses(s: ScaleId): number[] {
  const p = pitchClass(rootOf(s));
  return CELLS[kindOf(s)].map((c) => mod(p + c, 12));
}

/** 음계에 든 검은 막대의 수 */
export function blackCount(s: ScaleId): number {
  return pitchClasses(s).filter((p) => BLACK_NAME[p] !== undefined).length;
}

/** 나란한 짝: 음이 같고 집이 다른 음계 */
export function relative(s: ScaleId): ScaleId {
  const p = pitchClass(rootOf(s));
  if (kindOf(s) === "M") return scaleId(MINOR_NAME[mod(p - 3, 12)] as string, "m");
  return scaleId(MAJOR_NAME[mod(p + 3, 12)] as string, "M");
}

/** 집이 같은 짝: 집이 같고 종류가 다른 음계 */
export function parallel(s: ScaleId): ScaleId {
  const p = pitchClass(rootOf(s));
  if (kindOf(s) === "M") return scaleId(MINOR_NAME[p] as string, "m");
  return scaleId(MAJOR_NAME[p] as string, "M");
}

// ---------- 이름표 (R-06, R-07, R-09) ----------

/** 문장에 쓰는 중립 이름: 흰 막대는 "C", 검은 막대는 "C♯/D♭" */
export function neutralName(pitch: number): string {
  const p = mod(pitch, 12);
  const white = WHITE_NAME[p];
  if (white !== undefined) return white;
  const [sharp, flat] = BLACK_NAME[p] as [string, string];
  return `${pretty(sharp)}/${pretty(flat)}`;
}

/** 막대의 중립 이름표 (R-06): 흰 막대는 ["C"], 검은 막대는 ["C♯", "D♭"] (위에 ♯ 이름, 아래에 ♭ 이름) */
export function neutralLabel(pitch: number): string[] {
  return neutralName(pitch).split("/");
}

/** 안내 문장에 넣는 막대 이름 (R-07). cell은 집에서 센 자리 */
export function barName(s: ScaleId, cell: Cell): string {
  const k = kindOf(s);
  const c = mod(cell, 12);
  let i = CELLS[k].indexOf(c);
  if (i >= 0) return spell(s)[i] as string;
  const seven: Quality = k === "M" ? "M" : "m";
  i = SEVEN[seven].indexOf(c);
  if (i >= 0) return pretty(byInterval(rootOf(s), SEVEN_INTERVALS[seven])[i] as string);
  return neutralName(pitchClass(rootOf(s)) + c);
}

/** 번호 이름 ("1음", "♭3음"). 음계의 음이 아니면 null */
export function degreeName(kind: Kind, cell: Cell): string | null {
  return DEGREE[kind][mod(cell, 12)] ?? null;
}

/** 계이름 (움직이는 도). 블루 노트와 음계 밖의 자리는 null */
export function solfegeName(kind: Kind, cell: Cell): Solfege | null {
  return SOLFEGE[kind === "M" ? "M" : "m"][mod(cell, 12)] ?? null;
}

// ---------- 창 (R-10~R-13) ----------

/** 첫 음의 음높이류로 정하는 창의 첫 음 (R-11): G♯4(68) ~ G5(79) */
export function baseMidi(pitch: number): number {
  return 68 + mod(pitch - 8, 12);
}

/** 집 창 (R-12): 첫 음이 집이다 */
export function homeWindow(s: ScaleId): Window {
  return { base: baseMidi(pitchClass(rootOf(s))), kind: "home" };
}

/** 숲 창이 '도'에서 몇 칸 위에서 시작하는지 (R-13) */
const FOREST_OFFSET: Record<Variant, number> = { A1: 6, A2: 5, B1: 11, B2: 10 };
export const VARIANTS: Variant[] = ["A1", "A2", "B1", "B2"];

/** 숲 창 (R-13). set은 다섯 음의 묶음을 가리키는 메이저 이름 */
export function forestWindow(set: ScaleId, variant: Variant): Window {
  const doPitch = pitchClass(rootOf(set));
  return { base: baseMidi(mod(doPitch + FOREST_OFFSET[variant], 12)), kind: "forest", variant };
}

/** 숲 창에서 도·레·미·솔·라가 놓이는 자리 */
export function forestCells(variant: Variant): Record<Solfege, Cell> {
  const off = FOREST_OFFSET[variant];
  return {
    도: mod(0 - off, 12),
    레: mod(2 - off, 12),
    미: mod(4 - off, 12),
    솔: mod(7 - off, 12),
    라: mod(9 - off, 12),
  };
}

/** 숲 창에서 서 있는 다섯 자리 (낮은 것부터) */
export function forestStand(variant: Variant): Cell[] {
  return numSort(Object.values(forestCells(variant)));
}

/** 창의 자리 cell에 놓인 음의 MIDI 번호 (R-10) */
export function midiAt(window: Window, cell: Cell): number {
  return window.base + cell;
}

/** MIDI 번호의 주파수 (R-01) */
export function frequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** 검은 건반의 음인가 (뒷줄에 놓는다, R-10) */
export function isBlackKey(midi: number): boolean {
  return BLACK_NAME[mod(midi, 12)] !== undefined;
}

// ---------- 화음 (R-48, 10.5절) ----------

/** 화음 세 음의 음높이류 (근음, 3음, 5음) */
export function chordTones(root: number, quality: Quality): number[] {
  return [mod(root, 12), mod(root + (quality === "M" ? 4 : 3), 12), mod(root + 7, 12)];
}

/** 화음 기호 ("C", "F♯m") */
export function chordSymbol(root: number, quality: Quality): string {
  const r = mod(root, 12);
  return quality === "M" ? pretty(MAJOR_NAME[r] as string) : `${pretty(MINOR_NAME[r] as string)}m`;
}

/** 화음에 꼭 맞는 펜타토닉: 근음과 종류가 같은 것 */
export function chordScale(root: number, quality: Quality): ScaleId {
  const r = mod(root, 12);
  return quality === "M" ? scaleId(MAJOR_NAME[r] as string, "M") : scaleId(MINOR_NAME[r] as string, "m");
}

/** 화음 세 음의 이름 (근음, 3음, 5음) */
export function chordSpell(root: number, quality: Quality): string[] {
  const r = (quality === "M" ? MAJOR_NAME : MINOR_NAME)[mod(root, 12)] as string;
  return byInterval(r, [[0, 0], [2, quality === "M" ? 4 : 3], [4, 7]]).map(pretty);
}
