/** 화면의 글을 꺼내는 함수 (설계서 11장, 부록 B·D). 화면은 글을 직접 적지 않고 여기서 꺼낸다 (7.1절). */
import { scaleName, kindOf, pretty, rootOf } from "./music";
import { TEXT_DATA } from "./texts.data";
import type { Question, ScaleId } from "./types";

/** 낱말 줄기 (부록 D) */
export interface Stem {
  unit: number;
  /** 주문 문장. param이 있으면 {name}에 음계 이름을 넣는다 */
  text: string;
  /** 보기. 첫째가 정답이다. param이 있는 줄기는 보기를 엔진이 만든다 */
  options?: string[];
  /** 풀이 */
  note: string;
  param?: boolean;
}

/** 만나기 대본의 한 걸음 (부록 B) */
export interface IntroStep {
  who: string;
  line: string;
  screen: string;
  todo: string;
}
export interface Intro {
  title: string;
  steps: IntroStep[];
}

/** 수첩 카드 (11장) */
export interface NotebookCard {
  id: string;
  title: string;
  lines: string[];
}

const GUIDES = TEXT_DATA.guides as Record<string, { when: string; text: string }>;
const ORDERS = TEXT_DATA.orders as Record<string, { type: string; text: string }>;
const LABELS = TEXT_DATA.labels as Record<string, string>;
const STEMS = TEXT_DATA.stems as Record<string, Stem>;
const INTROS = TEXT_DATA.intros as Record<string, Intro>;

/** 틀의 {이름} 자리에 값을 넣는다. 값이 없는 자리는 그대로 둔다 */
export function fill(template: string, vars: Record<string, string> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => vars[key] ?? whole);
}

/** 틀에 들어 있는 {이름}들 */
export function placeholders(template: string): string[] {
  const out: string[] = [];
  for (const m of template.matchAll(/\{(\w+)\}/g)) out.push(m[1] as string);
  return out;
}

/** 안내 문장의 틀 (T-xx) */
export function guideTemplate(id: string): string {
  const g = GUIDES[id];
  if (!g) throw new Error(`안내 문장이 없다: ${id}`);
  return g.text;
}

/** 안내 문장 (T-xx) */
export function text(id: string, vars?: Record<string, string>): string {
  return fill(guideTemplate(id), vars);
}

/** 단추와 이름표의 글 (L-xx) */
export function label(id: string): string {
  const l = LABELS[id];
  if (l === undefined) throw new Error(`단추 글이 없다: ${id}`);
  return l;
}

/** 낱말 줄기 (W-xx) */
export function stem(id: string): Stem {
  const s = STEMS[id];
  if (!s) throw new Error(`낱말 줄기가 없다: ${id}`);
  return s;
}

/** 낱말 줄기의 번호들 */
export function stemIds(): string[] {
  return Object.keys(STEMS);
}

/** Q-07의 풀이: 0 = 음이 같음, 1 = 집이 같음, 2 = 둘 다 아님 */
export function relationText(answer: number): string {
  return TEXT_DATA.relations[answer] as string;
}

function orderTemplate(q: Question): string {
  if (q.type === "Q-08") return stem(q.stem).text;
  const o = ORDERS[q.order.id];
  if (!o) throw new Error(`주문 문장이 없다: ${q.order.id}`);
  return o.text;
}

/** 주문 문장. 소리가 꺼져 있을 때의 메아리는 T-87을 쓴다 */
export function orderText(q: Question, opts: { soundOff?: boolean } = {}): string {
  if (q.type === "Q-09" && opts.soundOff) return text("T-87");
  return fill(orderTemplate(q), q.order.vars);
}

/** 주문 문장을 조각으로 나눈 것. strong인 조각(음계 이름, 화음 기호)은 굵은 숲 색으로 그린다 */
export function orderParts(q: Question, opts: { soundOff?: boolean } = {}): { text: string; strong: boolean }[] {
  if (q.type === "Q-09" && opts.soundOff) return [{ text: text("T-87"), strong: false }];
  const strongKeys = q.order.id === "O-07" ? ["kind"] : ["name", "name2", "chord"];
  const out: { text: string; strong: boolean }[] = [];
  const template = orderTemplate(q);
  let last = 0;
  for (const m of template.matchAll(/\{(\w+)\}/g)) {
    const at = m.index ?? 0;
    const key = m[1] as string;
    if (at > last) out.push({ text: template.slice(last, at), strong: false });
    out.push({ text: q.order.vars[key] ?? m[0], strong: strongKeys.includes(key) });
    last = at + m[0].length;
  }
  if (last < template.length) out.push({ text: template.slice(last), strong: false });
  return out;
}

/** 이름 보기 단추의 두 줄: ["C 메이저", "펜타토닉"], ["A 블루스", "스케일"] */
export function scaleNameLines(s: ScaleId): [string, string] {
  const k = kindOf(s);
  const first = `${pretty(rootOf(s))} ${k === "M" ? "메이저" : k === "m" ? "마이너" : "블루스"}`;
  return [first, k === "b" ? "스케일" : "펜타토닉"];
}

/** 보기 단추의 글 (한 줄) */
export function optionLabel(q: Question, index: number): string {
  if (q.type === "Q-07" || q.type === "Q-14") return label(q.options[index] as string);
  if (q.type === "Q-08") return q.options[index] as string;
  if (q.type === "Q-04a" || q.type === "Q-04b" || q.type === "Q-06" || q.type === "Q-11") {
    return scaleName(q.options[index] as string);
  }
  throw new Error(`보기가 없는 문제: ${q.type}`);
}

/** 만나기 대본 (단원 1~5) */
export function introScript(unit: number): Intro {
  const i = INTROS[String(unit)];
  if (!i) throw new Error(`만나기가 없다: ${unit}`);
  return i;
}

/** 수첩 카드 여덟 장 */
export function notebookCards(): NotebookCard[] {
  return TEXT_DATA.notebook;
}
