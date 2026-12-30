// Three profiles in the same world as the grass. Each strut is built
// from a series of concentric triangular rings, including its inside wall.
uniform vec4 stone;
uniform int kind; // -1 contact shadow, 0 orb, 1 open frame, 2 geodesic
uniform float gallery;
out vec3 local;
out vec3 position;
out float profile;
flat out int band;
flat out vec3 normal;

vec3 ring(int i,float side){
  float a=TAU*(float(i%5)+(side<0. ? .5 : 0.))/5.;
  return vec3(2.*cos(a),side,2.*sin(a))/sqrt(5.);
}
mat3 facet(int face){
  int i=face%5;
  vec3 a=ring(i,1.), b=ring(i+1,1.), c=ring(i,-1.), d=ring(i+1,-1.);
  vec3 pole=vec3(0.,1.,0.);
  return face<5 ? mat3(pole,a,b) : face<10 ? mat3(a,c,b)
    : face<15 ? mat3(c,d,b) : mat3(-pole,d,c);
}
mat3 subdivide(int face){
  mat3 t=facet(face/4);
  vec3 a=normalize(t[0]+t[1]),b=normalize(t[1]+t[2]),c=normalize(t[2]+t[0]);
  int i=face%4;
  return i==0 ? mat3(t[0],a,c) : i==1 ? mat3(t[1],b,a)
    : i==2 ? mat3(t[2],c,b) : mat3(a,b,c);
}
vec3 orient(vec3 p){
  p.xy=turn(stone.w*.23)*p.xy;
  p.yz=turn(stone.w)*p.yz;
  p.xz=turn(1.7*stone.w)*p.xz;
  return p;
}
// Inset towards the centroid, offset along the outward face normal.
// The last two rings on the open frame fold back into the cavity.
const vec2 frame[7]=vec2[7](vec2(0),vec2(.067,.017),vec2(.147,.008),
  vec2(.187,-.008),vec2(.204,-.060),vec2(.172,-.086),vec2(0.,-.108));
const vec2 gem[7]=vec2[7](vec2(0),vec2(.038,.006),vec2(.079,.002),
  vec2(.097,-.006),vec2(.144,-.012),vec2(.186,-.010),vec2(1.,-.043));
vec3 mould(vec3 p,vec3 center,vec3 n,int i){
  vec2 m=kind==1 ? frame[i] : gem[i];
  return mix(p,center,m.x)+n*m.y;
}
void main(){
  int id=gl_VertexID;
  int v=id%6;
  float u=float(v==1 || v==4 || v==5);
  int j=int(v==2 || v==3 || v==5);
  vec3 centerPoint=terrainPoint(stone.xy);
  centerPoint*=.958;
  float r=stone.z*centerPoint.z;
  vec3 base=flyThrough(centerPoint,gallery);
  normal=vec3(0.); band=0; profile=0.;
  if(kind<0){
    local=vec3((vec2(u,float(j))-.5)*2.,0.);
    position=base+vec3(local.x*2.,-.62+.44*local.y,-.45)*r;
  }else{
    if(kind==0){
      float a=TAU*(float((id/6)%40)+u)/40.;
      float b=PI*((float(id/240)+float(j))/24.-.5);
      local=vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a));
    }else{
      int face=id/108;
      int side=(id/36)%3;
      band=(id/6)%6;
      mat3 t=kind==1 ? facet(face) : subdivide(face);
      vec3 a=t[side],b=t[(side+1)%3],c=t[(side+2)%3];
      vec3 center=(a+b+c)/3.;
      vec3 n=normalize(cross(b-a,c-a));
      n*=sign(dot(n,center));
      vec3 l=mould(a,center,n,band),h=mould(b,center,n,band);
      vec3 inner=mould(a,center,n,band+1);
      normal=orient(normalize(cross(h-l,inner-l)));
      local=orient(mould(mix(a,b,u),center,n,band+j));
      profile=float(j);
    }
    position=base+r*local;
  }
  gl_Position=project(position);
}
