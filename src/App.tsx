import { CaseLight, caseHue } from "./components/CaseLight";
import { holdIndex, projectTransition } from "./components/projectTransition";
import { AboutPage } from "./components/AboutPage";
import { flushSync } from "react-dom";
import { work, cover, posterFor, filmFor, rowFor } from "./components/catalog";
import { FilmPage } from "./components/FilmPage";
import { Exhibition } from "./components/Exhibition";
import { StudioFooter, ProjectStrip, FacadePage, PrudentialPage, DinnerPage, VividlyPage, PolyPage, TiffanyPage, SocialMediaPage } from "./components/StudioHome";
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const BosidengProjectPage = lazy(() =>
  import("./components/BosidengProjectPage").then((module) => ({ default: module.BosidengProjectPage })),
);
const HahaluluProjectPage = lazy(() =>
  import("./components/HahaluluProjectPage").then((module) => ({ default: module.HahaluluProjectPage })),
);
const MplusProjectPage = lazy(() =>
  import("./components/MplusProjectPage").then((module) => ({ default: module.MplusProjectPage })),
);
const DjSnakeProjectPage = lazy(() =>
  import("./components/DjSnakeProjectPage").then((module) => ({ default: module.DjSnakeProjectPage })),
);
const FrenchMayMonalisaProjectPage = lazy(() =>
  import("./components/FrenchMayMonalisaProjectPage").then((module) => ({ default: module.FrenchMayMonalisaProjectPage })),
);
const ThreeDAnimationProjectPage = lazy(() =>
  import("./components/ThreeDAnimationProjectPage").then((module) => ({
    default: module.ThreeDAnimationProjectPage,
  })),
);

function AppMotionEffects({ rootRef }: { rootRef: RefObject<HTMLDivElement | null> }) {
  useEffect(() => {
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
        gsap.fromTo(
          element,
          { autoAlpha: 0, y: 42 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 1.25,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 84%",
            },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((element) => {
        gsap.to(element, {
          yPercent: -10,
          ease: "none",
          scrollTrigger: {
            trigger: element,
            scrub: 1.2,
          },
        });
      });
    }, rootRef);

    return () => context.revert();
  }, [rootRef]);

  return null;
}

function ProjectFallback() {
  return <div className="min-h-screen bg-ink" aria-hidden="true" />;
}

function RouteReadySignal() {
  useLayoutEffect(() => {
    document.documentElement.dataset.routeReady = "true";
    window.dispatchEvent(new Event("bosco:route-ready"));

    return () => {
      delete document.documentElement.dataset.routeReady;
    };
  }, []);

  return null;
}

const paths = work.map(p=>"/projects/"+p.slug);
const projectPath = () => paths.includes(location.pathname.replace(/\/$/,"")) ? location.pathname.replace(/\/$/,"") : history.state?.project || "";

// Keep the originating card across thumbnails, reloads and deep links.
function galleryFor(path: string) {
  const slug = path.slice("/projects/".length);
  return "/?category="+rowFor(slug)+"&piece="+slug+"#work";
}

