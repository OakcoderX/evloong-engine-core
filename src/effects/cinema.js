// Resolve on the HDR buffer before tone mapping. The expensive aperture
// gather runs only in the stopped race camera, never in the driving loop.
export const filmTools=`
uniform sampler2D depthMap;
uniform mat4 invP,eyeWorld;
uniform vec4 cinema;
uniform vec3 aerialLight;
vec3 viewPoint(vec2 q){
 vec4 p=invP*vec4(q*2.-1.,texture2D(depthMap,q).x*2.-1.,1.);
 return p.xyz/p.w;
}
float circleOfConfusion(float z){
 // Defocus is proportional to the difference in reciprocal distances.
 // Focusing on the horizon should still resolve a distant grandstand.
 return cinema.y*min(1.,abs(1./max(.1,z)-1./max(.1,cinema.x))*9.7);
}
vec3 aperture(vec3 original,vec2 q,float z){
 float blur=circleOfConfusion(z);
 if(blur<.028)return original;
 float weight=1.;
 vec3 total=original;
 vec2 axis=vec2(1.,0.);
 for(int i=0;i<28;i++){
  float radius=sqrt((float(i)+.5)/28.);
  vec2 p=q+axis*px/px.y*.015*blur*radius;
  axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
  float other=-viewPoint(p).z;
  // Reject in-focus foreground intrusions around silhouettes.
  float visible=other<z-.26?smoothstep(.01,blur*radius+.035,circleOfConfusion(other)):1.;
  vec3 color=texture2D(prev,p).rgb;
  float w=visible*(1.+min(3.,dot(color,vec3(.34,.58,.08))*.55));
  total+=w*color;weight+=w;
 }
 return total/weight;
}
vec3 aerialVolume(vec3 rgb,vec2 q){
 if(cinema.y+cinema.z+aerialLight.z<=0.)return rgb;
 vec3 v=viewPoint(q);
 float z=-v.z;
 if(cinema.y>0.)rgb=aperture(rgb,q,z);
 if(cinema.z>0.){
  // March only to the first surface. Banks are world-anchored so they
  // remain in place as a TV camera crosses the road.
  vec3 path=mat3(eyeWorld)*v;
  float dist=min(235.,length(path));
  vec3 stride=normalize(path)*dist/6.;
  vec3 p=eyeWorld[3].xyz+.5*stride;
  float tau=0.;
  for(int j=0;j<6;j++){
   float ridge=sin(p.x*.034+p.z*.017+cinema.w*.12)+.7*cos(p.z*.075-p.x*.023-cinema.w*.16);
   float ceiling=mistFloor+4.6+ridge*2.9;
   tau+=(1.-smoothstep(ceiling-3.,ceiling+3.,p.y))*(.68+.27*ridge);
   p+=stride;
  }
  float opacity=1.-exp(-.00169*tau*dist*cinema.z);
  rgb=mix(rgb,vec3(.55,.601,.662)+vec3(.17,.076,.005)*smoothstep(.5,.95,q.y),min(.78,opacity));
 }
 if(aerialLight.z>0.&&z>5.){
  // Trace through the actual sky mask. Scenery or car pixels interrupt
  // the streaks. A narrow filter keeps the canopy edges legible.
  vec2 delta=aerialLight.xy-q;
  float radius=length(delta*vec2(px.y/px.x,1.));
  float amount=0.;
  if(radius<.87){
   for(int i=0;i<14;i++){
    float s=(float(i)+.5)/14.;
    vec2 p=q+delta*s*.93;
    float openSky=smoothstep(.999976,.999999,texture2D(depthMap,p).x);
    amount+=openSky*(1.-.6*s);
   }
   amount*=aerialLight.z*smoothstep(5.,56.,z)*(1.-smoothstep(.06,.86,radius))*.031;
   rgb+=vec3(1.,.69,.35)*amount;
  }
 }
 return rgb;
}
`
