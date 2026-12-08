/** 수업 링크 (설계서 R-70, 12.3절). */
import { MISSION_IDS } from "./missions";
import type { ClassLink } from "./types";

/**
 * 주소의 ? 뒷부분(location.search)을 읽는다.
 * 값이 틀린 항목은 그 항목만 무시한다. 같은 이름이 여러 번 나오면 처음 것만 본다.
 *
 *  open=N    N은 1~5
 *  seed=K    K는 0~4294967295 (숫자만, 열 자리까지)
 *  sound=off
 *  stage=판  "1-1" … "5-3"
 */
export function parseClassLink(search: string): ClassLink {
  const out: ClassLink = {};
  const seen: string[] = [];
  const body = search.startsWith("?") ? search.slice(1) : search;
  for (const part of body.split("&")) {
    if (part === "") continue;
    const eq = part.indexOf("=");
    const key = eq < 0 ? part : part.slice(0, eq);
    const value = eq < 0 ? "" : part.slice(eq + 1);
    if (seen.includes(key)) continue;
    seen.push(key);
    if (key === "open") {
      if (/^[1-5]$/.test(value)) out.open = Number(value);
    } else if (key === "seed") {
      if (/^[0-9]{1,10}$/.test(value) && Number(value) <= 4294967295) out.seed = Number(value);
    } else if (key === "sound") {
      if (value === "off") out.soundOff = true;
    } else if (key === "stage") {
      if (MISSION_IDS.includes(value)) out.stage = value;
    }
  }
  return out;
}
