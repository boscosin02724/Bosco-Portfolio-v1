layout(location=0) in vec3 anchor;
layout(location=1) in vec3 seed;
uniform float gallery;
out vec2 face;
flat out vec4 glow;
const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));

void main(){
  bool rod=abs(anchor.z)>1.5;
  vec3 root=vec3(anchor.xy,sign(anchor.z)*sectionDepth);
  float band=.5+.5*cos(11.*root.x+5.*root.y+.6);
  float strength=habitats(gallery,root).z;
  float mask=band*.33+abs(root.x+.05)*.83+.26*seed.x+.31*smoothstep(.07,.36,root.x);
  float phase=smoothstep(.21,.84,strength)*smoothstep(.43,.84,mask);
  if(rod) phase=smoothstep(.06,.97,strength);
  if(phase<.004){gl_Position=vec4(2.,2.,0.,1.);return;}
  face=corners[gl_VertexID%6];
  int wall=gl_VertexID/6;
  vec3 v=vec3(2.*face-1.,wall%2==0?-1.:1.);
  vec3 normal=vec3(0.,0.,v.z);
  if(wall>3){v=v.zyx;normal=normal.zyx;}
  else if(wall>1){v=v.xzy;normal=normal.xzy;}
  if(rod){
    vec3 bar=v*vec3(.00224,seed.y*.49,.006+.014*seed.x);
    bar.y+=.021*phase*pow(seed.x,3.);
    bar.x-=.373*bar.y;
    bar.z+=sign(anchor.z)*(.004+.012*seed.z);
    vec3 q=root+bar*vec3(1.,1.,phase);
    vec3 n=orient(normal);
    float shine=.117+.74*seed.x+.32*n.x+.117*n.z;
    glow=vec4(mix(vec3(.57,.76,1.),vec3(1.,.88,.81),seed.z)*shine,-phase);
    gl_Position=onFilm(sculpture(q));
    return;
  }
  float size=.009*phase*(.48+.62*seed.z);
  float loose=(1.-phase)*.45+.63*pow(seed.x,14.);
  float twist=loose*(time*.74+11.*seed.z);
  v.xy=turn(twist)*v.xy;
  normal.xy=turn(twist)*normal.xy;
  vec3 p=root+v*size;
  p.z+=anchor.z*phase*(.003+.027*seed.y+.077*loose);
  p.xy+=loose*phase*(seed.yz-.5)*.18;
  vec3 n=orient(normal);
  float light=.31+.26*n.x-.28*n.y-.13*n.z;
  glow=vec4(vec3(.72+.21*seed.z,.76+.18*seed.x,.96)*light,phase);
  gl_Position=onFilm(sculpture(p));
}
