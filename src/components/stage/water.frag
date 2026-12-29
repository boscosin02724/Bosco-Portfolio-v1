uniform sampler2D reflection;
uniform sampler2D grain;
uniform float opening;
uniform float gallery;
in vec2 uv;
out vec4 result;

float noiseAt(vec2 p){
  return texture(grain,p/256.).r-.5;
}
float ring(vec2 q,float seed){
  float age=fract(time*.29+seed);
  float offset=(length(q)-age*.115)*315.;
  return (exp(-offset*offset)-.6*exp(-squared(offset+1.6)))*
    smoothstep(0.,.12,age)*(1.-smoothstep(.17,.8,age));
}
void main(){
  // Intersect the view ray with the same sloping riverbed as the grass.
  float cam=approach(gallery);
  float slope=.556-uv.y-.089-eye.y;
  if(slope<.025) discard;
  float z=(.414+.089*cam-.041*cos(2.1*cam)-eye.y)/slope;
  float depth=z+cam;
  float x=((uv.x-.5)*aspect+eye.x)*z-eye.x+.15*sin(.85*cam);
  float edge=shore(x,depth);
  if(edge>.036 || depth>8.) discard;
  float nearBank=1.-smoothstep(.82,2.2,depth);
  float cover=(1.-smoothstep(-.025,.036,edge))*(1.-smoothstep(5.,8.,depth));
  cover*=smoothstep(.015,.77,opening)*(1.-smoothstep(.129,.34,gallery));
  vec2 p=vec2(x,depth);
  float swell=noiseAt(p*vec2(7.,36.)+vec2(.25,-.52)*time);
  float chop=noiseAt(p*vec2(35.,164.)+vec2(.44,.88)*time+swell);
  float silk=noiseAt(p*vec2(63.,340.)-time*.68);
  float wave=.64*swell+.31*chop+.15*silk;
  float drops=ring(p-vec2(-.21,1.19),.18)+ring(p-vec2(.27,1.04),.47)
             +ring(p-vec2(.067,1.36),.69)+ring(p-vec2(-.046,.92),.94);
  vec2 ray=vec2(uv.x,.5+1.87*(.142-uv.y));
  ray+=vec2(.035*wave/aspect,.115*wave+.023*drops);
  // Streak the reflected panes vertically, keeping fine lateral ripples.
  vec3 light=vec3(0.);
  for(int i=-5;i<=5;i++){
    float u=float(i)/6.;
    vec2 tap=ray+vec2(.009*sin(float(i)*2.4)/aspect,u*(.124+.115*nearBank));
    light+=texture(reflection,tap).rgb*(1.-abs(u))/6.;
  }
  vec3 color=vec3(.023,.046,.086)+vec3(.064,.101,.176)*(.57+wave);
  color+=light*vec3(.36,.41,.53)*(.85+.48*wave)*(1.-smoothstep(.07,.22,gallery));
  color+=vec3(.048,.065,.096)*drops;
  color*=.59+.41*smoothstep(.0,.11,-edge);
  result=vec4(color*cover,cover);
}
