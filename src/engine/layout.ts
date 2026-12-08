/**
 * 화면 치수의 계산 (설계서 8.4·8.5절, 9.2·9.3절, R-14, R-90).
 * 폰에서 확인한 뒤에 치수를 고칠 때는 이 파일의 값만 고친다(설계서의 표와 함께).
 * 단위는 모두 px.
 */
import type { Cell, QType } from "./types";

/** 판 화면의 배치 다섯 가지 (8.4절): 가·나·다·라·마 */
export type Arrangement = "ga" | "na" | "da" | "ra" | "ma";

/** 문제 종류마다의 배치 */
export const ARRANGEMENT: Record<QType, Arrangement> = {
  "Q-02": "ga",
  "Q-13": "ga",
  "Q-09": "ga",
  "Q-04a": "na",
  "Q-04b": "na",
  "Q-06": "na",
  "Q-11": "na",
  "Q-14": "da",
  "Q-01": "ra",
  "Q-03a": "ra",
  "Q-03b": "ra",
  "Q-05": "ra",
  "Q-10": "ra",
  "Q-12": "ra",
  "Q-15": "ra",
  "Q-07": "ma",
  "Q-08": "ma",
};

/** 구역의 높이와 여백 (8.1·8.4절) */
export const SIZES = {
  /** 화면 폭이 이보다 넓으면 가운데 이만큼만 쓴다 (R-95) */
  maxWidth: 480,
  /** 본문의 좌우 여백 */
  pageSide: 16,
  /** 실로폰의 좌우 여백 */
  xyloSide: 8,
  head: 48,
  /** 주문 칸 (두 줄) */
  order: 68,
  /** 배치 마의 주문 칸 (세 줄) */
  orderTall: 94,
  guide: 72,
  confirm: 60,
  bottom: 8,
  /** 보기·도구 칸 */
  tools: { ga: 48, na: 112, da: 52, ra: 0, ma: 216 },
  xyloMin: 168,
  xyloMax: 248,
  /** Q-07의 판정 뒤에 보기 칸 자리에 놓는 실로폰의 가장 큰 높이 */
  pairXyloMax: 216,
  /** 깃발 줄 (실로폰의 맨 위) */
  flagRow: 22,
  /** 계이름 줄 (실로폰의 맨 아래) */
  solfegeRow: 24,
  /** 단추와 보기의 가장 작은 높이 (R-90) */
  touch: 44,
} as const;

/** 배치마다 실로폰을 뺀 높이의 합 (8.4절): 304, 368, 308, 256, 498 */
export const FIXED: Record<Arrangement, number> = {
  ga: SIZES.head + SIZES.order + SIZES.guide + SIZES.tools.ga + SIZES.confirm + SIZES.bottom,
  na: SIZES.head + SIZES.order + SIZES.guide + SIZES.tools.na + SIZES.confirm + SIZES.bottom,
  da: SIZES.head + SIZES.order + SIZES.guide + SIZES.tools.da + SIZES.confirm + SIZES.bottom,
  ra: SIZES.head + SIZES.order + SIZES.guide + SIZES.tools.ra + SIZES.confirm + SIZES.bottom,
  ma: SIZES.head + SIZES.orderTall + SIZES.guide + SIZES.tools.ma + SIZES.confirm + SIZES.bottom,
};

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** 쓰는 화면 폭: 480을 넘으면 480 */
export function usedWidth(viewWidth: number): number {
  return Math.min(viewWidth, SIZES.maxWidth);
}

/** 실로폰의 폭 = 쓰는 화면 폭 − 16 */
export function xyloWidth(viewWidth: number): number {
  return usedWidth(viewWidth) - 2 * SIZES.xyloSide;
}

/** 칸 폭 = 실로폰의 폭 ÷ 13 */
export function cellWidth(viewWidth: number): number {
  return xyloWidth(viewWidth) / 13;
}

/**
 * 실로폰의 높이 = 화면 높이 − 고정 높이의 합. 168~248로 자른다. 배치 마에는 실로폰이 없다(0).
 * 168로 잘렸으면 화면을 세로로 스크롤하고 확인 줄을 화면 아래에 붙여 둔다.
 */
export function xyloHeight(viewHeight: number, arrangement: Arrangement): number {
  if (arrangement === "ma") return 0;
  return clamp(viewHeight - FIXED[arrangement], SIZES.xyloMin, SIZES.xyloMax);
}

/** Q-07의 판정 뒤에 보기 칸 자리에 놓는 실로폰의 높이 (168~216) */
export function pairXyloHeight(viewHeight: number): number {
  const rest = SIZES.head + SIZES.orderTall + SIZES.guide + SIZES.confirm + 2 * SIZES.bottom;
  return clamp(viewHeight - rest, SIZES.xyloMin, SIZES.pairXyloMax);
}

/** 막대 하나의 자리와 크기 (9.2절). 실로폰 칸의 왼쪽 위가 (0, 0) */
export interface BarBox {
  /** 막대의 왼쪽 */
  x: number;
  width: number;
  /** 막대의 위쪽 */
  top: number;
  length: number;
  /** 칸의 가운데 */
  centerX: number;
}

/**
 * 막대의 자리와 크기 (9.2·9.3절).
 * 뒷줄 막대는 위에서 22px 아래에서 시작하고 길이는 0.46 × 높이 − 자리,
 * 앞줄 막대는 아래에서 24px 위에서 끝나고 길이는 0.52 × 높이 − 자리. 선 막대는 4px 올라온다.
 */
export function barBox(width: number, height: number, cell: Cell, back: boolean, up: boolean): BarBox {
  const w = width / 13;
  const length = (back ? 0.46 : 0.52) * height - cell;
  const top = (back ? SIZES.flagRow : height - SIZES.solfegeRow - length) - (up ? 4 : 0);
  return { x: cell * w + 1.5, width: w - 3, top, length, centerX: (cell + 0.5) * w };
}

/** 누르는 구역 (가로 범위). 높이는 실로폰 전체다 */
export interface Zone {
  cell: Cell;
  left: number;
  right: number;
}

/** 세우기·고르기 모드의 누르는 구역 (R-90): 칸 폭 × 실로폰 높이 전체 */
export function setZones(width: number): Zone[] {
  const w = width / 13;
  return Array.from({ length: 13 }, (_, cell) => ({ cell, left: cell * w, right: (cell + 1) * w }));
}

/**
 * 연주 모드의 누르는 구역 (R-14, 9.3절): 선 막대만 누를 수 있고,
 * 이웃한 두 선 막대의 가운데가 경계다. 맨 왼쪽은 실로폰의 왼쪽 끝부터, 맨 오른쪽은 오른쪽 끝까지.
 */
export function playZones(width: number, up: readonly Cell[]): Zone[] {
  const w = width / 13;
  const cells = up.slice().sort((a, b) => a - b);
  return cells.map((cell, i) => {
    const prev = cells[i - 1];
    const next = cells[i + 1];
    return {
      cell,
      left: prev === undefined ? 0 : ((prev + cell) / 2 + 0.5) * w,
      right: next === undefined ? width : ((cell + next) / 2 + 0.5) * w,
    };
  });
}
