// An open seam carries two walls until its neighbouring cut meets it.
uniform vec4 outside;
out vec3 model;
out vec3 viewPoint;
out vec2 tile;
flat out int wall;
flat out float joined;
const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
const vec2 ring[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,1));

void main(){
  int side=gl_VertexID/6;
  vec2 uv=corners[gl_VertexID%6];
  wall=side-2;
  joined=smoothstep(.102,.133,gallery);
  tile=uv;
  float face=side==0?-1.:1.;
  if(wall>=0){
    if(outside[wall]<.5 && joined>=1.) {
      gl_Position=vec4(2.,2.,0.,1.); return;
    }
    tile=mix(ring[wall],ring[(wall+1)%4],uv.x);
    face=2.*uv.y-1.;
  }
  model=vec3(localCut(tile),face*sectionDepth);
  vec3 p=paneAt(tile,face);
  viewPoint=vec3(p.xy*vec2(aspect,1.),p.z/.62);
  gl_Position=onFilm(p);
}
