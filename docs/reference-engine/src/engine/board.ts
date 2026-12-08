/**
 * 실로폰의 모습 (설계서 9.2~9.4절, R-08, R-09).
 * 문제의 처음 모습("ask")과 판정 뒤의 모습("done")을 돌려준다.
 * 답하는 도중의 모습(세운 막대, 고른 막대, 틀림 표시)은 화면이 이 위에 덧입힌다.
 */
import {
  CELLS,
  barName,
  degreeName,
  forestCells,
  homeWindow,
  isBlackKey,
  kindOf,
  mod,
  neutralLabel,
  pitchClass,
  pretty,
  rootOf,
  scaleId,
  scaleName,
  solfegeName,
} from "./music";
import type { Cell, Kind, Q07, Question, ScaleId, Solfege, Window } from "./types";

export interface BarView {
  /** 자리 0~12 */
  cell: Cell;
  midi: number;
  /** 흰 건반의 음은 앞줄, 검은 건반의 음은 뒷줄 (R-10) */
  row: "front" | "back";
  /** 서 있는가 */
  up: boolean;
  /** 이름표. 한 줄 또는 두 줄(위에 ♯ 이름, 아래에 ♭ 이름). 숨길 때는 빈 목록 */
  label: string[];
  /** 계이름 (판정 뒤, 만나기, 놀이터). 설정에서 계이름 표시를 끄면 degree를 대신 보인다 */
  solfege: Solfege | null;
  /** 번호 ("1", "♭3", "♭5") */
  degree: string | null;
  /** 깃발 */
  flag: boolean;
  /** 잠금 (Q-01의 으뜸화음) */
  lock: boolean;
  /** 빛남 */
  glow: boolean;
  /** 깜빡임 (Q-14의 막대) */
  blink: boolean;
  /** 파란 막대 (블루 노트) */
  blue: boolean;
}

export interface Board {
  window: Window;
  /** "set" = 세우기·고르기 모드, "play" = 연주 모드 (R-14) */
  mode: "set" | "play";
  bars: BarView[];
  /** 실로폰 위에 적는 이름 (Q-07의 판정 뒤) */
  caption?: string;
}

/** 판정 전에 집 막대에 주문의 이름을 적는 문제 (R-08) */
const NAMED = ["Q-01", "Q-02", "Q-13", "Q-03a", "Q-03b", "Q-06", "Q-12", "Q-14", "Q-11"];

function emptyBoard(window: Window, mode: "set" | "play"): Board {
  const bars: BarView[] = [];
  for (let k = 0; k <= 12; k++) {
    const midi = window.base + k;
    bars.push({
      cell: k,
      midi,
      row: isBlackKey(midi) ? "back" : "front",
      up: false,
      label: neutralLabel(midi),
      solfege: null,
      degree: null,
      flag: false,
      lock: false,
      glow: false,
      blink: false,
      blue: false,
    });
  }
  return { window, mode, bars };
}

const shortDegree = (kind: Kind, cell: Cell): string | null => degreeName(kind, cell)?.replace("음", "") ?? null;

/**
 * 문제의 실로폰. phase가 "ask"면 처음 모습, "done"이면 판정 뒤(정답이었거나 정답을 공개한 뒤)의 모습.
 * 실로폰이 없는 문제(Q-08, 판정 전의 Q-07)는 null. Q-07의 판정 뒤는 pairBoards를 쓴다.
 */
