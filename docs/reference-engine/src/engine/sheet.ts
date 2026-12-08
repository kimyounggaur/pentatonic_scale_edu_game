/** 문제 만들기 (설계서 6.4절, R-40~R-49, R-61, R-66). */
import { missionOf, missionsOfUnit, reviewId } from "./missions";
import {
  CELLS,
  KIND_NAME,
  MAJOR_NAME,
  MINOR_NAME,
  SEVEN,
  SEVEN_INTERVALS,
  VARIANTS,
  baseMidi,
  byInterval,
  chordScale,
  chordSymbol,
  degreeName,
  forestCells,
  forestStand,
  forestWindow,
  homeWindow,
  isBlackKey,
  kindOf,
  mod,
  numSort,
  parallel,
  pitchClass,
  pretty,
  relative,
  rootOf,
  scaleId,
  scaleName,
  solfegeName,
  spell,
  without,
} from "./music";
import { BASE_SEED, makeRng, missionSeed, type Rng } from "./rng";
import { stem } from "./texts";
import type {
  Cell,
  Order,
  Q01,
  Q02,
  Q03a,
  Q03b,
  Q04a,
  Q04b,
  Q05,
  Q06,
  Q07,
  Q08,
  Q09,
  Q10,
  Q11,
  Q12,
  Q14,
  Q15,
  Quality,
  Question,
  ScaleId,
  Sheet,
  SheetCarry,
  Slot,
  SlotResult,
  Variant,
} from "./types";

/** 만든 문제와, 같은 문제인지 가리는 열쇠 (R-44) */
interface Made {
  q: Question;
  key: unknown[];
}

interface Ctx {
  used: ScaleId[];
  keys: string[];
  memo: SheetCarry["memo"];
}

const newCtx = (): Ctx => ({ used: [], keys: [], memo: { cells: {}, point: {} } });
const order = (id: string, vars: Record<string, string> = {}): Order => ({ id, vars });

// ---------- 문제 종류마다 ----------

/** Q-01 빼기 */
function qRemove(s: ScaleId): Made {
  const k = kindOf(s);
  const locked = k === "M" ? [0, 4, 7, 12] : [0, 3, 7, 12];
  const q: Q01 = {
    type: "Q-01",
    slot: "",
    order: order("O-01", { name: scaleName(s) }),
    window: homeWindow(s),
    stand: [...SEVEN[k], 12],
    scale: s,
    locked,
    free: without(SEVEN[k], locked),
    answer: numSort(without(SEVEN[k], CELLS[k])),
  };
  return { q, key: ["Q-01", s] };
}

/** Q-02, Q-13 세우기 */
function qBuild(s: ScaleId): Made {
  const k = kindOf(s);
  const q: Q02 = {
    type: k === "b" ? "Q-13" : "Q-02",
    slot: "",
    order: order(k === "b" ? "O-15" : "O-02", { name: scaleName(s) }),
    window: homeWindow(s),
    stand: [0, 12],
    scale: s,
    need: CELLS[k].length - 1,
    answer: numSort(CELLS[k].slice(1)),
  };
  return { q, key: ["build", s] };
}

/** 음계 밖의 자리 (1~11) */
function outsiders(s: ScaleId): Cell[] {
  const cells = CELLS[kindOf(s)];
  const out: Cell[] = [];
  for (let c = 1; c < 12; c++) if (!cells.includes(c)) out.push(c);
  return out;
}

/** 일곱 음 음계에서 빠진 음의 자리 */
function dropped(s: ScaleId): Cell[] {
  const k = kindOf(s);
  return without(SEVEN[k === "b" ? "m" : k], CELLS[k]);
}

/** Q-03a 끼어든 막대 */
function qExtra(s: ScaleId, mode: Slot["mode"], rng: Rng, avoid: Cell[]): Made {
  const pool = mode === "dia" ? dropped(s) : outsiders(s);
  let pool2 = without(pool, avoid);
  if (!pool2.length) pool2 = pool;
  const o = rng.pick(pool2);
  const cells = CELLS[kindOf(s)];
  const q: Q03a = {
    type: "Q-03a",
    slot: "",
    order: order("O-03", { name: scaleName(s) }),
    window: homeWindow(s),
    stand: numSort([...cells, o, 12]),
    scale: s,
    choices: numSort([...cells.slice(1), o]),
    answer: o,
  };
  return { q, key: ["Q-03a", s, o] };
}

