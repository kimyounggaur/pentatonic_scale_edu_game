export function Star({ size=44, filled, on, className="" }: {size?:number;filled?:boolean;on?:boolean;className?:string}) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" className={`pp-star ${(filled ?? on) ? "pp-star--filled" : ""} ${className}`}>
    <path d="M12 2.6 l2.9 6 l6.5 .9 l-4.7 4.6 l1.1 6.5 l-5.8 -3.1 l-5.8 3.1 l1.1 -6.5 l-4.7 -4.6 l6.5 -.9 z" strokeLinejoin="round"/>
  </svg>;
}

export default Star;
