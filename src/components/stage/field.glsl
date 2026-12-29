// Light positions use camera coordinates. When the pointer moves, the
// closest points shear away in a small wake. The restoring force decays
// smoothly rather than resetting the field on pointerleave.
uniform vec2 pointer;
uniform vec2 wake;
uniform float impulse;
uniform float presence;
uniform float angle;
uniform float ratio;
uniform sampler2D grain;

float grainAt(vec2 p) {
  vec2 cell=floor(p), f=fract(p);
  return textureLod(grain,(cell+f*f*(3.-2.*f)+.5)/256.,0.).r;
}
vec3 place(vec3 p) {
  p.x*=aspect;
  p.xz=turn(angle)*(p.xz-vec2(0,1.67))+vec2(0,1.67);
  p.x+=angle*aspect*.46;
  p.z+=abs(angle)*.47+arrival*.126;
  return p;
}

float influence(inout vec3 p, vec2 seed) {
  if(presence<.001)return 0.;
  vec2 screen=(p.xy+eye*(1.-p.z))/p.z;
  vec2 trail=pointer-wake;
  vec2 q=screen-pointer;
  float influenceRadius=clamp(aspect,.6,1.);
  float dist=length(q)/influenceRadius;
  float along=clamp(dot(-q,trail)/(.0001+dot(trail,trail)),0.,1.);
  vec2 drag=q+trail*along;
  float d=length(drag)/influenceRadius;
  if(d>.34)return 0.;
  float front=1.-smoothstep(.0,.162,dist);
  float tail=exp(-d*d*95.)*(1.-along*.72);
  float pressure=presence*(.33+.53*impulse);
  float wakeGlow=tail*pressure;
  vec2 axisDir=drag/max(length(drag),.005);
  float ripple=sin(74.*dist-2.9*time+seed.x*1.4);
  // Subsurface points lag behind the first returns. Leave an intact layer
  // under the moving filaments, including at the exact pointer position.
  float scatter=(.13+.87*seed.y)*(.74+.26*cos(8.1*p.z+seed.x));
  float curl=sin(dot(screen,vec2(25.,-14.))+3.6*p.z+time*.63);
  vec2 push=axisDir*(.042+.015*ripple+.012*curl)*front;
  push+=vec2(-axisDir.y,axisDir.x)*(.018+.021*impulse)*tail;
  push+=clamp(trail,vec2(-.09),vec2(.09))*.61*tail;
  p.xy+=push*p.z*pressure*scatter*influenceRadius;
  p.z-=.032*front*pressure*scatter;
  return wakeGlow*(.28+1.19*scatter+.24*curl);
}
