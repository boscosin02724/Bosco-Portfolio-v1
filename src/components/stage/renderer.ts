import { touchDevice } from "./device";
import { prepareStage } from "./preload";
import { flowerMarks } from "./flowerMarks";
import markVertex from "./flowerMarks.vert?raw";
import markFragment from "./flowerMarks.frag?raw";
import gather from "./gather.glsl?raw";
import type { Exhibit } from "../catalog";
import { createSurface, type Shader } from "./gpu";
import { createImprints } from "./imprints";
import imprintVertex from "./imprint.vert?raw";
import imprintFragment from "./imprint.frag?raw";
import { createTextures } from "./textures";
import { noiseTexture } from "./scan";
import { createLandscapes } from "./landscapes";
import { createReel } from "./reel";
import specimen from "./specimen.glsl?raw";
import { pose, aspectOfPrint } from "./panel";
import pointField from "./field.glsl?raw";
import canopyVertex from "./canopy.vert?raw";
import samples from "./cloud.vert?raw";
import splat from "./cloud.frag?raw";
import rayVertices from "./rays.vert?raw";
import rayFragment from "./rays.frag?raw";
import signalVertex from "./signals.vert?raw";
import signalFragment from "./signals.frag?raw";
import atmosphereFragment from "./void.frag?raw";
import panelVertex from "./panel.vert?raw";
import panelFragment from "./panel.frag?raw";
import quad from "./screen.vert?raw";
import glowFragment from "./glow.frag?raw";
import waterFragment from "./glassPool.frag?raw";

export type Frame = {
  reelJoin?: { progress:number; width:number; height:number };
  orbitEntry?:number; glassExit?:number; dolly?: number; category: number; sectionBlend: number; scenery: number;
  progress: number; opening: number; gallery: number; reveal: number; selected?: string; reel?: HTMLVideoElement;
  leaving?: { list: Exhibit[]; track: number; category: number };
  list: Exhibit[]; time: number; direction: number; track: number; flow: number;
  x: number; y: number; hover: number; left: number; right: number;
  trailX: number; trailY: number; presence: number; impulse: number;
  arrival: number; idle: number; video?: HTMLVideoElement;
};
export const wrap = (i: number, length: number) => (i % length + length) % length;

