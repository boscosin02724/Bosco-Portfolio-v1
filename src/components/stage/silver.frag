uniform float opening;
in vec3 corner;
in vec3 position;
in vec3 radial;
in float heightOnStone;
out vec4 result;
void main(){
  // Only the outward faces contribute, even on the colour-only lake pass.
  vec3 n=normalize(cross(dFdx(position),dFdy(position)));
  if(dot(n,radial)<0.) n=-n;
  vec3 view=normalize(-position);
  vec3 dist=corner/max(fwidth(corner),vec3(.0001));
  if(dot(n,view)<=0.) discard;
  float edge=min(corner.x,min(corner.y,corner.z));
  float px=min(dist.x,min(dist.y,dist.z));
  float bevel=1.-smoothstep(.0,.14,edge);
  vec3 normal=normalize(mix(n,normalize(radial),.42*bevel+.06));
  vec3 ray=reflect(-view,normal);
  vec2 uv=vec2(.5+.46*ray.x,.52-.44*ray.y);
  vec3 env=textureLod(landscapeMap,uv,3.).rgb;
  vec3 silver=mix(vec3(.12,.18,.19),vec3(.6,.72,.85),.5+.5*ray.y);
  vec3 color=silver*.73+env*.53;
  float band=ray.y+.31*ray.x+.04*sin(time*.55);
  color+=vec3(.7,.77,.82)*exp(-squared((band-.21)*5.));
  color+=vec3(.95,.76,.52)*exp(-squared((band+.4)*9.))*.7;
  color+=vec3(.077,.067,.064)*cos(vec3(.1,2.,4.)+band*9.+bevel*5.);
  color*=1.-.49*exp(-squared((edge-.105)*33.));
  color=mix(color,vec3(.82,.91,1.)+.19*ray.x,1.-smoothstep(.12,1.16,px));
  color*=.38+.62*smoothstep(-.76,.38,heightOnStone);
  float alpha=smoothstep(.045,.79,opening)*smoothstep(.2,.56,position.z);
  result=vec4(color*alpha,alpha);
}
