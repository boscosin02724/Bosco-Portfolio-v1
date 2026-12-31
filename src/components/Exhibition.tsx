import { Opening } from "./Opening";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, ArrowUpRight, ChevronUp, ChevronDown, Pause, Play } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { CaseNav } from "./CaseNav";
import { CoverReel } from "./CoverReel";
import { GalleryPanel, type Panel } from "./GalleryPanel";
import { collection, groups, linkTo, number, plateFor, previews, rowFor, rows } from "./catalog";
import { openProject } from "./openProject";
import { mountStage } from "./stage/motion";
import { bindGestures } from "./stage/gestures";
import { wrap } from "./stage/renderer";

type Selection = { section: number; index: number; displaySection: number };
// The reel and the introduction are stops on the way to the gallery,
// never extra filters or projects. Positive IDs belong to the catalogue.
const REEL = -1, INTRO = 0;
const lastSection = groups.length-1;
function readLocation(): Selection {
  const query = new URLSearchParams(location.search);
  const requested = Number(query.get("category"));
  const path = location.pathname.replace(/\/$/,"");
  const slug = path.startsWith("/projects/") ? path.slice(10) : query.get("piece");
  const valid = Number.isInteger(requested) && requested>0 && requested<=lastSection;
  // Older bookmarks contain six category numbers. The piece always
  // identifies the correct row, even after regrouping the archive.
  const legacy = requested === 4 ? 2 : requested === 5 ? 3 : 0;
  const section = slug ? rowFor(slug) : valid ? requested : legacy || (location.hash==="#work" ? 1 : location.hash==="#intro" ? INTRO : REEL);
  const index = Math.max(0,rows[Math.max(1,section)].findIndex(p=>p.slug===slug));
  return {section,index,displaySection:Math.max(1,section)};
}
function requestedPanel(): Panel | null {
  if (location.hash === "#reel") return "reel";
  const query = new URLSearchParams(location.search);
  if (location.hash === "#index" || query.get("category") === "0" ||
    query.get("category") === "6" || query.get("piece") === "photographic-art") return "projects";
  return null;
}

