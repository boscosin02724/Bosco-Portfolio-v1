uniform sampler2D reflection;
uniform sampler2D grain;
uniform float opening;
uniform float gallery;
uniform vec4 splash[7];
in vec2 uv;
out vec4 result;

float noiseAt(vec2 p){return texture(grain,p/256.).r-.5;}
// A travelling capillary wave packet. Project its normal onto the lake
// plane so it bends the reflected scene instead of painting rings over it.
vec2 ripple(vec2 screen,vec4 origin){
  float age=time-origin.z;
  if(age<0. || age>1.45)return vec2(0.);
  vec2 impact=lakeUV(origin.xy,0.);
  if(impact.y<bankLine(impact.x) && inlet(impact)<.25)return vec2(0.);
  vec2 d=(screen-origin.xy)*vec2(aspect,mix(4.8,2.15,smoothstep(.58,1.,origin.y)));
  float r=length(d);
  float front=r-.176*age;
  float envelope=exp(-squared(front/(.024+.032*age)))*smoothstep(.0,.105,age);
  float wave=sin(front*196.-3.*age+.33*sin(35.*d.x+time))+.32*sin(front*317.+age);
  return d/max(.004,r)*wave*envelope*origin.w*exp(-2.5*age);
}
void main(){
  vec2 screen=vec2(uv.x,1.-uv.y);
  if(screen.y<.518)discard;
  // Reproject the shoreline with the same camera height as the grass.
  // The bank is roughly one world unit away at the start of the dive.
  float travel=advanceLake(gallery);
  float shift=(descent(gallery)-.337*travel)/max(.30,1.-travel);
  screen.y+=shift;
  vec2 q=lakeUV(screen,0.);
  float coast=bankLine(q.x);
  float edge=q.y-coast;
  float bay=inlet(q);
  float cover=max(bay,smoothstep(-.006,.007,edge));
  if(cover<.003)discard;
  vec2 p=vec2((uv.x-.5)*aspect,uv.y);
  float swell=noiseAt(p*vec2(8.,64.)+vec2(.27,-.55)*time);
  float chop=noiseAt(p*vec2(28.,257.)+vec2(.6,1.2)*time+swell);
  float silk=noiseAt(p*vec2(77.,562.)-time*.74);
  vec2 drops=vec2(0.);
  for(int i=0;i<7;i++)drops+=ripple(vec2(uv.x,1.-uv.y),splash[i]);
  float wave=.56*swell+.27*chop+.17*silk;
  float reach=smoothstep(.0,.24,edge);
  // Continue the photographed reflections with the sky as the lake deepens.
  vec2 bend=vec2(.018*wave,.038*wave)+vec2(.009,.023)*drops;
  vec3 lake=texture(landscapeMap,vec2(q.x,min(.994,q.y))+bend*.38).rgb;
  vec3 sky=texture(landscapeMap,vec2(q.x,.42-.26*reach)+bend).rgb;
  vec3 color=mix(lake,sky,.75*smoothstep(.915,1.,q.y))*vec3(.34,.46,.58);
  vec2 ray=vec2(uv.x,.30+2.07*(screen.y-.748))+bend*vec2(1.78/aspect,2.62);
  if(bay>0.)ray=vec2(uv.x-.13,.43+3.6*(q.y-.65))+bend;
  vec4 light=vec4(0.);
  for(int i=-4;i<=4;i++){
    float u=float(i)*.2;
    vec2 tap=ray+vec2(.006*sin(float(i)*2.4)/aspect,u*(.053+.085*reach));
    light+=texture(reflection,tap)*(1.-abs(u))*.2;
  }
  color*=1.-.52*light.a;
  color+=light.rgb*vec3(.53,.68,.76)*(.91+.48*wave)*(1.-smoothstep(.07,.17,gallery));
  color+=vec3(.085,.15,.17)*(.34*drops.y+.11*drops.x+.42*wave);
  cover*=smoothstep(.015,.77,opening)*(1.-smoothstep(.033,.061,gallery));
  result=vec4(color*cover,cover);
}
