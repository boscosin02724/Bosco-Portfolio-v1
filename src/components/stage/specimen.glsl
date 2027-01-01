// Unfold a bloom about its own calyx. The seed coordinate is shared by
// the petal, its veins and stamens, including in the narrow crop.
uniform float gardenEntry;
float bloomPhase(vec3 samplePoint,vec2 offset){
  vec2 local=(offset*255.-128.)/960.;
  vec2 centre=samplePoint.xy*vec2(2.125,1.125)-local;
  float delay=.09+.19*(.5+.5*sin(13.*centre.x+7.*centre.y))+.14*samplePoint.z;
  return smoothstep(delay,delay+.55,gardenEntry);
}

// Both the painting and its travelling highlights use this exact
// camera, breeze and portrait crop, including the calyx offsets.
vec3 specimen(vec3 packedPosition, vec2 leafOffset, int landscape,
              out vec2 uv, out float gust, out float light, out float tuft, out float portrait) {
  bool petal=landscape==0;
  uv=packedPosition.xy*vec2(2.125,1.125)-vec2(1.0625,.125);
  float z=packedPosition.z*4.;
  float t=time*.31;
  float spin=sin(2.9*uv.x+1.7*z+t*.81);
  float breeze=sin(6.7*uv.x-3.9*uv.y+t);
  tuft=sin(16.*uv.x+7.7*uv.y+2.4*z-t*1.3);
  light=sin(14.*uv.x+9.1*uv.y+.9*t+3.1*z);
  gust=breeze*.63+tuft*.37;
  if(petal) {
    uv+=vec2(.009*spin+.003*gust,.008*breeze+.005*light);
    z+=.038*spin;
  } else {
    float nearLeaf=1.-smoothstep(.5,3.4,z);
    uv+=vec2(.011*gust+.004*light, .0035*tuft+.005*spin)*(.47+nearLeaf);
    z+=.018*gust;
  }
  float hand=sin(PI*travel);
  uv+=.012*hand*vec2(spin,light);
  // Narrow viewports look into a closer section of the valley, keeping
  // most of the natural width of the brush strokes.
  portrait=1.-smoothstep(.5,1.32,aspect);
  float sx=mix(.59,1.18,portrait);
  if(landscape==3){
    // Scale about each flower centre, preserving round petals on phones.
    vec2 local=(leafOffset*255.-128.)/960.;
    float scale=clamp(sqrt(aspect),.65,1.38);
    vec2 bank=uv+local*(vec2(scale/aspect,scale)-1.);
    float wind=.009*sin(8.*bank.x+t*1.44+z)*(.58-local.y*5.);
    bank.x+=wind;
    return place(vec3(bank.x*z,(axis-bank.y)*z,z));
  }
  uv.x+=portrait*(landscape==2 ? -.206 : petal ? .422 : .185);
  uv.y-=portrait*(petal ? .025 : .043);
  if(petal) {
    vec2 local=(leafOffset*255.-128.)/960.;
    float scale=1.-.172*portrait;
    float opening=bloomPhase(packedPosition,leafOffset);
    vec2 blade=local*vec2(scale/clamp(aspect*sx,.58,1.44),scale);
    uv-=local;
    uv+=turn(.66*(1.-opening))*blade*vec2(opening,opening*opening);
    z+=.12*(1.-opening)*length(local)*9.;
  }
  vec3 world=place(vec3(uv.x*sx*z,(axis-uv.y)*z,z));
  world.z-=.139*hand;
  return world;
}
