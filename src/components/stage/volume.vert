// Sparse banks of film-lit dust span the space from the projector
// to the garden. A stable world position lets the lens pass each bank.
void main(){
  uint id=uint(gl_VertexID);
  uint group=(id/32u)*5u;
  float a=randomAt(group), b=randomAt(group+1u), ring=randomAt(group+2u);
  float r=randomAt(17u*id), s=randomAt(17u*id+1u), t=randomAt(17u*id+2u);
  float hot=pow(randomAt(17u*id+3u),9.);
  float nearFilm=1.-smoothstep(.02,.32,gallery);
  float walk=smoothstep(.58,.921,gallery);
  float flight=4.*walk*(1.-walk);
  float worldZ=.21+4.94*b+.18*(r-.5);
  float z=worldZ-3.43*walk-1.9*smoothstep(.015,.33,gallery)*(1.-smoothstep(.35,.57,gallery));
  float angle=TAU*a+.092*(s-.5);
  vec2 ray=vec2(cos(angle),sin(angle));
  float radius=.41+.57*ring+.086*sin(7.*angle+2.5*worldZ)+.09*(t-.5);
  vec2 wall=ray/max(abs(ray.x),abs(ray.y));
  vec2 position=mix(wall,ray,.26+.68*walk)*radius*vec2(aspect,1.);
  position+=.014*vec2(sin(time*.46+worldZ*4.),cos(time*.39+angle*7.));
  position+=vec2(.093*sin(5.*walk),.057*sin(7.*walk));
  if (z<.17 || z>4.2){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
  vec2 uv=position/z*vec2(1./aspect,-1.)+vec2(.5,axis);
  vec3 filmColor=textureLod(film,sourceUV(.5+.76*(uv-.5)),0.).rgb;
  float contrast=dot(filmColor,vec3(.23,.69,.08));
  float flicker=.57+.43*sin(7.*worldZ+angle*8.+.55*time);
  float beam=pow(flicker,3.)*(.36+.64*t);
  float veil=smoothstep(.17,.61,z)*(1.-smoothstep(2.34,4.2,z));
  float blur=1.-smoothstep(.43,1.33,z);
  float extent=smoothstep(.14,.39,length(uv-.5));
  float strength=smoothstep(.12,.93,opening)*.26*nearFilm*(.23+.77*extent);
  vec3 back=mix(vec3(.135,.17,.24),filmColor+.16,.25+.62*contrast);
  vec3 path=mix(vec3(.46,.74,.39),vec3(.58,.41,1.),smoothstep(.618,.792,gallery));
  path=mix(path,vec3(.91,.91,1.),hot*.82);
  float transition=flight*flight;
  vec3 color=back*strength*(.16+.63*beam+.6*hot)+path*transition*(.17+.51*beam+.36*hot);
  float size=(.95+.85*t+hot*1.77)*clamp(1.58/z,.65,3.5)+blur*6.*s;
  scatter(vec3(position,z),size,blur,color*veil*(1.-.63*blur),veil*(strength+transition)*.5);
}
