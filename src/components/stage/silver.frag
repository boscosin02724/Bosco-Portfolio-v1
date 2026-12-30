uniform float opening;
uniform float gallery;
uniform int kind;
uniform vec4 stone;
uniform vec2 pointer;
in vec3 position;
in vec3 local;
in float profile;
flat in int band;
flat in vec3 normal;
out vec4 result;

vec3 landscape(vec3 ray,float roughness){
  vec2 uv=vec2(.5+atan(ray.x,ray.z)/TAU,.535-.46*ray.y);
  return textureLod(landscapeMap,uv,roughness).rgb;
}
float strip(float x,float width){
  return exp(-squared(x/width));
}
void main(){
  float alpha=smoothstep(.045,.79,opening)*smoothstep(.2,.56,position.z)*(1.-smoothstep(.052,.094,gallery));
  if(kind<0){
    float ao=exp(-dot(local.xy,local.xy)*4.7);
    result=vec4(.008,.016,.022,1.)*alpha*ao*.85;
    return;
  }
  vec3 view=normalize(-position);
  vec3 tint;
  float rise=smoothstep(-.76,.48,local.y);
  vec3 sun=normalize(vec3(-.72,.37,-.48)+vec3(pointer*.082,0.));
  if(kind==0){
    vec3 n=normalize(local);
    float nv=dot(n,view);
    if(nv<=0.)discard;
    vec3 ray=reflect(-view,n);
    vec3 path=refract(-view,n,.69);
    vec3 exitNormal=normalize(n-2.*dot(n,path)*path);
    vec3 bent=refract(path,-exitNormal,1.449);
    vec3 env=landscape(ray,2.9);
    vec3 inside=landscape(bent,3.6);
    float rim=pow(1.-nv,3.);
    tint=inside*vec3(.31,.48,.39)+env*(.18+.53*rim);
    tint+=mix(vec3(.28,.34,.14),vec3(.16,.235,.107),rise);
    tint+=vec3(.44,.49,.19)*strip(local.y+.47,.29)*(.7+.3*n.x);
    tint+=vec3(.98,.87,.52)*(1.4*strip(length(ray-sun),.095)+strip(length(ray+sun),.21));
    if(stone.w==1.)tint=tint*vec3(1.,.66,.44)+vec3(.32,.101,.01);
    if(stone.w==2.)tint=tint*vec3(.42,.87,1.)+vec3(.015,.085,.125);
    tint+=vec3(.31,.35,.28)*rim;
    alpha*=.71+.25*rim;
  }else{
    vec3 n=faceforward(normal,-view,normal);
    // A soft roll across each cut catches long, narrow highlights.
    vec3 N=normalize(n+local*(.08+.07*profile));
    vec3 ray=reflect(-view,N);
    vec3 sky=landscape(ray,2.);
    vec3 interior=landscape(refract(-view,N,.68),2.8);
    float facing=max(0.,dot(N,view));
    float fresnel=pow(1.-facing,3.);
    float h=ray.y+.23*ray.x+.045*pointer.x+.018*sin(time*.4);
    vec3 silver=mix(vec3(.11,.13,.12),vec3(.52,.64,.76),smoothstep(-.48,.95,h));
    vec3 spectrum=.5+.5*cos(vec3(0.,2.1,4.2)+h*9.+profile*3.6+ray.z*4.);
    vec3 metal=.47*silver+.55*sky+.12*spectrum;
    metal+=vec3(.82,.91,1.)*(.54*strip(h-.36,.13)+.53*strip(h-.51,.04));
    metal+=vec3(1.,.76,.44)*(.64*strip(h+.19,.095)+.26*strip(h+.41,.024));
    float glint=strip(length(ray-sun),.24);
    metal+=vec3(1.,.93,.78)*glint*1.36;
    vec3 bronze=vec3(.59,.34,.18)*(.44+.56*spectrum.r);
    if(kind==1){
      tint=mix(metal,bronze,band==3 ? .51 : .21);
      if(band>=4)tint*=.74;
      tint+=vec3(.57,.69,.74)*strip(profile,.15)*(.39+.50*fresnel);
      tint*=mix(.57,1.,smoothstep(-.48,.36,dot(local,view)));
    }else{
      vec3 pane=.28*interior+.41*metal+.18*spectrum+.11*bronze;
      pane+=vec3(.17,.12,.055)*(1.-profile);
      if(band==5){
        tint=mix(pane,metal,.18+.38*fresnel);
        alpha*=.77+.21*fresnel;
      }else{
        tint=mix(metal,bronze,.24);
        if(band==0)tint+=vec3(.34,.35,.28);
        if(band==2)tint*=.61;
      }
    }
  }
  tint*=.43+.57*rise;
  result=vec4(tint*alpha,alpha);
}
