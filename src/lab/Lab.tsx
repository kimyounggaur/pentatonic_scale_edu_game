"use client";

import Link from "next/link";
import { useSyncExternalStore, useRef, useState, useEffect } from "react";
import { backingBars, boardFor, makeSheet, scaleBoard, type Board, type Cell, type Kind, type Q09 } from "../engine";
import { playBar, playDrum, playChord, setSoundEnabled, startJam, stopJam } from "../audio/player";
import {
  cancelEffects, playBlue, playClash, playCorrect, playEat, playEcho,
  playStars, playWind, playWrong,
} from "../audio/effects";
import { Button } from "../parts/Button";
import { Bubble } from "../parts/Bubble";
import { Penta } from "../parts/Penta";
import { Tonic } from "../parts/Tonic";
import { Star } from "../parts/Star";
import { Dots } from "../parts/Dots";
import { Xylophone } from "../parts/Xylophone";
import styles from "./lab.module.css";

const colors = [
  "paper", "surface", "ink", "ink-soft", "forest", "forest-deep",
  "ok", "no", "flag", "blue", "bar-front", "bar-front-down",
  "bar-back", "bar-back-down", "edge", "star", "tonic",
];
const WIDTHS = [320, 360, 390, 412] as const;
const cMajor = scaleBoard("C:M");
const build = makeSheet("1-2", 0).questions[0]!;
const eat = makeSheet("1-1", 0).questions[0]!;
const echo = makeSheet("1-3", 0).questions.find((q): q is Q09 => q.type === "Q-09")!;
function subscribeViewport(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}
function viewportSnapshot() { return `${window.innerWidth} × ${window.innerHeight}`; }
function viewportServer() { return "—"; }

