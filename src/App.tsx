import { projectTransition } from "./components/projectTransition";
import { AboutPage } from "./components/AboutPage";
import { flushSync } from "react-dom";
import { work, cover, posterFor, previews, StudioHome, StudioFooter, ProjectStrip, DinnerPage, VividlyPage, PolyPage, TiffanyPage, SocialMediaPage } from "./components/StudioHome";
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

function PortfolioApp() {
  const [layers, setLayers] = useState<string[]>([]);
  const [active, setActive] = useState(projectPath);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const project = work[paths.indexOf(active)];
    document.title = project ? project.name+" | Bosco Sin" : "Bosco Sin | AI Designer & Brand Experience";
  },[active]);

  useEffect(() => {
    const root = stage.current!;
    const rail = root.querySelector<HTMLElement>("#work")!;
    const restoration=history.scrollRestoration;
    history.scrollRestoration="manual";
    let current = "";
    let serial = 0;
    let origin: HTMLElement | undefined;
    let flight: ReturnType<typeof projectTransition> | undefined;
    let flyingPath = "";
    let slide: Animation[] = [];
    const finishFlight = async (id:number, next:string, page:HTMLElement) => {
      const running=flight!;
      await running.finished;
      if(id!==serial || flight!==running)return;
      running.dispose();
      flight=undefined;
      if(next){page.classList.remove("outgoing");page.style.top="";page.inert=false}
      if(!next){
        delete rail.dataset.frozen;
        page.hidden=true;
        page.querySelectorAll("video").forEach(v=>v.pause());
      }
      flushSync(()=>{setActive(next);setLayers(next?[next]:[])});
    };
    const select = async (event: Event) => {
      const pop = event.type === "popstate";
      const { url, source } = pop ? { url: projectPath() || location.href, source: undefined } : (event as CustomEvent).detail;
      const target = new URL(url, location.href);
      const next = paths.includes(target.pathname) ? target.pathname : "";
      if (next === current) {
        if (!next && pop) window.dispatchEvent(new Event("portfolio:filter"));
        return;
      }
      const id = ++serial;
      const previous=current;
      current=next;
      if (!pop) {
        const portfolioUrl = previous ? history.state?.portfolioUrl : location.pathname + location.search;
        history.pushState({ portfolioUrl, project: next }, "", next || target);
      }
      const index=(url:string)=>paths.indexOf(url);
      const panels = Array.from(root.querySelectorAll<HTMLElement>(".detail-layer"));
      const old = panels[index(previous)];
      if(flight && (!next || next===flyingPath)){
        flight.reverse();
        await finishFlight(id,next,panels[index(flyingPath)]);
        return;
      }
      flight?.dispose();
      flight=undefined;
      slide.forEach(a=>a.cancel());
      slide=[];
      const path = next || previous;
      if(source?.closest(".vertical-stage"))origin=source;
      const card=rail.querySelector<HTMLElement>('.vertical-stage a[href="'+path+'"]');
      if(!previous)rail.dispatchEvent(new Event("portfolio:freeze"));
      if(card!==origin){
        origin=card || undefined;
        if(origin)rail.scrollTop=Number(origin.dataset.offset);
        rail.dispatchEvent(new Event("portfolio:sync"));
      }
      for(const panel of panels)if(panel!==old)panel.hidden=true;
      const duration = (pop && !previous) || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 850;
      const easing = "cubic-bezier(.55,.025,.2,1)";
      const morph = async (page:HTMLElement,closing:boolean)=>{
        flyingPath=path;
        root.classList.add("in-flight");
        if(!closing)flushSync(()=>setActive(next));
        flight=projectTransition(root,page,origin,closing,duration);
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
      if (!next && target.search) window.dispatchEvent(new Event("portfolio:filter"));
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
        let hero=page.querySelector<HTMLImageElement>(".case-hero img");
        if(project && !hero && !page.querySelector(".shared-cover") && project.slug!=="3d-animation"){
          const frame=document.createElement("div");
          frame.className="case-hero shared-cover";
          if(previews[project.slug]){
            const video=origin?.querySelector("video");
            const film=document.createElement("video");
            film.muted=film.loop=film.autoplay=film.playsInline=true;
            film.src=project.slug==="poly-mgm-museum-luminous-brilliance" ? new URL("./media/poly-stage.mp4",import.meta.url).href : previews[project.slug];
            frame.append(film);
            if(video && video.src===film.src) film.currentTime=video.currentTime;
            void film.play().catch(()=>{});
          }else{hero=new Image();frame.append(hero)}
          if(page.querySelector(".vividly-page .case-hero-copy")){
            const overlay=document.createElement("div");
            overlay.className="case-hero-overlay";
            const copy=page.querySelector(".vividly-page .case-hero-copy");
            if(copy) overlay.append(copy);
            frame.append(overlay);
          }
          page.querySelector(".detail-content")!.prepend(frame);
        }
        if(hero && project){
          const asset=cover(project);
          if(hero.getAttribute("src")!==asset)hero.src=asset;
          const fallback=posterFor(project);
          hero.onerror=()=>{hero!.onerror=null;hero!.src=fallback};
          await hero.decode().catch(()=>{});
          if(hero.complete && !hero.naturalWidth && hero.getAttribute("src")!==fallback){
            hero.src=fallback;
            await hero.decode().catch(()=>{});
          }
        }
        const movie=page.querySelector<HTMLVideoElement>(".case-hero > video");
        if(movie){
          if(project)movie.poster=posterFor(project);
          const thumb=origin?.querySelector("video");
          if(thumb && thumb.src===movie.src) movie.currentTime=thumb.currentTime;
          void movie.play().catch(()=>{});
        }
        if(movie && movie.readyState<2) await Promise.race([
          new Promise(r=>movie.addEventListener("loadeddata",r,{once:true})),
          new Promise(r=>setTimeout(r,1500))
        ]);
        if(id!==serial)return;
        page.style.pointerEvents="";
        page.style.opacity="";
        if(previous && old){
          const direction=index(next)>index(previous)?1:-1;
          const move=(x:number)=>({transform:"translate3d("+x+"%,0,0)"});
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
        }else await morph(page,false);
      } else if(old) {
        old.style.top="0px";
        // Back during a pending asset load should dismiss it immediately.
        if(old.style.opacity==="0"){
          delete rail.dataset.frozen;
          old.hidden=true;
          flushSync(()=>{setActive("");setLayers([])});
        }else await morph(old,true);
      }
      if(id===serial)window.dispatchEvent(new Event("resize"));
    };
    const links = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (!link || link.origin!==location.origin || link.pathname!=="/" || !current) return;
      e.preventDefault();
      void select(new CustomEvent("portfolio:select",{detail:{url:link.search ? link.href : history.state?.portfolioUrl || "/"}}));
    };
    window.addEventListener("portfolio:select",select);
    if(projectPath()) queueMicrotask(()=>{if(!serial) void select(new Event("popstate"))});
    window.addEventListener("popstate",select);
    document.addEventListener("click",links);
    return () => {
      serial++;
      history.scrollRestoration=restoration;
      delete rail.dataset.frozen;
      flight?.dispose();
      slide.forEach(a=>a.cancel());
      window.removeEventListener("portfolio:select",select);
      window.removeEventListener("popstate",select);
      document.removeEventListener("click",links);
    };
  }, []);
  return <div ref={stage} className="portfolio-stage" data-expanded={Boolean(active)}>
    <div inert={Boolean(active)} className="gallery-layer"><StudioHome expanded={Boolean(active)} /></div>
    {paths.map(path => <div className="detail-layer" hidden={!layers.includes(path)} key={path}>{layers.includes(path) && <div className="detail-content" style={{display:"contents"}}><PageContent pathname={path}/></div>}</div>)}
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

export default function App(){return location.pathname.replace(/\/$/,"") === "/about" ? <AboutPage/> : <PortfolioApp/>}
