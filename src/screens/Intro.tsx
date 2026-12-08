"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  backingBars, barName, cellsOf, countText, forestCells, forestWindow, introScript, introTitle,
  isBlackKey, label, lowMidis, midiAt, missionName, neutralLabel, scaleBoard, scaleName,
  type Board, type Cell, type Kind, type ScaleId, type Solfege,
} from "../engine";
import { SEVEN } from "../engine/music";
import { useSave } from "../store/save";
import { playBar, playChord, playDrum, startJam, stopJam } from "../audio/player";
import { playClash, playWind, playScale, playHarmony, cancelEffects } from "../audio/effects";
import { TUNING } from "../audio/tuning";
import { Button } from "../parts/Button";
import { Penta } from "../parts/Penta";
import { Tonic } from "../parts/Tonic";
import { Xylophone } from "../parts/Xylophone";
import { ScreenHeader, TripleStars } from "./Map";

type Timer = ReturnType<typeof setTimeout>;
type DemoMood = "normal" | "smile" | "point" | "yum" | "clap";
type IntroTask = "eat" | "four" | "echo" | "back-four" | "build" | "flag-a" | "flag-g" | "fit" | "add-blue" | "six" | null;

function taskFor(unit: number, step: number): IntroTask {
  if (unit === 1) return step === 2 ? "eat" : step === 6 ? "four" : step === 7 ? "echo" : null;
  if (unit === 2) return step === 4 ? "back-four" : step === 6 ? "build" : null;
  if (unit === 3) return step === 3 ? "flag-a" : step === 7 ? "flag-g" : null;
  if (unit === 4) return step === 6 ? "fit" : null;
  if (unit === 5) return step === 1 ? "add-blue" : step === 5 ? "six" : null;
  return null;
}

const SEVEN_SOL: Record<number, string> = { 0:"도", 2:"레", 4:"미", 5:"파", 7:"솔", 9:"라", 11:"시", 12:"도" };
const ECHO = [7,4,7];
const C_PAIRS: [Cell,Cell][] = [[4,5],[11,12]];
const FIT_OPTIONS: ScaleId[] = ["C:M","F:M","A:m"];
const C_FOREST = forestCells("A1");

function sevenBoard() {
  const b = scaleBoard("C:M", "set");
  for (const bar of b.bars) {
    if ([...SEVEN.M,12].includes(bar.cell)) {
      bar.up = true;
      bar.label = [barName("C:M", bar.cell)];
      // This tutorial illustrates all seven movable-do syllables, before the two removed notes.
      bar.solfege = SEVEN_SOL[bar.cell] as Solfege;
    }
  }
  return b;
}
function lessonForest(scale: ScaleId, home: "do" | "la" | null): Board {
  const window = forestWindow(scale, "A1");
  const cells = forestCells("A1");
  const labels = Object.entries(cells);
  const bars = scaleBoard(scale, "set").bars.map((bar, cell) => {
    const midi = window.base + cell;
    const found = labels.find(([, at]) => at === cell);
    return { ...bar, midi, row: isBlackKey(midi) ? "back" as const : "front" as const,
      label: neutralLabel(midi), up: !!found, solfege: found ? found[0] as Solfege : null,
      degree: null, flag: found?.[0] === (home === "do" ? "도" : home === "la" ? "라" : ""),
      lock: false, glow: false, blink: false, blue: false };
  });
  return {window, bars, mode:"set"};
}

