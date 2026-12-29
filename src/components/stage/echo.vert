// Every grain belongs to one stable position in the playing film.
uniform sampler2D preceding;
uniform vec2 pixel;
float brightness(vec3 value){return dot(value,vec3(.23,.693,.077));}
void main(){
  uint id=uint(gl_VertexID)*13u;
  float a=randomAt(id), b=randomAt(id+1u), h=randomAt(id+2u);
  float k=randomAt(id+3u), r=randomAt(id+4u), s=randomAt(id+5u);
  float j=randomAt(id+6u), t=randomAt(id+7u);
  float coarse=pow(k,7.);
  float sparkle=pow(t,12.);
  float portrait=1.-smoothstep(.55,1.18,aspect);
  vec2 pos=vec2(a,b);
  vec2 source=sourceUV(pos);
  vec2 stepUV=pixel*3.7;
  vec3 ink=textureLod(film,source,0.).rgb;
  vec3 past=textureLod(preceding,source,0.).rgb;
  float l=brightness(ink);
  vec2 grad=vec2(brightness(textureLod(film,source+vec2(stepUV.x,0.),0.).rgb),
                 brightness(textureLod(film,source+vec2(0.,stepUV.y),0.).rgb))-l;
  float edge=smoothstep(.024,.35,length(grad));
  float motion=smoothstep(.027,.38,length(ink-past))*(.24+.76*edge);
  float groove=sin(6.1*a+1.6*b+time*.18);
  float close=pow(s,5.);
  float travel=smoothstep(.002,.515,gallery);
  float enter=smoothstep(.045,.819,opening);
  float energy=enter*(1.-smoothstep(.265,.513,gallery));
  float relief=1.96-.71*l-.29*edge;
  float z=relief+.91*(h-.5)-.22*close+.135*groove;
  vec2 dir=vec2(cos(6.283*j),sin(6.283*j));
  vec2 plane=(pos-vec2(.5,axis))*vec2(aspect,-1.);
  float spread=.0018+coarse*(.073+.106*motion)+.033*close;
  plane+=dir*spread*(.87+.13*sin(2.4*time+11.*s));
  plane+=vec2(grad.x,-grad.y)*(.031+.079*coarse)*motion;
  plane+=vec2(sin(5.*b+time*.52),cos(7.*a-.41*time))*.005*(.51+1.27*close);
  // Move the camera through the relief. Near points go out of focus first.
  vec3 p=vec3(plane*z,z);
  p.z-=travel*(2.27+.29*h);
  p.x+=.058*sin(4.1*travel)+.13*travel*(j-.5);
  p.y+=.069*travel+.3*travel*(r-.5);
  float defocus=1.-smoothstep(.18,.96,p.z);
  float hit=pow(.49+.49*sin(.88*time+54.*j+5.*b),4.);
  float pass=smoothstep(.043,.218,gallery)*(1.-smoothstep(.335,.505,gallery));
  float passing=pow(j,5.)*(.27+.73*hit);
  float contrast=.031+.224*sqrt(l)+.711*edge+.23*motion;
  contrast+=.14*sparkle*(1.-l)+pass*(.18+.42*passing);
  float exposure=contrast*(.36+.65*r+.95*sparkle)*(.46+.41*hit+.13*coarse);
  float bright=1.-smoothstep(.26,.5,abs(b-.48));
  vec3 hue=mix(vec3(l),mix(ink,past,.28),.78)+vec3(.089,.11,.151);
  hue=mix(hue,vec3(.50,.591,.652),.57*pass*(1.-l));
  vec3 tracer=mix(vec3(.77,.836,.958),hue,.69);
  vec3 light=mix(hue,tracer,edge*.84+sparkle*.16);
  light=mix(light,vec3(.57,.75,.704),.51*smoothstep(.235,.465,gallery));
  float size=(.89+1.09*coarse+.88*sparkle+.44*edge+.59*pass)*(1.+.092*portrait);
  size*=clamp(relief/max(.24,p.z),.83,4.93);
  size+=defocus*(1.9+9.4*coarse);
  float gain=energy*(.25+.75*bright)*(.68+.56*travel)*(1.-.79*defocus);
  float fade=1.-smoothstep(.28,.485,abs(b-.493));
  gain*=mix(.24,2.2,pass)*mix(.29+.71*fade,1.,pass);
  vec3 dust=vec3(.54,.659,.827)*(.021+.23*pow(hit,4.))*sparkle*(.46+coarse);
  float alpha=gain*min(.93,.029+.66*exposure);
  scatter(p,size,defocus,(light*exposure+dust)*gain*1.13,alpha);
}
