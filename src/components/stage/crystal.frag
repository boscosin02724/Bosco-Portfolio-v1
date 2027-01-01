uniform sampler2D world;
uniform sampler2D grain;
uniform vec2 viewport;

in vec3 model;
in vec3 viewPoint;
in vec2 tile;
flat in int wall;
flat in float joined;
out vec4 result;

float gauss(float x) {return exp(-x*x);}
float luma(vec3 c) {return dot(c,vec3(.21,.71,.08));}
vec3 spectrum(float x) {
  return .53+.47*cos(TAU*(x+vec3(0.,.346,.682)));
}
// All the material coordinates are object-space. In particular, the veins
// at the two ends and the bubbles turn with the glass, even on the back.
float field(vec3 p) {
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 uv=(i.xy+f.xy+.5+vec2(17.,39.)*i.z)/256.;
  return mix(texture(grain,uv).r,texture(grain,uv+vec2(17.,39.)/256.).r,f.z);
}
float strata(vec3 p) {
  mat3 twist=mat3(.0,.8,.6, -.8,.36,-.48, -.6,-.48,.64);
  float a=.51*field(p);
  p=twist*p*2.14+7.34;
  a+=.264*field(p);
  p=twist*p*2.08+11.47;
  a+=.146*field(p);
  return a+.08*field(2.07*p);
}
vec3 studio(vec3 r) {
  vec3 light=mix(vec3(.029,.042,.076),vec3(.29,.37,.49),.5-.5*r.y);
  float window=gauss((r.x+.46*r.y-.29)*6.3);
  float bar=gauss((r.y+.65-.22*r.x)*19.);
  float panel=gauss((r.x+.84+.1*r.z)*23.);
  float sun=gauss((r.y-.28-.37*r.x)*34.);
  float arch=gauss((r.x+.18*r.y-.69)*18.);
  light+=vec3(.72,.86,1.)*(window*.57+bar*2.3+arch*.63);
  light+=vec3(1.,.909,.756)*(panel*1.8+sun*1.45);
  light*=1.-.92*gauss((r.y-.15+.26*r.x)*12.);
  return light;
}
void edge(inout vec3 nearest,vec2 a,vec2 b) {
  vec2 e=b-a;
  vec2 n=normalize(vec2(e.y,-e.x));
  float d=abs(dot(n,model.xy-a));
  // An interior seam recedes into the common face as the walls touch.
  d+=.045*joined;
  if(d<nearest.z) nearest=vec3(n,d);
}
vec3 splitRay(vec2 q,vec2 dispersion) {
  return vec3(texture(world,q+dispersion).r,texture(world,q).g,texture(world,q-dispersion).b);
}

// Intersect an internal ray with the extruded outline and both apertures.
// A ray escaping through a polished side sees a different
// part of the room from a parallel ray crossing the front and back faces.
vec3 glassInterior(vec3 source,vec3 incident,vec2 uv,vec2 metric,vec3 original) {
  vec3 inside=incident;
  inside.xy=turn(-attitude.z)*inside.xy;
  inside.yz=turn(-attitude.y)*inside.yz;
  inside.xz=turn(-attitude.x)*inside.xz;
  float limit=(sectionDepth-source.z*sign(inside.z))/max(.0001,abs(inside.z));
  vec2 rear=source.xy+limit*inside.xy;
  float distance=limit;
  vec3 endNormal=vec3(0.,0.,sign(inside.z));
  float edge2=1.;
  for(int i=0;i<contour.length();i++){
    vec2 a=contour[i].xy, e=contour[i].zw-a;
    vec2 normal=vec2(e.y,-e.x);
    float div=dot(normal,inside.xy);
    vec2 b=a-source.xy;
    if(div>.00001){
      float ray=dot(normal,b)/div;
      float u=dot(vec2(inside.y,-inside.x),b)/div;
      if(ray>.00004 && ray<distance && u>=0. && u<=1.){
        distance=ray;
        endNormal=vec3(normalize(normal),0.);
      }
    }
    vec2 delta=rear-a;
    vec2 closest=delta-e*clamp(dot(delta,e)/dot(e,e),0.,1.);
    edge2=min(edge2,dot(closest,closest));
  }
  float fold=1.-abs(endNormal.z);
  float rearLight=exp(-edge2*53000.);
  float incidence=clamp(dot(inside,endNormal),0.,1.);
  float tir=1.-smoothstep(.67,.81,incidence);
  vec3 bounce=orient(reflect(inside,endNormal));
  vec3 reflected=studio(bounce);
  vec3 iris=spectrum(.26+.37*bounce.y+.57*distance);
  float beyond=plinth.x*distance;
  vec2 q=uv+metric*beyond*(incident.xy+bounce.xy*.29);
  vec3 echo=splitRay(q,.008*metric*bounce.xy);
  float edge=abs(distance-limit);
  float flare=gauss((edge-.009)*106.)+.63*gauss((edge-.028)*142.);
  float rail=gauss((distance-.019)*108.)+.74*gauss((distance-.042)*98.);
  float rainbow=gauss((edge-.056)*19.);
  vec3 scatter=reflected*.43+.11*echo+.16*iris*rainbow;
  scatter+=vec3(.69,.8,.97)*(.38*flare+.42*rail);
  scatter*=.62+.38*gauss((distance-.104)*12.);
  vec3 lens=mix(original,original*.55+scatter,fold*(.58+.42*tir));
  lens+=vec3(.57,.71,.93)*.33*rearLight*(1.-fold);
  return lens;
}