/** 어긋남 목록 (부록 A.3): [제자리, 어긋난 자리, 다른 막대와 붙는가] */
export function shiftVariants(s: ScaleId): [Cell, Cell, boolean][] {
  const cells = CELLS[kindOf(s)];
  const out: [Cell, Cell, boolean][] = [];
  for (const m of cells.slice(1)) {
    for (const d of [-1, 1]) {
      const t = m + d;
      if (t >= 1 && t <= 11 && !cells.includes(t)) {
        const rest = [...cells.filter((c) => c !== m), 12];
        out.push([m, t, rest.some((c) => Math.abs(t - c) === 1)]);
      }
    }
  }
  return out;
}

/** Q-03b 어긋난 막대 */
function qShift(s: ScaleId, mode: Slot["mode"], rng: Rng): Made {
  let vs = shiftVariants(s);
  if (mode === "adj") vs = vs.filter((v) => v[2]);
  const [m, t] = rng.pick(vs);
  const cells = CELLS[kindOf(s)];
  const stand = numSort([...cells.filter((c) => c !== m), t, 12]);
  const q: Q03b = {
    type: "Q-03b",
    slot: "",
    order: order("O-04", { name: scaleName(s) }),
    window: homeWindow(s),
    stand,
    scale: s,
    choices: stand.filter((c) => c !== 0 && c !== 12),
    answer: t,
    homeCell: m,
  };
  return { q, key: ["Q-03b", s, m, t] };
}

/** Q-04a 이름 붙이기 */
function qNameFlag(s: ScaleId, mode: Slot["mode"], rng: Rng): Made {
  const p = pitchClass(rootOf(s));
  let opts: ScaleId[];
  if (mode === "blues") {
    const rm = MINOR_NAME[p] as string;
    opts = [scaleId(rm, "b"), scaleId(rm, "m"), scaleId(MAJOR_NAME[p] as string, "M"), relative(scaleId(rm, "m"))];
  } else {
    opts = [s, parallel(s), relative(s)];
  }
  opts = rng.shuffle(opts);
  const q: Q04a = {
    type: "Q-04a",
    slot: "",
    order: order("O-05"),
    window: homeWindow(s),
    stand: [...CELLS[kindOf(s)], 12],
    scale: s,
    options: opts,
    answer: s,
  };
  return { q, key: ["Q-04a", s] };
}

/** Q-04b 이름 두 개 */
function qTwoNames(set: ScaleId, rng: Rng): Made {
  const v = rng.pick(VARIANTS);
  const rel = relative(set);
  const opts = rng.shuffle([set, rel, parallel(set), parallel(rel)]);
  const q: Q04b = {
    type: "Q-04b",
    slot: "",
    order: order("O-06"),
    window: forestWindow(set, v),
    stand: forestStand(v),
    set,
    options: opts,
    answer: [set, rel].sort(),
  };
  return { q, key: ["Q-04b", set] };
}

/** Q-05 집 찾기 */
function qFindHome(set: ScaleId, ask: Quality, rng: Rng): Made {
  const v = rng.pick(VARIANTS);
  const fc = forestCells(v);
  const q: Q05 = {
    type: "Q-05",
    slot: "",
    order: order("O-07", { kind: KIND_NAME[ask] }),
    window: forestWindow(set, v),
    stand: forestStand(v),
    set,
    ask,
    choices: forestStand(v),
    answer: ask === "M" ? fc.도 : fc.라,
  };
  return { q, key: ["Q-05", set, ask] };
}

