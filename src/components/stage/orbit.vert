uniform float density;
uniform float pass;
out vec3 light;
void main(){
  float id=float(gl_VertexID);
  float u=hash(id+13.),v=hash(id+357.),w=hash(id+567.);
  float n=hash(id+1007.)+hash(id+9876.)-1.;
  float a=u*TAU;
  float flare=pow(hash(id+671.),65.);
  float power;
  vec3 p;
  if(pass<.5){
    // Dust collects in separate spiral filaments above the smooth discs.
    float side=mod(id,2.)*2.-1.;
    float r=.33+3.95*v;
    float spin=side*time*.125/(.65+r);
    a+=spin;
    float arm=cos(4.*a-5.4*r-2.*spin+.43*sin(8.*a+2.*r));
    float cloud=pow(.5+.5*arm,8.);
    float fold=.021*sin(4.*a+r*3.+time*.13);
    p=vec3(r*cos(a),side*(1.05+fold+.11*n*w),3.38+r*sin(a));
    power=(.035+.26*cloud+.22*flare)*(.22+w)*(1.-smoothstep(2.,4.3,r));
    power*=smoothstep(.4,.88,r);
  }else if(pass<1.5){
    float lane=floor(4.*v);
    float r=.82+lane*.17+n*(.06+w*w*.54);
    a+=time*(.15+.04*lane)+r*1.7;
    p=vec3(r*cos(a)*min(1.,aspect),r*sin(a),-3.65+.72*lane+.23*sin(a*3.+time*.3)+n*.34);
    p.xy=turn(.18*travel)*p.xy;
    power=(.12+.4*w+.4*flare)*(.73+.27*cos(5.*a+3.*r));
  }else{
    p=vec3((u-.5)*10.,(v-.5)*6.,w*15.-7.);
    p.xy=turn(time*.012)*p.xy;
    power=.13+.93*flare;
  }
  p.z+=7.*(1.-travel);
  p.xy+=eye;
  gl_Position=vec4(2.*p.x/(pass<.5?1.:aspect),2.*p.y,.95*p.z-.32,p.z);
  float size=clamp(3./max(.1,p.z),.65,2.6);
  float diameter=pass<.5 ? 1.04+.62*w+1.85*flare : 1.35+2.3*flare;
  gl_PointSize=clamp(diameter*density*size,1.,9.);
  light=mix(vec3(.32,.51,.96),vec3(.94,.96,1.),.23+.56*flare+.21*w)
    *power*smoothstep(.28,1.55,p.z)*(.84+.16*sin(time*1.1+id));
}
