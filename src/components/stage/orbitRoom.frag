in vec2 uv;
uniform sampler2D atlas;
uniform float mapped;
out vec4 color;
void main(){
  vec2 ray=uv-.5;
  float side=sign(ray.y);
  float distanceToCentre=3.38+7.*(1.-travel);
  // Intersect the viewing ray with the two decks. The reference is
  // projected from the resting camera, so the floor and ceiling recede
  // independently during flight, with a continuous surface between lanes.
  float depth=(1.05+side*eye.y)/max(abs(ray.y),.001);
  vec2 plane=vec2(ray.x*depth-eye.x,depth-distanceToCentre);
  float r=length(plane);
  float a=atan(plane.y,plane.x);
  float lane=r*2.65;
  float bands=.5+.5*cos(TAU*lane);
  float haze=exp(-r*.44);
  vec3 blue=vec3(.42,.60,1.);
  vec3 room=vec3(.004,.009,.023)+blue*haze*(.06+.075*bands);
  float core=exp(-r*r*2.8)*(.7-.3*side);
  room+=core*blue*.42;
  vec2 samplePlane=turn(.022*side*sin(time*.23+r*.7))*plane;
  float originalZ=max(.01,3.38+samplePlane.y);
  vec2 coord=vec2(samplePlane.x,-side*1.05)/originalZ;
  vec2 border=1.-smoothstep(vec2(.42),vec2(.5),abs(coord));
  vec3 surface=texture(atlas,coord+.5).rgb;
  float coverage=border.x*border.y*mapped;
  room=mix(room,surface,coverage);
  // Soft illumination travelling along the uninterrupted circular bands.
  float sweep=.5+.5*sin(a*3.-side*time*.28-r*2.);
  room+=blue*haze*bands*(.042+.067*sweep);
  room+=blue*exp(-dot(ray,ray)*8.)*.014;
  float vignette=1.-.55*smoothstep(.37,.72,length(ray));
  color=vec4(room*vignette,1.);
}
