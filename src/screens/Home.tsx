"use client";

import { useEffect, useRef, useState } from "react";
import { APP_NAME, APP_TAGLINE, cellsOf, label, midiAt, scaleBoard } from "../engine";
import { useSave } from "../store/save";
import { playBar } from "../audio/player";
import { Button } from "../parts/Button";
import { Penta } from "../parts/Penta";

export interface HomeProps {
  onMap: () => void;
  onPlayground: () => void;
  onNotebook: () => void;
  onSettings: () => void;
}

export function Home({ onMap, onPlayground, onNotebook, onSettings }: HomeProps) {
  const ready = useSave((s) => s.ready);
  const progress = useSave((s) => s.progress);
  const [smile, setSmile] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const hasRecords = Object.keys(progress.plays).length > 0 ||
    Object.keys(progress.stars).length > 0 || Object.keys(progress.seen.intro).length > 0;
  function strikeHero() {
    const cells = cellsOf("C:M");
    playBar(midiAt(scaleBoard("C:M").window, cells[Math.floor(Math.random() * cells.length)]!));
    setSmile(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSmile(false), 500);
  }
  return <section className="pp-screen pp-home" aria-label={APP_NAME}>
    <div className="pp-home-title">
      <h1>{APP_NAME}</h1>
      <p>{APP_TAGLINE}</p>
    </div>
    <button className="pp-hero" aria-label="펜타. 누르면 막대를 하나 쳐요" onClick={strikeHero}>
      <Penta size={120} mood={smile ? "smile" : "normal"} />
      <svg aria-hidden="true" className="pp-hero-instrument" width="150" height="56" viewBox="0 0 150 56">
        <rect x="11" y="29" width="128" height="17" rx="7" fill="var(--color-edge)" />
        {[0,1,2,3,4].map((i) => <g key={i}>
          <rect x={8+i*28} y={6+i*3} width="25" height={42-i*4} rx="7" fill="var(--color-bar-front)" stroke="var(--color-edge)" strokeWidth="1.5" />
          <path d={`M${13+i*28} ${16+i*3}h15 M${13+i*28} ${36-i} h15`} stroke="var(--color-edge)" opacity=".4" strokeWidth="1.4" />
        </g>)}
      </svg>
    </button>
    <div className="pp-home-actions">
      <div className="pp-home-main">{ready && <Button onClick={onMap} variant="primary">{label(hasRecords ? "L-02" : "L-01")}</Button>}</div>
      <div className="pp-home-secondary">
        <Button onClick={onPlayground}>{label("L-03")}</Button>
        <Button onClick={onNotebook}>{label("L-04")}</Button>
        <Button onClick={onSettings}>{label("L-05")}</Button>
      </div>
    </div>
  </section>;
}
export default Home;
