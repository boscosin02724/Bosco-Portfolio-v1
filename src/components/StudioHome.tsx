import { ArrowUpRight, ArrowUp, ArrowDown, ArrowLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import "../archive.css";
import "./vividly.css";
import { openProject, navigateToPortfolio } from "./openProject";
import { CaseNav, groups } from "./CaseNav";
import { bindRebound } from "./rebound";
import { bindCards, introDistance, stride } from "./portfolioMotion";
import { ReelIntro as Reel } from "./ReelIntro";
import { memo, useCallback, useRef, useEffect, useLayoutEffect, useState } from "react";
import { projects, mplusCaseStudy } from "../data/portfolio";


const dinnerPhoto=(id:string)=>new URL(`../media/dinner/AND_${id}.jpg`,import.meta.url).href;
const dinner={name:"Buccellati HJ VIP Dinner",slug:"buccellati-hj-vip-dinner",image:dinnerPhoto("5490-2")};
const poly={name:"Poly MGM Museum Luminous Brilliance",slug:"poly-mgm-museum-luminous-brilliance",image:""};
const dinnerGallery=[
  ["5506","Buccellati backdrop framed by flowers"],
  ["5533-2","Gold emblem on the window"],
  ["4676","Private dinner menu beside an orange bloom"],
  ["4644","Long table with pink napkins and spring flowers"],
  ["4651","Silver charger and printed menu"],
  ["4649","Tulips and individual place settings"],
  ["4647-2","Buccellati stationery and silverware"],
];
export function DinnerPage(){
  return <div className="case-page dinner"><CaseNav/><main>
    <section className="case-hero case-hero-clean">
      <img src={dinner.image} alt="Buccellati emblem on the dining room window"/>
      <div className="case-hero-overlay">
        <a className="case-back-link" href="/#work"><ArrowLeft className="folio-icon" aria-hidden="true" /> Back to Work</a>
        <div className="case-hero-copy"><h1>Buccellati<br/>HJ VIP Dinner</h1></div>
      </div>
    </section>
    <section className="dinner-gallery" aria-label="Dinner photographs">
      {dinnerGallery.map(([id,alt])=><img key={id} loading="lazy" decoding="async" src={dinnerPhoto(id)} alt={alt}/>)}
    </section>
  </main><StudioFooter/></div>;
}
const [bosideng,hahalulu,mplus,...remaining] = projects.filter(p => "slug" in p);
export const work = [bosideng,mplus,dinner,hahalulu,...remaining, {name:"Vividly Hong Kong by Hong Kong Design Centre",slug:"vividly-hong-kong",image:""},poly,{name:"TIFFANY & CO. MACAU 2027 EXHIBITION Concept Design",slug:"tiffany-macau-2027",image:"/projects/tiffany/1.webp"},{name:"Social Media Post Design",slug:"social-media-post-design",image:""}];
const vividMedia="/projects/vividly/";
const motionKV=vividMedia+"motion-kv.mp4";
export const previews:Record<string,string>={"social-media-post-design":new URL("../media/hkdi-igshowreel.mp4",import.meta.url).href,"3d-animation":"/thumbs/animation-crt.mp4","vividly-hong-kong":motionKV,[poly.slug]:new URL("../media/poly-mgm.mp4",import.meta.url).href};
const film=vividMedia+"full.mp4";

const linkedin = "https://www.linkedin.com/in/bosco-wing-pong-sin-51201b309";
const photo = "https://bc813323.boscography.pages.dev/";
export function StudioFooter() {
  return <footer className="studio-footer" id="contact"><p className="studio-large">Bosco<br/>Sin</p>
    <div className="footer-links"><div><p>Navigation</p><a href="/">Home</a><a href="/#work">Works</a><a href="/about">About</a><a href={projects[6].externalUrl}>All projects <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></div>
    <div><p>Contact</p><a href={linkedin}>LinkedIn <ArrowUpRight className="folio-icon" aria-hidden="true" /></a><a href="https://www.instagram.com/bosco.wpsin/">Instagram <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></div>
    <div><p>Elsewhere</p><a href={photo}>Photography <ArrowUpRight className="folio-icon" aria-hidden="true" /></a><a href="/BOSCOSIN_CV_26JUL.pdf">Résumé <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></div></div>
    <small>© Bosco Sin · Visual design portfolio</small></footer>;
}
const vividFilms = [
  {title:"Motion key visual", src:motionKV, poster:"motion-kv", duration:"00:20", ratio:"16 / 9"},
  {title:"Stage animation", src:vividMedia+"stage.mp4", poster:"stage", duration:"00:20", ratio:"8 / 9"},
  {title:"Ceiling animation", src:vividMedia+"ceiling.mp4", poster:"ceiling", duration:"00:10", ratio:"1 / 1"},
  {title:"Full sequence", src:film, poster:"vividly-hong-kong", duration:"00:32", ratio:"16 / 9"},
];

export function VividlyPage(){
  return <div className="vividly-page vividly-hk">
    <CaseNav/>
    <main>
      <div className="case-hero-copy vivid-title">
        <p>Selected work / 08</p>
        <h1>Vividly Hong Kong <small>by Hong Kong Design Centre</small></h1>
      </div>
      <section className="case-overview" aria-label="Project overview">
        <div>
          <span className="case-eyebrow">My role</span>
          <h2>Motion KV &amp; stage animation</h2>
        </div>
        <div>
          <h2>Vividly Hong Kong marked the second anniversary of DX design hub. Six colourful geometric motifs formed the visual identity for the celebration.</h2>
          <p>I animated the key visual and adapted it for the stage and ceiling. On stage, the motifs frame the event title. Overhead, repeating shapes turn the ceiling into a moving pattern.</p>
        </div>
      </section>
      <section className="vivid-films" aria-label="Motion studies and full sequence">
        {vividFilms.map(({title,src,poster,duration,ratio})=>
          <figure key={src}>
            <figcaption><span>{title}</span><span>{duration}</span></figcaption>
            <video controls playsInline preload="none" aria-label={title} src={src}
              poster={vividMedia+poster+".jpg"} style={{aspectRatio:ratio}}
              onPlay={e=>{
                const current=e.currentTarget;
                current.closest("section")?.querySelectorAll("video").forEach(v=>{
                  if(v!==current && !v.paused) v.pause();
                });
              }}/>
          </figure>
        )}
      </section>
      <a href="/"><ArrowLeft className="folio-icon" aria-hidden="true" /> Back to works</a>
    </main>
    <StudioFooter/>
  </div>;
}
const polyFilm=new URL("../media/poly-mgm.mp4",import.meta.url).href;
export function PolyPage(){
  return <div className="vividly-page poly-page"><CaseNav/><main><div className="case-hero-copy vivid-title"><p>Selected work</p><h1>Poly MGM Museum <small>Luminous Brilliance</small></h1></div><video src={polyFilm} controls playsInline preload="metadata" aria-label="Poly MGM Museum Luminous Brilliance"/><a href="/"><ArrowLeft className="folio-icon" aria-hidden="true" /> Back to works</a></main><StudioFooter/></div>;
}

const ReelIntro = memo(Reel);

function Clip({src,playing,poster}:{src:string;playing:boolean;poster:string}){
  const ref=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const v=ref.current!;
    if(!playing)return;
    // Avoid starting a decoder for every thumbnail passed in a quick flick.
    const timer=window.setTimeout(()=>void v.play().catch(()=>{}),75);
    return ()=>{clearTimeout(timer);v.pause()};
  },[playing,src]);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none"/>;
}
const categories: Record<string,number[]> = {
  [bosideng.slug]:[1,3],
  [mplus.slug]:[2,3],
  [dinner.slug]:[2,3],
  [hahalulu.slug]:[2],
  "dj-snake-live-in-hong-kong":[2,4],
  "french-may-monalisa-merch":[3],
  "3d-animation":[4],
  "vividly-hong-kong":[4,3],
  [poly.slug]:[1,4],
  "tiffany-macau-2027":[1],
  "social-media-post-design":[3,4]
};
const number=(i:number)=>String(i+1).padStart(2,"0");
const frenchMay=new URL("../media/french-may-merch.png",import.meta.url).href;
export function cover(p:typeof work[number]){
  if(p.slug==="french-may-monalisa-merch")return frenchMay;
  if(p.slug.startsWith("bosideng"))return "/projects/bosideng/runway-preview.jpg";
  if(p.slug===mplusCaseStudy.slug)return mplusCaseStudy.cover;
  return p.image;
}
const photographicArt = { name: "Photographic Art", slug: "photographic-art", image: new URL("../media/photographic-art.jpg", import.meta.url).href };
const posters: Record<string,string> = {
  "bosideng-50th-anniversary-exhibition":"runway-preview",
  "hahalulu-mgm-macau":"hahalulu",
  "dj-snake-live-in-hong-kong":"dj-snake",
  "french-may-monalisa-merch":"french-may-merch",
  "3d-animation":"animation-crt",
  "vividly-hong-kong":"vividly-thumbnail",
  [dinner.slug]:"buccellati-index",
  [poly.slug]:"poly-logo",
  "tiffany-macau-2027":"1",
  "social-media-post-design":"hkdi-igshowreel",
  [photographicArt.slug]:"photographic-art"
};
export function posterFor(p:typeof work[number]){
  return posters[p.slug] ? "/thumbs/"+posters[p.slug]+".jpg" : cover(p);
}
const polyLogo=new URL("../media/poly-logo.mp4",import.meta.url).href;
export function StudioHome({expanded=false}:{expanded?:boolean}){
 const startAtWork = useRef(location.pathname !== "/" || location.hash === "#work" ||
   new URLSearchParams(location.search).has("category") || Boolean(history.state?.project));
 const [visible,setVisible]=useState(!startAtWork.current);
 const [loadMedia,setLoadMedia]=useState(startAtWork.current);
 const prepared=useCallback(()=>setLoadMedia(true),[]);
 const audio = useRef<AudioContext | null>(null);
 const [muted,setMuted] = useState(false);
 const muteRef = useRef(false);
 const [ready,setReady] = useState(false);
 const unlock = () => {
   if (muteRef.current || !window.AudioContext) return;
   const ctx = audio.current ??= new AudioContext();
   const sync = () => setReady(ctx.state === "running");
   if (!ctx.onstatechange) { ctx.onstatechange = sync; sync(); }
   if (ctx.state === "suspended" && navigator.userActivation?.isActive !== false)
     void ctx.resume().catch(()=>{});
 };
 useEffect(()=>{
   function activate(e:Event){
     if (!(e.target instanceof Element && e.target.closest("[data-dial-toggle]"))) unlock();
   }
   const events = ["pointerdown","keydown","touchend","click"];
   events.forEach(name=>window.addEventListener(name,activate,true));
   return ()=>{
     events.forEach(name=>window.removeEventListener(name,activate,true));
     if(audio.current){audio.current.onstatechange=null; void audio.current.close(); audio.current=null;}
   };
 },[]);
 function toggleSound(){
   const turnOff = !muteRef.current && audio.current?.state === "running";
   muteRef.current=turnOff;
   setMuted(turnOff);
   if (!turnOff) {
     unlock();
     const ctx=audio.current;
     if(ctx) void ctx.resume().then(()=>{if(audio.current===ctx)dialTick()}).catch(()=>{});
   }
 }
 function dialTick() {
   const ctx = audio.current;
   if (!ctx || ctx.state !== "running" || muteRef.current) return;
   const tone = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime;
   tone.type = "triangle";
   tone.frequency.setValueAtTime(1480,t);
   tone.frequency.exponentialRampToValueAtTime(520,t+.018);
   gain.gain.setValueAtTime(.0001,t);
   gain.gain.exponentialRampToValueAtTime(.038,t+.002);
   gain.gain.exponentialRampToValueAtTime(.0001,t+.027);
   tone.connect(gain).connect(ctx.destination);
   tone.start(t); tone.stop(t+.03);
 }
 const initial=Number(new URLSearchParams(location.search).get("category"));
 const [filter,setFilter]=useState(Number.isInteger(initial)&&initial>=0&&initial<=4?initial:0);
 const [revision,refreshCards]=useState(()=>
   location.pathname==="/" && (location.hash==="#work" || new URLSearchParams(location.search).has("category")) ? 1 : 0
 );
 useEffect(()=>{
   const sync=()=>{
     const value=Number(new URLSearchParams(location.search).get("category"));
     const next=Number.isInteger(value)&&value>=0&&value<=4?value:0;
     // A project return already animates to the frozen gallery position.
     if(next===filter)return;
     startAtWork.current=true;
     setFilter(next);
     setActive(0);
     refreshCards(n=>n+1);
   };
   window.addEventListener("portfolio:filter",sync);
   return ()=>window.removeEventListener("portfolio:filter",sync);
 },[filter]);
 const exit=useRef<Animation|null>(null);
 const items=filter ? work.filter(p=>categories[p.slug].includes(filter)) : [...work, photographicArt];
 const [active,setActive]=useState(0);
 const reducedMotion = useReducedMotion();
 const track=useRef<HTMLDivElement>(null);
 const count=items.length;

 useEffect(()=>{
   if(!reducedMotion)return bindRebound(track.current!);
 },[reducedMotion,filter]);

 const selected=items[Math.min(active,count-1)];
 const requestedScene = selected.slug === poly.slug || galleries[selected.slug] ? selected.slug : "";
 // Skip intermediate full-screen galleries during a fast flick.
 const [scene,setScene]=useState(requestedScene);
 useEffect(()=>{
   if(scene===requestedScene)return;
   if(reducedMotion){setScene(requestedScene);return}
   const timer=window.setTimeout(()=>setScene(requestedScene),120);
   return ()=>clearTimeout(timer);
 },[requestedScene,scene,reducedMotion]);
 const dark = Boolean(scene);
 // Match opaque browser chrome to the visible background when it cannot show video.
 useLayoutEffect(()=>{
   const theme=document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
   if(!theme || expanded)return;
   const previous=theme.content;
   const media=theme.media;
   // Let touch browsers sample the page behind translucent toolbars.
   theme.media="(pointer: fine)";
   const color=visible || dark ? "#090909" : "#efefee";
   theme.content=color;
   document.documentElement.style.setProperty("--archive-edge",color);
   return ()=>{
     theme.media=media;
     theme.content=previous;
     document.documentElement.style.removeProperty("--archive-edge");
   };
 },[visible,dark,expanded]);
 const metadata=projects.find(p=>"slug" in p && p.slug===selected.slug);
 useLayoutEffect(()=>bindCards(track.current!,startAtWork.current,!!reducedMotion,
   (i,changed)=>{setActive(i);if(changed)dialTick()},
   setVisible,prepared
 ),[count,filter,reducedMotion,prepared,revision]);
 useLayoutEffect(()=>{
   if(!revision || reducedMotion)return;
   const rail=track.current!;
   const nodes=rail.querySelectorAll(".vertical-stage a,.index-title,.index-meta");
   // Separate translate/scale keep the scroll driver's transform intact.
   const entries=Array.from(nodes,(node,i)=>node.animate([
     {opacity:0,translate:"0 44px",scale:".84"},
     {opacity:1,translate:"0 0",scale:"1"}
   ],{duration:540,delay:Math.min(i,5)*48,fill:"backwards",easing:"cubic-bezier(.16,1,.3,1)"}));
   const stop=()=>entries.forEach(animation=>animation.cancel());
   rail.addEventListener("portfolio:freeze",stop);
   return ()=>{stop();rail.removeEventListener("portfolio:freeze",stop)};
 },[revision,reducedMotion]);
 const cancelExit=useCallback(()=>{
   exit.current?.cancel();
   exit.current=null;
 },[]);
 useEffect(()=>{
   const rail=track.current!;
   rail.addEventListener("portfolio:freeze",cancelExit);
   window.addEventListener("portfolio:filter",cancelExit);
   return ()=>{
     cancelExit();
     rail.removeEventListener("portfolio:freeze",cancelExit);
     window.removeEventListener("portfolio:filter",cancelExit);
   };
 },[cancelExit]);
 async function chooseCategory(i:number){
   cancelExit();
   const rail=track.current!;
   if(!reducedMotion && !visible){
     const leaving=rail.querySelector(".vertical-stage")!.animate([
       {opacity:1,translate:"0 0"},{opacity:0,translate:"0 -32px"}
     ],{duration:170,fill:"forwards",easing:"cubic-bezier(.55,0,.8,.4)"});
     exit.current=leaving;
     try {await leaving.finished} catch {return}
     if(exit.current!==leaving)return;
     cancelExit();
   }
   startAtWork.current=true;
   history.replaceState(null,"","/?category="+i);
   setFilter(i);
   setActive(0);
   refreshCards(n=>n+1);
 }
 const go=useCallback((index:number)=>{
   const el=track.current!;
   el.scrollTo({top:index<0?0:introDistance(el)+Math.min(index,count-1)*stride,
     behavior:reducedMotion?"instant":"smooth"});
 },[count,reducedMotion]);
 const enterWork=useCallback(()=>go(0),[go]);
 const step=useCallback((direction:number)=>{
   const el=track.current!;
   const relative=el.scrollTop-introDistance(el);
   go(relative < -1 ? (direction>0?0:-1) : Math.round(relative/stride)+direction);
 },[go]);
 useEffect(()=>{
   const rail=track.current!;
   let timer=0;
   let touching=false;
   let drag: {id:number; y:number; origin:number; moved:boolean} | undefined;
   const down=(e:PointerEvent)=>{
     if(e.pointerType!=="mouse" || e.button!==0 || e.ctrlKey || e.metaKey ||
       !(e.target as Element).closest(".vertical-stage a")) return;
     drag={id:e.pointerId,y:e.clientY,origin:rail.scrollTop,moved:false};
     start();
   };
   const move=(e:PointerEvent)=>{
     if(!drag || drag.id!==e.pointerId)return;
     const dy=drag.y-e.clientY;
     if(!drag.moved && Math.abs(dy)<4)return;
     if(!drag.moved){
       if(!rail.hasPointerCapture(e.pointerId) && e.buttons===0){up(e);return}
       drag.moved=true;
       rail.setPointerCapture(e.pointerId);
       rail.classList.add("dragging");
     }
     rail.scrollTop=drag.origin+dy;
   };
   const up=(e:PointerEvent)=>{
     if(!drag || drag.id!==e.pointerId)return;
     rail.classList.remove("dragging");
     drag=undefined;
     end();
   };
   // Only align cards once native scrolling settles. The reel scrolls freely.
   const settle=()=>{
     clearTimeout(timer);
     if(touching)return;
     timer=window.setTimeout(()=>{
       const y=rail.scrollTop-introDistance(rail);
       if(y<0 || rail.hasAttribute("data-frozen") || rail.closest("[inert]"))return;
       const nearest=Math.round(y/stride);
       if(Math.abs(nearest*stride-y)>1)go(nearest);
     },95);
   };
   const start=()=>{touching=true;clearTimeout(timer)};
   const end=()=>{touching=false;settle()};
   const key=(e:KeyboardEvent)=>{
     if(rail.hasAttribute("data-frozen")||rail.closest("[inert]")||e.metaKey||e.ctrlKey||e.altKey||
       (e.target as Element).closest("nav"))return;
     if(e.key==="Home")go(-1);
     else if(e.key==="End")go(count-1);
     else if(e.key==="ArrowUp"||e.key==="ArrowDown")step(e.key==="ArrowUp"?-1:1);
     else if(e.key==="PageDown"||e.key==="PageUp"||(e.key===" "&&!(e.target instanceof HTMLButtonElement)))
       step(e.key==="PageUp"||e.shiftKey?-1:1);
     else return;
     e.preventDefault();
   };
   rail.addEventListener("pointerdown",down);
   window.addEventListener("pointermove",move);
   window.addEventListener("pointerup",up);
   window.addEventListener("pointercancel",up);
   rail.addEventListener("scroll",settle);
   rail.addEventListener("touchstart",start,{passive:true});
   rail.addEventListener("touchend",end);
   rail.addEventListener("touchcancel",end);
   window.addEventListener("keydown",key);
   return ()=>{
     clearTimeout(timer);
     rail.removeEventListener("pointerdown",down);
     window.removeEventListener("pointermove",move);
     window.removeEventListener("pointerup",up);
     window.removeEventListener("pointercancel",up);
     rail.removeEventListener("scroll",settle);
     rail.removeEventListener("touchstart",start);
     rail.removeEventListener("touchend",end);
     rail.removeEventListener("touchcancel",end);
     window.removeEventListener("keydown",key);
   };
 },[count,go,step]);
 return <main className="vertical-scroll portfolio-scroll" ref={track} id="work" data-light-nav={visible||dark}
 onClick={e=>{
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const link=(e.target as Element).closest<HTMLAnchorElement>("nav.folio-nav a");
   if(link?.pathname==="/" && !link.search){
     e.preventDefault();
     cancelExit();
     go(link.hash==="#work"?0:-1);
   }
 }} data-lenis-prevent>
 <div className="portfolio-viewport">
 <CaseNav filter={filter} choose={chooseCategory}/>
 <ReelIntro visible={visible && !expanded} enter={enterWork}/>
 <section className={dark?"archive-home vertical-index night":"archive-home vertical-index"} aria-label="Projects">
 <div className="project-atmosphere">
 <AnimatePresence mode="wait">
   {loadMedia && scene && <motion.div key={scene} className="index-backdrop" aria-hidden="true"
     initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: {duration: reducedMotion ? 0 : .24} }}
     transition={{ duration: reducedMotion ? 0 : .55, ease: [0.37, 0, 0.25, 1] }}>
     <Atmosphere scene={scene} expanded={expanded}/>
   </motion.div>}
 </AnimatePresence>
 </div>
   <div className="vertical-stage" onDragStart={e=>e.preventDefault()}>
   {items.map((p,i)=><a href={p===photographicArt ? photo : "/projects/"+p.slug} key={p.slug} aria-label={p.name} onClick={e=>{
     if(!e.metaKey&&!e.ctrlKey && track.current!.scrollTop<introDistance(track.current!)*.92){
       e.preventDefault();go(i);return;
     }
     if(p!==photographicArt)openProject(e);
   }}>
   {!loadMedia && i>=3?null:previews[p.slug]?<Clip poster={posterFor(p)} src={p.slug===poly.slug?polyLogo:previews[p.slug]} playing={i===active && !visible && !expanded && !reducedMotion}/>:<img src={posterFor(p)} alt="" loading="eager" decoding="async" onError={e=>{const original=cover(p);if(original && e.currentTarget.getAttribute("src")!==original)e.currentTarget.src=original}}/>}</a>)}
   </div>
 <div className="index-meta"><span>{metadata?.year}</span>{selected===photographicArt ? "Photography" : metadata?.category?.split(" / ")[0] || categories[selected.slug].map(i=>groups[i]).join(" / ")}</div>
 <div className="index-title"><span>{number(active%count)} / {number(count-1)}</span>{selected.name}</div>
 <footer className="archive-foot"><span>© Bosco Sin</span><div><button data-dial-toggle aria-label="Dial sound" aria-pressed={ready&&!muted} onClick={toggleSound}>{muted?"Sound off":ready?"Sound on":"Enable sound"}</button>{count>1&&<><button aria-label="Previous project" onClick={()=>step(-1)}><ArrowUp className="folio-icon" aria-hidden="true" /></button></>}{number(active)} / {number(count-1)}{count>1&&<button disabled={active===count-1} aria-label="Next project" onClick={()=>step(1)}><ArrowDown className="folio-icon" aria-hidden="true" /></button>}</div></footer>
 </section>
 </div>
 <div aria-hidden="true" style={{height:"calc(var(--run,50%) + "+(count-1)*stride+"px)"}}/>
 </main>
}

