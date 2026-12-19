import * as T from '../../vendor/three/three.module.js'

// A ring of launch records. Physics runs in the vertex shader. All four
// families share one draw and never allocate an Object3D for a fragment.
export function ballistics(scene,cam,mobile){
 const cap=mobile?768:4096
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 const attr=name=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
  g.setAttribute(name,a);return a.setUsage(T.DynamicDrawUsage)
 }
 const birth=attr('birth'),launch=attr('launch'),style=attr('style')
 const u={age:{value:0},level:{value:1},wind:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`
  attribute vec4 birth,launch,style;
  uniform float age,level,wind;
  varying vec2 uv0;varying vec4 tint;
  void main(){
   float t=age-birth.w,l=t/launch.w;
   if(l<0.||l>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float kind=style.x,seed=style.y;
   bool wet=kind<.5,snow=kind>1.5&&kind<2.5,chip=kind>2.5;
   float gravity=snow?4.6:10.8;
   vec3 vel=launch.xyz;
   vec3 p=birth.xyz;
   float friction=snow?3.2:wet?2.8:1.4;
   p.xz+=vel.xz*((1.-exp(-t*friction))/friction)+vec2(-1.,-.38)*wind*t*t;
   float y=vel.y*t-.5*gravity*t*t;
   if(y< -style.w){
    if(wet||snow){gl_Position=vec4(2.,2.,2.,1.);return;}
    float end=sqrt(vel.y*vel.y+2.*gravity*style.w);
    float bounce=t-(vel.y+end)/gravity;
    y=-style.w+max(0.,.34*end*bounce-.5*gravity*bounce*bounce);
   }
   p.y+=y;
   vec4 v=viewMatrix*vec4(p,1.);
   vec2 dir=(mat3(viewMatrix)*(vel-vec3(0.,gravity*t,0.))).xy;
   float spin=seed*46.+t*13.;
   dir=wet?normalize(dir+vec2(.00001,0.)):vec2(cos(spin),sin(spin));
   vec2 q=position.xy*style.z*vec2(1.,wet?2.8:chip?1.8:1.2);
   v.xy+=dir*q.y+vec2(-dir.y,dir.x)*q.x;
   uv0=position.xy;
   vec3 col=wet?vec3(.66,.84,1.):snow?vec3(.94,.98,1.):chip?mix(vec3(.052,.064,.07),vec3(.83,.89,.93),pow(abs(cos(spin)),6.)):vec3(.29,.154,.064);
   tint=vec4(col*level*(.68+.73*seed),(1.-smoothstep(.45,1.,l))*(wet?.59:snow?.82:1.));
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`
  varying vec2 uv0;varying vec4 tint;
  void main(){
   float shape=1.-smoothstep(.42,1.,dot(uv0,uv0));
   gl_FragColor=vec4(tint.rgb,tint.a*shape);
  }`
 })
 const mesh=new T.Mesh(g,mat);mesh.layers.set(2);cam.layers.enable(2)
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh)
 let seed=3197,head=0,count=0,last=-1,expiry=0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const seen=new Map(),totals=[0,0,0,0]
 function tick(f){
  if(!f.pit&&f.mode==='pause'){u.age.value=f.clock;return}
  const now=f.clock
  if(!f.active||f.pit||now<last||now-last>.65){
   head=count=expiry=0;totals.fill(0);seen.clear();mesh.visible=false;last=now
   if(!f.active||f.pit)return
  }
  const dt=Math.min(.05,Math.max(0,now-last));last=u.age.value=now
  const budget=(mobile?.28:1)*(f.quality<.82?.48:1)
  u.level.value=(1-.71*f.weather.night)*(1-.55*(f.shelter||0))+(f.flash||0)
  u.wind.value=f.weather.front?.[1]||0
  const start=head
  let added=0
  function scatter(car,x,y,z,side,type,n){
   const {f:dir,r}=car.frame,v=car.speed
   for(let i=0;i<n&&added<cap;i++){
    const chip=type===3,water=type===0
    const speed=v*(chip?.44:.1+rand()*.23)-rand()*(chip?10:5)
    const outward=(.48+rand()*4)*side+(rand()-.5)*(chip?7:1.7)
    const lift=.64+rand()*(chip?5.7:water?4.5:3.1)
    const life=chip?1.32:.29+rand()*.58
    birth.setXYZW(head,x,y+.048,z,now)
    launch.setXYZW(head,dir[0]*speed+r[0]*outward,lift+dir[1]*speed,dir[2]*speed+r[2]*outward,life)
    style.setXYZW(head,type,rand(),(chip?.052:water?.016:.031)*(.52+rand()),chip?.54:0)
    expiry=Math.max(expiry,now+life);head=(head+1)%cap;added++;totals[type]++
   }
  }
  for(const c of f.grid){
   const hit=c.impactEvent,old=seen.get(c)
   seen.set(c,hit)
   if(!c.frame||Math.hypot(c.x-cam.position.x,c.z-cam.position.z)>100)continue
   if(hit&&old!==hit&&hit.severity>.025){
    const {r,f:d}=c.frame
    scatter(c,c.x+r[0]*hit.x-d[0]*hit.z,c.bodyY+hit.y,c.z+r[2]*hit.x-d[2]*hit.z,Math.sign(hit.x),3,Math.ceil(budget*(14+hit.severity*137)))
   }
   if(!c.feet||!c.wheelOffsets||c.airborne||c.crash||c.speed<6)continue
   const traction=Math.max(c.scrub||0,c.drift||0)
   const snow=!!f.winterMap,wet=f.weather.wet*(1-(f.shelter||0))
   for(let i=0;i<c.wheelOffsets.length;i++){
    const [offset,,rear]=c.wheelOffsets[i],p=c.feet[i],bank=c.trikeAct?.bank||0
    if(!p||rear<=0||!p.every(Number.isFinite)||c.wheelOffsets.length===3&&Math.abs(bank)>.045&&i===(bank>0?1:0))continue
    const loose=Math.abs(c.side+offset)>f.roadHalf
    if(!loose&&!snow&&wet<.08&&traction<.32)continue
    const type=snow?2:wet>.08?0:1
    const rate=type===0?wet*680:snow?314:loose?213:traction*126
    const n=Math.floor(dt*budget*rate*Math.min(1.5,c.speed/24)+rand())
    scatter(c,...p,Math.sign(offset)||1,type,n)
   }
  }
  if(added){
   for(const a of [birth,launch,style]){
    a.clearUpdateRanges()
    a.addUpdateRange(start*4,Math.min(cap-start,added)*4)
    if(start+added>cap)a.addUpdateRange(0,(start+added-cap)*4)
    a.needsUpdate=true
   }
   count=Math.min(cap,count+added)
  }
  if(now>=expiry)head=count=0
  g.instanceCount=count;mesh.visible=count>0
 }
 tick.stats=()=>({cap,slots:mesh.visible?count:0,emitted:totals.slice()})
 tick.dispose=()=>{scene.remove(mesh);mat.dispose();g.dispose();seen.clear()}
 return tick
}
