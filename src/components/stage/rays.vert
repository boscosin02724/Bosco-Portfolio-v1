// Sparse motes between camera and canopy. Occasional straight, short
// trails mark the depth of the otherwise diffuse scan.
uniform float dolly;
out vec3 light;
void main() {
  float i=float(gl_VertexID/2);
  float end=float(gl_VertexID%2);
  float a=hash(i+.305), b=hash(i+12.371), c=hash(i+782.84);
  float z=.62+1.67*b;
  float t=time*(.44+.31*a);
  float y=fract(c+.027*t+.0018*sin(t+i));
  vec2 uv=vec2((a-.5)*1.18,axis-y);
  float density=grainAt(uv*4.9+17.63);
  float rare=pow(hash(i+3.13),11.);
  float lens=sin(2.*t+18.*a+8.*b);
  uv.x+=.009*sin(t*.69+8.8*b)+.011*speed;
  uv.y+=end*(.0013+.013*rare*(.25+abs(speed)))*(1.69-b);
  vec3 p=place(vec3(uv*z,z));
  p.z-=dolly*(1.-end*(.06+.17*rare));
  float response=influence(p,vec2(a,b));
  float edge=smoothstep(.03,.21,y)*(1.-smoothstep(seam-.06,seam+.085,y));
  float strength=(.071+.67*rare+.38*response)*edge*(.66+.34*lens);
  light=mix(fill,key,.79)*strength*(.39+.7*density)*(1.-end*.64);
  light*=1.+dolly*4.;
  gl_Position=project(p);
}