export function boardFor(q: Question, phase: "ask" | "done"): Board | null {
  if (q.type === "Q-07" || q.type === "Q-08") return null;
  const done = phase === "done";
  const t = q.type;
  const forest = q.window.kind === "forest";
  const board = emptyBoard(q.window, t === "Q-09" || t === "Q-15" ? "play" : "set");
  const bars = board.bars;
  const bar = (c: Cell): BarView => bars[c] as BarView;

  const s: ScaleId | null = q.type === "Q-11" ? q.answer : "scale" in q ? q.scale : null;
  const scaleCells = s ? [...CELLS[kindOf(s)], 12] : [];

  // 서 있는 막대
  let up: Cell[];
  switch (q.type) {
    case "Q-01":
      up = done ? scaleCells : q.stand;
      break;
    case "Q-02":
    case "Q-13":
      up = done ? [0, 12, ...q.answer] : q.stand;
      break;
    case "Q-03a":
    case "Q-03b":
      up = done ? scaleCells : q.stand;
      break;
    case "Q-11":
      up = done ? scaleCells : q.stand;
      break;
    case "Q-12":
      up = done ? [...q.stand, 6] : q.stand;
      break;
    case "Q-14":
      up = done ? scaleCells : q.stand;
      break;
    default:
      up = q.stand;
  }
  for (const c of up) bar(c).up = true;

  // 깃발
  let flags: Cell[] = forest ? [] : [0, 12];
  if (t === "Q-09" || t === "Q-11") flags = flags.filter((c) => bar(c).up);
  if (q.type === "Q-05" && done) flags = [q.answer];
  if (q.type === "Q-06" && done) flags = [kindOf(q.scale) === "M" ? 9 : 3];
  for (const c of flags) bar(c).flag = true;

  // 잠금, 깜빡임, 빛남
  if (!done) {
    if (q.type === "Q-01") for (const c of q.locked) bar(c).lock = true;
    if (q.type === "Q-14") bar(q.cell).blink = true;
    if (q.type === "Q-11") for (const c of up) bar(c).glow = true;
  } else {
    if (q.type === "Q-03a") bar(q.answer).glow = true;
    if (q.type === "Q-03b") bar(q.homeCell).glow = true;
    if (q.type === "Q-05") bar(q.answer).glow = true;
    if (q.type === "Q-10") for (const c of q.answer) bar(c).glow = true;
    if (q.type === "Q-11") for (const c of q.stand) bar(c).glow = true;
    if (q.type === "Q-14") bar(q.cell).glow = true;
    if (q.type === "Q-15") for (const c of q.answer) bar(c).glow = true;
  }

  // 이름표와 계이름 (R-08, R-09)
  const labelScale = q.type === "Q-12" && done ? scaleId(rootOf(q.scale), "b") : s;
  const labelKind = labelScale ? kindOf(labelScale) : null;
  for (const b of bars) {
    if (t === "Q-15" && !done) {
      b.label = [];
      continue;
    }
    const cell = b.cell % 12;
    const inScale = !forest && labelScale !== null && labelKind !== null && CELLS[labelKind].includes(cell);
    if (done && inScale && b.up && labelScale !== null && labelKind !== null) {
      b.label = [barName(labelScale, b.cell)];
      b.solfege = solfegeName(labelKind, cell);
      b.degree = shortDegree(labelKind, cell);
    } else if (!done && !forest && s !== null && (b.cell === 0 || b.cell === 12) && NAMED.includes(t)) {
      b.label = [pretty(rootOf(s))];
    }
  }
  if (labelKind === "b" && bar(6).up && (done || t === "Q-09")) bar(6).blue = true;
  if (forest && done && q.window.variant) {
    const fc = forestCells(q.window.variant);
    for (const name of Object.keys(fc) as Solfege[]) bar(fc[name]).solfege = name;
  }
  return board;
}

/**
 * Q-07의 판정 뒤: 두 음계를 첫 음계의 집 창에 차례로 세운 모습 둘.
 * 화면은 둘을 1.6초마다 번갈아 보인다.
 */
export function pairBoards(q: Q07): [Board, Board] {
  const first = q.pair[0];
  const make = (cur: ScaleId): Board => {
    const board = emptyBoard(homeWindow(first), "set");
    const kind = kindOf(cur);
    const off = mod(pitchClass(rootOf(cur)) - pitchClass(rootOf(first)), 12);
    for (const c of CELLS[kind]) {
      const at = (off + c) % 12;
      for (const cell of at === 0 ? [0, 12] : [at]) {
        const b = board.bars[cell] as BarView;
        b.up = true;
        b.label = [barName(cur, c)];
        b.solfege = solfegeName(kind, c);
        b.degree = shortDegree(kind, c);
      }
    }
    for (const cell of off === 0 ? [0, 12] : [off]) (board.bars[cell] as BarView).flag = true;
    board.caption = scaleName(cur);
    return board;
  };
  return [make(q.pair[0]), make(q.pair[1])];
}

/**
 * 만나기와 놀이터의 실로폰: 음계가 서 있고, 처음부터 그 조의 이름표와 계이름이 보인다 (R-08의 예외).
 */
export function scaleBoard(s: ScaleId, mode: "set" | "play" = "play"): Board {
  const board = emptyBoard(homeWindow(s), mode);
  const kind = kindOf(s);
  for (const c of [...CELLS[kind], 12]) {
    const b = board.bars[c] as BarView;
    b.up = true;
    b.label = [barName(s, c)];
    b.solfege = solfegeName(kind, c);
    b.degree = shortDegree(kind, c);
  }
  (board.bars[0] as BarView).flag = true;
  (board.bars[12] as BarView).flag = true;
  if (kind === "b") (board.bars[6] as BarView).blue = true;
  return board;
}
