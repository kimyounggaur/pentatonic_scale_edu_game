/** 판과 슬롯 (설계서 4장, 부록 A). */
import { BLUES, MAJOR, MINOR } from "./music";
import { label } from "./texts";
import type { ScaleId, Slot } from "./types";

export interface Mission {
  /** "1-1" … "5-3" */
  id: string;
  /** 판 순번 1~15 (R-40) */
  order: number;
  unit: number;
  name: string;
  slots: Slot[];
}

const S = (kind: Slot["kind"], rest: Omit<Slot, "kind"> = {}): Slot => ({ kind, ...rest });

// 음계의 묶음 (부록 A.2)
const W3M: ScaleId[] = ["C:M", "G:M", "F:M"];
const B12M: ScaleId[] = ["D:M", "Bb:M", "A:M", "Eb:M"];
const B34M: ScaleId[] = ["E:M", "Ab:M", "B:M", "Db:M"];
const B5M: ScaleId[] = ["F#:M"];
const W3m: ScaleId[] = ["A:m", "E:m", "D:m"];
const B12m: ScaleId[] = ["B:m", "G:m", "F#:m", "C:m"];
const B34m: ScaleId[] = ["C#:m", "F:m", "G#:m", "Bb:m"];
const B5m: ScaleId[] = ["D#:m"];
const BT1: ScaleId[] = ["A:b", "E:b", "D:b"];
const BT2: ScaleId[] = ["G:b", "C:b", "B:b"];
const BT3: ScaleId[] = ["F#:b", "C#:b", "G#:b", "D#:b", "Bb:b", "F:b"];
const ALL12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const TABLE: [string, string, Slot[]][] = [
  ["1-1", "파와 시를 냠냠", [
    S("remove", { pool: ["C:M"] }),
    S("word", { stems: ["W-01"] }),
    S("extra", { pool: ["C:M"], mode: "dia" }),
    S("word", { stems: ["W-02", "W-03"] }),
    S("inout2", { pool: ["C:M"] }),
    S("inout2b"),
  ]],
  ["1-2", "다섯 막대 세우기", [
    S("build", { pool: ["C:M"] }),
    S("point", { pool: ["C:M"], naming: "sol" }),
    S("word", { stems: ["W-04", "W-05", "W-06"] }),
    S("shift", { pool: ["C:M"], mode: "any" }),
    S("point", { pool: ["C:M"], naming: "num" }),
    S("inout", { pool: ["C:M"] }),
  ]],
  ["1-3", "메아리 숲", [
    S("echo", { pool: ["C:M"], cells: [4, 7], length: 3, must: [] }),
    S("echo", { pool: ["C:M"], cells: [4, 7, 9], length: 3, must: [9] }),
    S("echo", { pool: ["C:M"], cells: [0, 4, 7, 9], length: 4, must: [0] }),
    S("echo", { pool: ["C:M"], cells: [0, 2, 4, 7, 9], length: 4, must: [2] }),
    S("echo", { pool: ["C:M"], cells: [0, 2, 4, 7, 9, 12], length: 4, must: [12] }),
    S("echo", { pool: ["C:M"], cells: [0, 2, 4, 7, 9, 12], length: 5, must: [] }),
  ]],
  ["2-1", "흰 막대 세 조", [
    S("build", { pool: ["F:M", "G:M"], fresh: true }),
    S("build", { pool: ["F:M", "G:M"], fresh: true }),
    S("word", { stems: ["W-10"], pool: ["F:M", "G:M"] }),
    S("extra", { pool: ["F:M", "G:M"], mode: "dia" }),
    S("inout", { pool: W3M }),
    S("echo", { pool: ["F:M", "G:M"], cells: "all", length: 4, must: [] }),
  ]],
  ["2-2", "검은 막대의 비밀", [
    S("build", { pool: B5M }),
    S("build", { pool: ["D:M", "Bb:M"] }),
    S("build", { pool: ["A:M", "Eb:M"] }),
    S("word", { stems: ["W-11", "W-12", "W-14"], pool: B12M }),
    S("shift", { pool: B12M, mode: "any", fresh: true }),
    S("echo", { pool: B5M, cells: "all", length: 4, must: [] }),
  ]],
  ["2-3", "열두 조 한 바퀴", [
    S("build", { pool: ["E:M", "Ab:M"] }),
    S("build", { pool: ["B:M", "Db:M"] }),
    S("build", { pool: MAJOR, fresh: true }),
    S("shift", { pool: MAJOR, mode: "any", fresh: true }),
    S("word", { stems: ["W-10", "W-11", "W-13"], pool: [...B12M, ...B34M] }),
    S("inout", { pool: MAJOR, fresh: true }),
    S("extra", { pool: MAJOR, mode: "any", fresh: true }),
    S("echo", { pool: MAJOR, cells: "all", length: 5, must: [], fresh: true }),
  ]],
  ["3-1", "라에서 시작", [
    S("remove", { pool: ["A:m"] }),
    S("build", { pool: ["A:m"] }),
    S("word", { stems: ["W-20", "W-21", "W-22"] }),
    S("build", { pool: ["E:m", "D:m"] }),
    S("extra", { pool: W3m, mode: "dia" }),
    S("echo", { pool: ["A:m"], cells: "all", length: 4, must: [] }),
  ]],
  ["3-2", "집 찾기", [
    S("home", { pool: W3M, ask: "M" }),
    S("home", { pool: [...W3M, ...B12M], ask: "m", fresh: true }),
    S("rel", { pool: W3M }),
    S("rel", { pool: [...W3m, ...B12m] }),
    S("two", { pool: [...W3M, ...B12M], fresh: true }),
    S("pair", { pool: [...W3M, ...B12M] }),
  ]],
  ["3-3", "열두 짝", [
    S("build", { pool: B12m }),
    S("build", { pool: [...B34m, ...B5m] }),
    S("home", { pool: MAJOR, ask: "any" }),
    S("rel", { pool: MAJOR }),
    S("rel", { pool: MINOR }),
    S("pair", { pool: MAJOR }),
    S("nameflag", { pool: [...MAJOR, ...MINOR], mode: "pent" }),
    S("echo", { pool: MINOR, cells: "all", length: 5, must: [] }),
  ]],
  ["4-1", "숨은 화음", [
    S("hidden", { pool: ["C:M"], quality: "M" }),
    S("hidden", { pool: W3M, quality: "m" }),
    S("word", { stems: ["W-30", "W-31"], pool: W3M }),
    S("hidden", { pool: B12M, quality: "any" }),
    S("hidden", { pool: [...B12M, ...B34M], quality: "any", fresh: true }),
    S("echo", { pool: W3M, cells: [0, 4, 7, 12], length: 4, must: [] }),
  ]],
  ["4-2", "꼭 맞는 다섯 음", [
    S("fit", { roots: [0, 5, 7], quality: "M" }),
    S("fit", { roots: [9, 4, 2], quality: "m" }),
    S("fit", { roots: [2, 10, 9, 3], quality: "M" }),
    S("fit", { roots: [11, 7, 6, 0], quality: "m" }),
    S("word", { stems: ["W-32", "W-33", "W-34"] }),
    S("hidden", { pool: MAJOR, quality: "any" }),
  ]],
  ["4-3", "갈아타기", [
    S("prog", { keys: [0, 7, 5, 2, 10], quality: "M", idx: 0 }),
    S("prog", { idx: 1 }),
    S("prog", { idx: 2 }),
    S("prog", { keys: [9, 4, 2], quality: "m", idx: 0 }),
    S("prog", { idx: 1 }),
    S("prog", { idx: 2 }),
  ]],
  ["5-1", "파란 막대 끼우기", [
    S("blue", { pool: ["A:m"] }),
    S("word", { stems: ["W-40", "W-41"] }),
    S("blue", { pool: ["E:m", "D:m"] }),
    S("inout", { pool: BT1 }),
    S("word", { stems: ["W-42", "W-43", "W-44"] }),
    S("echo", { pool: ["A:b"], cells: "all", length: 4, must: [6] }),
  ]],
  ["5-2", "블루스 스케일 세우기", [
    S("build", { pool: ["A:b"] }),
    S("build", { pool: ["E:b", "D:b", ...BT2] }),
    S("build", { pool: BT3 }),
    S("nameflag", { pool: [...BT1, ...BT2, "A:m", "E:m", "D:m", "G:m", "C:m", "B:m"], mode: "blues" }),
    S("shift", { pool: [...BT1, ...BT2], mode: "any" }),
    S("echo", { pool: [...BT1, "G:b"], cells: "all", length: 5, must: [6] }),
  ]],
  ["5-3", "숲속 음악회", [
    S("build", { pool: MAJOR }),
    S("build", { pool: MINOR }),
    S("home", { pool: MAJOR, ask: "any" }),
    S("rel", { pool: [...MAJOR, ...MINOR] }),
    S("hidden", { pool: MAJOR, quality: "any" }),
    S("fit", { roots: ALL12, quality: "any" }),
    S("build", { pool: BLUES }),
    S("echo", { pool: [...MAJOR, ...MINOR, ...BLUES], cells: "all", length: 6, must: [] }),
  ]],
];