export default function App() {
  const [about,setAbout]=useState(()=>location.pathname.replace(/\/$/,"")==="/about");
  const [layers, setLayers] = useState<string[]>([]);
  const [active, setActive] = useState(projectPath);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const project = work[paths.indexOf(active)];
    document.title = about ? "About | Bosco Sin" : project ? project.name+" | Bosco Sin" : "Bosco Sin | AI Designer & Brand Experience";
  },[active,about]);

  useEffect(() => {
    const root = stage.current!;
    const rail = root.querySelector<HTMLElement>("#work")!;
    const restoration=history.scrollRestoration;
    history.scrollRestoration="manual";
    let current = "";
    let showingAbout=about;
    // A second thumbnail may be pressed before the first chunk decodes.
    // Only transition out of a page which has actually been presented.
    let presented = "";
    let serial = 0;
    let origin: HTMLElement | undefined;
    let flight: ReturnType<typeof projectTransition> | undefined;
    let held:ReturnType<typeof holdIndex>;
    let flyingPath = "";
    let slide: Animation[] = [];
    const finishFlight = async (id:number, next:string, page:HTMLElement) => {
      const running=flight!;
      await running.finished;
      if(id!==serial || flight!==running)return;
      running.dispose();
      flight=undefined;
      presented=next;
      if(next){page.classList.remove("outgoing");page.style.top="";page.inert=false}
      if(!next){
        delete rail.dataset.frozen;
        page.hidden=true;
        page.querySelectorAll("video").forEach(v=>v.pause());
      }
      flushSync(()=>{setActive(next);setLayers(next?[next]:[])});
      if (!next) {
        const focus = rail.dataset.intro === "true" ? rail.querySelector<HTMLElement>(".enter-projects") : origin;
        if (!document.querySelector("dialog[open]")) focus?.focus({preventScroll:true});
      }
      else page.focus({preventScroll:true});
    };
    const select = async (event: Event) => {
      const pop = event.type === "popstate";
      const { url } = pop ? { url: projectPath() || location.href } : (event as CustomEvent).detail;
      let target = new URL(url, location.href);
      const toAbout=target.pathname.replace(/\/$/,"")==="/about";
      // Keep the exhibition and its audio context alive across About visits.
      if(toAbout || showingAbout) {
        if(toAbout || target.pathname==="/") {
          if(!pop && location.href!==target.href) history.pushState(null,"",target);
          ++serial;
          flight?.dispose();
          flight=undefined;
          held?.still.remove();
          slide.forEach(animation=>animation.cancel());
          slide=[];
          delete rail.dataset.frozen;
          current=presented="";
          showingAbout=toAbout;
          setActive("");
          setLayers([]);
          setAbout(toAbout);
          if(!toAbout) rail.dispatchEvent(new CustomEvent("portfolio:focus"));
          window.scrollTo({top:0,behavior:"instant"});
          return;
        } else {
          showingAbout=false;
          setAbout(false);
        }
      }
      if (!pop && current && target.pathname==="/" && !target.search &&
          (!target.hash || target.hash==="#work")) {
        const saved = new URL(history.state?.portfolioUrl || "/", location.origin);
        const piece = saved.searchParams.get("piece");
        const returnPath = piece && paths.includes("/projects/"+piece) ? "/projects/"+piece : current;
        target = saved.hash==="#index" && !(event as CustomEvent).detail.cards ? saved : new URL(galleryFor(returnPath), location.origin);
      }
      const next = paths.includes(target.pathname) ? target.pathname : "";
      if (next === current) {
        if(next && !pop)window.scrollTo({top:0,behavior:"instant"});
        return;
      }
      const id = ++serial;
      held?.still.remove();
      held=!pop && next && !current ? holdIndex(root,(event as CustomEvent).detail.source) : undefined;
      const requested=current;
      const previous=presented;
      current=next;
      if (!pop) {
        const portfolioUrl = requested ? history.state?.portfolioUrl || galleryFor(requested)
          : location.hash==="#index" ? location.href : galleryFor(next);
        const works=history.state?.works ?? (target.hash==="#index" ? {scroll:0} : undefined);
        history.pushState({ portfolioUrl, project: next, works }, "", next || target);
      }
      const index=(url:string)=>paths.indexOf(url);
      const panels = Array.from(root.querySelectorAll<HTMLElement>(".detail-layer"));
      const old = panels[index(previous)];
      // A zero-duration reverse morph still paints the home rail for a frame.
      // Replace the case and restore the modal in the same React commit.
      if (!next && target.hash==="#index") {
        flight?.dispose();
        flight=undefined;
        slide.forEach(a=>a.cancel());
        slide=[];
        presented="";
        delete rail.dataset.frozen;
        window.scrollTo({top:0,behavior:"instant"});
        flushSync(()=>{
          rail.dispatchEvent(new CustomEvent("portfolio:focus",{detail:requested}));
          setActive("");
          setLayers([]);
        });
        return;
      }
      if(flight && (!next || next===flyingPath)){
        flight.reverse();
        if (!next) flushSync(()=>rail.dispatchEvent(new CustomEvent("portfolio:focus",{detail:flyingPath})));
        await finishFlight(id,next,panels[index(flyingPath)]);
        return;
      }
      flight?.dispose();
      flight=undefined;
      slide.forEach(a=>a.cancel());
      slide=[];
      if(next===previous){
        for(const panel of panels)panel.hidden=panel!==old;
        if(old){
          old.classList.remove("outgoing");
          old.style.top="";
          old.inert=false;
        }else delete rail.dataset.frozen;
        flushSync(()=>{setActive(next);setLayers(next?[next]:[])});
        return;
      }
      const path = next || previous;
      if(!previous)rail.dataset.frozen="";
      // Align the card before the case opens or restores its gallery.
      flushSync(()=>rail.dispatchEvent(new CustomEvent("portfolio:focus",{detail:path})));
      origin=rail.querySelector<HTMLElement>(".exhibit-art") || undefined;
      for(const panel of panels)if(panel!==old)panel.hidden=true;
      const duration = (pop && !previous) || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : previous && next ? 710 : 1280;
      const easing = "cubic-bezier(.55,.025,.2,1)";
      const morph = async (page:HTMLElement,closing:boolean)=>{
        flyingPath=path;
        root.classList.add("in-flight");
        if(!closing){presented=next;flushSync(()=>setActive(next))}
        flight=projectTransition(root,page,origin,closing,duration,held);
        held=undefined;
        await finishFlight(id,next,page);
      };
      if (old) {
        old.style.top = -scrollY + "px";
        old.classList.add("outgoing");
        old.inert = true;
      }
      flushSync(() => {
        if(previous && next) setActive(next);
        setLayers([...new Set([previous, next].filter(Boolean))]);
      });
      window.scrollTo({top:0,behavior:"instant"});

      if (next) {
        const page = panels[paths.indexOf(next)];
        page.hidden=false;
        page.style.zIndex="2";
        if(old) old.style.zIndex="1";
        page.classList.remove("outgoing");
        page.style.top = "";
        page.inert = false;
        page.style.opacity = "0";
        page.style.pointerEvents="none";
        const deadline = performance.now()+1800;
        while (!page.querySelector("main") && performance.now()<deadline && id===serial)
          await new Promise(requestAnimationFrame);
        if(id!==serial)return;
        const project=work[index(next)];
        const hero=page.querySelector<HTMLImageElement>(".case-hero img");
        if(hero && project){
          const asset=cover(project);
          if(hero.getAttribute("src")!==asset)hero.src=asset;
          const fallback=posterFor(project);
          hero.onerror=()=>{hero!.onerror=null;hero!.src=fallback};
          await Promise.race([hero.decode().catch(()=>{}),new Promise(r=>setTimeout(r,900))]);
          if(hero.complete && !hero.naturalWidth && hero.getAttribute("src")!==fallback){
            hero.src=fallback;
            await hero.decode().catch(()=>{});
          }
        }
        if(id!==serial)return;
        const movie=page.querySelector<HTMLVideoElement>(".case-hero > video");
        if(movie){
          if(project)movie.poster=posterFor(project);
          const thumb=origin?.querySelector("video");
          if(thumb && thumb.src===movie.src) movie.currentTime=thumb.currentTime;
          if(!matchMedia("(prefers-reduced-motion: reduce)").matches)void movie.play().catch(()=>{});
        }
        page.style.pointerEvents="";
        page.style.opacity="";
        if(previous && old){
          presented=next;
          const direction=index(next)>index(previous)?1:-1;
          const move=(x:number)=>({
            transformOrigin:"50% "+(innerHeight*.44)+"px",
            transform:"perspective(1350px) translate3d("+x*.55+"%,0,"+(-Math.abs(x)*6)+"px) rotateY("+(-x*.31)+"deg)",
            opacity:1-Math.abs(x)/100
          });
          slide=[
            old.animate([move(0),move(-100*direction)],{duration,easing,fill:"both"}),
            page.animate([move(100*direction),move(0)],{duration,easing,fill:"both"})
          ];
          await slide[1].finished.catch(()=>{});
          if(id!==serial)return;
          old.hidden=true;
          old.querySelectorAll("video").forEach(v=>v.pause());
          slide.forEach(a=>a.cancel());
          slide=[];
          setLayers([next]);
          if(!root.querySelector(".project-strip")?.contains(document.activeElement))page.focus({preventScroll:true});
        }else await morph(page,false);
      } else if(old) {
        old.style.top="0px";
        await morph(old,true);
      }
      if(id===serial)window.dispatchEvent(new Event("resize"));
    };
    const links = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.origin!==location.origin || link.target==="_blank") return;
      if (link.pathname!=="/about" && !(link.pathname==="/" && (current || showingAbout)) &&
          !(showingAbout && paths.includes(link.pathname))) return;
      e.preventDefault();
      const url = link.href;
      void select(new CustomEvent("portfolio:select",{detail:{url,cards:link.hash==="#work" && !!link.closest(".folio-nav")}}));
    };
    window.addEventListener("portfolio:select",select);
    if(projectPath()) queueMicrotask(()=>{if(!serial) void select(new Event("popstate"))});
    window.addEventListener("popstate",select);
    document.addEventListener("click",links);
    return () => {
      serial++;
      history.scrollRestoration=restoration;
      delete rail.dataset.frozen;
      held?.still.remove();
      flight?.dispose();
      slide.forEach(a=>a.cancel());
      window.removeEventListener("portfolio:select",select);
      window.removeEventListener("popstate",select);
      document.removeEventListener("click",links);
    };
  }, []);
  return <div ref={stage} className="portfolio-stage" data-expanded={about || Boolean(active)}>
    <div inert={about || Boolean(active)} className="gallery-layer"><Exhibition expanded={about || Boolean(active)} /></div>
    {about && <AboutPage/>}
    {paths.map(path => <div className="detail-layer" tabIndex={-1} style={{"--hue":caseHue(path)} as React.CSSProperties} hidden={!layers.includes(path)} key={path}>{layers.includes(path) && <div className="detail-content" style={{display:"contents"}}><CaseLight path={path}/><PageContent pathname={path}/></div>}</div>)}
    {active && <ProjectStrip pathname={active}/>}
  </div>;
}

