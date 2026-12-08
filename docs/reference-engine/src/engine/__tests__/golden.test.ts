/**
 * 검증 자료와 견주기 (설계서 7.6절).
 * golden 폴더의 값은 규칙 모형(파이썬)이 낸 것이다. 엔진이 같은 값을 내야 한다.
 * 이 시험이 실패하면 엔진이나 글이 바뀐 것이다. 일부러 바꾼 것이 아니면 엔진을 되돌린다.
 */
import { describe, expect, it } from "vitest";
import {
  MISSIONS,
  MISSION_IDS,
  SCALES,
  UNITS,
  answer,
  applySession,
  attemptsAllowed,
  backingBars,
  backingPlan,
  barName,
  baseMidi,
  blackCount,
  boardFor,
  cellsOf,
  chordScale,
  chordSpell,
  chordSymbol,
  chordTones,
  clashPlan,
  correctAnswer,
  degreeName,
  echoPlan,
  emptyProgress,
  forestCells,
  forestStand,
  forestWindow,
  frequency,
  homeWindow,
  isBlackKey,
  kindOf,
  makeReviewSheet,
  makeRng,
  makeSheet,
  markHelp,
  missionSeed,
  mulberry32,
  neutralLabel,
  neutralName,
  next,
  pairBoards,
  parallel,
  parseClassLink,
  pitchClasses,
  readProgress,
  recordStart,
  relative,
  reveal,
  revealText,
  reviewOpen,
  scaleBoard,
  scaleName,
  scaleNameLines,
  sheetFor,
  solfegeName,
  spell,
  stars,
  startSession,
  unlocked,
  windPlan,
  orderText,
  type Answer,
  type ClassLink,
  type Progress,
  type Question,
  type SlotResult,
  type Variant,
  type Window,
} from "../index";
import { TEXT_DATA } from "../texts.data";
import { bundle, compactBoard, fp, load } from "./helpers";

// ---------- 1. 난수 (7.2절, R-40, R-41) ----------
describe("난수", () => {
  const g = load<{
    streams: { seed: number; values: number[] }[];
    draws: { seed: number; ops: [string, number | number[], number | number[]][] }[];
    seeds: [number, number, number, number][];
  }>("rng.json");

  it("mulberry32가 씨앗 다섯 개에서 300개씩 같은 값을 낸다", () => {
    for (const { seed, values } of g.streams) {
      const r = mulberry32(seed);
      const rng = makeRng(seed);
      for (const v of values) {
        expect(r() * 4294967296).toBe(v);
        expect(rng.next() * 4294967296).toBe(v);
      }
    }
  });

  it("뽑기 네 가지가 같은 차례로 같은 값을 낸다", () => {
    for (const { seed, ops } of g.draws) {
      const rng = makeRng(seed);
      for (const [kind, arg, want] of ops) {
        if (kind === "int") expect(rng.int(arg as number)).toBe(want);
        else if (kind === "pick") expect(rng.pick(range(arg as number))).toBe(want);
        else if (kind === "weighted") {
          const w = arg as number[];
          expect(rng.weighted(range(w.length), w)).toBe(want);
        } else expect(rng.shuffle(range(arg as number))).toEqual(want);
      }
    }
  });

  it("씨앗을 R-40의 식으로 만든다", () => {
    for (const [order, attempt, base, want] of g.seeds) expect(missionSeed(order, attempt, base)).toBe(want);
  });

  it("상태를 씨앗으로 다시 넣으면 같은 차례가 이어진다", () => {
    const a = makeRng(20261204);
    for (let i = 0; i < 17; i++) a.next();
    const b = makeRng(a.state());
    for (let i = 0; i < 50; i++) expect(b.next()).toBe(a.next());
  });
});

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

