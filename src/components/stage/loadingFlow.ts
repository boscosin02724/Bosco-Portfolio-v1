import { profiles } from "./facets";
import surface from "./liquidLens.frag?raw";

// Share the projected width with the HTML progress readout.
export function openingLogoSize(w:number,h:number){
  return .24*Math.min(Math.sqrt(w*h/(3*Math.PI)),w*.55,h*.56);
}

// Unfold the two left pieces into film quadrants. The other two are
// their half-turn counterparts. Pin four vertices to each rectangle
// and distribute the intervening points by distance along the contour.
const frame=profiles.map((loop,i)=>{
  const lower=i%2===1;
  const flip=i>=2;
  const anchors=lower ? [[0,186],[170,202],[170,342],[0,238]]
                      : [[0,0],[145,0],[282,252],[0,52]];
  const corners=[[0,0],[.5,0],[.5,.5],[0,.5]];
  const indices=anchors.map(([x,y])=>{
    const distances=loop.map(([u,v])=>Math.hypot(u-(flip?480-x:x),v-(flip?480-y:y)));
    return distances.indexOf(Math.min(...distances));
  });
  const points:number[][]=[];
  const n=loop.length;
  indices.forEach((start,k)=>{
    const end=indices[(k+1)%4];
    const arc=[0];
    for(let j=start;j!==end;j=(j+1)%n){
      const [x,y]=loop[j], [u,v]=loop[(j+1)%n];
      arc.push(arc[arc.length-1]+Math.hypot(u-x,v-y));
    }
    for(let j=0;j<arc.length-1;j++){
      const t=arc[j]/arc[arc.length-1];
      points[(start+j)%n]=corners[k].map((a,d)=>{
        const value=a+(corners[(k+1)%4][d]-a)*t+(lower && d===1?.5:0);
        return flip?1-value:value;
      });
    }
  });
  return points;
});
function outline(name:string, loops:number[][][], span=1){
  const edges=loops.flatMap(loop=>loop.map((a,i)=>{
    const pair=[...a,...loop[(i+1)%loop.length]];
    return "vec4("+pair.map(n=>(n/span).toFixed(7)).join(",")+")";
  }));
  return "const vec4 "+name+"["+edges.length+"]=vec4[]("+edges.join(",")+");\n";
}
const directions=["-1.,-1.","-1.,1.","1.,1.","1.,-1."];
const offsets=profiles.flatMap((loop,i)=>loop.map(()=>"vec2("+directions[i]+")"));
export const openingSurface="const vec2 quadrant["+offsets.length+"]=vec2[]("+offsets.join(",")+");\n"
  +outline("cut",profiles,480)
  +outline("joined",frame)+surface+"\n";
