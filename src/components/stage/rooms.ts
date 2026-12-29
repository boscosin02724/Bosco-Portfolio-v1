import type { Shader, Surface } from "./gpu";
import reliefVertex from "./relief.vert?raw";
import reliefFragment from "./relief.frag?raw";
import theatreVertex from "./theatre.vert?raw";
import theatreFragment from "./theatre.frag?raw";

// The two architectural rooms share the same perspective and depth units
// as the prints. A single instanced draw builds each environment.
function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function relief() {
  const random = randomSource(187523);
  const data: number[] = [];
  // Keep the seams of the relief continuous. Store the four neighbouring
  // depths so each tile can cast soft contact shadows onto the next one.
  for (const floor of [true,false]) {
    const count = floor ? 19 : 21;
    const rows = floor ? 8 : 7;
    const tile = floor ? .251 : .376;
    // Stagger the block dimensions, retaining straight, fine joints.
    const cols=Array.from({length:count},(_,i)=>tile*(floor ? 1+.17*Math.sin(i*3.7) : 1+.22*Math.cos(2.45*i)));
    const origins=cols.map((w,i)=>cols.slice(0,i).reduce((a,b)=>a+b,0)+.5*w);
    const heights = Array.from({length:rows},(_,j)=>Array.from({length:count},(_,i)=>{
      const m = i - (count-1)/2;
      const ripple = Math.sin(m*1.11+j*.89)*.48 + Math.cos(m*.74-j*1.79)*.52;
      return floor ? .093 + .061*ripple + .11*random()**2 : .099+.068*ripple+.19*random()**1.56;
    }));
    for(let j=0;j<rows;j++) for(let i=0;i<count;i++) {
      const h=heights[j][i];
      const x=origins[i]-origins[(count-1)/2]+(floor ? .19 : .27)*tile;
      const y=floor ? -.915+h*.5 : tile*j-.692;
      const z=floor ? 1.012+tile*j : 2.672-h*.5;
      const halfDepth=(floor ? .21 : .15)+h*.5;
      const w=tile*.491;
      const delta=(u:number,v:number)=>(heights[v]?.[u] ?? h)-h;
      data.push(x,y,z, cols[i]*.492,w,halfDepth, random(),floor ? 1 : 0,h,random(),
        delta(i-1,j),delta(i+1,j),delta(i,j-1),delta(i,j+1));
    }
  }
  return data;
}

