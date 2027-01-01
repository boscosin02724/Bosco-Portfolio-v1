// An open seam carries two walls until its neighbouring cut meets it.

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
  if(side>=6){
    vec4 edge=contour[side-6];
    // Grow the engraved walls from the front face as the pane seams recede.
    float thickness=smoothstep(.118,.133,gallery);
    model=vec3(mix(edge.xy,edge.zw,uv.x),(2.*uv.y*thickness-1.)*sectionDepth);
    vec3 p=sculpture(model);
    viewPoint=vec3(p.xy*vec2(aspect,1.),p.z/.62);
    gl_Position=onFilm(p);
    return;
  }
  if(wall>=0){
    if(gallery>=.133) {
      gl_Position=vec4(2.,2.,0.,1.); return;
    }
    tile=mix(ring[wall],ring[(wall+1)%4],uv.x);
    face=2.*uv.y*(1.-smoothstep(.118,.133,gallery))-1.;
  }
  model=vec3(localCut(tile),face*sectionDepth);
  vec3 p=paneAt(tile,face);
  viewPoint=vec3(p.xy*vec2(aspect,1.),p.z/.62);
  gl_Position=onFilm(p);
}
