"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  ARRANGEMENT, FRAME_SPEECH, SIZES, boardFor, checkGuide, confirmLabel, correctAnswer,
  currentQuestion, echoCheck, kindOf, label, judgementText, missionName, needCount,
  optionLabel, orderParts, pairBoards, pairXyloHeight, pickLimit, pressBar, retryBadge,
  revealText, scaleName, scaleNameLines, text, toggle, xyloHeight, xyloWidth,
  type Answer, type Board, type Cell, type Kind, type Outcome, type Question, type Session,
} from "../engine";
import { useSession } from "../store/session";
import { useSave } from "../store/save";
import { useNav } from "../store/nav";
import { Button } from "../parts/Button";
import { Bubble } from "../parts/Bubble";
import { Dots } from "../parts/Dots";
import { Penta } from "../parts/Penta";
import { Xylophone } from "../parts/Xylophone";
import { playBar, playDrum } from "../audio/player";
import {
  cancelEffects, playBlue, playClash, playCorrect, playEat, playEcho, playHarmony, playWind, playWrong,
} from "../audio/effects";
import { TUNING } from "../audio/tuning";

interface PlayProps {
  onExit: () => void;
  onNotebook: () => void;
  onFinish: () => void;
  paused?: boolean;
}
type Mood = "normal" | "happy" | "tilt" | "point" | "eat" | "clap";
type Feedback = { message: string; status: "normal" | "ok" | "wrong" };
type FX = "wind" | "eat" | "slide" | "frame" | "flag" | "chord" | "blue" | "clash" | null;

function useViewport() {
  const [viewport, setViewport] = useState({ width: 390, height: 844, reduced: false });
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const measure = () => setViewport({
      width: window.innerWidth,
      height: window.visualViewport?.height ?? window.innerHeight,
      reduced: media.matches,
    });
    measure();
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    media.addEventListener("change", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      media.removeEventListener("change", measure);
    };
  }, []);
  return viewport;
}

function isBuild(q: Question) { return q.type === "Q-02" || q.type === "Q-13"; }

function initialFeedback(q: Question, session: Session, notice?: string | null): Feedback | null {
  if (notice && session.phase === "retry" && session.index === 0) return { message: text(notice), status: "normal" };
  if (isBuild(q) && session.phase === "main" && !session.questions.slice(0, session.index).some(isBuild)) {
    return { message: text("T-01"), status: "normal" };
  }
  return null;
}

function optionAnswer(q: Question, index: number): Answer {
  if (q.type === "Q-07" || q.type === "Q-14") return index;
  if ("options" in q) return q.options[index] as string;
  throw new Error("보기가 없는 문제입니다");
}

function optionIsCorrect(q: Question, index: number): boolean {
  const a = correctAnswer(q);
  const opt = optionAnswer(q, index);
  return Array.isArray(a) ? (a as Array<number | string>).includes(opt as number | string) : a === opt;
}

