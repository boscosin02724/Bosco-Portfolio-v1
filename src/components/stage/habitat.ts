import type { Shader, Surface } from "./gpu";
import { outline } from "./facets";
import flora from "./flora.vert?raw";
import spores from "./flora.frag?raw";
import lattice from "./lattice.vert?raw";
import cube from "./lattice.frag?raw";
import detail from "./detail.vert?raw";
import surface from "./detail.frag?raw";

// Stable surface coordinates, shared by all botanical states. The reverse
// journey regrows the very same clusters, including along the side walls.
function seeds() {
  let seed=2347;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const path=new Path2D();
  outline.forEach(([x,y])=>path.lineTo(x,y));
  path.closePath();
  const context=document.createElement("canvas").getContext("2d")!;
  const data:number[]=[], cells:number[]=[];
  for(let i=0;i<1510;){
    const x=random(),y=random();
    if(!context.isPointInPath(path,x*480,y*480)) continue;
    const sign=random()<.5?-1:1;
    data.push(x-.5,y-.5,sign,0,0,sign);
    i++;
  }
  for(let i=0;i<outline.length;i++){
    const [x,y]=outline[i], [u,v]=outline[(i+1)%outline.length];
    const length=Math.hypot(u-x,v-y);
    for(let j=0;j<.44*length;j++){
      const f=random();
      data.push((x+(u-x)*f)/480-.5,(y+(v-y)*f)/480-.5,2*random()-1,(v-y)/length,(x-u)/length,0);
    }
  }
  for(let i=0;i<49;i++) for(let j=0;j<49;j++){
    const x=(i+.5)/49,y=(j+.5)/49;
    if(!context.isPointInPath(path,x*480,y*480)) continue;
    if(x<.47 && Math.abs(y-.82+.35*x)>.16) continue;
    for(const side of [-1,1]) cells.push(x-.5,y-.5,side,random(),random(),random());
  }
  // Oblique ribs follow the actual intersections with the left strokes.
  // The same line can cut two disjoint intervals of the monogram.
  for(let rib=-.63;rib<-.045;rib+=.0051){
    const ends:number[]=[];
    outline.forEach(([ax,ay],i)=>{
      const [bx,by]=outline[(i+1)%outline.length];
      const from=(ax+.373*ay)/480-.6865, to=(bx+.373*by)/480-.6865;
      if((from>rib)===(to>rib)) return;
      ends.push((ay+(by-ay)*(rib-from)/(to-from))/480-.5);
    });
    ends.sort((a,b)=>a-b);
    for(let i=0;i+1<ends.length;i+=2){
      const y=(ends[i]+ends[i+1])/2, span=ends[i+1]-ends[i];
      if(span<.016 || rib-.373*y>-.11) continue;
      for(const side of [-2,2]) cells.push(rib-.373*y,y,side,random(),span,random());
    }
  }
  return [data,cells];
}

export function createHabitat(gpu:Surface, common:string, grain:WebGLTexture) {
  const {gl}=gpu;
  const stems=gpu.program(detail,surface,common);
  const garden=gpu.program(flora,spores,common);
  const prism=gpu.program(lattice,cube,common);
  const [plants,lenses]=seeds().map(values=>{
    const vao=gl.createVertexArray();
    const buffer=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    for(let i=0;i<2;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
      gl.vertexAttribDivisor(i,1);
    }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    return {vao,buffer,count:values.length/6};
  });
  return {
    draw(t:number, background:WebGLTexture,setup:(p:Shader)=>void,pose:(p:Shader)=>void) {
      if(t>.271 && t<.46) {
        setup(prism);
        pose(prism);
        gl.bindVertexArray(lenses.vao);
        gl.drawArraysInstanced(gl.TRIANGLES,0,36,lenses.count);
      }
      if(t<.354 || t>.36){
        setup(stems);
        pose(stems);
        stems.sample("grain",0,grain);
        gl.bindVertexArray(plants.vao);
        // 20 basalt facets, a stem, three leaves and a five-petal crown.
        gl.drawArraysInstanced(gl.TRIANGLES,0,60+18+8*12,plants.count);
        setup(garden);
        pose(garden);
        garden.sample("world",0,background);
        garden.pair("viewport",gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.bindVertexArray(plants.vao);
        gl.drawArraysInstanced(gl.POINTS,0,56,plants.count);
      }
      gl.bindVertexArray(null);
    },
    check(){garden.check();prism.check();stems.check();},
    dispose(){
      for(const geom of [plants,lenses]){
        gl.deleteBuffer(geom.buffer);
        gl.deleteVertexArray(geom.vao);
      }
    }
  };
}
