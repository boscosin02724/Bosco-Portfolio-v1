import gather from "./gather.glsl?raw";
import type { Shader, Surface } from "./gpu";
import type { Frame } from "./renderer";
import type { createTextures } from "./textures";
import vertex from "./reel.vert?raw";
import fragment from "./reel.frag?raw";
import lens from "./lens.glsl?raw";
import pose from "./sculpture.glsl?raw";
import { createSculpture } from "./sculpture";
import passage from "./passage.vert?raw";
import glow from "./passage.frag?raw";

import quad from "./screen.vert?raw";
import air from "./conservatory.frag?raw";
import volume from "./volume.vert?raw";
import echo from "./echo.vert?raw";
import filmMap from "./film.glsl?raw";
import terrain from "./terrain.vert?raw";
import water from "./water.frag?raw";
import highland from "./highland.glsl?raw";
import silverVertex from "./silver.vert?raw";
import silverFragment from "./silver.frag?raw";
import prairie from "./prairie.vert?raw";
import meteor from "./meteor.vert?raw";
import starlight from "./meteor.frag?raw";
import meadow from "./meadow.vert?raw";
import botany from "./pollen.glsl?raw";
import pollen from "./pollen.frag?raw";

import { openingLogoSize, openingSurface } from "./loadingFlow";
import { landscape, portrait, type Sheet } from "./panes";

const lakeURL=new URL("../../media/alien-lake.png",import.meta.url).href;

const flowerURL=new URL("../../media/intro-flowers.png",import.meta.url).href;

type Route = { from: number; to: number; blend: number };

