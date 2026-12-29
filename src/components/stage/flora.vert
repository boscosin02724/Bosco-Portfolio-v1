layout(location=0) in vec3 anchor;
layout(location=1) in vec3 up;
uniform float gallery;
uniform vec2 viewport;
out vec4 ink;
out vec3 shape;
out float diameter;
void main() {
  float id=float(gl_InstanceID);
  float i=float(gl_VertexID);
  float seed=hash(id+254.11), j=hash(id+3.412), k=hash(id+184.371);
  float f=id*61.+i;
  float a=hash(f+.262), b=hash(f+11.652), c=hash(f+9.803);
  vec3 root=anchor*vec3(1.,1.,sectionDepth);
  vec4 w=habitats(gallery,root);
  float channel=1.-smoothstep(.033,.115,abs(root.x+root.y-.005));
  float topGap=1.-smoothstep(.038,.122,abs(root.y-.146));
  float open=1.-.84*max(channel,topGap*(1.-smoothstep(-.28,-.12,root.x)));
  float green=w.x*smoothstep(.34,.74,mossPatch(root)+.33*(seed-.5));
  float crack=iceLine(root);
  float violet=w.y*exp(-squared((crack+.091)*11.3));
  float foam=w.y*smoothstep(.094,.452,crack);
  float bloom=w.w*smoothstep(.44,.77,gardenPatch(root)+.29*(j-.5));
  bloom*=1.-.94*smoothstep(.17,.44,root.x)*smoothstep(.03,.2,-root.y);
  bloom*=.29+.71*smoothstep(.021,.143,abs(root.x+root.y-.054));
  bool bubble=gl_VertexID==0 && foam>.04 && seed>.49;
  float power=bubble?foam:green+violet+bloom;
  float life=smoothstep(.32*k,.62+.37*k,power);
  if(life<.006) {gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
  vec3 point=root;
  float radius;
  if(bubble){
    radius=(.004+.043*pow(j,4.8))*life*(.62+.38*foam);
    point+=up*radius*(.17+.68*k);
    point.y-=.005*sin(time*.98+seed*11.);
    ink=vec4(mix(vec3(.4,.66,1.),vec3(1.,.56,.82),k),life);
    shape=vec3(0.,1.,2.);
  }else{
    // The end of each shoot opens into a mound of smaller florets.
    float lilac=(violet+bloom)/max(.0001,power);
    float branch=pow(seed,2.);
    float length=(.008+.043*branch+.014*j)*mix(1.,1.19,lilac)*life*open;
    float phi=i*2.399963+19.*j;
    float t=(i+.5)/56.;
    float shoot=.18+.82*sqrt(t);
    float spread=sqrt(1.-squared(2.*t-1.))*(.017+.026*j)*life*(.5+.66*seed)*open;
    vec3 x=abs(up.z)>.1?vec3(1,0,0):vec3(-up.y,up.x,0);
    vec3 y=cross(up,x);
    vec3 dir=x*cos(phi)+y*sin(phi);
    vec3 stem=up+vec3(.31*sin(46.*seed+.92*time),-.36,.28*cos(16.*j));
    point+=stem*shoot*length+dir*spread*(.71+.54*b);
    point+=vec3(.0045*(a-.5),-.005*b,.005*(c-.5))*life;
    float sun=.5+.5*dot(orient(normalize(stem*.68+dir*.67)),normalize(vec3(-.52,-.63,-.57)));
    float shade=(.18+.67*shoot+.31*sun)*(.57+.63*a)*(.54+.62*sun);
    vec3 leaf=mix(vec3(.083,.134,.018),vec3(.757,.948,.226),pow(.44*j+.56*t,2.5));
    leaf=mix(leaf,vec3(.97,.976,.712),smoothstep(.935,1.,c)*t);
    vec3 rock=mix(vec3(.078,.022,.161),vec3(.623,.578,.969),j*t+.16);
    vec3 flower=mix(vec3(.612,.32,.886),vec3(1.,.528,.723),.5+.5*sin(root.x*13.+root.y*8.+seed*3.));
    flower=mix(flower,vec3(.86,.885,1.12),smoothstep(.37,.96,k));
    flower=mix(vec3(.197,.164,.254),flower,.24+.76*shoot);
    vec3 hue=(leaf*green+rock*violet+flower*bloom)/power;
    float stamen=smoothstep(.963,1.,c)*shoot;
    hue+=vec3(.73,.61,.34)*stamen;
    ink=vec4(hue*shade+.06*sun*sun,life);
    radius=(.0021+.0027*c+.0018*branch)*(.56+life*.44)*mix(.82,1.,lilac);
    shape=vec3(phi+attitude.z,.29+.28*b+.25*lilac,lilac);
  }
  vec3 p=sculpture(point);
  diameter=2.*radius*plinth.x*viewport.y/p.z;
  gl_Position=onFilm(p);
  gl_PointSize=clamp(diameter,1.,164.);
}
