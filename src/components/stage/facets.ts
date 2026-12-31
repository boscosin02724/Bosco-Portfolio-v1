type XY = [number, number];
export type Facet = [XY, XY, XY, XY];

// BS-10.svg, clockwise from the top left of each piece (opposite
// corner for the rotated pair). Fit the artwork, not its page margins.
function fit(x:number,y:number):XY {
  const scale=480/383.81;
  return [240+(x-236.335)*scale,240+(y-250.535)*scale];
}
const east=[fit(293.91,167.71),fit(373.87,167.71),fit(428.24,221.87),
  fit(428.24,291.95),fit(306.70,291.95),fit(293.91,279.21)];
const top=[fit(44.43,59.40),fit(159.57,59.40),fit(268.32,167.71),fit(268.32,253.72),
  fit(197.95,183.64),fit(98.80,183.64),fit(44.43,129.48)];
const west=[fit(178.76,333.36),fit(98.80,333.36),fit(44.43,279.21),
  fit(44.43,209.12),fit(165.97,209.12),fit(178.76,221.87)];
const bottom=[fit(428.24,441.67),fit(313.10,441.67),fit(204.35,333.36),fit(204.35,247.35),
  fit(274.72,317.43),fit(373.87,317.43),fit(428.24,371.59)];
export const profiles=[east,top,west,bottom];
export const segments=profiles.flatMap(loop=>loop.map((a,i)=>[a,loop[(i+1)%loop.length]]));

const mid=([x,y]:XY,[u,v]:XY):XY=>[(x+u)/2,(y+v)/2];
const turn=([a,b,c,d]:Facet):Facet=>[c,d,a,b];
function sideCuts([a,b,c,d,e,f]:XY[]):Facet[] {
  return [[a,b,e,f],[b,c,d,e]];
}
function longCuts([a,b,c,d,e,f,g]:XY[]):Facet[] {
  const h=mid(a,b);
  return [[a,h,f,g],[h,b,e,f],[b,c,d,e]];
}
const [e1,e2]=sideCuts(east), [w1,w2]=sideCuts(west).map(turn);
const [t1,t2,t3]=longCuts(top), [b1,b2,b3]=longCuts(bottom).map(turn);
const u=mid(t1[0],t1[1]), v=mid(t1[3],t1[2]);

// Back-to-front in film order. The wide layout has one extra cut.
export const portraitCuts:Facet[]=[w2,e2,e1,t1,b2,b1,w1,t2,t3,b3];
export const landscapeCuts:Facet[]=[
  w2,e2,[t1[0],u,v,t1[3]],b2,e1,b1,w1,[u,t1[1],t1[2],v],t3,t2,b3
];

// Only the exposed edges stay polished after the cuts have fused.
export function edgesOf(cut: Facet, cuts: Facet[]) {
  return cut.map((q,i) => Number(!cuts.some(other => {
    const j=other.indexOf(cut[(i+1)%4]);
    return j>=0 && other[(j+1)%4]===q;
  })));
}
