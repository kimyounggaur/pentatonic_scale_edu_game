/**
 * 규칙의 조건 (설계서 6장, 16장). 검증 자료 없이 엔진만으로 확인하는 것들이다.
 */
import { describe, expect, it } from "vitest";
import {
  APP_NAME,
  APP_TAGLINE,
  ARRANGEMENT,
  FIXED,
  MAJOR,
  MISSIONS,
  MISSION_IDS,
  SCALES,
  UNITS,
  VARIANTS,
  answer,
  answerSpace,
  applySession,
  attemptsAllowed,
  barBox,
  barSpeech,
  boardFor,
  cellWidth,
  checkGuide,
  chordTones,
  confirmLabel,
  correctAnswer,
  currentQuestion,
  dotsSpeech,
  echoCheck,
  emptyProgress,
  forestStand,
  forestWindow,
  homeMidi,
  homeWindow,
  introDue,
  introScript,
  introTitle,
  judge,
  judgementText,
  label,
  lowMidis,
  makeReviewSheet,
  makeRetryQuestions,
  makeSheet,
  markHelp,
  markIntroSeen,
  needCount,
  neutralLabel,
  next,
  notebookCards,
  orderParts,
  orderText,
  pairXyloHeight,
  pitchClasses,
  playZones,
  pressBar,
  pretty,
  recordStart,
  retryBadge,
  revealText,
  reviewOpen,
  rootOf,
  scaleBoard,
  scaleName,
  sheetFor,
  spell,
  starConditions,
  starThreshold,
  starTotalText,
  starsFor,
  starsSpeech,
  startSession,
  stemIds,
  text,
  toggle,
  totalStars,
  unlocked,
  xyloHeight,
  type Answer,
  type Question,
  type Session,
  type Sheet,
} from "../index";
import { canon, trials } from "./helpers";

const ATTEMPTS = 30;
const everySheet = (fn: (sheet: Sheet, where: string) => void): void => {
  for (const id of MISSION_IDS) {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) fn(makeSheet(id, attempt), `${id} 회차 ${attempt}`);
  }
};

/** 정답만 내거나(wrong = 0), 문제마다 정해진 횟수만큼 틀린 뒤에 정답을 내며 판을 끝까지 한다 */
function playThrough(sheet: Sheet, wrongFirst: (q: Question, index: number) => number, help = false): Session {
  let s = startSession(sheet);
  if (help) s = markHelp(s);
  for (let guard = 0; s.phase !== "done" && guard < 200; guard++) {
    const q = currentQuestion(s) as Question;
    const wrong = trials(q).find((a) => judge(q, a).result === "wrong") as Answer;
    let left = s.phase === "main" ? wrongFirst(q, s.index) : 0;
    let r = answer(s, left > 0 ? wrong : correctAnswer(q));
    while (r.outcome === "again") {
      left -= 1;
      r = answer(r.session, left > 0 ? wrong : correctAnswer(q));
    }
    s = next(r.session).session;
  }
  return s;
}

describe("판과 문제지 (4장, R-42~R-44)", () => {
  it("판은 15개, 본 문제는 96개다. 여덟 문제 판은 2-3, 3-3, 5-3이다", () => {
    expect(MISSIONS.length).toBe(15);
    expect(MISSIONS.reduce((n, m) => n + m.slots.length, 0)).toBe(96);
    expect(MISSIONS.filter((m) => m.slots.length === 8).map((m) => m.id)).toEqual(["2-3", "3-3", "5-3"]);
    expect(MISSIONS.filter((m) => m.slots.length === 6).length).toBe(12);
    everySheet((sheet, where) => {
      expect(sheet.questions.map((q) => q.slot), where).toEqual(sheet.questions.map((_, i) => `${sheet.missionId}#${i + 1}`));
    });
  });

  it("같은 (판, 회차)는 언제나 같은 문제지를 낸다", () => {
    for (const id of MISSION_IDS) expect(makeSheet(id, 3)).toEqual(makeSheet(id, 3));
  });

  it("같은 판에 같은 문제가 두 번 나오지 않는다", () => {
    const sheets: [Sheet, string][] = [];
    for (const id of MISSION_IDS) {
      for (let attempt = 0; attempt < 150; attempt++) sheets.push([makeSheet(id, attempt), `${id} 회차 ${attempt}`]);
    }
    sheets.forEach(([sheet, where]) => {
      const keys = sheet.questions.map((q) => {
        const { slot, order, ...rest } = q as Question & { options?: unknown };
        void slot;
        void order;
        delete rest.options;
        return canon(rest);
      });
      expect(new Set(keys).size, where).toBe(keys.length);
    });
  });
});

