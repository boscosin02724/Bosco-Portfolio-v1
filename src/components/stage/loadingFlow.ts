// The same points ride the ribbons and then separate into free particles.
export function loadingFlow(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext("2d");
  if(!ctx) return;
  const particles=Array.from({length:innerWidth<600?1350:3200},(_,i)=>({
    side:i%2?1:-1, u:Math.random(), lane:Math.random()*2-1,
    dust:(Math.random()-.5)**3*(i%4? .55:4),
    radius:.45+Math.random()**3*1.65,
    dx:Math.random()*.95, dy:(Math.random()-.5)*1.55,
    lag:Math.random()*.23, phase:Math.random()*6.28
  }));
  return (time:number,exit:number)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,1.5);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.translate(w/2,h/2);
    const r=Math.max(70,Math.min(120,Math.min(w,h)*.135));
    const length=w*.5-r*.84,amp=Math.min(h*.18,r*1.28);
    for(const side of [-1,1]){
      const wave=(u:number,lane:number)=>{
        const a=6.8*u-time*1.55+side*.65;
        return amp*(.53*Math.sin(a+lane*.83)+.28*Math.sin(a*1.64+time+lane)+lane*.29)*(.36+u);
      };
      const ink=ctx.createLinearGradient(0,0,side*w/2,0);
      ink.addColorStop(0,"#ccffff");ink.addColorStop(.5,side>0?"#7ff8df":"#87c5ff");ink.addColorStop(1,"#488fa800");
      ctx.strokeStyle=ctx.fillStyle=ink;
      ctx.lineWidth=.7;
      ctx.globalAlpha=.32*Math.max(0,1-exit*2.7);
      for(let j=-10;j<=10;j++){
        ctx.beginPath();
        for(let i=0;i<=100;i++)ctx.lineTo(side*(r*.84+length*i/100),wave(i/100,j/10));
        ctx.stroke();
      }
      for(const p of particles){
        if(p.side!==side)continue;
        const u=(p.u+time*.115)%1;
        const t=Math.max(0,(exit-p.lag)/(1-p.lag));
        const spread=t*t*(2-t);
        const x=side*(r*.84+length*u+w*p.dx*spread*.6);
        const y=wave(u,p.lane)+amp*p.dust+h*p.dy*spread;
        ctx.globalAlpha=Math.min(1,u*14, (1-u)*6)*(.65+.32*Math.sin(time*3+p.phase))*(1-t*t);
        ctx.fillRect(x,y,p.radius,p.radius);
      }
    }
  };
}
