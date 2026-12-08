"use client";

import { useState } from "react";
import { label, missionName, missionsOfUnit, reviewId, reviewOpen, shootCount, starTotalText, starsSpeech, text, totalStars, UNIT_NAMES, UNITS, unlocked } from "../engine";
import { useSave } from "../store/save";
import { useNav } from "../store/nav";
import { Button } from "../parts/Button";
import { Star } from "../parts/Star";

export function Shoot({ grown = true, size = 26 }: { grown?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 28Q7 18 15 4Q23 16 27 28Z" fill={grown ? "var(--color-bar-front)" : "var(--color-surface)"} stroke="var(--color-star)" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M9 21l9-6 M13 14l6 4 M12 28l11-9" fill="none" stroke="var(--color-star)" strokeWidth="1.6" strokeLinecap="round"/>
    <path d="M16 5Q11 5 7 9Q14 10 16 5 M16 5Q23 4 26 8Q21 11 16 5" fill={grown ? "var(--color-forest)" : "var(--color-surface)"} stroke="var(--color-star)" strokeWidth="1.2"/>
  </svg>;
}
export function TripleStars({ count, size = 18 }: { count: number; size?: number }) {
  return <span className="pp-stars-inline" role="img" aria-label={starsSpeech(count)}>
    {[0,1,2].map(i => <Star key={i} filled={i < count} size={size} />)}
  </span>;
}
export function ScreenHeader({ title, onBack, right }: {title: string; onBack: () => void; right?: React.ReactNode }) {
  return <header className="pp-screen-head">
    <button className="pp-back" type="button" onClick={onBack} aria-label="뒤로">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path d="M14.5 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    <h1>{title}</h1>
    <span className="pp-head-right">{right}</span>
  </header>;
}
export interface MapProps {
  onBack: () => void;
  onStart: (missionId: string) => void;
  onIntro: (unit: number) => void;
  onNotebook?: () => void;
}
export function Map({ onBack, onStart, onIntro, onNotebook }: MapProps) {
  const progress = useSave(s => s.progress);
  const open = useNav(s => s.link.open) ?? 0;
  const available = unlocked(progress, open);
  const [notice, setNotice] = useState("");
  const blocked = () => setNotice(text("T-95"));
  return <section className="pp-screen pp-map">
    <ScreenHeader title={label("L-17")} onBack={onBack} right={onNotebook && <button type="button" className="pp-skip" onClick={onNotebook}>{label("L-04")}</button>}/>
    <div className="pp-map-tally">
      <span>{starTotalText(totalStars(progress))}</span>
      <span className="pp-tally-shoot"><Shoot /> {shootCount(progress)} / 5</span>
    </div>
    <div role="status" aria-live="polite" className="pp-map-notice">{notice}</div>
    <div className="pp-unit-list">{UNITS.map(unit => {
      const missions = missionsOfUnit(unit);
      const canIntro = !!missions[0] && available.includes(missions[0].id);
      const canReview = reviewOpen(progress, unit, open);
      return <section className="pp-unit" key={unit} aria-labelledby={`unit-${unit}`}>
        <div className="pp-unit-head">
          <h2 id={`unit-${unit}`}><b>{unit}</b> {UNIT_NAMES[unit]}</h2>
          <Button variant="small" aria-disabled={!canIntro} onClick={canIntro ? () => onIntro(unit) : blocked} off={!canIntro}>{label("L-06")}</Button>
        </div>
        {missions.map(m => {
          const enabled = available.includes(m.id);
          return <button type="button" key={m.id} className={`pp-mission-row ${enabled ? "" : "is-locked"}`}
            aria-disabled={!enabled} onClick={enabled ? () => onStart(m.id) : blocked}>
            <span className="pp-mission-id">{m.id}</span>
            <span className="pp-mission-name">{missionName(m.id)}</span>
            {!enabled && <svg aria-label="잠김" role="img" width="17" height="19" viewBox="0 0 17 19"><rect x="2" y="8" width="13" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M5 8V5a3.5 3.5 0 0 1 7 0v3" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>}
            <TripleStars count={progress.stars[m.id] ?? 0}/>
          </button>;
        })}
        <button className={`pp-mission-row pp-review-row ${canReview ? "" : "is-locked"}`} type="button"
          aria-disabled={!canReview} onClick={canReview ? () => onStart(reviewId(unit)) : blocked}>
          <span className="pp-mission-name">{label("L-35")}</span>
          <Shoot grown={!!progress.shoots[String(unit)]} size={24}/>
        </button>
      </section>;
    })}</div>
  </section>;
}
export default Map;
