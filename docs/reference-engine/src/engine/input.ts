/** 막대와 보기를 누를 때의 규칙 (설계서 6.3절, R-20~R-23). 누른 것을 맡아 두는 일은 화면이 한다. */
import type { Cell, Question } from "./types";

/**
 * 답하기 전에 막대를 눌렀을 때 일어나는 일. 어느 경우에나 그 막대의 소리는 난다 (R-24).
 *  toggle  세우거나 눕힌다(Q-02, Q-13) / 고르거나 푼다(고르기 문제)
 *  answer  누른 것이 곧 답이다 (Q-15), 가락의 한 음이다 (Q-09)
 *  blocked 바꿀 수 없는 막대다. guide의 문장을 보인다 (T-07, T-08)
 *  ignore  아무 일도 없다
 */
export type Press = { kind: "toggle" } | { kind: "answer" } | { kind: "blocked"; guide: string } | { kind: "ignore" };

const TOGGLE: Press = { kind: "toggle" };
const ANSWER: Press = { kind: "answer" };
const IGNORE: Press = { kind: "ignore" };

export function pressBar(q: Question, cell: Cell): Press {
  const home = cell === 0 || cell === 12;
  switch (q.type) {
    case "Q-01":
      if (q.locked.includes(cell)) return { kind: "blocked", guide: "T-07" };
      return q.free.includes(cell) ? TOGGLE : IGNORE;
    case "Q-02":
    case "Q-13":
      return home ? { kind: "blocked", guide: "T-08" } : TOGGLE;
    case "Q-03a":
    case "Q-03b":
      if (home) return { kind: "blocked", guide: "T-08" };
      return q.choices.includes(cell) ? TOGGLE : IGNORE;
    case "Q-05":
    case "Q-10":
      return q.stand.includes(cell) ? TOGGLE : IGNORE;
    case "Q-12":
      return q.choices.includes(cell) ? TOGGLE : IGNORE;
    case "Q-09":
      return q.cells.includes(cell) ? ANSWER : IGNORE;
    case "Q-15":
      return q.stand.includes(cell) ? ANSWER : IGNORE;
    default:
      return IGNORE;
  }
}

/**
 * 고르거나 세워야 하는 수. 확인 단추는 이 수가 맞을 때만 켜진다 (R-23).
 * 확인 단추가 없는 문제(보기나 막대를 누르는 것이 곧 답인 문제)는 null.
 */
export function needCount(q: Question): number | null {
  switch (q.type) {
    case "Q-01":
    case "Q-04b":
      return 2;
    case "Q-02":
    case "Q-13":
      return q.need;
    case "Q-10":
      return 3;
    case "Q-03a":
    case "Q-03b":
    case "Q-05":
    case "Q-12":
      return 1;
    default:
      return null;
  }
}

/**
 * 고른 목록에 하나를 더하거나 뺀다 (R-21, R-22).
 * 이미 고른 것을 누르면 풀리고, 정해진 수를 넘으면 가장 먼저 고른 것이 풀린다. limit이 null이면 수를 제한하지 않는다(세우기).
 */
export function toggle<T>(picked: readonly T[], value: T, limit: number | null): T[] {
  if (picked.includes(value)) return picked.filter((x) => x !== value);
  const next = [...picked, value];
  return limit !== null && next.length > limit ? next.slice(next.length - limit) : next;
}

/** 답하는 도중에 고를 수 있는 수: 세우기 문제는 제한이 없고(null), 고르기 문제는 needCount와 같다 */
export function pickLimit(q: Question): number | null {
  return q.type === "Q-02" || q.type === "Q-13" ? null : needCount(q);
}

/** 확인 단추의 글 번호 (L-10 먹이기, L-11 바람 불기, L-09 확인). 확인 단추가 없으면 null */
export function confirmLabel(q: Question): string | null {
  if (needCount(q) === null) return null;
  if (q.type === "Q-01") return "L-10";
  if (q.type === "Q-02" || q.type === "Q-13") return "L-11";
  return "L-09";
}

/**
 * 점검 (R-23): 꺼진 확인 단추를 눌렀을 때 보일 문장. count는 지금 고르거나 세운 수.
 * 수가 맞으면(답을 낼 수 있으면) null. 점검은 답한 횟수로 치지 않는다.
 */
export function checkGuide(q: Question, count: number): { guide: string; vars?: Record<string, string> } | null {
  const need = needCount(q);
  if (need === null || count === need) return null;
  switch (q.type) {
    case "Q-01":
      return { guide: "T-03" };
    case "Q-02":
    case "Q-13":
      return { guide: "T-02", vars: { n: String(need), k: String(count) } };
    case "Q-04b":
      return { guide: "T-05" };
    case "Q-10":
      return { guide: "T-06" };
    default:
      return { guide: "T-04" };
  }
}