/** Q-06 나란한 짝 */
function qRelative(s: ScaleId, rng: Rng): Made {
  const p = pitchClass(rootOf(s));
  const k = kindOf(s);
  const ans = relative(s);
  const wrong =
    k === "M"
      ? [parallel(s), scaleId(MINOR_NAME[mod(p + 4, 12)] as string, "m"), scaleId(MINOR_NAME[mod(p + 3, 12)] as string, "m")]
      : [parallel(s), scaleId(MAJOR_NAME[mod(p + 7, 12)] as string, "M"), scaleId(MAJOR_NAME[mod(p - 3, 12)] as string, "M")];
  const opts = rng.shuffle([ans, ...wrong]);
  const q: Q06 = {
    type: "Q-06",
    slot: "",
    order: order("O-08", { name: scaleName(s), kind: KIND_NAME[k === "M" ? "m" : "M"] }),
    window: homeWindow(s),
    stand: [...CELLS[k], 12],
    scale: s,
    options: opts,
    answer: ans,
    sameHome: wrong[0] as ScaleId,
  };
  return { q, key: ["Q-06", s] };
}

const REL_KINDS = ["rel", "par", "oth4", "oth2"] as const;
type RelKind = (typeof REL_KINDS)[number];

/** Q-07 두 음계의 사이 */
function qPair(set: ScaleId, relKind: RelKind): Made {
  const p = pitchClass(rootOf(set));
  const other =
    relKind === "rel"
      ? relative(set)
      : relKind === "par"
        ? parallel(set)
        : scaleId(MINOR_NAME[mod(p + (relKind === "oth4" ? 4 : 2), 12)] as string, "m");
  const q: Q07 = {
    type: "Q-07",
    slot: "",
    order: order("O-09", { name: scaleName(set), name2: scaleName(other) }),
    pair: [set, other],
    options: ["L-22", "L-23", "L-24"],
    answer: relKind === "rel" ? 0 : relKind === "par" ? 1 : 2,
  };
  return { q, key: ["Q-07", set, relKind] };
}

/** 메아리의 가락 (R-45) */
export function melody(cellsIn: readonly Cell[], length: number, must: readonly Cell[], rng: Rng): Cell[] {
  const cells = numSort(cellsIn);
  for (let tries = 0; tries < 50; tries++) {
    const seq = [rng.int(cells.length)];
    let repeated = false;
    while (seq.length < length) {
      const last = seq[seq.length - 1] as number;
      const moves: [number, number][] = [[-1, 3], [1, 3], [-2, 1], [2, 1], [0, repeated ? 0 : 1]];
      const cand: number[] = [];
      const weights: number[] = [];
      for (const [step, w] of moves) {
        const j = last + step;
        if (j >= 0 && j < cells.length && w > 0) {
          cand.push(j);
          weights.push(w);
        }
      }
      const nx = rng.weighted(cand, weights);
      repeated = nx === last;
      seq.push(nx);
    }
    const notes = seq.map((i) => cells[i] as Cell);
    if (new Set(notes).size >= 2 && must.every((m) => notes.includes(m))) return notes;
  }
  const notes: Cell[] = [];
  for (let i = 0; i < length; i++) notes.push(cells[i % cells.length] as Cell);
  must.forEach((m, i) => {
    notes[i] = m;
  });
  return notes;
}

/** Q-09 메아리 */
function qEcho(s: ScaleId, cells: readonly Cell[], length: number, must: readonly Cell[], rng: Rng): Made {
  const sorted = numSort(cells);
  const q: Q09 = {
    type: "Q-09",
    slot: "",
    order: order("O-11"),
    window: homeWindow(s),
    stand: sorted,
    scale: s,
    cells: sorted,
    answer: melody(cells, length, must, rng),
  };
  return { q, key: ["Q-09", s, sorted, length] };
}

/** Q-10 숨은 화음 (R-49) */
function qHiddenChord(set: ScaleId, quality: Quality, rng: Rng): Made {
  const v = rng.pick<Variant>(quality === "M" ? ["B1", "B2"] : ["A1", "A2"]);
  const fc = forestCells(v);
  const rootName = quality === "M" ? rootOf(set) : `${rootOf(relative(set))}m`;
  const q: Q10 = {
    type: "Q-10",
    slot: "",
    order: order("O-12", { quality: quality === "M" ? "메이저" : "마이너" }),
    window: forestWindow(set, v),
    stand: forestStand(v),
    set,
    quality,
    chord: pretty(rootName),
    answer: numSort(quality === "M" ? [fc.도, fc.미, fc.솔] : [fc.라, fc.도, fc.미]),
  };
  return { q, key: ["Q-10", set, quality] };
}

