import { ArrowUpRight, X, LayoutDashboard, Grid2x2, List } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { collection, groups, rows, posterFor, linkTo, number } from "./catalog";
import { openProject } from "./openProject";
import { ParticleField } from "./ParticleField";

const views = { Masonry:LayoutDashboard, Grid:Grid2x2, List };
type View=keyof typeof views;

export type Panel = "projects" | "reel";
type PanelProps = {
  panel: Panel;
  initial: number;
  close: () => void;
  pick: (slug: string) => void;
};

export function GalleryPanel({ panel, initial, close, pick }: PanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reel = useRef<HTMLVideoElement>(null);
  const [filter, choose] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("Grid");
  const items = rows[filter];
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    if (panel === "reel") void reel.current?.play().catch(() => {});
    return () => {
      modal.close();
    };
  }, [panel, close]);
  return createPortal(
    <dialog ref={dialog} className={"studio-dialog panel-" + panel}
      data-lenis-prevent aria-label={panel === "projects" ? "Project index" : "Showreel"}
      onCancel={e => { e.preventDefault(); close(); }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      {panel==="projects" && <div className="index-sky"><ParticleField/></div>}
      <div className="panel-inner">
        <header>
          <h2>{panel === "projects" ? <>Works<sup>[ {String(items.length).padStart(2,"0")} ]</sup></> : "Showreel"}</h2>
          <button className="panel-close" onClick={close}>Close <X size={19}/></button>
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
          <div key={view+filter} className="collection-grid" data-view={view}>
            {items.map(p => <a key={p.slug} href={linkTo(p)} onClick={e => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              close();
              if (!p.external) {
                pick(p.slug);
                openProject(e);
              }
            }}>
              <div className="index-glass" onPointerMove={event=>{
                const box=event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty("--shine",100*(event.clientX-box.left)/box.width+"%");
              }}><img src={posterFor(p)} loading="lazy" alt=""/></div>
              <span><small>{number(collection.indexOf(p))}</small>{p.title}<ArrowUpRight size={18}/></span>
              <p>{p.subtitle}</p>
            </a>)}
          </div>
        </> : <>
          <video ref={reel} playsInline controls preload="auto" src="/showreel.mp4" poster="/thumbs/reel-cover.jpg"
            onError={() => setFailed(true)} aria-label="Bosco Sin showreel"/>
          {failed && <a className="reel-retry" href="/showreel.mp4">Open video directly ↗</a>}
        </>}
      </div>
    </dialog>, document.body);
}
