in vec3 world;
in vec3 local;
flat in vec3 normal;
flat in vec4 material;
out vec4 result;
float cellNoise(vec2 p) {
  return fract(52.982*fract(dot(floor(p)+material.x,vec2(.06711056,.00583715))));
}
void main() {
  vec3 n=normal;
  vec3 view=normalize(vec3(eye,0.)-world);
  float r=material.x, value=material.z;
  float z=world.z;
  vec2 screen=world.xy/z;
  float angle=abs(screen.x);
  float facing=abs(dot(n,view));
  vec3 haze=vec3(.754,.807,.759);
  float falloff=1.-smoothstep(.11,1.54,angle);
  float h=screen.y;
  int kind=int(material.y);
  vec3 c;
  if(kind==5) {
    // Stacked silhouettes in the haze. The most distant buildings
    // almost disappear, while the nearer planes retain window lights.
    vec2 p=(abs(n.x)>.5 ? world.zy : world.xy)*vec2(21.,17.);
    float lamp=step(.77,cellNoise(p))*step(.54,fract(p.x))*step(.62,fract(p.y));
    float mist=smoothstep(4.,19.7,z);
    float white=.314+.22*value+.061*falloff+.106*n.x+.11*material.w;
    c=mix(haze*white,vec3(.856,.91,.839),mist*.86);
    float lattice=.046*step(.74,fract(p.x))+.037*step(.84,fract(p.y*.5));
    c+=.18*lamp*(1.-mist)+.108*smoothstep(-.15,.21,h)-lattice*(1.-mist);
    c+=.069*step(.5,fract(r+3.1*local.x))*(.65-mist);
  } else if(kind==4) {
    float fog=smoothstep(1.85,6.9,z);
    float brightness=.028+.16*r+.16*abs(n.y)+.092*max(n.x,0.);
    c=mix(vec3(.92,.98,1.1)*brightness,haze,fog*.94);
    c+=.085*pow(1.-facing,5.);
  } else {
    // Graphite, brushed rail edges and bright narrow light strips.
    float rim=pow(1.-clamp(facing,0.,1.),4.);
    vec2 plane=abs(n.y)>.5 ? local.xz : abs(n.x)>.5 ? local.yz : local.xy;
    vec2 dist=(1.-abs(plane))/max(fwidth(plane),vec2(.0001));
    float edge=1.-smoothstep(.12,1.16,min(dist.x,dist.y));
    float l=.016+.082*value+.029*r;
    float shine=max(0.,dot(n,normalize(vec3(-.51,-sign(world.y)*.68,.81))));
    float pickup=1.-smoothstep(.27,.67,abs(h));
    float highlight=pow(.5+.5*cos(4.7*world.z+5.*world.x+r*2.2+.17*time),4.);
    float directional=.41+1.18*shine+.21*abs(n.y);
    float band=.82+.36*step(.5,fract(4.17*world.z+material.w*17.));
    c=vec3(.82,.89,1.06)*l*directional*band*(.35+.95*pickup);
    c+=vec3(.68,.76,.83)*(.046*edge+.14*rim*highlight)*(.39+value)*pickup;
    c+=vec3(.09,.135,.14)*pow(pickup*falloff,4.)*shine;
    if(kind==0) {
      float join=1.-smoothstep(.002,.016,abs(fract(world.z*2.55+r)-.5));
      c*=1.-.67*join;
      float seam=1.-smoothstep(.0,.068,abs(abs(plane.x)-.84));
      c+=.091*seam*step(.28,r)*pickup;
      float vent=step(.54,fract(world.z*58.1))*step(.47,abs(plane.x))*step(.73,value);
      c*=1.-.55*vent;
      c+=.018*(cellNoise(vec2(plane.x,plane.y*.073)*190.)-.5);
    }
    if(kind==2) {
      float glint=pow(.5+.5*cos(world.z*5.2+phase*2.4+value*7.),6.);
      float fade=.68+.32*smoothstep(.68,2.7,z);
      c=vec3(.81,.975,1.)*(.11+.88*value+.94*glint)*fade;
    } else if(kind==3) {
      float glow=.44+.51*smoothstep(-.2,.95,sin(time*1.23+TAU*r));
      c=(r>.88 ? vec3(.97,.24,.115) : vec3(.31,.95,.914))*glow;
    }
    float mist=smoothstep(2.07,5.61,z)*(.39+.34*falloff);
    c=mix(c,haze,mist);
  }
  result=vec4(c,1.);
}
