import { liteMode } from "./stage/device";
import { CaseLight, caseHue } from "./CaseLight";
import { type CSSProperties, memo, useEffect, useState } from "react";
import { Flower2, MountainSnow } from "lucide-react";

const sky = "/projects/bosideng-50th-anniversary-exhibition";
const modes = ["AUTO", "P", "A", "S", "M", "C1", "C2", "C3", Flower2, MountainSnow];
const Dial = memo(function Dial(){
  return <div className="mode-dial" aria-hidden="true">
    <svg className="camera-wheel" viewBox="-210 -210 420 420" fill="none" stroke="currentColor">
      <path d="M0 -194v32" strokeWidth="4"/>
      <g className="dial-ticks">
        {Array.from({length:37},(_,i)=>i!==18 && <path key={i} transform={`rotate(${i*5-90})`}
          strokeWidth="3" d="M0 -189v12"/>)}
      </g>
      <g className="dial-modes">
        {modes.map((Mode,i)=><g key={i} transform={`rotate(${(i<8 ? i : i-10)*21+8}) translate(0 -136)`}>
          {i===0 && <rect x="-17" y="-31" width="34" height="62" rx="17" strokeWidth="3"/>}
          {i>0 && i<5 && <circle r="18" fill="white"/>}
          {typeof Mode==="string" ?
            <text transform="rotate(90)" textAnchor="middle" y=".34em" stroke="none" fill={i>0 && i<5 ? "black" : "white"}
              fontSize={i===0 ? 19 : 24} fontWeight="600">{Mode}</text> :
            <Mode x="-18" y="-18" width="36" height="36" strokeWidth="1.8"/>}
        </g>)}
      </g>
    </svg>
    <div className="progress-orbit">
      <div className="dial-needle load-percent"><div><span>00</span>%</div></div>
    </div>
    <div className="clock-stack">
      <svg className="clock-numbers" viewBox="-100 -100 200 200">
        {Array.from({length:12},(_,i)=><text key={i} transform={`rotate(${i*30}) translate(0 -85)`}
          textAnchor="middle" y=".34em" fill="white" fontSize="18">{i+1}</text>)}
      </svg>
      <svg className="clock-indices" viewBox="-100 -100 200 200">
        {Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${i*30})`} d="M0 -94v12" strokeWidth="2" stroke="white"/>)}
      </svg>
      <svg className="clock-minutes" viewBox="-100 -100 200 200">
        {Array.from({length:60},(_,i)=><path key={i} transform={`rotate(${i*6})`} d="M0 -95v9" strokeWidth="2.7" stroke="white"/>)}
      </svg>
      <svg className="clock-rim" viewBox="-110 -110 220 220" fill="none" stroke="currentColor">
        <circle r="99" className="orbit-line" pathLength="100" transform="rotate(180)" strokeWidth="1.45"/>
        <circle r="99" pathLength="100" strokeWidth="1.6" strokeDasharray="100" className="dial-fill" transform="rotate(-90)"/>
        <g className="dial-needle"><circle cy="-99" r="4.1" fill="white"/></g>
      </svg>
    </div>
  </div>;
});

export function Opening({loading,failed}:{loading:boolean;failed:boolean}) {
  const [slow,setSlow]=useState(false);
  useEffect(()=>{
    if(!loading){setSlow(false);return;}
    const timer=window.setTimeout(()=>setSlow(true),30000);
    return ()=>clearTimeout(timer);
  },[loading]);
  return <>
    <div className="opening-readout" style={{"--hue":caseHue(sky)} as CSSProperties} role="progressbar" aria-label="Loading portfolio"
      aria-hidden={!loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      {loading && <CaseLight path={sky}/>}
      <Dial/>
    </div>
    {loading && (failed || slow) && <button className="opening-retry" onClick={()=>{
      if(liteMode) return location.reload();
      const url=new URL(location.href);
      url.searchParams.set("lite","1");
      location.replace(url.href);
    }}>{liteMode ? "Retry loading" : "Open lightweight version"}</button>}
  </>;
}
