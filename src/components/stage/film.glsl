uniform float mediaAspect;
// Preserve lettering through glass joints and keep the centre in frame on phones.
vec2 projectionUV(vec2 screen) {
  float span=clamp(aspect/mediaAspect,.795,1.)*1.115/.82;
  return .5+(screen-vec2(.5,.488))*span*vec2(1.,mediaAspect/aspect);
}
vec2 sourceUV(vec2 screen) {
  vec2 p=projectionUV(screen)-.5;
  float distanceY=abs(p.y);
  if (distanceY>.5) p.y=sign(p.y)*(.5-.34*(1.-exp(-(distanceY-.5)*2.94)));
  return 1.-abs(mod(.5+p,2.)-1.);
}
