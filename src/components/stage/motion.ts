import { loadingFlow } from "./loadingFlow";
import type { Exhibit } from "../catalog";
import { createRenderer, wrap, type Frame } from "./renderer";

const approach = (x: number, y: number, factor: number) => x + (y - x) * factor;
const clamp = (x: number, limit = 1) => Math.max(-limit, Math.min(limit, x));

// Damped step response solved analytically. The gesture stays under the
// finger, then follows its release velocity, even on a slow or 120 Hz panel.
function spring(x: number, v: number, goal: number, dt: number) {
  const decay = 10.8, frequency = 7.4;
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
                           loading: boolean, onReady: () => void, onFilm: (playing:boolean) => void) {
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
    const duration=shortcut ? 6.1 : crossing ? (destination<depart ? 11.4 : 14.4)
      : destination<depart ? 18.6 : 26.4;
    travelTime=Math.max(.24,duration*Math.abs(destination-depart));
    target=destination;
  };
  let preview: Preview | undefined;
  let rowVelocity=0;
  const ink = (key:string, value:number) => {
    const v=value.toFixed(3);
    if (host.style.getPropertyValue(key)!==v) host.style.setProperty(key,v);
  };
  let flow = loading ? loadingFlow(readout.querySelector("canvas")!) : undefined;
  let waiting = loading, elapsedLoading = 0, completion = 0, percentage = 0;
  const frame: Frame = {
    gallery:target, reveal:0, progress:loading?0:1, opening:loading?0:1,
    list, category, scenery:category, sectionBlend: 1, time: 0, track: position, flow: position, direction: 0,
    x: 0, y: 0, hover: 0, left: 0, right: 0, idle: 1, arrival: 1,
    trailX: 0, trailY: 0, presence: 0, impulse: 0
  };
  let gpu: ReturnType<typeof createRenderer> = null;
  let goal = position, velocity = 0, dragging = false, origin = position;
  let px = 0, py = 0, inside: -1 | 0 | 1 | null = null, hasPointer = false;
  let id = 0, previous = 0, start = 0, paused = false, hidden = false, done = false;
  let samples = 0, elapsed = 0, quality = 1;
  let reduced = false;
  const finish = () => {
    if (!waiting || done) return;
    waiting = false;
    flow = undefined;
    const overlay=readout.querySelector("canvas")!;
    overlay.width=overlay.height=1;
    onReady();
  };
  function advanceOpening(dt: number, ready: number) {
    if (!waiting) return;
    elapsedLoading += dt;
    // Smooth discrete readiness steps. Never advance past an asset we
    // have not received. Slow or blocked media can still use the poster.
    const next = elapsedLoading>4.6 ? 1 : Math.min(ready, frame.progress + dt*(.92-.46*frame.progress));
    frame.progress = Math.max(frame.progress,next);
    const value = Math.floor(100*frame.progress+.0001);
    if (percentage!==value) {
      percentage=value;
      readout.querySelector("span")!.textContent=String(value).padStart(2,"0");
      readout.setAttribute("aria-valuenow",String(value));
    }
    if (percentage===100) {
      completion+=dt;
      // Start the reel behind the disc so the two scenes overlap.
      frame.opening=ramp(.12,1.38,completion);
      const zoom=ramp(0,1.4,completion);
      readout.style.setProperty("--zoom",String(1+zoom*.48+zoom**3*3.2));
      readout.style.setProperty("--disc-ink",String(1-ramp(.34,1.16,completion)));
      readout.style.setProperty("--veil",String(1-ramp(.23,1.3,completion)));
    } else {
      readout.style.setProperty("--zoom",String(1-.035*Math.sin(Math.PI*frame.progress)**2));
    }
    flow?.(elapsedLoading,Math.min(1,completion/1.48));
    if (completion>=1.48) finish();
  }
  let video: HTMLVideoElement | undefined;
  const wake = () => {
    if (!id && !document.hidden && !done) id = requestAnimationFrame(render);
  };
  const reset = () => {
    frame.track = frame.flow = goal;
    dragging = false;
    frame.direction = velocity = frame.hover = frame.left = frame.right = 0;
    previous = 0;
  };
  const fallback = (error?: unknown) => {
    if (error) console.warn("Using the still exhibition", error);
    if(!done && projecting) { projecting=false; onFilm(false); }
    for(const name of ["--reading","--lift","--work-ink","--reel-ink","--caption-ink"])
      host.style.removeProperty(name);
    delete host.dataset.webgl;
    delete host.dataset.visible;
    finish();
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
    if (!gpu || document.hidden || done) return;
    const delta = previous ? now - previous : 16.667;
    const dt = Math.min(.064, delta / 1000);
    previous = now;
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
      frame.scenery=frame.category;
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
      const tracking=preview && section>0 && preview.section>0;
      const sceneGoal=preview && tracking
        ? approach(frame.category,preview.section,preview.amount) : frame.category;
      frame.scenery=Math.abs(sceneGoal-frame.scenery)<.003
        ? sceneGoal : approach(frame.scenery,sceneGoal,1-Math.exp(-dt*(tracking ? 34 : 5.6)));
      if (!dragging) {
        [frame.track, velocity] = spring(frame.track, velocity, goal, dt);
        if (Math.abs(goal - frame.track) < .00025 && Math.abs(velocity) < .002) {
          frame.track = goal;
          velocity = 0;
        }
      }
      // The set and the point cloud catch up a fraction after the glass.
      const last = frame.flow;
      frame.flow = approach(last, frame.track, 1 - Math.exp(-dt * (dragging ? 17 : 6.6)));
      if (Math.abs(goal - frame.flow) < .0003 && frame.track === goal) frame.flow = goal;
      frame.direction = approach(frame.direction, clamp((frame.flow - last) / dt * .43), 1 - Math.exp(-dt * 24));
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
      const active = inside === side && !preview && !dragging && Math.abs(frame.track - goal) < .08;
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
    if(projecting!==(p<.19)) {
      projecting=p<.19;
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
    ink("--reel-ink",(1-ramp(.002,.184,p))*ramp(.26,.79,frame.opening));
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
        if (!host.dataset.webgl) host.dataset.webgl = "ready";
      }
      // Consume sustained frame pressure only. Ignore shader warm-up,
      // switching tabs and a single decoding spike on an image load.
      if (!still && start && now - start > 1600 && delta < 110) {
        elapsed += delta;
        if (++samples === 60) {
          const mean = elapsed / samples;
          const next = mean > 25 ? Math.max(.82, quality - .12) : mean < 17.5 ? Math.min(1, quality + .06) : quality;
          if (next !== quality) { quality = next; resize(); }
          samples = elapsed = 0;
        }
      }
      if (!still || waiting || (reduced && !hidden && !paused && target===0)) wake();
    } catch (error) { fallback(error); }
  }

  const init = () => {
    try { gpu = createRenderer(canvas, wake); if(!gpu) finish(); resize(); }
    catch (error) { fallback(error); }
  };
  const lost = (event: Event) => { event.preventDefault(); fallback(); };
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
  canvas.addEventListener("webglcontextrestored", init);
  // A cancelled StrictMode mount never compiles a second copy of the scene.
  const initID = requestAnimationFrame(init);

  return {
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
      if (section>=0 || blocked || reduced || stop) finish();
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
      if(section<=0 || frame.gallery<.94){
        frame.scenery=category;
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
    fastForward(by:number) {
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
    drag(delta: number) {
      if (paused || reduced || frame.list.length===1) return;
      if (!dragging) origin = frame.track;
      dragging = true;
      frame.track = origin + clamp(delta, 1.06);
      velocity = 0;
    },
    release(speed: number) {
      if (!dragging) return;
      dragging = false;
      velocity = clamp(speed, 3.65);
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
