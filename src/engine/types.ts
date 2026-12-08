/** 자료의 모양 (설계서 7.3절). */

/** 메이저 펜타토닉, 마이너 펜타토닉, 블루스 스케일 */
export type Kind = "M" | "m" | "b";
/** 화음의 종류 */
export type Quality = "M" | "m";
/** "C:M", "F#:m", "Bb:b" — 집 이름과 종류 */
export type ScaleId = string;
/** 자리 0~12 */
export type Cell = number;
/** 숲 창의 네 가지 (R-13) */
export type Variant = "A1" | "A2" | "B1" | "B2";
/** 다섯 음의 계이름 */
export type Solfege = "도" | "레" | "미" | "솔" | "라";

/** 창 (R-10~R-13). 자리 k의 음은 base + k */
export interface Window {
  /** 자리 0의 MIDI 번호 (68~79) */
  base: number;
  kind: "home" | "forest";
  /** 숲 창일 때 */
  variant?: Variant;
}

/** 주문 문장: 틀의 번호(O-xx)와 넣을 값 */
export interface Order {
  id: string;
  vars: Record<string, string>;
}

interface QBase {
  /** "2-1#3" — 판과 슬롯 번호. 복습 판의 문제도 원래 판의 슬롯 번호를 갖는다 */
  slot: string;
  order: Order;
  /** 다시 풀기 문제 (R-61) */
  retry?: true;
}

interface OnXylophone {
  window: Window;
  /** 처음에 서 있는 자리 */
  stand: Cell[];
}

/** 빼기: 일곱 막대에서 두 개를 먹인다 */
export interface Q01 extends QBase, OnXylophone {
  type: "Q-01";
  scale: ScaleId;
  locked: Cell[];
  free: Cell[];
  answer: Cell[];
}

/** 세우기 (Q-02 펜타토닉, Q-13 블루스 스케일) */
export interface Q02 extends QBase, OnXylophone {
  type: "Q-02" | "Q-13";
  scale: ScaleId;
  /** 더 세워야 하는 막대의 수 */
  need: number;
  answer: Cell[];
}

/** 끼어든 막대 찾기 */
export interface Q03a extends QBase, OnXylophone {
  type: "Q-03a";
  scale: ScaleId;
  choices: Cell[];
  answer: Cell;
}

/** 어긋난 막대 찾기 */
export interface Q03b extends QBase, OnXylophone {
  type: "Q-03b";
  scale: ScaleId;
  choices: Cell[];
  answer: Cell;
  /** 어긋난 막대의 제자리 */
  homeCell: Cell;
}

/** 이름 붙이기 (깃발이 있음) */
export interface Q04a extends QBase, OnXylophone {
  type: "Q-04a";
  scale: ScaleId;
  options: ScaleId[];
  answer: ScaleId;
}

/** 이름 두 개 (숲 창) */
export interface Q04b extends QBase, OnXylophone {
  type: "Q-04b";
  /** 다섯 음의 묶음 (메이저 이름) */
  set: ScaleId;
  options: ScaleId[];
  /** 정답 두 이름 (글자 차례로 늘어놓은 것) */
  answer: ScaleId[];
}

/** 집 찾기 (숲 창) */
export interface Q05 extends QBase, OnXylophone {
  type: "Q-05";
  set: ScaleId;
  ask: Quality;
  choices: Cell[];
  answer: Cell;
}

/** 나란한 짝 */
export interface Q06 extends QBase, OnXylophone {
  type: "Q-06";
  scale: ScaleId;
  options: ScaleId[];
  answer: ScaleId;
  /** 집이 같은 짝 (오답 보기) */
  sameHome: ScaleId;
}

/** 두 음계의 사이. 답은 0 = 음이 같음, 1 = 집이 같음, 2 = 둘 다 아님 */
export interface Q07 extends QBase {
  type: "Q-07";
  pair: [ScaleId, ScaleId];
  /** 보기의 글 번호 (L-22, L-23, L-24). 차례가 고정이다 */
  options: string[];
  answer: number;
}

/** 낱말 문제 */
export interface Q08 extends QBase {
  type: "Q-08";
  /** 낱말 줄기 (W-xx) */
  stem: string;
  scale?: ScaleId;
  options: string[];
  answer: string;
}

/** 메아리 */
export interface Q09 extends QBase, OnXylophone {
  type: "Q-09";
  scale: ScaleId;
  /** 가락에 쓰는 자리 */
  cells: Cell[];
  /** 가락 */
  answer: Cell[];
}

/** 숨은 화음 (숲 창) */
export interface Q10 extends QBase, OnXylophone {
  type: "Q-10";
  set: ScaleId;
  quality: Quality;
  /** 화음 기호 ("C", "Am") */
  chord: string;
  answer: Cell[];
}

/** 화음에 꼭 맞는 다섯 음 */
export interface Q11 extends QBase, OnXylophone {
  type: "Q-11";
  chord: string;
  /** 화음 근음의 음높이류 (C = 0 … B = 11) */
  root: number;
  quality: Quality;
  options: ScaleId[];
  answer: ScaleId;
  /** 진행 띠의 화음 기호 세 개 (4-3판) */
  progression?: string[];
}

/** 파란 막대의 자리 */
export interface Q12 extends QBase, OnXylophone {
  type: "Q-12";
  /** 마이너 펜타토닉 */
  scale: ScaleId;
  choices: Cell[];
  answer: Cell;
}

/** 안팎. 답은 0 = 안, 1 = 밖 */
export interface Q14 extends QBase, OnXylophone {
  type: "Q-14";
  scale: ScaleId;
  /** 깜빡이는 막대 */
  cell: Cell;
  /** 보기의 글 번호 (L-20, L-21). 차례가 고정이다 */
  options: string[];
  answer: number;
}

