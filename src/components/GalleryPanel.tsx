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
  moveGlass: (exit:number, opaque:boolean) => void;
  initial: number;
  close: () => void;
};

export function GalleryPanel({ panel, initial, close, moveGlass }: PanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reversing = useRef<boolean | null>(null);
  const back = () => {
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
    if (panel === "reel") void reel.current?.play().catch(() => {});
    return () => {
      modal.close();
    };
  }, [panel, close, saved]);
  return createPortal(
    <dialog ref={dialog} className={"studio-dialog panel-" + panel}
      data-lenis-prevent aria-label={panel === "projects" ? "Project index" : "Showreel"}
      onCancel={e => { e.preventDefault(); back(); }}
      onClick={e => { if (e.target === e.currentTarget) back(); }}>
      {panel==="projects" && <>
        <IndexAtmosphere restored={!!saved} reversing={reversing} finish={close} moveGlass={moveGlass}/>
        <div><CaseNav choose={resetIndex}/></div>
      </>}
      <div className="panel-inner">
        {panel==="projects" && <button className="panel-close" onClick={back}><ArrowLeft size={16}/>Back</button>}
        <header>
          <h2>{panel === "projects" ? <>Works<sup>[ {String(items.length).padStart(2,"0")} ]</sup></> : "Showreel"}</h2>
          {panel==="reel" && <button className="panel-close" onClick={close}>Close <X size={19}/></button>}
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
