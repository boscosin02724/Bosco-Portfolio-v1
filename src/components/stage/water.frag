uniform sampler2D reflection;
uniform sampler2D grain;
uniform float opening;
uniform float gallery;
uniform float gather;
uniform vec4 splash[7];
in vec2 atlas;
uniform vec2 viewport;
out vec4 result;

float noiseAt(vec2 p){return texture(grain,p/256.).r-.5;}
// A travelling capillary wave packet. Project its normal onto the lake
// plane so it bends the reflected scene instead of painting rings over it.
vec2 ripple(vec2 screen,vec4 origin){
  float age=time-origin.z;
  if(age<0. || age>1.45)return vec2(0.);
  vec2 impact=terrainUV(origin.xy);
  if(impact.y<bankLine(impact.x) && inlet(impact)<.25)return vec2(0.);
  vec2 d=(screen-origin.xy)*vec2(aspect,mix(4.8,2.15,smoothstep(.58,1.,origin.y)));
  float r=length(d);
  float front=r-.176*age;
  float envelope=exp(-squared(front/(.024+.032*age)))*smoothstep(.0,.105,age);
  float wave=sin(front*196.-3.*age+.33*sin(35.*d.x+time))+.32*sin(front*317.+age);
  return d/max(.004,r)*wave*envelope*origin.w*exp(-2.5*age);
}
// Clear the original silhouettes beneath the dimensional glass pieces.
// Neighbouring grass keeps the hollow frame open as the camera passes.
vec2 clearProp(vec2 q,vec2 center,vec2 radius,float side){
  vec2 delta=(q-center)/radius;
  float mask=1.-smoothstep(.75,1.1,dot(delta,delta));
  return q+vec2(side*radius.x*2.03,0.)*mask;
}
vec3 soil(vec2 q){
  vec2 p=q;
  if(q.y>.58 && q.y<.68){
    p=clearProp(p,vec2(.285,.605),vec2(.010,.012),-1.);
    p=clearProp(p,vec2(.478,.601),vec2(.010,.012),1.);
  }
  if(q.y>.66){
    p=clearProp(p,vec2(.1365,.758),vec2(.026,.045),1.);
    p=clearProp(p,vec2(.323,.747),vec2(.033,.049),1.);
    p=clearProp(p,vec2(.868,.707),vec2(.026,.042),-1.);
    p=clearProp(p,vec2(.928,.732),vec2(.019,.025),1.);
    p=clearProp(p,vec2(.778,.734),vec2(.015,.02),-1.);
  }
  vec3 land=textureLod(landscapeMap,p,.65).rgb;
  return land*vec3(.963,.987,.98)+vec3(.002,.006,.009);
}
void main(){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 screen=vec2(uv.x,1.-uv.y);
  vec2 q=atlas;
  float alpha=(1.-smoothstep(.32,.68,gather))*smoothstep(.015,.77,opening)*smoothstep(.511,.536,q.y)*(1.-smoothstep(.041,.145,gallery));
  if(alpha<.001)discard;
  vec3 land=soil(q);
  // Retain a shaded bed behind the roots while the camera passes them.
  float shade=smoothstep(.018,.067,gallery);
  land=mix(land,land*vec3(.23,.32,.26)+vec3(.003,.008,.009),shade);
  float coast=bankLine(q.x);
  float edge=q.y-coast;
  float bay=inlet(q);
  float cover=max(bay,smoothstep(-.006,.007,edge))*(1.-smoothstep(.035,.062,gallery));
  if(cover<.003){result=vec4(land*alpha,alpha);return;}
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
  vec3 color=mix(lake,sky,.75*smoothstep(.915,1.,q.y))*vec3(.59,.72,.785);
  vec2 ray=vec2(uv.x,.32+2.07*(screen.y-.798))+bend*vec2(1.78/aspect,2.62);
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
  result=vec4(mix(land,color,cover)*alpha,alpha);
}
