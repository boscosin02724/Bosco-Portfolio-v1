import { filmFor, type Exhibit } from "../catalog";
import type { Surface } from "./gpu";

type Lockup = { file: string; width: number; name?: string; matte?: "paper" | "ink" };
const brands: Record<string, Lockup> = {
  "bosideng-50th-anniversary-exhibition": {file:"bosideng.png",width:266},
  "poly-mgm-museum-luminous-brilliance": {file:"poly-museum.png",width:442},
  "tiffany-macau-2027": {file:"tiffany.svg",width:368,name:"Macau 2027 Exhibition"},
  "mplus-gala": {file:"mplus.svg",width:176},
  "buccellati-hj-vip-dinner": {file:"buccellati.svg",width:337},
  "hahalulu-mgm-macau": {file:"hahalulu.jpg",width:310,matte:"paper"},
  "french-may-monalisa-merch": {file:"french-may.png",width:199},
  "vividly-hong-kong": {file:"hkdc.svg",width:237,name:"Vividly Hong Kong"},
  "social-media-post-design": {file:"hkdi.svg",width:351,name:"Social Media Post Design"},
  "dj-snake-live-in-hong-kong": {file:"djsnake.png",width:471,matte:"ink"}
};

// One small single-channel print per work. The two halves are projected
// onto independent planes. Font shaping and matte extraction only run once.
const W=1024, H=512;
function surface(w:number,h:number) {
  const canvas=document.createElement("canvas");
  canvas.width=w;
  canvas.height=h;
  return canvas.getContext("2d",{willReadFrequently:true})!;
}

async function readMark(brand: Lockup) {
  const img=new Image();
  img.src="/brands/"+brand.file;
  await img.decode();
  const scale=Math.min(1024/img.naturalWidth,584/img.naturalHeight);
  const w=Math.round(img.naturalWidth*scale), h=Math.round(img.naturalHeight*scale);
  const ctx=surface(w,h);
  ctx.drawImage(img,0,0,w,h);
  const image=ctx.getImageData(0,0,w,h);
  const data=image.data;
  let x0=w,y0=h,x1=0,y1=0;
  for(let y=0;y<h;y++) {
    for(let x=0;x<w;x++) {
      const i=4*(y*w+x);
      if (brand.matte==="paper") data[i+3]=255-data[i+1];
      if (brand.matte==="ink") data[i+3]=data[i+3]*data[i+1]/255;
      if(data[i+3]<36) continue;
      if(x<x0) x0=x;
      if(x>x1) x1=x;
      if(y<y0) y0=y;
      if(y>y1) y1=y;
    }
  }
  if(x1<=x0 || y1<=y0) return;
  ctx.putImageData(image,0,0);
  return {canvas:ctx.canvas,x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
}

function typeset(ctx:CanvasRenderingContext2D, title:string) {
  let size=90;
  const setFace=()=>{
    ctx.font="500 "+size+"px Switzer, Arial, sans-serif";
    ctx.letterSpacing=(-size*.048)+"px";
  };
  setFace();
  const measure=(s:string)=>ctx.measureText(s).width;
  let lines=[title];
  if (measure(title)>922) {
    const words=title.split(" ");
    let best=Infinity;
    for(let i=1;i<words.length;i++){
      const a=words.slice(0,i).join(" "), b=words.slice(i).join(" ");
      const score=Math.max(measure(a),measure(b))+(b.length<4 ? 285 : 0);
      if(score<best){best=score;lines=[a,b];}
    }
  }
  size=Math.min(size,Math.floor(size*945/Math.max(...lines.map(measure))));
  setFace();
  const mid=H*.75+size*.325;
  lines.forEach((line,i)=>ctx.fillText(line,W/2,mid+(i-(lines.length-1)/2)*size*.99));
  return lines.length;
}

export function createImprints(surfaceGPU:Surface, wake:()=>void) {
  const {gl}=surfaceGPU;
  type Entry={texture?:WebGLTexture; lines:number; failed?:boolean};
  const cache=new Map<string,Entry>();
  const faces=Promise.allSettled([
    document.fonts.load("500 90px Switzer"), document.fonts.load('400 32px "Geist Mono"')
  ]);
  async function build(item:Exhibit,entry:Entry) {
    const brand=brands[item.slug];
    const film=filmFor(item.slug);
    const [mark]=await Promise.all([brand ? readMark(brand).catch(()=>undefined) : undefined,faces]);
    if(cache.get(item.slug)!==entry || gl.isContextLost()) return;
    const ctx=surface(W,H);
    ctx.textAlign="center";
    ctx.fillStyle="white";
    if(mark){
      const k=Math.min(brand.width/mark.w,132/mark.h);
      const w=mark.w*k,h=mark.h*k;
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(mark.canvas,mark.x,mark.y,mark.w,mark.h,(W-w)/2,H/4-h/2,w,h);
    } else {
      const type=film?.animationType.replace("3D Animation + VFX Motion Track","3D Animation + VFX");
      const duration=film?.duration.replace(" minutes"," min").replace(" seconds"," sec");
      const label=film ? type+"   /   "+duration : item.title;
      ctx.font='400 38px "Geist Mono", monospace';
      ctx.letterSpacing="1px";
      ctx.fillText(label.toUpperCase(),W/2,H/4+10,898);
    }
    entry.lines=typeset(ctx,film?.title ?? brand?.name ?? item.subtitle);
    const data=ctx.getImageData(0,0,W,H).data;
    const mask=new Uint8Array(W*H);
    for(let i=0;i<mask.length;i++) mask[i]=data[4*i+3];
    const id=surfaceGPU.texture();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,mask);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    entry.texture=id;
    wake();
  }
  function get(item:Exhibit) {
    const found=cache.get(item.slug);
    if(found) return found;
    const entry:Entry={lines:1};
    cache.set(item.slug,entry);
    void build(item,entry).catch(()=>{ entry.failed=true; wake(); });
    return entry;
  }
  return {
    get,
    dispose(){
      for(const entry of cache.values()) if(entry.texture) gl.deleteTexture(entry.texture);
      cache.clear();
    }
  };
}
