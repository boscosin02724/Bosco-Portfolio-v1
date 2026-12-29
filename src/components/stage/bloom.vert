// Each petal is a rolled 3D surface. The return colour depends on
// which part of this frame illuminates it, not a second video or still.
const vec4 flowers[10]=vec4[10](
  vec4(-.317,.037,.289,1.64),vec4(.331,-.091,.251,1.82),
  vec4(.167,.258,.219,2.43),vec4(-.064,-.289,.229,2.12),
  vec4(-.212,.297,.135,1.52),vec4(.439,.128,.107,1.32),
  vec4(-.421,-.171,.104,1.43),vec4(.284,-.332,.163,2.63),
  vec4(-.367,.235,.084,2.21),vec4(.029,.006,.344,2.98)
);
void main() {
  uint i=uint(gl_VertexID);
  int index=int(i%10u);
  float k=float(index);
  vec4 flower=flowers[index];
  float a=randomAt(i*17u), b=randomAt(i*17u+1u), c=randomAt(i*17u+2u);
  float d=randomAt(i*17u+3u), e=randomAt(i*17u+4u), g=randomAt(i*17u+5u);
  float v=mix(b,1.-b*b,step(.68,g));
  float u=a*2.-1.;
  float tier=floor(6.*pow(c,.78));
  float level=tier*.167;
  float n=5.+tier*1.22;
  float id=floor(d*n);
  float phi=(id+tier*.434)/n*TAU+.12*k;
  float phase=phi+2.3*k;
  float w=.82+.13*sin(phase*4.7)+.12*cos(phase*8.1);
  float r=.085+level*.73;
  float turnAngle=phi+.29*v+.12*sin(phase*3.71)+u*(.32+.21*sin(v*2.2))*(1.-.44*level);
  float crimp=.45*sin(14.*u+2.*phase)+.28*sin(28.*u+v+phase)+.17*sin(49.*u-phase);
  float fold=.023*crimp*v*v+.018*sin(7.*v+phi+2.*u);
  float radius=(r+.36*v*v-.048*u*u+.045*sin(4.*u+phase))*w+fold;
  float z=.38-.74*v+.39*level-.17*u*u+.072*sin(u*3.14+phi)+.43*pow(v,5.)+fold;
  vec3 p=vec3(radius*cos(turnAngle),radius*sin(turnAngle),z);
  float mist=pow(e,14.);
  p+=vec3(a-.5,d-.5,g-.5)*(.006+.36*mist);
  p.xy=turn(.37*k+time*(.029+.022*sin(k)))*p.xy;
  p.yz=turn(.29+.59*sin(k*3.87)+.09*cos(.27*time+k))*p.yz;
  p.xz=turn(.52*cos(3.9*k)+.082*sin(time*.391+k))*p.xz;
  float portrait=1.-smoothstep(.52,1.46,aspect);
  float grow=smoothstep(.09,.99,opening);
  vec2 center=flower.xy*vec2(aspect,1.);
  center.y+=axis-.493;
  center+=.011*vec2(sin(.41*time+k),cos(.26*time+k));
  vec2 image=clamp(vec2(.5+flower.x,.50-flower.y)+vec2(p.x,-p.y)*.14,0.,1.);
  vec3 dye=textureLod(film,image,0.).rgb;
  float l=dot(dye,vec3(.24,.67,.09));
  float highlight=pow(.5+.5*cos(6.*p.x+2.7*p.y+2.1*p.z+.55*time+phi),3.);
  float rim=pow(v,7.)+.51*pow(abs(u),8.);
  float facing=.57+.37*sin(phase*2.12+v*1.41-1.2*u);
  float sparkle=pow(randomAt(i*17u+7u),12.);
  float shadow=pow(.57+.43*sin(4.81*phase+1.92*z+2.75*v-.72*u),2.);
  float illuminated=(.085+.56*facing+.64*highlight+.98*rim+sparkle*.52)*(.28+.87*shadow);
  float amber=step(5.,k)*.67;
  vec3 petal=mix(vec3(.96,.027,.041),vec3(.97,.41,.21),amber);
  vec3 tint=mix(petal,vec3(1.,.842,.722),clamp(.19*highlight+.64*rim+.32*sparkle,0.,1.));
  tint=mix(tint,dye+.37*tint,.19+.19*l);
  float leave=smoothstep(.001,.314,gallery);
  float energy=illuminated*(.75+.55*l)*(.36+.91*g)*grow*(1.-smoothstep(.109,.29,gallery));
  // Near petals cross the lens first. The same movement carries us
  // between two banks of luminous grass.
  p*=flower.z*flower.w*(1.-.38*portrait)*(.27+.73*grow);
  p+=vec3(center*flower.w,flower.w);
  p.z-=1.98*leave;
  p.y+=leave*.16;
  float size=1.29+1.35*sparkle+4.95*mist+1.79*leave;
  float area=clamp(flower.z*3.6,.38,1.);
  float weight=energy*area*(1.-.76*mist)*(.88-.42*step(5.,k));
  scatter(p,size,mist,tint*weight*1.19,clamp(.68*weight,0.,1.));
}
