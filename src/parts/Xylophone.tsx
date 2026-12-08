"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type MouseEvent } from "react";
import { CELLS, SIZES, barBox, barSpeech, playZones, setZones, type BarView, type Board, type Kind } from "../engine";

export interface XylophoneProps {
  board: Board;
  width?:number;
  height?:number;
  solfege?:boolean;
  selected?:readonly number[];
  wrong?:readonly number[];
  correct?:readonly number[];
  marks?:readonly (readonly [number, number])[];
  lit?:readonly number[];
  stencil?:Kind|null;
  mode?:"set"|"play";
  onPress?:(slot:number)=>void;
  disabled?:boolean;
  windy?:boolean;
  reduced?:boolean;
  blink?:readonly number[];
  frameDrop?:boolean;
  flagDrop?:boolean;
  slide?:{cell:number;from:number};
  eating?:readonly number[];
  className?:string;
}

function barClass(bar:BarView, selected:boolean, blink:boolean, lit:boolean) {
  return ["pp-bar", bar.row === "back" ? "pp-bar--back" : "pp-bar--front", bar.up ? "pp-bar--up" : "pp-bar--down", selected && "pp-bar--picked", (bar.blink || blink) && "pp-bar--blink", (bar.glow || lit) && "pp-bar--lit", bar.blue && "pp-bar--blue"].filter(Boolean).join(" ");
}

