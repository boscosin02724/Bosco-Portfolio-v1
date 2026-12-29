uniform sampler2D field;
uniform vec2 stepUV;
in vec2 uv;
out vec4 result;
void main(){
  vec3 c=texture(field,uv).rgb*.204;
  for(int i=1;i<5;i++){
    float t=float(i);
    float strength=exp(-t*t*.125)*.204;
    c+=(texture(field,uv+stepUV*t).rgb+texture(field,uv-stepUV*t).rgb)*strength;
  }
  result=vec4(c,1.);
}
