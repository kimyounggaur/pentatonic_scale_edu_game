/** 판정과 정답 공개 (설계서 6.5절, R-50~R-58). */
import {
  CELLS,
  barName,
  chordSpell,
  chordTones,
  degreeName,
  kindOf,
  neutralName,
  numSort,
  pitchClasses,
  scaleName,
  without,
} from "./music";
import { guideTemplate, placeholders, relationText, stem, text } from "./texts";
import type { Answer, Cell, Judgement, Q09, Question, Reveal, ScaleId } from "./types";

// ---------- 답의 모양 ----------
//  Q-01, Q-02, Q-13, Q-10  자리의 목록
//  Q-03a, Q-03b, Q-05, Q-12, Q-15  자리 하나
//  Q-04a, Q-06, Q-11  음계 번호("C:M"),  Q-08  보기의 글
//  Q-04b  음계 번호 둘
//  Q-07, Q-14  보기의 차례(0부터)
//  Q-09  누른 자리의 차례

function asCells(a: Answer): Cell[] {
  if (!Array.isArray(a) || a.some((x) => typeof x !== "number")) throw new TypeError("자리의 목록이어야 한다");
  return a as Cell[];
}
function asNumber(a: Answer): number {
  if (typeof a !== "number") throw new TypeError("수 하나여야 한다");
  return a;
}
function asString(a: Answer): string {
  if (typeof a !== "string") throw new TypeError("글 하나여야 한다");
  return a;
}
function asStrings(a: Answer): string[] {
  if (!Array.isArray(a) || a.some((x) => typeof x !== "string")) throw new TypeError("글의 목록이어야 한다");
  return a as string[];
}

const same = (a: readonly (number | string)[], b: readonly (number | string)[]): boolean =>
  a.length === b.length && a.every((x, i) => x === b[i]);

/** 한 칸 차이로 붙은 쌍 (R-51, R-52). 바람 연주에서도 쓴다 */
export function hasAdjacent(cells: readonly Cell[]): [Cell, Cell][] {
  const c = numSort(Array.from(new Set(cells)));
  const out: [Cell, Cell][] = [];
  for (let i = 0; i + 1 < c.length; i++) {
    if ((c[i + 1] as number) - (c[i] as number) === 1) out.push([c[i] as number, c[i + 1] as number]);
  }
  return out;
}

/** 고른 음계에 없는 화음음 가운데 처음 것 (근음·3음·5음 차례, R-54) */
function missingTone(option: ScaleId, root: number, quality: "M" | "m"): number | null {
  const tones = chordTones(root, quality);
  const have = pitchClasses(option);
  for (let i = 0; i < 3; i++) if (!have.includes(tones[i] as number)) return i;
  return null;
}

const TONE_NAMES = ["근음", "3음", "5음"];

/** 안내 문장에 넣을 값. 틀에 있는 자리의 값만 돌려준다 */
function guideVars(code: string, q: Question, extra: Record<string, string> = {}): Record<string, string> | undefined {
  const all: Record<string, string> = { ...extra };
  switch (q.type) {
    case "Q-01":
      all.a = barName(q.scale, q.answer[0] as Cell);
      all.b = barName(q.scale, q.answer[1] as Cell);
      break;
    case "Q-03a":
      all.bar = barName(q.scale, q.answer);
      break;
    case "Q-03b":
      all.bar = barName(q.scale, q.answer);
      all.dir = q.homeCell < q.answer ? "왼쪽" : "오른쪽";
      break;
    case "Q-04a":
    case "Q-06":
    case "Q-11":
      all.name = scaleName(q.answer);
      break;
    case "Q-04b":
      all.name = scaleName(q.answer[0] as ScaleId);
      all.name2 = scaleName(q.answer[1] as ScaleId);
      break;
    case "Q-05":
      all.bar = neutralName(q.window.base + q.answer);
      break;
    case "Q-07":
      all.rel = relationText(q.answer);
      break;
    case "Q-08":
      all.opt = q.answer;
      break;
    case "Q-10":
      all.chord = q.chord;
      break;
    case "Q-14":
      all.bar = barName(q.scale, q.cell);
      all.deg = degreeName(kindOf(q.scale), q.cell) ?? "";
      break;
    case "Q-15":
      all.what = q.naming === "num" ? q.what : `'${q.what}'`;
      break;
    default:
      break;
  }
  const out: Record<string, string> = {};
  let any = false;
  for (const key of placeholders(guideTemplate(code))) {
    const v = extra[key] ?? all[key];
    if (v !== undefined) {
      out[key] = v;
      any = true;
    }
  }
  return any ? out : undefined;
}

