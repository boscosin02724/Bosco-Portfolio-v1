import { CaseStory } from "./CaseStory";
import { ArrowUpRight, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import "../archive.css";
import "./vividly.css";
import "./reel-intro.css";
import { openProject, navigateToPortfolio } from "./openProject";
import { CaseNav } from "./CaseNav";
import { projects } from "../data/portfolio";
import { dinnerPhoto, dinner, photo, motionKV, vividMedia, previews, work, posterFor, thumbnailFor, linkTo, rowFor, rows } from "./catalog";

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
    <CaseStory story={{
      overview:"Spring flowers, silver tableware and a gold window emblem set the scene for a private high jewellery dinner.",
      role:"Event design",description:"Floral arrangements carry the pink and orange tones of the entrance backdrop across the dinner table, down to the printed menus and folded napkins.",
      info:[["Brand","Buccellati"],["Format","Private dinner"]]
    }}/>
    <section className="dinner-gallery" aria-label="Dinner photographs">
      {dinnerGallery.map(([id,alt])=><img key={id} loading="lazy" decoding="async" src={dinnerPhoto(id)} alt={alt}/>)}
    </section>
  </main><StudioFooter/></div>;
}
const film=vividMedia+"full.mp4";

const linkedin = "https://www.linkedin.com/in/bosco-wing-pong-sin-51201b309";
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

function MotionCover({slug,title,subtitle}:{slug:string;title:string;subtitle?:string}){
  const project=work.find(p=>p.slug===slug)!;
  const clip=slug==="poly-mgm-museum-luminous-brilliance"
    ? new URL("../media/poly-stage.mp4",import.meta.url).href : previews[slug];
  return <section className="case-hero shared-cover">
    <video muted loop playsInline preload="metadata" src={clip} poster={posterFor(project)} aria-hidden="true"/>
    <div className="case-hero-overlay"><div className="case-hero-copy">
      <h1>{title}{subtitle && <small>{subtitle}</small>}</h1>
    </div></div>
  </section>;
}

export function VividlyPage(){
  return <div className="vividly-page vividly-hk">
    <CaseNav/>
    <MotionCover slug="vividly-hong-kong" title="Vividly Hong Kong" subtitle="by Hong Kong Design Centre"/>
    <main>
      <CaseStory story={{
        overview:"Six colourful geometric motifs marked the second anniversary of DX design hub.",
        role:"Motion KV & stage animation",
        description:"I animated the key visual and adapted it for the stage and ceiling. On stage, the motifs frame the event title. Overhead, repeating shapes turn the ceiling into a moving pattern.",
        info:[["Event","Vividly Hong Kong"],["Organisation","Hong Kong Design Centre"]]
      }}/>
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
  return <div className="vividly-page poly-page"><CaseNav/>
    <MotionCover slug="poly-mgm-museum-luminous-brilliance" title="Poly MGM Museum" subtitle="Luminous Brilliance"/>
    <main><CaseStory story={{
      overview:"Luminous Brilliance brings the colours and fine details of Zibo glass to the screens of Poly MGM Museum.",
      role:"Motion design",description:"Translucent petals catch the light and shift across the wide exhibition display.",
      info:[["Museum","Poly MGM Museum"],["Project","Luminous Brilliance"]]
    }}/><video src={polyFilm} controls playsInline preload="metadata" aria-label="Poly MGM Museum Luminous Brilliance"/><a href="/"><ArrowLeft className="folio-icon" aria-hidden="true" /> Back to works</a></main><StudioFooter/></div>;
}

