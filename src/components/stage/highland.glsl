// Optical coordinates for both the mist and the points along each crest.
float ridgeLine(float x,float layer){
  float u=x*5.8+layer*3.8;
  return -.024-.058*layer+.068*sin(u)+.029*cos(2.27*u)
    +.011*sin(5.14*u)+.004*sin(13.1*u)+.002*cos(31.*u);
}
float approach(float g){return 9.28*smoothstep(.017,.973,g);}
vec2 skyline(float g){
  float z=approach(g);
  return vec2(.15*sin(.85*z)/11.,-.056+.045*z)+eye*.33;
}

// Shared by the water plane and the tufts along its banks.
float shore(float x,float depth){
  float pool=1.-smoothstep(.92,1.92,depth);
  float bend=(.12*sin(3.35*depth-1.9)+.068*cos(5.2*depth))*(1.-.72*pool);
  float halfWidth=.191+.054*sin(4.*depth-2.)+.048*smoothstep(.88,1.6,aspect);
  halfWidth+=pool*clamp(.29*aspect,.085,.56);
  return abs(x-bend)-halfWidth;
}
