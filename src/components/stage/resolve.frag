uniform sampler2D glass;
uniform float opacity;
in vec2 uv;
out vec4 result;
void main(){result=opacity*texture(glass,uv);}
