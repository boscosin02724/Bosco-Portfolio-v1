uniform float path;
uniform float exitPhase;
flat out vec2 tile;
flat out vec4 ink;
// Normalized bank coordinates and depths, paired with the flower groups.
const vec3 anchors[16]=vec3[16](
  vec3(.069,.431,2.38),vec3(.277,.562,1.65),vec3(.699,.584,2.22),vec3(.89,.571,1.55),
  vec3(.119,.593,1.61),vec3(.843,.668,1.38),vec3(.382,.614,2.17),vec3(.945,.461,2.34),
  vec3(.061,.57,1.61),vec3(.253,.517,1.65),vec3(.624,.582,2.59),vec3(.789,.589,1.81),
  vec3(.95,.614,2.16),vec3(.119,.722,1.38),vec3(.446,.603,2.5),vec3(.889,.57,1.55)
);
void main(){
  int i=gl_VertexID;
  vec3 a=anchors[i];
  vec3 packedPos=(a+vec3(.5625,.125,0.))/vec3(2.125,1.125,4.);
  vec2 uv;
  float gust,light,tuft,portrait;
  vec3 p=specimen(packedPos,vec2(128./255.),3,uv,gust,light,tuft,portrait);
  float approach=1.-smoothstep(.15,.57,path);
  float pass=smoothstep(.59,.88,path);
  p.x+=aspect*(.24*sin(PI*approach)-.19*pass+.026*sin(.48*time))*(1.-.54*p.z);
  p.y+=.24*approach*(p.z-1.67)-.12*sin(PI*approach)+.18*pass;
  p.z+=1.87*.61*approach-1.85*pass;
  float fade=smoothstep(.32,.49,path)*(1.-smoothstep(.59,.7,path))*(1.-smoothstep(.0,.23,exitPhase));
  if(portrait>.4 && i%2==1)fade=0.;
  float pulse=.5+.5*sin(time*.94+float(i)*4.1);
  int cell=i;
  float alpha=.35+.44*pulse;
  if(i<8){
    float id=float(i);
    p.xy+=p.z*vec2(.0028*sin(.58*time+id),.0014*cos(.49*time+id));
    float tick=floor(time*(5.1+.31*id)+id*.618);
    cell=(i+3*int(tick))%8;
    alpha=.65+.31*pulse;
  }
  ink=vec4(.94,1.,.91,1.)*(fade*alpha);
  tile=vec2(cell%4,cell/4);
  gl_PointSize=ratio*(i<8 ? 18.4 : i<13 ? 27. : 16.)*(1.-.21*portrait);
  gl_Position=project(p);
}
