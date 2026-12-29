in vec4 paint;
in vec3 stroke;
out vec4 result;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  vec2 v=vec2(dot(q,stroke.xy),dot(q,vec2(-stroke.y,stroke.x))/stroke.z);
  float r=dot(v,v);
  result=paint*(1.-smoothstep(.03,1.05,r));
}

