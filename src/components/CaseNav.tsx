import { SoundToggle } from "./SoundEntrance";
import { navigateToPortfolio, openProject } from "./openProject";
import { ArrowUpRight, ChevronUp, ChevronDown } from "lucide-react";
import {useState,useLayoutEffect,useRef} from "react";
import { collection, linkTo, groups as sections } from "./catalog";
export const groups=sections.map(name=>name.toLowerCase());
export function CaseNav({filter=0,choose,onHome,quick=!choose && location.pathname.startsWith("/projects/")}:{quick?:boolean;filter?:number;choose?:(i:number)=>void;onHome?:()=>void}){
 const showAll=()=>{set("");if(choose)choose(0);else navigateToPortfolio("/#index")};
 const [panel,set]=useState("");
 const nav=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
   if(choose)return;
   const bar=nav.current!;
   const canvas=document.createElement("canvas");canvas.width=canvas.height=5;
   const ctx=canvas.getContext("2d",{willReadFrequently:true})!;
   let sampled=-Infinity;
   const update=()=>{
     if(bar.closest("[hidden],.outgoing,.morphing"))return;
     sampled=performance.now();
     for(const item of Array.from(bar.children)){
       const rect=item.getBoundingClientRect();
       if(!rect.width)continue;
       const x=rect.left+Math.min(45,rect.width/2),y=rect.top+10;
       const stack=document.elementsFromPoint(x,y).filter(n=>!bar.contains(n));
       const media=stack.find(n=>n instanceof HTMLImageElement||n instanceof HTMLVideoElement);
       let tone=255;
       for(const n of stack){
         const rgb=getComputedStyle(n).backgroundColor.match(/[0-9.]+/g)?.map(Number);
         if(rgb&&(rgb[3]??1)>.6){tone=.299*rgb[0]+.587*rgb[1]+.114*rgb[2];break}
       }
       if(media instanceof HTMLImageElement||media instanceof HTMLVideoElement){
         const w=media instanceof HTMLVideoElement?media.videoWidth:media.naturalWidth;
         const h=media instanceof HTMLVideoElement?media.videoHeight:media.naturalHeight;
         const r=media.getBoundingClientRect(),scale=Math.max(r.width/w,r.height/h);
         if(w&&h)try{
           ctx.drawImage(media,w/2+(x-r.left-r.width/2)/scale-20,h/2+(y-r.top-r.height/2)/scale-10,40,20,0,0,5,5);
           const data=ctx.getImageData(0,0,5,5).data;tone=0;
           for(let i=0;i<data.length;i+=4)tone+=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/25;
           if(media.closest(".case-hero"))tone*=.66;
         }catch{canvas.width=5}
       }
       item.classList.toggle("light-type",tone<142);
     }
   };
   let frame=0;
   const schedule=()=>{if(!frame && performance.now()-sampled>=80)frame=requestAnimationFrame(()=>{frame=0;update()})};
   update();window.addEventListener("scroll",schedule);window.addEventListener("resize",schedule);document.addEventListener("load",schedule,true);
   const timer=setInterval(schedule,450);
   return ()=>{clearInterval(timer);cancelAnimationFrame(frame);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);document.removeEventListener("load",schedule,true)};
 },[choose,panel]);
 return <nav ref={nav} className="folio-nav" aria-label="Primary" onClickCapture={e=>{
   if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
   const item=(e.target as Element).closest("a,button");
   item?.animate([{opacity:.4,translate:"0 3px"},{opacity:1,translate:"0 0"}],
     {duration:340,easing:"cubic-bezier(.16,1,.3,1)"});
 }} onKeyDown={e=>{if(e.key==="Escape")set("")}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))set("")}}>
 <a href="/" onClick={e=>{
   if(!onHome || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
   e.preventDefault();
   onHome();
 }}>home</a>
 {choose || quick ? <div className="quick-projects"
   onPointerEnter={e=>{if(quick && e.pointerType==="mouse")set("quick")}}
   onPointerLeave={e=>{if(panel==="quick" && !e.currentTarget.contains(document.activeElement))set("")}}>
   <button aria-expanded={quick ? panel==="quick" : undefined}
     onKeyDown={e=>{if(quick && e.key==="ArrowDown"){e.preventDefault();set("quick");const wrap=e.currentTarget.parentElement;requestAnimationFrame(()=>wrap?.querySelector("a")?.focus())}}}
     onClick={showAll}>[ + ]　all projects</button>
   {quick && panel==="quick" && <div className="project-drop" onClick={()=>set("")}>
     <div className="folio-options project-options" data-lenis-prevent>
       {collection.map(item=><a key={item.slug} href={linkTo(item)} title={item.name}
         onClick={item.external ? undefined : openProject}>
         <span>{item.title}</span><ArrowUpRight size={13}/>
       </a>)}
       <button onClick={showAll}>View all <ArrowUpRight size={15}/></button>
     </div>
   </div>}
 </div> : <div><button aria-expanded={panel==="categories"} onClick={()=>set(panel==="categories"?"":"categories")}>[ {panel==="categories"?<ChevronUp className="folio-icon" aria-hidden="true" />:<ChevronDown className="folio-icon" aria-hidden="true" />} ]　{groups[filter]}</button>
 {panel==="categories"&&<div className="folio-options">{groups.map((g,i)=><a key={g} href={"/?category="+i+"#work"} onClick={()=>set("")}>{g}</a>)}</div>}</div>}
 <div className="folio-links"><a href="/#work">projects,</a> <a href="/about">about,</a> <button onClick={()=>set(panel==="contact"?"":"contact")}>contact,</button> <a href="/BOSCOSIN_CV_26JUL.pdf">résumé <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></div>
 <div><SoundToggle/><button aria-expanded={panel==="menu"} onClick={()=>set(panel==="menu"?"":"menu")}>{panel==="menu"?"close":"menu"}</button>
 {panel==="menu"&&<div className="folio-options folio-menu" onClick={()=>set("")}><a href="/#work">projects</a><a href="/about">about</a><button onClick={e=>{e.stopPropagation();set("contact")}}>contact</button><a href="/#reel">showreel <ArrowUpRight className="folio-icon" aria-hidden="true" /></a><a href="https://bc813323.boscography.pages.dev/">photography <ArrowUpRight className="folio-icon" aria-hidden="true" /></a><a href="/BOSCOSIN_CV_26JUL.pdf">résumé <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></div>}</div>{panel==="about"&&<div className="nav-info">Bosco Sin<br/>Brand identity, motion design and spatial storytelling.</div>}
 {panel==="contact"&&<div className="nav-info"><a href="https://www.linkedin.com/in/bosco-wing-pong-sin-51201b309">LinkedIn <ArrowUpRight className="folio-icon" aria-hidden="true" /></a>　<a href="https://www.instagram.com/bosco.wpsin/">Instagram <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></div>}</nav>
}
