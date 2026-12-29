// Draw the valley from back to front. Each tuft stays planted in world
// space as the camera follows the same path as meadow.vert.
uniform float budget;

void main(){
  uint i=uint(gl_VertexID);
  float f=float(i)/budget;
  float a=randomAt(i*11u),b=randomAt(i*11u+1u),c=randomAt(i*11u+2u);
  float glint=pow(c,12.);
  float zEye=approach(gallery);
  float reveal=smoothstep(.015,.77,opening);
  if(f<.19){
    float x=(a-.5)*(aspect+.4);
    float layer=floor(f*16.);
    float y=ridgeLine(x,layer)-.17*b*b;
    float size=1.06+.86*c;
    vec3 color=mix(vec3(.149,.316,.388),vec3(.54,.73,.81),glint);
    float strength=(.14+.39*(1.-b))*(.65+.35*sin(43.*x+17.*y));
    if(layer>2.){
      y=b*.62-.07;
      size=.88+1.85*glint;
      strength=(.095+.83*glint)*(.7+.3*cos(230.*x+.65*time));
      color=vec3(.76,.87,1.);
    }else{
      for(int j=1;j<3;j++)
        if(float(j)>layer && y<ridgeLine(x,float(j))) strength=0.;
    }
    vec2 xy=vec2(x,y)-skyline(gallery)+vec2(0.,axis-.5);
    float k=strength*reveal*(1.-smoothstep(.064,.27,gallery));
    scatter(vec3(xy,1.),size,0.,color*k,k*.8);
    return;
  }
  // Uniform sampling in inverse depth keeps the far bank finely resolved.
  uint seed=(i/16u)*13u;
  float r=randomAt(seed),s=randomAt(seed+1u),h=randomAt(seed+2u);
  float depth=1./(.132+1.32*(f-.19)+.63*smoothstep(.89,1.,f)+.032*s);
  float z=depth-zEye;
  if(z<.17){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
  float x=(r-.5)*(aspect+.19)*depth;
  float edge=shore(x,depth)+.012*(h-.5);
  if(edge<0.){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
  float y=-.414-.089*depth;
  float t=float(i%16u)/15.;
  float soft=1.-smoothstep(.27,.86,z);
  float size=1.27+.79*c;
  vec3 color;
  float alpha=.77;
  {
    float hill=sin(4.*x+2.3*depth)+.58*cos(7.5*depth-3.4*x)+.25*sin(22.*x+9.*depth);
    float bank=smoothstep(0.,.31,edge);
    y+=bank*(.073+.068*hill);
    float bloom=sin(13.*x+5.*depth)+cos(17.*depth-8.*x)+.54*cos(34.*x+19.*depth);
    float wind=sin(7.*x+5.*depth+.85*time)+.43*sin(time*1.37+13.*depth);
    float len=(.035+.11*h*h+.021*s)*(.58+.42*bank);
    bool flower=s>.93-.128*smoothstep(.25,1.7,bloom);
    if(flower)len+=.035;
    float stem=flower?min(1.,t*2.):t;
    x+=stem*stem*len*(.17*wind+.52*(s-.5))+.004*(b-.5);
    y+=stem*len+.003*(a-.5);
    float moon=.5+.5*sin(6.*x+3.3*depth+1.6*hill+.27*wind);
    color=mix(vec3(.012,.049,.049),vec3(.23,.405,.254),stem*moon);
    color+=vec3(.54,.67,.42)*pow(t,5.)*(.22+.56*moon+.36*glint);
    if(flower && t>.49){
      float angle=TAU*a;
      float petal=(.006+.009*h)*sqrt(b)*(.84+.16*cos(5.*angle));
      x+=cos(angle)*petal;
      y+=sin(angle)*petal*.67;
      color=mix(vec3(.95,.38,.51),vec3(1.,.86,.69),c)*(.45+.59*moon);
      size+=.98;
    }
  }
  float k=reveal*(1.-smoothstep(.129,.34,gallery))*(1.-soft*.76)*(1.-smoothstep(.95,1.,f));
  vec3 p=vec3(x-.15*sin(.85*zEye),y+.041*cos(2.1*zEye),z);
  p.y+=z*(axis-.444);
  size*=clamp(depth/z,.9,3.)*(.81+.42/depth);
  scatter(p,size+soft*7.,soft,color*k*alpha,k*alpha);
}
