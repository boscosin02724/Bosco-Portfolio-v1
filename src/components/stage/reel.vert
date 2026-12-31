uniform float glassExit;
uniform float zoom;
out vec2 tex;
out vec2 sheet;
const vec2 corner[6]=vec2[6](vec2(0,0), vec2(0,1), vec2(1,0), vec2(1,0), vec2(0,1), vec2(1,1));
void main() {
  sheet=corner[gl_VertexID];
  if (backing<.5) sheet+=sign(sheet-.5)*min(vec2(.18),vec2(.009/aspect,.009)/windowRect.zw);
  vec3 p=lensPoint(sheet);
  vec2 middle=windowRect.xy+.5*windowRect.zw;
  if(backing<.5){
    vec2 radial=middle-vec2(.5,.52);
    vec2 path=length(radial)<.09 ? vec2(0.,1.) : normalize(radial);
    float fly=glassExit*(.9+.24*depth);
    p.xy+=path*fly*.94;
    p.z+=fly*(.18+(sheet.x-.5)*path.x*.34);
  }
  vec2 shift=vec2(sin(plate*4.5),cos(plate*1.9));
  vec2 focus=middle+windowRect.zw*(sheet-.5)*mix(1.,zoom,.42);
  tex=focus+depth*(.007*shift-.0018*drift);
  gl_Position=vec4(2.*p.x,-2.*p.y,0.,p.z);
}