// ---------- 2. 음계, 창, 이름표, 화음 (6.1·6.2절) ----------
describe("음계와 창", () => {
  const g = load<{
    scales: {
      id: string;
      name: string;
      cells: number[];
      spell: string[];
      relative: string;
      parallel: string;
      pcs: number[];
      black: number;
      barNames: string[];
      degree: (string | null)[];
      solfege: (string | null)[];
      lines: [string, string];
      home: Window;
      board: unknown;
      backing: unknown;
    }[];
    homes: { pc: number; base: number; labels: string[][]; rows: string[] }[];
    forests: { set: string; variant: Variant; window: Window; cells: Record<string, number>; stand: number[]; labels: string[] }[];
    chords: { root: number; quality: "M" | "m"; symbol: string; tones: number[]; spell: string[]; scale: string }[];
    freqs: [number, number][];
  }>("music.json");

  it("36개 음계의 이름, 자리, 철자, 짝이 같다", () => {
    expect(SCALES).toEqual(g.scales.map((s) => s.id));
    for (const s of g.scales) {
      const k = kindOf(s.id);
      expect(scaleName(s.id)).toBe(s.name);
      expect(cellsOf(s.id)).toEqual(s.cells);
      expect(spell(s.id)).toEqual(s.spell);
      expect(relative(s.id)).toBe(s.relative);
      expect(parallel(s.id)).toBe(s.parallel);
      expect(pitchClasses(s.id).slice().sort((a, b) => a - b)).toEqual(s.pcs);
      expect(blackCount(s.id)).toBe(s.black);
      expect(range(13).map((c) => barName(s.id, c))).toEqual(s.barNames);
      expect(range(12).map((c) => degreeName(k, c))).toEqual(s.degree);
      expect(range(12).map((c) => solfegeName(k, c))).toEqual(s.solfege);
      expect(scaleNameLines(s.id)).toEqual(s.lines);
      expect(homeWindow(s.id)).toEqual(s.home);
      expect(compactBoard(scaleBoard(s.id))).toEqual(s.board);
      expect(backingBars(s.id)).toEqual(s.backing);
    }
  });

  it("창의 첫 음, 중립 이름표, 줄이 같다", () => {
    for (const h of g.homes) {
      expect(baseMidi(h.pc)).toBe(h.base);
      expect(range(13).map((k) => neutralLabel(h.base + k))).toEqual(h.labels);
      expect(range(13).map((k) => (isBlackKey(h.base + k) ? "back" : "front"))).toEqual(h.rows);
    }
  });

  it("숲 창 48개가 같다", () => {
    expect(g.forests.length).toBe(48);
    for (const f of g.forests) {
      const w = forestWindow(f.set, f.variant);
      expect(w).toEqual(f.window);
      expect(forestCells(f.variant)).toEqual(f.cells);
      expect(forestStand(f.variant)).toEqual(f.stand);
      expect(range(13).map((k) => neutralName(w.base + k))).toEqual(f.labels);
    }
  });

  it("화음 24개의 기호, 음, 철자, 꼭 맞는 음계가 같다", () => {
    for (const c of g.chords) {
      expect(chordSymbol(c.root, c.quality)).toBe(c.symbol);
      expect(chordTones(c.root, c.quality)).toEqual(c.tones);
      expect(chordSpell(c.root, c.quality)).toEqual(c.spell);
      expect(chordScale(c.root, c.quality)).toBe(c.scale);
    }
  });

  it("주파수를 R-01의 식으로 구한다", () => {
    for (const [midi, hz] of g.freqs) expect(frequency(midi)).toBeCloseTo(hz, 3);
  });
});

