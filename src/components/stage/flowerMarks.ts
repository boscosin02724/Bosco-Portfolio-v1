import type { Surface } from "./gpu";

// A small, reusable sheet of transparent type and registration marks.
export function flowerMarks(gpu: Surface) {
  const sheet=document.createElement("canvas");
  sheet.width=sheet.height=512;
  const ctx=sheet.getContext("2d")!;
  ctx.fillStyle=ctx.strokeStyle="white";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  for(let i=0;i<16;i++){
    ctx.save();
    ctx.translate(64+128*(i%4),64+128*Math.floor(i/4));
    if(i<8){
      ctx.font="bold 25px monospace";
      ctx.fillText(String(34858+4731*i),0,-14);
      ctx.globalAlpha=.65;
      ctx.fillText(String(34877+3679*i),0,16);
    }else{
      ctx.lineWidth=3;
      const r=i%2 ? 17 : 23;
      if(i<13)ctx.strokeRect(-r,-r,2*r,2*r);
      ctx.fillRect(-40,-1.5,80,3);
      ctx.fillRect(-1.5,-40,3,80);
      if(i%2)ctx.fillRect(-5,-5,10,10);
    }
    ctx.restore();
  }
  const {gl}=gpu;
  const texture=gpu.texture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}
