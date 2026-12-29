export const stride = 160;
const stageFor = (rail: HTMLElement) => rail.querySelector<HTMLElement>(".vertical-stage")!;
export const introDistance = (rail: HTMLElement) => Math.round(stageFor(rail).clientHeight * .5);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Keep a single set of media elements from the stack through the last project.
// Only the viewport measurement changes their underlying layout dimensions.
export function bindCards(rail: HTMLElement, startAtWork: boolean, reduced: boolean,
  onFocus: (index: number, changed: boolean) => void, onReel: (visible: boolean) => void, prepare: () => void) {
  const stage = stageFor(rail);
  const cards = Array.from(rail.querySelectorAll<HTMLAnchorElement>(".vertical-stage a"));
  let height = 0, width = 0, run = 0, size = 0, peek = 0, stackWidth = 0, gap = 0, safeBottom = 0;
  let frame = 0, lastTime = 0, lastFocus = -1, lastReel: boolean | undefined;
  let position = 0, lastProgress = -1;
  const scale = (n: number) => n === 0 ? 1 : Math.max(.13, .22 - (n - 1) * .045);
  const offsets = [0];
  function measure() {
    height = stage.clientHeight;
    width = stage.clientWidth;
    run = introDistance(rail);
    const compact = width <= 560 && height > width * 1.05;
    rail.dataset.compact = String(compact);
    size = Math.min(width * (compact ? .65 : Math.min(.38, .3125 + Math.max(0, 720 - width) / 2000)), height * .64);
    safeBottom = parseFloat(getComputedStyle(rail.querySelector(".reel-intro")!).paddingBottom) || 0;
    peek = Math.min(52, height * .058);
    stackWidth = Math.min(size, width * .405, 1.3 * Math.max(120, Math.min(width * .18, 210)));
    gap = Math.min(height * .025, 20);
    rail.style.setProperty("--run", run + "px");
    rail.style.setProperty("--card-size", size + "px");
    let top = (height - size * .75) / 2;
    offsets[0] = top;
    cards.forEach((a, i) => {
      if(lastFocus===-1)a.tabIndex=-1;
      a.dataset.offset = String(run + i * stride);
      offsets[i + 1] = offsets[i] + size * .75 * scale(i) + gap;
      top -= size * .75 * scale(i + 1) + gap;
      offsets[-i - 1] = top;
    });
  }

  // Cache authored values. WebKit normalizes filter strings on readback.
  const previous = cards.map(a=>({blur:-1,opacity:a.style.opacity,crop:-1,hidden:a.style.visibility==="hidden"}));
  let lastPainted = -1;
  function paint(y: number) {
    lastPainted = y;
    const p = clamp(y / run);
    const reel = p < .72;
    if (lastReel !== reel) { lastReel = reel; onReel(reel); }
    if(p!==lastProgress){
      lastProgress=p;
      rail.classList.toggle("at-reel", y < .5);
      rail.classList.toggle("show-details", p > .55);
      if (y > 0 && !rail.classList.contains("has-scrolled")) {
        rail.classList.add("has-scrolled");
        prepare();
      }
      rail.style.setProperty("--backdrop", String(1 - Math.pow(1 - clamp(p / .72), 2.4)));
      rail.style.setProperty("--cue", String(1 - smooth(clamp(p / .115))));
      rail.style.setProperty("--details", String(smooth(clamp((p - .55) / .39))));
    }
    const index = Math.max(0, Math.min(cards.length - 1, (y - run) / stride));
    const focus = Math.round(index);
    if (focus !== lastFocus) {
      if(lastFocus>=0)cards[lastFocus].tabIndex=-1;
      cards[focus].tabIndex=0;
      onFocus(focus, lastFocus !== -1);
      lastFocus = focus;
    }
    const base = Math.floor(index);
    const fraction = mix(index - base, smooth(index - base), .25);
    cards.forEach((a, i) => {
      const d = i - base;
      const w = size * mix(scale(Math.abs(d)), scale(Math.abs(d - 1)), fraction);
      const rest = mix(offsets[d], offsets[d - 1], fraction);
      const depth = Math.min(i, 6);
      // Stagger by distance, never a timer. Reversing input retraces the same pose.
      const t = clamp(p * (1 - depth * .105 * (1 - p)));
      const unfold = 1 - (1 - t) ** 2 * (1 + .95 * t);
      const startWidth = stackWidth * (1 - .105 * Math.min(i,2));
      const startTop = i < 3 ? height - safeBottom - peek - i * Math.min(14,peek*.29) : height + 18;
      const top = mix(startTop, rest, unfold);
      const state=previous[i];
      const hidden=top>height+24 || top+w*.75 < -24;
      if(hidden!==state.hidden){
        state.hidden=hidden;
        a.style.visibility=hidden?"hidden":"";
      }
      if(hidden && i!==focus) return;
      const k = mix(startWidth, w, unfold) / size;
      // Align all three centres until the narrow archive thumbnails peel away.
      const x = (width - size * k) / 2 - (size - w) * .5 * smooth(unfold);
      a.style.transform = `translate3d(${x}px,${top}px,0) scale(${k})`;
      const opacity=i>=3 && p<1 ? String(smooth(clamp((p-.09-depth*.045)/.43))) : "";
      if(state.opacity!==opacity) a.style.opacity=state.opacity=opacity;
      // Cache a few blur levels instead of rasterizing every photo at a
      // different blur radius on every scroll frame.

      const distance=Math.abs(i-index);
      const radius=distance<.72 ? 0 : distance<1.5 ? 2 : distance<2.5 ? 7 : 13;
      const blur=i===1||i===2 ? mix(i===1?3:5,radius,smooth(clamp(p*1.6))) : radius;
      const level=Math.round(blur*10);
      if(state.blur!==level){
        state.blur=level;
        a.style.filter=level ? "blur("+level/10+"px)" : "none";
      }
      if(i<3){
        // Keep the full 4:3 card. Centre the artwork within the visible part.
        const hidden = Math.max(0, size * .75 - (height - safeBottom * (1 - unfold) - top) / k);
        if(state.crop!==hidden){
          state.crop=hidden;
          if(hidden) a.style.setProperty("--crop-transform", "translate3d(0,"+(-hidden*.5)+"px,0)");
          else a.style.removeProperty("--crop-transform");
        }
      }
    });
  }

  // A short, frame-rate-independent filter absorbs wheel steps. There is no
  // queued momentum: the native scroll offset is always the latest target.
  function follow(now: number) {
    frame = 0;
    const delta = rail.scrollTop - position;
    const dt = Math.min(48, Math.max(1, now - lastTime));
    lastTime = now;
    const instant = reduced || Math.abs(delta) < .2 || rail.closest("[inert]") || rail.classList.contains("dragging");
    position = instant ? rail.scrollTop : position + delta * (1 - Math.exp(-dt / 19));
    if (position !== lastPainted) paint(position);
    if (!instant) frame = requestAnimationFrame(follow);
  }
  function scroll() {
    if (frame || rail.hasAttribute("data-frozen")) return;
    lastTime = performance.now() - 12;
    frame = requestAnimationFrame(follow);
  }
  function freeze() {
    // Stop at the interpolated pose the user actually pressed, even mid-snap.
    rail.dataset.frozen = "";
    cancelAnimationFrame(frame);
    frame = 0;
    rail.scrollTo({top:position,behavior:"instant"});
    sync();
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    position = rail.scrollTop;
    paint(position);
  }
  function resize() {
    if (!stage.clientHeight || !stage.clientWidth) return;
    // Preserve the rendered project even if the browser clamps scrollTop mid-fold.
    const oldRun = run;
    const y = position;
    measure();
    rail.scrollTop = y < oldRun ? y / oldRun * run : run + y - oldRun;
    sync();
  }
  measure();
  rail.scrollTop = startAtWork ? run : 0;
  sync();
  rail.addEventListener("scroll", scroll);
  rail.addEventListener("portfolio:sync", sync);
  rail.addEventListener("portfolio:freeze",freeze);
  const observer = new ResizeObserver(() => {
    if (stage.clientHeight !== height || stage.clientWidth !== width) resize();
  });
  observer.observe(stage);
  window.addEventListener("resize", resize);
  return () => {
    cancelAnimationFrame(frame);
    rail.removeEventListener("scroll", scroll);
    rail.removeEventListener("portfolio:sync", sync);
    rail.removeEventListener("portfolio:freeze",freeze);
    observer.disconnect();
    window.removeEventListener("resize", resize);
  };
}
