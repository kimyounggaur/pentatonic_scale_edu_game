"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { MAJOR, MINOR, blackCount, kindOf, label, notebookCards, rootOf, pretty, scaleBoard, scaleName, spell, type ScaleId } from "../engine";
import { playScale } from "../audio/effects";
import { playBar } from "../audio/player";
import { Xylophone } from "../parts/Xylophone";
import { useSave } from "../store/save";

type Props = { onBack: () => void; inPlay?: boolean };

export function Notebook({ onBack, inPlay = false }: Props) {
  const [open, setOpen] = useState<string[]>([]);
  const [chosen, setChosen] = useState<ScaleId | null>(null);
  const [lit, setLit] = useState<number[]>([]);
  const active = useRef<ReturnType<typeof playScale> | null>(null);
  const solfege = useSave((state) => state.progress.settings.solfege);
  useEffect(() => () => active.current?.cancel(), []);

  function choose(scale: ScaleId) {
    active.current?.cancel();
    const board = scaleBoard(scale);
    setChosen(scale);
    active.current = playScale(board.window, board.bars.filter((bar) => bar.up).map((bar) => bar.cell), setLit);
  }

  function toggleCard(id: string) {
    const already = open.includes(id);
    setOpen((prev) => already ? prev.filter((item) => item !== id) : [...prev, id]);
    if (already && id === "N-3") {
      active.current?.cancel();
      setChosen(null);
      setLit([]);
    }
  }

  return (
    <section className="pp-extra pp-notebook" aria-label={label("L-04")}>
      <header className="pp-extra-head">
        <button type="button" className="pp-extra-back" onClick={onBack} aria-label={label("L-42")}>{inPlay ? label("L-42") : "←"}</button>
        <h1>{label("L-04")}</h1>
        <span aria-hidden="true" />
      </header>
      <div className="pp-extra-main pp-notebook-list">
        {notebookCards().map((card, index) => (
          <article className="pp-notebook-card" key={card.id}>
            <h2>
              <button type="button" className="pp-card-heading" aria-expanded={open.includes(card.id)} aria-controls={`notebook-${card.id}`} onClick={() => toggleCard(card.id)}>
                <span className="pp-card-index" aria-hidden="true">{index + 1}</span>
                <span>{card.title}</span>
                <span aria-hidden="true">{open.includes(card.id) ? "−" : "+"}</span>
              </button>
            </h2>
            {open.includes(card.id) && <div id={`notebook-${card.id}`} className="pp-card-content">
              <ul>{card.lines.filter((line) => !(card.id === "N-3" && line.startsWith("부록 C의 표"))).map((line) => <li key={line}>{line}</li>)}</ul>
              {card.id === "N-3" && (
                <div className="pp-scale-tables">
                  {[MAJOR, MINOR].map((scales) => (
                    <table key={kindOf(scales[0] ?? "C:M")} className="pp-scale-table">
                      <caption>{label(scales === MAJOR ? "L-36" : "L-37")} 펜타토닉</caption>
                      <thead><tr><th scope="col">집</th><th scope="col">구성음</th><th scope="col">검은 막대</th></tr></thead>
                      <tbody>
                        {scales.map((scale) => <Fragment key={scale}>
                          <tr className={chosen === scale ? "pp-current-scale" : undefined}>
                            <th scope="row"><button type="button" className="pp-scale-row-button" onClick={() => choose(scale)} aria-label={scaleName(scale)} aria-pressed={chosen === scale}>{pretty(rootOf(scale))}</button></th>
                            <td><button type="button" className="pp-scale-row-button pp-scale-spell" onClick={() => choose(scale)} aria-pressed={chosen === scale}>{spell(scale).join(" ")}</button></td>
                            <td><button type="button" className="pp-scale-row-button" onClick={() => choose(scale)} aria-label={`${scaleName(scale)} 검은 막대 ${blackCount(scale)}개`}>{blackCount(scale)}</button></td>
                          </tr>
                          {chosen === scale && <tr><td colSpan={3} className="pp-notebook-board">
                            <p className="pp-scale-preview-name">{scaleName(chosen)}</p>
                            <Xylophone board={scaleBoard(chosen)} height={168} solfege={solfege} lit={lit} onPress={(cell) => playBar(scaleBoard(chosen).window.base + cell)}/>
                          </td></tr>}
                        </Fragment>)}
                      </tbody>
                    </table>
                  ))}
                </div>
              )}
            </div>}
          </article>
        ))}
      </div>
    </section>
  );
}

export default Notebook;
