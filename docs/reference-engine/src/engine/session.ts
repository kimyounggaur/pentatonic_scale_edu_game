/** 판 진행 (설계서 6.6절 R-60~R-62, 7.5절). 모든 함수는 새 Session을 돌려주고 받은 것은 바꾸지 않는다. */
import { attemptsAllowed, judge } from "./judge";
import { makeRetryQuestions } from "./sheet";
import type { Answer, Judgement, Question, Session, Sheet } from "./types";

/** 문제지로 판을 시작한다 */
export function startSession(sheet: Sheet): Session {
  return {
    sheet,
    missionId: sheet.missionId,
    attempt: sheet.attempt,
    questions: sheet.questions,
    retryQuestions: [],
    index: 0,
    tries: 0,
    waiting: false,
    results: [],
    retryQueue: [],
    phase: "main",
    usedHelp: false,
  };
}

/** 지금 문제. 판이 끝났으면 null */
export function currentQuestion(s: Session): Question | null {
  if (s.phase === "main") return s.questions[s.index] ?? null;
  if (s.phase === "retry") return s.retryQuestions[s.index] ?? null;
  return null;
}

/** 답을 낸 뒤에 일어나는 일: "ok" = 정답, "again" = 첫 오답(다시 답을 받는다), "reveal" = 정답 공개 */
export type Outcome = "ok" | "again" | "reveal";

/**
 * 답을 낸다 (R-50). 정답이거나 기회를 다 쓰면 [다음]을 기다리는 상태가 된다.
 * 본 문제의 결과만 적는다. 다시 풀기의 결과는 별과 기록에 넣지 않는다 (R-61).
 */
export function answer(s: Session, ans: Answer): { session: Session; judgement: Judgement; outcome: Outcome } {
  const q = currentQuestion(s);
  if (!q) throw new Error("끝난 판에는 답할 수 없다");
  if (s.waiting) throw new Error("[다음]을 기다리는 중에는 답할 수 없다");
  const judgement = judge(q, ans);
  const tries = s.tries + 1;
  if (judgement.result === "wrong" && tries < attemptsAllowed(q)) {
    return { session: { ...s, tries }, judgement, outcome: "again" };
  }
  const next: Session = { ...s, tries, waiting: true };
  const ok = judgement.result === "ok";
  if (s.phase === "main") {
    next.results = [...s.results, ok ? (tries === 1 ? "ok" : "retry") : "miss"];
    if (!ok && s.retryQueue.length < 2) next.retryQueue = [...s.retryQueue, q.slot];
  }
  return { session: next, judgement, outcome: ok ? "ok" : "reveal" };
}

/**
 * [다음]을 누른다 (7.5절). 다시 풀기가 시작되면 notice에 "T-81"이 담긴다.
 * 남은 문제가 없으면 phase가 "done"이 된다. 결과 화면에서 별을 계산하고 기록을 적는다.
 */
export function next(s: Session): { session: Session; notice?: "T-81" } {
  if (!s.waiting) throw new Error("답을 낸 뒤에만 넘어갈 수 있다");
  const base: Session = { ...s, tries: 0, waiting: false };
  if (s.phase === "main") {
    if (s.index + 1 < s.questions.length) return { session: { ...base, index: s.index + 1 } };
    if (s.retryQueue.length) {
      const indexes = s.retryQueue.map((slot) => s.questions.findIndex((q) => q.slot === slot));
      return {
        session: { ...base, phase: "retry", index: 0, retryQuestions: makeRetryQuestions(s.sheet, indexes) },
        notice: "T-81",
      };
    }
    return { session: { ...base, phase: "done" } };
  }
  if (s.phase === "retry" && s.index + 1 < s.retryQuestions.length) {
    return { session: { ...base, index: s.index + 1 } };
  }
  return { session: { ...base, phase: "done" } };
}

/** 틀 보기나 수첩을 썼다고 적는다 (R-25, R-26). 그 판에서는 셋째 별을 받을 수 없다 */
export function markHelp(s: Session): Session {
  return s.usedHelp ? s : { ...s, usedHelp: true };
}

/** 본 문제 가운데 '한 번에' 맞힌 수 */
export function firstOkCount(s: Session): number {
  return s.results.filter((r) => r === "ok").length;
}

/** 별 (R-62): 끝까지 1, '한 번에' × 4 ≥ 문제 수 × 3이면 2, 모두 '한 번에'이고 도움을 쓰지 않았으면 3 */
export function stars(total: number, firstOk: number, usedHelp: boolean): 1 | 2 | 3 {
  if (firstOk * 4 < total * 3) return 1;
  return firstOk === total && !usedHelp ? 3 : 2;
}

/** 끝난 판의 별 */
export function starsFor(s: Session): 1 | 2 | 3 {
  return stars(s.questions.length, firstOkCount(s), s.usedHelp);
}
