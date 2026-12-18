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
  // A short cover can end above the original card. Move the page with
  // the card so the expanding image stays inside its cover throughout.
  const shift = Math.max(0,card.bottom-end.height);
  const from = new DOMRect(card.left,card.top-shift,card.width,card.height);
  const inset = `inset(${from.top}px ${viewport.width-from.right}px ${viewport.height-from.bottom}px ${from.left}px)`;
  const mask = animate(layer,[
    {clipPath:inset,transform:`translateY(${shift}px)`},
    {clipPath:"inset(0px 0px 0px 0px)",transform:"translateY(0px)"}
  ]);
  // Hand off all cards to their strip counterparts in the same frame.
  const fade = [{opacity:1},{opacity:0,offset:.7},{opacity:0}];
  rail.querySelectorAll(".index-title,.index-meta,.archive-foot,.folio-nav").forEach(node=>animate(node,fade));
  const geometry = (node: Media, w: number, h: number) => {
    // Match the final CSS crop, including any space above and below the photo.
    const style = getComputedStyle(node);
    const top = parseFloat(style.paddingTop);
    const height = end.height - top - parseFloat(style.paddingBottom);
    const position = style.objectPosition.split(" ");
    const at = (box: DOMRect, xAlign = .5, yAlign = .5) => {
      const scale = Math.max(box.width/w,box.height/h);
      const x = box.left+(box.width-w*scale)*xAlign;
      const y = box.top+(box.height-h*scale)*yAlign-top;
      return {transformOrigin:`0 ${top}px`,objectFit:"fill",
        transform:`translate3d(${x}px,${y}px,0) scale(${w*scale/end.width},${h*scale/height})`};
    };
    const target = new DOMRect(end.left,end.top+top,end.width,height);
    const align = (value:string) => value?.endsWith("%") ? parseFloat(value)/100 : .5;
    animate(node,[at(from),at(target,align(position[0]),align(position[1]))]);
  };
  let preview: HTMLElement | undefined;
  if(media){
    const [w,h] = media instanceof HTMLImageElement ?
      [media.naturalWidth,media.naturalHeight] : [media.videoWidth,media.videoHeight];
    if(w && h) geometry(media,w,h);
    animate(media,[{opacity:1},{opacity:getComputedStyle(media).opacity}]);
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
      }
      if(preview){
        preview.style.cssText+=";position:absolute;object-fit:cover;max-width:none;pointer-events:none";
        layer.append(preview);
        const box=(b:DOMRect)=>({left:b.left+"px",top:b.top+"px",width:b.width+"px",height:b.height+"px"});
        animate(preview,[box(from),box(end)]);
        animate(preview,[{opacity:1},{opacity:1,offset:.12},{opacity:0,offset:.68},{opacity:0}],"ease-in-out");
      }
    }
  }
  const reveal=[{opacity:0},{opacity:0,offset:.46},{opacity:1}];
  layer.querySelectorAll(".case-hero-overlay,.folio-nav").forEach(node=>animate(node,reveal,"linear"));
  if(strip){
    const actions=strip.querySelector(".project-strip-actions");
    if(actions) animate(actions,reveal,"linear");
    const cards = new Map(Array.from(rail.querySelectorAll<HTMLAnchorElement>(".vertical-stage a"),
      card=>[card.href,card] as const));
    // Measure before animating. Cards outside the viewport travel in from their
    // actual positions too. Only items excluded by a category lack a source.
    const flights=Array.from(strip.querySelectorAll<HTMLAnchorElement>("nav a"),tile=>{
      const card=cards.get(tile.href);
      return {tile,card,start:card?.getBoundingClientRect(),target:tile.getBoundingClientRect()};
    });
    flights.forEach(({tile,card,start,target},i)=>{
      const opacity=tile.hasAttribute("aria-current")?1:.72;
      if(!start || !target.width || !target.height){
        animate(tile,[{opacity:0,transform:"translateY(16px) scale(.6)"},{opacity,transform:"none"}]);
        return;
      }
      const dx=start.left-target.left+(start.width-target.width)/2;
      const dy=start.top-target.top+(start.height-target.height)/2;
      // The selected image is already expanding in the hero. Its strip copy
      // leaves from the same centre at thumbnail scale, avoiding a double cover.
      const selected=card===origin;
      const sx=selected ? 1.22 : start.width/target.width;
      const sy=selected ? 1.22 : start.height/target.height;
      const distance=Math.abs(start.top+start.height/2-viewport.height/2);
      const blur=Math.min(4,Math.max(0,(distance-90)/70));
      const easing=`cubic-bezier(${.46+i*.015},.01,.12,1)`;
      animate(tile,[
        {transform:`translate3d(${dx}px,${dy}px,0) scale(${sx},${sy})`,
         opacity:selected?0:1,filter:`blur(${blur/sx}px)`},
        {opacity:selected ? .65 : .84,offset:.42},
        {transform:"translate3d(0,0,0) scale(1,1)",opacity,filter:"blur(0px)"}
      ],easing);
    });
  }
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