// These small monochrome copies keep full-resolution decoding and CSS
// grayscale filters out of the scrolling gallery.
const scenes=(...names:string[])=>names.map(name=>"/thumbs/scenes/"+name+".jpg");
const galleries:Record<string,string[]>={
 [dinner.slug]:scenes("AND_5490-2"),
 "hahalulu-mgm-macau":scenes("hahalulu-background"),
 "bosideng-50th-anniversary-exhibition":scenes("fashion-tree"),
 "mplus-gala":scenes("gallery-corridor","gallery-arrival"),
 "dj-snake-live-in-hong-kong":scenes("stage-aerial","stage-crowd","terrace")
};
function Atmosphere({scene,expanded}:{scene:string;expanded:boolean}){
 const [index,setIndex]=useState(0);
 const slides=galleries[scene];
 useEffect(()=>{
   if(expanded||!slides||slides.length<2||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
   const timer=setInterval(()=>setIndex(i=>(i+1)%slides.length),3600);
   return ()=>clearInterval(timer);
 },[slides,expanded]);

 if(scene===poly.slug)return expanded?null:<video className="archive-atmosphere" style={{opacity:.5,filter:"none"}} aria-hidden="true" muted playsInline loop autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches} src={new URL("../media/poly-stage.mp4",import.meta.url).href}/>;
 return <>{slides?.map((src,i)=><img key={src} className="archive-atmosphere" decoding="async" alt="" src={src} style={{opacity:i===index?.15:0,filter:"none"}}/>)}</>;
}

