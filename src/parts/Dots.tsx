import { dotsSpeech } from "../engine";

export function Dots({ total, index, results = [] }: {total:number;index:number;results?:readonly ("ok"|"retry"|"miss")[]}) {
  return <div className="pp-dots" role="img" aria-label={dotsSpeech(index + 1,total)}>
    {Array.from({length:total}, (_, i) => <span key={i} aria-hidden="true" className={`pp-dot ${results[i] ? `pp-dot--${results[i]}` : i === index ? "pp-dot--current" : ""}`}/>)}
  </div>;
}

export default Dots;