function PageContent({ pathname }: { pathname: string }) {
  const appRef = useRef<HTMLDivElement>(null);
  const isBosidengProject = pathname === "/projects/bosideng-50th-anniversary-exhibition";
  const isHahaluluProject = pathname === "/projects/hahalulu-mgm-macau";
  const isMplusProject = pathname === "/projects/mplus-gala";
  const isDjSnakeProject = pathname === "/projects/dj-snake-live-in-hong-kong";
  const isFrenchMayMonalisaProject = pathname === "/projects/french-may-monalisa-merch";
  const isThreeDAnimationProject = pathname === "/projects/3d-animation";

  const film = filmFor(pathname.slice("/projects/".length));
  if (film) return <><FilmPage film={film}/><StudioFooter/></>;
  if (pathname === "/projects/naked-eye-3d-display-design") return <FacadePage/>;
  if (pathname === "/projects/prudential-wealth-hnw-launch-event") return <PrudentialPage/>;
  if (pathname === "/projects/buccellati-hj-vip-dinner") return <DinnerPage/>;
  if (pathname === "/projects/vividly-hong-kong") return <VividlyPage/>;
  if (pathname === "/projects/social-media-post-design") return <SocialMediaPage/>;
  if (pathname === "/projects/tiffany-macau-2027") return <TiffanyPage/>;
  if (pathname === "/projects/poly-mgm-museum-luminous-brilliance") return <PolyPage/>;
  if (isBosidengProject) {
    return (
      <div ref={appRef} className="min-h-screen bg-paper text-ink selection:bg-accent selection:text-white">

        <Suspense fallback={<ProjectFallback />}>
          <BosidengProjectPage />
          <RouteReadySignal key={`ready-${pathname}`} />
          <AppMotionEffects key={`motion-${pathname}`} rootRef={appRef} />
        </Suspense>
        <StudioFooter />
      </div>
    );
  }

  if (isHahaluluProject) {
    return (
      <div ref={appRef} className="min-h-screen bg-paper text-ink selection:bg-accent selection:text-white">

        <Suspense fallback={<ProjectFallback />}>
          <HahaluluProjectPage />
          <RouteReadySignal key={`ready-${pathname}`} />
          <AppMotionEffects key={`motion-${pathname}`} rootRef={appRef} />
        </Suspense>
        <StudioFooter />
      </div>
    );
  }

  if (isMplusProject) {
    return (
      <div ref={appRef} className="min-h-screen bg-paper text-ink selection:bg-accent selection:text-white">

        <Suspense fallback={<ProjectFallback />}>
          <MplusProjectPage />
          <RouteReadySignal key={`ready-${pathname}`} />
          <AppMotionEffects key={`motion-${pathname}`} rootRef={appRef} />
        </Suspense>
        <StudioFooter />
      </div>
    );
  }

  if (isDjSnakeProject) {
    return (
      <div ref={appRef} className="min-h-screen bg-paper text-ink selection:bg-accent selection:text-white">

        <Suspense fallback={<ProjectFallback />}>
          <DjSnakeProjectPage />
          <RouteReadySignal key={`ready-${pathname}`} />
          <AppMotionEffects key={`motion-${pathname}`} rootRef={appRef} />
        </Suspense>
        <StudioFooter />
      </div>
    );
  }

  if (isFrenchMayMonalisaProject) {
    return (
      <div ref={appRef} className="min-h-screen bg-paper text-ink selection:bg-accent selection:text-white">

        <Suspense fallback={<ProjectFallback />}>
          <FrenchMayMonalisaProjectPage />
          <RouteReadySignal key={`ready-${pathname}`} />
          <AppMotionEffects key={`motion-${pathname}`} rootRef={appRef} />
        </Suspense>
        <StudioFooter />
      </div>
    );
  }

  if (isThreeDAnimationProject) {
    return (
      <div ref={appRef} className="min-h-screen bg-ink text-white selection:bg-accent selection:text-white">

        <Suspense fallback={<ProjectFallback />}>
          <ThreeDAnimationProjectPage />
          <RouteReadySignal key={`ready-${pathname}`} />
          <AppMotionEffects key={`motion-${pathname}`} rootRef={appRef} />
        </Suspense>
        <StudioFooter />
      </div>
    );
  }

  return null;
}