/** Q-11 화음에 꼭 맞는 다섯 음 (R-48) */
function qChordFit(root: number, quality: Quality, rng: Rng, progression: [number, Quality][] | null): Made {
  const ans = chordScale(root, quality);
  const par = parallel(ans);
  let wrong: ScaleId[];
  if (progression) {
    const others = progression
      .filter(([r, ql]) => !(mod(r, 12) === mod(root, 12) && ql === quality))
      .map(([r, ql]) => chordScale(r, ql));
    wrong = [par, ...others.slice(0, 2)];
  } else {
    wrong = [par, chordScale(root + 7, quality), chordScale(root + 5, quality)];
  }
  const opts = rng.shuffle([ans, ...wrong]);
  const chord = chordSymbol(root, quality);
  const q: Q11 = {
    type: "Q-11",
    slot: "",
    order: order("O-13", { chord }),
    window: { base: baseMidi(root), kind: "home" },
    stand: [0, quality === "M" ? 4 : 3, 7],
    chord,
    root: mod(root, 12),
    quality,
    options: opts,
    answer: ans,
  };
  if (progression) q.progression = progression.map(([r, ql]) => chordSymbol(r, ql));
  return { q, key: ["Q-11", mod(root, 12), quality, progression !== null] };
}

/** Q-12 파란 막대의 자리 */
function qBlue(s: ScaleId): Made {
  const q: Q12 = {
    type: "Q-12",
    slot: "",
    order: order("O-14", { name: scaleName(s) }),
    window: homeWindow(s),
    stand: [...CELLS.m, 12],
    scale: s,
    choices: [1, 2, 4, 6, 8, 9, 11],
    answer: 6,
  };
  return { q, key: ["Q-12", s] };
}

/** Q-14 안팎 (R-47) */
function qInout(s: ScaleId, inside: boolean, rng: Rng, avoid: Cell[]): Made {
  const k = kindOf(s);
  let cell: Cell;
  if (inside) {
    let pool = without(CELLS[k].slice(1), avoid);
    if (!pool.length) pool = CELLS[k].slice(1);
    cell = rng.pick(pool);
  } else {
    let outs = without(outsiders(s), avoid);
    if (!outs.length) outs = outsiders(s);
    const dr = dropped(s);
    cell = rng.weighted(outs, outs.map((c) => (dr.includes(c) ? 3 : 1)));
  }
  const q: Q14 = {
    type: "Q-14",
    slot: "",
    order: order("O-16", { name: scaleName(s) }),
    window: homeWindow(s),
    stand: [0, 12],
    scale: s,
    cell,
    options: ["L-20", "L-21"],
    answer: inside ? 0 : 1,
  };
  return { q, key: ["Q-14", s, cell] };
}

/** Q-15 계이름·번호로 가리키기 (R-47) */
function qPoint(s: ScaleId, naming: "sol" | "num", rng: Rng, avoid: Cell[]): Made {
  const k = kindOf(s);
  let pool = without(CELLS[k], avoid);
  if (!pool.length) pool = CELLS[k];
  const cell = rng.pick(pool);
  const what = (naming === "sol" ? solfegeName(k, cell) : null) ?? degreeName(k, cell) ?? "";
  const q: Q15 = {
    type: "Q-15",
    slot: "",
    order: order("O-17", { name: scaleName(s), what: naming === "num" ? what : `'${what}'` }),
    window: homeWindow(s),
    stand: [...CELLS[k], 12],
    scale: s,
    naming,
    what,
    answer: cell === 0 ? [0, 12] : [cell],
  };
  return { q, key: ["Q-15", s, naming, cell] };
}

