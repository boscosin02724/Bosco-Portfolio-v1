in vec3 light;
out vec4 color;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float d=dot(uv,uv);
  color=vec4(light*(exp(-5.*d)+.085*exp(-2.*d)),0.);
}
