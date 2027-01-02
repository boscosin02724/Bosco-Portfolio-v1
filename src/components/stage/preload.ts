import { touchDevice } from "./device";
import { collection, plateFor, posterFor, thumbnailFor, type Exhibit } from "../catalog";
import { decodeImage, type createTextures } from "./textures";
import type { createImprints } from "./imprints";
import type { createLandscapes } from "./landscapes";
import { lakeURL, flowerURL } from "./reel";
import orbit from "../../media/works-orbit.png";

// Queue by distance from the landing card. Limit concurrent image decodes
// and canvas typesetting work, even when everything is in the browser cache.
export function prepareStage(list:Exhibit[], index:number, textures:ReturnType<typeof createTextures>,
  imprints:ReturnType<typeof createImprints>, scans:ReturnType<typeof createLandscapes>) {
  const lake=textures.image(lakeURL,true);
  const wash=textures.image(flowerURL,true,scans.intro);
  const poster=textures.image("/thumbs/reel-cover.jpg",true);
  const jobs:Array<()=>()=>boolean>=[];
  const urls=new Set<string>();
  for(let n=0;n<list.length;n++){
    const offset=Math.ceil(n/2)*(n%2 ? 1 : -1);
    const item=list[(index+offset+list.length)%list.length];
    const cover=plateFor(item), wing=thumbnailFor(item);
    urls.add(cover);
    urls.add(wing);
    jobs.push(()=>{
      const full=textures.image(cover,n<3);
      const small=textures.image(wing);
      const label=imprints.get(item);
      return ()=>{
        if(full.failed && small.failed) throw new Error("Missing cover: "+item.slug);
        return !!((full.ready || full.failed) && (small.ready || small.failed) && (label.texture || label.failed));
      };
    });
  }
  // Works also has a handful of alternative crops. Prime the browser
  // cache without allocating a second set of GPU textures for its DOM.
  for(const url of new Set([...collection.map(posterFor),orbit])){
    if(urls.has(url)) continue;
    jobs.push(()=>{
      let settled=false;
      void decodeImage(url).catch(error=>console.warn("Index preview unavailable",url,error))
        .finally(()=>{settled=true;});
      return ()=>settled;
    });
  }
  const total=jobs.length;
  let active:Array<()=>boolean>=[];
  let stalledSince=0;
  return (movie:HTMLVideoElement|undefined, onCover:boolean)=>{
    active=active.filter(done=>!done());
    while(active.length<(touchDevice ? 2 : 3) && jobs.length) active.push(jobs.shift()!());
    if(lake.failed || wash.failed) throw new Error("Missing landscape texture");
    const cards=1-(active.length+jobs.length)/total;
    const particles=scans.progress();
    // Some browsers suspend preload until play(). Only use a decoded
    // poster for that case or a media error, never bypass the scene checks.
    const playable=!!movie && movie.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA && movie.videoWidth>0;
    if(!movie || playable) stalledSince=0;
    else if(!stalledSince) stalledSince=performance.now();
    const suspended=stalledSince>0 && performance.now()-stalledSince>3500;
    const usePoster=!!movie?.error || suspended;
    if(onCover && usePoster && poster.failed) throw new Error("Preview unavailable");
    const media=!movie || playable || (usePoster && (!onCover || poster.ready));
    if(media && lake.ready && wash.ready && particles===1 && cards===1) return 1;
    return .1*Number(lake.ready)+.1*Number(wash.ready)+.2*Number(media)+.25*particles+.35*cards;
  };
}
