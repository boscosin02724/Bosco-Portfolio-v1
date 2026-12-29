import { ArrowDown, ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { landscape, portrait, type Sheet } from "./stage/panes";

// Reuse the projection masks when WebGL is unavailable.
const edges = (sheets: Sheet[]) => sheets.map(([x,y,w,h]) =>
  `M${x} ${y}h${w}v${h}h${-w}Z`
).join(" ");
const wide = edges(landscape), tall = edges(portrait);

type Props = {
  video: RefObject<HTMLVideoElement | null>;
  shown: boolean; projecting: boolean; blocked: boolean; loading: boolean; paused: boolean;
  pause: (value: boolean) => void;
  enter: () => void; play: () => void;
};

// This is the sole preview decoder. WebGL uses its frames as a texture,
// while the same element stays usable if the context is unavailable.
export function CoverReel({ video, shown, projecting, blocked, loading, paused, pause, enter, play }: Props) {
  const [src]=useState(()=>matchMedia("(max-width:760px), (max-height:520px)").matches ? "/short2-1280.mp4" : "/short2-1920.mp4");
  const [failed, fail] = useState(false);
  const [loaded, load] = useState(shown && !blocked);
  useEffect(() => { if (shown && !blocked) load(true); },[shown,blocked]);
  useEffect(() => {
    if(!loaded) return;
    const film=video.current!;
    let fresh=true;
    const sync=() => {
      if(!projecting || blocked || loading || paused || failed || document.hidden) film.pause();
      else void film.play().catch(()=>{ if(fresh && !document.hidden) pause(true); });
    };
    sync();
    document.addEventListener("visibilitychange",sync);
    return () => { fresh=false; document.removeEventListener("visibilitychange",sync); };
  },[video,loaded,projecting,blocked,loading,paused,failed,pause]);
  return <section className="cover-reel" inert={!shown || loading} aria-hidden={!shown || loading} aria-label="Bosco Sin showreel">
    <div className="reel-projection" aria-hidden="true">
      <video ref={video} src={loaded?src:undefined} muted playsInline loop preload="auto" aria-hidden="true"
      poster="/thumbs/reel-cover.jpg" onError={event=>{ if(event.currentTarget.error) fail(true); }}/>
      <svg viewBox="0 0 1 1" preserveAspectRatio="none">
        <defs>
          <clipPath id="reel-wide" clipPathUnits="objectBoundingBox"><path d={wide}/></clipPath>
          <clipPath id="reel-tall" clipPathUnits="objectBoundingBox"><path d={tall}/></clipPath>
          <linearGradient id="rim-light" x2="1" y2=".52">
            <stop stopColor="#f7e9dc"/><stop offset=".5" stopColor="#d3e5ff" stopOpacity=".36"/>
            <stop offset="1" stopColor="#eef5ff"/>
          </linearGradient>
        </defs>
        <path className="rim-wide" d={wide} vectorEffect="non-scaling-stroke"/>
        <path className="rim-tall" d={tall} vectorEffect="non-scaling-stroke"/>
      </svg>
    </div>
    <button className="open-reel" aria-label="Play full showreel" onClick={play}/>
    <div className="reel-actions">
      <button onClick={play}>Bosco Sin <i/> Showreel <ArrowUpRight size={15}/></button>
      <button className="enter-projects" onClick={enter}>Scroll to explore <ArrowDown size={16}/></button>
      {failed ? <button onClick={play}>Full reel <Play size={14}/></button> :
        <button className="reel-playback" onClick={()=>pause(!paused)}
          aria-label={paused ? "Play preview" : "Pause preview"}>
          {paused ? <Play size={14}/> : <Pause size={14}/>} {paused ? "Play" : "Pause"}
        </button>}
    </div>
  </section>;
}