/** 판 15개 (순번 차례) */
export const MISSIONS: Mission[] = TABLE.map(([id, name, slots], i) => ({
  id,
  order: i + 1,
  unit: Number(id[0]),
  name,
  slots,
}));

export const MISSION_IDS: string[] = MISSIONS.map((m) => m.id);

/** 단원의 이름 (4장) */
export const UNIT_NAMES: Record<number, string> = {
  1: "다섯 음 만나기",
  2: "틀은 그대로",
  3: "같은 막대, 다른 집",
  4: "화음과 다섯 음",
  5: "파란 대나무",
};
export const UNITS = [1, 2, 3, 4, 5];

/** 판을 찾는다. 없으면 오류 */
export function missionOf(id: string): Mission {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) throw new Error(`판이 없다: ${id}`);
  return m;
}

/** 단원의 세 판 */
export function missionsOfUnit(unit: number): Mission[] {
  return MISSIONS.filter((m) => m.unit === unit);
}

/** 복습 판의 번호: "R1" … "R5" */
export function reviewId(unit: number): string {
  return `R${unit}`;
}

/** 복습 판의 번호면 단원을, 아니면 null을 돌려준다 */
export function reviewUnit(missionId: string): number | null {
  const m = /^R([1-5])$/.exec(missionId);
  return m ? Number(m[1]) : null;
}

/** 판의 이름. 복습 판은 "다시 숲으로"(L-35) */
export function missionName(missionId: string): string {
  return reviewUnit(missionId) !== null ? label("L-35") : missionOf(missionId).name;
}
