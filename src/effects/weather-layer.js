// A lower, wind-driven cloud deck. Project the same moving condensate
// field along a camera ray (sky) and a solar ray (direct-light attenuation).
export const deckGLSL=`
 uniform vec4 deck;
 uniform vec3 driftSun;
 float lowDeck(vec3 origin,vec3 ray){
  float h=(deck.y-origin.y)/max(.14,ray.y);
  vec2 q=(origin.xz+ray.xz*h+deck.zw)*.021;
  q+=.46*sin(q.yx*1.38+vec2(.7,.2));
  float shape=.50+.19*sin(q.x)+.18*cos(q.y*1.16)+.11*sin(q.x*1.77-q.y)
    +.069*cos(q.y*3.03+q.x)+.039*sin(q.x*6.4+q.y*7.3);
  return smoothstep(.35,.83,shape)*(1.-smoothstep(-22.,20.,origin.y-deck.y));
 }
`
export const nightSkyGLSL=`
 // Great circle with two dusty arms. The cloud transmittance is shared
 // with stars and the lunar aureole; no screen-locked layers.
 vec3 galaxy(vec3 p,vec3 moonDir){
  vec3 axis=normalize(vec3(.35,.62,.72));
  float plane=dot(p,axis);
  float cloudlet=field(p*16.)+.48*field(p*37.)+.25*field(p*83.);
  float ridge=plane+.086*(cloudlet-.83);
  float arm=exp(-32.*ridge*ridge)*smoothstep(.39,1.39,cloudlet);
  float rift=exp(-750.*ridge*ridge)*.76;
  vec3 c=mix(vec3(.046,.079,.17),vec3(.23,.115,.14),smoothstep(.2,1.54,cloudlet))*arm*(1.-rift);
  c+=vec3(.24,.29,.46)*star(p*1.29)*arm;
  float d=length(p-moonDir);
  float halo=exp(-d*6.)*.072+exp(-d*38.)*.28;
  c+=vec3(.64,.78,1.)*(halo+.031*exp(-abs(d-.376)*65.));
  if(d<.036){
   float disc=1.-smoothstep(.030,.033,d);
   float scars=.32*field(p*105.)+.26*field(p*225.)+.15*field(p*455.);
   c+=vec3(1.,1.13,1.36)*(1.5-scars*1.58)*disc;
  }
  return c;
 }
 vec3 prism(float distance,float radius,float sense){
  vec3 delta=vec3(distance-radius)-sense*vec3(.013,0.,-.014);
  return exp(-delta*delta*5900.);
 }
`
