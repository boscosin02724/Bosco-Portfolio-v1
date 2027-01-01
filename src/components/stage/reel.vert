uniform float glassExit;
uniform float zoom;
uniform float fusion;
uniform vec2 playerSize;
out vec2 tex;
out vec2 sheet;
const vec2 corner[6]=vec2[6](vec2(0,0), vec2(0,1), vec2(1,0), vec2(1,0), vec2(0,1), vec2(1,1));
void main() {
  sheet=corner[gl_VertexID];
  if (backing<.5) sheet+=sign(sheet-.5)*min(vec2(.18),vec2(.009/aspect,.009)/windowRect.zw);
  vec3 p=lensPoint(sheet);
  vec2 middle=windowRect.xy+.5*windowRect.zw;
  if(backing<.5){
    if(fusion>0.){
      // Follow the live projected corners. Compress each satellite into
      // the central pane before the unified surface fills the player.
      float delay=.105*depth;
      float fold=smoothstep(delay,.6+delay,fusion);
      float open=smoothstep(.39,.91,fusion);
      vec2 span=mix(vec2(min(.46,.55/aspect),min(.31,.31*aspect)),playerSize,open);
      vec2 centre=vec2(0.,-.063*(1.-open));
      vec2 from=p.xy/p.z;
      vec2 arc=vec2(.5-middle.y,middle.x-.5)*(.27*depth*sin(3.14159*fold));
      p.xy=p.z*(mix(from,centre+(sheet-.5)*span,fold)+arc);
    }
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
