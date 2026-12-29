in vec3 world;
in vec3 surface;
in vec3 unit;
flat in vec4 tile;
flat in vec4 neighbours;
flat in float emphasis;
out vec4 result;
float trace(vec2 p) {
  vec2 d=abs(fract(p+.5)-.5)/max(fwidth(p),vec2(.0001));
  return 1.-smoothstep(.1,.87,min(d.x,d.y));
}
void main() {
  vec3 n=normalize(surface);
  vec3 view=normalize(vec3(eye,0.)-world);
  vec3 lamp=normalize(vec3(-.5,.81,-.51));
  vec3 mirror=reflect(-view,n);
  float facing=clamp(dot(n,view),0.,1.);
  float gloss=pow(1.-facing,3.);
  float diffuse=.54+.46*max(0.,dot(n,lamp));
  float front=tile.y>.5 ? n.y : -n.z;
  vec4 margin=max(vec4(0.),1.+vec4(unit.xy,-unit.xy).xzyw);
  vec4 depth=clamp((neighbours+.027)*6.9,0.,1.);
  vec4 shadow=depth*exp(-margin*(vec4(7.,9.,11.,5.)-3.*depth));
  float contact=dot(shadow,vec4(.41,.22,.31,.46));
  float seam=dot(exp(-margin*32.),vec4(.12));
  float occlusion=clamp(contact+seam+.11*(1.-front),0.,.72);
  float ramp=clamp(.5+.26*unit.y-.29*unit.x,0.,1.);
  float wash=.5+.5*sin(1.9*world.x-2.45*world.y+1.7*world.z+.31*time);
  float tone=.78+.12*tile.w+.075*ramp+.19*(tile.z-.12)+.048*wash;
  float floorTint=tile.y*(.086+.055*sin(world.z*6.3+world.x*2.7));
  vec3 base=mix(vec3(.86,.90,.98),vec3(1.,.998,.99),.52+.47*tile.x);
  vec3 c=base*tone*(diffuse+.115-floorTint);
  c*=1.-.82*occlusion;
  // Cool shadow bounce at the seam, pearl clear coat at grazing angles.
  vec3 blue=vec3(.32,.55,.99);
  float side=1.-max(0.,front);
  float light=pow(max(0.,dot(mirror,normalize(vec3(-.66,.6,-.5)))),9.);
  float strip=pow(max(0.,1.-abs(mirror.y-.48+.11*mirror.x)),14.);
  float fresnel=.07*gloss+.18*light+.27*strip;
  c=mix(c,blue,clamp((side+.34*contact)*(.12+.38*emphasis),0.,.74));
  c+=vec3(1.,1.,1.03)*fresnel;
  c+=blue*(.06+.12*emphasis)*pow(.5+.5*cos(5.1*mirror.x+1.7*world.y+.21*time),9.)*side;
  // Fine calibration etching follows the physical faces of the lower slabs.
  vec2 p=mix(unit.xy,vec2(unit.x,unit.z),step(.8,abs(n.y))*(1.-tile.y));
  if(abs(n.x)>.8) p=unit.zy;
  float grid=trace(p*6.);
  float inset=1.-smoothstep(.003,.015,abs(max(abs(p.x),abs(p.y))-.79));
  vec2 cell=fract(6.*p)-.5;
  float dotMark=1.-smoothstep(.036,.108,length(cell));
  float lines=tile.y>.5 ? .17*grid+.35*dotMark : (tile.x>.73 ? .053*grid+.17*dotMark : .0);
  c*=1.-lines-.135*inset*step(.86,tile.w);
  float glow=pow(.5+.5*sin(.57*time+world.x*3.7+3.1*world.z-1.43*world.y),3.);
  float reveal=glow*(.14+.47*tile.y)+.5*emphasis;
  float foot=clamp((unit.z+1.)*3.,0.,1.);
  vec3 lightwell=vec3(.07,.38,.986)+vec3(.15,.22,.035)*glow;
  c=mix(c,lightwell,clamp(reveal*(side*foot+.71*contact),0.,.81));
  c+=vec3(.11,.29,.45)*glow*(1.-foot)*seam;
  c+=emphasis*vec3(.042,.085,.134)*(.39+.61*max(0.,front));
  c+=.013*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
  result=vec4(c,1.);
}
