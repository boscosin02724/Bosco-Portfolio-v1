// Photo-space is measured from the upper left of the 2720 x 1530 plate.
// A little extra lake below the source frame leaves room for the mirror.
uniform sampler2D landscapeMap;
float advanceLake(float g){return 5.96*smoothstep(0.,.252,g);}
float descent(float g){
  // Keep the steepest ridge below the bottom ray at the near plane.
  // Ease back up as the valley dissolves into the airborne seeds.
  float travel=advanceLake(g);
  return .148*(1.-exp(-2.15*travel))-.07*smoothstep(.09,.165,g);
}
// Preserve the full composition, including the small right inlet. Leave
// enough foreground water for the reel reflection on taller displays.
float fieldScale(){return mix(1.21,1.045,smoothstep(.44,1.68,aspect));}
vec2 terrainUV(vec2 screen){
  return vec2(screen.x,.54+(screen.y-.518)*fieldScale());
}
vec2 terrainScreen(vec2 q){
  return vec2(q.x,.518+(q.y-.54)/fieldScale());
}
float bankLine(float x){
  float h=.921-.039*smoothstep(.0,.25,x)-.011*smoothstep(.25,.55,x);
  h+=.018*smoothstep(.53,.565,x)-.015*smoothstep(.60,.646,x);
  h-=.02*smoothstep(.66,.753,x)+.009*smoothstep(.758,.79,x);
  return h+.004*sin(x*32.)+.0014*sin(x*103.);
}
float inlet(vec2 q){
  float x=q.x;
  float top=.643+.044*smoothstep(.795,1.,x);
  float bottom=.663+.048*smoothstep(.76,.85,x)+.006*sin(28.*x);
  return smoothstep(.74,.77,x)*smoothstep(top-.003,top+.005,q.y)*(1.-smoothstep(bottom-.008,bottom,q.y));
}
float mound(vec2 d,vec2 size){
  vec2 t=d/size;
  return exp(-dot(t,t));
}
// Back-project the point on each ridge into world space. Height controls
// depth along its camera ray, keeping the initial silhouette registered.
vec3 terrainPoint(vec2 q){
  vec2 screen=terrainScreen(q);
  float ridge=.0;
  vec2 flank=q-vec2(.384,.625);
  flank.y-=.39*flank.x;
  ridge+=.092*mound(flank,vec2(.128,.067));
  ridge+=.053*mound(q-vec2(.286,.55),vec2(.102,.036));
  ridge+=.051*mound(q-vec2(.142,.608),vec2(.084,.04));
  ridge+=.061*mound(q-vec2(.54,.735),vec2(.117,.048));
  ridge+=.039*mound(q-vec2(.901,.575),vec2(.078,.031));
  ridge+=.03*mound(q-vec2(.833,.788),vec2(.13,.04));
  ridge+=.019*mound(q-vec2(.185,.811),vec2(.142,.054));
  ridge*=1.-smoothstep(.81,.855,q.y);
  float z=(.365-ridge)/max(.045,screen.y-axis-.012);
  return vec3((screen.x-.5)*aspect,axis-screen.y,1.)*z;
}
vec3 flyThrough(vec3 place,float g){
  float advance=advanceLake(g);
  return place+vec3(-.063*sin(advance*2.17),descent(g),-advance);
}
