import { useEffect, useRef } from "react";

// Bake a pair of drifting veils at the display size. Only their transforms
// and opacity change during playback, including while scrolling the grid.
function scatter(canvas: HTMLCanvasElement, layer: number) {
  const ctx=canvas.getContext("2d");
  if(!ctx) return;
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if(!w || !h) return;
  const ratio=Math.min(devicePixelRatio,1.75,2200/w);
  canvas.width=Math.round(w*ratio);
  canvas.height=Math.round(h*ratio);
  ctx.scale(ratio,ratio);
  let seed=783+layer;
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const noise=()=>random()+random()+random()-1.5;
  const colors=["#a2ded7","#d3f1cd","#fff2c3","#ffd7b0"];
  const count=Math.min(18200,w*13);
  for(let i=0;i<count;i++){
    const u=random(), t=random(), mist=random()**4;
    // Fold fine streams of dust into the light from the right wall.
    const crest=.74-.59*u+.1*Math.sin(u*9+layer*.39);
    const fold=Math.cos(9*u+2*t+layer*.24);
    const v=crest+.14*(t-.5)*(1.2+fold)+.045*Math.sin(14*u+t*5)
      +(.018+.42*mist)*noise();
    const x=u*w, y=v*h;
    const r=.55+random()**4*(layer ? 1.48 : 1.05);
    ctx.fillStyle=colors[Math.floor(1.4*u+random()*2.55)];
    ctx.globalAlpha=(.17+.82*random()**3)*(.1+.9*u)*(1-.63*mist);
    ctx.fillRect(x,y,r,r);
  }
  for(let i=0;i<w*.57;i++){
    const x=random()*w, y=random()*h, a=random()**3;
    const r=.6+a*1.3;
    ctx.fillStyle=colors[i%4];
    ctx.globalAlpha=.12+.55*a;
    if(a>.91 && i%3===0){
      ctx.fillRect(x-3,y-.4,6,.8);
      ctx.fillRect(x-.4,y-3,.8,6);
    }else ctx.fillRect(x,y,r,r);
    if(a>.96){
      const glow=ctx.createRadialGradient(x,y,0,x,y,9);
      glow.addColorStop(0,"#faffd158");
      glow.addColorStop(1,"#faffd100");
      ctx.fillStyle=glow;
      ctx.fillRect(x-9,y-9,18,18);
    }
  }
}

export function IndexAtmosphere(){
  const current=useRef<HTMLCanvasElement>(null);
  const sky=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=sky.current!;
    const stop=gather(current.current!);
    const tile=document.createElement("canvas");
    tile.width=tile.height=160;
    const ctx=tile.getContext("2d");
    if(ctx){
      const grain=ctx.createImageData(160,160);
      for(let i=0;i<grain.data.length;i+=4){
        grain.data.fill(Math.random()>.5 ? 255 : 0,i,i+3);
        grain.data[i+3]=Math.random()*16;
      }
      ctx.putImageData(grain,0,0);
      root.style.setProperty("--grain","url("+tile.toDataURL()+")");
    }
    const layers=root.querySelectorAll("canvas");
    const observer=new ResizeObserver(()=>layers.forEach(scatter));
    observer.observe(layers[0]);
    return ()=>{stop?.();observer.disconnect()};
  },[]);
  return <><div ref={sky} className="index-sky" aria-hidden="true"><canvas/><canvas/></div><canvas ref={current} className="index-current" aria-hidden="true"/></>;
}

// Gather light from across the previous scene into the same crest as the
// permanent dust layers. Retire this canvas as soon as the fold settles.
function gather(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext("2d");
  if(!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio,1.5);
  canvas.width=w*ratio;canvas.height=h*ratio;
  ctx.scale(ratio,ratio);
  const points=Array.from({length:Math.min(3600,w*3)},()=>{
    const u=Math.random(),v=Math.random(),depth=Math.random();
    const target=.74-.59*u+.1*Math.sin(u*9)+.045*Math.sin(14*u+v*5)+.17*(v-.5);
    return {x:Math.random(),y:Math.random(),u:u*1.1-.05,v:target*.6-.03,depth};
  });
  let frame=0;
  const start=performance.now();
  function draw(now:number){
    const t=Math.min(1,Math.max(0,(now-start)/990));
    if(t===1){canvas.width=0;return}
    const f=t*t*(3-2*t), wave=Math.sin(Math.PI*f);
    ctx!.clearRect(0,0,w,h);
    ctx!.globalCompositeOperation="lighter";
    ctx!.fillStyle="#d7f7eb";
    for(const p of points){
      const x=(p.x+(p.u-p.x)*f+.16*wave*(p.depth-.5))*w;
      const y=(p.y+(p.v-p.y)*f+wave*.12*Math.sin(7*x/w+3*f))*h;
      const size=.7+1.4*p.depth**4;
      ctx!.globalAlpha=wave*(.19+.64*p.depth);
      ctx!.fillRect(x,y,size,size);
    }
    frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
  return ()=>cancelAnimationFrame(frame);
}
