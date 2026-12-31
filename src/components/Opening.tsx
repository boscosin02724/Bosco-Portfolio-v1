import { profiles } from "./stage/facets";

const logo=profiles.map(loop=>"M"+loop.map(point=>point.join(",")).join("L")+"Z").join("");

export function Opening({loading}:{loading:boolean}) {
  return <div className="opening-readout" role="progressbar" aria-label="Loading showreel"
    aria-hidden={!loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
    <svg className="load-orbit" viewBox="-120 -120 240 240" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="load-light" x2="1" y2="1">
          <stop stopColor="#829ffe"/><stop offset=".48" stopColor="#e1ffff"/><stop offset="1" stopColor="#62daca"/>
        </linearGradient>
        <path id="load-wave" d="M-210 0 C-160 -86 -121 64 -65 -4 S42 -43 80 -9 S163 48 210 -20"/>
        <linearGradient id="load-mist">
          <stop stopColor="#90bfff" stopOpacity="0"/><stop offset=".2" stopColor="#8ceaff"/>
          <stop offset=".8" stopColor="#76edd7"/><stop offset="1" stopColor="#76edd7" stopOpacity="0"/>
        </linearGradient>
      </defs>
      <g className="load-waves" stroke="url(#load-mist)" strokeWidth=".8">
        {Array.from({length:16},(_,i)=><use key={i} href="#load-wave" transform={`rotate(${i*1.55-20}) translate(0 ${(i-8)*4})`}/>)}
      </g>
      <circle r="111" fill="#03090e" stroke="#31525a"/>
      <g className="load-etch" stroke="url(#load-light)" strokeWidth="1.4" strokeLinecap="round">
        {Array.from({length:72},(_,i)=><path key={i} transform={`rotate(${i*5})`}
          d={`M0 -99 Q-2 -94 -5 -91 M-8 -87 Q-11 -84 -13 -79 M-15 -75 q-2 3 -2 ${5+4*Math.sin(i*Math.PI/9)}`}/>)}
      </g>
      <circle className="load-track" r="111" stroke="url(#load-light)" strokeWidth="1.6" transform="rotate(-90)" pathLength="1"/>
    </svg>
    <svg className="load-mark" viewBox="0 0 480 480" aria-hidden="true">
      <defs><clipPath id="bs-profile"><path d={logo}/></clipPath></defs>
      <path d={logo} fill="#343d40"/>
      <g clipPath="url(#bs-profile)">
        <rect className="load-fill" width="480" height="480" fill="currentColor"/>
      </g>
    </svg>
    <div className="load-percent"><span>00</span>%</div>
  </div>;
}
