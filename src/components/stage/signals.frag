in vec3 ink;
flat in float kind;
flat in float glyph;
flat in float energy;
flat in float pixelSize;
out vec4 result;

// 3 by 5 pixel numerals. Only the occasional bright register displays
// one, with the remaining points resolving to crosses, ticks and dust.
float digit(vec2 p, int n) {
  const int tiles[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
  vec2 cell=p/1.7+vec2(1.5,2.5);
  if(any(lessThan(cell,vec2(0.))) || any(greaterThanEqual(cell,vec2(3.,5.)))) return 0.;
  int shift=14-int(cell.x)-3*int(cell.y);
  return float((tiles[n]>>shift)&1);
}
float line(float distance) {return 1.-smoothstep(.27,.93,distance);}
void main() {
  vec2 p=(gl_PointCoord-.5)*(pixelSize/ratio);
  vec2 d=abs(p);
  float hollow=max(d.x,d.y);
  float r=length(p);
  float mark=0.;
  if(kind<.41) {
    mark=line(min(d.x,d.y))*(1.-smoothstep(2.7+1.8*energy,3.6+1.8*energy,hollow));
  } else if(kind<.61) {
    float corner=6.4+1.9*energy;
    mark=line(abs(hollow-corner))*smoothstep(corner-3.6,corner-2.4,min(d.x,d.y));
    mark+=.68*(1.-smoothstep(.3,1.,r));
  } else if(kind<.79) {
    mark=1.-smoothstep(.44,.99+energy,hollow);
    mark+=.23*exp(-.25*r*r);
  } else if(kind<.88) {
    mark=line(d.y)*(1.-smoothstep(2.,5.,d.x));
    mark+=energy*line(abs(p.y-2.))*(1.-smoothstep(1.,2.,abs(p.x+1.)));
  } else if(kind<.955) {
    mark=line(abs(hollow-3.3))*.61+(.55+energy)*exp(-r*r);
  } else {
    mark=digit(p,min(9,int(glyph*10.)))+.17*exp(-.105*r*r);
  }
  result=vec4(ink*mark,0.);
}
