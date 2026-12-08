import { beforeEach, describe, expect, it } from "vitest";
import { answerSpace, correctAnswer, currentQuestion, emptyProgress, MISSION_IDS, type Answer } from "../engine";
import { useSave } from "./save";
import { useSession } from "./session";

function finish() {
  for (let i = 0; i < 25; i++) {
    const s = useSession.getState().session!;
    if (s.phase === "done") return;
    if (s.waiting) { useSession.getState().advance(); continue; }
    const q = currentQuestion(s)!;
    useSession.getState().submit(correctAnswer(q));
    useSession.getState().advance();
  }
  throw new Error("Session did not complete");
}
beforeEach(() => {
  useSave.setState({ progress: emptyProgress(), ready: true });
  useSession.getState().exit();
});
describe("session store", () => {
  it.each(MISSION_IDS)("completes main mission %s and records three stars", (id) => {
    useSession.getState().start(id);
    finish();
    expect(useSession.getState().summary?.stars).toBe(3);
    expect(useSave.getState().progress.stars[id]).toBe(3);
  });
  it.each([1, 2, 3, 4, 5])("completes review R%s and grows shoot", (unit) => {
    useSession.getState().start("R" + unit);
    finish();
    expect(useSession.getState().summary?.shoot).toBe(true);
    expect(useSave.getState().progress.shoots[String(unit)]).toBe(true);
  });
  it("adds retry after two wrong answers", () => {
    useSession.getState().start("1-1");
    const q = currentQuestion(useSession.getState().session!)!;
    const right = correctAnswer(q);
    const wrong = answerSpace(q)!.find((a: Answer) => JSON.stringify(a) !== JSON.stringify(right))!;
    expect(useSession.getState().submit(wrong).outcome).toBe("again");
    expect(useSession.getState().submit(wrong).outcome).toBe("reveal");
    useSession.getState().advance();
    let retry = false;
    for (let i = 0; i < 25; i++) {
      const s = useSession.getState().session!;
      if (s.phase === "done") break;
      retry ||= s.phase === "retry";
      useSession.getState().submit(correctAnswer(currentQuestion(s)!));
      useSession.getState().advance();
    }
    expect(retry).toBe(true);
  });
  it("exiting records only the attempt", () => {
    useSession.getState().start("1-1");
    useSession.getState().exit();
    expect(useSave.getState().progress.plays["1-1"]).toBe(1);
    expect(useSave.getState().progress.stars["1-1"]).toBeUndefined();
  });
  it("help caps perfect score at two", () => {
    useSession.getState().start("1-1");
    useSession.getState().help();
    finish();
    expect(useSession.getState().summary?.stars).toBe(2);
  });
  it("seed link repeats the same question sequence", () => {
    useSession.getState().start("2-3", { seed: 31 });
    const first = useSession.getState().session!.questions;
    useSession.getState().exit();
    useSession.getState().start("2-3", { seed: 31 });
    expect(useSession.getState().session!.questions).toEqual(first);
  });
});
