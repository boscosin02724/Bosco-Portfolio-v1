import artwork from "./BS-17A2.svg?raw";

type XY = [number, number];
export type Facet = [XY, XY, XY, XY];

// Sample each closed subpath independently. Subdivide only curved runs
// and corners, keeping long straight edges cheap for the refraction pass.
function flatten(d:string):XY[] {
  const path=document.createElementNS("http://www.w3.org/2000/svg","path");
  path.setAttribute("d",d);
  const point=(s:number):XY=>{
    const p=path.getPointAtLength(s);
    return [p.x/2,p.y/2];
  };
  const loop:XY[]=[];
  function trace(a:number,b:number,p:XY,q:XY){
    const m=(a+b)/2,r=point(m);
    const dx=q[0]-p[0],dy=q[1]-p[1];
    const error=Math.abs(dx*(r[1]-p[1])-dy*(r[0]-p[0]));
    if(b-a>1 && (b-a>90 || error>.19*Math.hypot(dx,dy))){
      trace(a,m,p,r);
      trace(m,b,r,q);
    } else loop.push(p);
  }
  const length=path.getTotalLength();
  trace(0,length,point(0),point(0));
  // Drop redundant subdivisions along straight edges.
  return loop.filter(([x,y],i)=>{
    const [a,b]=loop[(i+loop.length-1)%loop.length], [c,d]=loop[(i+1)%loop.length];
    return Math.abs((x-a)*(d-b)-(y-b)*(c-a))>.002*Math.hypot(c-a,d-b);
  });
}
const source=new DOMParser().parseFromString(artwork,"image/svg+xml");
// BS-17A2 has four separate solids, all wound clockwise in SVG space.
export const profiles=["part0","part1","part2","part3"].map(id=>
  flatten(source.getElementById(id)!.getAttribute("d")!)
);
export const segments=profiles.flatMap(loop=>loop.map((a,i)=>[a,loop[(i+1)%loop.length]]));

// Tessellate the projection into the reel's nine or eleven travelling
// panes. The joined faces and extruded walls use the actual SVG boundary.
function pane(x:number,y:number,w=160):Facet {
  return [[x,y],[x+w,y],[x+w,y+160],[x,y+160]];
}
export const portraitCuts=[pane(0,160),pane(320,0),pane(320,160),pane(0,0),
  pane(320,320),pane(160,320),pane(0,320),pane(160,0),pane(160,160)];
export const landscapeCuts=[pane(0,160),pane(320,0),pane(0,0,80),pane(320,160),
  pane(320,320),pane(240,320,80),pane(160,320,80),pane(0,320),
  pane(160,0),pane(80,0,80),pane(160,160)];
