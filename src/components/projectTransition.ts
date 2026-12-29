type Media = HTMLImageElement | HTMLVideoElement;

// Animate the live detail cover, not a screenshot of it. The crop and media
// share one clock, including when the user goes back during the transition.
export function projectTransition(root: HTMLElement, layer: HTMLElement,
  origin: HTMLElement | undefined, closing: boolean, duration: number) {
  const rail = root.querySelector<HTMLElement>("#work")!;
  const rect = origin?.getBoundingClientRect();
  const media = layer.querySelector<Media>(".case-hero > :is(img,video)");
  const thumb = origin?.querySelector<Media>("img,video");
  const strip = root.querySelector<HTMLElement>(".project-strip");
  const animations: Animation[] = [];
  const timing = {duration, fill:"both", easing:"cubic-bezier(.58,.01,.12,1)",
    direction: closing ? "reverse" : "normal"} as const;
  const animate = (element: Element, frames: Keyframe[], easing: string = timing.easing) => {
    const animation = element.animate(frames, {...timing,easing});
    animations.push(animation);
    return animation;
  };

  root.classList.add("in-flight");
  layer.classList.add("morphing");
  const viewport = layer.getBoundingClientRect();
  const end = media?.getBoundingClientRect() ?? viewport;
  const card = rect || new DOMRect(viewport.width*.85,viewport.height*.91,48,32);
  // Move the whole page from the card's top edge. The hero and the
  // page mask grow together, so details come in below a short mobile cover.
  const inset = `inset(0px ${viewport.width-card.right}px ${viewport.height-card.height}px ${card.left}px)`;
  const mask = animate(layer,[
    {clipPath:inset,transform:`translateY(${card.top}px)`},
    {clipPath:"inset(0px 0px 0px 0px)",transform:"translateY(0px)"}
  ]);
  const fade = [{opacity:1},{opacity:0,offset:.7},{opacity:0}];
  rail.querySelectorAll(".exhibit-caption,.view-piece,.playback-tools,.category-tools,.folio-nav").forEach(node=>animate(node,fade));
  const box=(b:DOMRect)=>({
    width:b.width+"px",height:b.height+"px",
    transform:`translate3d(${b.left}px,${b.top}px,0)`
  });
  let preview: HTMLElement | undefined;
  if(media){
    const hero=media.parentElement!;
    const style=getComputedStyle(media);
    const position=style.objectPosition;
    const padding=style.paddingTop;
    const opacity=style.opacity;
    // Reveal any edge gradient gradually, starting outside the card crop.
    if(style.maskImage!=="none"){
      animate(media,[
        {maskSize:"100% 150%",maskPosition:"center"},
        {maskSize:"100% 100%",maskPosition:"center"}
      ]);
    }
    // Resize the crop, never the image's aspect ratio.
    animate(hero,[{height:card.height+"px"},{height:end.height+"px"}]);
    animate(media,[
      {width:card.width+"px",transform:`translateX(${card.left}px)`,objectPosition:"50% 50%",paddingBlock:"0px",opacity:1},
      {width:end.width+"px",transform:"translateX(0px)",objectPosition:position,paddingBlock:padding,opacity}
    ]);
    if(thumb instanceof HTMLVideoElement && media instanceof HTMLVideoElement && thumb.src===media.src){
      const [playing,joining]=closing ? [media,thumb] : [thumb,media];
      if(joining.readyState>=1 && Math.abs(joining.currentTime-playing.currentTime)>.045)
        joining.currentTime=playing.currentTime;
    }
    // A few projects intentionally use different preview and feature artwork.
    // Blend the original framing over the cover only for those projects.
    if(thumb && thumb.src!==media.src){
      if(thumb instanceof HTMLImageElement && thumb.naturalWidth) {
        const image=thumb.cloneNode(false) as HTMLImageElement;
        image.style.filter=getComputedStyle(thumb).filter;
        preview=image;
      }else if(thumb instanceof HTMLVideoElement && thumb.readyState>=2){
        const canvas=document.createElement("canvas");
        canvas.width=thumb.videoWidth;canvas.height=thumb.videoHeight;
        canvas.getContext("2d")?.drawImage(thumb,0,0);
        preview=canvas;
      }else if(thumb instanceof HTMLVideoElement && thumb.poster){
        const poster=new Image();
        poster.src=thumb.poster;
        preview=poster;
      }
      if(preview){
        preview.style.cssText+=";position:absolute;object-fit:cover;max-width:none;pointer-events:none";
        preview.style.cssText+=";inset:0 auto auto 0;z-index:1";
        hero.append(preview);
        animate(preview,[box(new DOMRect(card.left,0,card.width,card.height)),box(end)]);
        animate(preview,[{opacity:1},{opacity:1,offset:.12},{opacity:0,offset:.68},{opacity:0}],"ease-in-out");
      }
    }
  }
  const reveal=[{opacity:0},{opacity:0,offset:.46},{opacity:1}];
  layer.querySelectorAll(".case-hero-overlay,.folio-nav").forEach(node=>animate(node,reveal,"linear"));
  if(strip) animate(strip,reveal,"linear");
  return {
    finished: mask.finished.catch(()=>{}),
    reverse: ()=>animations.forEach(a=>a.reverse()),
    dispose: ()=>{
      animations.forEach(a=>a.cancel());
      preview?.remove();
      layer.classList.remove("morphing");
      root.classList.remove("in-flight");
    }
  };
}
