import { SoundEntrance } from "./SoundEntrance";
import { Opening } from "./Opening";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, ArrowUpRight, LayoutGrid, Pause, Play } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { CaseNav } from "./CaseNav";
import { CoverReel } from "./CoverReel";
import { GalleryPanel, type Panel } from "./GalleryPanel";
import { collection, facade, linkTo, number, plateFor, previews, rows } from "./catalog";
import { openProject } from "./openProject";
import { mountStage } from "./stage/motion";
import { bindGestures } from "./stage/gestures";
import { wrap } from "./stage/renderer";

type Selection = { section: number; index: number; displaySection: number };
const REEL = -1, INTRO = 0, GALLERY = 1;
// Photography and the two unfeatured pieces stay available in Works.
const excluded = new Set(["billies-escape-airpod","social-media-post-design","photographic-art"]);
const list = rows.slice(1).flat().filter(p=>!p.external && !excluded.has(p.slug));
const featuredIndex = (slug?:string) => list.findIndex(p=>p.slug===slug);
function readLocation(): Selection {
  const query = new URLSearchParams(location.search);
  const requested = Number(query.get("category"));
  const path = location.pathname.replace(/\/$/,"");
  const slug = path.startsWith("/projects/") ? path.slice(10) : query.get("piece");
  // Resolve old category bookmarks into the continuous rail.
  const legacy = requested===4 ? 2 : requested===5 ? 3 : requested;
  const first = rows[legacy]?.[0];
  const section = slug || (legacy>0 && first) || location.hash==="#work" ? GALLERY : location.hash==="#intro" ? INTRO : REEL;
  const target = slug==="3d-animation" ? rows[3][0].slug : slug || first?.slug;
  const index = Math.max(0,featuredIndex(target));
  return {section,index,displaySection:GALLERY};
}
function requestedPanel(): Panel | null {
  if (location.hash === "#reel") return "reel";
  const query = new URLSearchParams(location.search);
  if (location.hash === "#index" || query.get("category") === "0" ||
    query.get("category") === "6" || query.get("piece")==="all-projects") return "projects";
  return null;
}

