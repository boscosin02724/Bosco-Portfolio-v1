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
  if(landscape==3){
    float approach=1.-smoothstep(.15,.57,arrivalPath);
    float pass=smoothstep(.59,.88,arrivalPath);
    // Arc across the individual clumps. A lateral camera shift creates
    // larger motion in nearby petals than in the distant blossoms.
    float arc=sin(PI*approach);
    p.x+=aspect*(.24*arc-.19*pass+.026*sin(.48*time))*(1.-.54*p.z);
    p.y+=.24*approach*(p.z-1.67)-.12*arc+.18*pass;
    distanceIn=.61*approach;
    distanceOut=1.85*pass;
    float reveal=.125+.046*p.z+.036*gust;
    visibility*=smoothstep(reveal,reveal+.21,arrivalPath)*(1.-smoothstep(.66,.86,arrivalPath));
  }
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
  float response=0.;
  if(landscape==3){
    // Keep the flower bank in the same narrow stroke as the wash.
    vec2 delta=pointer-wake;
    vec2 d=(p.xy+eye*(1.-p.z))/p.z-pointer;
    d+=delta*clamp(-dot(d,delta)/max(dot(delta,delta),.00001),0.,1.);
    float drag=presence*(1.-smoothstep(.004,.043,length(d)));
    p.xy+=p.z*delta/(1.+20.*length(delta))*drag*(.12+.18*seed);
    response=.12*drag*impulse;
  }else{
    response=influence(p,vec2(fract(seed*18.17),seed));
  }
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
  float thickness=brush.z;
  if(landscape==3){
    // Zero thickness marks only pigment released at the petal rims.
    // Let each horizontal fibre travel away and fade before it recycles.
    if(thickness==0.){
      float age=fract(time*.126+seed);
      float band=sin(236.*uv.y+3.*p.z+time*.39);
      float reach=age*(.37+.63*age);
      p.x+=p.z*reach*(.064*band+.027*gust);
      size=4.+reach*10.;
      angle=.009*tuft;
      thickness=.14;
      visibility*=.39*smoothstep(0.,.14,age)*(1.-smoothstep(.29,1.,age));
    }
    float focus=smoothstep(.65,1.45,p.z);
    size*=mix(1.95,1.,focus);
    visibility*=mix(.23,1.,focus);
    intensity*=1.04+.11*sin(11.*uv.x+2.1*p.z+time*.63);
    // Roll off glints without bleaching the yellow and rose pigments.
    float peak=max(color.r,max(color.g,color.b))*intensity;
    intensity/=1.+.72*max(peak-1.,0.);
  }
  intensity*=1.+.41*edge*grain;
  float opacity=pigment.a*(1.-.39*arrival)*visibility;
  gl_PointSize=max(1.,pixelScale*relativeSize*(1.+.29*portrait)*(size+.57*response));
  stroke=vec3(cos(angle),sin(angle),max(thickness,.86/gl_PointSize));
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
