layout(location=0) in vec3 anchor;
layout(location=1) in vec3 normal;
uniform float gallery;
out vec3 pigment;
out vec3 position;
flat out float mineral;

const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
const float phi=1.61803398875;
const vec3 points[12]=vec3[](
  vec3(-1.,phi,0.),vec3(1.,phi,0.),vec3(-1.,-phi,0.),vec3(1.,-phi,0.),
  vec3(0.,-1.,phi),vec3(0.,1.,phi),vec3(0.,-1.,-phi),vec3(0.,1.,-phi),
  vec3(phi,0.,-1.),vec3(phi,0.,1.),vec3(-phi,0.,-1.),vec3(-phi,0.,1.)
);
const ivec3 faces[20]=ivec3[](
  ivec3(0,11,5),ivec3(0,5,1),ivec3(0,1,7),ivec3(0,7,10),ivec3(0,10,11),
  ivec3(1,5,9),ivec3(5,11,4),ivec3(11,10,2),ivec3(10,7,6),ivec3(7,1,8),
  ivec3(3,9,4),ivec3(3,4,2),ivec3(3,2,6),ivec3(3,6,8),ivec3(3,8,9),
  ivec3(4,9,5),ivec3(2,4,11),ivec3(6,2,10),ivec3(8,6,7),ivec3(9,8,1)
);
void main(){
  float id=float(gl_InstanceID);
  float a=hash(id+.951),b=hash(id+21.24),c=hash(id+273.91);
  vec3 root=anchor*vec3(1.,1.,sectionDepth);
  vec4 weights=habitats(gallery,root);
  int i=gl_VertexID;
  if(i<60){
    // Uneven basalt grows out of the actual end faces, breaking the
    // silhouette. Each shared corner gets the same radial displacement.
    float rock=weights.y*(1.-smoothstep(-.24,-.08,iceLine(root)));
    float outcrop=weights.w*smoothstep(.62,.85,gardenPatch(root));
    float emergence=smoothstep(.022,.87,rock+outcrop);
    if(emergence<.012 || b<.24){gl_Position=vec4(2.,2.,0.,1.);return;}
    int corner=faces[i/3][i%3];
    vec3 dir=normalize(points[corner]);
    dir.xy=turn(TAU*c)*dir.xy;
    dir.yz=turn(5.*a)*dir.yz;
    float radius=(.008+.048*pow(a,2.3))*(.64+.5*hash(id*17.+float(corner)))*emergence;
    position=root+dir*radius*vec3(1.18,.78,1.)-normal*radius*.34;
    pigment=mix(vec3(.183,.181,.219),vec3(.49,.283,.245),outcrop)*(.58+.72*b);
    mineral=1.;
  }else{
    i-=60;
    float moor=weights.x*smoothstep(.47,.74,mossPatch(root));
    float violet=weights.y*exp(-squared((iceLine(root)+.115)*9.7));
    float rose=weights.w*smoothstep(.42,.79,gardenPatch(root));
    float bloom=moor+violet+rose;
    float grow=smoothstep(.06+.36*b,.59+.41*b,bloom);
    if(grow<.006 || c<.78){gl_Position=vec4(2.,2.,0.,1.);return;}
    float botanical=(violet+rose)/bloom;
    float scale=grow*(.58+.73*a)*(.5+.61*botanical);
    float tilt=TAU*c+38.*b;
    vec3 tangent=abs(normal.z)>.2?vec3(1.,0.,0.):vec3(-normal.y,normal.x,0.);
    vec3 across=cross(tangent,normal);
    vec3 side=cos(tilt)*tangent+sin(tilt)*across;
    vec3 face=cross(normal,side);
    vec3 stem=normalize(normal+side*(b-.5)-vec3(.1,.69,.0));
    vec3 bend=side*(.012+.007*sin(time*1.16+14.*a));
    vec2 uv=corners[i%6];
    vec3 offset;
    vec3 leaf=mix(vec3(.31,.53,.075),vec3(.16,.077,.216),botanical);
    leaf=mix(leaf,vec3(.42,.24,.404),rose*.76);
    if(i<18){
      float t=(float(i/6)+uv.y)/3.;
      offset=stem*t*.108+bend*t*t+face*(uv.x-.5)*.0024;
      pigment=leaf;
    }else{
      int blade=(i-18)/12;
      float t=(float(((i-18)/6)%2)+uv.y)/2.;
      bool petal=blade>2;
      float at=petal?1.:.45+.162*float(blade);
      float angle=tilt+float(blade)*(petal?TAU/5.:2.86);
      vec3 aim=cos(angle)*side+sin(angle)*face;
      vec3 crosswise=normalize(cross(stem,aim));
      float span=petal?.012+.008*b:.044;
      float breadth=petal?.013:.018;
      offset=stem*.108*at+bend*at*at;
      offset+=span*(aim*t+stem*t*(petal?.24+.47*t:.88));
      offset+=crosswise*breadth*(uv.x-.5)*(1.-abs(2.*t-1.)*(petal?.64:.9));
      vec3 floret=mix(vec3(1.,.89,.71),vec3(.67,.61,1.),botanical);
      floret=mix(floret,vec3(1.04,.677,.832),rose*a);
      pigment=petal ? mix(vec3(.93,.64,.26),floret,.26+.74*t) : leaf*(.74+.88*t);
    }
    position=root+offset*scale;
    mineral=0.;
  }
  gl_Position=onFilm(sculpture(position));
}