function verdict(result: "ok" | "wrong", guide: string, q: Question, rest: Partial<Judgement> = {}, extra: Record<string, string> = {}): Judgement {
  const j: Judgement = { result, guide };
  const vars = guideVars(guide, q, extra);
  if (vars) j.vars = vars;
  return { ...j, ...rest };
}

/** 답할 수 있는 횟수 (R-50): 보기가 둘인 문제는 한 번, 그 밖에는 두 번 */
export function attemptsAllowed(q: Question): number {
  return "options" in q && q.options.length === 2 ? 1 : 2;
}

/**
 * 판정 (R-51~R-57). 답의 모양은 이 파일의 맨 위에 적혀 있다.
 * 첫 오답의 안내(guide)는 정답을 말하지 않는다.
 */
export function judge(q: Question, answer: Answer): Judgement {
  switch (q.type) {
    case "Q-01": {
      const ans = asCells(answer);
      if (same(numSort(ans), q.answer)) return verdict("ok", "T-12", q);
      return verdict("wrong", "T-30", q, { marks: hasAdjacent(without(q.stand, ans)) });
    }
    case "Q-02":
    case "Q-13": {
      const ans = asCells(answer);
      if (same(numSort(ans), q.answer)) return verdict("ok", q.type === "Q-02" ? "T-13" : "T-22", q);
      if (q.type === "Q-13") {
        const all4 = CELLS.m.slice(1).every((c) => ans.includes(c));
        return verdict("wrong", all4 ? "T-35" : "T-36", q);
      }
      const k = kindOf(q.scale);
      if (same(numSort(ans), CELLS[k === "M" ? "m" : "M"].slice(1))) return verdict("wrong", k === "M" ? "T-33" : "T-34", q);
      const adj = hasAdjacent([...ans, 0, 12]);
      if (adj.length) return verdict("wrong", "T-31", q, { marks: adj });
      return verdict("wrong", "T-32", q);
    }
    case "Q-03a":
    case "Q-03b":
      if (asNumber(answer) === q.answer) return verdict("ok", q.type === "Q-03a" ? "T-14" : "T-15", q);
      return verdict("wrong", "T-37", q);
    case "Q-04a":
      return asString(answer) === q.answer ? verdict("ok", "T-11", q) : verdict("wrong", "T-40", q);
    case "Q-04b":
      return same(asStrings(answer).slice().sort(), q.answer) ? verdict("ok", "T-11", q) : verdict("wrong", "T-39", q);
    case "Q-05":
      if (asNumber(answer) === q.answer) return verdict("ok", "T-16", q);
      return verdict("wrong", q.ask === "M" ? "T-41" : "T-42", q);
    case "Q-06": {
      const ans = asString(answer);
      if (ans === q.answer) return verdict("ok", "T-17", q);
      return verdict("wrong", ans === q.sameHome ? "T-43" : "T-44", q);
    }
    case "Q-07":
      return asNumber(answer) === q.answer ? verdict("ok", "T-11", q) : verdict("wrong", "T-45", q);
    case "Q-08":
      return asString(answer) === q.answer ? verdict("ok", "T-11", q) : verdict("wrong", "T-46", q);
    case "Q-09": {
      const ans = asCells(answer);
      const n = Math.min(ans.length, q.answer.length);
      let wrongAt = 0;
      for (let i = 0; i < n && !wrongAt; i++) if (ans[i] !== q.answer[i]) wrongAt = i + 1;
      if (!wrongAt && ans.length === q.answer.length) return verdict("ok", "T-18", q);
      if (!wrongAt) wrongAt = ans.length + 1;
      return verdict("wrong", "T-47", q, { wrongAt }, { n: String(wrongAt) });
    }
    case "Q-10": {
      const ans = asCells(answer);
      if (same(numSort(ans), q.answer)) return verdict("ok", "T-19", q);
      const hit = Array.from(new Set(ans)).filter((c) => q.answer.includes(c)).length;
      if (hit === 2) return verdict("wrong", "T-48", q);
      return verdict("wrong", q.quality === "M" ? "T-49" : "T-50", q);
    }
    case "Q-11": {
      const ans = asString(answer);
      if (ans === q.answer) return verdict("ok", "T-20", q);
      const i = missingTone(ans, q.root, q.quality) ?? 0;
      return verdict("wrong", "T-51", q, {}, {
        deg: TONE_NAMES[i] as string,
        bar: chordSpell(q.root, q.quality)[i] as string,
      });
    }
    case "Q-12":
      return asNumber(answer) === q.answer ? verdict("ok", "T-21", q) : verdict("wrong", "T-52", q);
    case "Q-14":
      if (asNumber(answer) === q.answer) return verdict("ok", "T-11", q);
      return verdict("wrong", q.answer === 0 ? "T-74" : "T-75", q);
    case "Q-15":
      return q.answer.includes(asNumber(answer)) ? verdict("ok", "T-11", q) : verdict("wrong", "T-53", q);
  }
}

