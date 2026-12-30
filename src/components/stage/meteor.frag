in vec3 light;
out vec4 result;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r2=dot(p,p);
  // Add a feathered glow without covering the underlying sky.
  result=vec4(light*exp(-4.5*r2)*(1.-smoothstep(.6,1.,r2)),0.);
}