export function Exhibition({ expanded }: { expanded: boolean }) {
  const [selection, setSelection] = useState(readLocation);
  const current = useRef(selection);
  const positions = useRef(groups.map((_,i)=>i===selection.section ? selection.index : 0));
  const { section, index, displaySection } = selection;
  const intro = section===REEL;
  const statement = section===INTRO;
  const inGallery = section>0;
  const list = rows[displaySection];
  const piece = list[index];
  const total = list.length;
  const [panel, setPanel] = useState<Panel | null>(requestedPanel);
  const [indexGroup,setIndexGroup] = useState(0);
  const [pause, setPause] = useState(false);
  const reduce = !!useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof mountStage> | null>(null);
  const movie = useRef<HTMLVideoElement>(null);
  const blocked = expanded || !!panel;
  const stop = reduce || pause;
  const reel = useRef<HTMLVideoElement>(null);
  const [previewPaused, pausePreview] = useState(reduce);
  const [projecting, setProjecting] = useState(false);
  const [loading, setLoading] = useState(() => intro && !blocked && !reduce);
  useEffect(() => pausePreview(reduce),[reduce]);
  const href = linkTo(piece);
  const clip = previews[piece.slug];
  const poster = plateFor(piece);

  // Remember the last horizontal position separately in each discipline.
  // One history entry describes the gallery, including its exact cover.
  const select = useCallback((section: number, target?: number, write = true) => {
    const row = rows[Math.max(1,section)];
    const index = section>0 ? wrap(target ?? positions.current[section],row.length) : 0;
    if (section>0) positions.current[section]=index;
    // Keep the actual last landscape in view when travelling backwards.
    const next = section>0 ? { section, index, displaySection:section } : { ...current.current, section };
    current.current=next;
    setSelection(next);
    if (write && location.pathname==="/") {
      const url = section===REEL ? "/" : section===INTRO ? "/#intro" : "/?category="+section+"&piece="+row[index].slug+"#work";
      if (location.pathname+location.search+location.hash!==url) history.replaceState(null,"",url);
    }
  },[]);
  const step = useCallback((by:number) => {
    const {section,index}=current.current;
    if(section>0 && rows[section].length>1) select(section,index+by);
  },[select]);
  const changeSection = useCallback((by:number) => {
    const next=current.current.section+by;
    if (next>=REEL && next<=lastSection) select(next);
  },[select]);
  const jump = useCallback((end:boolean)=>{
    const {section}=current.current;
    if (section>0) select(section,end?rows[section].length-1:0);
    else select(end ? lastSection : REEL);
  },[select]);
  const close = useCallback(()=>{
    setPanel(null);
    setIndexGroup(0);
    if (requestedPanel() && location.pathname==="/") select(current.current.section,current.current.index);
  },[select]);

  useLayoutEffect(() => {
    const scene = mountStage(canvas.current!, list, index, displaySection, loading, () => setLoading(false), setProjecting);
    stage.current = scene;
    return () => { scene.dispose(); stage.current = null; };
  }, []);
  useLayoutEffect(() => {
    stage.current?.set({
      items:list, index, category:displaySection, section, blocked, reduced:reduce,
      stop:intro ? previewPaused : stop, clip:movie.current ?? undefined, reel:reel.current!
    });
  }, [list,index,stop,blocked,intro,displaySection,previewPaused,reduce,section]);
  useEffect(() => {
    const video = movie.current;
    if (!video || stop || blocked || !inGallery) return;
    const start = () => {
      if (document.hidden) video.pause();
      else void video.play().catch(() => {});
    };
    document.addEventListener("visibilitychange",start);
    const timer = window.setTimeout(start,345);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange",start);
      video.pause();
    };
  }, [clip,stop,blocked,inGallery]);

  useEffect(() => {
    const bar=root.current!;
    // A card link, a category link and Home all have distinct destinations.
    // Follow the requested URL on the way out of a detail page.
    const historyChange = () => {
      if (location.pathname !== "/") return;
      const next = readLocation();
      const explicit = new URLSearchParams(location.search).has("piece");
      select(next.section, explicit ? next.index : undefined, false);
      setIndexGroup(0);
      setPanel(requestedPanel());
    };
    const focus = (event: Event) => {
      if (location.pathname === "/") {
        historyChange();
        return;
      }
      const path = (event as CustomEvent<string>).detail;
      const item = collection.find(p => linkTo(p) === path);
      const group = rowFor(item?.slug || "3d-animation");
      select(group, Math.max(0, rows[group].findIndex(p=>p===item)), false);
      setPanel(null);
    };
    bar.addEventListener("portfolio:focus",focus);
    window.addEventListener("popstate",historyChange);
    return () => {
      bar.removeEventListener("portfolio:focus",focus);
      window.removeEventListener("popstate",historyChange);
    };
  },[select]);
  useEffect(() => {
    if (!blocked && stage.current) return bindGestures(root.current!,stage.current,{
      row:()=>Math.max(0,current.current.section), step, section:changeSection, jump,
      neighbour:by=>{
        const target=current.current.section+by;
        if (target<REEL || target>lastSection) return;
        return {section:target, items:rows[Math.max(1,target)], index:positions.current[target] || 0};
      }
    });
  },[blocked,step,changeSection,jump]);

  const choose = useCallback((group:number) => {
    if (!group) setPanel("projects");
    else select(group);
  },[select]);
  const pick = (slug: string) => {
    const group = rowFor(slug);
    select(group, rows[group].findIndex(p => p.slug === slug));
  };
  const navigate = (e: MouseEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const anchor = (e.target as Element).closest<HTMLAnchorElement>(".folio-nav a[href]");
    if (!anchor || anchor.origin !== location.origin) return;
    const link = anchor.getAttribute("href");
    if (link==="/#index" || link==="/#reel") {
      e.preventDefault();
      setPanel(link==="/#index" ? "projects" : "reel");
    } else if (link==="/") {
      e.preventDefault();
      select(REEL);
    }
  };
  const open = piece.external ? undefined : openProject;
  return <main id="work" className="exhibition archive-home night" ref={root} data-lenis-prevent
    data-intro={!inGallery} data-loading={loading} data-section={section} onClick={navigate}
    onDragStart={e=>e.preventDefault()}>
    <CaseNav filter={Math.max(0,section)} choose={choose}/>
    <h1 className="sr-only">Bosco Sin — Selected projects</h1>
    <canvas className="scene" ref={canvas} aria-hidden="true"/>
    <Opening loading={loading}/>
    <CoverReel video={reel} shown={intro} projecting={intro || projecting} blocked={blocked} loading={loading} paused={previewPaused}
      pause={pausePreview} enter={()=>select(INTRO)} play={()=>setPanel("reel")}/>
    <section className="clearing-page" aria-label="Introduction" aria-hidden={!statement} inert={!statement}>
      <div className="clearing-copy">
        <h2>boscosin</h2>
        <div>
          <p>I design visual identities, films and exhibitions with motion, 3D and AI.</p>
          <a href="/about">About me <ArrowUpRight size={15}/></a>
        </div>
      </div>
      <div className="reel-actions">
        <button onClick={()=>select(REEL)}>Showreel <ArrowUp size={16}/></button>
        <button className="enter-projects" onClick={()=>select(1)}>Selected projects <ArrowDown size={16}/></button>
        {!reduce && <button onClick={()=>setPause(v=>!v)} aria-label={pause?"Resume motion":"Pause motion"}>
          {pause?<Play size={14}/>:<Pause size={14}/>} {pause?"Resume":"Pause"}
        </button>}
      </div>
    </section>
    <section className="exhibit-stage" aria-hidden={!inGallery} inert={!inGallery} aria-label="Selected projects" aria-roledescription="carousel">
      <button className="wing wing-left" aria-label={"Preview " + list[wrap(index-1,total)].title}
        hidden={total<2} tabIndex={-1} onClick={()=>step(-1)}/>
      <button className="wing wing-right" aria-label={"Preview " + list[wrap(index+1,total)].title}
        hidden={total<2} tabIndex={-1} onClick={()=>step(1)}/>
      <a className="exhibit-art" href={href} onClick={open} aria-label={"Open "+piece.name}>
        {clip ? <video key={piece.slug} data-slug={piece.slug} ref={movie} poster={poster}
          muted playsInline loop preload="none" src={clip} aria-hidden="true"/>
          : <img key={poster} src={poster} alt={piece.name} fetchPriority={intro?"low":"high"}/>}
      </a>
      <div key={section} className="exhibit-caption" aria-live="polite" aria-atomic="true">
        <a href={href} onClick={open} key={section+piece.slug}>
          <h2>{piece.title}</h2>
          <p className="print-type">{piece.slug==="tiffany-macau-2027" ? "Concept design" : piece.discipline.split(" / ")[0]}</p>
          <p className="print-name">{piece.subtitle}</p>
        </a>
      </div>
      <div className="category-tools" role="group" aria-label="Project categories">
        {groups.map((group,i)=>{
          const delta=i-displaySection;
          const label=i===0 ? "Introduction" : group;
          const visible=Math.abs(delta)<=1;
          return <button key={i} className="category-row" aria-current={!delta ? "true" : undefined}
            aria-hidden={!visible} tabIndex={visible ? 0 : -1}
            aria-label={!delta ? "Browse "+label : (delta<0 ? "Up to " : "Down to ")+label}
            style={{"--row":delta} as React.CSSProperties}
            onClick={()=>{
              if(delta) select(i);
              else {setIndexGroup(displaySection);setPanel("projects")}
            }}>
            {delta<0 && <ChevronUp/>}
            {i>0 && <small>{number(i-1)}</small>}{label}
            {delta>0 && <ChevronDown/>}
          </button>;
        })}
      </div>
      <a className="view-piece" href={href} onClick={open}>{piece.external ? "Visit photography" : "View project"}<ArrowUpRight/></a>
      <div className="playback-tools">
        {!reduce && <button className="pause-scene" onClick={()=>setPause(v=>!v)}
          aria-label={pause?"Resume motion":"Pause motion"} title={pause?"Resume motion":"Pause motion"}>
          {pause?<Play/>:<Pause/>}
        </button>}
        {total>1 && <>
          <button className="step step-prev" aria-label="Previous project" onClick={()=>step(-1)}><ArrowLeft/></button>
          <div className="frame-count" aria-label={index+1+" of "+total}>
            <span>{number(index)}</span><i><b style={{transform:"scaleX("+(index+1)/total+")"}}/></i>{number(total-1)}
          </div>
          <button className="step step-next" aria-label="Next project" onClick={()=>step(1)}><ArrowRight/></button>
        </>}
      </div>
    </section>
    {!expanded && panel && <GalleryPanel panel={panel} initial={indexGroup} close={close} pick={pick}/>}
  </main>;
}

