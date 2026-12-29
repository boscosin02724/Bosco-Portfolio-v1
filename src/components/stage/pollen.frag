in vec3 light;
in vec2 focus;
out vec4 result;
void main() {
  vec2 p=gl_PointCoord*2.-1.;
  float d=dot(p,p);
  if(d>1.) discard;
  float sharp=1.-smoothstep(.016,.98,d);
  float lens=(.59+.18*exp(-abs(d-.77)*14.))*(1.-smoothstep(.68,1.,d));
  float weight=mix(sharp,lens,focus.x);
  result=vec4(light*weight,focus.y*weight);
}
