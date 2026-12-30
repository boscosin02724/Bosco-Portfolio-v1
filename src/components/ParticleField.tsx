import { useEffect, useRef } from "react";

// Project a folded sheet of points. The same field sits low in the opening
// and crosses the upper part of the index behind the type.
export function ParticleField({ opening=false }: { opening?:boolean }) {
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current!;
    const ctx=canvas.getContext("2d");
    if(!ctx) return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let w=0,h=0,frame=0,last=-100,px=-1,py=-1,x=-1,y=-1;
    let seed=9421;
    const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    const stars=Array.from({length:680},()=>[random(),random(),random()]);
    const strands=Array.from({length:100},(_,i)=>({
      v:i/100,offset:random(),energy:.22+.78*random()**3,
      spread:random()**5,phase:random()*6.28
    }));
    const noise=Float32Array.from({length:8192},()=>random()-.5);
    const move=(e:PointerEvent)=>{
      if(px<0){x=e.clientX;y=e.clientY}
      px=e.clientX;py=e.clientY;
    };
    const leave=()=>{px=py=-1};
    function paint(now:number){
      if(!ctx || !w || !h) return;
      const t=reduced.matches ? 0 : now*.00035;
      x+=(px-x)*.13;y+=(py-y)*.13;
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle="#cbe5ff";
      for(const [a,b,c] of stars){
        ctx.globalAlpha=.12+.52*c*c*(.6+.4*Math.sin(t*3+100*b));
        ctx.fillRect(a*w,b*h,c+.45,c+.45);
      }
      const gradient=ctx.createLinearGradient(0,0,w,0);
      ["#8498ff","#b0e0ff","#75f0e0","#a9beff","#c3acff"].forEach((c,i)=>gradient.addColorStop(i/4,c));
      ctx.fillStyle=gradient;
      const count=Math.min(470,Math.ceil(w/3.1));
      const amp=Math.min(h*.19,w*.14);
      for(const {v,offset,energy,spread,phase} of strands){
        const a=t*.63+v*2;
        const drift=offset+t*(.38+v*.25);
        for(let j=0;j<count;j++){
          const k=(j+Math.floor(offset*6000))&4095;
          const u=((j+drift+.5*noise[k]+count)%count)/count;
          const s=u*7.6+a;
          const wave=.58*Math.sin(s)+.33*Math.cos(1.6*s-3*v+t*.36)+
            (v-.5)*(.82+.8*Math.cos(s+.4))+.11*Math.sin(u*19+phase+t)*spread;
          const cx=u*w;
          const cy=h*(opening ? .88 : .39)+amp*(wave+noise[k+4096]*(.035+spread*1.4));
          const dx=cx-x,dy=cy-y;
          const touch=px<0?0:Math.max(0,1-(dx*dx+dy*dy)/24000)**2;
          const size=.55+.9*(noise[k]+.5)+touch;
          ctx.globalAlpha=Math.min(1,(energy*.78+touch*.62)*(.69+.31*Math.sin(phase+t*2+j))*(opening?1:Math.min(1,.12+u*1.2)));
          ctx.fillRect(cx+dx*touch*.32,cy+dy*touch*.4,size,size);
        }
      }
    }
    function loop(now:number){
      if(now-last>=32){paint(now);last=now}
      frame=requestAnimationFrame(loop);
    }
    function resize(){
      cancelAnimationFrame(frame);
      const dpr=Math.min(2,devicePixelRatio);
      w=canvas.clientWidth;h=canvas.clientHeight;
      canvas.width=w*dpr;canvas.height=h*dpr;
      ctx!.setTransform(dpr,0,0,dpr,0,0);
      paint(performance.now());
      if(!reduced.matches) frame=requestAnimationFrame(loop);
    }
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    if(!opening) {
      window.addEventListener("pointermove",move);
      document.addEventListener("pointerleave",leave);
    }
    reduced.addEventListener("change",resize);
    return ()=>{
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove",move);
      document.removeEventListener("pointerleave",leave);
      reduced.removeEventListener("change",resize);
    };
  },[opening]);
  return <canvas className="particle-field" ref={ref} aria-hidden="true"/>;
}
