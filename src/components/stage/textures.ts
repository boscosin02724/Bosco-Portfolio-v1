import { plateFor, thumbnailFor, type Exhibit } from "../catalog";
import type { Surface } from "./gpu";

type Asset = { texture: WebGLTexture; ratio: number; ready: boolean; touched: number };

// Keep the neighbouring covers ready and release those out of view.
export function createTextures(surface: Surface, wake: () => void) {
  const { gl } = surface;
  const cache = new Map<string, Asset>();
  let now = 0;
  let frame = -1;
  let source: HTMLVideoElement | undefined;
  const live = surface.texture();
  function image(url: string, priority = false) {
    const existing = cache.get(url);
    if (existing) {
      existing.touched = now;
      return existing;
    }
    const id = surface.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([15, 16, 20, 255]));
    const entry: Asset = { texture: id, ratio: 4 / 3, ready: false, touched: now };
    cache.set(url, entry);
    const img = new Image();
    img.decoding = "async";
    img.fetchPriority = priority ? "high" : "low";
    img.src = url;
    img.decode().then(() => {
      if (cache.get(url) !== entry || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, id);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      entry.ratio = img.naturalWidth / img.naturalHeight;
      entry.ready = true;
      wake();
    }).catch(() => { /* The small print or neutral backing remains visible. */ });
    return entry;
  }
  function artwork(piece: Exhibit, video?: HTMLVideoElement, distant=false) {
    if(distant) {
      const thumb=image(thumbnailFor(piece));
      if(thumb.ready || !cache.has(plateFor(piece))) return thumb;
    }
    const still = image(plateFor(piece), true);
    if (video && video.readyState >= 2 && video.videoWidth && video.dataset.slug === piece.slug) {
      if (source !== video || video.currentTime !== frame) {
        gl.bindTexture(gl.TEXTURE_2D, live);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        frame = video.currentTime;
        source = video;
      }
      return { texture: live, ratio: video.videoWidth / video.videoHeight, ready: true };
    }
    return still.ready ? still : image(thumbnailFor(piece));
  }
  function prune() {
    now++;
    if (cache.size <= 18) return;
    for (const [url, entry] of cache) {
      if (now - entry.touched > 8) {
        cache.delete(url);
        gl.deleteTexture(entry.texture);
      }
    }
  }
  return {
    artwork, image, prune,
    dispose() {
      gl.deleteTexture(live);
      cache.forEach(value => gl.deleteTexture(value.texture));
      cache.clear();
      source = undefined;
    }
  };
}
