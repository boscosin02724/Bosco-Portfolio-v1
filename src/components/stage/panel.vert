// A continuous 4:3 print with a square, polished glass edge.
uniform vec3 center;
uniform vec3 right;
uniform vec3 up;
uniform float floorY;
uniform float printHeight;
uniform int halo;
flat out int pass;
out vec2 uv;
out float lip;
out vec3 surfaceNormal;
out vec3 point;

const int STEPS = 2;
const int PERIMETER = 4 * STEPS;
const ivec2 corners[6] = ivec2[6](ivec2(0,0),ivec2(1,0),ivec2(1,1),ivec2(0,0),ivec2(1,1),ivec2(0,1));
const float bevel[6] = float[6](0.,0.,.56,1.,1.,.39);
const float depth[6] = float[6](0.,0.,.06,.35,.79,1.);
const float angle[6] = float[6](0.,0.,.64,1.37,1.83,2.68);

void main() {
  pass = halo == 1 ? 2 : gl_InstanceID;
  ivec2 pair = corners[gl_VertexID % 6];
  int index = (gl_VertexID / 6 + pair.x) % PERIMETER;
  int band = gl_VertexID / (PERIMETER * 6) + pair.y;
  float corner = float(index / STEPS);
  float theta = (corner + float(index % STEPS)/float(STEPS-1))*PI*.5;
  vec2 normal = vec2(cos(theta),sin(theta));
  vec2 signXY = sign(vec2(cos((corner+.5)*PI*.5),sin((corner+.5)*PI*.5)));
  vec2 shape = vec2(width,printHeight);
  float outset = pass==2 ? .107 : .0082*bevel[band];
  vec2 perimeter = signXY*(shape*.5+width*outset);
  vec2 local = band==0 ? vec2(0) : perimeter;
  uv = .5 + (local/shape)*vec2(1,-1);
  lip = band==0 ? -1. : bevel[band]+depth[band];
  vec3 axisZ = cross(right,up);
  float thick = pass==2 ? .011 : .021*depth[band];
  point = center + right*local.x + up*local.y + axisZ*width*thick;
  surfaceNormal = (right*normal.x+up*normal.y)*sin(angle[band]) - axisZ*cos(angle[band]);
  if(pass==1) point.y=2.*floorY-point.y;
  gl_Position = project(point);
}