describe("판정 (R-50~R-58)", () => {
  it("고를 수 있는 답 가운데 정답은 하나다 (집을 묻는 Q-15만 둘)", () => {
    everySheet((sheet, where) => {
      for (const q of sheet.questions) {
        const space = answerSpace(q);
        if (space === null) continue;
        const ok = space.filter((a) => judge(q, a).result === "ok").length;
        const want = q.type === "Q-15" && q.answer.length === 2 ? 2 : 1;
        expect(ok, `${where} ${q.slot} ${q.type}`).toBe(want);
        expect(judge(q, correctAnswer(q)).result, `${where} ${q.slot}`).toBe("ok");
      }
    });
  });

  it("답은 두 번까지, 보기가 둘인 Q-14만 한 번이다", () => {
    everySheet((sheet) => {
      for (const q of sheet.questions) expect(attemptsAllowed(q)).toBe(q.type === "Q-14" ? 1 : 2);
    });
  });

  it("Q-01이 틀리면 붙은 쌍이 반드시 하나 이상 표시된다 (R-51)", () => {
    for (const id of ["1-1", "3-1"]) {
      const q = makeSheet(id, 0).questions[0] as Question;
      for (const a of answerSpace(q) as Answer[]) {
        const j = judge(q, a);
        if (j.result === "wrong") expect((j.marks ?? []).length).toBeGreaterThan(0);
      }
    }
  });

  it("Q-11의 오답 보기는 화음의 세 음을 다 가지지 않는다 (R-48)", () => {
    everySheet((sheet, where) => {
      for (const q of sheet.questions) {
        if (q.type !== "Q-11") continue;
        const tones = chordTones(q.root, q.quality);
        for (const o of q.options) {
          const all = tones.every((t) => pitchClasses(o).includes(t));
          expect(all, `${where} ${q.slot} ${o}`).toBe(o === q.answer);
        }
      }
    });
  });

  it("첫 오답의 문장은 정답의 이름을 말하지 않는다 (R-50)", () => {
    everySheet((sheet, where) => {
      for (const q of sheet.questions) {
        if (q.type !== "Q-04a" && q.type !== "Q-06" && q.type !== "Q-11") continue;
        for (const o of q.options) {
          const j = judge(q, o);
          if (j.result === "wrong") expect(judgementText(q, j), `${where} ${q.slot}`).not.toContain(scaleName(q.answer));
        }
      }
    });
  });

  it("메아리는 한 음씩 견준다 (R-56)", () => {
    const q = makeSheet("1-3", 0).questions[2] as Question;
    if (q.type !== "Q-09") throw new Error("메아리가 아니다");
    expect(echoCheck(q, [])).toBe("more");
    expect(echoCheck(q, q.answer.slice(0, 2))).toBe("more");
    expect(echoCheck(q, q.answer)).toBe("ok");
    const other = q.cells.find((c) => c !== q.answer[1]) as number;
    expect(echoCheck(q, [q.answer[0] as number, other])).toBe("wrong");
    expect(judge(q, [q.answer[0] as number, other])).toMatchObject({ result: "wrong", guide: "T-47", wrongAt: 2 });
  });
});

