// Back-to-front depth rows, with eight beads sharing a single rooted blade.
// The photograph supplies pigment and the shore profile, never a moving mesh.
uniform float budget;
uniform vec2 wake;
uniform float foreground;
void hidePoint(){
  gl_Position=vec4(2.,2.,0.,1.);
  gl_PointSize=1.;
}
void main(){
  uint i=uint(gl_VertexID);
  float f=float(i)/budget;
  bool airborne=foreground>.5;
  bool sky=!airborne && f<.03125;
  uint id=(sky || airborne ? i+87301u : i/8u)*17u;
  float a=randomAt(id),b=randomAt(id+1u),c=randomAt(id+2u);
  float seed=randomAt(id+3u),shine=pow(seed,13.);
  float pulse=.5+.5*sin(time*(.8+.77*seed)+a*59.+c*62.);
  float reveal=smoothstep(.015,.77,opening);
  if(sky){
    vec2 plane=vec2((a-.5)*(aspect+.15),axis-b*.51);
    float intensity=reveal*(.095+.66*shine)*(.42+.58*pulse)*(1.-smoothstep(.023,.14,gallery));
    scatterField(vec3(plane*6.,6.),.86+1.6*shine,0.,vec3(.72,.87,1.)*intensity,intensity,0.);
    return;
  }

  float row=airborne ? f : (f-.03125)/.96875;
  float worldZ=1./(.158+.99*row+.048*(b-.5));
  float x=(a-.5)*(aspect+.18)*worldZ;
  float y=groundHeight(x,worldZ)+.007*(seed-.5);
  vec2 root=vec2(x,y)/worldZ;
  vec2 screen=vec2(.5,axis)+root*vec2(1./aspect,-1.);
  vec2 q=terrainUV(screen);
  float bank=bankLine(q.x)-q.y;
  float land=smoothstep(.514,.556,q.y)*smoothstep(-.006,.009,bank)*(1.-inlet(q));
  float advance=advanceLake(gallery);
  float z=worldZ-advance;
  if(land<.004 || z<.11){hidePoint();return;}

  vec3 sampleColor=textureLod(landscapeMap,q,1.).rgb;
  float lum=dot(sampleColor,vec3(.24,.68,.08));
  float green=smoothstep(.005,.125,sampleColor.g-sampleColor.r);
  float wind=.54*sin(6.2*x+worldZ*3.3-time*1.4)+.32*sin(x*13.1-worldZ*5.-time*2.2)+.14*sin(seed*21.+time*3.);
  float t=float(i%8u)/7.;
  float h=(.018+.039*c*c+.021*shine)*(.13+.87*green);
  // A passing gust bends the tip first and leaves a weaker spring-back.
  // Both forces vanish when the pointer comes to rest.
  vec2 gust=pointer-wake;
  vec2 delta=root-pointer;
  float direct=exp(-dot(delta,delta)*170.);
  vec2 lag=root-wake;
  float rebound=exp(-dot(lag,lag)*137.);
  float bend=presence*clamp(gust.x*3.8+gust.y*1.1,-.48,.48)*(direct-.26*rebound);
  float angle=.34*wind+.54*(b-.5)+bend*.60;
  float rootWeight=t*t;
  x+=h*rootWeight*sin(angle);
  y+=h*t*(1.-.48*rootWeight*squared(sin(angle)));
  float highlight=pow(t,4.)*(.17+.82*shine+.28*pulse);
  vec3 tint=sampleColor*vec3(.81,1.04,1.12)*(.32+.93*t);
  tint+=mix(vec3(.34,.84,.66),vec3(1.,.89,.53),seed)*highlight*(.11+.84*lum);
  tint+=vec3(.1,.23,.21)*abs(bend)*rootWeight;
  float alpha=.86;
  float radius=mix(2.22,1.44,t)+.83*shine+.37*randomAt(i);
  float flight=smoothstep(.003,.052,gallery)*(1.-smoothstep(.105,.207,gallery));
  if(airborne){
    // Loose seeds lift at different times and travel past the near plane.
    float lift=smoothstep(.001+.047*b,.094+.049*b,gallery);
    y+=h+.054*c+.014*wind+lift*(.078+.61*seed);
    x+=.023*wind+lift*.29*(c-.5);
    z-=lift*.47*c;
    if(z<.12){hidePoint();return;}
    alpha=(.055+.84*flight)*(.33+.67*pulse)*(.16+.84*c);
    tint=mix(sampleColor,vec3(.72,.99,.77),.24+.56*shine)+vec3(.54,.36,.08)*shine;
    radius=1.4+2.85*shine+.96*seed;
  }
  // Descend to the tips of the near grass before flying through the next ridge.
  y+=descent(gallery);
  x-=.063*sin(advance*2.17);
  float blur=1.-smoothstep(.19,.72,z);
  float scale=clamp(1.53/z,.64,6.2);
  alpha*=reveal*land*(1.-smoothstep(.10,.224,gallery))*(1.-.68*blur);
  radius=radius*scale+blur*(airborne ? 14. : 6.);
  scatterField(vec3(x,y,z),radius,blur,tint*alpha,alpha,0.);
}
