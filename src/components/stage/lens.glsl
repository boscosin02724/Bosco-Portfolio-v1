// A sheet and its departing grains follow the same optical path.
uniform vec4 windowRect;
uniform vec2 drift;
uniform float depth;
uniform float opening;
uniform float gallery;
uniform float loadFraction;
uniform float backing;
uniform float plate;

float develop() {
  return smoothstep(.03+.16*depth,.83+.17*depth,opening);
}
float withdraw() {
  float lag=.035*(1.-depth) + .032*windowRect.x;
  return smoothstep(lag,.233+lag,gallery);
}
vec3 lensPoint(vec2 local) {
  vec2 middle=windowRect.xy+.5*windowRect.zw;
  vec2 d=windowRect.zw*(local-.5);
  if (backing>.5) return vec3(local-.5,1.);
  float a=develop(), b=withdraw();
  float yaw=(1.-a)*(.96*middle.x-.48) + drift.x*.022 + b*(middle.x-.5)*1.83;
  float tilt=.34*(1.-a)-.54*b-drift.y*.018;
  vec2 pos=d*vec2(cos(yaw),cos(tilt))*vec2(.36+.64*a,.015+.985*a);
  vec2 pivot=mix(vec2(.5,.552),middle,a)-.5;
  pivot+=drift*vec2(.013,.012)*(.2+depth)*a;
  pivot+=vec2(.003,.004)*depth*a*vec2(sin(.29*time+1.3*plate),cos(.24*time+2.1*plate));
  float z=1.+dot(pivot+pos,drift*vec2(.008,.006))
          +dot(d,vec2(aspect*sin(yaw),sin(tilt)))*.52;
  vec2 joint=pivot+pos;
  joint*=1.+b*(.42+.56*depth);
  joint.y-=b*(.32+.58*depth);
  joint.x+=b*(middle.x-.5)*.51;
  return vec3(joint,max(.5,z));
}
