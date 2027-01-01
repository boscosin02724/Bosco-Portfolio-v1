uniform sampler2D film;
uniform sampler2D grain;
uniform sampler2D flowerWash;
uniform float washReady;
uniform bool foregroundWash;
uniform vec4 brushPath[11];
uniform float gallery;
uniform float gather;
uniform float opening;
uniform float loadFraction;
in vec2 uv;
out vec4 result;

float fieldAt(vec2 q) {
  vec2 i=floor(q),f=fract(q);
  return texture(grain,(i+f*f*(3.-2.*f)+.5)/256.).r;
}
float fog(vec2 p) {
  mat2 m=mat2(1.61,-1.29,1.29,1.61);
  float first=fieldAt(p);
  float v=.54*first+.26*fieldAt(m*p+7.6);
  v+=.13*fieldAt(m*m*p+31.)+.07*fieldAt(m*m*m*p+1.3);
  return v;
}
float haze(vec2 d) {return exp(-dot(d,d));}
// Use only the low frequencies of the painting as a colour palette.
// Long bands of pigment move independently of the finer surface ripples.
vec3 gardenWash(vec2 screen,float wet) {
  float reach=smoothstep(.125,.58,gallery);
  float exitPath=smoothstep(.58,.86,gallery);
  float t=time*.39;
  vec2 q=screen-vec2(.5,.562);
  q*=vec2(clamp(aspect/1.56,.61,.94),.87)*(1.06-.12*reach-.19*exitPath);
  q+=vec2(.5,.5)+.23*eye+vec2(.045*(1.-reach),.073*(exitPath+reach-1.));
  float water=smoothstep(.52,.71,q.y);
  float flow=mix(1.,-1.25,water);
  float swing=sin(12.*q.y+flow*t+2.*gallery);
  float curl=fog(q*vec2(3.1,13.)+vec2(-.63*t*flow,.18*t))-.5;
  float streak=fieldAt(q*vec2(5.,92.)+vec2(t*1.21*flow,1.6*curl))-.5;
  float shimmer=fieldAt(q*vec2(8.,338.)-vec2(flow*t*2.,curl))-.5;
  vec2 bend=vec2(.062*swing+.145*curl+.046*streak+.014*shimmer,
                 .032*curl+.012*sin(8.*q.x+t*.79)+.004*streak);
  // Soften fine horizontal ridges only under the damp brush.
  bend=mix(bend,vec2(.062*swing+.145*curl,.032*curl+.012*sin(8.*q.x+t*.79)),.74*wet);
  // Diffuse the shoreline most strongly to avoid a second row of flowers.
  float bank=haze(vec2(0.,(q.y-.5)*10.));
  vec3 base=textureLod(flowerWash,q+bend,5.25+1.6*bank+.88*wet).rgb;
  vec3 veil=textureLod(flowerWash,q-bend*.73+vec2(.038*cos(t),.021*curl),6.18+.52*wet).rgb;
  vec3 pigment=mix(base,veil,.32+.19*wet);
  pigment=max(vec3(0.),mix(vec3(dot(pigment,vec3(.27,.59,.14))),pigment,1.32));
  pigment*=vec3(.86,.98,1.04)*(.91+.24*curl+.072*streak+.035*shimmer);
  pigment*=1.-.31*bank;
  return pigment;
}

