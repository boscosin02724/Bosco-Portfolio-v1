uniform float glassExit;
uniform float fusion;
uniform sampler2D film;
uniform sampler2D room;
uniform vec2 pixel;
uniform vec2 viewport;
uniform float ratio;
uniform float exposure;
uniform float softness;
in vec2 tex;
in vec2 sheet;
out vec4 result;

float noiseAt(vec2 p) {return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float ridge(float d) {return exp(-d*d);}
vec3 filmAt(vec2 p) {
  return texture(film,1.-abs(mod(p,2.)-1.)).rgb;
}
vec3 behind(vec2 p) {
  vec3 base=texture(room,p).rgb;
  float meadow=smoothstep(.43,.64,1.-p.y)*(1.-smoothstep(.03,.25,gallery));
  if(meadow>0.){
    vec2 d=vec2(1.46)*ratio/viewport;
    vec2 e=d*vec2(1.,-1.);
    vec3 soft=.25*(texture(room,p+d).rgb+texture(room,p-d).rgb+
                   texture(room,p+e).rgb+texture(room,p-e).rgb);
    // Retain the full-resolution grain. Only highlights scatter light.
    base+=.14*meadow*max(soft-.105,vec3(0.));
  }
  return base;
}

void main() {
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 screen=vec2(uv.x,1.-uv.y);
  vec2 p=(screen-.5)*vec2(aspect,1.);
  float noise=noiseAt(gl_FragCoord.xy+floor(time*9.))-.5;
  if (backing>.5) {
    // The meadow particles keep their own coverage as the distant sky clears.
    float cover=texture(room,uv).a;
    vec3 c=behind(uv);
    // Put the foliage a little behind the focal plane of the travelling
    // sculpture. The edges retain foreground glints and full detail.
    float depthCue=smoothstep(.067,.161,gallery)*(1.-smoothstep(.477,.563,gallery));
    if(depthCue>0.){
      float core=exp(-dot(p,p)*4.8);
      vec2 off=vec2(1./aspect,1.)*.0032;
      vec2 inv=off*vec2(-1.,1.);
      vec3 b=.25*(texture(room,uv+off).rgb+texture(room,uv-off).rgb+
                  texture(room,uv+inv).rgb+texture(room,uv-inv).rgb);
      c=mix(c,b,core*depthCue*.51);
      float dusk=depthCue*(.09+.25*core);
      c*=1.-dusk;
      vec3 mist=mix(vec3(.048,.086,.095),vec3(.109,.064,.154),smoothstep(.21,.444,gallery));
      c+=mist*depthCue*core*.43;
    }
    float read=smoothstep(.492,.569,gallery)*(1.-smoothstep(.59,.727,gallery));
    float shade=ridge((screen.y-.714)*10.5)*ridge((screen.x-.5)*min(4.3,3.1*aspect));
    c*=1.-.51*read*shade;
    c*=1.-(mix(.47,.72,smoothstep(.06,.26,gallery))-.21*read)*smoothstep(.34,.51,abs(screen.y-.5));
    if(opening<.74){
      float dawn=smoothstep(.04,.74,opening);
      c=mix(folds(screen-vec2(.5,.47)),c,dawn);
    }
    result=vec4(c,cover);
    return;
  }

  vec2 grad=max(fwidth(sheet)*ratio,vec2(.00001));
  vec2 distanceToEdge=min(sheet,1.-sheet)/grad;
  float d=min(distanceToEdge.x,distanceToEdge.y);
  vec2 n=sign(sheet-.5)*vec2(1.-step(distanceToEdge.y,distanceToEdge.x),step(distanceToEdge.y,distanceToEdge.x));
  bool mainFace=depth<.2;
  float corner=max(distanceToEdge.x,distanceToEdge.y);
  float join=ridge(length(distanceToEdge)*.72);
  vec4 mark=vec4(0.);
  float filmLight=smoothstep(.035,.48,opening);
  if(mainFace && opening<.48){
    float morph=smoothstep(.01,.43,opening);
    vec2 normal;
    float profile=logoDistance(sheet,grad,morph,normal);
    // Seal the four interior joins as the last gaps close. The film
    // stays in one projection, so no image jumps when the cuts meet.
    float seal=smoothstep(.39,.48,opening);
    d=mix(profile,d,seal);
    n=mix(normal,n,seal);
    join*=morph;
    mark=frostedMark(sheet,d,n);
    if(opening<=.035){result=mark;return;}
  }
  if(d< -7.)discard;
  float glass=smoothstep(-.52,.56,d);
  float hot=pow(.5+.5*sin(time*.57+dot(p,vec2(8.1,-6.7))+.55*plate+3.7*drift.x),3.);
  float touch=exp(-16.*dot(p-drift*vec2(aspect,1.),p-drift*vec2(aspect,1.)));
  // The optical path grows steeply at a ground edge. A pinched corner
  // takes in a sliver of the scene otherwise just outside the facet.
  float wall=exp(-.17*abs(d));
  float cornerFold=exp(-abs(corner)*.067)*wall;
  float bend=wall*(.002+.006*pow(wall,3.))+.009*cornerFold;
  vec2 refraction=(n+.49*sign(sheet-.5)*cornerFold)*bend;
  vec2 optic=uv-refraction*vec2(1./aspect,-1.)+drift*.013*depth;
  vec3 outside=behind(optic);
  // Diffuse a fifth of the transmitted light. Sample the environment
  // separately so the main film remains legible behind the ground glass.
  vec2 spread=vec2(1./aspect,1.)*.014;
  vec2 offset=spread*vec2(1.,-1.);
  vec3 frost=(texture(room,optic+spread).rgb+texture(room,optic-spread).rgb+
              texture(room,optic+offset).rgb+texture(room,optic-offset).rgb)*.25;
  outside=mix(outside,frost,.20);
  // Keep the edit continuous across the centre, magnify only the outer facets.
  vec2 onAxis=projectionUV(screen);
  float focus=(1.-smoothstep(.085,.187,abs(onAxis.y-.5)))
             *(1.-smoothstep(.26,.377,abs(onAxis.x-.5)));
  vec2 pin=mix(sourceUV(tex),sourceUV(screen),mainFace ? 1. : mix(.40,1.,focus));
  pin=mix(pin,sheet,smoothstep(.38,.9,fusion));
  vec2 ray=pin-refraction*(1.-.93*focus);
  vec3 transmitted=filmAt(ray);
  if(softness>.1 && focus<.99){
    vec2 delta=pixel*softness*2.;
    vec2 perp=delta*vec2(-1.,1.);
    vec3 scatter=filmAt(ray+delta)+filmAt(ray-delta)+filmAt(ray+perp)+filmAt(ray-perp);
    transmitted=mix(transmitted,scatter*.25,.61*(1.-focus));
  }
  if (wall>.04) {
    vec2 split=.094*refraction*(1.-.91*focus);
    transmitted.r=filmAt(ray+split).r;
    transmitted.b=filmAt(ray-split).b;
    outside.r=behind(optic+split).r;
    outside.b=behind(optic-split).b;
  }
  float through=mix(mainFace ? .833 : exposure*(.46+.095*hot),.91,focus);
  float luminosity=dot(transmitted,vec3(.24,.686,.074));
  vec3 silver=luminosity*vec3(.978,.994,1.025);
  transmitted=mix(silver,transmitted,mix(mainFace ? .83 : .41,.88,focus));
  vec3 c=mix(outside,transmitted,through);
  float matte=.20*(1.-.84*focus);
  c=mix(c,vec3(.42,.51,.62)+frost*.18,matte);
  c+=outside*(mainFace?.035:.084)*(1.-.88*focus);
  c+=vec3(.018,.021,.028)*(.49+depth);
  float band=dot(p,vec2(.86,.49))+.14*depth-.045*plate-.21*drift.x-.17*drift.y;
  band+=.25*sin(.29*time+.54*plate);
  float highlight=.054*ridge(6.5*band)+.023*ridge(47.*(band+.16));
  vec3 pearl=mix(vec3(.72,.83,1.),vec3(1.,.84,.78),.5+.5*cos(7.*p.x+plate+.23*time));
  // Pick up the sky and the grass in the polished edges of the projection.
  float foot=smoothstep(.50,.705,screen.y)*(1.-smoothstep(.01,.091,gallery));
  float blades=smoothstep(.024,.138,outside.g-outside.r);
  pearl=mix(pearl,normalize(outside+.041)*1.33,.47);
  c=mix(c,outside,foot*(.43+.43*blades));
  float caustic=(.32+.63*hot+.37*touch)*(1.-.56*focus);
  c+=pearl*(highlight+.046*touch+.023*pow(length(sheet-.5),2.));
  c+=wall*(.074+.31*hot+.24*touch)*pearl;
  float soften=smoothstep(.01,.055,gallery);
  join*=1.-.65*soften;
  c+=pearl*caustic*(1.-.55*soften)*ridge((d-.23)*1.91);
  c*=1.-mix(.56,.055,soften)*ridge((d-1.21)*1.86);
  c+=pearl*.112*(1.-soften)*ridge((d-2.12)*2.3);
  c+=vec3(.88,.93,1.)*join;
  c+=noise*(.016+.15*matte);
  float transmit=mix(mainFace ? .922 : mix(.725,.89,exposure),.978,focus);
  float emerge=mainFace ? 1. : smoothstep(.01,.42,develop());
  float alpha=(1.-smoothstep(.16,.97,glassExit))*emerge*(1.-smoothstep(.39,.93,assembly()));
  if(!mainFace)alpha*=1.-smoothstep(.43,.66,fusion);
  float density=glass*mix(transmit,1.,wall)*(1.-foot*blades*.86);
  vec3 halo=pearl*(.076*wall*caustic+.55*join);
  result=mix(mark,vec4((c*density+halo*(1.-glass))*alpha,density*alpha),filmLight);
}
