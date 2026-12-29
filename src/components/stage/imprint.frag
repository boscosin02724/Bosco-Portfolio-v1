uniform sampler2D imprint;
uniform float hover;
in vec2 uv;
flat in float alpha;
flat in float title;
out vec4 result;
void main() {
  if(alpha<.002) discard;
  float letter=texture(imprint,uv,-.38).r;
  float under=texture(imprint,uv-vec2(.002,.009),1.96).r;
  if(letter+under<.004) discard;
  float beam=pow(.5+.5*cos(9.8*uv.x+3.8*uv.y-.62*time),4.);
  vec3 ink=mix(vec3(.934,.956,.993),vec3(1.),.42+.42*beam+hover*.11);
  ink=mix(ink,vec3(1.),(1.-title)*.52);
  result=vec4(ink*letter*alpha,alpha*(letter+.72*(1.-letter)*under));
}
