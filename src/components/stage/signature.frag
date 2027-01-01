uniform sampler2D lettering;
uniform vec2 title;
uniform float light;
in vec2 uv;
out vec4 result;
void main() {
  vec2 position=vec2((uv.x-.5)*aspect,.5-uv.y-title.y);
  vec2 q=.5+position/(title.x*vec2(1.,.25));
  float ink=texture(lettering,q).a;
  // Keep contrast local to the lettering so the garden stays illuminated.
  vec2 halo=position*vec2(1.6,6.8)/title.x;
  float dim=.39*exp(-dot(halo,halo))*light;
  float alpha=ink*light;
  result=vec4(vec3(.969,.981,1.)*alpha,alpha+(1.-alpha)*dim);
}
