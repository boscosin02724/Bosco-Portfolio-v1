// Back-to-front depth rows, with eight beads sharing a single rooted blade.
// Sample the same surface as terrain.vert, including the camera move.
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
    float intensity=reveal*(.041+.48*shine)*(.42+.58*pulse)*(1.-smoothstep(.023,.14,gallery));
    scatterField(vec3(plane*6.,6.),.86+1.6*shine,0.,vec3(.72,.87,1.)*intensity,intensity,0.);
    return;
  }

  float row=airborne ? f : (f-.03125)/.96875;
  vec2 q=vec2(a,.529+.396*row+.005*(b-.5));
  float bank=bankLine(q.x)-q.y;
  float land=smoothstep(.535,.577,q.y)*smoothstep(.0,.012,bank)*(1.-inlet(q));
  vec3 base=terrainPoint(q);
  vec3 place=flyThrough(base,gallery);
  if(land<.004 || place.z<.11){hidePoint();return;}
  vec2 root=base.xy/base.z;
  float worldZ=base.z;
  float x=base.x;
  float y=place.y+.001;
  float z=place.z;
  vec3 sampleColor=textureLod(landscapeMap,q,1.).rgb;
  float lum=dot(sampleColor,vec3(.24,.68,.08));
  float green=smoothstep(.007,.09,sampleColor.g-sampleColor.r);
  float dive=smoothstep(.001,.045,gallery);
  // Expose the original rock faces, shadow pockets and glints on the bank.
  land*=mix(green,1.,dive);
  if(land<.003){hidePoint();return;}
  float wind=.54*sin(6.2*x+worldZ*3.3-time*1.4)+.32*sin(x*13.1-worldZ*5.-time*2.2)+.14*sin(seed*21.+time*3.);
  float t=float(i%8u)/7.;
  float h=(.018+.039*c*c+.021*shine)*(.13+.87*green)*mix(.54,1.,dive);
  x=place.x;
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
  vec3 tint=sampleColor*vec3(.93,1.01,.98)*(.62+.58*t);
  tint+=mix(vec3(.34,.84,.66),vec3(1.,.89,.53),seed)*highlight*(.038+.68*lum);
  tint+=vec3(.1,.23,.21)*abs(bend)*rootWeight;
  float alpha=mix(.51,.86,dive);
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

  float blur=1.-smoothstep(.19,.72,z);
  float scale=clamp(1.53/z,.64,6.2);
  alpha*=reveal*land*(1.-smoothstep(.10,.224,gallery))*(1.-.68*blur);
  radius=radius*mix(.83,1.,dive)*scale+blur*(airborne ? 14. : 6.);
  scatterField(vec3(x,y,z),radius,blur,tint*alpha,alpha,0.);
  if(gather>.28){
    float t=gatherPoint(gl_Position,randomAt(i+4321u),.28);
    // Once airborne the seeds pass in front of the receding terrain.
    gl_Position.z=mix(gl_Position.z,-.9*gl_Position.w,smoothstep(0.,.18,t));
    gl_PointSize=mix(gl_PointSize,1.55*ratio,t);
    focus.x*=1.-t;
    light=mix(light,vec3(.42,.68,1.)*alpha,t);
    light*=1.-.56*t;
    focus.y*=1.-.68*t;
  }
}
