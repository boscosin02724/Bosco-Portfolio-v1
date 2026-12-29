// The two reel layouts tile the same 480 × 480 BS-04 outline. Each row
// follows the reel draw order, with corners TL, TR, BR, BL in film space.
type XY = [number, number];
export type Facet = [XY, XY, XY, XY];
const A: XY=[0,140], B: XY=[190,140], C: XY=[330,0], D: XY=[480,0],
      E: XY=[480,140], F: XY=[360,140], G: XY=[480,230], H: XY=[480,340],
      I: XY=[280,340], J: XY=[140,480], K: XY=[0,480], L: XY=[0,330],
      M: XY=[190,330], N: XY=[280,240], O: XY=[413+1/3,240], P: XY=[280,140],
      Q: XY=[130,290], R: XY=[0,290];

export const outline=[A,B,C,D,E,F,G,H,I,J,K,L,M,N,O,P,Q,R];
const T: XY=[395,0], U: XY=[O[0],340], V: XY=[76,140], W: XY=[76,290],
      X: XY=[80,330], Y: XY=[80,480];

export const portraitCuts: Facet[]=[
  [L,M,J,K], [F,G,O,P], [T,D,E,F], [A,B,Q,R], [N,O,U,I],
  [O,G,H,U], [M,N,I,J], [C,T,F,P], [B,C,P,Q]
];
export const landscapeCuts: Facet[]=[
  [A,V,W,R], [F,G,O,P], [V,B,Q,W], [N,O,U,I], [T,D,E,F],
  [O,G,H,U], [X,M,J,Y], [L,X,Y,K], [B,C,P,Q], [C,T,F,P], [M,N,I,J]
];

// Only the exposed edges stay polished after the cuts have fused.
export function edgesOf(cut: Facet, cuts: Facet[]) {
  return cut.map((q,i) => Number(!cuts.some(other => {
    const j=other.indexOf(cut[(i+1)%4]);
    return j>=0 && other[(j+1)%4]===q;
  })));
}
