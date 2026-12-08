/** 기록, 열림, 저장 (설계서 6.6·6.7절 R-62~R-72, 12.1절). 모든 함수는 새 기록을 돌려주고 받은 것은 바꾸지 않는다. */
import { MISSIONS, MISSION_IDS, UNITS, missionOf, missionsOfUnit, reviewId, reviewUnit } from "./missions";
import { BASE_SEED } from "./rng";
import { firstOkCount, starsFor } from "./session";
import { makeReviewSheet, makeSheet } from "./sheet";
import type { ClassLink, Progress, Session, Settings, Sheet, SlotResult } from "./types";

/** 기기 저장소의 열쇠 (12.1절) */
export const SAVE_KEY = "penta-panda-v1";

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  backing: true,
  solfege: true,
  motion: "auto",
  earOnly: false,
};

/** 빈 기록 */
export function emptyProgress(): Progress {
  return {
    v: 1,
    stars: {},
    plays: {},
    slots: {},
    shoots: {},
    seen: { sound: false, intro: {} },
    settings: { ...DEFAULT_SETTINGS },
  };
}

// ---------- 열림 (R-64, R-65, R-70) ----------

/**
 * 열린 판 (R-64). 1-1판은 처음부터, 다른 판은 순번이 하나 앞인 판의 별이 하나 이상이면 열린다.
 * openUnits는 수업 링크의 open 값: 그 단원까지는 연 것처럼 본다.
 */
export function unlocked(p: Progress, openUnits: number = 0): string[] {
  return MISSIONS.filter((m, i) => {
    if (m.unit <= openUnits || i === 0) return true;
    const prev = MISSIONS[i - 1];
    return prev !== undefined && (p.stars[prev.id] ?? 0) >= 1;
  }).map((m) => m.id);
}

/** 복습 판이 열렸는가 (R-64): 그 단원 세 판의 별이 모두 하나 이상 */
export function reviewOpen(p: Progress, unit: number, openUnits: number = 0): boolean {
  if (unit <= openUnits) return true;
  return missionsOfUnit(unit).every((m) => (p.stars[m.id] ?? 0) >= 1);
}

/** 판을 열기 전에 만나기를 먼저 보여야 하는가 (R-65): 단원의 첫 판이고 그 단원의 만나기를 본 적이 없다 */
export function introDue(p: Progress, missionId: string): boolean {
  if (reviewUnit(missionId) !== null) return false;
  const m = missionOf(missionId);
  return missionsOfUnit(m.unit)[0]?.id === missionId && p.seen.intro[String(m.unit)] !== true;
}

/** 만나기를 보았다고 적는다 */
export function markIntroSeen(p: Progress, unit: number): Progress {
  return { ...p, seen: { ...p.seen, intro: { ...p.seen.intro, [String(unit)]: true } } };
}

/** 소리 안내(T-88)를 보였다고 적는다 */
export function markSoundSeen(p: Progress): Progress {
  return { ...p, seen: { ...p.seen, sound: true } };
}

/** 설정을 바꾼다 */
export function withSettings(p: Progress, patch: Partial<Settings>): Progress {
  return { ...p, settings: { ...p.settings, ...patch } };
}

/** 기록 지우기 (L-33, T-92): 별, 회차, 슬롯 기록, 죽순, 본 것이 모두 사라진다. 설정은 남긴다 */
export function clearRecords(p: Progress): Progress {
  return { ...emptyProgress(), settings: { ...p.settings } };
}

/** 모은 별의 수 (가장 많으면 45) */
export function totalStars(p: Progress): number {
  return MISSION_IDS.reduce((sum, id) => sum + (p.stars[id] ?? 0), 0);
}

/** 자란 죽순의 수 */
export function shootCount(p: Progress): number {
  return UNITS.filter((u) => p.shoots[String(u)] === true).length;
}

// ---------- 판을 시작할 때 (R-40, R-70) ----------

/**
 * 이번에 풀 문제지. 회차는 그 판을 시작한 횟수다.
 * 수업 링크의 seed가 있으면 씨앗의 바탕에 그 값을 쓰고 회차를 늘 0으로 센다.
 */
export function sheetFor(p: Progress, missionId: string, link: ClassLink = {}): Sheet {
  const attempt = link.seed !== undefined ? 0 : (p.plays[missionId] ?? 0);
  const base = link.seed ?? BASE_SEED;
  const unit = reviewUnit(missionId);
  return unit !== null ? makeReviewSheet(unit, attempt, p.slots, base) : makeSheet(missionId, attempt, base);
}

/** 판을 시작했다고 적는다. 도중에 나가도 다음 회차는 하나 올라간다 (7.5절) */
export function recordStart(p: Progress, missionId: string): Progress {
  return { ...p, plays: { ...p.plays, [missionId]: (p.plays[missionId] ?? 0) + 1 } };
}

// ---------- 판을 마쳤을 때 (R-62, R-63, R-67) ----------

/** 결과 화면에 보일 것 */
export interface Summary {
  missionId: string;
  /** 복습 판인가 */
  review: boolean;
  /** 본 문제의 수 */
  total: number;
  /** '한 번에' 맞힌 수 */
  firstOk: number;
  /** 별 둘의 문턱 ('한 번에'가 이만큼이면 둘) */
  threshold: number;
  /** 이번에 받은 별. 복습 판은 0 */
  stars: number;
  /** 이 판의 가장 많았던 별 (이번 것을 넣은 뒤) */
  best: number;
  /** 이번에 새로 열린 판 */
  opened: string[];
  /** 새 단원의 첫 판이 열렸으면 그 단원 (T-86), 아니면 null */
  unitOpened: number | null;
  /** 이번에 열린 복습 판의 단원, 아니면 null */
  reviewOpened: number | null;
  /** 복습 판에서 죽순의 조건(여섯 문제 이상 '한 번에')을 채웠는가 */
  shoot: boolean;
  /** 죽순이 이번에 처음 자랐는가 */
  shootNew: boolean;
}

