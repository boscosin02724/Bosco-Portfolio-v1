in vec3 pigment;
in vec3 position;
flat in float mineral;
uniform sampler2D grain;
out vec4 result;
void main(){
  vec3 n=orient(normalize(cross(dFdx(position),dFdy(position))));
  float sun=abs(dot(n,normalize(vec3(.39,.69,.61))));
  vec3 color=pigment*(.5+.62*sun);
  if(mineral>.5){
    vec2 q=position.xy+position.z*vec2(.7,.42);
    float rough=texture(grain,q*2.62).r;
    float layer=texture(grain,q*vec2(.3,1.18)).r;
    float vein=sin(153.*q.x+226.*q.y+2.1*layer+rough);
    float grainLight=.27+rough*.72+layer*.44;
    color*=grainLight*(.4+.7*sun);
    color+=vec3(.32,.31,.41)*(.36*pow(abs(vein),14.)+.29*pow(rough,6.)+.6*pow(sun,24.));
  }
  result=vec4(color,1.);
}