/** Q-08 낱말 문제 (부록 D) */
function qWord(stemId: string, rng: Rng, s: ScaleId | null): Made {
  const st = stem(stemId);
  let opts: string[];
  let ans: string;
  if (st.options) {
    opts = st.options.slice();
    ans = opts[0] as string;
  } else {
    if (s === null) throw new Error(`음계가 필요한 줄기: ${stemId}`);
    const r = rootOf(s);
    const p = pitchClass(r);
    if (stemId === "W-10") {
      const seven = byInterval(r, SEVEN_INTERVALS.M).map(pretty);
      ans = rng.pick([seven[3] as string, seven[6] as string]);
      opts = [ans, ...rng.shuffle(spell(s)).slice(0, 3)];
    } else if (stemId === "W-11") {
      const n = CELLS.M.filter((c) => isBlackKey(p + c)).length;
      const cand = [n - 2, n - 1, n + 1, n + 2].filter((x) => x >= 0 && x <= 5);
      const wrong = rng.shuffle(cand).slice(0, 3);
      ans = `${n}개`;
      opts = [ans, ...wrong.map((x) => `${x}개`)];
    } else if (stemId === "W-30") {
      const c = chordSymbol;
      opts = [
        `${c(p, "M")} · ${c(p - 3, "m")}`,
        `${c(p, "M")} · ${c(p + 5, "M")}`,
        `${c(p, "M")} · ${c(p + 7, "M")}`,
        `${c(p - 3, "m")} · ${c(p + 2, "m")}`,
      ];
      ans = opts[0] as string;
    } else {
      throw new Error(`보기를 만들 수 없는 줄기: ${stemId}`);
    }
  }
  opts = rng.shuffle(opts);
  const q: Q08 = {
    type: "Q-08",
    slot: "",
    order: order("O-10", s !== null && st.param ? { name: scaleName(s) } : {}),
    stem: stemId,
    options: opts,
    answer: ans,
  };
  if (s !== null) q.scale = s;
  return { q, key: ["Q-08", stemId, s] };
}

// ---------- 슬롯 채우기 (R-42~R-44) ----------