// ---------- 3. 문제지 (R-40~R-49) ----------
describe("문제지", () => {
  const g = load<{
    full: Record<string, Question[][]>;
    hash: Record<string, string[]>;
    other: [string, number, number, string][];
  }>("sheets.json");

  it("판 15개 × 회차 0~9의 문제가 값 하나까지 같다", () => {
    for (const id of MISSION_IDS) {
      const sheets = g.full[id] as Question[][];
      sheets.forEach((want, attempt) => {
        expect(makeSheet(id, attempt).questions, `${id} 회차 ${attempt}`).toEqual(want);
      });
    }
  });

  it("판 15개 × 회차 0~299의 문제지 지문이 같다", () => {
    const bad: string[] = [];
    for (const id of MISSION_IDS) {
      (g.hash[id] as string[]).forEach((want, attempt) => {
        if (fp(makeSheet(id, attempt).questions) !== want) bad.push(`${id}/${attempt}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it("씨앗의 바탕을 바꾼 문제지(수업 링크의 seed)의 지문이 같다", () => {
    const bad: string[] = [];
    for (const [id, attempt, base, want] of g.other) {
      if (fp(makeSheet(id, attempt, base).questions) !== want) bad.push(`${id}/${attempt}/${base}`);
    }
    expect(bad).toEqual([]);
  });
});

// ---------- 4. 문제마다: 주문, 판정, 공개, 실로폰의 모습 (R-50~R-58, R-08, R-09) ----------
describe("주문, 판정, 정답 공개, 실로폰의 모습", () => {
  type Trial = [Answer, { result: string }, string];
  interface Detail {
    order: string;
    reveal: unknown;
    revealText: string;
    trials: Trial[];
    tries: number;
    boards: unknown[];
    pairs?: unknown[];
    answer: Answer;
  }
  const g = load<{ detail: Record<string, Detail[][]>; hash: Record<string, string[][]> }>("questions.json");

  it("회차 0~1의 문제마다 주문, 정답 하나와 오답 셋의 판정, 공개 문장, 실로폰의 모습이 같다", () => {
    for (const id of MISSION_IDS) {
      (g.detail[id] as Detail[][]).forEach((sheet, attempt) => {
        const qs = makeSheet(id, attempt).questions;
        sheet.forEach((want, i) => {
          const q = qs[i] as Question;
          const where = `${id} 회차 ${attempt} ${i + 1}번 (${q.type})`;
          const got = bundle(q);
          const all = got.trials as Trial[];
          const some = [
            ...all.filter((t) => t[1].result === "ok").slice(0, 1),
            ...all.filter((t) => t[1].result === "wrong").slice(0, 3),
          ];
          expect(orderText(q), where).toBe(want.order);
          expect(reveal(q), where).toEqual(want.reveal);
          expect(revealText(q), where).toBe(want.revealText);
          expect(attemptsAllowed(q), where).toBe(want.tries);
          expect(correctAnswer(q), where).toEqual(want.answer);
          expect(some, where).toEqual(want.trials);
          expect(compactBoard(boardFor(q, "ask")), `${where} 처음 모습`).toEqual(want.boards[0]);
          expect(compactBoard(boardFor(q, "done")), `${where} 판정 뒤`).toEqual(want.boards[1]);
          if (q.type === "Q-07") expect(pairBoards(q).map(compactBoard), where).toEqual(want.pairs);
        });
      });
    }
  });

  it("회차 0~19의 문제마다 고를 수 있는 답 전체의 판정과 문장의 지문이 같다", () => {
    const bad: string[] = [];
    for (const id of MISSION_IDS) {
      (g.hash[id] as string[][]).forEach((row, attempt) => {
        const qs = makeSheet(id, attempt).questions;
        row.forEach((want, i) => {
          if (fp(bundle(qs[i] as Question)) !== want) bad.push(`${id}/${attempt}#${i + 1}`);
        });
      });
    }
    expect(bad).toEqual([]);
  });
});

