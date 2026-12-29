// Travel through the actual projected title, keeping the gallery's perspective,
// video frame and lighting until the smaller inner print comes into focus.
export function projectTransition(root: HTMLElement, layer: HTMLElement,
  origin: HTMLElement | undefined, closing: boolean, duration: number) {
  const rail=root.querySelector<HTMLElement>("#work")!;
  const card=origin?.getBoundingClientRect();
  const x=card?.width ? card.left+card.width/2 : innerWidth/2;
  const y=card?.height ? card.top+card.height/2 : innerHeight*.45;
  const animations:Animation[]=[];
  function animate(el:Element,frames:Keyframe[]) {
    const a=el.animate(frames,{duration,fill:"both",direction:closing?"reverse":"normal"});
    animations.push(a);
    return a;
  }
  root.classList.add("in-flight");
  layer.classList.add("morphing");
  const scene=rail.querySelector(rail.hasAttribute("data-webgl")?".scene":".exhibit-stage");
  const print=layer.querySelector(".case-hero");
  const hero=print?.querySelector(":scope > :is(img,video)");
  const thumb=origin?.querySelector("video");
  if(closing && thumb && hero instanceof HTMLVideoElement && thumb.src===hero.src && thumb.readyState)
    thumb.currentTime=hero.currentTime;
  const ease="cubic-bezier(.17,.76,.2,1)";
  const flight=animate(layer,[{opacity:0,offset:0},{opacity:0,offset:.29},{opacity:1,offset:.59},{opacity:1}]);
  // Expand a soft opening through the centre before the bright type reaches
  // the frame edges. The last fully opaque stop covers even wide displays.
  if(duration && "registerProperty" in CSS){
    const lens=(r:number,offset:number)=>({offset,"--iris":r+"%"});
    animate(layer,[lens(-34,0),lens(-34,.28),lens(12,.40),lens(101,.64),lens(101,1)]);
  }
  const stage=scene instanceof HTMLCanvasElement ? scene : null;
  if(scene && !stage){
    const zoom=(scale:number,offset:number)=>({offset,transformOrigin:x+"px "+y+"px",
      transform:"translateY("+((innerHeight/2-y)*Math.min(1,(scale-1)*.5))+"px) scale("+scale+")"});
    animate(scene,[zoom(1,0),zoom(1.08,.115),zoom(1.43,.212),zoom(2.28,.306),zoom(4.3,.413),zoom(8,.56),zoom(8,1)]);
  }
  rail.querySelectorAll(".exhibit-caption,.view-piece,.playback-tools,.category-tools,.folio-nav")
    .forEach(node=>animate(node,[{opacity:1},{opacity:0,offset:.18},{opacity:0}]));
  if(print)animate(print,[
    {scale:".28",opacity:0},{scale:".28",opacity:0,offset:.39,easing:"cubic-bezier(.25,.45,.26,1)"},
    {scale:".91",opacity:1,offset:.68,easing:"cubic-bezier(.2,.7,.27,1)"},
    {scale:"1",opacity:1}
  ]);
  const strip=root.querySelector(".project-strip");
  const labels=Array.from(layer.querySelectorAll(".case-hero-copy, .folio-nav"));
  if(strip)animate(strip,[{opacity:0},{opacity:0,offset:.63},{opacity:1}]);
  labels.forEach((node,i)=>animate(node,[{opacity:0,translate:"0 18px"},{opacity:0,translate:"0 18px",offset:.62+.033*i,easing:ease},
    {opacity:1,translate:"0 0",offset:.94+.033*i},{opacity:1,translate:"0 0"}]));

  // Project successive depths of the same curved dust field. Reading the
  // animation clock keeps trails aligned even on a mid-flight browser Back.
  const dust=document.createElement("canvas");
  dust.className="flight-dust";
  dust.setAttribute("aria-hidden","true");
  const ctx=dust.getContext("2d");
  let raf=0;
  if(duration && ctx){
    root.append(dust);
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.5);
    dust.width=w*dpr;dust.height=h*dpr;ctx.scale(dpr,dpr);
    const accent=getComputedStyle(layer).getPropertyValue("--hue").trim();
    const garden=["","151 174 255","173 242 199","255 228 138"][Number(rail.dataset.section)] || accent;
    const stars=Array.from({length:1050},(_,i)=>({
      angle:i*2.39996,r:.043+.77*Math.random(),depth:Math.random()*1.72,size:.25+Math.random()**5*1.75
    }));
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,"transparent");
    glow.addColorStop(.58,"rgb("+accent+" / .14)");
    glow.addColorStop(.77,"rgb("+garden+" / .35)");
    glow.addColorStop(1,"transparent");
    let last=-1;
    function draw(c:CanvasRenderingContext2D){
      const t=Math.min(1,Math.max(0,Number(flight.currentTime)/duration));
      // Web Animations reports the timeline before applying direction.
      const progress=closing ? 1-t : t;
      const d=Math.min(1,progress/.56);
      const dolly=.89*d*d*(2-d);
      if(dolly!==last){
        stage?.dispatchEvent(new CustomEvent("project-dolly",{detail:dolly}));
        last=dolly;
      }
      c.clearRect(0,0,w,h);
      const speed=Math.sin(Math.PI*Math.min(1,progress/.84))**2;
      const z=2.18*(progress-Math.sin(progress*Math.PI*2)/(Math.PI*2));
      const cx=x+(w/2-x)*progress,cy=y+(h/2-y)*progress;
      const span=Math.min(w,h);
      c.save();
      c.globalCompositeOperation="lighter";
      c.translate(cx,cy);
      c.save();
      const spread=span*(.12+z*.78);
      c.scale(spread*1.31,spread);
      c.globalAlpha=speed*.83;
      c.fillStyle=glow;c.fillRect(-1,-1,2,2);
      c.restore();
      c.lineCap="round";
      for(const star of stars){
        const depth=star.depth+.56-z;
        if(depth<.06)continue;
        const a=star.angle+.075*z;
        const r=star.r*span/depth;
        const u=Math.cos(a)*r,v=Math.sin(a)*r;
        if(Math.abs(u)>w*.65 || Math.abs(v)>h*.7)continue;
        const power=Math.min(.88,.64*speed*star.size/depth)*Math.min(1,(r/(span*.34))**2);
        const rgb=star.size>1.45?"232 245 255":star.depth<.94 ? garden : accent;
        const length=Math.min(1.5,.16*speed/depth);
        const bend=length*.08*Math.sin(3*a+z);
        const dx=u*length-v*bend,dy=v*length+u*bend;
        if(star.size>1.05 && length>.015){
          const trail=c.createLinearGradient(u,v,u+dx,v+dy);
          trail.addColorStop(0,"rgb("+rgb+" / 0)");
          trail.addColorStop(.78,"rgb("+rgb+")");
          trail.addColorStop(1,"white");
          c.strokeStyle=trail;
        }else c.strokeStyle="rgb("+rgb+")";
        c.beginPath();c.moveTo(u,v);
        c.quadraticCurveTo(u+dx*.5-v*bend,v+dy*.5+u*bend,u+dx,v+dy);
        if(star.size>1.05){
          c.globalAlpha=power*.095;c.lineWidth=star.size*6;c.stroke();
          c.globalAlpha=power*.21;c.lineWidth=star.size*2.4;c.stroke();
        }
        c.globalAlpha=power;c.lineWidth=star.size*.8;c.stroke();
      }
      c.restore();
      raf=requestAnimationFrame(()=>draw(c));
    }
    draw(ctx);
  }
  return {
    finished:flight.finished.catch(()=>{}),
    reverse:()=>animations.forEach(a=>a.reverse()),
    dispose:()=>{
      cancelAnimationFrame(raf);dust.remove();
      stage?.dispatchEvent(new CustomEvent("project-dolly",{detail:0}));
      animations.forEach(a=>a.cancel());
      layer.classList.remove("morphing");
      root.classList.remove("in-flight");
    }
  };
}
