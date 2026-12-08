"use client";

import { useState } from "react";
import { label, text } from "../engine";
import { Button } from "../parts/Button";
import { useSave } from "../store/save";

const motionNames = { auto: "기기 설정을 따름", on: "켬", off: "끔" } as const;
const switches = [["sound", "L-28"], ["backing", "L-27"], ["solfege", "L-30"]] as const;

export function Settings({ onBack, onAbout }: { onBack: () => void; onAbout: () => void }) {
  const settings = useSave((s) => s.progress.settings);
  const change = useSave((s) => s.changeSettings);
  const clear = useSave((s) => s.clear);
  const [confirm, setConfirm] = useState(false);
  return <section className="pp-extra pp-settings" aria-label={label("L-05")}>
    <header className="pp-extra-head">
      <button className="pp-extra-back" type="button" aria-label={label("L-42")} onClick={onBack}>←</button>
      <h1>{label("L-05")}</h1><span aria-hidden="true" />
    </header>
    <div className="pp-extra-main">
      <div className="pp-settings-list">
        {switches.map(([key, id]) => <button key={key} type="button" className="pp-settings-row" role="switch" aria-checked={settings[key]} onClick={() => change({ [key]: !settings[key] })}>
          <span>{label(id)}</span>
          <span className="pp-switch-state"><span className="pp-switch" aria-hidden="true" data-on={settings[key]}><span/></span>{settings[key] ? "켬" : "끔"}</span>
        </button>)}
        <fieldset className="pp-motion-selector">
          <legend>{label("L-31")}</legend>
          <div className="pp-segments" role="group" aria-label={label("L-31")}>
            {(["auto","on","off"] as const).map((value) => <button className="pp-segment" type="button" key={value} aria-pressed={settings.motion === value} onClick={() => change({motion:value})}>{motionNames[value]}</button>)}
          </div>
        </fieldset>
        <button type="button" className="pp-settings-row pp-reset-row" onClick={() => setConfirm(true)}><span>{label("L-33")}</span><span aria-hidden="true">›</span></button>
        <button type="button" className="pp-settings-row" onClick={onAbout}><span>{label("L-34")}</span><span aria-hidden="true">›</span></button>
      </div>
      {confirm && <section className="pp-clear-confirm" role="alertdialog" aria-label={label("L-33")} aria-describedby="clear-warning">
        <p id="clear-warning">{text("T-92")}</p>
        <div className="pp-pair-actions">
          <Button variant="secondary" onClick={() => setConfirm(false)} autoFocus>{label("L-42")}</Button>
          <Button variant="primary" onClick={() => { clear(); setConfirm(false); }}>{label("L-44")}</Button>
        </div>
      </section>}
    </div>
  </section>;
}

export default Settings;