function fillSlot(slot: Slot, rng: Rng, ctx: Ctx): Question {
  const pool = slot.pool ?? [];
  const pickScale = (from: ScaleId[]): ScaleId => {
    let p = from;
    if (slot.fresh) {
      const fresh = p.filter((x) => !ctx.used.includes(x));
      if (fresh.length) p = fresh;
    }
    return rng.pick(p);
  };
  const usedCells = (s: ScaleId): Cell[] => ctx.memo.cells[s] ?? [];

  const makeOne = (): Made => {
    switch (slot.kind) {
      case "remove":
        return qRemove(pickScale(pool));
      case "build":
        return qBuild(pickScale(pool));
      case "extra": {
        const s = pickScale(pool);
        return qExtra(s, slot.mode, rng, usedCells(s));
      }
      case "shift":
        return qShift(pickScale(pool), slot.mode, rng);
      case "word": {
        const id = rng.pick(slot.stems ?? []);
        const s = stem(id).param ? pickScale(pool) : null;
        return qWord(id, rng, s);
      }
      case "inout2": {
        const s = pickScale(pool);
        const first = rng.int(2) === 0;
        ctx.memo.inout2 = [s, !first];
        return qInout(s, first, rng, usedCells(s));
      }
      case "inout2b": {
        const [s, inside] = ctx.memo.inout2 as [ScaleId, boolean];
        return qInout(s, inside, rng, usedCells(s));
      }
      case "inout": {
        const s = pickScale(pool);
        const inside = rng.int(2) === 0;
        return qInout(s, inside, rng, usedCells(s));
      }
      case "point": {
        const s = pickScale(pool);
        return qPoint(s, slot.naming ?? "sol", rng, ctx.memo.point[s] ?? []);
      }
      case "echo": {
        const s = pickScale(pool);
        const cells = slot.cells === "all" || slot.cells === undefined ? [...CELLS[kindOf(s)], 12] : slot.cells;
        return qEcho(s, cells, slot.length ?? 4, slot.must ?? [], rng);
      }
      case "home": {
        const ask = slot.ask !== undefined && slot.ask !== "any" ? slot.ask : rng.pick<Quality>(["M", "m"]);
        return qFindHome(pickScale(pool), ask, rng);
      }
      case "rel":
        return qRelative(pickScale(pool), rng);
      case "two":
        return qTwoNames(pickScale(pool), rng);
      case "pair": {
        const s = pickScale(pool);
        return qPair(s, rng.pick(REL_KINDS));
      }
      case "nameflag":
        return qNameFlag(pickScale(pool), slot.mode, rng);
      case "hidden": {
        const quality =
          slot.quality !== undefined && slot.quality !== "any" ? slot.quality : rng.pick<Quality>(["M", "m"]);
        return qHiddenChord(pickScale(pool), quality, rng);
      }
      case "fit": {
        const quality =
          slot.quality !== undefined && slot.quality !== "any" ? slot.quality : rng.pick<Quality>(["M", "m"]);
        const all = slot.roots ?? [];
        let roots = all.filter((r) => !ctx.keys.includes(JSON.stringify(["Q-11", mod(r, 12), quality, false])));
        if (!roots.length) roots = all;
        return qChordFit(rng.pick(roots), quality, rng, null);
      }
      case "prog": {
        const idx = slot.idx ?? 0;
        if (idx === 0) {
          const key = rng.pick(slot.keys ?? []);
          const quality = slot.quality as Quality;
          ctx.memo.prog = [
            [key, quality],
            [key + 5, quality],
            [key + 7, quality],
          ];
        }
        const prog = ctx.memo.prog as [number, Quality][];
        const [root, quality] = prog[idx] as [number, Quality];
        const made = qChordFit(root, quality, rng, prog);
        return { q: made.q, key: [...made.key, idx] };
      }
      case "blue":
        return qBlue(pickScale(pool));
    }
  };

  // 같은 문제가 뽑히면 다시 뽑는다 (R-44). 풀이 하나뿐이면 그대로 쓴다
  let made = makeOne();
  for (let tries = 1; tries < 40 && ctx.keys.includes(JSON.stringify(made.key)); tries++) made = makeOne();

  const key = JSON.stringify(made.key);
  if (!ctx.keys.includes(key)) ctx.keys.push(key);
  const q = made.q;
  const s = "scale" in q ? q.scale : "set" in q ? q.set : undefined;
  if (s !== undefined) {
    if (!ctx.used.includes(s)) ctx.used.push(s);
    if (q.type === "Q-03a") ctx.memo.cells[s] = [...usedCells(s), q.answer];
    if (q.type === "Q-14") ctx.memo.cells[s] = [...usedCells(s), q.cell];
    if (q.type === "Q-15") ctx.memo.point[s] = [...(ctx.memo.point[s] ?? []), q.answer[0] as Cell];
  }
  return q;
}

// ---------- 문제지 ----------

function carryOf(rng: Rng, ctx: Ctx, slots: Slot[]): SheetCarry {
  return { rng: rng.state(), used: ctx.used, keys: ctx.keys, memo: ctx.memo, slots };
}

/**
 * 판의 문제지 (R-40, R-42).
 * attempt는 회차(그 판을 시작한 횟수, 처음이 0), base는 씨앗의 바탕(수업 링크의 seed를 쓰면 그 값).
 */
export function makeSheet(missionId: string, attempt: number = 0, base: number = BASE_SEED): Sheet {
  const mission = missionOf(missionId);
  const rng = makeRng(missionSeed(mission.order, attempt, base));
  const ctx = newCtx();
  const questions = mission.slots.map((slot, i) => {
    const q = fillSlot(slot, rng, ctx);
    q.slot = `${missionId}#${i + 1}`;
    return q;
  });
  return { missionId, attempt, base, questions, carry: carryOf(rng, ctx, mission.slots) };
}

/**
 * 복습 판의 문제지 (R-66): 메아리가 아닌 슬롯 일곱 개(덜 익힌 슬롯의 무게가 3배) + 메아리 하나.
 * records는 슬롯마다의 가장 최근 결과(기록의 slots).
 */
