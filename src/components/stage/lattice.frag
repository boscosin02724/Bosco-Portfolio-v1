in vec2 face;
flat in vec4 glow;
out vec4 result;
void main(){
  vec2 d=min(face,1.-face);
  float wall=min(d.x,d.y);
  float light=1.-smoothstep(.022,.15,wall);
  if(glow.a<0.){
    float alpha=-glow.a*(.54+.2*light);
    result=vec4((glow.rgb+.23*light)*alpha,alpha);
    return;
  }
  float alpha=(.58+.42*light)*glow.a;
  vec3 c=glow.rgb+light*vec3(.73,.72,.65);
  result=vec4(c*alpha,alpha);
}
