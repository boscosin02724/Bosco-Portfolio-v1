uniform sampler2D film;
uniform sampler2D grain;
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
void main() {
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
  c=mix(c,vec3(.005,.01,.026),smoothstep(.35,.79,gather));
  float sky=1.-smoothstep(.686,.864,gallery);
  result=vec4((c+.012*grainValue)*sky,sky);
}
