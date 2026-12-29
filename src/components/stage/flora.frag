uniform sampler2D world;
uniform vec2 viewport;
in vec4 ink;
in vec3 shape;
in float diameter;
out vec4 result;
void main() {
  vec2 v=gl_PointCoord*2.-1.;
  float feather=min(.71,2.2/max(diameter,1.));
  vec3 c=ink.rgb;
  float alpha=ink.a;
  if(shape.z>1.5){
    float r=length(v);
    if(r>=1.) discard;
    vec3 n=vec3(v,-sqrt(1.-r*r));
    vec3 ray=reflect(vec3(0.,0.,1.),n);
    float rim=1.-abs(n.z);
    float glint=pow(max(0.,dot(ray,normalize(vec3(-.59,-.71,.47)))),28.);
    float beam=exp(-squared((ray.y+.42+.33*ray.x)*5.4));
    float dark=exp(-squared((ray.x-.51*ray.y-.18)*4.5));
    vec2 uv=gl_FragCoord.xy/viewport;
    vec2 offset=v*vec2(1.,-1.)*diameter/viewport;
    vec3 through=texture(world,uv+offset*(.4+.6*r)).rgb;
    vec3 glaze=mix(ink.rgb,ink.bgr,.45+.45*ray.x);
    c=mix(through,vec3(.67,.81,1.),.59-.31*rim)+.19*glaze;
    c+=glaze*(.17*ray.y+.13*sin(5.*r+1.6*ray.z));
    c*=1.-.33*dark*(.3+rim);
    c+=.24*rim+.85*glint+.34*beam+.14*pow(r,9.);
    alpha*=(.52+.36*rim+.25*glint)*(1.-smoothstep(1.-feather,1.,r));
  } else {
    vec2 q=turn(shape.x)*v;
    q.y/=shape.y;
    float r=length(q);
    if(r>=1.) discard;
    float petal=.78+.22*cos(6.*atan(q.y,q.x));
    c*=.84+.26*(1.-r)+.14*q.x;
    c+=shape.z*vec3(.12,.064,.093)*pow(petal,4.);
    alpha*=1.-smoothstep(1.-feather,1.,r);
  }
  if(alpha<.05) discard;
  result=vec4(c*alpha,alpha);
}
