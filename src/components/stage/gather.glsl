// Pull each live point along a curved path into the four lanes of orbit.vert.
// Work in height units so the entry aperture stays circular in portrait too.
uniform float gather;
float gatherPoint(inout vec4 clip,float seed,float start){
  vec2 pos=.5*clip.xy/clip.w*vec2(aspect,1.);
  float lane=floor(seed*3.999);
  float delay=.11*fract(seed*41.)+.045*min(1.,length(pos));
  float t=smoothstep(start+delay,.91+.07*seed,gather);
  float depth=3.35+.72*lane;
  float spread=(fract(seed*317.)-.5)*(.08+.35*(1.-t));
  float radius=(.82+.17*lane+spread)/depth;
  float angle=atan(pos.y,pos.x+.00001)+1.68*t+(fract(seed*91.7)-.5)*TAU*t;
  angle+=.11*lane*t;
  vec2 ring=radius*vec2(cos(angle)*min(1.,aspect),sin(angle));
  vec2 stream=turn(t*1.68)*pos;
  stream*=1.+.32*sin(PI*t);
  vec2 path=mix(stream,ring,1.-squared(1.-t));
  clip.xy=2.*path*clip.w/vec2(aspect,1.);
  return t;
}
