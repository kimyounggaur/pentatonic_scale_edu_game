export type PentaMood = "normal" | "happy" | "smile" | "tilt" | "point" | "eat" | "yum" | "clap" | "보통" | "웃음" | "갸웃" | "가리킴" | "냠냠" | "박수";

const moodAlias: Record<PentaMood, string> = {
  normal:"normal", happy:"smile", smile:"smile", tilt:"tilt", point:"point", eat:"yum", yum:"yum", clap:"clap",
  "보통":"normal", "웃음":"smile", "갸웃":"tilt", "가리킴":"point", "냠냠":"yum", "박수":"clap",
};

export function Penta({ size = 44, mood = "normal", className = "" }: { size?:number; mood?:PentaMood; className?:string }) {
  const face = moodAlias[mood];
  const happy = face === "smile" || face === "clap";
  const ink = "var(--color-bar-back)", surface = "var(--color-surface)";
  return <svg className={`pp-face pp-penta pp-penta--${face} ${className}`} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
    <g transform={face === "tilt" ? "rotate(8 24 27)" : undefined}>
      <circle cx="11" cy="11" r="7" fill={ink}/><circle cx="37" cy="11" r="7" fill={ink}/>
      <circle cx="24" cy="27" r="19" fill={surface} stroke={ink} strokeWidth="1.5"/>
      <ellipse cx="16.5" cy="24.5" rx="5.2" ry="6.4" transform="rotate(-18 16.5 24.5)" fill={ink}/>
      <ellipse cx="31.5" cy="24.5" rx="5.2" ry="6.4" transform="rotate(18 31.5 24.5)" fill={ink}/>
      {happy ? <path d="M13.5 24.5 q3 -3.4 6 0 M28.5 24.5 q3 -3.4 6 0" fill="none" stroke={surface} strokeWidth="1.6" strokeLinecap="round"/>
        : <><circle cx="17" cy="24" r="1.7" fill={surface}/><circle cx="31" cy="24" r="1.7" fill={surface}/></>}
      <ellipse cx="24" cy="30.6" rx="2.3" ry="1.5" fill={ink}/>
      {face === "tilt" ? <circle cx="24" cy="34.2" r="1.3" fill={ink}/>
        : face === "yum" ? <ellipse cx="24" cy="34.4" rx="2.6" ry="2" fill={ink}/>
          : <path d={happy ? "M20.5 33 q3.5 3.6 7 0" : "M21.5 33.4 q2.5 2 5 0"} fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round"/>}
      {face === "yum" && <g fill="var(--color-tonic)" opacity=".4"><circle cx="12.5" cy="33" r="4"/><circle cx="35.5" cy="33" r="4"/></g>}
      {face === "point" && <circle cx="42.5" cy="33" r="4.5" fill={ink}/>}
      {face === "clap" && <g fill={ink}><circle className="pp-clap-left" cx="19.5" cy="44" r="4"/><circle className="pp-clap-right" cx="28.5" cy="44" r="4"/></g>}
    </g>
  </svg>;
}

export default Penta;
