/**
 * 표(설계서 11.3·11.4절)에 없는 화면의 글: 제목, 결과 화면의 별 조건, 낭독기용 말 (8.2·8.6·8.7절, 11.7절).
 * 화면은 이 글도 여기서 꺼낸다.
 */
import type { BarView } from "./board";
import { UNIT_NAMES } from "./missions";
import type { Summary } from "./progress";

/** 앱의 이름과 부제 (8.2절) */
export const APP_NAME = "펜타 판다";
export const APP_TAGLINE = "다섯 음 대나무 실로폰";

/** 만나기의 머리띠 제목 (8.6절): "만나기 · 다섯 음 만나기" */
export function introTitle(unit: number): string {
  return `만나기 · ${UNIT_NAMES[unit] ?? ""}`;
}

/** 걸음 수나 다시 풀기의 차례 표시: "3 / 9" */
export function countText(index: number, total: number): string {
  return `${index} / ${total}`;
}

/** 다시 풀기의 표시: "다시 풀기 1 / 2" */
export function retryBadge(index: number, total: number): string {
  return `다시 풀기 ${countText(index, total)}`;
}

/** 숲 지도 맨 위의 별의 수 (8.3절): "★ 12 / 45" */
export function starTotalText(stars: number): string {
  return `★ ${stars} / 45`;
}

/** 결과 화면의 별 조건 세 줄 (8.7절). met이 참인 줄에 ○를 붙인다 */
export function starConditions(summary: Summary): { text: string; met: boolean }[] {
  return [
    { text: "끝까지 했어요", met: true },
    {
      text: `한 번에 맞힌 문제 ${summary.firstOk}개(문턱 ${summary.threshold}개)`,
      met: summary.firstOk >= summary.threshold,
    },
    { text: "틀과 수첩 없이 모두 한 번에", met: summary.stars === 3 },
  ];
}

// ---------- 낭독기용 말 (11.7절) ----------

const spoken = (name: string): string => name.replace("♯", " 샵").replace("♭", " 플랫");

/** 막대: "자리 4, E, 서 있음". 고른 막대는 끝에 "고름", 깃발이 있으면 "집". 이름표를 숨긴 막대는 이름을 읽지 않는다 */
export function barSpeech(bar: BarView, picked: boolean = false): string {
  const parts = [`자리 ${bar.cell}`];
  if (bar.label.length) parts.push(bar.label.map(spoken).join(" 또는 "));
  parts.push(bar.up ? "서 있음" : "누워 있음");
  if (picked) parts.push("고름");
  if (bar.flag) parts.push("집");
  return parts.join(", ");
}

/** 별: "별 셋 가운데 2개" */
export function starsSpeech(count: number): string {
  return `별 셋 가운데 ${count}개`;
}

/** 틀 보기 단추 */
export const FRAME_SPEECH = "틀 보기. 누르면 셋째 별을 받을 수 없어요";

/** 진행 점: "3번째 문제, 모두 6문제" */
export function dotsSpeech(index: number, total: number): string {
  return `${index}번째 문제, 모두 ${total}문제`;
}
