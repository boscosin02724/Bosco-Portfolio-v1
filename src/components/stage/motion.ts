import { liteMode, touchDevice } from "./device";
import { gallerySound } from "../sound";
import type { Exhibit } from "../catalog";
import { createRenderer, wrap, type Frame } from "./renderer";

const approach = (x: number, y: number, factor: number) => x + (y - x) * factor;
const clamp = (x: number, limit = 1) => Math.max(-limit, Math.min(limit, x));

// Damped step response solved analytically. The gesture stays under the
// finger, then follows its release velocity, even on a slow or 120 Hz panel.
function spring(x: number, v: number, goal: number, dt: number, decay = 10.8, frequency = 7.4) {
  const a = x - goal, b = (v + decay * a) / frequency;
  const c = Math.cos(frequency * dt), s = Math.sin(frequency * dt);
  const damping = Math.exp(-decay * dt);
  const dx = (a * c + b * s) * damping;
  return [goal + dx, (b * c - a * s) * frequency * damping - dx * decay];
}

type View = {
  items: Exhibit[]; index: number; category: number;
  stop: boolean; reduced: boolean; section: number; blocked: boolean;
  clip?: HTMLVideoElement; reel: HTMLVideoElement;
};

type Stop = Pick<View, "section"|"items"|"index">;
type Preview = Stop & { amount: number; goal: number };
const statement = .58;
const progressOf = (section:number) => section<0 ? 0 : section===0 ? statement : 1;
function ramp(low: number, high: number, n: number) {
  const t=Math.min(1,Math.max(0,(n-low)/(high-low)));
  return t*t*(3-2*t);
}

