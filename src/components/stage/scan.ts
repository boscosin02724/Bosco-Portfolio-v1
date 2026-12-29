import type { Surface } from "./gpu";

// A fixed noise tile controls the patchy distribution of air motes.
export function noiseTexture(gpu: Surface) {
  const { gl }=gpu;
  const texture=gpu.texture();
  const texels=new Uint8Array(256*256*4);
  let seed=51747289;
  for(let i=0; i<texels.length; i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    texels[i]=seed>>>24;
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,texels);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  return texture;
}
