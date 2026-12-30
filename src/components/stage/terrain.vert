uniform float gallery;
out vec2 atlas;
void main(){
  // One strip per row. The lake, banks and slopes share every seam.
  atlas=vec2(float(gl_VertexID/2)/256.,.50+float(gl_InstanceID+gl_VertexID%2)*.005);
  gl_Position=project(flyThrough(terrainPoint(atlas),gallery));
}
