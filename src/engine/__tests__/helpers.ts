/** 시험에서 함께 쓰는 것: 검증 자료 읽기, 지문, 실로폰 모습의 짧은 모양. */
import { readFileSync } from "node:fs";
import {
  answerSpace,
  attemptsAllowed,
  boardFor,
  judge,
  judgementText,
  orderText,
  pairBoards,
  reveal,
  revealText,
  type Answer,
  type Board,
  type Question,
} from "../index";

/** 검증 자료(golden 폴더의 JSON)를 읽는다 */
export function load<T>(name: string): T {
  return JSON.parse(readFileSync(new URL(`./golden/${name}`, import.meta.url), "utf8")) as T;
}

/** 열쇠를 차례로 늘어놓고 빈칸을 없앤 JSON 글. 규칙 모형(파이썬)의 것과 글자 하나까지 같아야 한다 */
export function canon(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  switch (typeof v) {
    case "string":
      return JSON.stringify(v);
    case "number":
      return String(v);
    case "boolean":
      return v ? "true" : "false";
    case "object": {
      const o = v as Record<string, unknown>;
      const keys = Object.keys(o)
        .filter((k) => o[k] !== undefined)
        .sort();
      return `{${keys.map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(",")}}`;
    }
    default:
      throw new Error(`지문을 만들 수 없는 값: ${typeof v}`);
  }
}

/** FNV-1a 32비트 (UTF-8 바이트). 여덟 자리 16진수 */
export function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text)) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** 값의 지문 */
export const fp = (v: unknown): string => fnv(canon(v));

/** 실로폰 모습의 짧은 모양: [창의 첫 음, 창의 종류, 모드, 막대 13개([이름표, 계이름, 번호, 표시 비트]), 붙인 이름] */
export function compactBoard(b: Board | null): unknown {
  if (b === null) return null;
  const rows = b.bars.map((bar) => {
    const bits =
      (bar.up ? 1 : 0) |
      (bar.flag ? 2 : 0) |
      (bar.lock ? 4 : 0) |
      (bar.glow ? 8 : 0) |
      (bar.blink ? 16 : 0) |
      (bar.blue ? 32 : 0) |
      (bar.row === "back" ? 64 : 0);
    return [bar.label.join("/"), bar.solfege ?? "", bar.degree ?? "", bits];
  });
  const kind = b.window.kind + (b.window.variant ? `:${b.window.variant}` : "");
  return [b.window.base, kind, b.mode, rows, b.caption ?? ""];
}

/** 메아리의 답 공간 대신 쓰는 시도들: 정답, 자리마다 틀린 음, 도중까지만 친 것, 하나 더 친 것 */
export function echoTrials(q: Extract<Question, { type: "Q-09" }>): Answer[] {
  const a = q.answer;
  const out: number[][] = [a.slice()];
  for (let i = 0; i < a.length; i++) {
    for (const c of q.cells) if (c !== a[i]) out.push([...a.slice(0, i), c]);
  }
  for (let i = 0; i < a.length; i++) out.push(a.slice(0, i));
  out.push([...a, a[0] as number]);
  return out;
}

/** 견줄 답 전체 */
export function trials(q: Question): Answer[] {
  return q.type === "Q-09" ? echoTrials(q) : (answerSpace(q) as Answer[]);
}

/** 문제 하나에서 견줄 것 전부 (규칙 모형의 q_bundle과 같은 모양) */
export function bundle(q: Question): Record<string, unknown> {
  const out: Record<string, unknown> = {
    order: orderText(q),
    reveal: reveal(q),
    revealText: revealText(q),
    trials: trials(q).map((a) => {
      const j = judge(q, a);
      return [a, j, judgementText(q, j)];
    }),
    tries: attemptsAllowed(q),
    boards: [compactBoard(boardFor(q, "ask")), compactBoard(boardFor(q, "done"))],
  };
  if (q.type === "Q-07") out.pairs = pairBoards(q).map(compactBoard);
  return out;
}