export function createReel(gpu: Surface, textures: ReturnType<typeof createTextures>,
                           space: string, room: ReturnType<Surface["target"]>, grain: WebGLTexture,
                           scene: ReturnType<Surface["target"]>) {
  const { gl } = gpu;
  const atmosphere = gpu.program(quad,air,filmMap+"\n"+highland);
  const stream = gpu.program(terrain,water,highland);
  const silver=gpu.program(silverVertex,silverFragment,highland);
  // Model centres and diameters on the reference, in source pixels.
  const stones=[
    [1300,924,46,1,0], [774,934,45,1,0],
    [2440,997,58,2,0], [2193,993,60,1,0],
    [2117,1127,67,2.8,1], [2362,1092,126,.48,2], [2530,1127,78,1.6,1],
    [880,1151,154,.16,1], [371,1161,130,0,0],
  ] as const;
  // Each triangle has three bevelled struts with six strips of two triangles.
  const vertices=[40*24*6,20*3*6*6,80*3*6*6];
  const valley = gpu.program(botany+"\n"+gather+prairie,pollen,highland);
  const returns = gpu.program(botany+"\n"+echo,pollen,filmMap);
  const dust = gpu.program(botany+"\n"+volume,pollen,filmMap);
  const grasses = gpu.program(botany+"\n"+meadow,pollen);
  const shootingStar=gpu.program(meteor,starlight,"uniform float ratio;");
  const brushTrail=Array.from({length:10},()=>[0,0,-10,0]);
  const trail=Array.from({length:24},()=>[0,0,-10,0]);
  const mirror = gpu.target();
  const ripples=Array.from({length:7},()=>[0,0,-10,0]);
  let currentRipple=0;
  const optics=pose+"\n"+lens;
  const mark=createSculpture(gpu,scene,room,grain,optics,pose);
  const glass = gpu.program(vertex,openingSurface+fragment,filmMap+"\n"+optics);
  const grains = gpu.program(passage,glow,space+"\n"+filmMap+"\n"+optics);
  // Compare two decoded frames on the GPU, using a single video decoder.
  const filmSamples=[gpu.texture(),gpu.texture()];
  let active=0, frames=0;
  let source: HTMLVideoElement | undefined;
  let frameRequest = 0, lastTime = -1, fresh = true;

  // These callbacks mark a texture dirty. The stage owns the only clock.
  function watch(video?: HTMLVideoElement) {
    if (source === video) return;
    if (source && frameRequest) source.cancelVideoFrameCallback(frameRequest);
    frameRequest=0;
    source=video;
    frames=0;
    fresh=true;
    const flag = () => {
      fresh=true;
      if (source===video && video) frameRequest=video.requestVideoFrameCallback(flag);
    };
    if (video && typeof video.requestVideoFrameCallback==="function") flag();
  }
  const backdrop: Sheet = [0,0,1,1,1,1,0,0];

  function project(frame: Frame, route: Route, bindPaths: () => number, ratio: number, axis: number,
                   configure: (p:Shader) => void, undergrowth: () => void) {
    const { time, gallery, opening, progress, reel } = frame;
    const aspect = gl.drawingBufferWidth/gl.drawingBufferHeight;
    const plates = aspect < .91 ? portrait : landscape;
    // Start all glass passes on the first scroll. Give the panes a lead
    // during the camera's slow start, returning to the regular clock at lock.
    const lead=Math.max(0,1-gallery/.135);
    const assembly=gallery+.028*(1-Math.exp(-gallery/.008))*lead*lead;
    if(gallery<1) mark.position({...frame,gallery:assembly},aspect);
    const driftX = frame.x + .112*Math.sin(time*.44);
    const driftY = frame.y + .093*Math.sin(time*.57);
    let imageRatio=16/9, image=grain;
    const entry=(frame.orbitEntry ?? 0)*Math.max(0,1-gallery/.018);
    const advance=entry;
    const dive=.086*advance*(1.24-.24*advance);
    const setup = (p: Shader) => {
      configure(p);
      p.set("opening",p===silver ? Math.max(0,opening-1.68*entry) : opening);
      if(opening<1 && (p===glass || p===grains))p.set("initialSpan",openingLogoSize(aspect,1));
      // Move only the landscape camera, leaving the film and logo on
      // their own clocks so the scroll assembly never starts on departure.
      const ground=p===valley || p===stream || p===silver || p===atmosphere;
      p.set("gallery",ground ? gallery+dive : p===glass || p===grains ? assembly : gallery);
      if(p===valley || p===stream || p===atmosphere)p.set("gather",entry);
      p.set("crossing",gallery);
      p.set("loadFraction",progress);
      p.set("mediaAspect",imageRatio);
      p.pair("drift",driftX,driftY);
      if (p===glass || p===grains) mark.poseOf(p);
    };
    const sheet = (p: Shader, [l,t,w,h,zoom,light,depth,softness]: Sheet, i: number) => {
      // Centre the lower satellite on the same anchor in both layouts.
      if(i===5){
        const side=Math.min(.225,.18/aspect,Math.max(w,h/aspect));
        l+=(w-side)/2;
        t+=(h-side*aspect)/2;
        w=side;
        h=side*aspect;
      }
      p.rect("windowRect",l,t,w,h);
      p.set("depth",depth);
      p.set("backing",i<0?1:0);
      p.set("plate",i);
      mark.plate(p,i);
      if (p===glass) {
        p.set("softness",softness);
        p.set("zoom",zoom);
        p.set("exposure",light);
      }
    };
    gl.enable(gl.BLEND);
    if (gallery < 1) {
      // Reuse the landscape framebuffer once the pool has been resolved.
      // This lets the glass refract real 3D particles behind each pane.
      gl.disable(gl.BLEND);
      room.bind();
      watch(reel);
      let pixelWidth=1440;
      if (reel && reel.readyState>=2 && reel.videoWidth) {
        if (fresh || !frames || (!frameRequest && reel.currentTime!==lastTime)) {
          active=1-active;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D,filmSamples[active]);
          frames++;
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,reel);
          lastTime=reel.currentTime;
          fresh=false;
        }
        image=filmSamples[active];
        imageRatio=reel.videoWidth/reel.videoHeight;
        pixelWidth=reel.videoWidth;
      } else {
        const preview=textures.image("/thumbs/reel-cover.jpg",true);
        image=preview.texture;
        imageRatio=preview.ratio;
        frames=0;
      }
      const drawGlass = (w:number,h:number,background:boolean) => {
        setup(glass);
        const join=frame.reelJoin;
        glass.set("fusion",join?.progress ?? 0);
        glass.pair("playerSize",join?.width ?? 1,join?.height ?? 1);
        glass.set("glassExit",frame.glassExit ?? 0);
        glass.sample("film",0,image);
        glass.sample("room",1,room.color);
        glass.pair("pixel",1/pixelWidth,imageRatio/pixelWidth);
        glass.pair("viewport",w,h);
        glass.set("ratio",ratio*w/gl.drawingBufferWidth);
        const expose = (plate: Sheet,i:number) => {
          sheet(glass,plate,i);
          gl.drawArrays(gl.TRIANGLES,0,6);
        };
        if(background) expose(backdrop,-1);
        if(assembly<.135) {
          if(opening>.16) plates.forEach(expose);
          else expose(plates[plates.length-1],plates.length-1);
        }
      };
      const lake=gallery<.37 ? textures.image(lakeURL,true).texture : grain;
      const flowers=textures.image(flowerURL);
      setup(atmosphere);
      if(gallery>.09 && gallery<.84){
        if(time-brushTrail[0][2]>=.055){
          const sample=brushTrail.pop()!;
          sample[0]=frame.x+.5;
          sample[1]=axis+frame.y;
          sample[2]=time;
          sample[3]=frame.presence;
          brushTrail.unshift(sample);
        }
        atmosphere.rect("brushPath[0]",frame.x+.5,axis+frame.y,time,frame.presence);
        brushTrail.forEach(([x,y,start,force],i)=>atmosphere.rect("brushPath["+(i+1)+"]",x,y,start,force));
      }
      atmosphere.sample("flowerWash",3,flowers.texture);
      atmosphere.set("washReady",Number(flowers.ready));
      atmosphere.sample("landscapeMap",2,lake);
      atmosphere.sample("film",0,image);
      atmosphere.sample("grain",1,grain);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      const small=aspect<.91;
      const density=Math.max(.71,Math.sqrt(gl.drawingBufferWidth*gl.drawingBufferHeight/1120000)/ratio);
      const drawValley=(front:boolean)=>{
        setup(valley);
        // Keep roots in the lake's fixed projection. Only the scroll
        // camera advances through the field, independently of the cursor.
        valley.pair("eye",0,0);
        valley.sample("landscapeMap",2,lake);
        valley.set("density",density);
        valley.set("foreground",Number(front));
        const points=front ? (small?6144:12288) : (small?393216:786432);
        valley.set("budget",points);
        gl.drawArrays(gl.POINTS,0,points);
      };
      if (opening>.015 && gallery<.224) {
        const cursorX=frame.x+.5,cursorY=axis+frame.y;
        const last=trail[trail.length-1];
        const travel=Math.hypot((cursorX-last[0])*aspect,cursorY-last[1]);
        const speed=Math.min(1,travel/Math.max(.01,time-last[2]));
        if(time>last[2] && (frame.presence>.01 || time-last[2]>.09)){
          const point=trail.shift()!;
          point[0]=cursorX;point[1]=cursorY;point[2]=time;point[3]=frame.presence;
          trail.push(point);
        }
        if(gallery<.145){
          gl.clear(gl.DEPTH_BUFFER_BIT);
          // Capture the same moving panes against the sky before drawing
          // the river. Half resolution softens the reflection naturally.
          const w=Math.ceil(gl.drawingBufferWidth/2), h=Math.ceil(gl.drawingBufferHeight/2);
          mirror.resize(w,h);
          mirror.bind();
          gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);
          if(gallery<.062) drawGlass(w,h,false);
          room.bind();
          gl.enable(gl.DEPTH_TEST);
          setup(stream);
          stream.pair("eye",0,0);
          stream.pair("viewport",gl.drawingBufferWidth,gl.drawingBufferHeight);
          const prev=ripples[currentRipple];
          if(frame.presence>.25 && cursorY>.53 && time-prev[2]>.076 && speed>.032 &&
            Math.hypot((cursorX-prev[0])*aspect,cursorY-prev[1])>.013){
            currentRipple=(currentRipple+1)%ripples.length;
            ripples[currentRipple]=[cursorX,cursorY,time,.23+.77*speed];
          }
          ripples.forEach(([x,y,start,force],i)=>stream.rect("splash["+i+"]",x,y,start,force));
          stream.sample("landscapeMap",2,lake);
          stream.sample("reflection",0,mirror.color);
          stream.sample("grain",1,grain);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,514,140);
        }
        if(gallery<.095){
          gl.enable(gl.DEPTH_TEST);
          setup(silver);
          silver.pair("eye",0,0);
          silver.sample("landscapeMap",2,lake);
          for(const [cx,cy,diameter,rotation,kind] of stones){
            const x=cx/2720;
            const radius=diameter/5440*Math.min(16/9,aspect)/Math.hypot(1,(x-.5)*aspect);
            silver.rect("stone",x,cy/1530,radius,rotation);
            gl.depthMask(false);
            silver.int("kind",-1);
            gl.drawArrays(gl.TRIANGLES,0,6);
            gl.depthMask(true);
            silver.int("kind",kind);
            gl.drawArrays(gl.TRIANGLES,0,vertices[kind]);
          }
        }
        gl.depthMask(false);
        drawValley(false);
        gl.depthMask(true);
        gl.disable(gl.DEPTH_TEST);
        if(gallery<.1 && trail.some(point=>point[1]<.52 && point[3]>.02)){
          setup(shootingStar);
          trail.forEach(([x,y,start,force],i)=>shootingStar.rect("path["+i+"]",x,y,start,force*Math.max(0,1-gallery*10)));
          gl.drawArrays(gl.POINTS,0,144*(trail.length-1));
        }
      }
      if (opening>.045 && gallery<.52) {
        setup(returns);
        returns.sample("film",0,image);
        returns.sample("preceding",1,frames>1?filmSamples[1-active]:image);
        returns.pair("pixel",1/pixelWidth,imageRatio/pixelWidth);
        returns.set("density",density*(small?1.03:1.));
        gl.drawArrays(gl.POINTS,0,small?65536:131072);
      }
      if (gallery>.056 && gallery<.93) {
        undergrowth();
        if(flowers.ready && gallery>.29 && gallery<.72){
          setup(atmosphere);
          atmosphere.int("foregroundWash",1);
          atmosphere.sample("flowerWash",3,flowers.texture);
          atmosphere.sample("grain",1,grain);
          gl.drawArrays(gl.TRIANGLES,0,3);
          atmosphere.int("foregroundWash",0);
        }
        setup(grasses);
        grasses.set("density",density*(small?1.08:1.));
        gl.drawArrays(gl.POINTS,0,small?310000:558000);
      }
      if (opening>.12 && (gallery<.32 || (gallery>.58 && gallery<.922))) {
        setup(dust);
        dust.sample("film",0,image);
        dust.set("density",density);
        gl.drawArrays(gl.POINTS,0,small?65536:131072);
      }
      const setupMark=(p:Shader)=>{setup(p);p.set("gallery",assembly);};
      mark.illuminate(setupMark);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      drawGlass(gl.drawingBufferWidth,gl.drawingBufferHeight,true);
      // In portrait the two diagonal strokes emerge from the same central pane.
      mark.draw(assembly,setupMark,(p,i)=>sheet(p,plates[i] ?? portrait[8],i));
      if(gallery<.224 && opening>.015)drawValley(true);
    }
    if(assembly>=.355 && gallery<=.6) { gl.disable(gl.BLEND); return; }
    if(opening<.1){gl.disable(gl.BLEND);return;}
    gl.blendFunc(gl.ONE,gl.ONE);
    const count=bindPaths();
    setup(grains);
    grains.sample("movie",0,image);
    grains.int("firstScene",route.from);
    grains.int("nextScene",route.to);
    grains.int("sampled",count ? 1 : 0);
    grains.set("course",Math.sign(route.to-route.from));
    grains.set("change",route.blend);
    if (gallery<1) {
      const amount = Math.floor((count || 49152) / plates.length);
      plates.forEach((plate,i) => {
        sheet(grains,plate,i);
        gl.drawArrays(gl.POINTS,i*amount,amount);
      });
    } else if (count) {
      gl.drawArrays(gl.POINTS,0,count);
    }
    gl.disable(gl.BLEND);
  }
  return {
    lakeReady:()=>textures.image(lakeURL,true).ready,
    project,
    check() { mark.check(); for(const p of [glass,grains,returns,dust,grasses,valley,silver,stream,atmosphere,shootingStar]) p.check(); },
    dispose() { mark.dispose(); watch(); filmSamples.forEach(t=>gl.deleteTexture(t)); }
  };
}