export function ProjectStrip({ pathname }: { pathname: string }) {
  const [atTop,setAtTop]=useState(true);
  const home=()=>navigateToPortfolio(history.state?.portfolioUrl || "/");
  const coverHeight=()=>document.querySelector<HTMLElement>(
    ".detail-layer:not([hidden],.outgoing) .case-hero"
  )?.offsetHeight || innerHeight;
  const more=()=>window.scrollTo({top:coverHeight(),behavior:"smooth"});
  useEffect(()=>{
    let start:number|null=null;
    const scroll=()=>setAtTop(scrollY<coverHeight()*.45);
    const atCover=()=>scrollY<=3 && !document.querySelector(".detail-layer.outgoing:not([hidden]),.portfolio-stage.in-flight");
    const wheel=(e:WheelEvent)=>{
      if(e.ctrlKey||e.metaKey||e.deltaY>=0||Math.abs(e.deltaX)>-e.deltaY||
        (e.target as Element).closest(".folio-options,[role=dialog]"))return;
      if(atCover())home();
    };
    const touch=(e:TouchEvent)=>{start=atCover()?e.touches[0].clientY:null};
    const end=(e:TouchEvent)=>{
      if(start!==null && atCover() && e.changedTouches[0].clientY-start>12)home();
      start=null;
    };
    window.addEventListener("wheel",wheel,{passive:true});
    window.addEventListener("scroll",scroll);
    window.addEventListener("touchstart",touch);
    window.addEventListener("touchend",end);
    scroll();
    return ()=>{
      window.removeEventListener("wheel",wheel);
      window.removeEventListener("scroll",scroll);
      window.removeEventListener("touchstart",touch);
      window.removeEventListener("touchend",end);
    };
  },[pathname]);
  return <aside className="project-strip" data-top={atTop} aria-label="Browse projects">
    <div className="project-strip-actions">
      <button onClick={home}><ArrowUp className="folio-icon" aria-hidden="true" /> All projects</button>
      {atTop && <button onClick={more}><ArrowDown className="folio-icon" aria-hidden="true" /> Project details</button>}
    </div>
    <nav aria-label="Project thumbnails">{[...work,photographicArt].map(p => {
      const selected = pathname === "/projects/" + p.slug;
      return <a key={p.slug} href={p===photographicArt ? photo : "/projects/" + p.slug} aria-label={p.name} title={p.name}
        aria-current={selected ? "page" : undefined} onClick={p===photographicArt ? undefined : selected ? e=>e.preventDefault() : openProject}>
        <img src={posterFor(p)} alt="" />
      </a>;
    })}</nav>
  </aside>;
}

