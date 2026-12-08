/** 난수와 뽑기 (설계서 7.2절, R-40, R-41). */

/** mulberry32. 씨앗이 같으면 같은 차례의 값을 낸다. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Rng {
  /** 0 이상 1 미만의 값 */
  next(): number;
  /** 정수 뽑기: 0 이상 n 미만 */
  int(n: number): number;
  /** 하나 뽑기 */
  pick<T>(list: readonly T[]): T;
  /** 무게 뽑기 */
  weighted<T>(items: readonly T[], weights: readonly number[]): T;
  /** 섞기 (새 목록을 돌려준다) */
  shuffle<T>(list: readonly T[]): T[];
  /** 지금의 상태. `makeRng(state())`로 같은 차례를 이어 갈 수 있다 (R-61) */
  state(): number;
}

/**
 * 뽑기 네 가지를 가진 난수.
 * mulberry32의 상태는 32비트 수 하나라서, 그 수를 씨앗으로 다시 넣으면 같은 차례가 이어진다.
 */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n: number): number => Math.floor(next() * n);
  return {
    next,
    int,
    pick<T>(list: readonly T[]): T {
      return list[int(list.length)] as T;
    },
    weighted<T>(items: readonly T[], weights: readonly number[]): T {
      let sum = 0;
      for (const w of weights) sum += w;
      const x = next() * sum;
      let acc = 0;
      for (let i = 0; i < items.length; i++) {
        acc += weights[i] as number;
        if (x < acc) return items[i] as T;
      }
      return items[items.length - 1] as T;
    },
    shuffle<T>(list: readonly T[]): T[] {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(i + 1);
        const t = out[i] as T;
        out[i] = out[j] as T;
        out[j] = t;
      }
      return out;
    },
    state: () => a >>> 0,
  };
}

/** 문제지의 씨앗에 쓰는 바탕 값 (R-40) */
export const BASE_SEED = 20261204;

/** 씨앗 = (바탕 + 1009 × 판 순번 + 7919 × 회차) mod 2³² */
export function missionSeed(order: number, attempt: number, base: number = BASE_SEED): number {
  return (base + 1009 * order + 7919 * attempt) >>> 0;
}