describe("판정 전에 답이 드러나지 않는다 (R-08, R-09, 완료 기준 5)", () => {
  it("처음 모습에는 계이름과 번호가 없고, 이름표는 중립이거나 집 막대의 이름이거나 숨겨져 있다", () => {
    everySheet((sheet, where) => {
      for (const q of sheet.questions) {
        const b = boardFor(q, "ask");
        if (b === null) {
          expect(q.type === "Q-07" || q.type === "Q-08").toBe(true);
          continue;
        }
        const home = "scale" in q && q.scale ? pretty(rootOf(q.scale)) : null;
        for (const bar of b.bars) {
          const at = `${where} ${q.slot} ${q.type} 자리 ${bar.cell}`;
          expect(bar.solfege, at).toBeNull();
          expect(bar.degree, at).toBeNull();
          if (q.type === "Q-15") {
            expect(bar.label, at).toEqual([]);
          } else if (canon(bar.label) !== canon(neutralLabel(bar.midi))) {
            expect(bar.cell === 0 || bar.cell === 12, at).toBe(true);
            expect(q.type, at).not.toBe("Q-04a");
            if (q.type !== "Q-11") expect(bar.label, at).toEqual([home]);
          }
        }
      }
    });
  });

  it("숲 창에는 깃발이 없고 양 끝 막대가 누워 있다 (R-13)", () => {
    for (const v of VARIANTS) {
      const stand = forestStand(v);
      expect(stand.length).toBe(5);
      expect(stand.includes(0) || stand.includes(12)).toBe(false);
    }
    everySheet((sheet) => {
      for (const q of sheet.questions) {
        if (q.type !== "Q-04b" && q.type !== "Q-05" && q.type !== "Q-10") continue;
        const b = boardFor(q, "ask");
        expect(b?.bars.some((bar) => bar.flag)).toBe(false);
      }
    });
  });

  it("창의 첫 음은 G♯4(68)에서 G5(79) 사이다 (R-11)", () => {
    for (const s of SCALES) {
      const w = homeWindow(s);
      expect(w.base).toBeGreaterThanOrEqual(68);
      expect(w.base).toBeLessThanOrEqual(79);
    }
    for (const s of MAJOR) {
      for (const v of VARIANTS) {
        const w = forestWindow(s, v);
        expect(w.base).toBeGreaterThanOrEqual(68);
        expect(w.base).toBeLessThanOrEqual(79);
      }
    }
  });
});

describe("음계의 철자 (R-04, R-05, 부록 C)", () => {
  it("부록 C의 표와 같다 (본보기 여섯 개)", () => {
    expect(spell("C:M")).toEqual(["C", "D", "E", "G", "A"]);
    expect(spell("F#:M")).toEqual(["F♯", "G♯", "A♯", "C♯", "D♯"]);
    expect(spell("Db:M")).toEqual(["D♭", "E♭", "F", "A♭", "B♭"]);
    expect(spell("D#:m")).toEqual(["D♯", "F♯", "G♯", "A♯", "C♯"]);
    expect(spell("A:b")).toEqual(["A", "C", "D", "E♭", "E", "G"]);
    expect(spell("Bb:b")).toEqual(["B♭", "D♭", "E♭", "E", "F", "A♭"]);
    expect(spell("F:b")).toEqual(["F", "A♭", "B♭", "B", "C", "E♭"]);
  });
});

describe("글 (11장, 부록 B·D)", () => {
  it("글의 수가 설계서와 같다", () => {
    expect(stemIds().length).toBe(24);
    expect(notebookCards().length).toBe(8);
    expect(UNITS.map((u) => introScript(u).steps.length)).toEqual([9, 7, 8, 7, 7]);
    for (const id of ["L-01", "L-08", "L-20", "L-21", "L-22", "L-23", "L-24", "L-35", "L-45"]) {
      expect(label(id).length).toBeGreaterThan(0);
    }
    expect(() => label("L-29")).toThrow();
    expect(text("T-83", { n: "6", k: "5" })).toBe("6문제 가운데 5문제를 한 번에 맞혔어요.");
  });

  it("주문, 판정, 공개 문장에 빈 자리가 남지 않는다", () => {
    const clean = (s: string, where: string): void => {
      expect(s.length, where).toBeGreaterThan(0);
      expect(/[{}]|undefined|null/.test(s), `${where}: ${s}`).toBe(false);
    };
    everySheet((sheet, where) => {
      for (const q of sheet.questions) {
        const at = `${where} ${q.slot}`;
        clean(orderText(q), at);
        clean(orderText(q, { soundOff: true }), at);
        expect(orderParts(q).map((p) => p.text).join(""), at).toBe(orderText(q));
        clean(revealText(q), at);
        for (const a of trials(q).slice(0, 12)) clean(judgementText(q, judge(q, a)), at);
      }
    });
  });
});