export function TiffanyPage(){
 return <div className="case-page tiffany"><CaseNav/><main>
 <section className="case-hero case-hero-clean"><img src="/projects/tiffany/1.webp" alt="Tiffany Blue Box Café pavilion beneath the illuminated MGM atrium"/>
 <div className="case-hero-overlay"><div className="case-hero-copy"><h1>TIFFANY &amp; CO.<br/>MACAU 2027 EXHIBITION</h1><p>Concept Design</p></div></div></section>
 <section className="tiffany-summary">
 <header><p>Tiffany &amp; Co. × MGM  /  Executive Summary</p><h2>MGM – The Only Partner Who Can Deliver Scale, Prestige, and Commercial Impact</h2></header>
 <div><p>To celebrate Tiffany &amp; Co.’s 190-year legacy, MGM proposes to co-present a landmark exhibition in Macau in 2027.</p>
 <ul><li><strong>Celebrate</strong> Tiffany &amp; Co.’s heritage, craftsmanship and cultural influence.</li>
 <li><strong>Attract</strong> millions of visitors through MGM’s arts and culture venues and the audience database it has built over two decades.</li>
 <li><strong>Drive</strong> sales through VIP events and a private dinner where guests can purchase high jewelry.</li>
 <li><strong>Leverage</strong> MGM’s plans and dedicated budget for Art Macao 2027, drawing on its experience producing international art exhibitions.</li></ul></div></section>
 <div className="tiffany-gallery">{["Night view of the gift-box entrance","Blue Box Café beneath the illuminated ceiling","Daylight view across the atrium"].map((alt,i)=><img key={alt} loading="lazy" src={"/projects/tiffany/"+(i+2)+".webp"} alt={alt}/>)}</div>
 </main><StudioFooter/></div>
}

export function SocialMediaPage(){
 return <div className="vividly-page social-media-page"><CaseNav/><main>
 <div className="case-hero-copy"><p>Selected work</p><h1>Social Media Post Design</h1></div>
 <video src={"/projects/social.mp4"} controls playsInline preload="metadata" aria-label="Social Media Post Design"/>
 <a href="/"><ArrowLeft className="folio-icon" aria-hidden="true" /> Back to works</a></main><StudioFooter/></div>;
}
