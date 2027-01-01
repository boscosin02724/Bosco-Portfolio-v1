import type { Shader, Surface } from "./gpu";
import type { Frame } from "./renderer";
import { landscapeCuts, portraitCuts, segments, type Facet } from "./facets";
import word from "./boscosin.svg?raw";
import quad from "./screen.vert?raw";
import signatureFragment from "./signature.frag?raw";
import crystalVertex from "./crystal.vert?raw";
import crystalFragment from "./crystal.frag?raw";
import resolveFragment from "./resolve.frag?raw";
import growth from "./growth.glsl?raw";
import { createHabitat } from "./habitat";

const smooth=(a:number,b:number,x:number)=>{
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const mix=(a:number,b:number,f:number)=>a+(b-a)*f;
const cuts=(tiles:Facet[])=>tiles.map(tile=>({
  corners:tile.map(([x,y])=>[x/480-.5,y/480-.5])
}));
const wide=cuts(landscapeCuts), narrow=cuts(portraitCuts);
const profile=segments.map(edge=>"vec4("+edge.flat().map(n=>(n/480-.5).toFixed(8)).join(",")+")");
const boundary=`const vec4 contour[${profile.length}]=vec4[](${profile.join(",")});\n`;

// Rasterise the original eight outlines once with a little optical bloom.
// Keep this in the room texture so the actual letters can be refracted.
function lettering(gpu: Surface) {
  const canvas=document.createElement("canvas");
  canvas.width=2560; canvas.height=640;
  const ctx=canvas.getContext("2d")!;
  const source=new DOMParser().parseFromString(word,"image/svg+xml");
  const path=new Path2D();
  for(const glyph of source.querySelectorAll("path")){
    const x=Number(glyph.getAttribute("transform")!.split("(")[1].split(" ")[0]);
    path.addPath(new Path2D(glyph.getAttribute("d")!),new DOMMatrix().translate(x,0));
  }
  ctx.translate(1280,320);
  ctx.scale(.61,.61);
  ctx.translate(-3807/2,350);
  ctx.fillStyle="#fff";
  ctx.shadowColor="rgba(196,221,255,.43)";
  ctx.shadowBlur=43;
  ctx.fill(path);
  ctx.shadowColor="rgba(248,250,255,.52)";
  ctx.shadowBlur=9;
  ctx.fill(path);
  const {gl}=gpu;
  const texture=gpu.texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

type Target=ReturnType<Surface["target"]>;
type Setup=(p:Shader)=>void;
export function createSculpture(gpu: Surface, scene: Target, room: Target, grain:WebGLTexture, optics:string, pose:string) {
  const {gl}=gpu;
  const sign=gpu.program(quad,signatureFragment);
  const glass=gpu.program(boundary+crystalVertex,boundary+crystalFragment,optics+"\n"+growth);
  const resolve=gpu.program(quad,resolveFragment);
  const garden=createHabitat(gpu,pose+"\n"+growth,grain);
  const letters=lettering(gpu);
  let tiles=wide;
  let orbit=0, previous=0;
  let yaw=0, pitch=0, roll=0, scale=0, x=0, y=0, exit=0, light=0, wordWidth=0, baseline=0;
  function position({gallery:g,time}:Frame,aspect:number) {
    tiles=aspect<.91?narrow:wide;
    const s=(a:number,b:number)=>smooth(a,b,g);
    const settle=s(.464,.569);
    // Keep turning after the lettering arrives. Elapsed scene time stops
    // on pause. Blend out the accumulated angle on the return journey.
    const dt=Math.max(0,Math.min(.064,time-previous));
    previous=time;
    if(g===.58) orbit=(orbit+dt*(.112+.38*(1.-Math.cos(orbit))))%(2*Math.PI);
    else if(g<=.477 || g>=.741) orbit=0;
    exit=s(.58,.741);
    light=s(.50,.565)*(1-s(.585,.666));
    const mobile=1-smooth(.58,1.1,aspect);
    // Turn fastest at the narrow views, easing across the readable faces.
    // All rotations are functions of the same reversible camera coordinate.
    const turns=s(.191,.279)+s(.351,.446);
    const coast=-.65+.94*s(.081,.21)-.78*s(.19,.272)+.96*s(.25,.363)
      -.93*s(.349,.449)+.93*s(.425,.568);
    yaw=coast+turns*Math.PI*2 + orbit*s(.477,.58)+.052*Math.sin(time*.51)+exit*1.42;
    pitch=-.25-.17*s(.15,.20)+.59*s(.201,.279)+.096*s(.305,.372)
      -.14*s(.36,.47)+.085*Math.cos(time*.51)+exit*.58;
    roll=-.053+.105*Math.sin(30.*g-2.7)-.17*settle+.029*Math.cos(time*.39)+exit*.42;
    const span=Math.min(.495+.053*Math.sin(Math.PI*s(.153,.501)),aspect*.65);
    wordWidth=Math.min(1.19,aspect*mix(.842,.956,mobile));
    scale=mix(span,Math.min(.354,wordWidth*.432),settle)*(1+exit*exit*4.9);
    x=.039*Math.sin((g-.1)*17)*(1-settle)*Math.min(aspect,1)+exit*exit*.34;
    baseline=mix(-.013,-.108-.016*mobile,settle)+.11*exit;
    y=baseline+.008*Math.sin(time*.63)+exit*.04;
  }
  function poseOf(p:Shader) {
    p.vec3("attitude",[yaw,pitch,roll]);
    p.rect("plinth",scale,x,y,exit);
  }
  function plate(p:Shader,i:number) {
    if(i<0) return;
    const {corners:[a,b,c,d]}=tiles[i];
    p.rect("north",a[0],a[1],b[0],b[1]);
    p.rect("south",d[0],d[1],c[0],c[1]);
  }
  function illuminate(setup:Setup){
    if(light<=0) return;
    setup(sign);
    sign.sample("lettering",0,letters);
    sign.pair("title",wordWidth,baseline);
    sign.set("light",light);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function draw(gallery:number, setup:Setup, sheet:(p:Shader,i:number)=>void) {
    if(gallery<=.018 || exit>=1) return;
    // The carousel target has already resolved to the screen by this point.
    // Reuse its MSAA colour and depth buffers for the polished silhouette.
    scene.bind();
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    setup(glass);
    poseOf(glass);
    glass.sample("world",0,room.color);
    glass.sample("grain",1,grain);
    glass.pair("viewport",gl.drawingBufferWidth,gl.drawingBufferHeight);
    for(let i=0;i<tiles.length;i++){
      sheet(glass,i);
      gl.drawArrays(gl.TRIANGLES,0,gallery>=.133 ? 12 : 36);
    }
    if(gallery>.118) gl.drawArrays(gl.TRIANGLES,36,segments.length*6);
    gl.enable(gl.BLEND);
    if(gallery>.136 && gallery<.527) garden.draw(gallery,room.color,setup,poseOf);
    gl.disable(gl.DEPTH_TEST);
    scene.resolve();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    resolve.use();
    resolve.sample("glass",0,scene.color);
    resolve.set("softness",1-smooth(.135,.18,gallery));
    resolve.set("opacity",smooth(.018,.094,gallery)*(1-smooth(.056,.97,exit)));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {
    position,poseOf,plate,illuminate,draw,
    check(){for(const p of [sign,glass,resolve]) p.check(); garden.check();},
    dispose(){gl.deleteTexture(letters);garden.dispose();}
  };
}
