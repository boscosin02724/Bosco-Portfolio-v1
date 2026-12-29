// The same fronts of growth run across the base material and its relief.
vec4 habitats(float t,vec3 p) {
  float wave=.022*p.x-.015*p.y+.004*sin(12.*p.x+7.*p.y+5.*p.z);
  float q=t-wave;
  float green=smoothstep(.154,.195,q);
  float water=smoothstep(.222,.27,q);
  float prism=smoothstep(.29,.335,q);
  float blossom=smoothstep(.39,.441,q);
  float clear=smoothstep(.469,.51,q);
  return vec4(green-water,water-prism,prism-blossom,blossom-clear);
}
float mossPatch(vec3 p) {
  return .54-.56*p.y+.25*sin(p.x*8.+p.z*16.)+.19*sin(p.y*14.+p.x*4.)+.12*cos(21.*p.x-13.*p.y);
}
float iceLine(vec3 p) {
  return .045+p.x+.053*sin(14.*p.y+.92)+.09*p.z;
}
float gardenPatch(vec3 p) {
  return .56+.57*p.y+.25*sin(11.*p.x+4.*p.y)+.12*cos(21.*p.y+41.*p.z);
}
