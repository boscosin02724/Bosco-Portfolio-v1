uniform sampler2D artwork;
uniform float monochrome;
uniform sampler2D behind;
uniform float letters;
uniform vec2 crop;
uniform vec2 focal;
uniform vec2 cursor;
uniform float hover;
uniform float exposure;
uniform float reflection;
uniform float side;
uniform float edgeUnit;
uniform float printHeight;
flat in int pass;
in vec2 uv;
in float lip;
in vec3 surfaceNormal;
in vec3 point;
out vec4 result;

// Separate the light scattered inside the glass from its clear rim.
// A short, rotated disc filter works on both mipmapped prints and movies.
vec3 groundGlass(sampler2D light,vec2 uv,vec2 radius,vec2 seed){
  vec3 sum=texture(light,uv).rgb*2.;
  mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
  vec2 r=seed;
  for(int i=1;i<=8;i++){
    r=turn*r;
    sum+=texture(light,uv+radius*r*sqrt(float(i)/8.)).rgb;
  }
  return sum*.1;
}

void main() {
  if(pass==1 && reflection<=.001) discard;
  vec2 scale=vec2(1.,printHeight/width);
  vec2 q=(uv-.5)*scale;
  vec2 f=abs(q)-scale*.5;
  float sd=max(f.x,f.y);
  vec2 diff=(uv-cursor)*scale;
  float touch=exp(-dot(diff,diff)*10.);
  float stripe=pow(.5+.5*cos(9.3*q.x+5.1*q.y-3.8*cursor.x+1.9*cursor.y+.35*time),6.);
  vec3 frost=mix(vec3(.29,.63,1.),vec3(.84,1.,1.),.33+.56*touch);

  // Light scattered into the air beyond the bevel. A separate copy of
  // the same plane keeps the falloff in perspective on all three cards.
  if(pass==2) {
    if(sd<.002 || sd>.106) discard;
    float edge=max(0.,sd-.007);
    float aura=.65*exp(-edge*110.)+.245*exp(-edge*33.);
    float intensity=hover*(.28+.93*touch+.28*stripe)*(1.-smoothstep(.064,.106,sd));
    // Four hairline registration corners come into focus with the glass.
    vec2 b=(abs(q)-scale*.5)/edgeUnit - (11.+10.*(1.-hover));
    float mark=(1.-smoothstep(.25,.95,abs(max(b.x,b.y))))*smoothstep(-13.,-11.5,min(b.x,b.y));
    vec3 corners=vec3(.83,.92,1.)*mark*hover*hover*(.59+.35*touch);
    result=vec4((frost*intensity*aura + corners)*exposure,0.);
    return;
  }
  vec2 tex=(clamp(uv,0.,1.)-.5)*crop+focal;
  vec2 screen=gl_FragCoord.xy/vec2(textureSize(behind,0));
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 seed=vec2(cos(noise*TAU),sin(noise*TAU));
  float nearEdge=exp(-abs(sd)*81.);
  vec2 bend=normalize(q+.0001)*.029*nearEdge;
  // Reflections are already softened by the water pass. Use filtered
  // mip levels there and on receding glass instead of two full kernels.
  vec2 lightUV=screen+bend+q*.031+eye*.23;
  float soft=pass==1 ? 1. : smoothstep(.66,1.,side)*(1.-hover);
  vec3 print=texture(artwork,tex-bend*crop,1.55).rgb;
  vec3 veil=texture(behind,lightUV).rgb;
  if(soft<1.){
    print=mix(groundGlass(artwork,tex-bend*crop,crop/scale*mix(.009,.004,hover),seed),print,soft);
    veil=mix(groundGlass(behind,lightUV,vec2(.015/aspect,.015),seed),veil,soft);
  }
  vec3 paper=texture(artwork,tex-bend*crop,-.33).rgb;
  print=mix(print,paper,.24+.41*hover);
  vec3 transmitted=veil*1.19+mix(key,fill,.68)*.079;
  vec3 c=mix(transmitted,print,.70);
  float focus=exp(-dot(q*vec2(2.05,3.97),q*vec2(2.05,3.97)));
  float gradient=smoothstep(-.61,.42,q.x*.52+q.y+.032*cursor.x);
  vec3 tint=mix(vec3(.24,.23,.47),vec3(.084,.46,.418),gradient);
  float clarity=1.-side*(.43-.37*hover);
  c*=clarity*(.90-.583*letters*focus);
  c+=tint*(.087+.082*gradient+.087*stripe+.085*hover*touch)*clarity;
  c+=(.018+.016*letters)*(noise-.5);
  c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),monochrome);
  if(sd>-.058) {
    // A bright caustic rolls along the polished bevel.
    float inner=exp(-abs(sd)*87.);
    float echo=exp(-abs(sd+.008)*550.);
    c+=frost*(inner*(.062+.081*stripe+hover*(.14+.36*touch+.14*stripe))+.081*echo);
    if(lip>=-.002) {
      vec3 n=normalize(surfaceNormal);
      vec3 view=normalize(vec3(eye,0.)-point);
      vec3 mirror=reflect(-view,n);
      float fresnel=pow(1.-min(1.,abs(dot(n,view))),3.);
      float flare=pow(abs(dot(mirror,normalize(vec3(.62,.5,-.57)))),15.);
      float streak=pow(.5+.5*cos(8.8*mirror.x+2.7*mirror.y+time*.4),5.);
      float glint=pow(.5+.5*cos(10.*q.x-6.9*q.y+.53*time),8.);
      vec3 tint=mix(vec3(.31,.58,.67),vec3(.96,1.,1.),.45+.44*mirror.x);
      float light=.084+.21*glint+.36*flare+.184*streak+.47*fresnel;
      vec3 edge=mix(c*.37,tint*.18,.5)+tint*light;
      edge*=1.-.41*smoothstep(1.09,1.67,lip);
      edge+=frost*hover*(.22+.72*touch+.43*stripe+.12*fresnel);
      c=mix(c,edge,smoothstep(-.002,.012,lip));
    }
  }
  if(pass==1) {
    float feather=smoothstep(-.02,.123,min(uv.x,1.-uv.x))*smoothstep(-.035,.137,1.-uv.y);
    result=vec4(c*exposure*reflection*feather*(.51+.17*hover)*(1.-.27*side),0.);
  } else result=vec4(c*exposure,exposure);
}
