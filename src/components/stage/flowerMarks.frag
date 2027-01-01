uniform sampler2D marks;
flat in vec2 tile;
flat in vec4 ink;
out vec4 result;
void main(){
  result=ink*texture(marks,(tile+gl_PointCoord)*.25).a;
}
