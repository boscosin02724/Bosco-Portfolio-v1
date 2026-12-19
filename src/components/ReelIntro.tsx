import { ArrowDown, RotateCw } from "lucide-react";
import { ReelCounter, useReelProgress } from "./ReelCounter";
import { useCallback, useEffect, useRef, useState } from "react";
import "./reel-intro.css";

export function ReelIntro({visible, enter}: {
  visible: boolean;
  enter: () => void;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const source = useRef("");
  useEffect(() => () => { if(source.current) URL.revokeObjectURL(source.current); }, []);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"loading"|"ready"|"error">("loading");
  const [attempt, retry] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  const [complete,setComplete] = useState(false);
  const finish = useCallback(()=>setComplete(true),[]);
  const shown = useReelProgress(progress,visible && status!=="error" && !complete,finish);
  const ready = status === "ready" && (complete || matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (!visible || status !== "loading") return;
    setProgress(0);
    const video = player.current!;
    const request = new XMLHttpRequest();
    let timeout = 0;
    let url = "";
    function fail() {
      request.abort();
      setStatus("error");
    }
    function watchdog() {
      clearTimeout(timeout);
      timeout = window.setTimeout(fail, 20000);
    }
    const mobile = matchMedia("(max-width: 760px), (pointer: coarse) and (max-height: 550px)").matches;
    request.open("GET", mobile ? "/short2-1280.mp4" : "/short2-1920.mp4");
    request.responseType = "blob";
    request.onprogress = e => {
      watchdog();
      // Encoded file sizes for hosts that omit Content-Length.
      const total = e.lengthComputable ? e.total : (mobile ? 9938501 : 18466242);
      setProgress(Math.min(99, Math.floor(e.loaded * 100 / total)));
    };
    request.onerror = fail;
    request.onload = () => {
      if (request.status !== 200) return fail();
      watchdog();
      url = URL.createObjectURL(request.response);
      video.preload = "auto";
      video.oncanplay = () => {
        clearTimeout(timeout);
        video.oncanplay = null;
        source.current = url;
        setProgress(100);
        setStatus("ready");
      };
      video.onerror = fail;
      video.src = url;
      video.load();
    };
    watchdog();
    request.send();
    return () => {
      clearTimeout(timeout);
      request.abort();
      video.oncanplay = video.onerror = null;
      // Keep the decoded source while the archive is open.
      if (url && source.current !== url) URL.revokeObjectURL(url);
    };
  }, [visible, status, attempt]);

  useEffect(() => {
    const video = player.current!;
    if (visible && ready && !paused) void video.play().catch(() => setPaused(true));
    else video.pause();
  }, [visible, ready, paused]);

  return <section className="reel-intro" aria-label="Bosco Sin showreel">
    <video inert={!ready} ref={player} playsInline muted loop aria-label="Selected work by Bosco Sin"
      onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
    <h1 className="sr-only">Bosco Sin</h1>
    <div inert={!ready} className="reel-bottom">
      <a href="/showreel.mp4">full showreel</a>
      <button className="reel-cue" onClick={enter}>scroll to projects <ArrowDown className="folio-icon" aria-hidden="true" /></button>
      <button onClick={()=>setPaused(playing)}>{playing ? "pause" : "play"}</button>
    </div>
    <div className="reel-loader" data-ready={ready} inert={ready}>
      <div className="reel-meter">
        {status==="error" ? <button onClick={()=>{setProgress(0);setStatus("loading");retry(n=>n+1)}}>Retry <RotateCw className="folio-icon" aria-hidden="true" /></button> :
        <ReelCounter value={complete ? 100 : shown}/>}
      </div>
      <div className="reel-bottom">
        <span>{status==="error" ? "Video unavailable" : "Loading reel"}</span>
        <button onClick={enter}>Skip to projects <ArrowDown className="folio-icon" aria-hidden="true" /></button>
      </div>
      {status!=="error" && <LoadingBar value={complete ? 100 : shown}/>}
    </div>
  </section>;
}

// Three staggered rows settle into a solid strip behind the moving edge.
function LoadingBar({value}:{value:number}) {
  return <div className="reel-blocks" aria-hidden="true">
    {Array.from({length:40},(_,i)=>{
      const filled=(i+1)*2.5<=value;
      return <span key={i} data-filled={filled}>
        {[0,1,2].map(row=><i key={row} style={{
          transitionDelay:filled ? (i%10)*16+((i*7+row*5)%11)*9+"ms" : "0ms",
          animationDelay:-((i*17+row*29)%47)*31+"ms"
        }}/>)}
      </span>;
    })}
  </div>;
}
