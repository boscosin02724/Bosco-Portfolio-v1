import { Globe } from "lucide-react";
import { ParticleField } from "./ParticleField";
import { outline } from "./stage/facets";

const logo="M"+outline.map(point=>point.join(",")).join("L")+"Z";

export function Opening({loading}:{loading:boolean}) {
  return <div className="opening-readout" role="progressbar" aria-label="Loading showreel"
    aria-hidden={!loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
    <div className="load-percent"><span>00</span>%</div>
    {loading && <ParticleField opening/>}
    <div className="load-guides"><i/><i/><i/><i/></div>
    <div className="load-target">
      <svg viewBox="-240 -240 960 960" fill="none" aria-hidden="true">
        <defs>
          <pattern id="bs-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="11" cy="11" r="5.4" fill="#c0faff"/>
          </pattern>
          <pattern id="bs-bars" width="25" height="25" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="9" height="25" fill="#a5fff2"/>
          </pattern>
          <clipPath id="bs-profile"><path d={logo}/></clipPath>
        </defs>
        <circle cx="240" cy="240" r="421" stroke="#95eaff" opacity=".24" strokeWidth="3"/>
        <circle cx="240" cy="240" r="453" stroke="#b4e6ff" opacity=".55" pathLength="100" strokeDasharray=".09 .91" strokeWidth="13"/>
        <circle className="load-arc" cx="240" cy="240" r="421" stroke="#9ef6ff" strokeWidth="6"
          transform="rotate(-90 240 240)" pathLength="1" strokeDasharray="1"/>
        <path d={logo} fill="url(#bs-dots)" />
        <g clipPath="url(#bs-profile)">
          <rect className="load-hatch" width="480" height="526" fill="url(#bs-bars)"/>
          <rect className="load-fill" width="480" height="480" fill="#edfaff"/>
          <rect className="load-scan" width="480" height="13" fill="#fff"/>
        </g>
        <path className="load-outline" d={logo} stroke="white" strokeWidth="5" pathLength="1" strokeDasharray="1"/>
      </svg>
      <div className="load-track"><div/></div>
    </div>
    <div className="load-label">BOSCO SIN　 /　 PORTFOLIO</div>
    <div className="load-pixels"/>
    <Globe className="load-globe" size={30} strokeWidth={1}/>
  </div>
}
