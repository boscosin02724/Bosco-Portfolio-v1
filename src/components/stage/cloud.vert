layout(location=0) in vec3 packedPosition;
layout(location=1) in vec4 pigment;
layout(location=2) in vec4 brush;
layout(location=3) in vec2 leafOffset;
uniform float pixelScale;
uniform int landscape;
uniform float dolly;
uniform float change;
uniform float arrivalPath;
uniform float course;
uniform bool incoming;
out vec4 paint;
out vec3 stroke;
void main() {
  bool petal=landscape==0;
  float seed=brush.w;
  float grain=pow(seed,8.);
  float gust, light, tuft, portrait;
  vec2 uv;
  vec3 p=specimen(packedPosition,leafOffset,landscape,uv,gust,light,tuft,portrait);
  float visibility=1.;
  float edge=0.;
  float relativeSize=1.;
  if(petal && gardenEntry<1.){
    bool bud=length(leafOffset*255.-128.)>.5;
    float growth=bud ? bloomPhase(packedPosition,leafOffset) : smoothstep(0.,.54,gardenEntry);
    visibility*=smoothstep(.012,.59,growth);
    relativeSize*=mix(.07,1.,growth);
  }
  // The outgoing canopy passes the camera. The approaching garden
  // resolves at a different rate for each depth plane.
  float distanceIn=1.-smoothstep(.67,.985,arrivalPath);
  float distanceOut=0.;
  if (course!=0.) {
    float delay=clamp(.062*p.z+.04*gust+.045*seed,.012,.26);
    float v=smoothstep(delay,delay+.72,change);
    visibility*=incoming ? v : 1.-v;
    edge=4.*v*(1.-v);
    distanceIn+=incoming ? 1.-v : 0.;
    distanceOut=incoming ? 0. : v;
    // Parallax tracks the gentle roll of the scattering seeds.
    p.xy=turn(-course*edge*.061)*p.xy;
    p.xy+=vec2(.074*course*gust,.036*tuft+.049*course*(v-.5))*edge;
  }
  float originalDepth=p.z;
  p.z+=distanceIn*1.87-distanceOut*1.53-dolly;
  float flare=dolly*(1.-smoothstep(.25,1.7,p.z));
  p.xy+=flare*vec2(.04*gust,.028*tuft);
  if(visibility<.001 || p.z<.19) { gl_Position=vec4(2.,2.,0.,1.); gl_PointSize=1.; return; }
  visibility*=smoothstep(.19,.55,p.z);
  relativeSize*=clamp(originalDepth/p.z,.24,3.4);
  float response=influence(p,vec2(fract(seed*18.17),seed));
  vec3 color=pigment.rgb;
  float intensity=1.+.12*light+.07*tuft;
  intensity+=flare*(.76+grain*3.2);
  intensity+=.42*grain*(.5+.5*sin(1.72*time+seed*71.));
  intensity*=1.+response*(.65+1.7*seed);
  color=mix(color,key,response*(.09+.42*grain));
  float size=brush.x*31.875;
  float angle=brush.y*PI+.062*gust+response*.49;
  if(petal) {
    intensity*=1.08+.21*portrait;
    float glint=pow(.5+.5*sin(10.*uv.x-4.*uv.y+.82*time+2.*p.z),7.);
    color+=key*glint*grain*.23;
  }
  intensity*=1.+.41*edge*grain;
  float opacity=pigment.a*(1.-.39*arrival)*visibility;
  gl_PointSize=max(1.,pixelScale*relativeSize*(1.+.29*portrait)*(size+.57*response));
  stroke=vec3(cos(angle),sin(angle),max(brush.z,.86/gl_PointSize));
  paint=vec4(color*intensity*opacity,opacity);
  gl_Position=project(p);
  if(gather>.1){
    float t=gatherPoint(gl_Position,seed,.1);
    gl_PointSize=mix(gl_PointSize,1.35*ratio,t);
    stroke.z=mix(stroke.z,1.,t);
    vec3 ice=mix(vec3(.27,.51,1.),vec3(.92,.97,1.),grain);
    paint.rgb=mix(paint.rgb,ice*opacity,t*.88);
    paint*=1.-.76*t;
  }
}
