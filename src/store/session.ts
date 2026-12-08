import { create } from "zustand";
import { answer, currentQuestion, markHelp, next, sheetFor, startSession, type Answer, type ClassLink, type Session, type Summary, type Judgement, type Outcome } from "../engine";
import { useSave } from "./save";
import { useNav } from "./nav";

type Submission = { session: Session; judgement: Judgement; outcome: Outcome };
interface SessionState {
  session: Session | null;
  summary: Summary | null;
  notice: "T-81" | undefined;
  start: (missionId: string, link?: ClassLink) => void;
  submit: (ans: Answer) => Submission;
  advance: () => Session | null;
  help: () => void;
  exit: () => void;
}
export const useSession = create<SessionState>((set, get) => ({
  session: null, summary: null, notice: undefined,
  start: (missionId, link = useNav.getState().link) => {
    const save = useSave.getState();
    const sheet = sheetFor(save.progress, missionId, link);
    save.startMission(missionId);
    set({ session: startSession(sheet), summary: null, notice: undefined });
  },
  submit: (ans) => {
    const s = get().session;
    if (!s || !currentQuestion(s)) throw new Error("No active question");
    const submission = answer(s, ans);
    set({ session: submission.session, notice: undefined });
    return submission;
  },
  advance: () => {
    const s = get().session;
    if (!s || !s.waiting) return s;
    const result = next(s);
    if (result.session.phase === "done") {
      const summary = useSave.getState().finishMission(result.session);
      set({ session: result.session, summary, notice: undefined });
    } else {
      set({ session: result.session, notice: result.notice });
    }
    return result.session;
  },
  help: () => {
    const s = get().session;
    if (s && s.phase !== "done") set({ session: markHelp(s) });
  },
  exit: () => set({ session: null, summary: null, notice: undefined }),
}));