describe("복습 판 (R-66)", () => {
  it("여덟 문제이고, 앞의 일곱에는 메아리가 없고 맨 끝이 메아리다. 슬롯은 그 단원의 서로 다른 슬롯이다", () => {
    for (const unit of UNITS) {
      for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const sheet = makeReviewSheet(unit, attempt);
        const where = `${unit}단원 회차 ${attempt}`;
        expect(sheet.missionId).toBe(`R${unit}`);
        expect(sheet.questions.length, where).toBe(8);
        expect(sheet.questions.map((q) => q.type === "Q-09"), where).toEqual([false, false, false, false, false, false, false, true]);
        const slots = sheet.questions.map((q) => q.slot);
        expect(new Set(slots).size, where).toBe(8);
        expect(slots.every((s) => s.startsWith(`${unit}-`)), where).toBe(true);
        expect(sheet.questions.some((q) => q.type === "Q-11" && q.progression !== undefined), where).toBe(false);
      }
    }
  });

  it("덜 익힌 슬롯이 더 자주 나온다", () => {
    const records = Object.fromEntries(
      MISSIONS.filter((m) => m.unit === 2).flatMap((m) => m.slots.map((_, i) => [`${m.id}#${i + 1}`, "ok" as const])),
    );
    const weak = ["2-1#1", "2-2#2", "2-3#4"];
    for (const w of weak) delete records[w];
    let hit = 0;
    let base = 0;
    for (let attempt = 0; attempt < 200; attempt++) {
      hit += makeReviewSheet(2, attempt, records).questions.filter((q) => weak.includes(q.slot)).length;
      base += makeReviewSheet(2, attempt, { ...records, "2-1#1": "ok", "2-2#2": "ok", "2-3#4": "ok" }).questions.filter((q) =>
        weak.includes(q.slot),
      ).length;
    }
    expect(hit).toBeGreaterThan(base * 1.3);
  });
});

describe("판 진행과 별 (R-60~R-62, 7.5절)", () => {
  it("모두 한 번에 맞히면 별 셋, 틀 보기나 수첩을 썼으면 별 둘이다", () => {
    for (const id of MISSION_IDS) {
      const sheet = makeSheet(id, 1);
      const s = playThrough(sheet, () => 0);
      expect(s.results.every((r) => r === "ok"), id).toBe(true);
      expect(s.retryQuestions.length, id).toBe(0);
      expect(starsFor(s), id).toBe(3);
      expect(starsFor(playThrough(sheet, () => 0, true)), id).toBe(2);
    }
  });

  it("모두 놓치면 별 하나이고, 다시 풀기는 먼저 놓친 두 문제만 낸다", () => {
    for (const id of MISSION_IDS) {
      const sheet = makeSheet(id, 2);
      const s = playThrough(sheet, () => 2);
      expect(s.results.every((r) => r === "miss"), id).toBe(true);
      expect(starsFor(s), id).toBe(1);
      expect(s.retryQueue, id).toEqual([`${id}#1`, `${id}#2`]);
      expect(s.retryQuestions.map((q) => [q.slot, q.retry]), id).toEqual([
        [`${id}#1`, true],
        [`${id}#2`, true],
      ]);
      expect(s.results.length, id).toBe(sheet.questions.length);
    }
  });

  it("별 하나만 받아도 다음 판이 열린다 (R-64)", () => {
    const done = applySession(emptyProgress(), playThrough(makeSheet("1-1", 0), () => 2));
    expect(done.summary.stars).toBe(1);
    expect(done.summary.opened).toEqual(["1-2"]);
    expect(unlocked(done.progress)).toEqual(["1-1", "1-2"]);
  });

  it("둘째 시도에 맞히면 '다시'로 적는다. 별의 문턱은 여섯 문제에 다섯, 여덟 문제에 여섯이다", () => {
    expect([starThreshold(6), starThreshold(8)]).toEqual([5, 6]);
    const sheet = makeSheet("1-2", 0);
    const s = playThrough(sheet, (q, i) => (i === 0 && attemptsAllowed(q) === 2 ? 1 : 0));
    expect(s.results[0]).toBe("retry");
    expect(starsFor(s)).toBe(2);
    const t = playThrough(sheet, (q, i) => (i < 2 && attemptsAllowed(q) === 2 ? 1 : 0));
    expect(t.results.filter((r) => r === "ok").length).toBe(4);
    expect(starsFor(t)).toBe(1);
  });

  it("다시 풀기 문제는 문제지를 바꾸지 않고, 같은 값으로 다시 만들 수 있다 (R-61)", () => {
    const sheet = makeSheet("2-1", 4);
    const before = canon(sheet);
    const a = makeRetryQuestions(sheet, [0, 3]);
    const b = makeRetryQuestions(sheet, [0, 3]);
    expect(canon(sheet)).toBe(before);
    expect(a).toEqual(b);
    expect(a.map((q) => q.slot)).toEqual(["2-1#1", "2-1#4"]);
  });

  it("답을 낼 수 없는 때에 내면 오류를 낸다", () => {
    const sheet = makeSheet("1-1", 0);
    const s = startSession(sheet);
    expect(() => next(s)).toThrow();
    const r = answer(s, correctAnswer(sheet.questions[0] as Question));
    expect(() => answer(r.session, correctAnswer(sheet.questions[0] as Question))).toThrow();
    expect(() => applySession(emptyProgress(), r.session)).toThrow();
  });
});