// ---------- 5. 복습 판 (R-66) ----------
describe("복습 판", () => {
  const g = load<{
    reviews: {
      unit: number;
      pattern: string;
      records: Record<string, SlotResult>;
      full: Question[][];
      hash: string[];
      bundles: string[][];
    }[];
  }>("reviews.json");

  it("단원 5개 × 슬롯 기록 세 가지 × 회차 0~1의 문제가 값 하나까지 같다", () => {
    for (const r of g.reviews) {
      r.full.forEach((want, attempt) => {
        expect(makeReviewSheet(r.unit, attempt, r.records).questions, `${r.unit}단원 ${r.pattern} 회차 ${attempt}`).toEqual(want);
      });
    }
  });

  it("회차 0~99의 문제지 지문이 같다", () => {
    const bad: string[] = [];
    for (const r of g.reviews) {
      r.hash.forEach((want, attempt) => {
        if (fp(makeReviewSheet(r.unit, attempt, r.records).questions) !== want) bad.push(`${r.unit}/${r.pattern}/${attempt}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it("복습 문제의 판정과 실로폰의 모습도 같다", () => {
    const bad: string[] = [];
    for (const r of g.reviews) {
      r.bundles.forEach((row, attempt) => {
        const qs = makeReviewSheet(r.unit, attempt, r.records).questions;
        row.forEach((want, i) => {
          if (fp(bundle(qs[i] as Question)) !== want) bad.push(`${r.unit}/${r.pattern}/${attempt}#${i + 1}`);
        });
      });
    }
    expect(bad).toEqual([]);
  });
});

// ---------- 6. 판 진행과 기록 (R-60~R-67, 7.5절) ----------
describe("판 진행과 기록", () => {
  type Op = ["h"] | ["a", Answer, string, string, string] | ["n", string, string, number];
  interface Played {
    mission: string;
    sheet: string;
    ops: Op[];
    finished: boolean;
    results?: SlotResult[];
    retrySlots?: string[];
    retry?: string;
    usedHelp?: boolean;
    summary?: unknown;
    after: string;
    unlocked: string[];
    reviews: number[];
  }
  const g = load<{ careers: { link: ClassLink; sessions: Played[]; final: Progress }[] }>("sessions.json");

  it("미리 정한 답 차례로 150판을 이어서 하면 걸음마다의 상태, 별, 기록, 열림이 같다", () => {
    g.careers.forEach((career, c) => {
      let p = emptyProgress();
      career.sessions.forEach((played, n) => {
        const where = `${c + 1}번째 사람의 ${n + 1}번째 판 (${played.mission})`;
        const sheet = sheetFor(p, played.mission, career.link);
        expect(fp(sheet.questions), `${where} 문제지`).toBe(played.sheet);
        p = recordStart(p, played.mission);
        let s = startSession(sheet);
        played.ops.forEach((op, k) => {
          const at = `${where} ${k + 1}번째 걸음`;
          if (op[0] === "h") {
            s = markHelp(s);
          } else if (op[0] === "a") {
            const r = answer(s, op[1]);
            expect([r.outcome, r.judgement.guide, fp(r.judgement)], at).toEqual([op[2], op[3], op[4]]);
            s = r.session;
          } else {
            const r = next(s);
            s = r.session;
            expect([r.notice ?? "", s.phase, s.index], at).toEqual([op[1], op[2], op[3]]);
          }
        });
        expect(s.phase === "done", `${where} 끝났는가`).toBe(played.finished);
        if (played.finished) {
          expect(s.results, where).toEqual(played.results);
          expect(s.retryQueue, where).toEqual(played.retrySlots);
          expect(fp(s.retryQuestions), `${where} 다시 풀기 문제`).toBe(played.retry);
          expect(s.usedHelp, where).toBe(played.usedHelp);
          const done = applySession(p, s);
          expect(done.summary, `${where} 결과`).toEqual(played.summary);
          p = done.progress;
        }
        expect(fp(p), `${where} 기록`).toBe(played.after);
        expect(unlocked(p), `${where} 열린 판`).toEqual(played.unlocked);
        expect(UNITS.filter((u) => reviewOpen(p, u)), `${where} 열린 복습`).toEqual(played.reviews);
      });
      expect(p).toEqual(career.final);
    });
  });
});

