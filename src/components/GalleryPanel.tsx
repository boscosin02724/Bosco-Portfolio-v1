import { ArrowUpRight, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { collection, groups, rows, posterFor, linkTo, number } from "./catalog";
import { openProject } from "./openProject";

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
      <div className="panel-inner">
        <header>
          <h2>{panel === "projects" ? "Projects" : "Showreel"}</h2>
          <button className="panel-close" onClick={close}>Close <X size={19}/></button>
        </header>
        {panel === "projects" ? <>
          <div className="index-filters" role="group" aria-label="Filter by discipline">
            {groups.map((label, i) => <button key={label} aria-pressed={filter === i} onClick={() => choose(i)}>{label}</button>)}
          </div>
          <div className="collection-grid">
            {items.map(p => <a key={p.slug} href={linkTo(p)} onClick={e => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              close();
              if (!p.external) {
                pick(p.slug);
                openProject(e);
              }
            }}>
              <div><img src={posterFor(p)} loading="lazy" alt=""/></div>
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
