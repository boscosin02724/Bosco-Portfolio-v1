import { CaseLight, caseHue } from "./CaseLight";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { CaseNav } from "./CaseNav";
import { StudioFooter } from "./StudioHome";
import { profile } from "../data/portfolio";
import "../about-page.css";

const services=["Brand Identity","Art Direction","Campaign Key Visuals","Exhibition & Spatial Design","3D Rendering","3D & Motion Design","AI Content Creation","Social Media Design"];
const contexts=[
 {category:"Fashion & Exhibition",names:[["Bosideng","bosideng-50th-anniversary-exhibition","bosideng.png"]]},
 {category:"Art & Culture",names:[["M+","mplus-gala","mplus.svg"],["French May","french-may-monalisa-merch","french-may.png"],["Hong Kong Design Centre","vividly-hong-kong","hkdc.svg"],["Poly MGM Museum","poly-mgm-museum-luminous-brilliance","poly-museum.png"]]},
 {category:"Events & Entertainment",names:[["HAHALULU","hahalulu-mgm-macau","hahalulu.jpg"],["MGM","hahalulu-mgm-macau","mgm.svg"],["DJ Snake","dj-snake-live-in-hong-kong","djsnake.png"],["Poly","poly-mgm-museum-luminous-brilliance","poly.png"],["Game Source Entertainment","","gse.png"]]},
 {category:"Luxury",names:[["Buccellati","buccellati-hj-vip-dinner","buccellati.svg"],["Tiffany & Co.","tiffany-macau-2027","tiffany.svg"],["Chopard","","chopard.svg"]]},
 {category:"Education & Commerce",names:[["HKDI","","hkdi.svg"],["InvestHK","","invest.png"],["HKGCC","","hkgcc.png"],["FAHKC","","fahkc.png"],["FORTUNE","","fortune.svg"]]},
 {category:"Insurance",names:[["AIA","","aia.svg"],["FWD","","fwd.png"],["Prudential","","prudential.png"]]},
 {category:"Travel & Tourism",names:[["GTEF","","gtef.png"],["China Tourism Group","","ctg.png"]]},
];
const ease = [.22, .68, .15, 1] as const;
const rise = {
 hidden: {opacity:0, y:"0.36em"},
 visible: {opacity:1, y:0, transition:{duration:1.05,ease}}
};

function ServiceList({items,className}:{items:string[];className?:string}){
 const reduced=useReducedMotion();
 return <motion.ul className={className} initial={reduced?false:"hidden"}
   whileInView="visible" viewport={{once:true,amount:"some"}}
   variants={{visible:{transition:{delayChildren:.1,staggerChildren:.075}}}}>
   {items.map(item=><motion.li key={item} variants={rise}>{item}</motion.li>)}
 </motion.ul>;
}

function Reveal({text,delay}:{text:string;delay:number}){
 const reduced=useReducedMotion();
 if(reduced)return <>{text}</>;
 return <motion.span initial="hidden" whileInView="visible" viewport={{once:true}}
   variants={{visible:{transition:{delayChildren:delay,staggerChildren:.014}}}}>
   {text.split(" ").map((word,i)=><span key={i}><motion.span
     style={{display:"inline-block"}} variants={rise}
   >{word}</motion.span>{" "}</span>)}
 </motion.span>;
}

export function AboutPage(){
 return <div className="info-about" style={{"--hue":caseHue("/about")} as React.CSSProperties}>
   <CaseLight path="/about"/><CaseNav/>
 <main>
 <section id="introduction" className="info-intro">
 <div><p className="info-label">About Bosco Sin</p><h1><Reveal delay={.12} text="I design brand experiences through AI, motion and spatial storytelling."/></h1><p className="info-statement"><Reveal delay={.28} text={`${profile.bio} My practice connects visual identity, moving image and physical space, from exhibition concepts to campaign visuals and social content.`}/></p></div>
 <aside id="practice"><h2 className="info-label">Focus &amp; approach</h2><ul><li>Clear visual storytelling</li><li>Connected brand experiences</li><li>Care in every detail</li><li>Ideas shaped through experimentation</li><li>Motion with purpose</li><li>Design across formats</li></ul><a className="info-resume" href="/BOSCOSIN_CV_26JUL.pdf">View résumé <ArrowUpRight className="folio-icon" aria-hidden="true" /></a></aside>
 </section>
 <section id="services" className="info-services">
 <aside><h2 className="info-label"><Reveal delay={0} text="Project contexts"/></h2><ServiceList items={["Exhibitions & cultural spaces", "Events & entertainment", "Fashion & luxury", "Brand campaigns", "Digital & social content"]}/></aside>
 <div><h2 className="info-label"><Reveal delay={0} text="Services"/></h2><ServiceList className="info-service-list" items={services}/></div>
 <aside className="info-reel"><a href="/showreel.mp4"><video src="/showreel.mp4" muted playsInline preload="metadata" aria-label="Bosco Sin showreel preview"/><span>Watch reel ▶</span></a></aside>
 </section>
 <section id="projects" className="info-brands"><header><h2>Selected project brands</h2><p>Brands and cultural names represented in the portfolio.<br/>Includes concept design work.</p></header>
 {contexts.map(group=><div className="info-brand-row" key={group.category}><h3>({group.category})</h3><div>{group.names.map(([name,slug,logo])=><div className={"info-logo info-logo-"+logo.split(".")[0]} key={name}>{slug?<a href={"/projects/"+slug} aria-label={name}><img src={"/brands/"+logo} alt={name} loading="lazy"/></a>:<img src={"/brands/"+logo} alt={name} loading="lazy"/>}</div>)}</div></div>)}
 </section>
 </main><StudioFooter/></div>
}