function boardForStep(unit:number, step:number): Board | null {
  if (unit === 1) {
    if (step === 8) return null;
    if (step <= 2) {
      const b = sevenBoard();
      if (step === 2) b.bars.forEach(bar => {bar.lock = [0,4,7,12].includes(bar.cell);});
      return b;
    }
    const b = scaleBoard("C:M", step >= 6 ? "play" : "set");
    if (step === 4) for (const bar of b.bars) if (bar.up && bar.degree) bar.label = [bar.degree];
    return b;
  }
  if (unit === 2) {
    const s:ScaleId = ["C:M","F:M","F:M","G:M","F#:M","Gb:M","D:M"][step] ?? "C:M";
    const b = scaleBoard(s, step === 4 ? "play" : "set");
    if (step === 2 && b.bars[5]) b.bars[5].blink = true;
    if (step === 6) b.bars.forEach(bar => { bar.up = bar.flag; });
    return b;
  }
  if (unit === 3) {
    if (step <= 3) return lessonForest("C:M", step === 0 ? null : step === 2 ? "la" : "do");
    if (step >= 4 && step <= 6) return scaleBoard("A:m", "set");
    return lessonForest("G:M", null);
  }
  if (unit === 4) {
    if (step >= 5) return null;
    const b = scaleBoard(step === 4 ? "G:M" : "C:M", "set");
    if (step === 3) [2,7,11].forEach(c => { const bar=b.bars[c]; if(bar) {bar.up=true;bar.glow=true;} });
    if (step === 1) b.bars.forEach(bar => { if(bar.up && bar.degree && [0,4,7,12].includes(bar.cell))bar.label=[bar.degree]; });
    return b;
  }
  if (unit === 5) {
    if (step === 6) return null;
    return scaleBoard(step <= 1 ? "A:m" : "A:b", step === 5 ? "play" : "set");
  }
  return null;
}

