// One face, four curved bevel bands and a return down the side.
layout(location=0) in vec3 center;
layout(location=1) in vec3 extent;
layout(location=2) in vec4 info;
layout(location=3) in vec4 adjacent;
uniform vec2 pointer;
uniform float presence;
uniform float impulse;
uniform float dissolve;
out vec3 world;
out vec3 surface;
out vec3 unit;
flat out vec4 tile;
flat out vec4 neighbours;
flat out float emphasis;
const ivec2 corners[6]=ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),ivec2(0,0),ivec2(1,1),ivec2(0,1));
vec3 orient(vec3 p) {
  return info.y>.5 ? vec3(p.x,-p.z,p.y) : p;
}
void main() {
  ivec2 pair=corners[gl_VertexID%6];
  int i=(gl_VertexID/6+pair.x)%32;
  int ring=gl_VertexID/192+pair.y;
  float quadrant=float(i/8);
  float theta=(quadrant+float(i%8)/7.)*.5*PI;
  vec2 radial=vec2(cos(theta),sin(theta));
  vec2 side=sign(vec2(cos((quadrant+.5)*PI*.5),sin((quadrant+.5)*PI*.5)));
  float radius=extent.x*(.25+.13*info.w);
  float bevel=extent.x*mix(.095,.157,info.y);
  float bend=clamp(float(ring-1)*.25,0.,1.)*PI*.5;
  vec2 outline=side*(extent.xy-radius)+radial*(radius-bevel+bevel*sin(bend));
  vec3 local=vec3(ring==0 ? vec2(0.) : outline,-extent.z+bevel*(1.-cos(bend)));
  if(ring==6) local.z=extent.z;
  vec3 n=vec3(radial*sin(bend),-cos(bend));
  vec3 face=center+orient(vec3(0.,0.,-extent.z));
  vec2 point=(face.xy+eye*(1.-face.z))/face.z;
  float hand=presence*exp(-dot(point-pointer,point-pointer)*28.);
  float wave=.48*sin(center.x*3.21+time*.65+phase+center.z*2.2)+
    .52*sin(2.1*center.y-2.4*center.x-time*.41+info.x*2.8);
  float lift=(.044+.041*info.y)*wave+hand*(.107+.029*impulse);
  lift+=.034*sin(travel*PI)*sin(5.*center.x+info.y);
  world=center+orient(local-vec3(0.,0.,lift));
  // The camera glides across the acoustic relief as the print settles.
  world.z+=.065*dissolve+.031*sin(time*.29);
  world.xz=turn(-.018*speed)*(world.xz-vec2(0.,2.3))+vec2(0.,2.3);
  surface=orient(n);
  unit=local/extent;
  tile=info;
  neighbours=adjacent-lift;
  emphasis=hand;
  gl_Position=project(world);
}
