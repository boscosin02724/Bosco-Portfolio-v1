// Seed heads, individual blades and hanging clusters occupy world
// coordinates. The camera advances between them, never scaling a picture.
void main() {
  uint i=uint(gl_VertexID);
  uint blade=i/64u;
  uint patchID=blade/6u;
  float a=randomAt(blade*19u), b=randomAt(blade*19u+1u), c=randomAt(blade*19u+2u);
  float e=randomAt(blade*19u+3u), j=randomAt(blade*19u+4u);
  float h=randomAt(i*23u), r=randomAt(i*23u+1u), s=randomAt(i*23u+2u);
  float u=randomAt(patchID*21u+4u), v=randomAt(patchID*21u+5u);
  float side=u<.5 ? -1. : 1.;
  float travel=smoothstep(.017,.973,gallery);
  float cameraZ=9.28*travel+2.46*smoothstep(.58,.91,gallery);
  float worldZ=.67+11.97*v+(b-.5)*.43;
  float z=worldZ-cameraZ;
  if (z<.08 || z>6.65) {gl_Position=vec4(2.,2.,0.,1.); gl_PointSize=1.;return;}
  float wave=cos(1.71*worldZ+.36*time);
  float path=.15*sin(.85*worldZ);
  float x=path+side*(.135+pow(abs(2.*u-1.),1.55)*3.13)+.207*(a-.5);
  float bank=.17*sin(1.63*x+1.27*worldZ)+.106*cos(3.89*x-2.21*worldZ);
  float y=-.587+bank+.192*min(2.,abs(x))+.11*sin(7.*x+worldZ);
  float t=float(i%64u)/63.;
  float tall=.204+.423*c+.547*pow(e,4.);
  float sail=.17*sin(3.7*worldZ+3.1*x+.74*time)+.127*wave;
  bool leaf=patchID%5u<2u;
  bool floating=patchID%23u==2u;
  float tip=0., tilt=0.;
  if(leaf) {
    // Volumes of leaves arch into the frame on both sides. The cleft
    // in the middle leaves a view along the path towards the light.
    float arch=randomAt(patchID*21u+7u);
    x+=side*(.23+.53*arch);
    y+=.81+1.42*arch-.61*cos(2.36*x+1.18*worldZ);
    float theta=6.283*s;
    float radius=(.081+.26*c)*sqrt(r);
    x+=.11*sail+radius*cos(theta)+.43*(a-.5);
    y+=radius*sin(theta)*.7+.39*(b-.5)+.22*sin(4.17*x)+.32*bank;
    z+=(h-.5)*.21;
    tip=h;
    tilt=.18;
  } else if(floating) {
    x+=(h-.5)*1.14;
    y+=s*2.09+.18*sin(time*.42+9.*r);
    z+=r-.5;
    tip=pow(r,3.);
    tilt=.25;
  } else {
    float bladeID=float(i%64u);
    // A tapered seed head with a spine and individual grains.
    tip=smoothstep(.64,.90,t);
    t=mix(t,.72+.28*pow(r,.77),step(36.,bladeID));
    float spread=(.003+.041*tip*(1.-pow(abs(2.*t-1.),4.)))*(.71+c);
    x+=t*t*(sail+.39*(j-.5)+side*.066)+spread*(h+s-1.);
    y+=t*tall-.046*t*t+.015*(h-.5);
    z+=.11*t*(b-.5)+spread*(r-.5);
    tilt=.49*t*t;
  }
  float sparkle=pow(randomAt(i*23u+5u),12.);
  float clump=sin(3.1*x+2.37*worldZ+wave)+cos(2.4*x-3.*y+3.7*worldZ);
  float fleck=.5+.5*cos(5.1*x-3.4*y+4.7*worldZ+.43*time);
  float sun=pow(smoothstep(-1.31,1.93,clump+.65*fleck),2.);
  float motes=pow(s,3.)*(.35+sparkle);
  float face=.16+.31*tip+.52*sun+.16*h;
  float glint=tip*tip*(sun+.27*fleck);
  vec3 green=mix(vec3(.026,.064,.051),vec3(.39,.52,.139),.32*face+.31*sun);
  vec3 highlight=mix(vec3(.45,.75,.78),vec3(1.,.836,.28),smoothstep(.12,.52,e));
  vec3 color=mix(green,highlight,clamp(glint*(.41+.65*j)+.32*sparkle,0.,1.));
  if (j>.93) color=mix(color,vec3(.19,.28,.98),.63);
  color=mix(color,vec3(.51,.32,.96),.76*smoothstep(.633,.81,gallery));
  float energy=smoothstep(.056,.221,gallery)*(1.-smoothstep(.752,.902,gallery));
  energy*=1.-.94*smoothstep(.33,.54,gallery)*(1.-smoothstep(.60,.78,gallery));
  float far=(1.-smoothstep(3.8,6.5,z));
  float soft=1.-smoothstep(.28,1.28,z);
  float radius=1.12+1.86*pow(h,4.)+.85*sparkle+tilt;
  float size=clamp(radius*(2.42/max(.24,z)),.76,16.)+soft*(2.+12.*r);
  float alpha=(leaf?.61:.73)*(1.-.63*soft);
  float gain=energy*far*(.48+.71*face+sparkle)*(.81+.47*tip);
  if (floating) { size*=1.64; gain*=.89*motes; alpha*=.31; }
  vec3 p=vec3(x-.15*sin(.85*cameraZ),y+.041*cos(2.1*cameraZ),z);
  p.y-=.073*travel;
  scatter(p,size,soft,color*gain*alpha,alpha*energy*far);
}
