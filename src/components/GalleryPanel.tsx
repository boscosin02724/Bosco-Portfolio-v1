import { ArrowLeft, X, LayoutDashboard, Grid2x2, List } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CaseNav } from "./CaseNav";
import { brands } from "./stage/imprints";
import { groups, collection, number, filmFor, rows, posterFor, linkTo } from "./catalog";
import { openProject } from "./openProject";
import { IndexAtmosphere } from "./IndexAtmosphere";

// Square crops for photographic details, original framing for designed covers.
const squareCovers = new Set(["bosideng-50th-anniversary-exhibition","buccellati-hj-vip-dinner","photographic-art"]);
const views = { Masonry:LayoutDashboard, Grid:Grid2x2, List };
type View=keyof typeof views;

export type Panel = "projects" | "reel";
type PanelProps = {
  panel: Panel;
  joinReel: (progress:number,width:number,height:number) => void;
  moveGlass: (exit:number, opaque:boolean) => void;
  initial: number;
  close: () => void;
  home: () => void;
};

export function GalleryPanel({ panel, initial, close, home, moveGlass, joinReel }: PanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reversing = useRef<boolean | null>(null);
  const retract=useRef<null | (()=>void)>(null);
  const back = () => {
    if(panel==="reel" && retract.current){retract.current();return}
    if(panel==="projects" && reversing.current!==null && !matchMedia("(prefers-reduced-motion: reduce)").matches) reversing.current=true;
    else close();
  };
  const reel = useRef<HTMLVideoElement>(null);
  const [saved] = useState(()=>panel==="projects" ? history.state?.works : undefined);
  const [filter, choose] = useState<number>(saved?.filter ?? initial);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>(saved?.view ?? "Grid");
  const items = rows[filter];
  const resetIndex = () => {
    choose(0);
    dialog.current?.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    if (saved) modal.scrollTop=saved.scroll;
    let frame=0;
    if(panel==="reel"){
      const video=reel.current!;
      const player=modal.querySelector<HTMLElement>(".panel-inner")!;
      const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
      let progress=reduced ? 1 : 0, last=performance.now(), returning=false, started=false;
      // The live glass and native controls share one reversible playhead.
      const draw=(now:number)=>{
        const dt=Math.max(0,Math.min(64,now-last));
        last=now;
        progress=Math.max(0,Math.min(1,progress+dt/(returning ? -920 : 1140)));
        const t=Math.max(0,Math.min(1,(progress-.73)/.27));
        const blend=t*t*(3-2*t);
        joinReel(progress,modal.offsetWidth/innerWidth,modal.offsetHeight/innerHeight);
        player.style.opacity=String(blend);
        player.style.transform="scale("+(.87+.13*Math.min(1,t*1.6))+")";
        modal.style.setProperty("--veil",String(blend));
        if(!started && !returning && progress>=.82){
          started=true;
          void video.play().catch(()=>{});
        }
        if(returning && progress===0){close();return}
        if(returning || progress<1)frame=requestAnimationFrame(draw);
      };
      if(!reduced)retract.current=()=>{
        if(returning)return;
        video.pause();
        returning=true;
        last=performance.now();
        cancelAnimationFrame(frame);
        frame=requestAnimationFrame(draw);
      };
      draw(last);
    }
    return () => {
      cancelAnimationFrame(frame);
      retract.current=null;
      if(panel==="reel")joinReel(0,1,1);
      modal.close();
    };
  }, [panel, close, saved, joinReel]);
  return createPortal(
    <dialog ref={dialog} className={"studio-dialog panel-" + panel}
      data-lenis-prevent aria-label={panel === "projects" ? "Project index" : "Showreel"}
      onCancel={e => { e.preventDefault(); back(); }}
      onClick={e => { if (e.target === e.currentTarget) back(); }}>
      {panel==="projects" && <>
        <IndexAtmosphere restored={!!saved} reversing={reversing} finish={close} moveGlass={moveGlass}/>
        <div><CaseNav choose={resetIndex} onHome={()=>{
          // Prepare the reel behind the sky, then fly back using Back's clock.
          home();
          back();
        }}/></div>
      </>}
      <div className="panel-inner">
        {panel==="projects" && <button className="panel-close" onClick={back}><ArrowLeft size={16}/>Back</button>}
        <header>
          <h2>{panel === "projects" ? <>Works<sup>[ {String(items.length).padStart(2,"0")} ]</sup></> : "Showreel"}</h2>
          {panel==="reel" && <button className="panel-close" onClick={back}>Close <X size={19}/></button>}
        </header>
        {panel === "projects" ? <>
          <div className="index-controls">
            <div role="group" aria-label="Filter by discipline">
              <div>Service</div>
              <div>{groups.map((label, i) => <button key={label} aria-pressed={filter === i}
                onClick={() => choose(i)}>{label}</button>)}</div>
            </div>
            <div role="group" aria-label="View">
              <div>View</div>
              <div>{(Object.keys(views) as View[]).map(name=>{
                const Icon=views[name];
                return <button key={name} aria-pressed={view===name} onClick={()=>setView(name)}>
                  <Icon size={15} strokeWidth={1.5} aria-hidden="true"/>{name}
                </button>
              })}</div>
            </div>
          </div>
          <div key={view+filter} className="collection-grid" data-restored={!!saved && filter===(saved.filter ?? initial) && view===(saved.view ?? "Grid")} data-view={view}>
            {items.map(p => {
              const mark=brands[p.slug];
              const year="year" in p ? p.year : filmFor(p.slug)?.year;
              return <a key={p.slug} style={{"--tint":p.accent} as React.CSSProperties} href={linkTo(p)} aria-label={p.title+", "+p.subtitle} onClick={e => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              const works={filter,view,scroll:dialog.current?.scrollTop ?? 0};
              history.replaceState({works},"",location.pathname+location.search+"#index");
              if (!p.external) {
                openProject(e);
              }
            }}>
              {view==="Grid" && <div className="print-heading">
                {mark && !mark.matte ? <img className="print-logo" src={"/brands/"+mark.file} alt={p.title}/> : <strong>{p.title}</strong>}
                <small>{p.subtitle}</small>
              </div>}
              <div className="index-glass" data-square={squareCovers.has(p.slug)}><img src={posterFor(p)} loading="lazy" decoding="async" alt=""/></div>
              {view==="Grid" ? <div className="print-notes">
                <div>{p.discipline.split(" / ").map(tag=><b key={tag}>{tag}</b>)}</div><small>{year && year!=="—" ? year : "[ "+number(collection.indexOf(p))+" ]"}</small>
              </div> : <span>{p.title}<i aria-hidden="true">•</i><small>{p.subtitle}</small></span>}
            </a>})}
          </div>
        </> : <>
          <video ref={reel} playsInline controls preload="auto" src="/showreel.mp4" poster="/thumbs/reel-cover.jpg"
            onError={() => setFailed(true)} aria-label="Bosco Sin showreel"/>
          {failed && <a className="reel-retry" href="/showreel.mp4">Open video directly ↗</a>}
        </>}
      </div>
    </dialog>, document.body);
}