// Drag broken strands of pigment along a narrow brush track.
vec2 wetBrush(vec2 q,out float ink){
  ink=0.;
  vec2 metric=vec2(aspect,1.);
  vec2 pull=vec2(0.);
  for(int i=0;i<10;i++){
    vec4 a=brushPath[i], b=brushPath[i+1];
    float age=time-b.z;
    if(age>.72 || min(a.w,b.w)<.025) break;
    vec2 stepXY=(a.xy-b.xy)*metric;
    float speed=length(stepXY);
    if(speed<.0001) continue;
    vec2 dir=stepXY/speed;
    vec2 d=(q-b.xy)*metric;
    d-=dir*clamp(dot(d,dir),0.,speed);
    float r2=dot(d,d);
    if(r2>.0025) continue;
    float tooth=fieldAt(q*vec2(31.,72.)*metric);
    float radius=.020+.008*tooth;
    float bristle=exp(-r2/(radius*radius))*(1.-smoothstep(.001,.0025,r2));
    float strength=min(speed,.065)*min(a.w,b.w)*exp(-3.1*age)*(1.-smoothstep(.38,.58,age));
    pull+=dir*strength*bristle*(.99+.22*tooth);
    ink+=strength*bristle;
  }
  ink=1.-exp(-42.*ink);
  return q-pull/(metric*(1.+16.*length(pull)));
}
// A translucent wash catches light on the wet fibres even over flat colours.
vec3 pigmentTrail(vec3 colour,vec2 q,float ink){
  if(ink<.001)return colour;
  float fibre=fieldAt(q*vec2(27.,66.));
  vec3 tint=mix(vec3(.46,.91,.87),vec3(1.,.72,.44),smoothstep(.4,.8,q.y));
  return mix(colour,colour*1.35+tint*(.30+.14*fibre),ink*.76);

}
void main() {
  if(foregroundWash){
    vec2 q=vec2(uv.x,1.-uv.y);
    if(q.y<.40 || q.y>.99) discard;
    float ink;
    q=wetBrush(q,ink);
    float t=time*.39;
    float drift=fieldAt(q*vec2(6.,34.)-vec2(.7*t,0.))-.5;
    float fibre=fieldAt(q*vec2(9.,360.)-vec2(2.*t,drift))-.5;
    float x=q.x+.032*drift+.016*fibre+.014*sin(.61*t+9.*q.x);
    float lift=.115*exp(-squared((x-.18)/.082))
              +.076*exp(-squared((x-.45)/.055))
              +.126*exp(-squared((x-.72)/.102))
              -.048*exp(-squared((x-.32)/.094))
              -.055*exp(-squared((x-.91)/.064));
    float bank=q.y+lift+.076*drift+.035*fibre+.016*sin(28.*x+t*.34);
    float cover=smoothstep(.613,.724,bank)*smoothstep(.49,.603,q.y)*(1.-smoothstep(.746,.85,q.y));
    float opacity=cover*(.56+.48*fibre+.24*drift)*smoothstep(.29,.48,gallery)
                  *(1.-smoothstep(.59,.72,gallery))*(1.-smoothstep(.0,.24,gather));
    vec3 colour=gardenWash(q+vec2(.052*fibre,.138+.024*drift+.68*lift),ink);
    colour=pigmentTrail(colour,q,ink);
    result=vec4(colour*(1.+.25*fibre),1.)*opacity;
    return;
  }
  vec2 p=(uv-.5)*vec2(aspect,1.);
  float radius=length((uv-.5)*vec2(1.15,1.29));
  float open=smoothstep(.015,.91,opening);
  float drift=time*.047;
  float garden=smoothstep(.069,.226,gallery);
  float grainValue=texture(grain,gl_FragCoord.xy/256.).r-.5;
  // A broader projection behind the plates, centred on the same lens.
  vec2 source=sourceUV(.5+(vec2(uv.x,1.-uv.y)-.5)*.73);
  vec3 ambient=texture(film,source).rgb;
  vec2 delta=vec2(.012/mediaAspect,.012);
  ambient+=texture(film,source+delta).rgb+texture(film,source-delta).rgb;
  ambient+=texture(film,source+delta*vec2(1.,-1.)).rgb+texture(film,source-delta*vec2(1.,-1.)).rgb;
  ambient*=.2;
  float brilliance=dot(ambient,vec3(.212,.71,.078));
  float caustic=haze((p-vec2(.0,-.052))*vec2(.95,9.2));
  vec3 start=vec3(.009,.012,.021)+vec3(.023,.023,.051)*haze(1.92*p);
  start+=vec3(.056,.089,.16)*caustic*(.23+.77*loadFraction);
  vec3 space=vec3(0.);
  if(garden<1.){
    vec2 screen=vec2(uv.x,1.-uv.y);
    vec2 q=terrainUV(screen);
    q.y=max(q.y,screen.y*.75);
    // The moon sits above the glass, clear of the moving film on narrow screens.
    vec2 moon=vec2(.6144,.4581);
    vec2 original=(q-moon)*vec2(1.77778,1.);
    float terrain=smoothstep(.512,.56,q.y);
    vec3 land=textureLod(landscapeMap,q,1.5*terrain).rgb;
    if(length(original)<.032)
      land=mix(textureLod(landscapeMap,q+vec2(.036,0.),0.).rgb,land,smoothstep(.017,.032,length(original)));
    vec2 disc=(screen-vec2(.614,.173))*vec2(aspect,1.)+eye*.045;
    if(length(disc)<.022){
      vec3 lunar=textureLod(landscapeMap,moon+disc*vec2(.60,1.07),0.).rgb;
      land=mix(land,lunar,1.-smoothstep(.013,.0147,length(disc)));
    }
    land+=vec3(.34,.49,.58)*haze(disc*17.)*.39;
    float ground=terrain;
    float air=fog(q*vec2(5.,17.)+vec2(drift*.39,0.));
    vec3 dusk=land*mix(vec3(.76,.86,1.),vec3(.94,.98,1.),smoothstep(.14,.54,q.y));
    float dim=smoothstep(.001,.047,gallery);
    space=mix(dusk,vec3(.012,.022,.033),ground*(.75+.25*dim));
    space+=vec3(.03,.054,.063)*air*haze(vec2(0.,(q.y-.47)*9.));
    space+=.092*mix(vec3(brilliance),ambient,.81)*haze(p*vec2(1.65,3.7));
    space*=1.-smoothstep(.066,.218,gallery);
  }
  vec3 c=mix(start,space,open);
  if (garden>0.) {
    // Air lit through the canopy. Rays turn with the forward camera,
    // while the lower part of the clearing stays dark enough for type.
    vec2 sun=vec2(.15*sin(7.1*gallery)+eye.x*.87,.161-.078*sin(12.*gallery));
    vec2 q=p-sun;
    vec2 shaft=vec2(q.x-.39*q.y,.31*q.x+q.y);
    float path=gallery*3.85+drift;
    float textureFog=fog(p*vec2(3.8,5.7)+vec2(path*.67,path));
    float striae=fog(shaft*vec2(2.5,17.)+path*.51+.32*textureFog);
    float mist=haze(q*vec2(1.94,3.7))*(.21+1.19*textureFog);
    float beam=haze(shaft*vec2(1.38,5.7))*pow(striae,2.34);
    float clearing=haze(q*vec2(6.9,8.2))*(.25+textureFog*1.08);
    float sunLight=smoothstep(.18,.49,gallery)*(1.-smoothstep(.58,.79,gallery));
    vec3 woods=vec3(.01,.029,.038)+vec3(.042,.066,.059)*textureFog;
    woods+=vec3(.088,.147,.153)*mist+vec3(.131,.161,.244)*beam;
    woods+=sunLight*(vec3(.62,.63,.518)*clearing + vec3(.37,.31,.39)*beam);
    woods+=vec3(.066,.075,.115)*haze((p+vec2(.45,.021))*vec2(3.,4.22));
    woods*=.35+.65*smoothstep(.05,.54,uv.y);
    float blue=smoothstep(.62,.776,gallery);
    woods=mix(woods,woods*vec3(.87,.47,1.47)+vec3(.056,.023,.128),blue);
    c=mix(c,woods,garden);
  }
  c*=1.-.63*smoothstep(.32,.82,radius);
  float wash=washReady*smoothstep(.103,.394,gallery)*(1.-smoothstep(.605,.826,gallery));
  if(wash>0.) {
    float ink;
    vec2 dragged=wetBrush(vec2(uv.x,1.-uv.y),ink);
    vec3 colour=pigmentTrail(gardenWash(dragged,ink),dragged,ink);
    c=mix(c,colour*(1.-.32*smoothstep(.36,.85,radius)),wash);
  }
  c=mix(c,vec3(.005,.01,.026),smoothstep(.35,.79,gather));
  float sky=1.-smoothstep(.686,.864,gallery);
  result=vec4((c+.012*grainValue)*sky,sky);
}
