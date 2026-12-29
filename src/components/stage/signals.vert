// Sparse marks are a second depth layer. They are occluded by the
// prints, and share both the world camera and the point-cloud wake.
uniform int columns;
uniform vec2 grid;
uniform float gap;
out vec3 ink;
flat out float kind;
flat out float glyph;
flat out float energy;
flat out float pixelSize;

void main() {
  float i=float(gl_VertexID);
  float a=hash(i+1.01), b=hash(i+104.8), c=hash(i+83.1);
  vec2 cell=vec2(float(gl_VertexID%columns),float(gl_VertexID/columns));
  float z=.75+1.81*hash(i+493.1);
  vec2 uv=(cell+.5-grid*.5)*gap;
  // Thin rows of instruments slowly come into and out of registration.
  vec2 scatter=vec2(b-.5,c-.5)*smoothstep(.22,.69,a)*gap*.74;
  vec3 p=vec3(uv*z+scatter*z,z);
  p.y+=(axis-.5)*z;
  p.y+=.007*cos(time*.31+uv.x*8.+a*1.63);
  p.x+=.007*sin(phase*.67+uv.y*6.5);
  p=place(p);
  float response=influence(p,vec2(.63,b));
  vec2 screen=(p.xy+eye*(1.-p.z))/p.z;
  float y=axis-screen.y;
  float edge=smoothstep(.055,.147,y)*(1.-smoothstep(.767,.913,y));
  float carrier=.5+.5*sin(.83*time+8.7*uv.x+3.2*uv.y+2.4*phase+3.6*c);
  float peak=pow(carrier,5.);
  float tide=sin(PI*travel);
  float intensity=(.076+.65*peak+.125*tide)*(.41+.59*b)+1.46*response;
  float lock=smoothstep(.49,.92,carrier+response*.4);
  kind=a;
  glyph=hash(floor(i*.77)+floor(phase*.8+time*.28+b));
  energy=clamp(lock*.45+1.41*response+.29*tide,0.,1.);
  vec3 hue=mix(key,fill,.17+.55*smoothstep(.6,.92,a));
  if(a>.955) intensity=(.36+.72*peak+.58*response)*(.77+.23*b);
  if(a>.88 && a<=.955) intensity*=.72;
  ink=hue*edge*intensity*(.66+.34*energy);
  pixelSize=min(60.,ratio*(17.+5.*energy));
  gl_PointSize=pixelSize;
  gl_Position=project(p);
  if(edge<.001 || intensity<.04) gl_Position=vec4(2.,2.,0.,1.);
}
