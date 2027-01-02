import { useLayoutEffect, useRef } from "react";
import { collection } from "./catalog";

export function caseHue(path:string) {
  return collection.find(item=>path.endsWith("/"+item.slug))?.accent || "140 154 225";
}

// Layer distant, oblique banks of haze underneath a sharp star field.
// The texture is static. Only its position and the local light follow input.
function night(canvas:HTMLCanvasElement,path:string) {
  const c=canvas.getContext("2d");
  if(!c)return;
  const rgb=caseHue(path).split(" ").map(Number);
  let seed=rgb[0]*137+rgb[2];
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const map=document.createElement("canvas");
  map.width=400;map.height=300;
  const m=map.getContext("2d")!;
  const tiles=document.createElement("canvas");
  tiles.width=128;tiles.height=128;
  const noise=tiles.getContext("2d")!;
  const values=noise.createImageData(128,128);
  for(let i=0;i<values.data.length;i+=4){
    values.data[i]=Math.floor(random()*256);
    values.data[i+3]=255;
  }
  noise.putImageData(values,0,0);
  for(let i=0;i<6;i++){
    m.globalAlpha=1/(1+i*1.8);
    m.drawImage(tiles,4,4,4*2**i,3*2**i,0,0,400,300);
  }
  const pixels=m.getImageData(0,0,400,300);
  for(let j=0;j<300;j++)for(let i=0;i<400;i++){
    const n=(j*400+i)*4,x=i/400,y=j/300;
    const haze=pixels.data[n]/255-.5;
    const band=y+.38*x-.61+.24*haze+.04*Math.sin(6*x);
    const glow=Math.exp(-19*band*band)*(.16+.28*haze);
    const sky=Math.exp(-6*((x-.75)**2+(y-.24)**2));
    for(let k=0;k<3;k++)pixels.data[n+k]=[4,6,12][k]+rgb[k]*glow+[7,14,31][k]*sky*(1+haze)+random();
    pixels.data[n+3]=255;
  }
  m.putImageData(pixels,0,0);
  c.drawImage(map,0,0,canvas.width,canvas.height);
  c.fillStyle="white";
  for(let i=0;i<2800;i++){
    const x=random()*canvas.width,y=random()*canvas.height;
    c.globalAlpha=.07+.53*random()**5;
    c.beginPath();c.arc(x,y,.35+random()**9*1.22,0,Math.PI*2);c.fill();
  }
}

export function CaseLight({path}:{path:string}) {
  const ref=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    const canvas=ref.current!,layer=canvas.closest<HTMLElement>(".detail-layer, .info-about, .opening-readout")!;
    if(navigator.maxTouchPoints && canvas.closest(".opening-readout")){
      canvas.width=900;
      canvas.height=675;
    }
    night(canvas,path);
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    let x=.5,y=.5,tx=x,ty=y,raf=0;
    function drift(){
      x+=(tx-x)*.125;y+=(ty-y)*.125;
      layer.style.setProperty("--light-x",x*100+"%");
      layer.style.setProperty("--light-y",y*100+"%");
      canvas.style.translate=(.5-x)*25+"px "+(.5-y)*18+"px";
      raf=Math.abs(x-tx)+Math.abs(y-ty)>.0005 ? requestAnimationFrame(drift) : 0;
    }
    function move(e?:PointerEvent){
      tx=e?e.clientX/innerWidth:.5;ty=e?e.clientY/innerHeight:.5;
      if(!raf)raf=requestAnimationFrame(drift);
    }
    layer.addEventListener("pointermove",move);
    const reset=()=>move();
    layer.addEventListener("pointerleave",reset);
    return ()=>{
      cancelAnimationFrame(raf);
      layer.removeEventListener("pointermove",move);
      layer.removeEventListener("pointerleave",reset);
    };
  },[path]);
  return <div className="case-light" aria-hidden="true"><canvas ref={ref} width={1800} height={1350}/></div>;
}
