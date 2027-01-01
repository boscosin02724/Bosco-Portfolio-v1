import type { mountStage } from "./motion";

type Stage = ReturnType<typeof mountStage>;
type Drag = { id: number; x: number; y: number; previous: number; last: number; speed: number; outside: boolean; returning?: boolean; vertical?: boolean };
type Controls = {
  row: () => number;
  neighbour: (by: number) => Parameters<Stage["scrub"]>[0];
  step: (by: number) => void;
  section: (by: number) => void;
  jump: (end: boolean) => void;
};

export function bindGestures(root: HTMLElement, stage: Stage, controls: Controls) {
  let drag: Drag | null = null;
  let ignoreClick = false;
  let wheelSettled = false;
  let dx = 0, dy = 0, moved = false, lastWheel = 0, wheelStart = 0;
  let remainder=0, direction=0, wheelEnd=0, rate=0, lastSample=0;
  const settleWheel = () => {
    clearTimeout(wheelEnd);
    if(direction)stage.wheel();
    dx=dy=direction=remainder=rate=wheelEnd=0;
  };
  const outsideCards = (target: EventTarget | null) => !(target as Element).closest(".exhibit-art,.wing,.view-piece,.exhibit-caption");
  const locked = () => root.hasAttribute("data-frozen") || !!document.querySelector("dialog[open]");
  const navigate = (vertical: boolean, direction: number) => {
    if (vertical && !controls.row()) {
      if (!stage.fastForward(direction)) controls.section(direction);
    }
    else if (controls.row()) controls.step(direction);
  };
  // Lock the dominant axis for the entire trackpad gesture, including
  // its momentum tail. Both axes page the same rail in the gallery.
  const wheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey || locked() ||
        (event.target as Element).closest(".folio-options,.nav-info")) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1;
    const x = (event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) * unit;
    const y = (event.shiftKey ? 0 : event.deltaY) * unit;
    const now = performance.now();
    if(drag)return;
    const gap=now-lastWheel;
    lastWheel=now;
    const amount=Math.abs(y)>=Math.abs(x) ? y : x;
    // Tiny trackpad events can outlive the 95 ms snap timer. Don't count
    // them towards another 14 px gesture after the rail has settled.
    if(wheelSettled && gap<=150 && Math.abs(amount)<1.6)return;
    wheelSettled=false;
    const reverse=(direction || Math.sign(Math.abs(dy)>=Math.abs(dx)?dy:dx))*amount<0;
    if(gap>150 || (reverse && Math.abs(amount)>3)){
      settleWheel();
      moved=false;
      dx=dy=0;
    }
    // Consume the whole momentum tail of the gesture that entered the gallery.
    if(stage.enteringGallery()){
      settleWheel();
      moved=true;
      dx=x; dy=y;
      return;
    }
    if(!controls.row() || (moved && !direction)){
      if(moved)return;
      dx+=x; dy+=y;
      if(Math.abs(dy)>=23 && Math.abs(dy)>=Math.abs(dx)){
        navigate(true,Math.sign(dy));
        moved=true;
      }
      return;
    }
    if(!direction){
      dx+=x; dy+=y;
      const total=Math.abs(dy)>=Math.abs(dx)?dy:dx;
      if(dy < -Math.abs(dx) && outsideCards(event.target)){
        if(dy<=-23){
          controls.section(-1);
          moved=true;
        }
        return;
      }
      if(Math.abs(total)<14)return;
      direction=Math.sign(total);
      wheelStart=lastSample=now;
      // One short notch always lands on the adjacent print.
      controls.step(direction);
      stage.wheel(0);
    }else if(Math.sign(amount)===direction && Math.abs(amount)>=1.6){
      const dt=Math.max(5,Math.min(65,now-lastSample));
      lastSample=now;
      const gain=1+.85*Math.min(1,(now-wheelStart)/750);
      const distance=direction*Math.min(dt*.008,Math.abs(amount)*gain/235);
      rate+=(distance*1000/dt-rate)*(1-Math.exp(-dt/55));
      remainder+=distance;
      // Lead the spring as the wheel picks up speed. Commit the nearest
      // detent now so releasing never queues a delayed extra step.
      const projected=remainder+rate*.064;
      if(projected*direction>=.5){
        controls.step(direction);
        remainder-=direction;
      }
      stage.wheel(Math.max(-.5,Math.min(.5,remainder+rate*.064)));
    }else return;
    clearTimeout(wheelEnd);
    wheelEnd=window.setTimeout(()=>{
      settleWheel();
      wheelSettled=true;
    },95);
  };
  const key = (event: KeyboardEvent) => {
    if (event.metaKey || event.altKey || event.ctrlKey || locked() || root.querySelector(".folio-options,.nav-info")) return;
    settleWheel();
    if (event.key==="ArrowRight" || event.key==="ArrowLeft") navigate(false,event.key==="ArrowRight" ? 1 : -1);
    else if (event.key==="PageDown" || event.key==="ArrowDown") navigate(true,1);
    else if (event.key==="PageUp" || event.key==="ArrowUp") navigate(true,-1);
    else if (event.key==="Home" || event.key==="End") controls.jump(event.key==="End");
    else return;
    event.preventDefault();
  };
  const cardAt = (target: Element) => {
    if (target.closest(".exhibit-art")) return 0;
    if (target.closest(".wing") && Math.abs(Number(target.closest<HTMLElement>(".wing")?.dataset.offset))>1) return null;
    if (target.closest(".wing-left")) return -1;
    if (target.closest(".wing-right")) return 1;
    return null;
  };
  const down = (event: PointerEvent) => {
    ignoreClick = false;
    if (!event.isPrimary || event.button !== 0 || locked() || stage.enteringGallery() ||
      (event.target as Element).closest("button:not(.wing,.open-reel),nav,.view-piece,.exhibit-caption,.clearing-page a")) return;
    if (event.pointerType === "touch" && controls.row()) stage.point(event.clientX, event.clientY, cardAt(event.target as Element));
    settleWheel();
    drag = { outside: outsideCards(event.target), id: event.pointerId, x: event.clientX, y: event.clientY, previous: 0, last: event.timeStamp, speed: 0 };
  };
  const extent = (vertical: boolean) => controls.row()
    ? Math.max(145,Math.min(root.clientWidth*.37,root.clientHeight*.41))
    : vertical ? Math.min(380,root.clientHeight*.49) : root.clientWidth*.56;
  const point = (event: PointerEvent) => {
    if (!event.isPrimary || locked()) return;
    stage.point(event.clientX,event.clientY,controls.row() ? cardAt(event.target as Element) : null);
    if (!drag || drag.id !== event.pointerId) return;
    const x = drag.x-event.clientX, y = drag.y-event.clientY;
    if (drag.vertical === undefined) {
      if (Math.hypot(x,y)<6) return;
      drag.vertical = Math.abs(y)>Math.abs(x);
      drag.returning = !!controls.row() && drag.outside && drag.vertical && y<0;
      root.setPointerCapture(event.pointerId);
      root.dataset.dragging = "";
    }
    const delta = (drag.vertical ? y : x)/extent(drag.vertical);
    const dt = Math.max(6,event.timeStamp-drag.last);
    drag.speed = .37*drag.speed + .63*(delta-drag.previous)*1000/dt;
    drag.last = event.timeStamp;
    drag.previous = delta;
    if (drag.returning) stage.scrub(controls.neighbour(-1),Math.max(0,-delta));
    else if (drag.vertical && !controls.row()) stage.scrub(controls.neighbour(Math.sign(delta)),Math.min(1,Math.abs(delta)));
    else if (controls.row()) stage.drag(delta);
  };
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.vertical !== undefined) {
      ignoreClick = true;
      const speed = event.timeStamp - drag.last > 85 ? 0 : drag.speed;
      const delta = drag.previous;
      const dir = Math.abs(delta)>.22 ? Math.sign(delta) : Math.abs(speed)>.69 ? Math.sign(speed) : 0;
      const commit=event.type==="pointerup" && !locked();
      if(drag.returning){
        if(commit && dir<0) controls.section(-1);
        stage.scrub(undefined,0);
      }else if(controls.row()){
        const offset=stage.release(commit ? speed : 0) ?? Math.max(-5,Math.min(5,delta));
        // Keep the original spring velocity. Only prevent a fast lift from
        // projecting two extra cards beyond the one under the finger.
        const momentum=Math.max(-1,Math.min(1,speed*.15));
        const steps=Math.round(offset+momentum);
        const nudge=offset*dir>0 && (Math.abs(offset)>.22 || Math.abs(speed)>.69);
        if(commit && steps) controls.step(steps);
        else if(commit && nudge) controls.step(dir);
      }else if(drag.vertical){
        if(commit && dir)navigate(true,dir);
        stage.scrub(undefined,0);
      }
    }
    if (event.pointerType === "touch") stage.leave();
    drag=null;
    delete root.dataset.dragging;
  };
  const click = (event: MouseEvent) => {
    if (ignoreClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
      ignoreClick=false;
    }
  };
  const controller = new AbortController();
  const options = { signal: controller.signal };
  root.addEventListener("wheel", wheel, { ...options, passive: false });
  root.addEventListener("pointerdown", down, options);
  root.addEventListener("pointermove", point, options);
  root.addEventListener("pointerleave", stage.leave, options);
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
  root.addEventListener("click", click, { ...options, capture: true });
  window.addEventListener("keydown", key, options);
  return () => {
    controller.abort();
    settleWheel();
    if (drag) { stage.release(0); stage.scrub(undefined,0); }
    delete root.dataset.dragging;
    stage.leave();
  };
}

