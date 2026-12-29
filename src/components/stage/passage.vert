// The path of a grain is continuous: loading filament -> polished
// edge -> film grain -> corresponding point in the next scan.
layout(location=0) in vec3 pointA;
layout(location=1) in vec4 inkA;
layout(location=3) in vec2 localA;
layout(location=4) in vec3 pointB;
layout(location=5) in vec4 inkB;
layout(location=7) in vec2 localB;
uniform sampler2D movie;
uniform int firstScene;
uniform int nextScene;
uniform bool sampled;
uniform float change;
uniform float course;
out vec3 light;
out float soft;

vec2 gardenPoint(vec3 point,vec2 local,int id,vec2 seed) {
  vec2 uv;
  float gust, lamp, tuft, portrait;
  vec3 p=specimen(point,local,id,uv,gust,lamp,tuft,portrait);
  influence(p,seed);
  vec4 clip=project(p);
  return .5+vec2(.5,-.5)*clip.xy/max(clip.w,.01);
}

void main() {
  float id=float(gl_VertexID);
  float r=hash(id+.91), s=hash(id+161.1), b=hash(id+452.3), a=hash(id+336.71);
  float j=hash(id+.42);
  float sigma=j+s+hash(id+49.371)-1.5;
  float flair=pow(b,10.);
  float sparkle=.55+.45*sin(time*(1.2+j)+a*87.);
  float size=.79+1.45*flair+.51*j;
  float intensity=.0;
  vec3 hue=mix(vec3(.38,.57,1.),vec3(.97,.98,1.),.35+.65*a);
  vec2 pos;
  if(gallery<1.) {
    // The filament lives at the same height as the base of the number.
    // A single, travelling caustic reveals how far the scene has loaded.
    float u=(r-.5)*1.19;
    float z=.39+.81*j;
    float front=.5+u-loadFraction;
    float focus=exp(-front*front*64.);
    float lane=(floor(a*7.)-3.)/3.;
    float roll=sin(7.8*u-.55*time+lane*1.1);
    float wave=.028*roll+.016*cos(14.*u+.72*time+lane);
    float scatter=pow(b,4.)*.173+.0035;
    float y=.552+(.24+.76*abs(u)*2.)*(wave+lane*.028)+sigma*scatter*z;
    vec2 filament=vec2(.5+u+.008*lane*sin(time),y);
    filament.y+=focus*.017*(lane+.5*sigma);
    float strength=.041+.067*step(front,0.)+.115*focus;
    strength*=.43+1.37*flair+.49*sparkle;
    hue=mix(hue,vec3(.82,.61,1.),.46*smoothstep(.11,.55,abs(u)));

    // Scatter along the actual perimeter, weighted by side length.
    float ratioX=windowRect.z*aspect;
    float halfEdge=windowRect.w+ratioX;
    float along=s*2.*halfEdge;
    float f=mod(along,halfEdge);
    vec2 uv=f<ratioX ? vec2(f/ratioX,0.) : vec2(1.,(f-ratioX)/windowRect.w);
    if(along>halfEdge) uv=1.-uv;
    vec2 source=windowRect.xy+windowRect.zw*uv;
    vec3 ink=textureLod(movie,sourceUV(source),0.).rgb;
    float luma=dot(ink,vec3(.22,.68,.1));
    hue=mix(hue,.23+mix(vec3(luma),ink,.72),smoothstep(.05,.83,opening));
    vec3 p=lensPoint(uv);
    vec2 rim=.5+p.xy/p.z;
    vec2 axis2=vec2(1./aspect,1.);
    vec2 wind=vec2(sin(8.*rim.y+.47*time+a*5.),cos(7.*rim.x+time*.43-j));
    float driftSize=(.005+.21*pow(r,4.))*(.45+b);
    vec2 spray=axis2*(wind*.68+vec2(a-.5,j-.5))*driftSize;
    float enter=smoothstep(.04+.19*j,.79+.18*b,opening);
    float emerge=4.*enter*(1.-enter);
    pos=mix(filament,rim+spray,enter)+axis2*emerge*vec2((a-.5)*.046,-.069+.048*sigma);
    float glint=pow(.5+.5*cos(14.*s+plate+time*.71),4.);
    float rest=(.005+.029*glint+.037*flair)*(.26+.74*sparkle);
    intensity=mix(strength,rest,enter)+emerge*(.048+.136*flair);
    if(gallery>0.) {
      float spread=1.37-1.12*abs(s-.5);
      vec2 germ=vec2(.5+(s-.5)*1.19,.94-a*.75*spread+.09*wind.y);
      float delay=.042*j+.031*depth;
      float t=smoothstep(delay,.269+.084*b,gallery);
      float across=4.*t*(1.-t);
      pos=mix(pos,germ,t)+across*vec2(.079*(rim.x-.5)+.018*sigma,-.058-.068*j);
      intensity=intensity*(1.-t)+across*(.026+.29*flair+.047*sparkle);
      hue=mix(hue,vec3(.72,.84,.75),.63*t);
      size+=across*flair*1.23;
      vec2 centre=(pos-.5)*vec2(aspect,1.);
      intensity*=1.-.83*smoothstep(.07,.159,gallery)*exp(-dot(centre,centre)*5.);
      if (gallery>.6) {
        vec2 end=sampled ? gardenPoint(pointA,localA,firstScene,vec2(j,b)) : vec2(s,a);
        float u=smoothstep(.6+.071*j,.86+.096*b,gallery);
        float settle=4.*u*(1.-u);
        // Near seeds fly past the eye. More distant ones settle on the
        // individual calyces and then follow the expanding petals.
        float z=1.3+1.8*j-2.46*u;
        float fly=1.-smoothstep(.45,.58,j);
        vec2 toward=.5+(germ-.5)*(1.3+1.8*j)/max(.18,z);
        vec2 bud=mix(germ,end,u)+settle*vec2(.048*sigma,-.074-.058*a);
        pos=mix(bud,toward,fly);
        intensity=settle*(.032+.29*flair+.034*sparkle)*mix(1.,smoothstep(.2,.72,z),fly);
        hue=mix(vec3(.45,.78,.35),inkA.rgb+.54*key,smoothstep(.09,.76,u));
        size+=settle*flair+fly*settle*2.1/max(.34,z);
      }
    }
  } else {
    vec2 start=gardenPoint(pointA,localA,firstScene,vec2(j,b));
    vec2 end=gardenPoint(pointB,localB,nextScene,vec2(a,s));
    float delay=.36+.28*j;
    float t=smoothstep(delay-.36,delay+.36,change);
    float across=4.*t*(1.-t);
    // Fly through staggered planes. Some grains pass the lens while
    // the slower ones carry the old palette into the new scene.
    float depthScale=1./(1.-across*(.24+.54*b));
    vec2 ray=(mix(start,end,t)-.5)*vec2(aspect,1.);
    ray=turn(course*across*(.045+.105*b))*ray;
    ray+=across*vec2(.036*sigma,course*(.065*(j-.5)+.042*(2.*t-1.)));
    pos=.5+ray*depthScale/vec2(aspect,1.);
    size*=depthScale;
    hue=mix(mix(inkA.rgb,inkB.rgb,t),key,.34+.46*flair);
    float glint=exp(-squared((t-.24-.5*s)*9.));
    intensity=across*(.062+.26*flair+.039*sparkle+.17*glint*r);
    hue+=vec3(.14,.18,.2)*glint;
    size+=across*flair;
  }
  vec2 delta=(pos-.5)*vec2(aspect,1.)-vec2(pointer.x,-pointer.y+axis-.5);
  float touch=presence*exp(-dot(delta,delta)*53.);
  pos+=delta*vec2(1./aspect,1.)*touch*(.17+.54*impulse)*b;
  intensity*=1.+1.71*touch;
  float frameEdge=smoothstep(.024,.119,pos.y)*(1.-smoothstep(.84,.986,pos.y));
  soft=smoothstep(.962,.998,b);
  light=hue*intensity*frameEdge;
  gl_PointSize=max(1.,ratio*(size+soft*3.7));
  gl_Position=vec4((pos-.5)*vec2(2.,-2.),0.,1.);
  if(intensity<.006) gl_Position=vec4(2.,2.,0.,1.);
}