export function ProjectStrip({ pathname }: { pathname: string }) {
  const [atTop,setAtTop]=useState(true);
  const slug=pathname.slice("/projects/".length);
  const group = rowFor(slug);
  const section = rows[group];
  const home=()=>navigateToPortfolio("/#work");
  const coverHeight=()=>document.querySelector<HTMLElement>(
    ".detail-layer:not([hidden],.outgoing) .case-hero"
  )?.offsetHeight || innerHeight;
  const more=()=>window.scrollTo({top:Math.max(0,coverHeight()-12),
    behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  const index=section.findIndex(p=>linkTo(p)===pathname);
  const next=section[(index+1)%section.length];
  useEffect(()=>{
    const scroll=()=>setAtTop(scrollY<coverHeight()*.45);
    const escape=(event:KeyboardEvent)=>{
      if(event.key==="Escape" && !document.querySelector("dialog[open], [role=dialog], :fullscreen"))home();
    };
    window.addEventListener("scroll",scroll);
    window.addEventListener("keydown",escape);
    scroll();
    return ()=>{
      window.removeEventListener("scroll",scroll);
      window.removeEventListener("keydown",escape);
    };
  },[pathname]);
  return <aside className="project-strip" data-top={atTop} aria-label="Browse projects">
    <div className="project-strip-actions">
      <button onClick={home}><ArrowLeft className="folio-icon" aria-hidden="true"/> Back to gallery</button>
      {atTop ? <button onClick={more}>Project details <ArrowDown className="folio-icon" aria-hidden="true"/></button> :
        <a href={linkTo(next)} onClick={openProject} title={next.name}>Next project <ArrowRight className="folio-icon" aria-hidden="true"/></a>}
    </div>
    <nav aria-label="Project thumbnails">{section.map(p => {
      const selected = pathname === linkTo(p);
      return <a key={p.slug} href={linkTo(p)} aria-label={p.name} title={p.name}
        aria-current={selected ? "page" : undefined} onClick={selected ? e=>{e.preventDefault();window.scrollTo(0,0)} : p.external?undefined:openProject}>
        <img src={thumbnailFor(p)} alt="" />
      </a>;
    })}</nav>
  </aside>;
}

export function TiffanyPage(){
 return <div className="case-page tiffany"><CaseNav/><main>
 <section className="case-hero case-hero-clean"><img src="/projects/tiffany/1.webp" alt="Tiffany Blue Box Café pavilion beneath the illuminated MGM atrium"/>
 <div className="case-hero-overlay"><div className="case-hero-copy"><h1>TIFFANY &amp; CO.<br/>MACAU 2027 EXHIBITION</h1><p>Concept Design</p></div></div></section>
 <CaseStory story={{
   overview:"A proposed exhibition in Macau celebrating 190 years of Tiffany & Co. in 2027.",
   role:"Spatial concept design",description:"A gift-box entrance leads visitors into the MGM atrium, where the Blue Box Café pavilion anchors the exhibition.",
   info:[["Location","Macau"],["Year","2027"],["Status","Concept proposal"]]
 }}/>
 <section className="tiffany-summary">
 <header><p>Tiffany &amp; Co. × MGM  /  Executive Summary</p><h2>MGM – The Only Partner Who Can Deliver Scale, Prestige, and Commercial Impact</h2></header>
 <div><ul><li><strong>Celebrate</strong> Tiffany &amp; Co.’s heritage, craftsmanship and cultural influence.</li>
 <li><strong>Attract</strong> millions of visitors through MGM’s arts and culture venues and the audience database it has built over two decades.</li>
 <li><strong>Drive</strong> sales through VIP events and a private dinner where guests can purchase high jewelry.</li>
 <li><strong>Leverage</strong> MGM’s plans and dedicated budget for Art Macao 2027, drawing on its experience producing international art exhibitions.</li></ul></div></section>
 <div className="tiffany-gallery">{["Night view of the gift-box entrance","Blue Box Café beneath the illuminated ceiling","Daylight view across the atrium"].map((alt,i)=><img key={alt} loading="lazy" src={"/projects/tiffany/"+(i+2)+".webp"} alt={alt}/>)}</div>
 </main><StudioFooter/></div>
}

export function SocialMediaPage(){
 return <div className="vividly-page social-media-page"><CaseNav/>
 <MotionCover slug="social-media-post-design" title="Social Media Post Design"/>
 <main>
 <CaseStory story={{
      overview:"A selection of visual identities designed for the social feed.",
      role:"Visual identity",description:"The reel brings individual posts together in sequence, showing how typography, imagery and colour change from one layout to the next.",
      info:[["Format","Social media posts"],["Presentation","Showreel"]]
    }}/>
 <video src={"/projects/social.mp4"} controls playsInline preload="metadata" aria-label="Social Media Post Design"/>
 <a href="/"><ArrowLeft className="folio-icon" aria-hidden="true" /> Back to works</a></main><StudioFooter/></div>;
}
