uniform sampler2D field;
uniform sampler2D glow;
uniform vec2 touch;
uniform vec2 pointer;
uniform float height;
uniform float impulse;
uniform float presence;
in vec2 uv;
out vec4 result;

float rand(vec2 p){
  vec3 s=fract(p.xyx*vec3(.1031,.103,.0973));
  s+=dot(s,s.yzx+33.33);
  return fract((s.x+s.y)*s.z);
}
float noise2(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(rand(i), rand(i+vec2(1,0)), f.x),
             mix(rand(i+vec2(0,1)), rand(i+1.),f.x), f.y);
}
// Expanding ellipses from droplets on the pool. Work in perspective
// so distant rings become small and tightly packed near the waterline.
float droplet(vec2 position) {
  vec2 tile=floor(position);
  float clock=time*.57+rand(tile)*25.;
  float age=fract(clock);
  vec2 seed=tile+floor(clock);
  vec2 center=.28+.44*vec2(rand(seed),rand(seed+31.07));
  float distance=length(fract(position)-center);
  float wave=distance-.24*sqrt(age);
  float ring=cos(127.*wave)*exp(-abs(wave)*47.);
  return ring*smoothstep(.03,.14,age)*(1.-age)*step(.57,rand(seed-7.53));
}
vec2 ripples(vec2 p,float d){
  float depth=1./(.13+d*1.8);
  vec2 x=vec2(p.x*depth,depth);
  float t=time*.57;
  float swell=noise2(x*vec2(8.,15.)+t*.38);
  float ripple=noise2(x*vec2(27.,46.)+swell*1.83-t*.6);
  float drift=noise2(x*vec2(58.,96.)-ripple*1.22+vec2(t,-t));
  float fine=noise2(x*vec2(137.,237.)+swell*2.+t);
  float height=(swell-.5)*.78+(ripple-.5)+(drift-.5)*.7+(fine-.5)*.42;
  float r=length((p-touch)*vec2(1.,1.9));
  float eddy=sin(98.*r-5.8*time)*exp(-r*7.)*presence*(.56+impulse*1.54);
  return vec2(drift-.5+.22*(ripple-.5),height+eddy*.34)*vec2(.006/aspect,.017)*
    (.16+3.74*d+sin(PI*travel)*.34);
}
void main(){
  vec4 pixel=texture(field,uv);
  vec3 haze=texture(glow,uv).rgb;
  float d=1.-uv.y-axis;
  vec2 p=vec2((uv.x-.5)*aspect,1.-uv.y-seam);
  float water=(1.-pixel.a)*smoothstep(-.096,.085,p.y)*.89;
  vec3 c=pixel.rgb;
  if(water>.0) {
    vec2 flow=ripples(p,d)*.94;
    vec2 ray=uv+flow;
    vec2 delta=vec2(.002/aspect,.0017)*(.46+d*2.1);
    vec4 reflected=texture(field,ray)*.4;
    reflected+=texture(field,ray+delta)*.226;
    reflected+=texture(field,ray-delta)*.226;
    reflected+=texture(field,ray+delta*vec2(-1.,2.15))*.148;
    vec3 scatter=texture(glow,ray+flow*.56).rgb;
    vec3 reflection=mix(reflected.rgb,c,reflected.a);
    vec3 surface=(reflection*.89+scatter*.23)*mix(vec3(1.),mix(key,fill,.44),.16);
    vec2 pool=vec2(p.x,1.)*vec2(4.4,6.)/(.54+1.85*max(p.y,0.));
    float rings=droplet(pool)+.56*droplet(pool*1.51+8.);
    surface+=key*rings*.175*smoothstep(.005,.089,p.y);
    surface*=1.02*exp(-max(0.,p.y-.025)*4.26);
    surface+=mix(fill,key,.54)*(.005+.87*abs(flow.y));
    c=mix(c,surface,water);
    haze=mix(haze,scatter*.51,water);
  }
  // Light bleeding around the fittings and soft mist at the waterline.
  float perimeter = 1.-pixel.a;
  float mist=exp(-abs(p.y)*14.)*(.66+.34*sin(uv.x*16.+time*.51));
  vec3 diffused=haze*(.098+.221*perimeter);
  c+=max(vec3(0.),diffused-.108*c)*(.24+.76*perimeter);
  c+=mix(key,fill,uv.x)*(.002+mist*.017)*perimeter;
  c*=1.-.15*perimeter*smoothstep(.1,.48,abs(d));
  float edge=length((uv-.5)*vec2(.93,.81));
  c*=1.-.51*smoothstep(.39,.65,edge);
  // Local falloff keeps small type legible over high-contrast beams.
  // Only dim the scenery, keeping the cover and glass undisturbed.
  float narrow=1.-smoothstep(.83,1.31,aspect);
  float line=d-width*.375-.036-.021*narrow;
  vec2 shadow=vec2((uv.x-.5)*(3.4+1.6*aspect),line*(16.-6.*narrow));
  c*=1.-.35*exp(-dot(shadow,shadow))*perimeter;
  c*=1.-.44*narrow*smoothstep(.008,.103,p.y)*perimeter;
  c*=mix(.14,1.,smoothstep(0.,.193,uv.y));
  c*=mix(.31,1.,smoothstep(0.,.137,1.-uv.y));
  // A low contrast scan resolves around active highlights only.
  float activity=presence*exp(-10.*length(vec2(p.x,-d)-pointer));
  float scan=.5+.5*cos(2.1*uv.y*height+.97*time);
  c*=1.-perimeter*(.024+.065*activity)*scan;
  c+=.009*(rand(gl_FragCoord.xy)-.5);
  result=vec4(c,1.);
}