describe("기록과 열림 (R-62~R-67, R-70)", () => {
  it("처음에는 1-1판만 열려 있고, 판을 마칠 때마다 다음 판이 열린다", () => {
    let p = emptyProgress();
    expect(unlocked(p)).toEqual(["1-1"]);
    MISSION_IDS.forEach((id, i) => {
      expect(unlocked(p).includes(id), id).toBe(true);
      const unit = Number(id[0]);
      expect(introDue(p, id), id).toBe(id.endsWith("-1"));
      p = markIntroSeen(p, unit);
      expect(introDue(p, id), id).toBe(false);
      const sheet = sheetFor(p, id);
      expect(sheet.attempt).toBe(0);
      p = recordStart(p, id);
      const done = applySession(p, playThrough(sheet, () => 0));
      p = done.progress;
      expect(done.summary.stars, id).toBe(3);
      expect(done.summary.opened, id).toEqual(i + 1 < MISSION_IDS.length ? [MISSION_IDS[i + 1]] : []);
      expect(done.summary.unitOpened, id).toBe(id.endsWith("-3") && unit < 5 ? unit + 1 : null);
      expect(done.summary.reviewOpened, id).toBe(id.endsWith("-3") ? unit : null);
      expect(reviewOpen(p, unit), id).toBe(id.endsWith("-3"));
    });
    expect(totalStars(p)).toBe(45);
    expect(Object.keys(p.slots).length).toBe(96);
  });

  it("도중에 나가면 기록은 그대로이고 다음 회차만 하나 올라간다", () => {
    let p = emptyProgress();
    const first = sheetFor(p, "1-1");
    p = recordStart(p, "1-1");
    const second = sheetFor(p, "1-1");
    expect([first.attempt, second.attempt]).toEqual([0, 1]);
    expect(p.stars).toEqual({});
    expect(canon(first.questions)).not.toBe(canon(second.questions));
  });

  it("수업 링크의 seed를 쓰면 다시 해도 같은 문제지를 받는다", () => {
    let p = emptyProgress();
    const a = sheetFor(p, "2-3", { seed: 31 });
    p = recordStart(recordStart(p, "2-3"), "2-3");
    const b = sheetFor(p, "2-3", { seed: 31 });
    expect([a.attempt, b.attempt, a.base]).toEqual([0, 0, 31]);
    expect(b.questions).toEqual(a.questions);
    expect(canon(sheetFor(p, "2-3", { seed: 32 }).questions)).not.toBe(canon(a.questions));
  });

  it("복습 판에서 여섯 문제 이상을 한 번에 맞히면 죽순이 자라고, 별은 바뀌지 않는다 (R-67)", () => {
    let p = emptyProgress();
    for (const id of ["1-1", "1-2", "1-3"]) p = applySession(p, playThrough(makeSheet(id, 0), () => 0)).progress;
    const stars = canon(p.stars);
    const sheet = sheetFor(p, "R1");
    const good = applySession(p, playThrough(sheet, (q, i) => (i < 2 && attemptsAllowed(q) === 2 ? 1 : 0)));
    expect([good.summary.review, good.summary.firstOk >= 6, good.summary.shoot, good.summary.shootNew]).toEqual([true, true, true, true]);
    expect(good.progress.shoots).toEqual({ "1": true });
    expect(canon(good.progress.stars)).toBe(stars);
    const poor = applySession(good.progress, playThrough(sheet, () => 2));
    expect([poor.summary.shoot, poor.summary.shootNew]).toEqual([false, false]);
    expect(poor.progress.shoots).toEqual({ "1": true });
  });
});