export function createRenderer(canvas: HTMLCanvasElement, wake: () => void, list:Exhibit[], index:number) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const gpu = createSurface(gl);
  const imprints = createImprints(gpu, wake);
  const textures = createTextures(gpu, wake);
  const root = canvas.parentElement!;
  const links = [-3,-2,-1,0,1,2,3].map(offset =>
    root.querySelector<HTMLElement>(offset ? '.wing[data-offset="'+offset+'"]' : ".exhibit-art"));
  const grain = noiseTexture(gpu);
  const scans = createLandscapes(gpu, wake);
  const prepare=prepareStage(list,index,textures,imprints,scans);
  let fence:WebGLSync|null=null;
  const space = pointField+"\n"+specimen;
  const scene = gpu.target(true,!touchDevice);
  const projection = createReel(gpu,textures,space,scans.field,grain,scene);
  const marks=flowerMarks(gpu);
  const labels=gpu.program(markVertex,markFragment,space);
  const dispose = () => { gl.deleteSync(fence); gl.deleteTexture(marks); projection.dispose(); imprints.dispose(); scans.dispose(); gl.deleteTexture(grain); textures.dispose(); gpu.dispose(); };
  const sky = gpu.program(quad, atmosphereFragment);
  const cloud = gpu.program(gather+samples, splat, space);
  const canopy = gpu.program(canopyVertex,splat,space);
  const rays = gpu.program(rayVertices, rayFragment, pointField);
  const signals = gpu.program(signalVertex, signalFragment, pointField);
  const imprint = gpu.program(imprintVertex, imprintFragment);
  const panel = gpu.program(panelVertex, panelFragment);
  const blur = gpu.program(quad, glowFragment);
  const pool = gpu.program(quad, waterFragment);

  const horizontal = gpu.target(), glow = gpu.target();
  try {
    projection.check();
    for (const p of [sky, labels, cloud, canopy, rays, signals, panel, imprint, blur, pool]) p.check();
  } catch (error) {
    dispose();
    throw error;
  }

  let axis = 0, width = 0, height = 0, wing = 0, aspect = 1, seam = 0;
  let pixelRatio = 1, halfW = 0, halfH = 0, sampleStep = 1;
  const resize = (w: number, h: number, scale: number) => {
    if (!w || !h) return;
    height = h;
    aspect = w / h;
    pixelRatio = Math.min(Math.max(1,devicePixelRatio * scale), 2, Math.sqrt((touchDevice ? 1450000 : 3100000) / w / h));
    const nextWidth=Math.max(1,Math.round(w*pixelRatio)), nextHeight=Math.max(1,Math.round(h*pixelRatio));
    if(canvas.width!==nextWidth) canvas.width=nextWidth;
    if(canvas.height!==nextHeight) canvas.height=nextHeight;
    halfW = Math.ceil(canvas.width / 5);
    halfH = Math.ceil(canvas.height / 5);
    scene.resize(canvas.width, canvas.height);
    horizontal.resize(halfW, halfH);
    glow.resize(halfW, halfH);
    const portrait = Math.max(0, Math.min(1, (1.53 - aspect) / 1.05));
    axis = .443 - .007 * portrait;
    width = Math.min(h < 520 ? .564 : .601, aspect * (.392 + portrait * .309));
    wing = width / (2 * aspect);
    seam = Math.max(.595, axis + width / (2 * aspectOfPrint) + .029);
    sampleStep = scale < .79 ? 3 : scale < .93 || w < 760 ? 2 : 1;
    scans.resize(canvas.width, canvas.height, sampleStep);
    root.style.setProperty("--frame", width * h + "px");
    root.style.setProperty("--axis", axis * h + "px");
    root.style.setProperty("--wing", (1 / 2 - wing) * w + "px");
  };

  const paint = (frame: Frame) => {
    if (gl.isContextLost() || !width) return;
    const { list, track, time, arrival, idle } = frame;
    // Card travel stays local to pose(). The landscape has its own clock.
    // Wrap the final morph directly back to the first particle field.
    const lower=Math.floor(frame.scenery);
    const route=scans.sequence((Math.ceil(frame.scenery)-1)%3+1,(lower-1)%3+1,frame.scenery-lower);
    const { from,to,blend,key,fill,blue } = route;
    const dolly=frame.dolly ?? 0;
    const phase = time * .098;
    const eyeX = frame.x * .112 + idle * Math.sin(time * .27) * .021;
    const eyeY = -frame.y * .078 + idle * Math.cos(time * .38) * .009;
    const use = (p: Shader) => {
      p.use();
      p.set("time", time);
      p.set("phase", phase);
      p.set("axis", axis);
      p.set("width", width);
      p.set("aspect", aspect);
      p.set("seam", seam);
      p.set("speed", 0);
      p.set("travel", 0);
      p.set("arrival", arrival);
      const growth=Math.min((frame.gallery-.733)/.237,from===0 ? 1-blend : 1);
      p.set("gardenEntry",Math.max(0,Math.min(1,growth)));
      p.pair("eye", eyeX, eyeY);
      p.vec3("key", key);
      p.vec3("fill", fill);
    };
    const floor = axis - seam;
    const ratio = Math.min(1.92,Math.max(.84,pixelRatio));
    const configure = (p: Shader) => {
      use(p);
      p.pair("pointer",frame.x*aspect,-frame.y);
      p.pair("wake",frame.trailX*aspect, -frame.trailY);
      p.set("presence",frame.presence);
      p.set("impulse",frame.impulse);
      p.set("ratio",ratio);
      p.set("angle",0);
      if(p===rays) p.sample("grain",1,grain);
    };

    const drawPassage = () => {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.disable(gl.DEPTH_TEST);
      const undergrowth=()=>{
        if(scans.hasIntro()){
          configure(cloud);
          cloud.set("pixelScale",Math.sqrt(sampleStep * canvas.width * canvas.height / 960000));
          cloud.set("change",0);
          cloud.set("dolly",0);
          cloud.set("gather",frame.orbitEntry ?? 0);
          cloud.set("arrivalPath",frame.gallery);
          cloud.set("course",0);
          cloud.int("landscape",3);
          cloud.int("incoming",0);
          scans.render(3);
          if(frame.gallery>.32 && frame.gallery<.7){
            gl.bindVertexArray(null);
            configure(labels);
            labels.set("path",frame.gallery);
            labels.set("exitPhase",frame.orbitEntry ?? 0);
            labels.sample("marks",5,marks);
            gl.drawArrays(gl.POINTS,0,16);
          }
          return;
        }
        configure(canopy);
        canopy.set("gallery",frame.gallery);
        canopy.set("pixelScale",Math.sqrt(sampleStep * canvas.width * canvas.height / 966000));
        scans.render(2);
      };
      projection.project(frame,route,()=>scans.bindPaths(from,to),ratio,axis,configure,undergrowth);
      gl.bindVertexArray(null);
    };
    if (frame.gallery < .606) {
      drawPassage();
      return {ready:true, lettered:""};
    }

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    scans.field.bind();
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    configure(cloud);
    cloud.set("pixelScale",Math.sqrt(sampleStep * canvas.width * canvas.height / 960000));
    cloud.set("change",blend);
    cloud.set("dolly",dolly);
    cloud.set("gather",frame.orbitEntry ?? 0);
    cloud.set("arrivalPath",frame.gallery);
    cloud.set("course",Math.sign(to-from));
    cloud.int("landscape",from);
    cloud.int("incoming",0);
    scans.render(from);
    if (from!==to) {
      cloud.int("landscape",to);
      cloud.int("incoming",1);
      scans.render(to);
    }

    scene.bind();
    gl.disable(gl.BLEND);
    configure(sky);
    sky.sample("field",0,scans.field.color);
    sky.set("blue",blue);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    configure(rays);
    rays.set("dolly",dolly);
    gl.drawArrays(gl.LINES,0,2*1700);
    configure(signals);
    gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    const gap = Math.max(25, Math.min(42, height * .042));
    const columns = Math.ceil(aspect * height / gap) + 4;
    const rows = Math.ceil(height / gap) + 4;
    signals.pair("grid", columns, rows);
    signals.int("columns", columns);
    signals.set("gap", gap / height);
    gl.drawArrays(gl.POINTS, 0, columns * rows);
    gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ZERO);

    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use(imprint);
    use(panel);
    panel.set("floorY", floor);
    panel.set("printHeight", width / aspectOfPrint);
    panel.set("edgeUnit", 1 / (width * height));
    const highlights: Array<()=>void> = [];
    const exit=frame.glassExit ?? 0;
    const camera = { width, height, aspect, wing, eyeX, eyeY };
    let loaded = false, lettered = "";
    // Horizontal browsing follows the curved rail, while a change of
    // discipline carries the entire previous row up or down in depth.
    const {leaving,sectionBlend}=frame;
    const slide=sectionBlend;
    const sign=leaving ? Math.sign(frame.category-leaving.category) : 0;
    function drawRow(items: Exhibit[], position: number, rise: number, exposure: number, outgoing: boolean, distance: number) {
      exposure*=1-exit*exit;
      const current=Math.round(position);
      panel.set("exposure",exposure*Math.min(1,Math.max(0,(.82-dolly)*7)));
      const reflection=Math.max(0,1-Math.abs(rise)/.105-exit*5);
      panel.set("reflection",reflection);
      for (const step of [0,-1,1,-2,2,-3,3,-4,4]) {
        const delta=current+step-position;
        if(Math.abs(delta)>4.21 || (step && items.length===1)) continue;
        const focus=outgoing?0:step===0?frame.hover:step===-1?frame.left:step===1?frame.right:0;
        // Let the wings peel outwards as the centre print lifts away from the water.
        const wingShift=Math.min(1,Math.abs(delta));
        const glass=pose(camera,frame,delta,focus,rise+exit*(1.48-1.31*wingShift),distance+.14*exit);
        glass.center[0]+=Math.sign(delta)*wingShift*exit*aspect*1.36;
        if(!outgoing) {
          if(Math.abs(step)<=3) glass.project(links[step+3]);
          if(!step) {
            const gap=(!leaving ? Math.round(glass.gap) : 0)+"px";
            if(root.style.getPropertyValue("--tilt-gap")!==gap) root.style.setProperty("--tilt-gap",gap);
          }
        }
        const item=items[wrap(current+step,items.length)];
        const label=Math.abs(delta)<1.5 ? imprints.get(item) : {};
        const asset=textures.artwork(item,!outgoing && !step ? frame.video : undefined,Math.abs(delta)>1.55);
        if(!step && !outgoing) {
          loaded=asset.ready;
          if (loaded && (label.texture || label.failed)) lettered=item.slug;
        }
        if(!asset.ready || exposure<=.001) continue;
        const prominence=1-glass.side;
        const reveal=outgoing || (frame.selected && frame.selected!==item.slug) ? 1 : frame.reveal;
        panel.sample("behind",1,scans.field.color);
        panel.sample("artwork",0,asset.texture);
        panel.set("letters",label.texture ? prominence*Math.min(1,reveal*3.6) : 0);
        panel.set("monochrome",item.slug==="buccellati-hj-vip-dinner" ? 1 : 0);
        // Isolate the left bloom in the film and the upper petals in the portrait still.
        const macro=item.slug==="poly-mgm-museum-luminous-brilliance";
        const wide=asset.ratio>aspectOfPrint;
        const magnification=macro ? (wide ? .585 : .57) : 1;
        panel.pair("crop",magnification*Math.min(1,aspectOfPrint/asset.ratio),magnification*Math.min(1,asset.ratio/aspectOfPrint));
        // The facade screen sits slightly above the midpoint of the portrait film.
        const focalY=item.slug==="naked-eye-3d-display-design" ? Math.max(.47, .5*Math.min(1,asset.ratio/aspectOfPrint)) : .5;
        panel.pair("focal",macro ? (wide ? .16 : .33) : .5,macro ? (wide ? .65 : .19) : focalY);
        panel.pair("cursor",glass.cursorX,glass.cursorY);
        panel.set("hover",focus);
        panel.set("side",glass.side);
        // Only move the projected surface, leaving its focus target stable.
        glass.center[2]-=dolly;
        panel.vec3("center",glass.center);
        panel.vec3("right",glass.right);
        panel.vec3("up",glass.up);
        gl!.drawArraysInstanced(gl!.TRIANGLES,0,6*8*5,reflection>.001 ? 2 : 1);
        // A transparent halo must never mark the depth buffer. Draw it
        // after all glass so its additive light also reaches the wings.
        if(focus>.001) highlights.push(()=>{
          panel.vec3("center",glass.center);
          panel.vec3("right",glass.right);
          panel.vec3("up",glass.up);
          panel.pair("cursor",glass.cursorX,glass.cursorY);
          panel.set("hover",focus);
          gl!.drawArrays(gl!.TRIANGLES,0,6*8*5);
        });
        if (label.texture && prominence>.01 && reveal>.001) {
          // Preserve the pane's alpha so the separate water pass never
          // displaces the projected lettering or its shadow.
          gl!.blendFuncSeparate(gl!.ONE,gl!.ONE_MINUS_SRC_ALPHA,gl!.ZERO,gl!.ONE);
          gl!.depthMask(false);
          imprint.use();
          imprint.sample("imprint",0,label.texture);
          imprint.pair("cursor",glass.cursorX,glass.cursorY);
          imprint.vec3("center",glass.center);
          imprint.vec3("right",glass.right);
          imprint.vec3("up",glass.up);
          imprint.set("hover",focus);
          imprint.set("reveal",reveal);
          imprint.set("exposure",exposure*prominence*prominence*Math.min(1,Math.max(0,(.66-dolly)*6)));
          gl!.drawArraysInstanced(gl!.TRIANGLES,0,6,2);
          gl!.depthMask(true);
          gl!.blendFuncSeparate(gl!.ONE,gl!.ONE_MINUS_SRC_ALPHA,gl!.ONE,gl!.ZERO);
          panel.use();
        }
      }
    }
    // Keep both prints present at the midpoint. The departing piece
    // clears the title before the new one takes over its light.
    const printLight = (n:number) => {
      const t=Math.max(0,Math.min(1,(n-.15)/.63));
      return t*t*(3-2*t);
    };
    if(leaving && slide<.85) {
      drawRow(leaving.list,leaving.track,sign*slide*.46,printLight(1-slide),true,(sign>0 ? -.38 : .83)*slide);
    }
    const enter=Math.min(1,Math.max(0,(frame.gallery-.83)/.17));
    const lift=1-enter*enter*(3-2*enter);
    const exposure=leaving ? printLight(slide) : 1;
    drawRow(list,track,sign*(slide-1)*.46-.075*lift,exposure*(1-lift*lift),false,(sign>0 ? .83 : -.38)*(1-slide)+2.4*lift);
    if(highlights.length){
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
      panel.int("halo",1);
      highlights.forEach(draw=>draw());
      panel.int("halo",0);
      gl.depthMask(true);
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    scene.resolve();
    // Diffuse light and ripple only the reflected surfaces.
    blur.use();
    horizontal.bind();
    blur.sample("field", 0, scene.color);
    blur.pair("stepUV", 1.25 / halfW, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    glow.bind();
    blur.sample("field", 0, horizontal.color);
    blur.pair("stepUV", 0, 1.25 / halfH);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    use(pool);
    pool.set("height", height);
    pool.set("presence", frame.presence);
    pool.set("impulse", frame.impulse);
    pool.pair("pointer", frame.x * aspect, -frame.y);
    pool.sample("field", 0, scene.color);
    pool.sample("glow", 1, glow.color);
    pool.pair("touch", frame.x * aspect, Math.max(.03, frame.y + axis - seam));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (frame.gallery<1 || from!==to) drawPassage();
    return {ready:loaded || frame.gallery<1, lettered};
  };
  // Exercise real draw calls (including glass and typography) before the
  // reveal. Poll a GPU fence without blocking the UI thread with finish().
  let primed=false, pass=0;
  const draw = (frame:Frame) => {
    if(!width || gl.isContextLost()) return;
    if(!primed){
      const movie=frame.gallery===0 ? frame.reel : frame.video?.preload==="auto" ? frame.video : undefined;
      const progress=prepare(movie,frame.gallery===0);
      if(progress===1){
        if(pass<3){
          const gallery=[1,.58,0][pass++];
          paint({...frame,gallery,opening:1,reveal:1,progress:1});
          if(pass===3){
            fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
            gl.flush();
          }
        }else{
          const status=fence ? gl.clientWaitSync(fence,0,0) : gl.ALREADY_SIGNALED;
          if(status===gl.WAIT_FAILED) throw new Error("Stage warm-up failed");
          if(status!==gl.TIMEOUT_EXPIRED){
            gl.deleteSync(fence);
            fence=null;
            const error=gl.getError();
            if(error!==gl.NO_ERROR) throw new Error("WebGL warm-up error: "+error);
            primed=true;
          }
        }
      }
      if(!primed){
        // Overwrite warm-up passes before compositing. Direct links keep
        // their opaque readout until the requested scene can be drawn.
        const opening=frame.gallery===0 && frame.opening===0;
        if(opening) paint(frame);
        return {ready:opening,lettered:"",progress:.94*progress+.015*pass};
      }
    }
    const result=paint(frame);
    return result && {...result,progress:1};
  };
  return { draw, resize, dispose };
}
