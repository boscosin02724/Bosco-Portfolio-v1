layout(location=0) in vec3 center;
layout(location=1) in vec3 extent;
layout(location=2) in vec4 properties;
layout(location=3) in vec4 angles;
uniform vec2 pointer;
uniform float presence;
uniform float impulse;
uniform float dissolve;
out vec3 world;
out vec3 local;
flat out vec3 normal;
flat out vec4 material;
const vec2 corners[6]=vec2[6](vec2(-1.,-1.),vec2(1.,-1.),vec2(1.,1.),vec2(-1.,-1.),vec2(1.,1.),vec2(-1.,1.));
void main() {
  vec2 q=corners[gl_VertexID%6];
  int face=gl_VertexID/6;
  float side=face%2==0 ? -1. : 1.;
  vec3 n=face<2 ? vec3(side,0.,0.) : face<4 ? vec3(0.,side,0.) : vec3(0.,0.,side);
  local=face<2 ? vec3(side,q) : face<4 ? vec3(q.x,side,q.y) : vec3(q,side);
  vec3 p=local*extent;
  vec3 at=center;
  if(properties.y==4.) {
    float id=properties.x*TAU;
    vec2 hand=at.xy/at.z-pointer;
    float response=presence*exp(-21.*dot(hand,hand));
    float t=time*(.05+.21*angles.w)+id+response*.61;
    mat2 a=turn(angles.x+t*.36),b=turn(angles.y+t),c=turn(angles.z+.46*sin(t));
    p.yz=a*p.yz; p.xz=b*p.xz; p.xy=c*p.xy;
    n.yz=a*n.yz; n.xz=b*n.xz; n.xy=c*n.xy;
    at.xy+=vec2(sin(t),cos(t*1.54))*.042+hand*response*(.37+impulse*.62);
    at.z+=.19*sin(id+t*.81)+dissolve*.24;
  }
  world=at+p;
  float angle=-speed*.057+eye.x*.24+.006*sin(time*.22);
  world.xz=turn(angle)*(world.xz-vec2(0.,1.85))+vec2(0.,1.85);
  n.xz=turn(angle)*n.xz;
  world.z-=.067*sin(time*.32)+.061*sin(travel*PI)-.21*dissolve;
  world.y+=.014*cos(time*.31)+.016*dissolve;
  normal=n;
  material=properties;
  gl_Position=project(world);
}