describe("화면 치수 (8.4·8.5절, 9.2절, R-14)", () => {
  it("배치마다 고정 높이의 합이 304, 368, 308, 256, 498이다", () => {
    expect(FIXED).toEqual({ ga: 304, na: 368, da: 308, ra: 256, ma: 498 });
    expect(Object.keys(ARRANGEMENT).length).toBe(17);
    expect([ARRANGEMENT["Q-02"], ARRANGEMENT["Q-11"], ARRANGEMENT["Q-14"], ARRANGEMENT["Q-01"], ARRANGEMENT["Q-08"]]).toEqual(["ga", "na", "da", "ra", "ma"]);
  });

  it("8.5절의 표와 같다", () => {
    // 화면 폭, 화면 높이, 칸 폭, 막대 폭, 실로폰 높이(가·다·라), 실로폰 높이(나), 배치 마의 남는 높이
    const rows = [
      [320, 568, 23.4, 20.4, 248, 200, 70],
      [360, 640, 26.5, 23.5, 248, 248, 142],
      [390, 844, 28.8, 25.8, 248, 248, 346],
      [412, 915, 30.5, 27.5, 248, 248, 417],
    ];
    for (const [w, h, cell, bar, tall, na, rest] of rows as number[][]) {
      const cw = cellWidth(w as number);
      expect(Math.round(cw * 10) / 10).toBe(cell);
      expect(Math.round((cw - 3) * 10) / 10).toBe(bar);
      for (const a of ["ga", "da", "ra"] as const) expect(xyloHeight(h as number, a)).toBe(tall);
      expect(xyloHeight(h as number, "na")).toBe(na);
      expect(xyloHeight(h as number, "ma")).toBe(0);
      expect((h as number) - FIXED.ma).toBe(rest);
    }
    expect(xyloHeight(500, "na")).toBe(168);
    expect(cellWidth(800)).toBe(cellWidth(480));
    expect([pairXyloHeight(568), pairXyloHeight(440)]).toEqual([216, 168]);
  });

  it("막대의 자리: 높이 200에서 뒷줄은 22~114, 앞줄은 72~176이고, 선 막대는 4px 올라온다", () => {
    const back = barBox(304, 200, 0, true, false);
    const front = barBox(304, 200, 0, false, false);
    expect([back.top, back.top + back.length]).toEqual([22, 114]);
    expect([front.top, front.top + front.length]).toEqual([72, 176]);
    expect(barBox(304, 200, 0, false, true).top).toBe(68);
    expect(barBox(304, 200, 5, false, false).length).toBe(front.length - 5);
    expect(Math.round(front.width * 10) / 10).toBe(20.4);
  });

  it("연주 모드의 누르는 구역: 메이저는 320px에서 35~59px, 블루스의 파란 막대는 23px이다", () => {
    const widths = (up: number[]): number[] => playZones(304, up).map((z) => Math.round((z.right - z.left) * 10) / 10);
    const major = widths([0, 2, 4, 7, 9, 12]);
    expect([Math.min(...major), Math.max(...major)]).toEqual([35.1, 58.5]);
    const blues = playZones(304, [0, 3, 5, 6, 7, 10, 12]);
    const blue = blues.find((z) => z.cell === 6);
    expect(Math.round(((blue?.right ?? 0) - (blue?.left ?? 0)) * 10) / 10).toBe(23.4);
    expect(blues[0]?.left).toBe(0);
    expect(blues[blues.length - 1]?.right).toBe(304);
    blues.forEach((z, i) => {
      if (i > 0) expect(z.left).toBe(blues[i - 1]?.right);
    });
  });
});