function theatre() {
  const random=randomSource(130624);
  const bipolar=()=>2*random()-1;
  const data:number[]=[];
  // Half-extents are used throughout. Each bar, luminaire and suspended
  // shard has six solid faces and an individually oriented local frame.
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,
    material:number,value:number,pitch=0,yaw=0,roll=0)=>{
    data.push(x,y,z,w,h,d,random(),material,value,random(),pitch,yaw,roll,random());
  };
  // Steel decking and a comb of long, exposed ceiling trusses.
  for (const side of [-1,1]) {
    const deck=side<0;
    const height=deck ? .572 : .516;
    const lanes=45;
    for(let i=0;i<lanes;i++) {
      const x=(i-(lanes-1)*.5)*.105;
      const y=height+.066*random()+.047*Math.abs(Math.sin(i*.53));
      const w=.029+.022*random();
      const start=.49+random()*.67;
      const end=2.16+1.91*random()+.66*Math.exp(-x*x*.63);
      const h=.026+.076*random();
      const v=random();
      box(x,side*(y+h),.5*(start+end),w,h,.5*(end-start),0,v);
      if(i%3!==1) {
        // Stepped flanges expose a bevel and a narrow luminous channel.
        const spin=i%2 ? 1 : -1;
        box(x+spin*w*.71,side*(y-.008),.5*(start+end),w*.16,.011,(end-start)*.5,1,v);
        const stripStart=start+.15+.86*random();
        const stripEnd=end-.11*random();
        if(stripEnd>stripStart) {
          box(x+spin*w*.71,side*(y-.0205),(stripStart+stripEnd)*.5,
            .0012+random()*.0015,.0017,(stripEnd-stripStart)*.5,2,v);
        }
      }
      // Service recesses, ribs, small vents, and dropped vertical hangers.
      for(let j=0;j<9;j++) {
        const z=start+(end-start)*random();
        const w2=w*(.12+.59*random());
        const h2=.005+.033*random()**2;
        const d=.027+.245*random()**2;
        const bx=x+(w-w2)*bipolar();
        box(bx,side*(y-h2),z,w2,h2,d,1,random());
        if(j%3===0) box(bx,side*(y-2*h2-.0016),z-d*.63,w2*.77,.0016,.0048,3,random());
      }
      if(!deck || i%3!==0) {
        const dx=.053+.19*random()**3;
        box(x,side*(y-dx*.5),end-.08,w*.51,dx*.5,.029,1,v);
        box(x,side*(y-dx),end-.085,w*.51,.004,.024,2,random());
        if(!deck && i%3===0) box(x+w*.65,-dx+.484,end-.12,.002,.11,.002,1,.67);
      }
      // Recessed structural fins behind the lit surface.
      box(x,side*(y+.161),1.94,.059,.098,1.61,0,.18*random());
    }
    // Projecting side banks keep a darker silhouette around the proscenium.
    for (const sx of [-1,1]) {
      for (let i=0;i<28;i++) {
        const x=sx*(.89+i*.069);
        const y=.45+random()*.148;
        const d=.49+random()*.82;
        const z=1.12+d+random()*.31;
        box(x,side*y,z,.019+.051*random(),.015+.054*random(),d,0,random());
        if (i%3===0) box(x,side*(y-.053),z,.004,.004,d,2,.17);
      }
    }
  }
  // A second proscenium behind the deck. Long hairline luminaires
  // emphasize the vanishing point, with asymmetric suspended housings.
  for(const sx of [-1,1]) {
    for(const side of [-1,1]) {
      for(const x of [.312,.619,1.168]) {
        const y=side*(side<0 ? .478 : .461);
        box(sx*x,y,2.55,.018,.019,1.5,0,.34);
        box(sx*(x-.012),y-side*.019,2.55,.0034,.0018,1.5,2,.93);
        box(sx*(x+.036),y,2.1,.004,.012,1.05,1,.63);
      }
    }
    for(let i=0;i<15;i++){
      const x=sx*(1.11+random()*2.31);
      const z=2.34+random()*1.61;
      const low=.218+.221*random();
      box(x,.353+low*.5,z,.0014,.353-low*.5,.0014,1,.44);
      box(x,low,z,.003+.014*random(),.004+random()*.033,.032,0,.63);
      box(x,low-.012,z,.0009,.023,.001,2,.21);
    }
  }
  // Debris is sparse, angular and weighted toward the edge of the light.
  // The empty horizon between these two bands is deliberately quiet.
  for (const side of [-1,1]) for(let i=0;i<136;i++) {
    const z=1.78+random()*3.62;
    const x=bipolar()*1.19;
    const y=side*(.036+.188*random()**.79);
    const a=.00075+.008*random()**3;
    const b=.001+.009*random()**2;
    const t=i%5===0 ? 1 : .14;
    box(z*x,z*y,z,z*a,z*b,z*(.003+.021*random()),4,
      random(),bipolar()*t,bipolar()*t,bipolar()*t);
  }
  // At the far end, individual towers disappear into a cold, luminous sky.
  for (let i=0;i<174;i++) {
    const z=6.3+random()*13.2;
    const x=bipolar()*1.61;
    const h=.069+.103*random()**2+.046*Math.abs(x);
    const w=.007+.019*random();
    const top=(h-.149)+.087*bipolar();
    const value=random();
    box(x*z,z*(top-h),z,w*z,h*z,w*z*.62,5,value);
    if(i%3===0) {
      for(let k=1;k<=3;k++) {
        box(x*z,z*(top-.024*k),z-w*z*.675,w*z*.93,.0018*z,.0015*z,5,value*.32);
      }
    }
    if(i%4===0) {
      box(x*z,z*(top+.016),z,w*z*.58,.017*z,.006*z,5,value*.91);
      box(x*z,z*(top+.044),z,.00085*z,.017*z,.00085*z,5,value);
    }
  }
  // Recessed light bars inside the wings, with alternating dark baffles.
  for(const side of [-1,1]) {
    for(let i=0;i<20;i++) {
      const z=1.91+.082*i;
      const x=side*(1.106+.041*i);
      const y=-.349+.018*Math.sin(i*.23);
      box(x,y,z,.043,.034,.037,1,.17);
      box(x-side*.044,y,z,.001,.016,.024,2,.21+.72*random());
      if(i%3===0) box(x,y+.06,z,.009,.027,.008,1,.5);
    }
  }
  return data;
}

export function createRooms(gpu: Surface) {
  const {gl}=gpu;
  const objects: (()=>void)[]=[];
  function batch(data: number[], vertices: number, program: Shader) {
    const vao=gl.createVertexArray()!;
    const buffer=gl.createBuffer()!;
    const stride=14;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const [location,n,offset] of [[0,3,0],[1,3,3],[2,4,6],[3,4,10]]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,n,gl.FLOAT,false,4*stride,4*offset);
      gl.vertexAttribDivisor(location,1);
    }
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    objects.push(()=>{gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);});
    return {program,vao,vertices,count:data.length/stride};
  }
  const wall=batch(relief(),6*32*6,gpu.program(reliefVertex,reliefFragment));
  const stage=batch(theatre(),36,gpu.program(theatreVertex,theatreFragment));
  function draw(index: number, configure: (p: Shader) => void, dissolve: number) {
    const b=index===2 ? wall : stage;
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    configure(b.program);
    b.program.set("dissolve",dissolve);
    gl.bindVertexArray(b.vao);
    gl.drawArraysInstanced(gl.TRIANGLES,0,b.vertices,b.count);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
  }
  return {
    draw,
    check() {wall.program.check(); stage.program.check();},
    dispose() {objects.forEach(remove=>remove());}
  };
}

