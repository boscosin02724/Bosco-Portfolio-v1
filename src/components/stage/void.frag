in vec2 uv;
uniform vec2 pointer;
uniform float presence;
uniform sampler2D field;
uniform float blue;
out vec4 result;

float blob(vec2 p, vec2 scale) {
  return exp(-dot(p*scale,p*scale));
}
void main() {
  vec2 p=vec2(uv.x-.5,uv.y-1.+axis);
  float y=1.-uv.y;
  float water=max(y-seam,0.);
  vec2 coord=uv+vec2(0.,water*1.93);
  vec4 layer=texture(field,coord);
  vec2 q=p+eye*.33;
  float haze=blob(q-vec2(-.32,.18),vec2(3.9,6.));
  float veil=blob(q-vec2(.34,.12),vec2(4.4,4.1));
  float center=blob(q,vec2(4.,3.6));
  vec3 air=fill*(.056*veil+.045*haze+.013)+key*(.017*haze+.011*center);
  air+=mix(key,fill,.5)*.029*presence*blob(p*vec2(aspect,1.)-pointer,vec2(8.));
  float reflection=1.-.52*smoothstep(-.03,.08,y-seam);
  float shade=1.-.62*center;
  shade*=1.-.18*smoothstep(.37,.49,abs(p.x));
  vec3 scene=pow(layer.rgb,vec3(1.06));
  if(blue>0.) {
    vec3 nebula=vec3(.144,.092,.184)*blob(q-vec2(.34,.096),vec2(5.,3.));
    nebula+=vec3(.039,.063,.16)*blob(q-vec2(-.36,.07),vec2(6.,5.));
    air+=blue*nebula*(1.-.69*layer.a);
  }
  result=vec4(vec3(.006,.009,.016)+air+scene*shade*reflection,0.);
}