/** 계이름이나 번호로 막대 가리키기 */
export interface Q15 extends QBase, OnXylophone {
  type: "Q-15";
  scale: ScaleId;
  naming: "sol" | "num";
  /** 물어보는 이름 ("솔", "5음") */
  what: string;
  /** 정답으로 치는 자리 (집을 물으면 0과 12) */
  answer: Cell[];
}

export type Question =
  | Q01
  | Q02
  | Q03a
  | Q03b
  | Q04a
  | Q04b
  | Q05
  | Q06
  | Q07
  | Q08
  | Q09
  | Q10
  | Q11
  | Q12
  | Q14
  | Q15;

export type QType = Question["type"];

/** 화면이 엔진에 내는 답. 문제 종류마다 모양이 다르다 (judge의 설명을 볼 것) */
export type Answer = number | number[] | string | string[];

/** 판정 (R-50~R-58) */
export interface Judgement {
  result: "ok" | "wrong";
  /** 안내 문장 번호 (T-xx) */
  guide: string;
  /** 문장에 넣을 값 */
  vars?: Record<string, string>;
  /** 붙은 쌍 (Q-01, Q-02) */
  marks?: [Cell, Cell][];
  /** 메아리에서 달랐던 차례 (1부터) */
  wrongAt?: number;
}

/** 정답 공개 (R-58) */
export interface Reveal {
  guide: string;
  vars?: Record<string, string>;
  /** 낱말 문제의 풀이 */
  note?: string;
}

/** 한 번에, 다시, 놓침 (R-60) */
export type SlotResult = "ok" | "retry" | "miss";

/** 슬롯 (부록 A). 문제 종류와 풀 */
export interface Slot {
  kind:
    | "remove"
    | "build"
    | "extra"
    | "shift"
    | "word"
    | "inout"
    | "inout2"
    | "inout2b"
    | "point"
    | "echo"
    | "home"
    | "rel"
    | "two"
    | "pair"
    | "nameflag"
    | "hidden"
    | "fit"
    | "prog"
    | "blue";
  pool?: ScaleId[];
  stems?: string[];
  mode?: "dia" | "any" | "adj" | "pent" | "blues";
  naming?: "sol" | "num";
  cells?: Cell[] | "all";
  length?: number;
  must?: Cell[];
  /** '새 음계 먼저' (R-43) */
  fresh?: boolean;
  ask?: Quality | "any";
  quality?: Quality | "any";
  roots?: number[];
  keys?: number[];
  idx?: number;
}

/** 문제지를 만들고 난 뒤의 상태. 다시 풀기 문제를 이어서 만드는 데 쓴다 (R-61) */
export interface SheetCarry {
  /** 난수의 상태 */
  rng: number;
  /** 이 판에서 나온 음계 (R-43) */
  used: ScaleId[];
  /** 이 판에서 나온 문제 (R-44) */
  keys: string[];
  memo: {
    inout2?: [ScaleId, boolean];
    prog?: [number, Quality][];
    /** 음계마다 이미 쓴 자리 (R-47) */
    cells: Record<string, Cell[]>;
    /** 음계마다 이미 물은 막대 (R-47) */
    point: Record<string, Cell[]>;
  };
  /** 문제 차례대로의 슬롯 (복습 판은 풀어 쓴 슬롯) */
  slots: Slot[];
}

/** 문제지 */
export interface Sheet {
  /** "1-1" … "5-3", 복습 판은 "R1" … "R5" */
  missionId: string;
  /** 회차 */
  attempt: number;
  /** 씨앗의 바탕 (수업 링크의 seed를 쓰면 그 값) */
  base: number;
  questions: Question[];
  carry: SheetCarry;
}

/** 한 판의 진행 (R-60~R-62, 7.5절) */
export interface Session {
  sheet: Sheet;
  missionId: string;
  attempt: number;
  /** 본 문제 */
  questions: Question[];
  /** 다시 풀기 문제. 본 문제가 끝날 때 만든다 */
  retryQuestions: Question[];
  /** 지금 문제의 번호 (본 문제 안에서, 또는 다시 풀기 문제 안에서) */
  index: number;
  /** 지금 문제에서 답한 횟수 */
  tries: number;
  /** [다음]을 기다리는 중 (정답이었거나 정답을 공개했다) */
  waiting: boolean;
  /** 본 문제의 결과 */
  results: SlotResult[];
  /** 다시 풀 슬롯 (최대 2) */
  retryQueue: string[];
  phase: "main" | "retry" | "done";
  /** 틀 보기나 수첩을 썼는가 (R-25, R-26) */
  usedHelp: boolean;
}

/** 설정 (8.10절) */
export interface Settings {
  sound: boolean;
  backing: boolean;
  solfege: boolean;
  /** 움직임 줄이기: 기기 설정을 따름 / 켬 / 끔 */
  motion: "auto" | "on" | "off";
  earOnly: boolean;
}

/** 기기에 저장하는 기록 (12.1절) */
export interface Progress {
  v: 1;
  /** 판마다 가장 많았던 별 */
  stars: Record<string, number>;
  /** 판마다 시작한 횟수 */
  plays: Record<string, number>;
  /** 슬롯마다 가장 최근의 결과 */
  slots: Record<string, SlotResult>;
  /** 죽순을 받은 단원 */
  shoots: Record<string, boolean>;
  seen: { sound: boolean; intro: Record<string, boolean> };
  settings: Settings;
}

/** 수업 링크에서 읽은 값 (R-70). 틀린 항목은 들어 있지 않다 */
export interface ClassLink {
  open?: number;
  seed?: number;
  soundOff?: true;
  stage?: string;
}
