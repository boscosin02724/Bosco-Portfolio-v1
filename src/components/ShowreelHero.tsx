import { useEffect, useRef, useState } from "react";

export function ShowreelHero() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (preference.matches) el.pause();
      else void el.play().catch(() => {});
    };
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  return <header className="studio-hero" id="top">
    <video ref={video} src="/showreel.mp4" poster="/storytelling/artscroll-poster.svg" muted loop playsInline preload="auto" aria-label="Bosco Sin design showreel" onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    <p>Multidisciplinary designer<br/>working with AI, motion &amp; 3D.</p>
    <h1 aria-label="Bosco Sin"><span><b>Bosco</b></span><span><b>Sin</b></span></h1>
    <button className="reel-toggle" onClick={() => {const el=video.current;if(el?.paused) void el.play().catch(()=>{});else el?.pause();}}>{playing ? "Pause" : "Play"} reel</button>
  </header>;
}
