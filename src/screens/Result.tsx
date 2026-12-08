"use client";

import { useEffect, useState } from "react";
import { label, missionName, starConditions, text } from "../engine";
import { useSession } from "../store/session";
import { useSave } from "../store/save";
import { playStars } from "../audio/effects";
import { Button } from "../parts/Button";
import { Penta } from "../parts/Penta";
import { ScreenHeader, Shoot, TripleStars } from "./Map";

export interface ResultProps { onMap: () => void; onAgain: () => void; onNext?: () => void; }
export function Result({ onMap, onAgain, onNext }: ResultProps) {
  const summary = useSession(s => s.summary);
  const settings = useSave(s => s.progress.settings);
  const [visible, setVisible] = useState(0);
  useEffect(() => {
    if (!summary || summary.review) return;
    const effect = playStars(summary.stars, undefined, setVisible);
    return () => effect.cancel();
  }, [summary]);
  if (!summary) return null;
  const reduced = settings.motion === "on";
  return <section className="pp-screen pp-result">
    <ScreenHeader title={missionName(summary.missionId)} onBack={onMap}/>
    <div className="pp-result-panda">
      <div className="pp-result-panda-tall"><Penta size={120} mood="clap"/></div>
      <div className="pp-result-panda-short"><Penta size={96} mood="clap"/></div>
    </div>
    <div className="pp-result-award" aria-live="polite">
      {summary.review ? <Shoot size={68} grown={summary.shoot}/> :
        <TripleStars size={44} count={reduced ? summary.stars : visible}/>}
    </div>
    <h2>{text(summary.review ? summary.shoot ? "T-93" : "T-94" : "T-82")}</h2>
    <p className="pp-result-message">{text("T-83", { n: String(summary.total), k: String(summary.firstOk) })}</p>
    {!summary.review && summary.stars === 3 && <p className="pp-result-message">{text("T-84")}</p>}
    {!summary.review && <ul className="pp-result-conditions">
      {starConditions(summary).map(c => <li key={c.text} className={c.met ? "condition-met" : ""}><span aria-hidden="true">{c.met ? "○" : "—"}</span><span>{c.text}</span></li>)}
    </ul>}
    {summary.unitOpened !== null ? <p className="pp-result-unlock">{text("T-86")}</p> :
      summary.opened.length > 0 ? <p className="pp-result-unlock">{text("T-85")}</p> : null}
    <div className="pp-result-actions">
      {!summary.review && onNext && <Button variant="primary" onClick={onNext}>{label("L-16")}</Button>}
      <div className="pp-result-actions-row">
        <Button onClick={onAgain}>{label("L-15")}</Button>
        <Button onClick={onMap}>{label("L-17")}</Button>
      </div>
    </div>
  </section>;
}
export default Result;
