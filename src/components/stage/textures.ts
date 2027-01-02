import { plateFor, thumbnailFor, type Exhibit } from "../catalog";
import type { Surface } from "./gpu";

type Asset = { texture: WebGLTexture; ratio: number; ready: boolean; failed?: boolean };

// A transient network/decode error must not leave a permanently empty cache entry.
export async function decodeImage(url:string, priority=false) {
  for(let attempt=0;;attempt++){
    const img=new Image();
    img.decoding="async";
    img.fetchPriority=priority ? "high" : "low";
    img.src=url;
    try { await img.decode(); return img; }
    catch(error){
      if(attempt>=2) throw error;
      await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));
    }
  }
}

// The rail is a fixed set of covers. Keep both the wing and centre crops
// resident until the stage is disposed, including during long stays on Intro.
export function createTextures(surface: Surface, wake: () => void) {
  const { gl } = surface;
  const cache = new Map<string, Asset>();
  let frame = -1;
  let source: HTMLVideoElement | undefined;
  let callback=0, fresh=true;
  function watch(video?:HTMLVideoElement){
    if(source===video) return;
    if(source && callback) source.cancelVideoFrameCallback(callback);
    callback=0;
    source=video;
    fresh=true;
    if(!video || !video.requestVideoFrameCallback) return;
    const update=()=>{
      if(source!==video) return;
      fresh=true;
      callback=video.requestVideoFrameCallback(update);
    };
    callback=video.requestVideoFrameCallback(update);
  }
  const live = surface.texture();
  function image(url: string, priority = false, decoded?: (img:HTMLImageElement)=>void) {
    const existing = cache.get(url);
    if (existing) {
      return existing;
    }
    const id = surface.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([15, 16, 20, 255]));
    const entry: Asset = { texture: id, ratio: 4 / 3, ready: false };
    cache.set(url, entry);
    decodeImage(url,priority).then(img => {
      if (cache.get(url) !== entry || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, id);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      entry.ratio = img.naturalWidth / img.naturalHeight;
      decoded?.(img);
      entry.ready = true;
      wake();
    }).catch(error => {
      if(cache.get(url)!==entry) return;
      entry.failed=true;
      console.warn("Unable to load artwork",url,error);
      wake();
    });
    return entry;
  }
  function artwork(piece: Exhibit, video?: HTMLVideoElement, distant=false) {
    if(distant) {
      const thumb=image(thumbnailFor(piece));
      if(thumb.ready || (!thumb.failed && !cache.has(plateFor(piece)))) return thumb;
    }
    const still = image(plateFor(piece), true);
    if (video && video.readyState >= 2 && video.videoWidth && video.dataset.slug === piece.slug) {
      // currentTime advances at display refresh rate, often several times
      // per decoded frame. Upload only genuinely new frames where supported.
      watch(video);
      if (fresh || (!callback && video.currentTime !== frame)) {
        gl.bindTexture(gl.TEXTURE_2D, live);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        frame = video.currentTime;
        fresh=false;
      }
      return { texture: live, ratio: video.videoWidth / video.videoHeight, ready: true };
    }
    if(source && !source.isConnected) watch();
    return still.ready ? still : image(thumbnailFor(piece));
  }
  return {
    artwork, image,
    dispose() {
      gl.deleteTexture(live);
      cache.forEach(value => gl.deleteTexture(value.texture));
      cache.clear();
      watch();
    }
  };
}
