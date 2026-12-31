float bell(float x, float spread) {
  return exp(-squared(x/spread));
}

// Signed distance to the logo. The normal is the direction of the closest cut.
float etching(vec2 p, out vec2 normal) {
  float d=1., s=1.;
  vec2 nearest=vec2(0.);
  for(int i=0;i<cut.length();i++){
    vec2 a=cut[i].xy,b=cut[i].zw,e=b-a,q=p-a;
    vec2 v=q-e*clamp(dot(q,e)/dot(e,e),0.,1.);
    if(dot(v,v)<d){ d=dot(v,v); nearest=v; }
    if((a.y>p.y)!=(b.y>p.y) && q.x<e.x*q.y/e.y)s=-s;
  }
  normal=nearest*s*inversesqrt(max(d,1e-9));
  return s*sqrt(d);
}

// Mirrored folds recede towards the horizon. Filter the converging filaments
// into a soft wash before they become finer than a pixel.
vec3 folds(vec2 q) {
  vec2 v=vec2(q.x,abs(q.y))*2.;
  float breath=1.56*time-.72;
  float narrow=1.-smoothstep(.42,1.68,aspect);
  v.x*=1.-.26*narrow;
  float angle=atan(v.x,max(v.y,.001));
  float rays=angle*clamp(aspect*155.,115.,280.)*(1.+.2*narrow);
  float phase=rays+1.35*sin(angle*3.+time*.84);
  float detail=1.-smoothstep(1.,3.1,fwidth(phase));
  float silk=.5+.5*cos(phase);
  float ribs=mix(.37,silk*silk,detail);
  float light=0.;
  float depth=.84;
  for(int i=0;i<5;i++){
    float beat=sin(breath-float(i)*.63);
    float span=depth*(.78+.07*beat);
    float x=v.x/span;
    float crest=depth*(.42+(.55+.056*beat)*exp(-x*x))+.014*beat;
    float along=(v.y-crest)/depth;
    float glow=bell(along,.21);
    float thread=bell(along,.065+.014*beat);
    light+=(.25*glow+(.32*glow+.68*thread)*ribs)*bell(x,1.57)*(.86+.14*beat);
    depth*=.635;
  }
  float edge=1.-.72*smoothstep(.57,1.18,abs(v.x));
  float clearCentre=smoothstep(.145,.43,v.y);
  float alpha=.205*light*edge*clearCentre;
  vec3 ink=vec3(.012,.016,.039)+vec3(.05,.062,.09)*exp(-dot(q,q)*8.);
  return mix(ink,vec3(.61,.72,1.),alpha);
}

// Premultiplied clear glass. Only the polished perimeter and the etched
// logo return appreciable light. The surface never changes curvature at rest.
vec4 clearGlass(vec2 p,float d,float aa){
  vec3 ice=vec3(.80,.88,1.);
  vec2 light=vec2(cos(time*.44-2.45),sin(time*.44-2.45));
  float angle=dot(p,light);
  float glint=pow(clamp(abs(angle),0.,1.),6.);
  float reflection=.021+.024*bell(angle+.59,.53);
  float edge=(.23+.48*glint)*bell(d-.44,.74)+(.04+.11*glint)*bell(d-2.1,1.4);
  float halo=.052*glint*bell(d,5.);
  float face=smoothstep(-.65,.65,d);
  float alpha=face*.09+edge+halo;
  vec3 color=ice*(face*reflection+edge+halo);
  if(dot(p,p)<.28){
    vec2 normal;
    float dist=etching(p,normal);
    float frost=1.-smoothstep(-aa,aa,dist);
    float sweep=bell(angle+.37*cos(1.43*time),.23);
    float line=(.5+.5*dot(light,normal))*bell(dist,.007+aa*.6);
    float mark=(frost*(.14+.105*sweep)+.065*line)*(1.-smoothstep(.095,.36,opening));
    color+=ice*mark;
    alpha+=mark;
  }
  return vec4(color,min(1.,alpha));
}
