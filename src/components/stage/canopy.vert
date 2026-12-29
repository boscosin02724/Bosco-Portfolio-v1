// Revisit the gold garden from ground level. Moving closer changes the
// overlap of five banks of stems, leaving air above the reading line.
layout(location=0) in vec3 packedPosition;
layout(location=1) in vec4 pigment;
layout(location=2) in vec4 brush;
layout(location=3) in vec2 leafOffset;
uniform float pixelScale;
uniform float gallery;
out vec4 paint;
out vec3 stroke;

void main() {
  float seed=brush.w;
  float gust, light, tuft, portrait;
  vec2 uv;
  vec3 p=specimen(packedPosition,leafOffset,2,uv,gust,light,tuft,portrait);
  float walk=smoothstep(.069,.835,gallery);
  float rise=smoothstep(.40,.78,gallery);
  float depth=p.z;
  float near=1.-smoothstep(.59,3.55,depth);
  float through=smoothstep(.58,.843,gallery);
  float z=depth+.46-.83*walk-2.78*through;
  float drive=sin(7.1*gallery);
  p.x*=.88;
  p.x+=.062*drive+.082*near*cos(7.*gallery+1.3*depth);
  p.y+=depth*(.03-.135*rise+.037*sin(6.4*uv.x+2.13*depth));
  p.z=z;
  if (z<.29) {gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
  vec2 q=p.xy/z-vec2(.15*drive,.105-.078*sin(12.*gallery));
  float open=length(q*vec2(1.2,2.4))+.066*tuft+.045*gust;
  float veil=smoothstep(.075,.314,gallery)*(1.-smoothstep(.728,.862,gallery))*smoothstep(.29,.62,z);
  float opacity=pigment.a*veil*(.08+.84*smoothstep(.17,.52,open));
  float sparkle=pow(seed,7.);
  float wave=.5+.5*sin(8.3*uv.x+4.8*uv.y+2.86*depth+.31*time);
  float response=influence(p,vec2(fract(seed*18.17),seed));
  float sun=exp(-3.1*abs(open-.51))*(.4+.61*wave);
  vec3 c=pigment.rgb*vec3(.48,.70,.51);
  c+=vec3(.013,.034,.069)*(1.-near);
  c+=vec3(.27,.21,.096)*sun*pow(pigment.g,2.);
  c+=sparkle*vec3(.29,.37,.31)*sun;
  c*=.69+.35*wave+.37*sun+.14*light+.79*response;
  c=mix(c,c*vec3(.71,.38,1.22)+vec3(.22,.083,.48)*pigment.g,smoothstep(.62,.781,gallery));
  float size=brush.x*31.875;
  float angle=brush.y*PI+.062*gust+response*.49;
  gl_PointSize=max(1.,pixelScale*min(3.35,depth/z)*(1.+.29*portrait)*(size+.57*response));
  stroke=vec3(cos(angle),sin(angle),max(.73,max(brush.z,.86/gl_PointSize)));
  paint=vec4(c*opacity,opacity);
  gl_Position=project(p);
}
