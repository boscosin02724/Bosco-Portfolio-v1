import { useLayoutEffect, useRef, type RefObject } from "react";
import { createSurface, type Shader } from "./stage/gpu";
import { createTextures } from "./stage/textures";
import screen from "./stage/screen.vert?raw";
import room from "./stage/orbitRoom.frag?raw";
import vertex from "./stage/orbit.vert?raw";
import fragment from "./stage/orbit.frag?raw";
import orbit from "../media/works-orbit.png";

function setup(canvas:HTMLCanvasElement){
  // The project-opening transition copies the last frame from this canvas.
  const gl=canvas.getContext("webgl2",{antialias:false,depth:false,preserveDrawingBuffer:true,alpha:false});
  if(!gl)return;
  const gpu=createSurface(gl);
  const stars=gpu.program(vertex,fragment);
  const decks=gpu.program(screen,room);
  stars.check();
  decks.check();
  const textures=createTextures(gpu,()=>{});
  const atlas=textures.image(orbit,true);
  let mapped=0;
  return {
    paint(time:number,travel:number,x:number,y:number,reduced:boolean){
      const ratio=Math.min(devicePixelRatio,1.75,2200/innerWidth);
      const width=Math.round(innerWidth*ratio),height=Math.round(innerHeight*ratio);
      if(canvas.width!==width||canvas.height!==height){
        canvas.width=width;canvas.height=height;
        gl.viewport(0,0,width,height);
      }
      const use=(shader:Shader)=>{
        shader.use();
        shader.set("aspect",width/height);
        shader.set("time",time);
        shader.set("travel",travel);
        shader.pair("eye",x,y);
      };
      gl.disable(gl.BLEND);
      use(decks);
      if(atlas.ready)mapped=reduced?1:Math.min(1,mapped+.055);
      decks.sample("atlas",0,atlas.texture);
      decks.set("mapped",mapped);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      use(stars);
      stars.set("density",Math.sqrt(width*height/1050000));
      stars.set("pass",0);
      gl.drawArrays(gl.POINTS,0,342000);
      if(travel<.98){
        stars.set("pass",1);
        gl.drawArrays(gl.POINTS,0,93000);
      }
      stars.set("pass",2);
      gl.drawArrays(gl.POINTS,0,12500);
    },
    loaded:()=>atlas.ready,
    dispose(){textures.dispose();gpu.dispose()}
  };
}

function ease(start:number,end:number,value:number){
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
}

type Flight = {
  restored:boolean;
  reversing:RefObject<boolean | null>;
  finish:()=>void;
  moveGlass:(amount:number,opaque:boolean)=>void;
};

export function IndexAtmosphere({restored,reversing,finish,moveGlass}:Flight){
  const sky=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>{
    const canvas=sky.current!;
    const modal=canvas.closest("dialog")!;
    const content=modal.querySelector<HTMLElement>(".panel-inner")!;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene:ReturnType<typeof setup>;
    try {scene=setup(canvas)} catch(error){console.warn("Using static Works background",error)}
    if(!scene)canvas.parentElement!.style.background="center / cover url("+orbit+")";
    let x=0,y=0,tx=0,ty=0,frame=0,last=-100;
    const move=(e:PointerEvent)=>{
      tx=(e.clientX/innerWidth-.5)*.12;
      ty=(.5-e.clientY/innerHeight)*.065;
    };
    const start=performance.now();
    const handoff=1450;
    const duration=3050;
    let playhead=(reduced || restored)?duration:0,previous=start,old=-1;
    reversing.current=reduced?null:false;
    // One reversible clock, including the handoff to the live home renderer.
    const draw=(now:number)=>{
      const back=reversing.current;
      // A slow first texture upload should never skip the departure.
      const elapsed=Math.min(64,Math.max(0,now-previous));
      previous=now;
      playhead=back ? (reduced?0:Math.max(0,playhead-elapsed*1.16)) : Math.min(duration,playhead+elapsed);
      if(playhead!==old){
        const skyLight=ease(735,handoff,playhead);
        const grid=ease(2540,duration,playhead);
        modal.style.setProperty("--sky-light",String(skyLight));
        modal.style.setProperty("--grid-light",String(grid));
        modal.toggleAttribute("data-landed",grid===1);
        content.inert=grid<.9;
        content.style.visibility=grid===0?"hidden":"visible";
        moveGlass(Math.min(1,playhead/handoff),skyLight===1);
        old=playhead;
      }
      if(back && playhead===0){finish();return}
      if(scene && playhead>=670 && (reduced || playhead<duration || now-last>=30)){
        last=now;
        x+=(tx-x)*.07;y+=(ty-y)*.07;
        scene.paint(reduced?0:(now-start)*.001,ease(1290,2610,playhead),x,y,reduced);
      }
      if(!reduced || (scene && !scene.loaded() && now-start<5000))frame=requestAnimationFrame(draw);
    };
    const resize=()=>{
      if(reduced && scene)scene.paint(0,1,0,0,true);
    };
    draw(start);
    if(reduced)window.addEventListener("resize",resize);
    if(!reduced)window.addEventListener("pointermove",move);
    return ()=>{
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove",move);
      window.removeEventListener("resize",resize);
      scene?.dispose();
      moveGlass(0,false);
    };
  },[restored,reversing,finish,moveGlass]);
  return <div className="index-sky" aria-hidden="true"><canvas ref={sky}/></div>;
}