export function makeReviewSheet(
  unit: number,
  attempt: number = 0,
  records: Record<string, SlotResult> = {},
  base: number = BASE_SEED,
): Sheet {
  const rng = makeRng(missionSeed(100 + unit, attempt, base));
  const all = missionsOfUnit(unit).flatMap((m) => m.slots.map((slot, i) => ({ id: `${m.id}#${i + 1}`, slot })));
  const normal = all.filter((x) => x.slot.kind !== "echo");
  const echoes = all.filter((x) => x.slot.kind === "echo");

  // ② 무게 뽑기로 일곱 개 (뽑힌 것은 뺀다)
  const pool = normal.slice();
  const chosen: { id: string; slot: Slot }[] = [];
  while (chosen.length < 7 && pool.length) {
    const it = rng.weighted(pool, pool.map((x) => (records[x.id] === "ok" ? 1 : 3)));
    pool.splice(pool.indexOf(it), 1);
    chosen.push(it);
  }

  // ⑥ 앞 슬롯에 기대는 슬롯은 풀어 쓴다
  const plain = chosen.map(({ id, slot }) => {
    if (slot.kind === "inout2" || slot.kind === "inout2b") {
      return { id, slot: { kind: "inout", pool: ["C:M"] } as Slot };
    }
    if (slot.kind === "prog") {
      const major = id === "4-3#1" || id === "4-3#2" || id === "4-3#3";
      return {
        id,
        slot: (major
          ? { kind: "fit", roots: [0, 5, 7, 2, 9, 10, 3], quality: "M" }
          : { kind: "fit", roots: [9, 2, 4, 11, 7], quality: "m" }) as Slot,
      };
    }
    return { id, slot };
  });

  // ③ 풀이 좁은 슬롯부터 만든다
  const width = (sl: Slot): number => (sl.pool ?? sl.roots ?? sl.stems ?? [0]).length;
  const makeOrder = plain
    .map((_, i) => i)
    .sort((a, b) => width((plain[a] as { slot: Slot }).slot) - width((plain[b] as { slot: Slot }).slot) || a - b);
  const ctx = newCtx();
  const made: Question[] = [];
  for (const i of makeOrder) {
    const item = plain[i] as { id: string; slot: Slot };
    const q = fillSlot(item.slot, rng, ctx);
    q.slot = item.id;
    made[i] = q;
  }

  // ④ 차례를 섞고 ⑤ 메아리 하나를 맨 끝에 둔다
  const perm = rng.shuffle(plain.map((_, i) => i));
  const questions = perm.map((i) => made[i] as Question);
  const slots = perm.map((i) => (plain[i] as { slot: Slot }).slot);
  const echo = rng.pick(echoes);
  const eq = fillSlot(echo.slot, rng, ctx);
  eq.slot = echo.id;
  questions.push(eq);
  slots.push(echo.slot);

  return { missionId: reviewId(unit), attempt, base, questions, carry: carryOf(rng, ctx, slots) };
}

/**
 * 다시 풀기 문제 (R-61). indexes는 놓친 본 문제의 번호(먼저 놓친 것부터, 둘까지).
 * 본 문제를 만든 난수를 이어서 같은 슬롯의 규칙으로 새 문제를 만든다. sheet는 바꾸지 않는다.
 */
export function makeRetryQuestions(sheet: Sheet, indexes: readonly number[]): Question[] {
  const rng = makeRng(sheet.carry.rng);
  const ctx: Ctx = {
    used: sheet.carry.used.slice(),
    keys: sheet.carry.keys.slice(),
    memo: JSON.parse(JSON.stringify(sheet.carry.memo)) as SheetCarry["memo"],
  };
  return indexes.map((i) => {
    const slot = sheet.carry.slots[i];
    const source = sheet.questions[i];
    if (!slot || !source) throw new Error(`문제 번호가 틀렸다: ${i}`);
    const q = fillSlot(slot, rng, ctx);
    q.slot = source.slot;
    q.retry = true;
    return q;
  });
}
