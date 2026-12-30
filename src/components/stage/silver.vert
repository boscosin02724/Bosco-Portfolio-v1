// A convex icosahedron. Generate its twenty triangular facets directly
// from two staggered pentagons and the two poles.
uniform vec4 stone; // horizontal anchor, depth, radius, orientation
uniform float gallery;
out vec3 corner;
out vec3 position;
out vec3 radial;
out float heightOnStone;
vec3 ring(int i, float side){
  float a=TAU*(float(i)+(side<0. ? .5 : 0.))/5.;
  return vec3(2.*cos(a),side,2.*sin(a))/sqrt(5.);
}
void main(){
  int face=gl_VertexID/3, i=face%5, v=gl_VertexID%3;
  vec3 a=ring(i,1.), b=ring(i+1,1.), c=ring(i,-1.), d=ring(i+1,-1.);
  vec3 pole=vec3(0.,1.,0.);
  mat3 tri=face<5 ? mat3(pole,a,b) : face<10 ? mat3(a,c,b)
    : face<15 ? mat3(c,d,b) : mat3(-pole,d,c);
  corner=vec3(0.); corner[v]=1.;
  vec3 p=tri[v];
  p.xy=turn(.37+stone.w*.38)*p.xy;
  p.yz=turn(stone.w)*p.yz;
  p.xz=turn(1.7*stone.w)*p.xz;
  radial=p;
  heightOnStone=p.y;
  float z=stone.y;
  float x=(clamp(stone.x,.098-.024*aspect,.902+.024*aspect)-.5)*aspect*z;
  float r=stone.z*min(1.,aspect*1.23);
  float y=groundHeight(x,z)+r*.77+.006;
  position=vec3(x-.063*sin(advanceLake(gallery)*2.17),y+descent(gallery),z-advanceLake(gallery))+r*p;
  gl_Position=project(position);
}
