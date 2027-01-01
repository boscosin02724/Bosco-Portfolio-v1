float bell(float x, float spread) {
  return exp(-squared(x/spread));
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

// Evaluate the moving profile in screen pixels so even the oblique cuts
// retain a fine polished edge while the pane changes aspect ratio.
float logoDistance(vec2 sheetUV,vec2 grad,float morph,out vec2 normal) {
  float best=1e10, side=1.;
  vec2 nearest=vec2(0.);
  for(int i=0;i<cut.length();i++){
    vec4 edge=mix(cut[i],joined[i],morph);
    // Keep the opposing tips apart until the four quadrants meet.
    vec2 offset=quadrant[i]*.026*(4.*morph*(1.-morph));
    edge+=offset.xyxy;
    vec2 e=(edge.zw-edge.xy)/grad;
    vec2 q=(sheetUV-edge.xy)/grad;
    vec2 v=q-e*clamp(dot(q,e)/max(dot(e,e),1e-8),0.,1.);
    if(dot(v,v)<best){ best=dot(v,v); nearest=v; }
    if((edge.y>sheetUV.y)!=(edge.w>sheetUV.y) && q.x<e.x*q.y/e.y)side=-side;
  }
  normal=nearest*side*inversesqrt(max(best,1e-8));
  return -side*sqrt(best);
}

vec4 frostedMark(vec2 local,float d,vec2 normal){
  vec2 light=vec2(cos(time*.44-2.45),sin(time*.44-2.45));
  float sweep=bell(dot(local-.5,light)+.43*cos(1.43*time),.29);
  float glint=(.5+.5*dot(light,normal))*bell(d-.38,.78);
  float alpha=smoothstep(-.64,.64,d)*(.36+.28*sweep+.27*glint);
  return vec4(vec3(.82,.89,1.)*alpha,alpha);
}