/** 메아리를 한 음씩 누를 때 (R-56): 더 받을지, 맞았는지, 틀렸는지 */
export function echoCheck(q: Q09, presses: readonly Cell[]): "more" | "ok" | "wrong" {
  for (let i = 0; i < presses.length; i++) if (presses[i] !== q.answer[i]) return "wrong";
  return presses.length >= q.answer.length ? "ok" : "more";
}

const REVEAL: Record<string, string> = {
  "Q-01": "T-60",
  "Q-02": "T-61",
  "Q-13": "T-61",
  "Q-03a": "T-62",
  "Q-03b": "T-63",
  "Q-04a": "T-64",
  "Q-04b": "T-65",
  "Q-05": "T-66",
  "Q-06": "T-67",
  "Q-07": "T-68",
  "Q-08": "T-69",
  "Q-09": "T-70",
  "Q-10": "T-71",
  "Q-11": "T-72",
  "Q-12": "T-73",
  "Q-15": "T-76",
};

/** 정답 공개의 문장 (R-58). Q-14는 풀이(T-74, T-75)가 공개 문장이다 */
export function reveal(q: Question): Reveal {
  const guide = q.type === "Q-14" ? (q.answer === 0 ? "T-74" : "T-75") : (REVEAL[q.type] as string);
  const r: Reveal = { guide };
  const vars = guideVars(guide, q);
  if (vars) r.vars = vars;
  if (q.type === "Q-08") r.note = stem(q.stem).note;
  return r;
}

/** 판정의 문장. 낱말 문제의 정답에는 풀이를 붙인다 */
export function judgementText(q: Question, j: Judgement): string {
  const s = text(j.guide, j.vars);
  return j.result === "ok" && q.type === "Q-08" ? `${s} ${stem(q.stem).note}` : s;
}

/** 정답 공개의 문장 (낱말 문제는 풀이까지) */
export function revealText(q: Question): string {
  const r = reveal(q);
  const s = text(r.guide, r.vars);
  return r.note ? `${s} ${r.note}` : s;
}

function combos<T>(items: readonly T[], n: number): T[][] {
  const out: T[][] = [];
  const walk = (start: number, cur: T[]): void => {
    if (cur.length === n) {
      out.push(cur.slice());
      return;
    }
    for (let i = start; i < items.length; i++) {
      cur.push(items[i] as T);
      walk(i + 1, cur);
      cur.pop();
    }
  };
  walk(0, []);
  return out;
}

/** 고를 수 있는 답 전체 (시험과 자동 점검에 쓴다). 메아리는 null */
export function answerSpace(q: Question): Answer[] | null {
  switch (q.type) {
    case "Q-01":
      return combos(q.free, 2);
    case "Q-02":
    case "Q-13":
      return combos([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], q.need);
    case "Q-03a":
    case "Q-03b":
    case "Q-05":
    case "Q-12":
      return q.choices.slice();
    case "Q-04a":
    case "Q-06":
    case "Q-08":
    case "Q-11":
      return q.options.slice();
    case "Q-04b":
      return combos(q.options, 2).map((c) => c.slice().sort());
    case "Q-07":
    case "Q-14":
      return q.options.map((_, i) => i);
    case "Q-10":
      return combos(q.stand, 3);
    case "Q-15":
      return q.stand.slice();
    case "Q-09":
      return null;
  }
}

/** 정답으로 치는 답 하나 (정답 공개와 자동 점검에 쓴다) */
export function correctAnswer(q: Question): Answer {
  return q.type === "Q-15" ? (q.answer[0] as Cell) : q.answer;
}
