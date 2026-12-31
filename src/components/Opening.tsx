import { profiles } from "./stage/facets";

const logo=profiles.map(loop=>"M"+loop.map(point=>point.join(",")).join("L")+"Z").join("");

export function Opening({loading}:{loading:boolean}) {
  return <div className="opening-readout" role="progressbar" aria-label="Loading showreel"
    aria-hidden={!loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
    <canvas className="load-flow" aria-hidden="true"/>
    <div className="load-disc">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="disc-ice" x2=".8" y2="1">
            <stop stopColor="#eefaff"/><stop offset=".5" stopColor="#aff4ef"/><stop offset="1" stopColor="#79bfdb"/>
          </linearGradient>
          <pattern id="disc-cut" patternUnits="userSpaceOnUse" width="8" height="11">
            <path d="M2 8.5 C2 6 6 5 6 2" fill="none" stroke="#063843" strokeLinecap="round" strokeWidth="1.45"/>
          </pattern>
          <radialGradient id="disc-shade">
            <stop offset=".39" stopColor="white" stopOpacity="0"/>
            <stop offset=".59" stopColor="white"/>
          </radialGradient>
          <mask id="disc-mask"><circle cx="100" cy="100" r="88" fill="url(#disc-shade)"/></mask>
        </defs>
        <circle cx="100" cy="100" r="99" fill="url(#disc-ice)"/>
        <g mask="url(#disc-mask)">
          <circle cx="100" cy="100" r="90" fill="url(#disc-cut)" opacity=".68"/>
        </g>
        <path d={logo} transform="translate(78 68) scale(.092)" fill="currentColor"/>
      </svg>
      <div className="load-percent"><span>00</span>%</div>
    </div>
  </div>;
}
