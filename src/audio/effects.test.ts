import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeSheet, scaleBoard } from "../engine";
import { playBar, playRustle } from "./player";
import { cancelEffects, playEcho, playWind } from "./effects";
import { TUNING } from "./tuning";

vi.mock("./player", () => ({
  playBar: vi.fn(),
  playChord: vi.fn(),
  playDrum: vi.fn(),
  playRustle: vi.fn(),
}));

describe("소리와 불빛 시간표", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
  afterEach(() => { cancelEffects(); vi.useRealTimers(); });
  it("메아리의 음과 불빛이 엔진 가락의 순서로 진행된다", () => {
    const q = makeSheet("1-3", 0).questions.find(q => q.type === "Q-09");
    if (!q || q.type !== "Q-09") throw new Error("메아리 문제 없음");
    const glow = vi.fn();
    const handle = playEcho(q, glow);
    expect(playBar).toHaveBeenCalledWith(q.window.base + q.answer[0]);
    expect(glow).toHaveBeenCalledWith([q.answer[0]]);
    vi.advanceTimersByTime(handle.duration * 1000 + 1);
    expect(vi.mocked(playBar).mock.calls.map(call => call[0])).toEqual(
      q.answer.map(cell => q.window.base + cell),
    );
    expect(glow).toHaveBeenLastCalledWith([]);
  });
  it("건너뛰기 뒤에는 아직 울리지 않은 음을 취소하고 불빛을 끈다", () => {
    const board = scaleBoard("C:M");
    const up = board.bars.filter(bar => bar.up).map(bar => bar.cell);
    const glow = vi.fn();
    const handle = playWind(board.window, up, glow);
    expect(playRustle).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(TUNING.wind.lead * 1000 + 1);
    expect(playBar).toHaveBeenCalledTimes(1);
    handle.cancel();
    vi.runAllTimers();
    expect(playBar).toHaveBeenCalledTimes(1);
    expect(glow).toHaveBeenLastCalledWith([]);
  });
});
