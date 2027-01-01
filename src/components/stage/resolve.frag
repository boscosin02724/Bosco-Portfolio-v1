uniform sampler2D glass;
uniform float opacity;
uniform float softness;
in vec2 uv;
out vec4 result;
void main(){
  vec4 pane=texture(glass,uv);
  if(softness>0.){
    vec2 size=vec2(textureSize(glass,0));
    vec2 offset=clamp(size.y*.0008,.62,1.45)/size;
    vec2 other=vec2(offset.x,-offset.y);
    vec4 fringe=texture(glass,uv+offset)+texture(glass,uv-offset)
               +texture(glass,uv+other)+texture(glass,uv-other);
    pane=mix(pane,.25*fringe,.48*softness);
  }
  result=opacity*pane;
}
