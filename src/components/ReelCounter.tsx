import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// Eight horizontal slices per digit. Each slice has two movable ends,
// allowing a continuous bar to split into two sides and close again.
const digits = [
  "25555552", "26222227", "25112247", "71121116", "55557111",
  "74461116", "24465552", "71112222", "25525552", "25531112",
];
const spans: Record<string, number[]> = {
  // x and width for each half in a 30-unit grid
  "0":[15,0,15,0], "1":[21,4.5,25.5,4.5], "2":[10.5,4.5,15,4.5],
  "3":[10.5,9.75,20.25,9.75], "4":[0,4.5,4.5,4.5],
  "5":[0,9,21,9], "6":[0,9.75,9.75,9.75], "7":[0,15,15,15],
};

export function useReelProgress(progress:number, active:boolean, finish:()=>void) {
  const reduced = useReducedMotion();
  const [value,setValue] = useState(0);
  const latest = useRef(progress);
  useEffect(()=>{latest.current=progress},[progress]);
  useEffect(()=>{
    if(!active || reduced) {
      setValue(0);
      return;
    }
    const start=performance.now();
    let timer=0;
    function step(){
      // Let each shape resolve before changing it. Never outrun the download.
      const t=Math.min(1,(performance.now()-start)/2160);
      const next=Math.min(latest.current,Math.round(50-50*Math.cos(Math.PI*t)));
      setValue(next);
      timer=window.setTimeout(next===100 ? finish : step,next===100 ? 540 : 360);
    }
    step();
    return ()=>clearTimeout(timer);
  },[finish,active,reduced]);
  return reduced ? progress : value;
}

export function ReelCounter({value}:{value:number}) {
  const text=String(value).padStart(2,"0").padStart(3," ");
  return <div role="progressbar" aria-label="Loading showreel" aria-valuenow={value}>
    <svg viewBox="0 0 120 48" fill="currentColor" aria-hidden="true">
      <g style={{transform:`translateX(${value===100?0:-17}px)`}}>
        {Array.from(text,(digit,i)=>
          <g key={i} transform={`translate(${i*34} 0)`}>
            {Array.from(digit===" "?"00000000":digits[Number(digit)],(slice,row)=>{
              const [x,w,right,rw]=spans[slice];
              const delay=(7-row)*12+i*10;
              return <g key={row} transform={`translate(0 ${row*6})`}>
                {[[x,w],[right,rw]].map(([left,width],j)=>
                  <rect key={j} width="1" height="5.25" shapeRendering="crispEdges" style={{
                    transform:`translateX(${left}px) scaleX(${width})`,
                    transitionDelay:delay+"ms"
                  }}/>)}
              </g>;
            })}
          </g>
        )}
        <path transform="translate(103 0)" d="M0 0h5v5H0zM12 12h5v5h-5zM13 0h4L4 17H0z"/>
      </g>
    </svg>
    <span className="counter-static">{value}%</span>
  </div>;
}
