"use client";

import { useEffect, useRef, useState } from "react";
import { introDue, missionOf, text, MISSION_IDS, unlocked, type ClassLink } from "../engine";
import { useSave, loadSave } from "../store/save";
import { useNav } from "../store/nav";
import { useSession } from "../store/session";
import { setSoundEnabled, stopJam } from "../audio/player";
import { cancelEffects } from "../audio/effects";
import { Home } from "../screens/Home";
import { Map } from "../screens/Map";
import { Intro } from "../screens/Intro";
import { Play } from "../screens/Play";
import { Result } from "../screens/Result";
import { Notebook } from "../screens/Notebook";
import { Playground } from "../screens/Playground";
import { Settings } from "../screens/Settings";
import { About } from "../screens/About";

function openMission(missionId: string, link?: ClassLink, skipIntro = false) {
  const nav = useNav.getState();
  const progress = useSave.getState().progress;
  if (!skipIntro && introDue(progress, missionId)) {
    nav.go("intro", { unit: missionOf(missionId).unit, missionId });
    return;
  }
  useSession.getState().start(missionId, link ?? nav.link);
  nav.go("play");
}

export default function Page() {
  const screen = useNav((s) => s.screen);
  const data = useNav((s) => s.data);
  const link = useNav((s) => s.link);
  const go = useNav((s) => s.go);
  const ready = useSave((s) => s.ready);
  const progress = useSave((s) => s.progress);
  const summary = useSession((s) => s.summary);
  const session = useSession((s) => s.session);
  const booted = useRef(false);
  const [soundNotice, setSoundNotice] = useState(false);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasSound = progress.settings.sound && !link.soundOff;
  const [prefersReduced, setPrefersReduced] = useState(false);
  useEffect(() => {
    useNav.getState().initialize(window.location.search);
    loadSave();
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReduced(query.matches);
    const initial = window.setTimeout(update, 0);
    query.addEventListener("change", update);
    return () => { window.clearTimeout(initial); query.removeEventListener("change", update); };
  }, []);
  useEffect(() => {
    if (!ready || booted.current) return;
    booted.current = true;
    if (link.stage) openMission(link.stage, link, true);
  }, [ready, link]);
  useEffect(() => {
    setSoundEnabled(hasSound);
  }, [hasSound]);
  useEffect(() => {
    return () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); };
  }, []);
  const firstSoundNotice = () => {
    const save = useSave.getState();
    if (!save.ready || save.progress.seen.sound || !hasSound) return;
    save.seeSoundNotice();
    setSoundNotice(true);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setSoundNotice(false), 6000);
  };
  const exitPlay = () => {
    cancelEffects();
    stopJam();
    useSession.getState().exit();
    go("map");
  };
  const showPlay = screen === "play" || (screen === "notebook" && data.inPlay);
  const nextId = summary && !summary.review ? MISSION_IDS[MISSION_IDS.indexOf(summary.missionId) + 1] : undefined;
  const canNext = nextId && unlocked(progress, link.open).includes(nextId);
  const reduced = progress.settings.motion === "on" || (progress.settings.motion === "auto" && prefersReduced);
  return (
    <main className={`penta-app${reduced ? " reduced-motion" : ""}`} onPointerDownCapture={firstSoundNotice} onKeyDownCapture={firstSoundNotice}>
      {screen === "home" && <Home onMap={() => go("map")} onPlayground={() => go("playground")} onNotebook={() => go("notebook")} onSettings={() => go("settings")} />}
      {screen === "map" && <Map onBack={() => go("home")} onStart={(id) => openMission(id)} onIntro={(unit) => go("intro", { unit })} onNotebook={() => go("notebook", { fromMap: true })} />}
      {screen === "intro" && <Intro key={data.unit} unit={data.unit ?? 1} onBack={() => go("map")} onDone={() => {
        if (data.missionId) openMission(data.missionId, link, true);
        else go("map");
      }} />}
      {showPlay && session && <div hidden={screen !== "play"} className="play-container"><Play paused={screen !== "play"} onExit={exitPlay} onNotebook={() => go("notebook", { inPlay: true })} onFinish={() => go("result")} /></div>}
      {screen === "result" && summary && <Result onMap={exitPlay} onAgain={() => openMission(summary.missionId, link, true)} onNext={canNext ? () => openMission(nextId) : undefined} />}
      {screen === "notebook" && <Notebook inPlay={data.inPlay} onBack={() => go(data.inPlay ? "play" : data.fromMap ? "map" : "home")} />}
      {screen === "playground" && <Playground onBack={() => { stopJam(); cancelEffects(); go("home"); }} />}
      {screen === "settings" && <Settings onBack={() => go("home")} onAbout={() => go("about")} />}
      {screen === "about" && <About onBack={() => go("settings")} />}
      {soundNotice && <div role="status" className="sound-notice">{text("T-88")}</div>}
    </main>
  );
}
