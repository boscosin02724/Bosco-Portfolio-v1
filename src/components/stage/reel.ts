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
import water from "./water.frag?raw";
import highland from "./highland.glsl?raw";
import prairie from "./prairie.vert?raw";
import meadow from "./meadow.vert?raw";
import botany from "./pollen.glsl?raw";
import pollen from "./pollen.frag?raw";

import { landscape, portrait, type Sheet } from "./panes";

type Route = { from: number; to: number; blend: number };

export function createReel(gpu: Surface, textures: ReturnType<typeof createTextures>,
                           space: string, room: ReturnType<Surface["target"]>, grain: WebGLTexture,
                           scene: ReturnType<Surface["target"]>) {
  const { gl } = gpu;
  const atmosphere = gpu.program(quad,air,filmMap+"\n"+highland);
  const stream = gpu.program(quad,water,highland);
  const valley = gpu.program(botany+"\n"+prairie,pollen,highland);
  const returns = gpu.program(botany+"\n"+echo,pollen,filmMap);
  const dust = gpu.program(botany+"\n"+volume,pollen,filmMap);
  const grasses = gpu.program(botany+"\n"+meadow,pollen);
  const mirror = gpu.target();
  const optics=pose+"\n"+lens;
  const mark=createSculpture(gpu,scene,room,grain,optics,pose);
  const glass = gpu.program(vertex,fragment,filmMap+"\n"+optics);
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

  function project(frame: Frame, route: Route, bindPaths: () => number, ratio: number,
                   configure: (p:Shader) => void, undergrowth: () => void) {
    const { time, gallery, opening, progress, reel } = frame;
    const aspect = gl.drawingBufferWidth/gl.drawingBufferHeight;
    const plates = aspect < .91 ? portrait : landscape;
    if(gallery<1) mark.position(frame,aspect);
    const driftX = frame.x + .112*Math.sin(time*.44);
    const driftY = frame.y + .093*Math.sin(time*.57);
    let imageRatio=16/9, image=grain;
    const setup = (p: Shader) => {
      configure(p);
      p.set("opening",opening);
      p.set("gallery",gallery);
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
        if(opening>.025 && gallery<.135) plates.forEach(expose);
      };
      setup(atmosphere);
      atmosphere.sample("film",0,image);
      atmosphere.sample("grain",1,grain);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      const small=aspect<.91;
      const density=Math.max(.71,Math.sqrt(gl.drawingBufferWidth*gl.drawingBufferHeight/1120000)/ratio);
      if (opening>.015 && gallery<.34) {
        // Capture the same moving panes against the sky before drawing
        // the river. Half resolution softens the reflection naturally.
        const w=Math.ceil(gl.drawingBufferWidth/2), h=Math.ceil(gl.drawingBufferHeight/2);
        mirror.resize(w,h);
        mirror.bind();
        gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);
        if(gallery<.135) drawGlass(w,h,false);
        room.bind();
        setup(stream);
        stream.sample("reflection",0,mirror.color);
        stream.sample("grain",1,grain);
        gl.drawArrays(gl.TRIANGLES,0,3);
        setup(valley);
        valley.set("density",density);
        const points=small?262144:524288;
        valley.set("budget",points);
        gl.drawArrays(gl.POINTS,0,points);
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
      mark.illuminate(setup);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      drawGlass(gl.drawingBufferWidth,gl.drawingBufferHeight,true);
      mark.draw(gallery,setup,(p,i)=>sheet(p,plates[i],i));
    }
    if(gallery>=.355 && gallery<=.6) { gl.disable(gl.BLEND); return; }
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
    project,
    check() { mark.check(); for(const p of [glass,grains,returns,dust,grasses,valley,stream,atmosphere]) p.check(); },
    dispose() { mark.dispose(); watch(); filmSamples.forEach(t=>gl.deleteTexture(t)); }
  };
}