export function Exhibition({ expanded }: { expanded: boolean }) {
  const [selection, setSelection] = useState(readLocation);
  const current = useRef(selection);
  const position = useRef(selection.index);
  const { section, index, displaySection } = selection;
  const intro = section===REEL;
  const statement = section===INTRO;
  const inGallery = section>0;
  const piece = list[index];
  const total = list.length;
  const [panel, setPanel] = useState<Panel | null>(requestedPanel);
  const [pause, setPause] = useState(false);
  const reduce = !!useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof mountStage> | null>(null);
  const movie = useRef<HTMLVideoElement>(null);
  const blocked = expanded || !!panel;
  const [covered, setCovered] = useState(false);
  const suspended = expanded || (!!panel && covered);
  const joinReel = useCallback((progress:number,width:number,height:number)=>{
    stage.current?.joinReel(progress,width,height);
    setCovered(progress===1);
  },[]);
  const moveGlass = useCallback((exit:number, opaque:boolean) => {
    stage.current?.clearGlass(exit);
    setCovered(opaque);
  },[]);
  const stop = reduce || (statement && pause);
  const reel = useRef<HTMLVideoElement>(null);
  const [previewPaused, pausePreview] = useState(reduce);
  const [projecting, setProjecting] = useState(false);
  const [loadFailed,setLoadFailed]=useState(false);
  const [choosing, setChoosing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [askSound] = useState(() => !expanded && !panel && section===REEL && location.pathname==="/" && !location.hash);
  const [loading, setLoading] = useState(() => !expanded && panel!=="reel");
  useEffect(() => pausePreview(reduce),[reduce]);
  const href = linkTo(piece);
  const clip = piece.slug===facade.slug ? "/projects/facade/card.mp4" : previews[piece.slug];
  const poster = plateFor(piece);

  // One history entry describes the gallery, including its exact cover.
  const select = useCallback((section: number, target?: number, write = true) => {
    const index = section>0 ? wrap(target ?? position.current,list.length) : 0;
    if (section>0) position.current=index;
    // Keep the actual last landscape in view when travelling backwards.
    const next = section>0 ? { section, index, displaySection:section } : { ...current.current, section };
    current.current=next;
    setSelection(next);
    if (write && location.pathname==="/") {
      const url = section===REEL ? "/" : section===INTRO ? "/#intro" : "/?piece="+list[index].slug+"#work";
      if (location.pathname+location.search+location.hash!==url) history.replaceState(null,"",url);
    }
  },[]);
  const step = useCallback((by:number) => {
    const {section,index}=current.current;
    if(section>0 && list.length>1) select(section,index+by);
  },[select]);
  const changeSection = useCallback((by:number) => {
    const next=current.current.section+by;
    if (next>=REEL && next<=GALLERY) select(next);
  },[select]);
  const jump = useCallback((end:boolean)=>{
    const {section}=current.current;
    if (section>0) select(section,end?list.length-1:0);
    else select(end ? GALLERY : REEL);
  },[select]);
  const close = useCallback(()=>{
    setPanel(null);
    if (requestedPanel() && location.pathname==="/") select(current.current.section,current.current.index);
  },[select]);

  useLayoutEffect(() => {
    const scene = mountStage(canvas.current!, list, index, displaySection, loading, value=>{if(value)setLeaving(false);setLoading(value)}, setLoadFailed, setProjecting, askSound ? visible=>{setChoosing(visible);setLeaving(false)} : undefined);
    stage.current = scene;
    return () => { scene.dispose(); stage.current = null; };
  }, []);
  useLayoutEffect(() => {
    stage.current?.set({
      items:list, index, category:displaySection, section, blocked:suspended, reduced:reduce,
      stop:intro ? previewPaused : stop, clip:movie.current ?? undefined, reel:reel.current!
    });
  }, [list,index,stop,suspended,intro,displaySection,previewPaused,reduce,section]);
  useEffect(() => {
    const video = movie.current;
    if (!video || loading || stop || suspended || !inGallery) return;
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
  }, [clip,loading,stop,suspended,inGallery]);

  useEffect(() => {
    const bar=root.current!;
    // A card link, a category link and Home all have distinct destinations.
    // Follow the requested URL on the way out of a detail page.
    const historyChange = () => {
      if (location.pathname !== "/") return;
      const next = readLocation();
      const slug=new URLSearchParams(location.search).get("piece");
      const explicit = !!location.search && (!slug || featuredIndex(slug)>=0);
      select(next.section, explicit ? next.index : undefined, false);
      setPanel(requestedPanel());
    };
    const focus = (event: Event) => {
      if (location.pathname === "/") {
        historyChange();
        return;
      }
      const path = (event as CustomEvent<string>).detail;
      const item = collection.find(p => linkTo(p) === path);
      const target=featuredIndex(item?.slug);
      select(GALLERY,target<0 ? undefined : target,false);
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
    if (!blocked && !loading && stage.current) return bindGestures(root.current!,stage.current,{
      row:()=>Math.max(0,current.current.section), step, section:changeSection, jump,
      neighbour:by=>{
        const target=current.current.section+by;
        if (target<REEL || target>GALLERY) return;
        return {section:target, items:list, index:position.current};
      }
    });
  },[blocked,loading,step,changeSection,jump]);

  const choose = useCallback(() => setPanel("projects"),[]);
  const navigate = (e: MouseEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const anchor = (e.target as Element).closest<HTMLAnchorElement>(".folio-nav a[href]");
    if (!anchor || anchor.origin !== location.origin) return;
    const link = anchor.getAttribute("href");
    if (link==="/#work") {
      e.preventDefault();
      setPanel(null);
      select(GALLERY);
      stage.current?.goToCards();
    } else if (link==="/#index" || link==="/#reel") {
      e.preventDefault();
      setPanel(link==="/#index" ? "projects" : "reel");
    } else if (link==="/") {
      e.preventDefault();
      setPanel(null);
      select(REEL);
    }
  };
  return <>
  <main inert={choosing} id="work" className="exhibition archive-home night" ref={root} data-lenis-prevent
    data-intro={!inGallery} data-loading={loading} data-section={section} onClick={navigate}
    onDragStart={e=>e.preventDefault()}>
    <CaseNav choose={choose} quick/>
    <h1 className="sr-only">Bosco Sin — Selected projects</h1>
    <canvas className="scene" ref={canvas} aria-hidden="true"/>
    <Opening loading={loading && !choosing && !leaving} failed={loadFailed}/>
    <CoverReel video={reel} shown={intro} projecting={projecting || (intro && !loading)} blocked={suspended} loading={loading} paused={previewPaused}
      pause={pausePreview} enter={()=>select(INTRO)} play={()=>setPanel("reel")}/>
    <section className="clearing-page" aria-label="Introduction" aria-hidden={!statement} inert={!statement || loading}>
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
    <section className="exhibit-stage" aria-hidden={!inGallery} inert={!inGallery || loading} aria-label="Selected projects" aria-roledescription="carousel">
      {[-3,3,-2,2,-1,1].map(offset=>
        <button key={offset} data-offset={offset} className={"wing "+(offset<0?"wing-left":"wing-right")}
          aria-label={"Preview " + list[wrap(index+offset,total)].title}
          tabIndex={-1} onClick={()=>step(offset)}/>
      )}
      <a className="exhibit-art" href={href} onClick={openProject} aria-label={"Open "+piece.name}>
        {clip ? <video key={piece.slug} data-slug={piece.slug} ref={movie} poster={poster}
          muted playsInline loop preload={(loading || piece.slug===facade.slug) && inGallery && !reduce && !suspended ? "auto" : "none"} src={clip} aria-hidden="true"/>
          : <img key={poster} src={poster} alt={piece.name} fetchPriority={intro?"low":"high"}/>}
      </a>
      <div key={section} className="exhibit-caption" aria-live="polite" aria-atomic="true">
        <a href={href} onClick={openProject} key={section+piece.slug}>
          <h2>{piece.title}</h2>
          <p className="print-type">{piece.slug==="tiffany-macau-2027" ? "Concept design" : piece.discipline.split(" / ")[0]}</p>
          <p className="print-name">{piece.subtitle}</p>
        </a>
      </div>
      <button className="rail-intro" onClick={()=>select(INTRO)}>Introduction</button>
      <button className="rail-works" onClick={choose}><LayoutGrid size={15}/> View all projects</button>
      <a className="view-piece" href={href} onClick={openProject}>View project<ArrowUpRight/></a>
      <div className="playback-tools">
        {total>1 && <>
          <button className="step step-prev" aria-label="Previous project" onClick={()=>step(-1)}><ArrowLeft/></button>
          <div className="frame-count" aria-label={index+1+" of "+total}>
            <span>{number(index)}</span><i><b style={{transform:"scaleX("+(index+1)/total+")"}}/></i>{number(total-1)}
          </div>
          <button className="step step-next" aria-label="Next project" onClick={()=>step(1)}><ArrowRight/></button>
        </>}
      </div>
    </section>
    {!expanded && !loading && panel && <GalleryPanel home={()=>select(REEL)} joinReel={joinReel} moveGlass={moveGlass} panel={panel} initial={0} close={close}/>}
  </main>
  {(loading || choosing) && !expanded && <div aria-hidden="true" className="loading-signature" data-leaving={leaving}/>}
  {choosing && <SoundEntrance leaving={leaving} onEnter={()=>{stage.current?.enter();setLeaving(true)}} onExit={()=>setChoosing(false)}/>}
  </>;
}