function StepScreen({unit, step, onNext, onBack, onFinish}:{unit:number; step:number; onNext:()=>void; onBack:()=>void; onFinish:()=>void}) {
  const script = introScript(unit);
  const st = script.steps[step]!;
  const task = taskFor(unit,step);
  const base = useMemo(() => boardForStep(unit,step), [unit,step]);
  const settings = useSave(s=>s.progress.settings);
  const [done,setDone] = useState(!task);
  const [selected,setSelected] = useState<Cell[]>([]);
  const [hint,setHint] = useState(false);
  const [lit,setLit] = useState<Cell[]>([]);
  const [count,setCount] = useState(0);
  const [echoPos,setEchoPos] = useState(0);
  const [echoPlaying,setEchoPlaying] = useState(task==="echo");
  const [chosenScale,setChosenScale] = useState<ScaleId|null>(null);
  const [jamChord,setJamChord] = useState("");
  const [height,setHeight] = useState(248);
  const [eatAnimating,setEatAnimating] = useState(unit===1&&step===3&&settings.motion!=="on");
  const timers = useRef<Timer[]>([]);
  const later = useCallback((ms:number,fn:()=>void) => {
    timers.current.push(setTimeout(fn, ms));
  },[]);
  const runEcho = useCallback(() => {
    if (!base) return;
    ECHO.forEach((c,i) => {
      later(i*TUNING.echo.gap*1000,()=>{playBar(midiAt(base.window,c));setLit([c]);});
      later((i*TUNING.echo.gap+TUNING.echo.glow)*1000,()=>setLit([]));
    });
    later(ECHO.length*TUNING.echo.gap*1000,()=>setEchoPlaying(false));
  },[base,later]);
  useEffect(() => {
    const size = () => setHeight(Math.max(168,Math.min(248,window.innerHeight-244)));
    const initial = setTimeout(size,0); window.addEventListener("resize",size);
    return ()=>{clearTimeout(initial);window.removeEventListener("resize",size);};
  },[]);
  useEffect(() => {
    if (task) later(10000,()=>setHint(true));
    if (!base) return ()=>timers.current.forEach(clearTimeout);
    if (unit === 1) {
      if (step === 1) {
        playWind(base.window, base.bars.filter(b=>b.up).map(b=>b.cell),setLit);
        later(TUNING.wind.length*1000,()=>playClash(base.window,C_PAIRS,setLit));
      }
      if (step === 3) {
        TUNING.eat.times.forEach(t => later(t*1000,()=>playDrum(base.window.base-12,0,TUNING.eat.decay)));
        later(800,()=>{setEatAnimating(false);playWind(base.window, base.bars.filter(b=>b.up).map(b=>b.cell),setLit);});
      }
      if (step === 7) later(500,runEcho);
    }
    if (unit === 2 && step === 2) {
      later(100,()=>{setLit([5]);playBar(midiAt(base.window,5));});
      later(1000,()=>setLit([]));
    }
    if (unit === 3 && (step === 1 || step === 2)) {
      later(100,()=>playDrum(midiAt(base.window, step===1 ? C_FOREST.도 : C_FOREST.라)-12));
      later(500,()=>playScale(base.window,base.bars.filter(b=>b.up).map(b=>b.cell),setLit));
    }
    if (unit === 4 && step <= 4) {
      const cs = step===2 ? [9,0,4] : step===3 ? [7,11,2] : [0,4,7];
      later(100,()=>playHarmony(base.window,cs,setLit));
      if(step===3) later(600,()=>playClash(base.window,[[11,12]],setLit));
    }
    if (unit === 5 && (step === 2 || step === 4)) {
      const sequence = step===4?[5,6,7,7,6,5]:[5,6,7];
      sequence.forEach((c,i)=>{
        later(100+i*TUNING.blue.gap*1000,()=>{playBar(midiAt(base.window,c));setLit([c]);});
        later(100+i*TUNING.blue.gap*1000+TUNING.blue.gap*900,()=>setLit([]));
      });
    }
    if (unit === 5 && step === 5 && settings.backing) {
      later(100,()=>startJam(backingBars("A:b"),(_index,symbol)=>setJamChord(symbol)));
    }
    return () => {timers.current.forEach(clearTimeout);timers.current=[];cancelEffects();stopJam();};
  },[unit,step,task,base,later,runEcho,settings.backing]);
  const board = useMemo(() => {
    if(!base) return null;
    if(eatAnimating) return sevenBoard();
    const b = {...base,bars:base.bars.map(bar=>({...bar,label:[...bar.label]}))};
    if(task==="build") b.bars.forEach(bar=>{bar.up=bar.flag||selected.includes(bar.cell);});
    if(task==="eat") b.bars.forEach(bar=>{if(selected.includes(bar.cell))bar.up=false;});
    if(task==="flag-a" && done) b.bars.forEach(bar=>{bar.flag=bar.cell===C_FOREST.라;});
    if(task==="flag-g" && done) b.bars.forEach(bar=>{bar.flag=bar.cell===C_FOREST.라;});
    if(task==="add-blue" && done) return scaleBoard("A:b","set");
    return b;
  },[base,task,selected,done,eatAnimating]);
  function press(c:Cell) {
    if(!board) return;
    playBar(midiAt(board.window,c));
    setLit([c]); later(TUNING.echo.glow*1000,()=>setLit([]));
    if(done) return;
    switch(task) {
      case "eat": {
        if(c!==5&&c!==11) {setHint(true);return;}
        const next=selected.includes(c)?selected.filter(v=>v!==c):[...selected,c];
        setSelected(next);
        if(next.length===2)setDone(true);
        break;
      }
      case "four": case "back-four": case "six": {
        const bar=board.bars[c];
        if(!bar?.up||(task==="back-four"&&bar.row!=="back")) {setHint(true);return;}
        const n=count+1;setCount(n);if(n>=(task==="six"?6:4))setDone(true);
        break;
      }
      case "echo":
        if(echoPlaying)return;
        if(c===ECHO[echoPos]) {const n=echoPos+1;setEchoPos(n);if(n===ECHO.length)setDone(true);}
        else{setEchoPos(0);setHint(true);setEchoPlaying(true);later(700,runEcho);}
        break;
      case "build":
        if(c!==0&&c!==12)setSelected(prev=>prev.includes(c)?prev.filter(v=>v!==c):[...prev,c]);
        break;
      case "flag-a": case "flag-g":
        if(c===C_FOREST.라) {playDrum(midiAt(board.window,c)-12);setDone(true);}
        else setHint(true);
        break;
      case "add-blue":
        if(c===6){setDone(true);}
        else setHint(true);
        break;
    }
  }
  function tryBuild(){
    if(!board)return;
    const expected=cellsOf("D:M").filter(c=>c!==0);
    if(selected.length===expected.length&&expected.every(c=>selected.includes(c))){
      setDone(true);
      playWind(board.window,board.bars.filter(b=>b.up).map(b=>b.cell),setLit);
    }else setHint(true);
  }
  const hintCells = !hint||done ? [] : task==="eat" ? [5,11].filter(c=>!selected.includes(c)) :
    task==="echo" ? echoPlaying ? [] : [ECHO[echoPos]!] : task==="build" ? cellsOf("D:M").filter(c=>c!==0&&!selected.includes(c)) :
      task==="flag-a"||task==="flag-g" ? [C_FOREST.라] : task==="add-blue" ? [6] :
      board?.bars.filter(b=>b.up).map(b=>b.cell)??[];
  const stencil:Kind|undefined = unit===1&&step===5 ? "M" : unit===2 ? "M" : unit===3&&step===4 ? "m" : undefined;
  const mood:DemoMood = done&&task ? "clap" : unit===1&&step===3 ? "yum" : task ? "point" : "smile";
  const tonic = st.who==="토닉";
  const upChord = unit===4&&step===2 ? [9,0,4] : unit===4&&step<=1 ? [0,4,7] : unit===4&&step===4 ? [0,4,7] : [];
  const taskChoices = task==="fit";
  return <section className="pp-screen pp-intro">
    <ScreenHeader title={introTitle(unit)} onBack={onBack} right={<button type="button" className="pp-skip" onClick={onFinish}>{label("L-07")}</button>} />
    <div className="pp-intro-body">
      {jamChord&&<div className="pp-intro-chip">{jamChord}</div>}
      {board&&<div className="pp-intro-board">
        <Xylophone board={board} height={height} solfege selected={selected} marks={unit===1&&step===1?C_PAIRS:unit===4&&step===3?[[11,12]]:undefined}
          mode={board.mode} lit={[...lit,...upChord]} blink={hintCells} stencil={stencil}
          eating={eatAnimating?[5,11]:[]} reduced={settings.motion==="on"} frameDrop={unit===1&&step===5} flagDrop={(task==="flag-a"||task==="flag-g")&&done} onPress={press}/>
      </div>}
      {unit===1&&step===8&&<div className="pp-intro-card"><span>1-1</span><h2>{missionName("1-1")}</h2><TripleStars size={36} count={0}/></div>}
      {unit===3&&step===6&&<div className="pp-intro-pair">{scaleName("C:M")} = {scaleName("A:m")}</div>}
      {unit===3&&step===7&&board&&<div className="pp-intro-pair pp-intro-groups">
        {[[C_FOREST.솔,C_FOREST.라],[C_FOREST.도,C_FOREST.레,C_FOREST.미]].map((group,i)=>
          <span key={i}>{group.map(c=>board.bars[c]?.label.join("/")).join(" · ")}</span>)}
      </div>}
      {unit===4&&step===5&&<div className="pp-intro-card pp-intro-summary"><p>{st.line.split(", ")[0]}</p><p>{st.line.split(", ")[1]}</p></div>}
      {taskChoices&&<div className="pp-intro-options">{FIT_OPTIONS.map(s=><Button key={s} onClick={()=>{
        setChosenScale(s);
        if(s==="F:M"){setDone(true);const b=scaleBoard(s);playChord(lowMidis(b.window,[0,4,7]));}
        else{setHint(true);}
      }} aria-pressed={s===chosenScale} className={s===chosenScale?(s==="F:M"?"pp-intro-fit-ok":"pp-intro-fit-no"):hint&&s==="F:M"?"pp-intro-fit-hint":undefined}>{scaleName(s)}</Button>)}</div>}
      {task==="build"&&!done&&<div className="pp-intro-extra"><Button onClick={tryBuild}>{label("L-11")}</Button></div>}
    </div>
    <div className="pp-intro-speech">
      {tonic ? <Tonic size={56}/> : <Penta size={56} mood={mood}/>}
      <div className="pp-intro-bubble" aria-live="polite" role="status">{st.line}</div>
    </div>
    <div className="pp-intro-bottom">
      <span>{countText(step+1,script.steps.length)}</span>
      <Button variant="primary" disabled={!done} onClick={onNext}>{label("L-08")}</Button>
    </div>
  </section>;
}
export interface IntroProps { unit:number; onBack:()=>void; onDone:()=>void; }
export function Intro({unit,onBack,onDone}:IntroProps) {
  const [step,setStep]=useState(0);
  const script=introScript(unit);
  const finish=()=>{
    useSave.getState().seeIntro(unit);
    onDone();
  };
  return <StepScreen key={`${unit}-${step}`} unit={unit} step={step} onBack={onBack} onFinish={finish} onNext={()=>step+1>=script.steps.length?finish():setStep(v=>v+1)}/>;
}
export default Intro;
