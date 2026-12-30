// Photo-space is measured from the upper left of the 2720 x 1530 plate.
// A little extra lake below the source frame leaves room for the mirror.
uniform sampler2D landscapeMap;
float advanceLake(float g){return 5.96*smoothstep(0.,.252,g);}
float descent(float g){
  // Descend in proportion to distance travelled. Dropping faster than
  // the forward motion exposes empty space below the nearest roots.
  float travel=advanceLake(g);
  float brake=clamp((travel-.8)/.4,0.,1.);
  return .315*(min(.8,travel)+.4*brake*(1.-.5*brake))-.116*smoothstep(.095,.193,g);
}
vec2 terrainUV(vec2 screen){
  float reach=clamp(.608*aspect,.43,.98);
  vec2 uv=vec2(mix(.645,.5,smoothstep(.48,.98,reach)),.54)
    +(screen-vec2(.5,.49))*vec2(reach,1.09);
  return uv;
}
vec2 lakeUV(vec2 screen,float g){
  vec2 uv=terrainUV(screen);
  return (uv-vec2(.5,.54))/(1.+advanceLake(g)*.35)+vec2(.5,.54);
}
float bankLine(float x){
  float h=.918-.039*smoothstep(.02,.28,x)-.012*smoothstep(.28,.55,x);
  h+=.009*smoothstep(.52,.57,x)-.012*smoothstep(.59,.63,x);
  h-=.015*smoothstep(.639,.692,x)+.016*smoothstep(.705,.77,x);
  return h+.003*sin(x*32.)+.0014*sin(x*103.);
}
float inlet(vec2 q){
  float x=q.x;
  float top=.645+.051*smoothstep(.82,1.,x);
  float bottom=.667+.047*smoothstep(.758,.85,x)+.006*sin(28.*x);
  return smoothstep(.735,.787,x)*smoothstep(top-.004,top+.008,q.y)*(1.-smoothstep(bottom-.01,bottom,q.y));
}

float groundHeight(float x,float worldZ){
  float ridge=sin(x*4.+worldZ*2.8)+.5*sin(x*9.-worldZ*5.)+.22*cos(x*21.+worldZ*13.);
  return -.339-.034*worldZ+.023*ridge;
}