/** 별 둘의 문턱: '한 번에' × 4 ≥ 문제 수 × 3이 되는 가장 작은 수 */
export function starThreshold(total: number): number {
  return Math.ceil((total * 3) / 4);
}

/**
 * 끝난 판을 기록에 적는다. 끝나지 않은 판은 적지 않고 오류를 낸다 (R-63).
 * 별은 판마다 가장 많았던 것을 남기고, 슬롯 기록은 가장 최근 것을 남긴다.
 */
export function applySession(p: Progress, s: Session): { progress: Progress; summary: Summary } {
  if (s.phase !== "done") throw new Error("끝난 판만 기록할 수 있다");
  const unit = reviewUnit(s.missionId);
  const review = unit !== null;
  const total = s.questions.length;
  const firstOk = firstOkCount(s);

  const slots = { ...p.slots };
  s.questions.forEach((q, i) => {
    const r = s.results[i];
    if (r) slots[q.slot] = r;
  });
  const next: Progress = { ...p, slots };

  let got = 0;
  let shoot = false;
  let shootNew = false;
  if (unit !== null) {
    shoot = firstOk >= 6;
    shootNew = shoot && p.shoots[String(unit)] !== true;
    if (shoot) next.shoots = { ...p.shoots, [String(unit)]: true };
  } else {
    got = starsFor(s);
    next.stars = { ...p.stars, [s.missionId]: Math.max(p.stars[s.missionId] ?? 0, got) };
  }

  const before = unlocked(p);
  const opened = unlocked(next).filter((id) => !before.includes(id));
  const firstOpened = opened[0];
  const openedMission = firstOpened !== undefined ? missionOf(firstOpened) : null;
  const unitOpened =
    openedMission !== null && missionsOfUnit(openedMission.unit)[0]?.id === openedMission.id ? openedMission.unit : null;
  const reviewOpened = UNITS.find((u) => !reviewOpen(p, u) && reviewOpen(next, u)) ?? null;

  return {
    progress: next,
    summary: {
      missionId: s.missionId,
      review,
      total,
      firstOk,
      threshold: starThreshold(total),
      stars: got,
      best: review ? 0 : (next.stars[s.missionId] ?? 0),
      opened,
      unitOpened,
      reviewOpened,
      shoot,
      shootNew,
    },
  };
}

// ---------- 읽기 (12.1절, R-72) ----------

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const SLOT_IDS = MISSIONS.flatMap((m) => m.slots.map((_, i) => `${m.id}#${i + 1}`));
const PLAY_IDS = [...MISSION_IDS, ...UNITS.map(reviewId)];
const UNIT_KEYS = UNITS.map(String);
const RESULTS = ["ok", "retry", "miss"];

/**
 * 저장된 글(또는 이미 읽은 값)을 기록으로 바꾼다. 오류를 내지 않는다.
 * 글이 깨졌거나, 버전이 다르거나, 큰 항목의 모양이 다르면 빈 기록을 돌려준다.
 * 큰 항목이 빠져 있으면 그 항목만 비워 두고, 작은 값 하나가 틀리면 그 값만 버린다.
 */
export function readProgress(raw: unknown): Progress {
  const out = emptyProgress();
  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      return out;
    }
  }
  if (!isRecord(data) || data.v !== 1) return out;

  const part = (key: string): Record<string, unknown> | null | undefined => {
    const v = data[key];
    if (v === undefined) return undefined;
    return isRecord(v) ? v : null;
  };
  const stars = part("stars");
  const plays = part("plays");
  const slots = part("slots");
  const shoots = part("shoots");
  const seen = part("seen");
  const settings = part("settings");
  if ([stars, plays, slots, shoots, seen, settings].includes(null)) return out;

  for (const id of MISSION_IDS) {
    const v = stars?.[id];
    if (v === 1 || v === 2 || v === 3) out.stars[id] = v;
  }
  for (const id of PLAY_IDS) {
    const v = plays?.[id];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0) out.plays[id] = v;
  }
  for (const id of SLOT_IDS) {
    const v = slots?.[id];
    if (typeof v === "string" && RESULTS.includes(v)) out.slots[id] = v as SlotResult;
  }
  for (const u of UNIT_KEYS) {
    if (shoots?.[u] === true) out.shoots[u] = true;
  }
  if (seen) {
    if (seen.sound === true) out.seen.sound = true;
    const intro = seen.intro;
    if (isRecord(intro)) {
      for (const u of UNIT_KEYS) if (intro[u] === true) out.seen.intro[u] = true;
    }
  }
  if (settings) {
    if (typeof settings.sound === "boolean") out.settings.sound = settings.sound;
    if (typeof settings.backing === "boolean") out.settings.backing = settings.backing;
    if (typeof settings.solfege === "boolean") out.settings.solfege = settings.solfege;
    if (settings.motion === "auto" || settings.motion === "on" || settings.motion === "off") {
      out.settings.motion = settings.motion;
    }
    if (typeof settings.earOnly === "boolean") out.settings.earOnly = settings.earOnly;
  }
  return out;
}
