uniform float opening;
uniform float gallery;
uniform float density;
uniform float ratio;
uniform vec2 pointer;
uniform float presence;
uniform float impulse;
uniform sampler2D film;
out vec3 light;
out vec2 focus;

// Stable coordinates at different point budgets. No geometry is rebuilt
// when a device changes resolution, changes direction or pauses.
float randomAt(uint i) {
  i=i*1664525u+1013904223u;
  i^=i>>16u;
  i*=2246822519u;
  i^=i>>13u;
  return float(i>>8u)/16777216.;
}
void scatterField(vec3 p,float size,float blur,vec3 color,float alpha,float response) {
  if (p.z<.105) {gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
  vec2 uv=p.xy/p.z;
  vec2 delta=uv-pointer;
  float touch=response*presence*exp(-dot(delta,delta)*67.);
  p.xy+=delta*touch*(.074+.34*impulse)*p.z;
  float fade=smoothstep(.105,.38,p.z);
  float s=max(1.,size*density*ratio);
  gl_PointSize=min(53.,s);
  gl_Position=project(p);
  float strength=min(1.,size*density*ratio);
  light=color*fade*strength*(1.+.76*touch);
  focus=vec2(blur,alpha*fade*strength);
}
void scatter(vec3 p,float size,float blur,vec3 color,float alpha) {
  scatterField(p,size,blur,color,alpha,1.);
}