// ---------- 7. 기록 읽기와 열림 (12.1절, R-62, R-64, R-70) ----------
describe("기록", () => {
  const g = load<{
    reads: [unknown, Progress][];
    opens: [Record<string, number>, number, string[], number[]][];
    stars: [number, number, boolean, number][];
    empty: Progress;
  }>("progress.json");

  it("빈 기록의 모양이 같다", () => {
    expect(emptyProgress()).toEqual(g.empty);
  });

  it("저장된 글을 읽는다. 깨진 글과 틀린 값은 오류 없이 걸러 낸다", () => {
    g.reads.forEach(([raw, want], i) => {
      expect(readProgress(raw), `${i + 1}번째: ${JSON.stringify(raw)}`).toEqual(want);
    });
  });

  it("별에 따라 판과 복습이 열린다. 수업 링크의 open도 본다", () => {
    for (const [starMap, openUnits, wantMissions, wantReviews] of g.opens) {
      const p = { ...emptyProgress(), stars: starMap };
      expect(unlocked(p, openUnits)).toEqual(wantMissions);
      expect(UNITS.filter((u) => reviewOpen(p, u, openUnits))).toEqual(wantReviews);
    }
  });

  it("별을 R-62대로 센다", () => {
    for (const [total, firstOk, usedHelp, want] of g.stars) expect(stars(total, firstOk, usedHelp)).toBe(want);
  });
});

// ---------- 8. 수업 링크 (R-70) ----------
describe("수업 링크", () => {
  const g = load<{ links: [string, ClassLink][] }>("links.json");
  it("바른 주소와 틀린 주소를 읽는다. 틀린 항목만 무시한다", () => {
    for (const [search, want] of g.links) expect(parseClassLink(search), search).toEqual(want);
  });
});

// ---------- 9. 소리 계획 (10.4·10.5절) ----------
describe("소리 계획", () => {
  const g = load<{
    echoes: { mission: string; attempt: number; plan: unknown; fast: unknown }[];
    winds: { window: Window; up: number[]; seed: number; plan: unknown; short: unknown }[];
    clashes: { window: Window; pairs: [number, number][]; plan: unknown }[];
    backings: { scale: string; plan: unknown }[];
  }>("plans.json");

  it("메아리의 가락을 한 음씩 차례로 울린다", () => {
    for (const e of g.echoes) {
      const qs = makeSheet(e.mission, e.attempt).questions;
      const q = qs[qs.length - 1] as Question;
      if (q.type !== "Q-09") throw new Error("메아리가 아니다");
      expect(echoPlan(q)).toEqual(e.plan);
      expect(echoPlan(q, 0.45)).toEqual(e.fast);
    }
  });

  it("바람은 선 막대를 여덟 번, 같은 막대를 잇달아 치지 않는다", () => {
    for (const w of g.winds) {
      expect(windPlan(w.window, w.up, mulberry32(w.seed))).toEqual(w.plan);
      expect(windPlan(w.window, w.up, mulberry32(w.seed), 3, 0.25, 0)).toEqual(w.short);
    }
  });

  it("틀림 표시는 붙은 쌍을 두 번, 쌍이 둘이면 번갈아 울린다", () => {
    for (const c of g.clashes) expect(clashPlan(c.window, c.pairs)).toEqual(c.plan);
  });

  it("잼 반주의 화음 차례와 박이 같다", () => {
    for (const b of g.backings) expect(backingPlan(b.scale)).toEqual(b.plan);
  });
});

// ---------- 10. 글 (11장, 부록 B·D) ----------
describe("글", () => {
  const g = load<{
    hash: string;
    parts: Record<string, string>;
    counts: Record<string, number>;
    missions: { id: string; order: number; unit: number; name: string; slots: number; kinds: string[] }[];
  }>("texts.json");

  it("화면의 글이 설계서의 표와 같다", () => {
    const data = TEXT_DATA as Record<string, unknown>;
    for (const key of Object.keys(g.parts)) expect(fp(data[key]), key).toBe(g.parts[key]);
    expect(fp(TEXT_DATA)).toBe(g.hash);
  });

  it("판 15개의 이름과 슬롯이 같다", () => {
    expect(
      MISSIONS.map((m) => ({
        id: m.id,
        order: m.order,
        unit: m.unit,
        name: m.name,
        slots: m.slots.length,
        kinds: m.slots.map((s) => s.kind),
      })),
    ).toEqual(g.missions);
  });
});
