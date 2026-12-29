in vec3 light;
in float soft;
out vec4 result;
void main() {
  vec2 v=gl_PointCoord*2.-1.;
  float r=dot(v,v);
  float core=mix(1.-smoothstep(.0,1.,r),exp(-12.3*r)+.135*exp(-3.1*r),soft);
  result=vec4(light*core,0.);
}