export function mountStage(canvas: HTMLCanvasElement, list: Exhibit[], position: number, category: number,
                           loading: boolean, setLoading: (value:boolean) => void, setFailed:(value:boolean)=>void, onFilm: (playing:boolean) => void, onChoice?: (visible:boolean)=>void) {
  const host = canvas.parentElement!;
  const readout=host.querySelector<HTMLElement>(".opening-readout")!;
  let section = Number(host.dataset.section);
  let target = progressOf(section), shortcut = false;
  let depart=target, travelTime=0, flight=0, lettered="";
  let pace=1, requestedPace=1, projecting=false;
  const beginFlight=(destination:number)=>{
    shortcut=Math.abs(destination-frame.gallery)>.65;
    depart=frame.gallery;
    flight=0;
    pace=requestedPace=1;
    const crossing=destination>=statement && depart>=statement;
    const distance=Math.abs(destination-depart);
    // A reverse gesture is navigation, so take a shorter route back.
    travelTime=destination<depart
      ? Math.max(.24,Math.min(1.65,distance*2.6))
      : Math.max(.24,distance*(shortcut ? 6.1 : crossing ? 8 : 26.4));
    target=destination;
  };
  let preview: Preview | undefined;
  let rowVelocity=0;
  const ink = (key:string, value:number) => {
    const v=value.toFixed(3);
    if (host.style.getPropertyValue(key)!==v) host.style.setProperty(key,v);
  };
  const openingDuration=1.7;
  let landscapeTime = 0;
  let waiting = loading, completion = 0, percentage = 0;
  const frame: Frame = {
    gallery:target, reveal:0, progress:loading?0:1, opening:loading && section<0 ? 0 : 1,
    list, category, scenery:category, sectionBlend: 1, time: 0, track: position, flow: position, direction: 0,
    x: 0, y: 0, hover: 0, left: 0, right: 0, idle: 1, arrival: 1,
    trailX: 0, trailY: 0, presence: 0, impulse: 0
  };
  let gpu: ReturnType<typeof createRenderer> = null;
  let wheelOffset=0, wheeling=false;
  let goal = position, velocity = 0, dragging = false, origin = position;
  let px = 0, py = 0, inside: -1 | 0 | 1 | null = null, hasPointer = false;
  let id = 0, previous = 0, start = 0, paused = false, hidden = false, done = false;
  let samples = 0, elapsed = 0, quality = 1;
  let reduced = false;
  let choosing=false, sealedAt=0, startedAt=performance.now(), sweepStart=0, staticPreview=false;
  const fullSequence=!!onChoice;
  const dialDuration=1850, progressDuration=1950, stackDuration=2240;
  function offerSound() {
    if (!onChoice || section !== -1 || !waiting || done) return false;
    if (!choosing) {
      choosing = true;
      onChoice(true);
    }
    return true;
  }
  const finish = () => {
    if (!waiting || done) return;
    waiting = false;
    setLoading(false);
  };
  function advanceOpening(dt: number, ready: number) {
    if (!waiting) return;
    const now=performance.now(), elapsed=now-startedAt;
    const animate=fullSequence && !reduced;
    if(animate && elapsed<dialDuration) return;
    if(!sweepStart){
      sweepStart=now;
      readout.dataset.phase="progress";
    }
    // Keep the animated sweep behind real readiness, including on a cold GPU.
    const t=animate ? Math.min(1,(now-sweepStart)/progressDuration) : 1;
    const limit=t*t*(3-2*t);
    const next=Math.min(ready,limit,frame.progress+dt*1.25);
    frame.progress=Math.max(frame.progress,next);
    const value=frame.progress>=1 ? 100 : Math.floor(100*frame.progress);
    if (percentage!==value) {
      percentage=value;
      readout.querySelector("span")!.textContent=String(value).padStart(2,"0");
      readout.setAttribute("aria-valuenow",String(value));
      readout.style.setProperty("--percent",String(value));
      if(value===100) sealedAt=performance.now();
    }
    if (percentage===100 && ready===1) {
      if(animate) {
        if(now-sealedAt<310) return;
        if(readout.dataset.phase!=="stack"){
          readout.dataset.phase="stack";
          sealedAt=now;
          return;
        }
        if(now-sealedAt<stackDuration) return;
      }
      if(offerSound()) return;
      if(section>=0 || reduced){finish();return;}
      if(completion===0){
        frame.opening=.49;
        completion=.085+frame.opening*(openingDuration-.085);
        readout.setAttribute("aria-hidden","true");
      }
      completion+=dt;
      // Only advance the glass once the dial has folded away.
      frame.opening=Math.max(0,Math.min(1,(completion-.085)/(openingDuration-.085)));
    }
    if (completion>=openingDuration) finish();
  }
  let video: HTMLVideoElement | undefined;
  const wake = () => {
    if (!id && !document.hidden && !done) id = requestAnimationFrame(render);
  };
  const reset = () => {
    wheelOffset=0; wheeling=false;
    frame.track = frame.flow = goal;
    dragging = false;
    frame.direction = velocity = frame.hover = frame.left = frame.right = 0;
    previous = 0;
  };
  const fallback = (error?: unknown) => {
    const retry=waiting && !!error && !done;
    if (error) console.warn(retry ? "Stage failed to load" : "Using the still exhibition", error);
    if(!done && projecting) { projecting=false; onFilm(false); }
    for(const name of ["--reading","--lift","--work-ink","--reel-ink","--caption-ink"])
      host.style.removeProperty(name);
    delete host.dataset.webgl;
    delete host.dataset.visible;
    if(retry && touchDevice) {
      staticPreview=true;
      if(onChoice) wake();
      else finish();
    } else if(!choosing) { if(retry) setFailed(true); else finish(); }
    gpu?.dispose();
    gpu = null;
  };
  const resize = () => {
    try {
      gpu?.resize(host.clientWidth, host.clientHeight, quality);
      wake();
    } catch (error) { fallback(error); }
  };
  function render(now: number) {
    id = 0;
    if (choosing || document.hidden || done) return;
    const delta = previous ? now - previous : 16.667;
    const dt = Math.min(.064, delta / 1000);
    previous = now;
    if(!gpu) {
      if(staticPreview && waiting) {
        advanceOpening(dt,1);
        if(waiting && !choosing) wake();
      }
      return;
    }
    // With the stage primed and completely covered, let the dial finish
    // without redrawing the WebGL scene behind each frame.
    if(waiting && sealedAt && fullSequence && onChoice && section===-1 && !reduced) {
      advanceOpening(dt,1);
      if(!choosing) wake();
      return;
    }
    const still = paused || hidden || reduced;
    if (!waiting) frame.opening=still ? 1 : Math.min(1,frame.opening+dt/1.12);
    // A continuous playhead joins the reel, the clearing and the prints.
    // A finger can scrub either way. Let go early to drift back in place.
    if (preview && !still) {
      // A short flick should start the long assembly, not consume it
      // before the finger lifts. Slow, deliberate drags still scrub it.
      const change=(preview.goal-preview.amount)*(1-Math.exp(-dt*(preview.goal===0?10:23)));
      const folding=section<=0 && preview.section<=0;
      preview.amount+=folding ? clamp(change,dt*(preview.goal===0 ? 1.55 : .62)) : change;
      const dest=progressOf(preview.section);
      frame.gallery=target+(dest-target)*preview.amount;
      if (preview.goal===0 && preview.amount<.001) { preview=undefined; frame.gallery=target; }
    } else {
      // Ease into and out of the camera move, with a longer interval
      // at cruising speed between the foreground stems.
      pace=approach(pace,requestedPace,1-Math.exp(-dt*5));
      flight=still || !travelTime ? 1 : Math.min(1,flight+pace*dt/travelTime);
      const shoulder=Math.min(flight,1-flight);
      const rampLength=!shortcut && Math.max(depart,target)<=statement ? .155 : .24;
      const travelled=shoulder<rampLength ? .5*shoulder*shoulder/rampLength : shoulder-.5*rampLength;
      const t=travelled/(1-rampLength);
      frame.gallery=flight===1 ? target : approach(depart,target,flight<.5 ? t : 1-t);
      if (flight===1) shortcut=false;
    }
    if (still) {
      reset();
      frame.arrival = 0;
      rowVelocity=0;
      frame.sectionBlend = 1;
      frame.leaving = undefined;
    } else {
      frame.time += dt;
      if(frame.leaving) {
        [frame.sectionBlend,rowVelocity]=spring(frame.sectionBlend,rowVelocity,1,dt);
        if(Math.abs(1-frame.sectionBlend)<.001 && Math.abs(rowVelocity)<.025){
          frame.sectionBlend=1;
          frame.leaving=undefined;
          rowVelocity=0;
        }
      }
      // Track a drag directly. On release, settle without a speed cap
      // or stored momentum that would fight a change of direction.
      // Hold each landscape for five seconds, then morph over six. Pausing
      // or opening Works freezes both the clock and the current blend.
      if(!waiting && frame.gallery>.94 && section>0){
        const hold=5, blend=6, cycle=hold+blend;
        landscapeTime=(landscapeTime+dt)%(cycle*3);
        const phase=landscapeTime%cycle;
        frame.scenery=1+Math.floor(landscapeTime/cycle)+Math.max(0,(phase-hold)/blend);
      }
      if (!dragging) {
        const target=goal+wheelOffset;
        // Preserve velocity between wheel events. A short tracking spring
        // gives way to a softer snap once the input has stopped.
        [frame.track, velocity] = wheeling
          ? spring(frame.track,velocity,target,dt,22,6)
          : spring(frame.track,velocity,target,dt,13.5,6);
        if (Math.abs(target - frame.track) < .00025 && Math.abs(velocity) < .002) {
          frame.track = target;
          velocity = 0;
        }
      }
      // The set and the point cloud catch up a fraction after the glass.
      const last = frame.flow;
      frame.flow = approach(last, frame.track, 1 - Math.exp(-dt * (dragging ? 17 : 6.6)));
      if (Math.abs(goal - frame.flow) < .0003 && frame.track === goal) frame.flow = goal;
      frame.direction = approach(frame.direction, clamp((frame.flow - last) / dt * .43), 1 - Math.exp(-dt * 24));
      if(!waiting && section>0 && frame.gallery>.94)
        gallerySound(frame.flow,last,frame.scenery%1);
      frame.arrival = start ? Math.max(0, 1 - (now - start) / 1160) : 1;
    }
    const follow = 1 - Math.exp(-dt * 13);
    frame.x = still ? 0 : approach(frame.x, px, follow);
    frame.y = still ? 0 : approach(frame.y, py, follow);
    const lag = 1 - Math.exp(-dt * 5.2);
    frame.trailX = approach(frame.trailX,frame.x,lag);
    frame.trailY = approach(frame.trailY,frame.y,lag);
    const motion = Math.min(1,Math.hypot(frame.x-frame.trailX,frame.y-frame.trailY)*8.3);
    frame.impulse = approach(frame.impulse,motion,1-Math.exp(-dt*9));
    frame.presence = still ? 0 : approach(frame.presence,hasPointer ? 1 : 0,1-Math.exp(-dt*(hasPointer ? 11 : 5)));
    // Ease each panel independently so the highlight travels between cards.
    const focus = (last: number, side: number) => {
      if (still) return 0;
      const active = inside === side && !preview && !wheeling && !dragging && Math.abs(frame.track - goal) < .08;
      return approach(last, active ? 1 : 0, 1 - Math.exp(-dt * (active ? 10.4 : 8.3)));
    };
    frame.hover = focus(frame.hover, 0);
    frame.left = focus(frame.left, -1);
    frame.right = focus(frame.right, 1);
    frame.idle = still ? 0 : 1;
    frame.video = video;
    const p=frame.gallery;
    // Selection changes as soon as the gesture commits. The last video
    // frames are still visible until the glass stops carrying the film.
    // Let the film run inside the changing silhouette before enabling the controls.
    const showFilm=p<.19 && (!waiting || frame.opening>.01);
    if(projecting!==showFilm) {
      projecting=showFilm;
      onFilm(projecting);
    }
    frame.selected=frame.list[wrap(goal,frame.list.length)].slug;
    // A late logo must still appear before its name. Never run this
    // clock against the previous card as it slides out of the centre.
    if (still) frame.reveal=1;
    else if (p<.884 || frame.sectionBlend<.35) frame.reveal=0;
    else if (lettered===frame.selected && Math.abs(frame.track-goal)<.48)
      frame.reveal=Math.min(1,frame.reveal+dt/.72);
    const reading = shortcut ? 0 : ramp(.517,.568,p)*(1-ramp(.58,.652,p));
    const visible=p>.918 ? "work" : reading>.18 ? "intro" : p<.143 ? "reel" : "flight";
    if(host.dataset.visible!==visible) host.dataset.visible=visible;
    ink("--reading", reading);
    ink("--lift",statement-p);
    ink("--intro-x",frame.x);
    ink("--intro-y",frame.y);
    ink("--work-ink",ramp(.87,.974,p));
    ink("--reel-ink",(1-ramp(.002,.184,p))*ramp(.58,.98,frame.opening));
    const switching = preview && section>0 && preview.section>0;
    ink("--caption-ink",switching ? 1-ramp(.04,.24,preview!.amount) : ramp(.65,.96,frame.sectionBlend)*ramp(.91,.992,p)*ramp(.66,.99,frame.reveal));
    const visual = preview && switching ? {
      ...frame, list:preview.items, category:preview.section, track:preview.index, flow:preview.index,
      leaving:{list:frame.list,track:frame.track,category:frame.category},
      sectionBlend:preview.amount, video:undefined, selected:preview.items[preview.index].slug, reveal:ramp(.4,.99,preview.amount)
    } : frame;
    try {
      const result = gpu.draw(visual);
      lettered=result?.lettered ?? "";
      advanceOpening(dt,result?.progress ?? 0);
      if (result?.ready) {
        if (!start) start = now;
        if (!host.dataset.webgl && (!waiting || (section<0 && !reduced))) host.dataset.webgl = "ready";
      }
      // Consume sustained frame pressure only. Ignore shader warm-up,
      // switching tabs and a single decoding spike on an image load.
      if (!waiting && !still && start && now - start > 1600 && delta < 110) {
        elapsed += delta;
        if (++samples === 60) {
          const mean = elapsed / samples;
          const next = mean > 25 ? Math.max(.82, quality - .12) : mean < 17.5 ? Math.min(1, quality + .06) : quality;
          if (next !== quality) { quality = next; resize(); }
          samples = elapsed = 0;
        }
      }
      if (choosing) return;
      if (!still || waiting || (result && result.progress<1) || (reduced && !hidden && !paused && target===0)) wake();
    } catch (error) { fallback(error); }
  }

  const init = () => {
    try { if(!liteMode) gpu=createRenderer(canvas,wake,frame.list,wrap(goal,frame.list.length)); }
    catch(error) { console.warn("Using the still exhibition",error); }
    staticPreview=!gpu;
    if(staticPreview && !onChoice) finish();
    resize();
  };
  const lost = (event:Event) => {
    event.preventDefault();
    // A restored WebGL context has no textures, buffers or programs.
    // Keep the stage covered until its new resources have passed the same checks.
    gpu?.dispose();
    gpu=null;
    delete host.dataset.webgl;
    // A lost context may never be restored on a memory-constrained device.
    if(touchDevice){
      staticPreview=true;
      delete host.dataset.visible;
      wake();
      return;
    }
    choosing=false;
    onChoice?.(false);
    sealedAt=0;
    startedAt=performance.now();
    sweepStart=0;
    delete readout.dataset.phase;
    if(!hidden){
      waiting=true;
      setFailed(false);
      setLoading(true);
      frame.progress=completion=percentage=start=0;
      frame.opening=section<0 && !reduced ? 0 : 1;
      readout.querySelector("span")!.textContent="00";
      readout.setAttribute("aria-valuenow","0");
      readout.setAttribute("aria-hidden","false");
      readout.style.removeProperty("--percent");
    }
  };
  const visibility = () => {
    previous = 0;
    if (document.hidden) {
      cancelAnimationFrame(id);
      id = 0;
    } else wake();
  };
  const pushCamera=(event:Event)=>{
    frame.dolly=(event as CustomEvent<number>).detail;
    wake();
  };
  canvas.addEventListener("project-dolly",pushCamera);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  document.addEventListener("visibilitychange", visibility);
  canvas.addEventListener("webglcontextlost", lost);
  if(!touchDevice) canvas.addEventListener("webglcontextrestored", init);
  // A cancelled StrictMode mount never compiles a second copy of the scene.
  const initID = requestAnimationFrame(init);

  return {
    enter() {
      if(!choosing) return;
      choosing=false;
      // The sound overlay now covers the logo. Start at the fully sealed
      // glass face and unfold the remaining panes as the overlay fades.
      frame.opening=reduced ? 1 : .49;
      completion=.085+frame.opening*(openingDuration-.085);
      onChoice=undefined;
      previous=0;
      if(!gpu || reduced) finish();
      else if(!document.hidden) {
        cancelAnimationFrame(id);
        render(performance.now());
      }
      wake();
    },
    set(view: View) {
      const { items, index, stop, blocked, clip, category } = view;
      reduced = view.reduced;
      frame.reel = view.reel;
      const destination=progressOf(view.section);
      if (destination!==target || preview) beginFlight(destination);
      const carried=preview?.section===view.section ? preview.amount : 0;
      preview=undefined;
      if (section!==view.section || index!==wrap(goal,items.length)) frame.reveal=carried ? ramp(.4,.99,carried) : 0;
      section=view.section;
      if (blocked) finish();
      if(reduced || section>=0) frame.opening=1;
      const replace = items !== frame.list;
      if (replace && !stop && !blocked && !hidden && section>0 && frame.gallery>.94) {
        const reverse = frame.leaving?.list===items;
        if(!reverse && frame.leaving && frame.sectionBlend<.43){
          // A second command can arrive before the incoming row is visible.
          // Keep the dominant row in motion and retarget its destination.
          frame.sectionBlend=Math.min(frame.sectionBlend,.26);
        }else{
          frame.leaving={ list:frame.list, track:frame.track, category:frame.category };
          rowVelocity=reverse ? -rowVelocity : 0;
          frame.sectionBlend=reverse ? 1-frame.sectionBlend : carried;
        }
      } else if (section<=0 || replace) {
        frame.leaving=undefined;
        frame.sectionBlend=1;
      }
      frame.category=category;
      video = clip;
      frame.list = items;
      paused = stop;
      hidden = blocked;
      const length = items.length;
      const step = index - wrap(goal, length);
      goal += Math.abs(step) > length / 2 ? step - Math.sign(step) * length : step;
      if (replace || hidden || stop) {
        goal = index;
        reset();
      }
      wake();
    },
    goToCards() {
      preview=undefined;
      if(frame.gallery>=1)return;
      beginFlight(1);
      travelTime=Math.min(travelTime,1.65);
      wake();
    },
    joinReel(progress:number,width:number,height:number) {
      frame.reelJoin={progress,width,height};
      ink("--stage-ui",1-ramp(0,.4,progress));
      wake();
    },
    clearGlass(entry:number) {
      if(frame.orbitEntry===entry)return;
      frame.orbitEntry=entry;
      const amount=ramp(0,.36,entry);
      frame.glassExit=amount;
      ink("--stage-ui",1-ramp(0,.53,amount));
      wake();
    },
    enteringGallery() {
      return !!gpu && !paused && !reduced && target===1 && flight<1 && travelTime>0;
    },
    fastForward(by:number) {
      if(by<0 && target===statement)return false;
      if (!gpu || hidden || paused || reduced || preview || flight===1 || !travelTime) return false;
      const continuing=by>0 ? depart<target : depart>target;
      const folding=target===statement && depart<target;
      if (!continuing || flight>(folding?.914:.83)) return false;
      // A second wheel stroke accelerates the same journey. Once the
      // heading is visible, the next stroke enters the gallery as usual.
      const length=target===1 ? 4.8 : folding ? (requestedPace===1 ? 8.5 : 5.6) : 4.2;
      requestedPace=Math.max(1,travelTime/length);
      return true;
    },
    point(x: number, y: number, over: -1 | 0 | 1 | null) {
      px = x / host.clientWidth - .5;
      py = (y - (parseFloat(host.style.getPropertyValue("--axis")) || host.clientHeight * .44)) / host.clientHeight;
      hasPointer = true;
      inside = over;
    },
    leave() { px = py = 0; hasPointer = false; inside = null; },
    scrub(next: Stop | undefined, fraction:number) {
      if (!next || fraction<=0) {
        if (preview) preview.goal=0;
        return;
      }
      if (reduced || paused || hidden || waiting || (frame.leaving && frame.sectionBlend<.88) || (!preview && frame.gallery!==target)) return;
      if (!preview || preview.section!==next.section) preview={...next,amount:0,goal:0};
      preview.goal=Math.min(1,fraction);
      wake();
    },
    wheel(offset?:number) {
      wheeling=offset!==undefined && !paused && !reduced;
      wheelOffset=wheeling ? offset! : 0;
    },
    drag(delta: number) {
      if (paused || reduced || frame.list.length===1) return;
      if (!dragging) origin = frame.track;
      dragging = true;
      frame.track = origin + clamp(delta, 5);
      velocity = 0;
    },
    release(speed: number) {
      if (!dragging) return;
      dragging = false;
      velocity = clamp(speed, 8);
      // A second swipe may have caught the previous spring mid-flight.
      return frame.track - goal;
    },
    dispose() {
      done = true;
      cancelAnimationFrame(initID);
      cancelAnimationFrame(id);
      observer.disconnect();
      canvas.removeEventListener("project-dolly",pushCamera);
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", init);
      fallback();
    }
  };
}