describe("막대와 보기를 누를 때 (R-20~R-23)", () => {
  const first = (id: string, type: string): Question => {
    for (let attempt = 0; attempt < 40; attempt++) {
      const q = makeSheet(id, attempt).questions.find((x) => x.type === type);
      if (q) return q;
    }
    throw new Error(`${id}에 ${type}이 없다`);
  };

  it("잠긴 막대와 집 막대는 바꿀 수 없고 안내를 보인다", () => {
    const q01 = first("1-1", "Q-01");
    expect(pressBar(q01, 0)).toEqual({ kind: "blocked", guide: "T-07" });
    expect(pressBar(q01, 5)).toEqual({ kind: "toggle" });
    expect(pressBar(q01, 1)).toEqual({ kind: "ignore" });
    const q02 = first("1-2", "Q-02");
    expect(pressBar(q02, 12)).toEqual({ kind: "blocked", guide: "T-08" });
    expect(pressBar(q02, 6)).toEqual({ kind: "toggle" });
    const q03 = first("1-1", "Q-03a");
    expect(pressBar(q03, 0)).toEqual({ kind: "blocked", guide: "T-08" });
    expect(pressBar(q03, q03.type === "Q-03a" ? q03.answer : 0)).toEqual({ kind: "toggle" });
    const q15 = first("1-2", "Q-15");
    expect(pressBar(q15, 7)).toEqual({ kind: "answer" });
    expect(pressBar(q15, 5)).toEqual({ kind: "ignore" });
    const q09 = first("1-3", "Q-09");
    expect(pressBar(q09, 7)).toEqual({ kind: "answer" });
    expect(pressBar(q09, 1)).toEqual({ kind: "ignore" });
    expect(pressBar(first("2-1", "Q-14"), 4)).toEqual({ kind: "ignore" });
  });

  it("고르기: 다시 누르면 풀리고, 수를 넘으면 가장 먼저 고른 것이 풀린다", () => {
    expect(toggle([5], 5, 2)).toEqual([]);
    expect(toggle([5], 11, 2)).toEqual([5, 11]);
    expect(toggle([5, 11], 2, 2)).toEqual([11, 2]);
    expect(toggle([4], 7, 1)).toEqual([7]);
    expect(toggle([2, 4, 7], 9, null)).toEqual([2, 4, 7, 9]);
    expect(toggle(["C:M", "A:m"], "C:m", 2)).toEqual(["A:m", "C:m"]);
  });

  it("확인 단추는 고른 수가 맞아야 켜지고, 꺼진 단추를 누르면 점검 문장을 보인다", () => {
    const q01 = first("1-1", "Q-01");
    expect([needCount(q01), confirmLabel(q01)]).toEqual([2, "L-10"]);
    expect(checkGuide(q01, 1)).toEqual({ guide: "T-03" });
    expect(checkGuide(q01, 2)).toBeNull();
    const q02 = first("1-2", "Q-02");
    expect([needCount(q02), confirmLabel(q02)]).toEqual([4, "L-11"]);
    const check = checkGuide(q02, 2);
    expect(check).toEqual({ guide: "T-02", vars: { n: "4", k: "2" } });
    expect(text("T-02", check?.vars)).toBe("막대를 4개 더 세워야 해요. 지금은 2개예요.");
    expect(needCount(first("5-2", "Q-13"))).toBe(5);
    expect(checkGuide(first("3-2", "Q-04b"), 1)).toEqual({ guide: "T-05" });
    expect(checkGuide(first("4-1", "Q-10"), 2)).toEqual({ guide: "T-06" });
    expect(checkGuide(first("3-2", "Q-05"), 0)).toEqual({ guide: "T-04" });
    const q12 = first("5-1", "Q-12");
    expect([needCount(q12), confirmLabel(q12), checkGuide(q12, 0)?.guide]).toEqual([1, "L-09", "T-04"]);
    for (const [id, type] of [["2-1", "Q-14"], ["1-1", "Q-08"], ["3-2", "Q-06"], ["3-2", "Q-07"], ["4-2", "Q-11"], ["3-3", "Q-04a"], ["1-3", "Q-09"], ["1-2", "Q-15"]]) {
      const q = first(id as string, type as string);
      expect([needCount(q), confirmLabel(q), checkGuide(q, 0)], type).toEqual([null, null, null]);
    }
  });
});

