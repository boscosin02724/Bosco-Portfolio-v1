// A wheel burst gets a single finite impulse. Momentum events may not extend
// the return phase. Touch pull follows the finger until release or cancellation.
export function bindRebound(rail: HTMLElement) {
  const targets = Array.from(rail.querySelectorAll<HTMLElement>(".vertical-stage,.index-title,.index-meta"));
  let previous = rail.scrollTop, lastWheel = -Infinity, lastY = 0, pull = 0;
  let touching = false, fallback = 0;
  let animations: Animation[] = [];
  const limit = () => Math.min(72, rail.clientHeight * .095);
  const atEnd = () => rail.scrollHeight - rail.clientHeight - rail.scrollTop <= 1;
  function reset() {
    clearTimeout(fallback);
    animations.forEach(a=>a.cancel());
    animations=[];
    pull=0;
    touching=false;
    targets.forEach(t=>t.style.removeProperty("translate"));
  }
  function rebound(distance:number, held=false) {
    reset();
    const translate=(n:number)=>"0 "+(distance*n)+"px";
    const frames = [
      {translate:translate(-1),offset:.23,easing:"cubic-bezier(.24,0,.22,1)"},
      {translate:translate(.045),offset:.72,easing:"ease-in-out"},
      {translate:translate(0),offset:1}
    ];
    if(held) frames[0].offset=0;
    else frames.unshift({translate:translate(0),offset:0,easing:"cubic-bezier(.18,.65,.3,1)"});
    animations=targets.map(node=>node.animate(frames,{duration:held?380:490}));
  }
  function impulse(delta:number) {
    const now=performance.now();
    const quiet=now-lastWheel>145;
    lastWheel=now;
    if(!quiet || delta<1 || animations.some(a=>a.playState==="running"))return;
    rebound(Math.min(limit(),12+Math.sqrt(delta)*3.6));
  }
  function scroll(){
    const y=rail.scrollTop,delta=y-previous;
    previous=y;
    if(rail.hasAttribute("data-frozen"))return;
    if(!atEnd()){
      if(animations.length||pull)reset();
      lastWheel=-Infinity;
    }else if(delta>0 && !touching)impulse(delta);
  }
  function wheel(e:WheelEvent){
    if(e.ctrlKey||e.metaKey||rail.hasAttribute("data-frozen")||!atEnd())return;
    if(e.deltaY>0)impulse(e.deltaY*(e.deltaMode?16:1));
    else if(e.deltaY<0)reset();
  }
  function start(e:TouchEvent){reset();touching=true;lastY=e.touches[0].clientY}
  function move(e:TouchEvent){
    const y=e.touches[0].clientY, delta=lastY-y;
    lastY=y;
    if(!atEnd()||e.touches.length!==1||rail.hasAttribute("data-frozen"))return;
    touching=true;
    pull=Math.max(0,pull+delta);
    const offset=limit()*(1-Math.exp(-pull*.48/limit()));
    targets.forEach(t=>t.style.translate="0 "+(-offset)+"px");
    clearTimeout(fallback);
    fallback=window.setTimeout(end,650);
  }
  function end(){
    touching=false;
    if(pull)rebound(limit()*(1-Math.exp(-pull*.48/limit())),true);
    else targets.forEach(t=>t.style.removeProperty("translate"));
  }
  const controller=new AbortController();
  const options={passive:true,signal:controller.signal};
  rail.addEventListener("scroll",scroll,options);
  rail.addEventListener("wheel",wheel,options);
  rail.addEventListener("touchstart",start,options);
  rail.addEventListener("touchmove",move,options);
  rail.addEventListener("touchend",end,options);
  rail.addEventListener("touchcancel",end,options);
  rail.addEventListener("portfolio:freeze",reset,options);
  window.addEventListener("blur",reset,options);
  document.addEventListener("visibilitychange",reset,options);
  return ()=>{controller.abort();reset()};
}
