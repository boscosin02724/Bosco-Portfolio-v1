// Each pair of neighbouring samples describes one continuous segment.
// Bright cores fade quickly, the smaller grains hang in the air.
uniform vec4 path[24];
out vec3 light;
void main(){
  int segment=gl_VertexID/144;
  int n=gl_VertexID%144;
  float t=float(n%48)/48.;
  vec4 a=path[segment],b=path[segment+1];
  vec4 pt=mix(a,b,t);
  float age=time-pt.z;
  if(age<0. || age>.56 || b.z-a.z>.095 || pt.y>.52){
    gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;
  }
  float fade=exp(-age*5.6)*(1.-smoothstep(.32,.56,age))*(1.-smoothstep(.37,.52,pt.y));
  float rnd=hash(float(n)+floor(a.z*120.)*17.);
  bool halo=n>=96;
  float scatter=n>=48 && !halo ? 1. : 0.;
  vec2 p=pt.xy;
  p.y+=.068*age*age;
  p+=scatter*vec2(1./aspect,1.)*(.001+.083*age)*vec2(rnd-.5,hash(35.*rnd)-.5);
  float speed=min(1.,length((b.xy-a.xy)*vec2(aspect,1.))*24.);
  float strength=fade*speed*pt.w*(halo ? .024 : mix(.20,.13,scatter));
  light=mix(vec3(.36,.73,1.),vec3(1.,.94,.73),exp(-age*14.))*strength;
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
  gl_PointSize=max(1.,ratio*(halo ? 8.+11.*fade : mix(1.7+2.6*fade,2.2+4.6*rnd,scatter)));
}
