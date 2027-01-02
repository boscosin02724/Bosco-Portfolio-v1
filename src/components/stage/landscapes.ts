import type { Surface } from "./gpu";

const stride = 16;
type Scan = {
  geometry: WebGLVertexArrayObject;
  buffer: WebGLBuffer;
  paths: WebGLBuffer;
  count: number;
  pathCount: number;
};
type Message = { scene: number; buffer: ArrayBuffer; paths: ArrayBuffer };
const palettes = [
  { key: [.88, .89, 1], fill: [.29, .39, .93] },
  { key: [.94, .96, .84], fill: [.34, .56, .46] },
  { key: [1, .94, .74], fill: [.68, .62, .23] },
  { key: [1, .85, .62], fill: [.23, .65, .68] }
];

export function createLandscapes(gpu: Surface, wake: () => void) {
  const { gl } = gpu;
  const scans = new Map<number,Scan>();
  const pending = new Set<number>();
  // Depth lets the blades intersect the meadow sculptures.
  const field = gpu.target(true);
  const paths = gl.createVertexArray();
  const subset = gl.createBuffer();
  let route = "", capacity = 0, step = 1;
  let failed = false;
  let petals:ImageData | undefined;
  let attempts=0;
  function spawn(){
    const worker=new Worker(new URL("./landscapes.worker.ts", import.meta.url), {type:"module"});
    worker.onmessage=receive;
    worker.onerror=worker.onmessageerror=retry;
    return worker;
  }
  let worker=spawn();
  function retry(){
    worker.terminate();
    if(++attempts>2){ failed=true; wake(); return; }
    const missing=[...pending];
    pending.clear();
    worker=spawn();
    missing.forEach(request);
  }

  function upload(data: ArrayBuffer) {
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }
  function attributes(buffer: WebGLBuffer, base: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(base, 3, gl.UNSIGNED_SHORT, true, stride, 0);
    gl.vertexAttribPointer(base+1, 4, gl.UNSIGNED_BYTE, true, stride, 8);
    gl.vertexAttribPointer(base+2, 4, gl.UNSIGNED_BYTE, true, stride, 12);
    gl.vertexAttribPointer(base+3, 2, gl.UNSIGNED_BYTE, true, stride, 6);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(base+i);
  }
  const request = (index: number) => {
    if (!failed && !scans.has(index) && !pending.has(index)) {
      pending.add(index);
      worker.postMessage({scene:index,pixels:index===3 ? petals : undefined});
    }
  };
  // Sample the already decoded wash, avoiding a second network request
  // and a dependency on worker-side OffscreenCanvas support.
  function intro(image:HTMLImageElement){
    const canvas=document.createElement("canvas");
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    const ctx=canvas.getContext("2d")!;
    ctx.drawImage(image,0,0);
    petals=ctx.getImageData(0,0,canvas.width,canvas.height);
    canvas.width=0;
    request(3);
  }
  function receive({data}:MessageEvent<Message>){
    if(!data.buffer.byteLength || (data.scene!==3 && !data.paths.byteLength)){retry();return;}
    if(data.scene===3) petals=undefined;
    const geometry = gl.createVertexArray()!;
    const buffer = upload(data.buffer);
    gl.bindVertexArray(geometry);
    attributes(buffer, 0);
    gl.bindVertexArray(null);
    scans.set(data.scene, {
      geometry, buffer, count:data.buffer.byteLength/stride,
      paths:upload(data.paths), pathCount:data.paths.byteLength/stride
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    pending.delete(data.scene);
    if(scans.size===palettes.length) worker.terminate();
    wake();
  }

  for(let i=0;i<3;i++) request(i);

  function sequence(category: number, last: number, progress: number) {
    let to = category-1;
    let from = last-1;
    request(to);
    if (!scans.has(from)) from = to;
    if (!scans.has(to) && scans.has(from)) to = from;
    const blend = from===to ? 0 : progress*progress*(3-2*progress);
    function colour(channel:"key"|"fill") {
      return palettes[from][channel].map((a,i)=>a+(palettes[to][channel][i]-a)*blend);
    }
    const blue = (from===0 ? 1-blend : 0) + (to===0 ? blend : 0);
    return {from,to,blend,blue,key:colour("key"),fill:colour("fill")};
  }

  // The same vertex ID maps to both the departing and arriving surface.
  function bindPaths(from: number, to: number) {
    const a = scans.get(from), b = scans.get(to);
    if (!a || !b) { gl.bindVertexArray(null); return 0; }
    gl.bindVertexArray(paths);
    const next = from + "/" + to;
    if (route !== next) {
      attributes(a.paths, 0);
      attributes(b.paths, 4);
      gl.bindBuffer(gl.ARRAY_BUFFER,null);
      route = next;
    }
    return a.pathCount;
  }

  function resize(w: number, h: number, sampleStep: number) {
    field.resize(w,h);
    if (sampleStep !== step) { step = sampleStep; capacity = 0; }
  }
  function render(index: number) {
    const scan = scans.get(index);
    if (!scan) return;
    gl.bindVertexArray(scan.geometry);
    const count = Math.floor(scan.count / step);
    // At reduced quality, keep samples from every depth plane.
    if (step === 1) {
      gl.drawArrays(gl.POINTS, 0, count);
    } else {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, subset);
      if (capacity < count) {
        capacity = count;
        const indices = new Uint32Array(count);
        for (let i=0; i<count; i++) indices[i] = i*step + (Math.imul(i,2654435761) >>> 8) % step;
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      }
      gl.drawElements(gl.POINTS, count, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);
  }
  return {
    hasIntro:()=>!!scans.get(3)?.count, field, sequence, render, resize, bindPaths,
    intro,
    progress(){
      if(failed) throw new Error("Particle worker failed after retries");
      return scans.size/palettes.length;
    },
    dispose() {
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      worker.terminate();
      gl.deleteBuffer(subset);
      gl.deleteVertexArray(paths);
      for (const scan of scans.values()) {
        gl.deleteBuffer(scan.buffer);
        gl.deleteBuffer(scan.paths);
        gl.deleteVertexArray(scan.geometry);
      }
    }
  };
}
