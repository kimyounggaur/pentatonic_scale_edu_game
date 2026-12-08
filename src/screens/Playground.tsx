"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  MAJOR, MINOR, BLUES, backingBars, hasAdjacent, label, neutralLabel, pitchClass, pretty,
  rootOf, scaleBoard, scaleName, text, toggle, type Kind, type ScaleId,
} from "../engine";
import { playClash, playWind } from "../audio/effects";
import { playBar, startJam, stopJam } from "../audio/player";
import { Button } from "../parts/Button";
import { Bubble } from "../parts/Bubble";
import { Tonic } from "../parts/Tonic";
import { Xylophone } from "../parts/Xylophone";
import { useSave } from "../store/save";
import { useNav } from "../store/nav";

const byKind = { M: MAJOR, m: MINOR, b: BLUES };
const kinds: Array<[Kind, string]> = [["M", "L-36"], ["m", "L-37"], ["b", "L-38"]];
const initialBoard = scaleBoard("C:M", "set");
const initialRaised = initialBoard.bars.filter((bar) => bar.up).map((bar) => bar.cell);

export function Playground({ onBack }: { onBack: () => void }) {
  const settings = useSave((state) => state.progress.settings);
  const changeSettings = useSave((state) => state.changeSettings);
  const soundOff = useNav((state) => state.link.soundOff);
  const [tab, setTab] = useState<"jam" | "wind">("jam");
  const [kind, setKind] = useState<Kind>("M");
  const [rootPitch, setRootPitch] = useState(0);
  const [choosing, setChoosing] = useState(false);
  const [chord, setChord] = useState("");
  const [raised, setRaised] = useState<number[]>(initialRaised);
  const [lit, setLit] = useState<number[]>([]);
  const [pairs, setPairs] = useState<[number, number][]>([]);
  const [windy, setWindy] = useState(false);
  const [autoReduced, setAutoReduced] = useState(false);
  const timed = useRef<ReturnType<typeof playWind> | ReturnType<typeof playClash> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scale: ScaleId = byKind[kind].find((s) => pitchClass(rootOf(s)) === rootPitch) ?? byKind[kind][0] ?? "C:M";
  const jamBoard = scaleBoard(scale);
  const windBoard = useMemo(() => ({
    ...initialBoard,
    bars: initialBoard.bars.map((bar) => ({
      ...bar,
      up: raised.includes(bar.cell),
      flag: raised.includes(bar.cell) && (bar.cell === 0 || bar.cell === 12),
      label: neutralLabel(bar.midi),
      solfege: null,
      degree: null,
    })),
  }), [raised]);
  const reduced = settings.motion === "on" || (settings.motion === "auto" && autoReduced);

  function cancelWind() {
    timed.current?.cancel();
    timed.current = null;
    if (timer.current !== null) clearTimeout(timer.current);
    if (pressTimer.current !== null) clearTimeout(pressTimer.current);
    setWindy(false);
    setLit([]);
  }

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() { setAutoReduced(query.matches); }
    // 첫 화면에서는 CSS의 미디어 설정도 사용한다. 이벤트에서 기기 설정을 동기화한다.
    const init = setTimeout(sync, 0);
    query.addEventListener("change", sync);
    return () => { clearTimeout(init); query.removeEventListener("change", sync); };
  }, []);

  useEffect(() => {
    if (tab !== "jam" || !settings.backing || !settings.sound || soundOff) return;
    startJam(backingBars(scale), (_index, symbol) => setChord(symbol));
    return stopJam;
  }, [tab, scale, settings.backing, settings.sound, soundOff]);

  useEffect(() => () => {
    stopJam();
    timed.current?.cancel();
    if (timer.current !== null) clearTimeout(timer.current);
    if (pressTimer.current !== null) clearTimeout(pressTimer.current);
  }, []);

  function changeTab(next: "jam" | "wind") {
    if (tab === next) return;
    cancelWind();
    stopJam();
    setChord("");
    setPairs([]);
    setChoosing(false);
    setTab(next);
  }

  function changeScale(nextKind: Kind, pitch: number) {
    if (nextKind === kind && pitch === rootPitch) {
      setChoosing(false);
      return;
    }
    stopJam();
    setChord("");
    setKind(nextKind);
    setRootPitch(pitch);
    setChoosing(false);
  }

  function onPress(cell: number) {
    const board = tab === "jam" ? jamBoard : windBoard;
    // 소리가 화면을 다시 그리기보다 먼저 나야 한다.
    playBar(board.window.base + cell);
    if (tab === "wind") {
      cancelWind();
      setPairs([]);
      setRaised((previous) => toggle(previous, cell, 13));
    }
    if (pressTimer.current !== null) clearTimeout(pressTimer.current);
    setLit([cell]);
    pressTimer.current = setTimeout(() => setLit([]), 140);
  }

  function blow() {
    cancelWind();
    setPairs([]);
    if (!raised.length) return;
    setWindy(!reduced);
    const effect = playWind(windBoard.window, raised, setLit);
    timed.current = effect;
    timer.current = setTimeout(() => {
      setWindy(false);
      const adjacent = hasAdjacent(raised);
      setPairs(adjacent);
      if (adjacent.length) {
        timed.current = playClash(windBoard.window, adjacent, setLit);
      }
    }, effect.duration * 1000);
  }

  function clearBars() {
    cancelWind();
    setRaised([]);
    setPairs([]);
  }

  const backingActive = settings.backing && settings.sound && !soundOff;
  return (
    <section className="pp-extra pp-playground" aria-label={label("L-03")}>
      <header className="pp-extra-head">
        <button className="pp-extra-back" type="button" aria-label={label("L-18")} onClick={onBack}>←</button>
        <h1>{label("L-03")}</h1>
        <span aria-hidden="true" />
      </header>
      <div className="pp-extra-main pp-playground-content">
        <div className="pp-segments" role="tablist" aria-label={label("L-03")}>
          <button className="pp-segment" role="tab" type="button" aria-selected={tab === "jam"} aria-controls="playground-panel" onClick={() => changeTab("jam")}>{label("L-25")}</button>
          <button className="pp-segment" role="tab" type="button" aria-selected={tab === "wind"} aria-controls="playground-panel" onClick={() => changeTab("wind")}>{label("L-26")}</button>
        </div>
        <div id="playground-panel" role="tabpanel" className="pp-playground-panel" aria-label={label(tab === "jam" ? "L-25" : "L-26")}>
          {tab === "jam" ? <>
            <div className="pp-segments" aria-label={label("L-39")}>
              {kinds.map(([k, title]) => <button key={k} type="button" className="pp-segment" aria-pressed={kind === k} onClick={() => changeScale(k, rootPitch)}>{label(title)}</button>)}
            </div>
            <div className="pp-jam-name">
              <Button variant="small" onClick={() => setChoosing((s) => !s)} aria-expanded={choosing}>{label("L-39")}</Button>
              <strong>{scaleName(scale)}</strong>
              <span className="pp-jam-chord" aria-live="off">{backingActive ? chord : ""}</span>
            </div>
            {choosing && <div className="pp-root-grid">
              {byKind[kind].map((item) => <button type="button" className="pp-segment" key={item} aria-pressed={item === scale} onClick={() => changeScale(kind, pitchClass(rootOf(item)))}>{pretty(rootOf(item))}</button>)}
            </div>}
            <div className="pp-extra-instrument">
              <Xylophone board={jamBoard} solfege={settings.solfege} lit={lit} mode="play" onPress={onPress} reduced={reduced} />
            </div>
            <div className="pp-tonic-guide">
              <Tonic size={44}/>
              <Bubble>{text(kind === "b" ? "T-91" : "T-90")}</Bubble>
            </div>
            <Button variant={settings.backing ? "primary" : "secondary"} aria-pressed={settings.backing} onClick={() => {
              if (settings.backing) stopJam();
              setChord("");
              changeSettings({backing: !settings.backing});
            }}>{label("L-27")} {settings.backing ? "켬" : "끔"}</Button>
          </> : <>
            <p className="pp-playground-hint">막대를 눌러 세우거나 눕히고 바람을 불어 봐요. 붙은 막대가 있으면 빛나요.</p>
            <div className="pp-extra-instrument">
              <Xylophone board={windBoard} solfege={false} mode="set" onPress={onPress} lit={lit} marks={pairs} windy={windy} reduced={reduced}/>
            </div>
            <div className="pp-pair-actions">
              <Button variant="secondary" onClick={clearBars}>{label("L-44")}</Button>
              <Button variant="primary" onClick={blow}>{label("L-11")}</Button>
            </div>
          </>}
        </div>
      </div>
    </section>
  );
}
export default Playground;
