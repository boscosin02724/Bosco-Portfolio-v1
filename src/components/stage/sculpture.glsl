// Logo space has +y down, +z away from the viewer, and a unit-wide mark.
// Both the silvered film and the extruded cuts use this exact projection.
uniform vec3 attitude;
uniform vec4 plinth; // span, x offset, y offset (from screen centre), departure
const float sectionDepth=.092;

vec3 orient(vec3 p) {
  p.xz=turn(attitude.x)*p.xz;
  p.yz=turn(attitude.y)*p.yz;
  p.xy=turn(attitude.z)*p.xy;
  return p;
}
vec3 sculpture(vec3 q) {
  vec3 p=orient(q)*plinth.x;
  float z=1.+.62*p.z;
  return vec3((p.xy+plinth.yz*z)/vec2(aspect,1.),z);
}
vec4 onFilm(vec3 p) {
  return vec4(p.xy*vec2(2.,-2.),.91*p.z-.47,p.z);
}