void main(){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec3 V=normalize(viewPoint);
  vec3 n=normalize(cross(dFdx(viewPoint),dFdy(viewPoint)));
  n*=dot(n,V)>0.?-1.:1.;
  vec3 nearest=vec3(0.,0.,5.);
  if(joined<1.){
    edge(nearest,north.xy,north.zw);
    edge(nearest,north.zw,south.zw);
    edge(nearest,south.zw,south.xy);
    edge(nearest,south.xy,north.xy);
  }
  float seamDistance=nearest.z;
  if(wall<4 && gallery>.05){
    bool filled=false;
    float best=2.;
    vec2 delta=vec2(0.);
    for(int i=0;i<contour.length();i++){
      vec2 a=contour[i].xy,b=contour[i].zw,e=b-a,q=model.xy-a;
      vec2 v=q-e*clamp(dot(q,e)/dot(e,e),0.,1.);
      if(dot(v,v)<best){best=dot(v,v);delta=v;}
      if((a.y>model.y)!=(b.y>model.y) && q.x<e.x*q.y/e.y)filled=!filled;
    }
    float gap=(filled?1.:-1.)*sqrt(best)+.23*(1.-smoothstep(.05,.118,gallery));
    if(gap<0.)discard;
    if(gap<nearest.z)nearest=vec3((filled?-1.:1.)*delta*inversesqrt(max(best,1e-10)),gap);
  }
  bool side=wall>=0;
  float d=side ? sectionDepth-abs(model.z) : nearest.z;
  vec3 outward=orient(side ? vec3(0.,0.,sign(model.z)):vec3(nearest.xy,0.));
  float bevel=1.-smoothstep(0.,.012,d);
  float feather=max(.00045,min(.007,fwidth(d)*.47));
  // Keep the moving panes diffuse until the silhouette has closed.
  float satin=1.-smoothstep(.135,.18,gallery);
  float cut=mix(.63,1.,joined)*(1.-.52*satin);
  vec3 normal=normalize(n+outward*(.94*bevel+.055*exp(-31.*d))*cut);
  vec3 ray=reflect(V,normal);
  float facing=abs(dot(normal,V));
  float fresnel=.052+.948*pow(1.-facing,3.5);
  vec3 lamp=studio(ray);
  vec3 internal=studio(refract(V,normal,.67)*vec3(1.,-1.,-1.));
  vec3 tint=spectrum(.22+.31*ray.y+.09*ray.x+.035*sin(time*.47)+3.*model.z);
  vec2 metric=vec2(1./aspect,-1.);
  vec3 refracted=refract(V,normal,.674);
  float signature=smoothstep(.495,.56,gallery)*(1.-smoothstep(.58,.66,gallery));
  float travelDepth=plinth.x*(side?.087:mix(.167,.133,signature));
  vec2 shift=(refracted.xy-V.xy)*travelDepth/max(.46,abs(refracted.z));
  vec2 bend=shift*metric;
  vec2 dispersion=(.057+.21*bevel+.064*signature)*bend*(1.-.72*satin);
  vec3 transmitted=splitRay(uv+bend,dispersion);
  vec3 secondary=splitRay(uv-.77*bend,-dispersion*1.4);
  float prism=pow(1.-facing,1.9);
  float wallLight=side?1.:0.;
  float gleam=.54+.33*cos(17.*ray.x-2.*ray.y)+.13*cos(7.*ray.z+5.*model.x);
  vec3 edgeColor=mix(vec3(.86,.94,1.),.35+tint*.93,.27+.43*prism);
  vec3 clear=transmitted*mix(vec3(.89,.956,.989),vec3(.66,.769,.9),wallLight);
  clear*=1.-mix(.37,.045,satin)*bevel;
  clear+=secondary*(.016+.079*wallLight+.048*bevel);
  float solid=smoothstep(.107,.143,gallery)*(1.-smoothstep(.65,.695,gallery));
  if(solid>0.) clear=mix(clear,glassInterior(model,refracted,uv,metric,clear),solid);
  clear+=lamp*(.077+fresnel*.62+wallLight*.193)+internal*(.033+wallLight*.093);
  clear*=1.-mix(.15,.02,satin)*wallLight;
  clear+=vec3(.006,.013,.021)+edgeColor*prism*.138;
  // A secondary internal reflection just inside the cut edge. Filter the
  // narrow light bands so they stay intact while moving through a pixel.
  float lip=gauss((d-.0018)/(.0013+feather));
  float glint=gauss((d-.0108)/(.0009+feather));
  float black=gauss((d-.0061)/(.0018+feather));
  vec3 polished=clear*(1.-.57*black);
  polished+=edgeColor*((.42+.79*gleam)*lip+(.16+.39*gleam)*glint);
  polished+=edgeColor*.14*gauss((d-.021)/(.001+feather));
  // One soft reflection across each moving cut, quieter at internal joins.
  float seam=side ? (wall<4?1.:0.) : 1.-smoothstep(.0,.005,seamDistance-d);
  float sheen=(.15+.22*gleam)*gauss((d-.0015)/(.0027+feather))+.065*gauss(d/.012);
  vec3 pearl=vec3(.81,.91,1.);
  vec3 softEdge=mix(clear,texture(world,uv).rgb+.095*pearl,wallLight*.62);
  softEdge+=pearl*sheen*(1.-.56*seam);
  clear=mix(polished,softEdge,satin);
  vec4 art=habitats(gallery,model);
  vec3 c=clear;
  if(dot(art,vec4(1.))>.001){
    vec3 p=model;
    float relief=strata(p*11.);
    float flake=strata(p*59.);
    float cutStone=strata(p*vec3(21.,32.,41.)+.55*relief);
    float fault=abs(sin(27.*p.x-18.*p.y+6.2*cutStone+2.18*flake));
    vec2 slope=vec2(dFdx(cutStone),dFdy(cutStone));
    vec3 stoneNormal=normalize(normal+vec3(slope*vec2(5.6,-5.6),0.));
    float rockLight=.22+.78*max(0.,dot(stoneNormal,normalize(vec3(-.47,-.79,-.54))));
    float vein=pow(1.-fault,7.)*smoothstep(.35,.61,flake);
    vec3 stone=vec3(.122,.119,.151)*(.26+1.41*flake+1.24*cutStone)*rockLight;
    stone+=vec3(.45,.49,.66)*(vein*.78+pow(flake,5.9)*1.35);
    stone+=vec3(.12,.116,.21)*gauss((cutStone-.65)*26.)*rockLight;
    vec3 glass=clear+.075*internal+.087*edgeColor;
    // Moss on clear material and thin, staggered seams of laminated glass.
    if(art.x>0.){
      float moss=smoothstep(.42,.74,mossPatch(p)+.67*(relief-.5)+.36*(flake-.5));
      vec3 patina=mix(vec3(.051,.078,.02),vec3(.61,.69,.209),pow(flake,1.8));
      patina*=.65+rockLight*.69;
      vec2 fold=abs(fract(vec2(p.x+p.z*.7,p.y)*10.)-.5);
      float joint=.5-max(fold.x,fold.y);
      vec3 block=glass*vec3(.84,1.04,.86)+vec3(.098,.16,.034)*relief;
      block+=vec3(.7,.98,.64)*(.27*gauss(22.*joint)+.18*gauss((d-.044)*471.));
      c=mix(c,mix(block,patina,moss*.93),art.x);
    }
    if(art.y>0.){
      float split=iceLine(p)+.203*(cutStone-.5);
      float ice=smoothstep(-.117,.11,split);
      vec3 frost=mix(vec3(.09,.162,.38),vec3(.73,.867,1.06),smoothstep(.21,.72,relief));
      frost+=spectrum(.35+flake*.57)*.105+vein*.23;
      vec3 water=mix(glass*vec3(.8,.93,1.12),frost,.65)+.08*lamp;
      vec3 seam=vec3(.145,.082,.246)*gauss(split*9.);
      c=mix(c,mix(stone,water,ice)+seam,art.y);
    }
    if(art.z+art.w>0.){
      // The refractive index varies along the ribs. The last material
      // softens those ribs into a flowing, oil-on-water surface.
      float flowing=art.w;
      float flow=strata(p*5.7+vec3(.1*time,.174*time,0.)+.57*relief);
      float trail=5.1*p.y+1.87*p.x+5.8*flow+relief*1.1+.092*time;
      float angle=trail+1.4*ray.x+.46*ray.y;
      vec3 oil=spectrum(.55*angle+.17*ray.z);
      float facet=pow(.5+.5*sin(4.*angle+.37*sin(12.*trail)),4.);
      float ribs=p.x+.373*p.y-.22*p.z+.004*relief;
      float stripe=.5+.5*cos(551.*ribs);
      float grooveLight=field(vec3((p.x+.373*p.y-.22*p.z)*151.,p.y*2.5,p.z*8.));
      float vignette=.41+.55*gauss((p.x+.37)*4.5);
      float ribbed=(1.-smoothstep(-.32,.065,p.x))*(1.-flowing);
      float film=.17+.62*gauss((sin(3.17*angle)-.36)*2.3);
      vec3 prismColor=mix(vec3(.032,.048,.084),vec3(1.,1.07,1.1),facet);
      prismColor=mix(prismColor,oil,film);
      prismColor*=.63+.45*smoothstep(.21,.68,relief);
      prismColor+=studio(orient(normalize(vec3(cos(trail),sin(angle),flow-.47))))*.31;
      vec3 rods=mix(vec3(.057,.068,.125),vec3(.88,.95,1.),grooveLight);
      rods+=vec3(.45,.43,.51)*pow(stripe,3.)+.17*oil;
      prismColor=mix(prismColor,rods,ribbed*vignette*.78);
      vec3 crystal=mix(glass,prismColor+glass*.25,mix(.76,.32,wallLight));
      crystal*=1.-.44*black;
      crystal+=.58*lip+.18*glint;
      // A band of amber light falls through the last lavender flutes.
      float sky=p.y+.06*(flow-.5)+.043*p.x;
      vec3 rose=mix(vec3(.88,.935,1.07),vec3(1.11,.657,.289),smoothstep(-.48,-.389,sky));
      rose=mix(rose,vec3(1.05,.374,.564),smoothstep(-.393,-.324,sky));
      rose=mix(rose,vec3(.43,.269,.67),smoothstep(-.326,-.167,sky));
      float groove=.33*field(vec3(p.x*169.,p.y*3.,23.))+.25*stripe;
      vec3 petals=mix(rose,vec3(.886,.9,1.),groove)+.19*glass;
      vec3 liquid=mix(crystal*vec3(1.18,.94,1.08)+.18*rose,petals,1.-smoothstep(-.36,-.056,p.y));
      float garden=smoothstep(.54,.78,gardenPatch(p)+.47*(relief-.5));
      garden*=smoothstep(.006,.19,abs(p.x+p.y-.078));
      liquid+=vec3(.53,.098,.018)*gauss((p.y+.53*p.x-.162)*14.);
      liquid=mix(liquid,stone*vec3(1.43,1.,1.11)+vec3(.21,.096,.18)*flake,garden*.9);
      c=mix(c,crystal,art.z);
      c=mix(c,liquid,art.w);
    }
  }
  // At a grazing angle preserve the reading line through the thick edge.
  float optical=signature*(.14+.39*wallLight+.27*prism);
  c=mix(c,texture(world,uv).rgb,optical*(1.-.72*lip));
  result=vec4(c,1.);
}
