// Dynamic traffic cannot be baked into the static IBL. Intersect two
// ellipsoids per car in its own coordinate system, including offscreen cars.
// The world ray has unit length, so all hits share the same distance scale.
import * as T from '../../vendor/three/three.module.js'
const four=()=>new T.Vector4()
export function bodyUniforms(){
 return {
  rayCount:{value:0},raySpace:{value:Array.from({length:3},()=>new T.Matrix4())},
  raySize:{value:Array.from({length:3},four)},rayPaint:{value:Array.from({length:3},four)},
  dentCount:{value:0},dent:{value:Array.from({length:4},four)}
 }
}
export function bindBodywork(u,f,car,sizes,limit){
 const marks=car.damage&&!f.pit&&car!==f.inside?car.dents:null
 const shape=sizes[car.vehicle]||sizes.su7
 u.dentCount.value=marks?.length||0
 for(let i=0;i<u.dentCount.value;i++){
  const d=marks[i]
  u.dent.value[i].set(T.MathUtils.clamp(d.x,-shape[0],shape[0]),d.y,T.MathUtils.clamp(d.z,-shape[1],shape[1]),d.power)
 }
 u.rayCount.value=0
 if(!limit||(!f.active&&f.mode!=="pause"&&f.mode!=="finish")||car!==f.focus||f.inside||f.pit||f.aerial)return
 const distance=c=>Math.hypot(c.x-car.x,c.bodyY-car.bodyY,c.z-car.z)
 const targets=f.grid.filter(c=>c!==car&&c.frame&&!c.crash&&distance(c)<27)
 if(targets.length>limit)targets.sort((a,b)=>distance(a)-distance(b))
 for(const c of targets){
  const i=u.rayCount.value++,{r,u:up,f:forward}=c.frame
  u.raySpace.value[i].set(...r,-r[0]*c.x-r[1]*c.bodyY-r[2]*c.z,
   ...up,-up[0]*c.x-up[1]*c.bodyY-up[2]*c.z,
   -forward[0],-forward[1],-forward[2],forward[0]*c.x+forward[1]*c.bodyY+forward[2]*c.z,0,0,0,1)
  u.raySize.value[i].set(...(sizes[c.vehicle]||sizes.su7),1-T.MathUtils.smoothstep(distance(c),18,27))
  u.rayPaint.value[i].set(...c.color,c.brake||0)
  if(i+1===limit)break
 }
}
export const dents='uniform int dentCount;uniform vec4 dent[4];'
export const deform=`
 if(dentCount>0&&(kind==4.||kind==26.||kind==17.||kind==6.||kind==163.||kind==151.)){
  vec3 shift=vec3(0.);
  for(int k=0;k<4;k++){
   if(k>=dentCount)break;
   vec4 h=dent[k];
   vec3 q=(position-h.xyz)*vec3(.93,1.37,.83);
   float fall=1.-smoothstep(.02,.52+.52*h.w,length(q));
   vec3 inward=normalize(vec3(-h.x,.18,-h.z*.46));
   float fold=sin(dot(q,vec3(10.,23.,7.)));
   shift+=fall*h.w*(inward*(.165+.029*fold)+vec3(0.,.023*fold,0.));
  }
  transformed+=shift/max(1.,length(shift)*3.45);
 }`
export const panelRays=dents+`
 uniform int rayCount;
 uniform mat4 raySpace[3];
 uniform vec4 raySize[3],rayPaint[3];
 float rayHull(vec3 o,vec3 d,vec3 size){
  vec3 p=o/size,r=d/size;
  float a=dot(r,r),b=dot(r,p),c=dot(p,p)-1.;
  float disc=b*b-a*c;
  if(disc<0.||b>=0.||c<=0.)return 100.;
  return c/(-b+sqrt(disc));
 }
 vec3 reflectGrid(vec3 origin,vec3 ray,vec3 environment,float night){
  float nearest=100.;vec3 col=environment;
  for(int k=0;k<3;k++){
   if(k>=rayCount)break;
   vec3 o=(raySpace[k]*vec4(origin,1.)).xyz,d=mat3(raySpace[k])*ray;
   vec3 size=raySize[k].xzy;
   vec3 b=o-vec3(0.,size.y*.403,0.);
   vec3 cab=o-vec3(0.,size.y*.62,size.z*.13);
   vec3 shell=size*vec3(1.05,.32,1.02),roof=size*vec3(.912,.37,.676);
   float t=rayHull(b,d,shell),g=rayHull(cab,d,roof);
   float hit=min(g,t);
   if(hit>=nearest)continue;
   nearest=hit;
   vec3 h=(o+hit*d)/size;
   vec3 n=normalize(g<t?(cab+d*g)/(roof*roof):(b+d*t)/(shell*shell));
   float fresnel=pow(1.-clamp(dot(-n,d),0.,1.),4.);
   vec3 finish=g<t&&h.y<.9?vec3(.044,.082,.115):rayPaint[k].rgb;
   vec3 light=finish*(.38+.62*max(0.,n.y))*(1.-.76*night);
   light+=vec3(.42,.54,.69)*(.03+fresnel*.69+smoothstep(.52,.65,h.y)*.23)*(1.-.65*night);
   if(h.y<.43&&abs(abs(h.z)-.56)<.152&&abs(h.x)>.63)light*=.12;
   if(abs(h.z)>.78&&abs(h.x)>.25&&abs(h.y-.463)<.058){
    light+=h.z>0.?vec3(1.,.012,.006)*(.46+rayPaint[k].w*4.):vec3(.82,.93,1.)*(.68+4.*night);
   }
   col=mix(environment,light,raySize[k].w*.94);
  }
  return col;
 }
`
export const abrasions=`
 if(dentCount>0&&(id==4||id==6||id==17||id==26||id==163||id==151)){
  for(int k=0;k<4;k++){
   if(k>=dentCount)break;
   vec4 h=dent[k];vec3 q=local-h.xyz;
   float zone=h.w*(1.-smoothstep(.13,.65+h.w*.44,length(q*vec3(.89,1.57,.78))));
   float x=q.x*sign(h.z)+q.z*sign(h.x);
   float phase=(q.y+x*.146+.026*sin(18.*x+q.y*7.))*81.;
   float cut=sin(phase)+.43*sin(phase*2.61+5.*x)+.31*cos(x*21.);
   float mask=smoothstep(.58,1.27,cut)*zone*.77*(1.-smoothstep(.03,.093,fwidth(x)));
   if(id==26){
    float line=sin(atan(q.y+.0001,x)*9.+sin(length(q)*32.)*.42);
    gl_FragColor.rgb+=vec3(.51,.72,.86)*zone*smoothstep(.88,.997,line);
   }else{
    gl_FragColor.rgb*=1.-zone*(id==17||id==6?.88:.54);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.51,.53,.55)*(1.-.78*dark),mask);
   }
  }
 }`