function PlayQuestion({ q, session, notice, onExit, onNotebook, onFinish, paused = false }: PlayProps & {
  q: Question; session: Session; notice?: string | null;
}) {
  const submit = useSession(s => s.submit);
  const advance = useSession(s => s.advance);
  const help = useSession(s => s.help);
  const settings = useSave(s => s.progress.settings);
  const link = useNav(s => s.link);
  const viewport = useViewport();
  const reduced = settings.motion === "on" || (settings.motion === "auto" && viewport.reduced);
  const soundOff = !settings.sound || Boolean(link?.soundOff);
  const arrangement = ARRANGEMENT[q.type];
  const [selected, setSelected] = useState<Cell[]>([]);
  const [options, setOptions] = useState<number[]>([]);
  const [wrongOptions, setWrongOptions] = useState<number[]>([]);
  const [wrongBars, setWrongBars] = useState<Cell[]>([]);
  const [marks, setMarks] = useState<[Cell, Cell][]>([]);
  const [lit, setLit] = useState<Cell[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(() => initialFeedback(q, session, notice));
  const [mood, setMood] = useState<Mood>("normal");
  const [frame, setFrame] = useState(false);
  const [frameWarned, setFrameWarned] = useState(false);
  const [notebookWarned, setNotebookWarned] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(session.waiting ? "ok" : null);
  const [visualDone, setVisualDone] = useState(session.waiting);
  const [fx, setFx] = useState<FX>(null);
  const [tmpDown, setTmpDown] = useState<Cell[]>([]);
  const [echoPlaying, setEchoPlaying] = useState(q.type === "Q-09" && !session.waiting);
  const [echoNotes, setEchoNotes] = useState<Cell[]>([]);
  const [pairIndex, setPairIndex] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finishFx = useRef<(() => void) | null>(null);
  const locked = useRef(session.waiting);
  const swallowClick = useRef(false);
  const replayPending = useRef(q.type === "Q-09" && !session.waiting);
  const echoSequence = useRef<Cell[]>([]);
  const selectedRef = useRef<Cell[]>([]);
  const optsRef = useRef<number[]>([]);
  const skipRef = useRef<HTMLButtonElement>(null);

  function later(ms: number, callback: () => void) {
    const t = setTimeout(callback, ms);
    timers.current.push(t);
  }
  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }
  function cancelAnimation() {
    clearTimers();
    cancelEffects();
    setLit([]);
  }
  function showGuide(id: string, vars?: Record<string, string>) {
    setFeedback({ message: text(id, vars), status: "normal" });
  }
  function choose(next: Cell[]) {
    selectedRef.current = next;
    setSelected(next);
  }
  function chooseOptions(next: number[]) {
    optsRef.current = next;
    setOptions(next);
  }
  function showEcho() {
    if (q.type !== "Q-09") return;
    replayPending.current = true;
    echoSequence.current = [];
    setEchoNotes([]);
    setEchoPlaying(true);
    const played = playEcho(q, setLit, TUNING.echo.gap);
    later(played.duration * 1000, () => {
      replayPending.current = false;
      setEchoPlaying(false);
      setLit([]);
    });
  }

  // First echo and chord preview. On a temporary notebook visit, cancel the pending
  // audio and continue the same question on return; nothing is scored by preview.
  useEffect(() => {
    if (paused) return;
    const local: ReturnType<typeof setTimeout>[] = [];
    if (q.type === "Q-09" && replayPending.current) {
      const t = setTimeout(() => {
        echoSequence.current = [];
        setEchoNotes([]);
        setEchoPlaying(true);
        const played = playEcho(q, setLit, TUNING.echo.gap);
        local.push(setTimeout(() => {
          replayPending.current = false;
          setEchoPlaying(false);
          setLit([]);
        }, played.duration * 1000));
      }, 500);
      local.push(t);
    }
    if (q.type === "Q-11" && !session.waiting) {
      local.push(setTimeout(() => { if (!locked.current) playHarmony(q.window, q.stand, setLit); }, 350));
    }
    return () => {
      local.forEach(clearTimeout);
      timers.current.forEach(clearTimeout);
      timers.current = [];
      cancelEffects();
    };
    // Each instance is keyed to one question. Waiting changes must not restart audio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, paused]);

  useEffect(() => {
    if (q.type !== "Q-07" || !visualDone || paused) return;
    const id = setInterval(() => setPairIndex(p => 1 - p), 1600);
    return () => clearInterval(id);
  }, [q.type, visualDone, paused]);

  useEffect(() => {
    if (fx) skipRef.current?.focus({ preventScroll: true });
  }, [fx]);

  function runFx(kind: Exclude<FX, null>, ms: number, done: () => void) {
    locked.current = true;
    setFx(kind);
    finishFx.current = () => {
      cancelAnimation();
      finishFx.current = null;
      setFx(null);
      done();
    };
    later(ms, () => finishFx.current?.());
  }

  function showWind(board: Board, after: () => void, delay = 0) {
    const begin = () => {
      setFx("wind");
      showGuide("T-89");
      playWind(board.window, board.bars.filter(b => b.up).map(b => b.cell), setLit);
      later(TUNING.wind.length * 1000, after);
    };
    if (delay > 0) later(delay, begin); else begin();
  }

  function submitAnswer(ans: Answer) {
    if (locked.current || session.waiting || paused) return;
    locked.current = true;
    cancelAnimation();
    const result = submit(ans);
    const outcome = result.outcome;
    const j = result.judgement;
    setOutcome(outcome);
    if (outcome === "again") {
      playWrong(q);
      setMood("tilt");
      setFeedback({ message: judgementText(q, j), status: "wrong" });
      if (q.type === "Q-01") {
        const gone = ans as number[];
        setTmpDown(gone);
        choose([]);
        setWrongBars(gone);
        setMarks([]);
        const remaining = q.stand.filter(c => !gone.includes(c));
        playWind(q.window, remaining, setLit);
        runFx("wind", 2600, () => {
          setTmpDown([]);
          setMarks([]);
          locked.current = false;
        });
        later(1600, () => {
          setFx("clash");
          setMarks(j.marks ?? []);
          if (j.marks?.length) playClash(q.window, j.marks, setLit);
        });
      } else if (isBuild(q)) {
        setMarks(j.marks ?? []);
        if (j.marks?.length && "window" in q) {
          playClash(q.window, j.marks, setLit);
          runFx("clash", 1000, () => { locked.current = false; });
        } else locked.current = false;
      } else if (q.type === "Q-09") {
        echoSequence.current = [];
        setEchoNotes([]);
        setEchoPlaying(true);
        replayPending.current = true;
        locked.current = false;
        later(1000, showEcho);
      } else {
        if (q.type === "Q-04b") chooseOptions([]);
        else if ("options" in q) setWrongOptions(old => [...old, ...optsRef.current]);
        else {
          const cells = Array.isArray(ans) ? ans as Cell[] : [ans as Cell];
          setWrongBars(old => [...new Set([...old, ...cells])]);
          choose([]);
        }
        locked.current = false;
      }
      return;
    }

    setMarks([]);
    setWrongBars([]);
    setFrame(false);
    setMood(outcome === "ok" ? (q.type === "Q-09" ? "clap" : "happy") : "point");
    if (outcome === "ok") playCorrect(q);
    else playWrong(q);
    const message = outcome === "ok" || q.type === "Q-14" ? judgementText(q, j) : revealText(q);
    const end = () => {
      setVisualDone(true);
      setTmpDown([]);
      setMood(outcome === "ok" ? (q.type === "Q-09" ? "clap" : "happy") : "point");
      setFeedback({ message, status: outcome === "ok" ? "ok" : "wrong" });
      if (outcome === "reveal" && isBuild(q)) setFrame(true);
    };
    const doneBoard = boardFor(q, "done");

    if (outcome === "ok" && doneBoard && (q.type === "Q-01" || q.type === "Q-02" || q.type === "Q-13" || q.type === "Q-03a" || q.type === "Q-03b")) {
      if (q.type === "Q-01") {
        setMood("eat");
        setFeedback(null);
        playEat(q);
        // The disappearing bars travel toward the panda before the finished board appears.
        runFx("eat", 800 + TUNING.wind.length * 1000, end);
        showWind(doneBoard, () => undefined, 800);
      } else if (q.type === "Q-03b") {
        setVisualDone(true);
        setFeedback(null);
        runFx("slide", 500 + TUNING.wind.length * 1000, end);
        showWind(doneBoard, () => undefined, 500);
      } else {
        setVisualDone(true);
        runFx("wind", TUNING.wind.length * 1000, end);
        showWind(doneBoard, () => undefined);
      }
    } else if (outcome === "reveal" && q.type === "Q-03b") {
      setVisualDone(true);
      setFeedback({ message, status: "wrong" });
      runFx("slide", 500, end);
    } else if (outcome === "reveal" && isBuild(q)) {
      setFrame(true);
      setVisualDone(true);
      setFeedback({ message, status: "wrong" });
      runFx("frame", 600, end);
    } else if (q.type === "Q-05" || (q.type === "Q-06" && outcome === "ok")) {
      setVisualDone(true);
      if (q.type === "Q-05") playDrum(q.window.base + q.answer - 12);
      setFeedback(null);
      runFx("flag", 400, end);
    } else if (q.type === "Q-10" || q.type === "Q-11") {
      setVisualDone(true);
      playHarmony(q.window, q.type === "Q-10" ? q.answer : q.stand, setLit);
      setFeedback(null);
      runFx("chord", 900, end);
    } else if (q.type === "Q-12") {
      setVisualDone(true);
      playBlue(q, setLit);
      setFeedback(null);
      runFx("blue", 1200, end);
    } else if (q.type === "Q-09" && outcome === "reveal") {
      setVisualDone(true);
      setFeedback({ message, status: "wrong" });
      setEchoPlaying(true);
      const p = playEcho(q, setLit);
      runFx("chord", p.duration * 1000, () => { setEchoPlaying(false); end(); });
    } else {
      end();
    }
  }

  function onBar(cell: Cell) {
    const b = board;
    if (!b || paused) return;
    playBar(b.window.base + cell);
    if (locked.current || session.waiting) return;
    const rule = pressBar(q, cell);
    if (rule.kind === "blocked") {
      showGuide(rule.guide);
    } else if (rule.kind === "toggle") {
      choose(toggle(selectedRef.current, cell, pickLimit(q)));
      if (isBuild(q)) { setMarks([]); setWrongBars([]); }
    } else if (rule.kind === "answer") {
      if (q.type === "Q-09") {
        if (echoPlaying || replayPending.current) return;
        const seq = [...echoSequence.current, cell];
        echoSequence.current = seq;
        setEchoNotes(seq);
        if (echoCheck(q, seq) !== "more") submitAnswer(seq);
      } else {
        submitAnswer(cell);
      }
    }
  }

  function onOption(index: number) {
    if (locked.current || session.waiting || wrongOptions.includes(index)) return;
    if (q.type === "Q-04b") chooseOptions(toggle(optsRef.current, index, pickLimit(q)));
    else {
      chooseOptions([index]);
      submitAnswer(optionAnswer(q, index));
    }
  }

  function onConfirm() {
    if (locked.current || session.waiting) return;
    const count = q.type === "Q-04b" ? optsRef.current.length : selectedRef.current.length;
    const guard = checkGuide(q, count);
    if (guard) { showGuide(guard.guide, guard.vars); return; }
    if (q.type === "Q-04b") submitAnswer(optsRef.current.map(i => q.options[i] as string));
    else if (q.type === "Q-01" || q.type === "Q-02" || q.type === "Q-13" || q.type === "Q-10") submitAnswer([...selectedRef.current]);
    else if (selectedRef.current.length) submitAnswer(selectedRef.current[0] as Cell);
  }

  function toggleFrame() {
    if (locked.current || session.waiting) return;
    if (frame) { setFrame(false); return; }
    if (!frameWarned && !session.usedHelp) {
      setFrameWarned(true);
      showGuide("T-10");
    } else {
      setFrame(true);
      help();
    }
  }

  function openNotebook() {
    if (!notebookWarned && !session.usedHelp) {
      setNotebookWarned(true);
      showGuide("T-09");
      return;
    }
    help();
    onNotebook();
  }

  function pointerCapture(e: PointerEvent) {
    if (finishFx.current && skipRef.current?.contains(e.target as Node)) return;
    if (finishFx.current) {
      swallowClick.current = true;
      e.stopPropagation();
      e.preventDefault();
      finishFx.current();
    } else swallowClick.current = false;
  }

  let board = q.type === "Q-07" && visualDone ? pairBoards(q)[pairIndex] as Board : boardFor(q, (visualDone || fx === "wind" && outcome === "ok") ? "done" : "ask");
  if (board && !visualDone && !(outcome === "ok" && fx === "wind")) {
    if (isBuild(q)) board = { ...board, bars: board.bars.map(b => selected.includes(b.cell) ? { ...b, up: true } : b) };
    if (tmpDown.length) board = { ...board, bars: board.bars.map(b => tmpDown.includes(b.cell) ? { ...b, up: false } : b) };
  }
  if (board && fx === "chord" && (q.type === "Q-10" || q.type === "Q-11")) {
    board = { ...board, bars: board.bars.map(b => ({ ...b, glow: false })) };
  }
  const stencil: Kind | null = frame && "scale" in q && q.scale ? kindOf(q.scale) : null;
  const boardHeight = q.type === "Q-07" ? pairXyloHeight(viewport.height) : xyloHeight(viewport.height, arrangement);
  const confirm = confirmLabel(q);
  const count = q.type === "Q-04b" ? options.length : selected.length;
  const confirmationEnabled = count === needCount(q);
  const done = visualDone && session.waiting && !fx;
  const tools = arrangement === "ga" || "options" in q;
  const textParts = q.type === "Q-06" && visualDone
    ? [{ text: scaleName(q.scale), strong: true }, { text: " = ", strong: false }, { text: scaleName(q.answer), strong: true }]
    : orderParts(q, { soundOff });
  const canReplay = !echoPlaying && echoNotes.length === 0 && !session.waiting && !fx;
  const previousWrongOptions = wrongOptions;
  const vars = { "--play-head": SIZES.head + "px", "--play-order": (arrangement === "ma" ? SIZES.orderTall : SIZES.order) + "px", "--play-guide": SIZES.guide + "px", "--play-confirm": SIZES.confirm + "px", "--play-bottom": SIZES.bottom + "px", "--play-viewport": viewport.height + "px" } as CSSProperties;

  function renderOptions() {
    if (!("options" in q)) return null;
    if (q.type === "Q-07" && visualDone && board) {
      return <div className="pp-play-pair"><Xylophone board={board} width={xyloWidth(viewport.width)} height={boardHeight} solfege={settings.solfege} reduced={reduced} onPress={onBar} /></div>;
    }
    return <div className={`pp-play-options pp-play-options-${arrangement}`}>
      {q.options.map((opt, index) => {
        const correct = visualDone && optionIsCorrect(q, index);
        const wrong = previousWrongOptions.includes(index) || (visualDone && !correct && options.includes(index));
        const picked = !visualDone && q.type === "Q-04b" && options.includes(index);
        const inactive = Boolean(fx) || session.waiting || previousWrongOptions.includes(index);
        const lines = arrangement === "na" ? scaleNameLines(opt as string) : null;
        return <button key={index} type="button" data-option={index}
          className={`pp-play-option ${correct ? "right" : wrong ? "wrong" : picked ? "picked" : visualDone ? "rest" : ""}`}
          aria-disabled={inactive} aria-pressed={q.type === "Q-04b" ? picked : undefined} onClick={() => onOption(index)}>
          {lines ? <><span>{lines[0]}</span><span>{lines[1]}</span></> : <span>{optionLabel(q, index)}</span>}
          {(correct || wrong || picked) && <span className="pp-option-mark" aria-hidden="true">{correct ? "○" : wrong ? "✕" : "✓"}</span>}
        </button>;
      })}
    </div>;
  }

  return <section className={`pp-play pp-play-${arrangement}${reduced ? " pp-play-reduced" : ""}`} data-q={q.type} style={vars}
    onPointerDownCapture={pointerCapture}
    onPointerUpCapture={() => { if (swallowClick.current) setTimeout(() => { swallowClick.current = false; }, 0); }}
    onPointerCancelCapture={() => { swallowClick.current = false; }}
    onClickCapture={e => {
      if (swallowClick.current) { swallowClick.current = false; e.stopPropagation(); e.preventDefault(); }
      else if (finishFx.current) { e.stopPropagation(); e.preventDefault(); finishFx.current(); }
    }}>
    <header className="pp-play-head">
      <button type="button" className="pp-play-toplink" onClick={() => { cancelAnimation(); onExit(); }}>{label("L-18")}</button>
      <div className="pp-play-heading">
        <h1>{missionName(session.missionId)}</h1>
        <div className="pp-play-progress">
          <Dots total={session.questions.length} index={session.phase === "retry" ? session.questions.length - 1 : session.index} results={session.results} />
          {session.phase === "retry" && <span className="pp-retry">{retryBadge(session.index + 1, session.retryQuestions.length)}</span>}
        </div>
      </div>
      <button type="button" className="pp-play-toplink" onClick={openNotebook}>{label("L-04")}</button>
    </header>
    <div className="pp-play-order">
      <p>{textParts.map((p,i) => p.strong ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>)}</p>
    </div>
    {board && q.type !== "Q-07" && <div className="pp-play-board">
      <Xylophone board={board} width={xyloWidth(viewport.width)} height={boardHeight}
        solfege={settings.solfege} selected={isBuild(q) || visualDone || (fx === "wind" && outcome === "ok") ? [] : selected} wrong={visualDone ? [] : wrongBars}
        correct={visualDone && q.type === "Q-05" ? [q.answer] : undefined}
        marks={marks} lit={lit} stencil={stencil} reduced={reduced} windy={fx === "wind"} frameDrop={fx === "frame"}
        blink={fx === "clash" ? marks.flat() : undefined} flagDrop={fx === "flag"}
        slide={fx === "slide" && q.type === "Q-03b" ? { cell: q.homeCell, from: q.answer } : undefined}
        eating={fx === "eat" && q.type === "Q-01" ? q.answer : undefined}
        onPress={onBar} />
    </div>}
    <div className="pp-play-guide">
      <Penta size={44} mood={mood} />
      <div role="status" aria-live="polite" className="pp-play-feedback">
        <Bubble status={feedback?.status ?? "normal"}>
          {feedback ? feedback.message : q.type === "Q-11" ? <div className="pp-progression">{(q.progression ?? [q.chord]).map((ch,i) => <span key={i} className={ch === q.chord ? "active" : undefined}>{ch}</span>)}</div> : null}
        </Bubble>
      </div>
    </div>
    {tools && <div className={`pp-play-tools pp-play-tools-${arrangement}`}>
      {arrangement === "ga" && !session.waiting && (
        isBuild(q) ? <Button variant="small" aria-label={frame ? label("L-14") : FRAME_SPEECH} aria-pressed={frame}
          onClick={toggleFrame}>{label(frame ? "L-14" : "L-13")}</Button> :
        q.type === "Q-09" ? <Button variant="small" off={!canReplay} aria-disabled={!canReplay}
          onClick={() => { if (canReplay) showEcho(); }}>{label("L-12")}</Button> : null
      )}
      {renderOptions()}
    </div>}
    <div className="pp-play-confirm">
      {fx ? <button ref={skipRef} type="button" className="pp-button pp-button--secondary" onClick={() => finishFx.current?.()}>{label("L-07")}</button> :
        done ? <Button variant="primary" onClick={() => {
          cancelAnimation();
          advance();
          if (useSession.getState().session?.phase === "done") onFinish();
        }}>{label("L-08")}</Button> :
        confirm ? <Button variant="primary" off={!confirmationEnabled} aria-disabled={!confirmationEnabled} onClick={onConfirm}>{label(confirm)}</Button> : null}
    </div>
  </section>;
}

export function Play(props: PlayProps) {
  const session = useSession(s => s.session);
  const notice = useSession(s => s.notice);
  const q = session ? currentQuestion(session) : null;
  if (!session || !q) return null;
  return <PlayQuestion key={`${session.missionId}:${session.attempt}:${session.phase}:${session.index}`} q={q} session={session} notice={notice} {...props} />;
}

export default Play;
