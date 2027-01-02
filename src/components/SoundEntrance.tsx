import { VolumeX } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { setSound, soundEnabled, subscribeSound } from "./sound";

export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound,soundEnabled);
  return <button className="sound-toggle" aria-label="Site sound" aria-pressed={on}
    title={on ? "Mute sound" : "Enable sound"} onClick={()=>setSound(!on)}>
    {!on ? <VolumeX size={17} aria-hidden="true"/> : [0,1,2,3,4].map(i=><i key={i} style={{animationDelay: i*-.37+"s"}}/>)}
  </button>
}

function Surround(){
  return <svg className="surround" viewBox="-80 -80 160 160" aria-hidden="true" fill="none">
    <circle r="71" stroke="white" strokeOpacity=".55" pathLength="60" strokeDasharray="9.5 .5"/>
    <circle r="76" stroke="white" strokeOpacity=".24" pathLength="60" strokeDasharray="3 7"/>
    <circle cy="-71" r="2.6" fill="white"/>
  </svg>;
}

export function SoundEntrance({leaving,onEnter,onExit}:{leaving:boolean;onEnter:()=>void;onExit:()=>void}) {
  const timer = useRef(0);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function enter(on:boolean) {
    if(leaving) return;
    setSound(on);
    onEnter();
    timer.current=window.setTimeout(onExit,matchMedia("(prefers-reduced-motion: reduce)").matches?0:620);
  }
  return <section className="sound-entry" data-leaving={leaving} inert={leaving} aria-label="Sound preference">
    <button className="entry-orbit" onClick={()=>enter(true)}><Surround/><span>Enter <br/>with sound</span></button>
    <button className="entry-silent" onClick={()=>enter(false)}>Enter without sound</button>
  </section>;
}
