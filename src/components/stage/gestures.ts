import type { mountStage } from "./motion";

type Stage = ReturnType<typeof mountStage>;
type Drag = { id: number; x: number; y: number; previous: number; last: number; speed: number; picker:boolean; vertical?: boolean };
type Controls = {
  row: () => number;
  neighbour: (by: number) => Parameters<Stage["scrub"]>[0];
  step: (by: number) => void;
  section: (by: number) => void;
  jump: (end: boolean) => void;
};

export function bindGestures(root: HTMLElement, stage: Stage, controls: Controls) {
  const picker=root.querySelector<HTMLElement>(".category-tools");
  let drag: Drag | null = null;
  let ignoreClick = false;
  let dx = 0, dy = 0, moved = false, lastWheel = 0;
  const locked = () => root.hasAttribute("data-frozen") || !!document.querySelector("dialog[open]");
  const navigate = (vertical: boolean, direction: number) => {
    if (vertical) {
      if (!stage.fastForward(direction)) controls.section(direction);
    }
    else if (controls.row()) controls.step(direction);
  };
  // Lock the dominant axis for the entire trackpad gesture, including
  // its momentum tail. A diagonal flick must never cross two categories.
  const wheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey || locked() ||
        (event.target as Element).closest(".folio-options,.nav-info")) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1;
    const x = (event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) * unit;
    const y = (event.shiftKey ? 0 : event.deltaY) * unit;
    const now = performance.now();
    const reverse = (Math.abs(x)>Math.abs(y) ? dx*x<0 : dy*y<0) && Math.max(Math.abs(x),Math.abs(y))>12;
    if (now-lastWheel>142 || reverse) { dx=dy=0; moved=false; }
    lastWheel=now;
    if (moved) return;
    dx+=x;
    dy+=y;
    if (Math.max(Math.abs(dx),Math.abs(dy))<23) return;
    const vertical = Math.abs(dy)>=Math.abs(dx);
    navigate(vertical, Math.sign(vertical ? dy : dx));
    moved=true;
  };
  const key = (event: KeyboardEvent) => {
    if (event.metaKey || event.altKey || event.ctrlKey || locked() || root.querySelector(".folio-options,.nav-info")) return;
    if (event.key==="ArrowRight" || event.key==="ArrowLeft") navigate(false,event.key==="ArrowRight" ? 1 : -1);
    else if (event.key==="PageDown" || event.key==="ArrowDown") navigate(true,1);
    else if (event.key==="PageUp" || event.key==="ArrowUp") navigate(true,-1);
    else if (event.key==="Home" || event.key==="End") controls.jump(event.key==="End");
    else return;
    event.preventDefault();
  };
  const cardAt = (target: Element) => {
    if (target.closest(".exhibit-art")) return 0;
    if (target.closest(".wing-left")) return -1;
    if (target.closest(".wing-right")) return 1;
    return null;
  };
  const down = (event: PointerEvent) => {
    ignoreClick = false;
    if (!event.isPrimary || event.button !== 0 || locked() ||
      (event.target as Element).closest("button:not(.wing,.open-reel,.category-row),nav,.view-piece,.exhibit-caption,.clearing-page a")) return;
    if (event.pointerType === "touch" && controls.row()) stage.point(event.clientX, event.clientY, cardAt(event.target as Element));
    drag = { picker:!!(event.target as Element).closest(".category-tools"), id: event.pointerId, x: event.clientX, y: event.clientY, previous: 0, last: event.timeStamp, speed: 0 };
  };
  const extent = (vertical: boolean) => vertical ? Math.min(380,root.clientHeight*.49) : root.clientWidth*.56;
  const point = (event: PointerEvent) => {
    if (!event.isPrimary || locked()) return;
    stage.point(event.clientX,event.clientY,controls.row() ? cardAt(event.target as Element) : null);
    if (!drag || drag.id !== event.pointerId) return;
    const x = drag.x-event.clientX, y = drag.y-event.clientY;
    if (drag.vertical === undefined) {
      if (Math.hypot(x,y)<6) return;
      drag.vertical = drag.picker || Math.abs(y)>Math.abs(x);
      root.setPointerCapture(event.pointerId);
      root.dataset.dragging = "";
    }
    const delta = (drag.vertical ? y : x)/(drag.picker ? 48 : extent(drag.vertical));
    if(drag.vertical && controls.row()>0){
      const offset=controls.neighbour(Math.sign(delta)) ? Math.max(-1,Math.min(1,delta)) : 0;
      picker?.style.setProperty("--wheel-offset",String(offset));
    }
    const dt = Math.max(6,event.timeStamp-drag.last);
    drag.speed = .37*drag.speed + .63*(delta-drag.previous)*1000/dt;
    drag.last = event.timeStamp;
    drag.previous = delta;
    if (drag.vertical) stage.scrub(controls.neighbour(Math.sign(delta)),Math.min(1,Math.abs(delta)));
    else if (controls.row()) stage.drag(delta);
  };
  const release = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.vertical !== undefined) {
      ignoreClick = true;
      const speed = event.timeStamp - drag.last > 85 ? 0 : drag.speed;
      const delta = drag.previous;
      const dir = Math.abs(delta)>.22 ? Math.sign(delta) : Math.abs(speed)>.69 ? Math.sign(speed) : 0;
      if (event.type==="pointerup" && !locked() && dir) navigate(drag.vertical,dir);
      if (drag.vertical) stage.scrub(undefined,0);
      else stage.release(event.type==="pointerup" ? speed : 0);
    }
    if (event.pointerType === "touch") stage.leave();
    drag=null;
    picker?.style.removeProperty("--wheel-offset");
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
    if (drag) { stage.release(0); stage.scrub(undefined,0); }
    picker?.style.removeProperty("--wheel-offset");
    delete root.dataset.dragging;
    stage.leave();
  };
}