describe("소리에 쓰는 음 (10.3·10.4절)", () => {
  it("문제의 집 음: 집 창은 첫 막대, 숲 창은 '도' 막대, 실로폰이 없으면 C5", () => {
    everySheet((sheet, where) => {
      for (const q of sheet.questions) {
        const home = homeMidi(q);
        if (q.type === "Q-07" || q.type === "Q-08") expect(home, where).toBe(72);
        else if (q.window.kind === "home") expect(home, where).toBe(q.window.base);
        else {
          const b = boardFor(q, "done");
          const doBar = b?.bars.find((bar) => bar.solfege === "도");
          expect(home, `${where} ${q.slot}`).toBe(doBar?.midi);
        }
      }
    });
  });

  it("화음과 통은 막대보다 한 옥타브 아래에서 울린다", () => {
    expect(lowMidis({ base: 72, kind: "home" }, [0, 4, 7])).toEqual([60, 64, 67]);
    expect(lowMidis(homeWindow("G#:m"), [0])[0]).toBe(56);
  });
});

describe("표에 없는 화면의 글과 낭독기용 말 (8.2·8.7절, 11.7절)", () => {
  it("제목, 만나기의 머리띠, 다시 풀기, 별의 수", () => {
    expect([APP_NAME, APP_TAGLINE]).toEqual(["펜타 판다", "다섯 음 대나무 실로폰"]);
    expect(introTitle(3)).toBe("만나기 · 같은 막대, 다른 집");
    expect(retryBadge(1, 2)).toBe("다시 풀기 1 / 2");
    expect(starTotalText(12)).toBe("★ 12 / 45");
  });

  it("결과 화면의 별 조건 세 줄", () => {
    const perfect = applySession(emptyProgress(), playThrough(makeSheet("1-1", 0), () => 0)).summary;
    expect(starConditions(perfect)).toEqual([
      { text: "끝까지 했어요", met: true },
      { text: "한 번에 맞힌 문제 6개(문턱 5개)", met: true },
      { text: "틀과 수첩 없이 모두 한 번에", met: true },
    ]);
    const helped = applySession(emptyProgress(), playThrough(makeSheet("1-1", 0), () => 0, true)).summary;
    expect(starConditions(helped).map((c) => c.met)).toEqual([true, true, false]);
    const poor = applySession(emptyProgress(), playThrough(makeSheet("1-1", 0), () => 2)).summary;
    expect(starConditions(poor).map((c) => c.met)).toEqual([true, false, false]);
    expect(starConditions(poor)[1]?.text).toBe("한 번에 맞힌 문제 0개(문턱 5개)");
  });

  it("막대, 별, 진행 점을 읽어 주는 말", () => {
    const bars = scaleBoard("Bb:M").bars;
    expect(barSpeech(bars[0] as (typeof bars)[number])).toBe("자리 0, B 플랫, 서 있음, 집");
    expect(barSpeech(bars[1] as (typeof bars)[number])).toBe("자리 1, B, 누워 있음");
    expect(barSpeech(bars[2] as (typeof bars)[number], true)).toBe("자리 2, C, 서 있음, 고름");
    expect(barSpeech(bars[3] as (typeof bars)[number])).toBe("자리 3, C 샵 또는 D 플랫, 누워 있음");
    const hidden = boardFor(makeSheet("1-2", 0).questions[1] as Question, "ask");
    expect(barSpeech(hidden?.bars[4] as (typeof bars)[number])).toBe("자리 4, 서 있음");
    expect(starsSpeech(2)).toBe("별 셋 가운데 2개");
    expect(dotsSpeech(3, 6)).toBe("3번째 문제, 모두 6문제");
  });
});
