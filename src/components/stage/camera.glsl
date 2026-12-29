// Positive z points into the room. In these units a one-metre object
// a metre from the eye spans the screen's height.
uniform float phase;
uniform float aspect;
uniform float axis;
uniform float width;
uniform float time;
uniform float seam;
uniform vec2 eye;
uniform vec3 key;
uniform vec3 fill;
uniform float travel;
uniform float speed;
uniform float arrival;
const float PI = 3.141592654;
const float TAU = 6.283185307;
float squared(float x) {return x*x;}
float hash(float n) {
  vec3 v = fract(n * vec3(.1031, .1030, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}
vec4 project(vec3 p) {
  p.xy += eye * (1.0 - p.z);
  return vec4(2.0*p.x/aspect, 2.0*p.y+(1.0-2.0*axis)*p.z, .95*p.z-.32, p.z);
}
mat2 turn(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}
