/** 기록 저장소의 시험: 12.1절의 모양으로 적고, 다시 읽고, 깨진 글에도 오류를 내지 않는다. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAVE_KEY, answer, correctAnswer, currentQuestion, makeSheet, next, startSession, type Question, type Session } from "../engine";

class FakeStorage {
  data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

async function fresh(): Promise<typeof import("./save")> {
  vi.resetModules();
  return import("./save");
}

function playAllRight(id: string): Session {
  let s = startSession(makeSheet(id, 0));
  while (s.phase !== "done") {
    const r = answer(s, correctAnswer(currentQuestion(s) as Question));
    s = next(r.session).session;
  }
  return s;
}

describe("기록 저장소", () => {
  let store: FakeStorage;
  beforeEach(() => {
    store = new FakeStorage();
    vi.stubGlobal("window", { localStorage: store });
  });

  it("읽기 전에는 ready가 꺼져 있고, 읽은 뒤에 켜진다", async () => {
    const { useSave, loadSave } = await fresh();
    expect(useSave.getState().ready).toBe(false);
    loadSave();
    await tick();
    expect(useSave.getState().ready).toBe(true);
    expect(useSave.getState().progress.stars).toEqual({});
  });

  it("12.1절의 모양 그대로 적고, 새로 열면 다시 읽는다", async () => {
    const a = await fresh();
    a.loadSave();
    await tick();
    a.useSave.getState().startMission("1-1");
    const summary = a.useSave.getState().finishMission(playAllRight("1-1"));
    expect(summary.stars).toBe(3);
    a.useSave.getState().changeSettings({ sound: false });
    const saved = JSON.parse(store.getItem(SAVE_KEY) as string) as Record<string, unknown>;
    expect(saved.v).toBe(1);
    expect(saved.stars).toEqual({ "1-1": 3 });
    expect(saved.plays).toEqual({ "1-1": 1 });
    expect((saved.settings as Record<string, unknown>).sound).toBe(false);
    expect(Object.keys(saved).sort()).toEqual(["plays", "seen", "settings", "shoots", "slots", "stars", "v"]);

    const b = await fresh();
    expect(b.useSave.getState().progress.stars).toEqual({});
    b.loadSave();
    await tick();
    expect(b.useSave.getState().progress.stars).toEqual({ "1-1": 3 });
    expect(b.useSave.getState().progress.settings.sound).toBe(false);
  });

  it("기록을 지워도 설정은 남는다", async () => {
    const a = await fresh();
    a.loadSave();
    await tick();
    a.useSave.getState().changeSettings({ solfege: false });
    a.useSave.getState().finishMission(playAllRight("1-1"));
    a.useSave.getState().clear();
    expect(a.useSave.getState().progress.stars).toEqual({});
    expect(a.useSave.getState().progress.settings.solfege).toBe(false);
  });

  it("깨진 글이 저장되어 있어도 오류 없이 빈 기록으로 시작한다", async () => {
    store.setItem(SAVE_KEY, '{"v":1,"stars":{"1-1":');
    const a = await fresh();
    a.loadSave();
    await tick();
    expect(a.useSave.getState().ready).toBe(true);
    expect(a.useSave.getState().progress.stars).toEqual({});
  });

  it("저장할 수 없는 환경에서도 진행된다 (R-72)", async () => {
    vi.stubGlobal("window", {
      get localStorage(): never {
        throw new Error("막힘");
      },
    });
    const a = await fresh();
    a.loadSave();
    await tick();
    a.useSave.getState().startMission("1-1");
    expect(a.useSave.getState().progress.plays).toEqual({ "1-1": 1 });
    expect(a.useSave.getState().ready).toBe(true);
  });
});
