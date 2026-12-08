import type { HTMLAttributes } from "react";
import { Penta, type PentaMood } from "./Penta";

export interface BubbleProps extends HTMLAttributes<HTMLDivElement> {
  status?:"normal"|"ok"|"wrong"|"no";
  mood?:PentaMood;
}

export function Bubble({ children, status="normal", mood, className="", ...rest }: BubbleProps) {
  return <div className={`pp-bubble ${status === "ok" ? "pp-bubble--ok" : status === "wrong" || status === "no" ? "pp-bubble--no" : ""} ${className}`} {...rest}>
    {mood && <Penta mood={mood}/>}
    {status !== "normal" && <span className="pp-bubble-mark" aria-hidden="true">{status === "ok" ? "○" : "✕"}</span>}
    {children && <div className="pp-bubble-copy">{children}</div>}
  </div>;
}

export default Bubble;
