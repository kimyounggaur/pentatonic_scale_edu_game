export function Tonic({ size = 44, className = "" }: {size?:number;className?:string}) {
  const fur = "var(--color-tonic)", ink = "var(--color-bar-back)", surface = "var(--color-surface)";
  return <svg className={`pp-face pp-tonic ${className}`} viewBox="0 0 48 48" width={size} height={size} focusable="false" aria-hidden="true">
    <path d="M34 38 q12 5 10-10" stroke={fur} strokeWidth="7" fill="none" strokeLinecap="round"/>
    <path d="M41 39 l3 -3 M42.7 30 l2 -1" stroke={ink} strokeWidth="2.5" strokeLinecap="round"/>
    <circle cx="10.5" cy="12" r="7.5" fill={fur}/><circle cx="37.5" cy="12" r="7.5" fill={fur}/>
    <circle cx="10.5" cy="12" r="4" fill={surface}/><circle cx="37.5" cy="12" r="4" fill={surface}/>
    <circle cx="24" cy="27" r="18.5" fill={fur}/>
    <ellipse cx="13.5" cy="31" rx="6" ry="5" fill={surface}/><ellipse cx="34.5" cy="31" rx="6" ry="5" fill={surface}/>
    <ellipse cx="24" cy="33" rx="7" ry="5.4" fill={surface}/>
    <circle cx="17" cy="24.5" r="2" fill={ink}/><circle cx="31" cy="24.5" r="2" fill={ink}/>
    <ellipse cx="24" cy="30.4" rx="2.2" ry="1.5" fill={ink}/>
    <path d="M21.5 34.4 q2.5 1.8 5 0" stroke={ink} strokeWidth="1.4" fill="none" strokeLinecap="round"/>
  </svg>;
}

export default Tonic;
