import { segments } from "./facets";
import surface from "./liquidLens.frag?raw";

// The progress readout and the first film pane share one screen-space diameter.
export function openingDiameter(w:number,h:number){
  return .6*Math.min(Math.sqrt(w*h/(3*Math.PI)),w*.55,h*.56);
}

// Keep the frosted mark at its original size relative to the starting disc.
const edges=segments.map(edge=>"vec4("+edge.flatMap(([x,y])=>
  [(x-240)/720,(y-240)/720]).map(n=>n.toFixed(7)).join(",")+")");
export const openingSurface="const vec4 cut["+edges.length+"]=vec4[]("+edges.join(",")+");\n"+surface+"\n";