function BoardSample({ board, width, stencil, wrong, marks }: { board: Board; width?: number; stencil?: Kind; wrong?: Cell[]; marks?: [Cell, Cell][] }) {
  const [selected, setSelected] = useState<Cell[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const [actualWidth, setActualWidth] = useState(width ? width - 16 : 304);
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    const observer = new ResizeObserver(entries => {
      if (entries[0]) setActualWidth(Math.round(entries[0].contentRect.width));
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const press = (cell: Cell) => {
    playBar(board.window.base + cell);
    setSelected(prev => prev.includes(cell) ? prev.filter(c => c !== cell) : [...prev, cell]);
  };
  return (
    <div className={styles.boardShell} style={{ width: width ? width - 16 : "100%" }} ref={ref}>
      <Xylophone board={board} width={actualWidth} height={200} selected={selected} wrong={wrong}
        stencil={stencil} marks={marks} onPress={press} />
    </div>
  );
}

function SoundLab() {
  const [sound, setSound] = useState(true);
  const [lit, setLit] = useState<Cell[]>([]);
  const [symbol, setSymbol] = useState("");
  const size = useSyncExternalStore(subscribeViewport, viewportSnapshot, viewportServer);
  useEffect(() => () => { stopJam(); cancelEffects(); setSoundEnabled(true); }, []);
  const playOnce = (fn: () => unknown) => {
    cancelEffects();
    stopJam();
    setSymbol("");
    fn();
  };
  const press = (cell: Cell) => { playBar(cMajor.window.base + cell); setLit([cell]); };
  const soundTests: [string, () => unknown][] = [
    ["가장 낮은 막대", () => playBar(68)],
    ["가장 높은 막대", () => playBar(91)],
    ["붙은 두 막대 (E5 · F5)", () => { playBar(76); playBar(77); }],
    ["떨어진 두 막대 (C5 · E5)", () => { playBar(72); playBar(76); }],
    ["가장 낮은 통", () => playDrum(56)],
    ["통과 화음", () => { playDrum(60); playChord([60, 64, 67]); }],
    ["바람", () => playWind(cMajor.window, cMajor.bars.filter(bar => bar.up).map(bar => bar.cell), setLit)],
    ["틀림 표시", () => playClash(cMajor.window, [[4, 5]], setLit)],
    ["메아리 0.6초", () => playEcho(echo, setLit)],
    ["메아리 0.45초", () => playEcho(echo, setLit, 0.45)],
    ["정답", () => playCorrect(build, setLit)],
    ["오답", () => playWrong(build)],
    ["먹기", () => playEat(eat)],
    ["파란 막대", () => playBlue(build, setLit)],
    ["별", () => playStars(3)],
  ];
  return (
    <section id="audio" className={styles.section}>
      <h2>소리 시험대</h2>
      <label className={styles.control}>
        <input type="checkbox" checked={sound} onChange={e => {
          const enabled = e.target.checked;
          setSoundEnabled(enabled);
          setSound(enabled);
          if (!enabled) { cancelEffects(); setLit([]); setSymbol(""); }
        }} />
        소리 {sound ? "켬" : "끔"}
      </label>
      <Xylophone board={cMajor} lit={lit} onPress={press} />
      <div className={styles.grid}>
        {soundTests.map(([name, action]) => <Button key={name} onClick={() => playOnce(action)}>{name}</Button>)}
      </div>
      <h3>잼 반주 시험</h3>
      <div className={styles.grid}>
        {([["C:M", "메이저"], ["A:m", "마이너"], ["A:b", "블루스"]] as const).map(([scale, name]) => (
          <Button key={scale} onClick={() => {
            cancelEffects(); startJam(backingBars(scale), (_, chord) => setSymbol(chord));
          }}>{name}</Button>
        ))}
        <Button onClick={() => { cancelEffects(); stopJam(); setSymbol(""); setLit([]); }}>멈춤</Button>
      </div>
      <output aria-live="polite">{symbol}</output>
      <p>보이는 화면: {size}px</p>
    </section>
  );
}

export default function Lab() {
  const examples = [
    ["세우기 – 처음", boardFor(build, "ask")],
    ["세우기 – 판정 뒤", boardFor(build, "done")],
    ["빼기 – 처음", boardFor(eat, "ask")],
    ["빼기 – 판정 뒤", boardFor(eat, "done")],
    ["숲 창", boardFor(makeSheet("3-2", 0).questions.find(q => q.type === "Q-05")!, "ask")],
  ] as const;
  return (
    <main className={styles.lab}>
      <h1>펜타 판다 · 견본 화면</h1>
      <nav className={styles.grid} aria-label="견본 화면 바로 가기">
        <a href="#audio">소리 시험대로</a>
        <a href="#boards">실로폰 견본으로</a>
        <Link href="/">판 해 보기</Link>
      </nav>
      <section className={styles.section}>
        <h2>대나무 숲의 색</h2>
        <div className={styles.palette}>
          {colors.map(color => (
            <div className={styles.swatch} key={color}>
              <span style={{ background: `var(--color-${color})` }} />
              <small>{color}</small>
            </div>
          ))}
        </div>
      </section>
      <section className={styles.section}>
        <h2>글꼴과 기호</h2>
        <p style={{ fontFamily: "var(--font-title)", fontSize: 20 }}>B♭ 메이저 펜타토닉</p>
        <p style={{ fontFamily: "var(--font-body)" }}>F♯ 마이너 펜타토닉</p>
        <p style={{ fontFamily: "var(--font-label)", fontSize: 20 }}>C♯ / D♭ — 1 ♭3 4 5 ♭7</p>
      </section>
      <section className={styles.section}>
        <h2>공통 부품</h2>
        <div className={styles.grid}>
          <Button>주 단추</Button>
          <Button variant="secondary">보조 단추</Button>
          <Button variant="small">작은 단추</Button>
          <Button disabled>꺼진 단추</Button>
        </div>
        <Bubble>보통 안내 문장</Bubble>
        <Bubble status="ok">맞았어요!</Bubble>
        <Bubble status="wrong">다시 생각해 봐요.</Bubble>
        <div className={styles.faces}>
          {(["normal", "happy", "tilt", "point", "eat", "clap"] as const).map(mood => (
            <div key={mood} className={styles.face}><Penta mood={mood} size={44} /><Penta mood={mood} size={120} /><small>{mood}</small></div>
          ))}
        </div>
        <div className={styles.faces}><Tonic size={120} /><Star filled /><Star filled={false} /><Dots total={6} index={2} results={["ok", "retry"]} /></div>
      </section>
      <section className={styles.section} id="boards">
        <h2>실로폰 견본</h2>
        <h3>화면 폭별 (320 · 360 · 390 · 412px)</h3>
        <div className={styles.samples}>
          {WIDTHS.map(width => (
            <div key={width}><p>{width}px · F♯ 메이저</p><BoardSample board={scaleBoard("F#:M")} width={width} /></div>
          ))}
        </div>
        <h3>음계 세 가지</h3>
        {["C:M", "F#:M", "A:b"].map(scale => (
          <div key={scale}><p>{scale}</p><BoardSample board={scaleBoard(scale)} /></div>
        ))}
        <h3>판의 처음과 판정 뒤 모습</h3>
        {examples.map(([name, board]) => board && (
          <div key={name}><p>{name}</p><BoardSample board={board} /></div>
        ))}
        <h3>틀과 틀림 표시</h3>
        <BoardSample board={scaleBoard("C:M", "set")} stencil="M" wrong={[4,5]} marks={[[4,5]]} />
        <BoardSample board={scaleBoard("A:m", "set")} stencil="m" />
        <BoardSample board={scaleBoard("A:b", "set")} stencil="b" />
      </section>
      <SoundLab />
    </main>
  );
}
