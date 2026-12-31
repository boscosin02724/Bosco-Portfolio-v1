uniform vec4 windowRect;
uniform vec2 drift;
uniform float depth;
uniform float opening;
uniform float initialSpan;
uniform float gallery;
uniform float crossing;
uniform float loadFraction;
uniform float backing;
uniform float plate;
uniform vec4 north;
uniform vec4 south;

float develop() {
  return smoothstep(.16+.19*depth,.76+.24*depth,opening);
}
float assembly() {
  float t=clamp(gallery/(.115+.014*depth+.006*abs(windowRect.x-.42)),0.,1.);
  return t*(1.+t*(1.-t));
}
vec2 localCut(vec2 uv) {
  return mix(mix(north.xy,north.zw,uv.x),mix(south.xy,south.zw,uv.x),uv.y);
}
vec3 paneAt(vec2 local,float face) {
  if (backing>.5) return vec3(local-.5,1.);
  float t=assembly();
  vec3 target=sculpture(vec3(localCut(local),face*sectionDepth));
  if (t>=1.) return target;
  vec2 middle=windowRect.xy+.5*windowRect.zw;
  vec2 d=windowRect.zw*(local-.5);
  float arc=4.*t*(1.-t);
  float yaw=drift.x*.022 + arc*(.9*middle.x-.43);
  float tilt=-.29*arc-drift.y*.018;
  vec2 pos=d*vec2(cos(yaw),cos(tilt));
  vec2 pivot=middle-.5;
  // Lift the plates clear of the shore as the camera skims the grass.
  pivot.y-=.104+.02*smoothstep(.0,.077,crossing);
  pivot+=drift*vec2(.013,.012)*(.2+depth);
  pivot+=vec2(.003,.004)*depth*vec2(sin(.29*time+1.3*plate),cos(.24*time+2.1*plate));
  float z=1.178+.025*depth+dot(pivot+pos,drift*vec2(.008,.006))
          +dot(d,vec2(aspect*sin(yaw),sin(tilt)))*.52;
  if(opening<1.){
    // Every sheet initially occupies the same physical disc. The rear ones
    // unfold a little later, rotating about their own centres as they separate.
    float a=develop();
    float unfold=4.*a*(1.-a);
    vec2 seed=(local-.5)*vec2(1./aspect,1.)*initialSpan;
    seed*=1.+.115*smoothstep(.0,.25,opening);
    seed.y-=.03;
    float swing=(middle.x-.5)*unfold*depth;
    pos.x*=cos(swing);
    z+=d.x*aspect*sin(swing)*.7;
    pivot.y-=.041*depth*unfold;
    return mix(vec3(seed,1.),vec3(pivot+pos,z),a);
  }
  // Offset each centre on an arc. Faces keep their film UVs while the
  // paths converge and the front and back surfaces separate in depth.
  vec2 swing=vec2((middle.y-.5)*-.27,(middle.x-.5)*.23);
  vec3 p=mix(vec3(pivot+pos,z),target,t);
  p+=arc*vec3(swing+.024*vec2(cos(plate),sin(2.*plate)),.29*(depth-.61));
  return p;
}
vec3 lensPoint(vec2 local) {return paneAt(local,-1.);}