export function Xylophone({
  board, width, height=200, solfege=true, selected=[], wrong=[], correct=[], marks=[], lit=[], stencil,
  mode=board.mode, onPress, disabled=false, windy=false, reduced, blink=[], frameDrop=false, flagDrop=false,
  slide, eating=[], className = "",
}: XylophoneProps) {
  const container = useRef<HTMLDivElement>(null);
  const rawId = useId();
  const waveId = `wave-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [measuredWidth, setMeasuredWidth] = useState(width ?? 304);
  const [struck, setStruck] = useState<ReadonlySet<number>>(new Set());
  const strikeTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const element = container.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next && next > 0) setMeasuredWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timers = strikeTimers.current;
    return () => { for (const timer of timers.values()) clearTimeout(timer); timers.clear(); };
  }, []);

  const W = measuredWidth;
  const H = Math.max(SIZES.touch,height);
  const cellW = W / 13;
  const zones = mode === "play" ? playZones(W, board.bars.filter((bar)=>bar.up).map((bar)=>bar.cell)) : setZones(W);
  const geometry = (bar:BarView) => barBox(W,H,bar.cell,bar.row === "back",bar.up);

  function press(cell:number) {
    if (!onPress || disabled) return;
    // Start audio/interaction before triggering any visual updates.
    onPress(cell);
    const existing = strikeTimers.current.get(cell);
    if (existing) clearTimeout(existing);
    setStruck((before) => new Set([...before,cell]));
    strikeTimers.current.set(cell, setTimeout(()=>{
      setStruck((before) => { const updated = new Set(before); updated.delete(cell); return updated; });
      strikeTimers.current.delete(cell);
    },180));
  }
  function pointer(e:PointerEvent<HTMLButtonElement>,cell:number) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    press(cell);
  }
  function click(e:MouseEvent<HTMLButtonElement>,cell:number) {
    // A keyboard or assistive technology click has detail 0. Pointer clicks are played on pointerdown.
    if (e.detail === 0) press(cell);
  }

  const holes = stencil ? [...CELLS[stencil],12] : [];
  const frameTop = 16;
  const frameBottom = H - 22;
  const frameRect = (x:number,y:number,w:number,h:number,r:number) => `M${x+r} ${y} h${w-2*r} a${r} ${r} 0 0 1 ${r} ${r} v${h-2*r} a${r} ${r} 0 0 1 -${r} ${r} h-${w-2*r} a${r} ${r} 0 0 1 -${r} -${r} v-${h-2*r} a${r} ${r} 0 0 1 ${r} -${r} Z`;
  const framePath = `M0 ${frameTop} H${W} V${frameBottom} H0 Z` + holes.map((c)=>frameRect(c*cellW+.5,frameTop+3,cellW-1,frameBottom-frameTop-6,Math.min(5,(cellW-1)/4))).join(" ");

  return <div className={`pp-xylo ${mode === "play" ? "pp-xylo--play" : ""} ${windy ? "pp-xylo--windy" : ""} ${className}`} data-motion={reduced === true ? "reduced" : reduced === false ? "full" : "auto"} style={{width:width ? `min(100%, ${width}px)` : "calc(100% - 16px)", maxWidth:464}}>
    {board.caption && <div className="pp-xylo-caption">{board.caption}</div>}
    <div className="pp-xylo-board" ref={container} style={{height:H}}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" focusable="false">
        <defs>
          <pattern id={waveId} width="12" height="8" patternUnits="userSpaceOnUse">
            <rect width="12" height="8" fill="var(--color-blue)"/>
            <path d="M0 4 q3 -4 6 0 t6 0" fill="none" stroke="var(--color-surface)" opacity=".48" strokeWidth="1.2"/>
          </pattern>
        </defs>
        {board.bars.map((bar) => {
          const g = geometry(bar);
          const {x,width:bw,top,length,centerX:cx} = g;
          const back = bar.row === "back", picked = selected.includes(bar.cell), glowing = bar.glow || lit.includes(bar.cell);
          const marker = wrong.includes(bar.cell) ? "no" : correct.includes(bar.cell) ? "ok" : null;
          const markerY = back ? top+length-13 : top+13;
          const degree = solfege ? bar.solfege ?? bar.degree : bar.degree;
          const cls = [barClass(bar,picked,blink.includes(bar.cell),lit.includes(bar.cell)), struck.has(bar.cell) && "pp-bar--struck", eating.includes(bar.cell) && "pp-bar--eat", slide?.cell === bar.cell && "pp-bar--slide"].filter(Boolean).join(" ");
          const style = slide?.cell === bar.cell ? {"--pp-dx":`${(slide.from - slide.cell)*cellW}px`} as CSSProperties : undefined;
          return <g key={bar.cell}>
            <g className={cls} style={style}>
              {bar.up && <rect className="pp-bar-shadow" x={x} y={top+4} width={bw} height={length} rx={5}/>}
              <rect className="pp-bar-body" x={x} y={top} width={bw} height={length} rx={5} style={bar.blue ? {fill:`url(#${waveId})`} : undefined}/>
              {!(bar.label.length && back) && <circle className="pp-bar-hole" cx={cx} cy={top+8} r={1.3}/>}
              {!(bar.label.length && !back) && <circle className="pp-bar-hole" cx={cx} cy={top+length-8} r={1.3}/>}
              {bar.label.map((label,i)=><text key={i} className="pp-bar-label" x={cx} y={back ? top+15+i*12 : top+length-6-(bar.label.length-1-i)*12}>{label}</text>)}
              {bar.lock && <g className="pp-bar-lock" transform={`translate(${cx} ${top+length/2})`}><path d="M-3 -1 v-3 a3 3 0 0 1 6 0 v3" fill="none"/><rect x="-5" y="-1" width="10" height="8" rx="2"/></g>}
              {picked && <g className="pp-bar-check" transform={`translate(${cx} ${top+length/2})`}><circle r="8"/><path d="M-4 0 l3 3 l5 -6" fill="none"/></g>}
              {marker && <g className={`pp-bar-mark pp-bar-mark--${marker}`} transform={`translate(${cx} ${markerY})`}><circle r="8"/>{marker === "ok" ? <circle r="3.6" className="pp-mark-symbol"/> : <path d="M-3.2 -3.2 l6.4 6.4 M3.2 -3.2 l-6.4 6.4" className="pp-mark-symbol"/>}</g>}
              {glowing && <circle className="pp-bar-lamp" cx={cx} cy={top-5} r={3}/>}
            </g>
            {degree && <text className="pp-bar-degree" x={cx} y={H-7}>{degree}</text>}
          </g>;
        })}
        {board.bars.filter(bar=>bar.flag).map(bar=>{
          const {centerX:cx,top}=geometry(bar);
          return <g key={bar.cell} className={`pp-flag ${flagDrop?"pp-flag--drop":""}`}>
            <line x1={cx-4} y1={2} x2={cx-4} y2={top}/>
            <path d={`M${cx-4} 2 l14 6 l-14 6 z`}/>
          </g>;
        })}
        {marks.length>0 && <g className="pp-pairs">
          {marks.map(([a,b],i)=>{
            const A=board.bars.find(v=>v.cell===a), B=board.bars.find(v=>v.cell===b);
            if(!A || !B) return null;
            const ga=geometry(A),gb=geometry(B),t=Math.max(ga.top,gb.top), bt=Math.min(ga.top+ga.length,gb.top+gb.length);
            const y=bt>t ? t+(bt-t)*.28 : (ga.top+ga.length/2+gb.top+gb.length/2)/2;
            const x=(ga.centerX+gb.centerX)/2;
            const d=`M${x-9} ${y} q3 -6 6 0 t6 0 t6 0`;
            return <g key={i}><path d={d} className="pp-pair-shadow"/><path d={d} className="pp-pair-mark"/></g>;
          })}
        </g>}
        {stencil && <g className={`pp-frame ${frameDrop?"pp-frame--drop":""}`}>
          <path fillRule="evenodd" d={framePath}/>
          {holes.slice(0,-1).map((hole,i)=>{
            const next=holes[i+1]!;
            return next-hole>=2 ? <text key={hole} x={(hole+next+1)/2*cellW} y={(frameTop+frameBottom)/2+5}>{next-hole}</text> : null;
          })}
        </g>}
        {windy && <g className="pp-leaves" style={{"--pp-tx":`${W+40}px`} as CSSProperties}>
          {Array.from({length:5},(_,i)=><g key={i} transform={`translate(-24 ${34+((i*2)%5)*(H-80)/4})`}><path className="pp-leaf" style={{"--pp-delay":`${i*.025}s`} as CSSProperties} d="M0 0 q8 -7 16 0 q-8 7 -16 0 z"/></g>)}
        </g>}
      </svg>
      {onPress && zones.map(zone=>{
        const bar=board.bars.find(b=>b.cell === zone.cell);
        if(!bar) return null;
        const picked=selected.includes(zone.cell);
        return <button key={zone.cell} data-cell={zone.cell} type="button" className="pp-xylo-hit" disabled={disabled} style={{left:`${zone.left/W*100}%`,width:`${(zone.right-zone.left)/W*100}%`}} aria-label={barSpeech(bar,picked)} aria-pressed={mode === "set" ? picked : undefined} onPointerDown={e=>pointer(e,zone.cell)} onClick={e=>click(e,zone.cell)} />;
      })}
    </div>
  </div>;
}
export default Xylophone;
