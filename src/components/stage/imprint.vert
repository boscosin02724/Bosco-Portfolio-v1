uniform vec3 center;
uniform vec3 right;
uniform vec3 up;
uniform vec2 cursor;
uniform float hover;
uniform float reveal;
uniform float exposure;
out vec2 uv;
flat out float alpha;
flat out float title;

void main(){
  const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
  vec2 v=corners[gl_VertexID];
  title=float(gl_InstanceID);
  float mark=smoothstep(.02,.43,reveal);
  float type=smoothstep(.42,.97,reveal);
  float progress=mix(mark,type,title);
  // Independent glass prints, anchored just inside opposite edges.
  float distance=.036*(.24+.76*progress)*(1.+.32*hover);
  float compact=1.-smoothstep(.55,.95,aspect);
  float sheetWidth=(mix(.425,.475,title)+.103*compact)*(1.+.015*hover);
  vec2 local=(v-.5)*vec2(1.,-.3125)*sheetWidth;
  local.x+=mix(-1.,1.,title)*(.445-.5*sheetWidth);
  local.y-=.024*(1.-progress);
  local+=clamp(cursor-.5,-.5,.5)*vec2(-1.,.74)*hover*.014;
  vec3 world=center+width*(right*local.x+up*local.y-cross(right,up)*distance);
  gl_Position=project(world);
  uv=vec2(v.x,(v.y+title)*.5);
  alpha=exposure*progress;
}
