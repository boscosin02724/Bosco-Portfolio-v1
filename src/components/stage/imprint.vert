uniform vec3 center;
uniform vec3 right;
uniform vec3 up;
uniform vec2 cursor;
uniform float hover;
uniform float reveal;
uniform float lines;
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
  // The mark first settles in the centre, rising as the name comes
  // forward. Each has its own distance from the front face of the glass.
  float y=mix((.081+.031*(lines-1.))*smoothstep(.24,.83,reveal),-.053,title);
  float distance=mix(.064,.131,title)*(.24+.76*progress)*(1.+.46*hover);
  float sheetWidth=.739*(1.+.021*hover);
  vec2 local=(v-.5)*vec2(1.,-.25)*sheetWidth;
  local.y+=y-.049*(1.-progress);
  local+=clamp(cursor-.5,-.5,.5)*vec2(-1.,.74)*hover*(.046+.038*title);
  vec3 world=center+width*(right*local.x+up*local.y-cross(right,up)*distance);
  gl_Position=project(world);
  uv=vec2(v.x,(v.y+title)*.5);
  alpha=exposure*progress;
}
