uniform sampler2D lettering;
uniform vec2 title;
uniform float light;
in vec2 uv;
out vec4 result;
void main() {
  vec2 position=vec2((uv.x-.5)*aspect,.5-uv.y-title.y);
  vec2 q=.5+position/(title.x*vec2(1.,.25));
  float ink=texture(lettering,q).a;
  float pool=exp(-dot(position*vec2(1.65,2.7),position*vec2(1.65,2.7)));
  float dim=(.51+.475*pool)*light;
  float alpha=ink*light;
  result=vec4(vec3(.969,.981,1.)*alpha,alpha+(1.-alpha)*dim);
}
