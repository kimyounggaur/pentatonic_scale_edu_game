"use client";

import { useEffect } from "react";
import { installUnlock } from "../audio/player";

/** 첫 사용자 동작에서 AudioContext를 깨운다. Strict Mode에도 리스너를 정리한다. */
export function AudioGate() {
  useEffect(() => installUnlock(), []);
  return null;
}

export default AudioGate;
