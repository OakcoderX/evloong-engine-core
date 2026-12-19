import * as T from '../../vendor/three/three.module.js'

// Separate disc geometry sits inside the actual rotating hub and is depth
// tested behind the spokes. One instanced draw across the entire grid.
export function raceEffects(scene,cam,mobile){
 const disc=new T.RingGeometry(.23,.547,56)
 disc.rotateY(Math.PI/2)
 const heat=new T.InstancedBufferAttribute(new Float32Array(28),1)
 disc.setAttribute('temperature',heat)
 const rotor=new T.InstancedMesh(disc,new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:`
  attribute float temperature; varying float h; varying vec2 plane;
  void main(){
   h=temperature;plane=position.yz;
   gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  varying float h;varying vec2 plane;
  void main(){
   float radius=length(plane);
   float ring=smoothstep(.23,.34,radius)*(1.-smoothstep(.508,.552,radius));
   float glow=ring*(.91+.09*cos(radius*247.))*smoothstep(.03,.86,h);
   float hole=length(fract(vec2(atan(plane.x,plane.y)*3.8197+radius*8.,radius*17.))-.5);
   glow*=mix(1.,smoothstep(.09,.21,hole),.74*(1.-smoothstep(.003,.023,fwidth(radius))));
   gl_FragColor=vec4(vec3(.038,.036,.035)+vec3(2.38,h*h*.37,.014)*glow,-1.);
  }`
 }),28)
 rotor.frustumCulled=false;rotor.visible=false;rotor.layers.set(2)
 const mat=new T.Matrix4(),scale=new T.Matrix4()
 const cap=mobile?72:216,g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 g.setIndex([0,1,2,0,2,3])
 const attr=k=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
  g.setAttribute(k,a);return a.setUsage(T.DynamicDrawUsage)
 }
 const birth=attr('where'),flow=attr('flow')
 const u={clock:{value:0},night:{value:0},sun:{value:new T.Vector3()},wind:{value:0}}
 const cloud=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`
  attribute vec4 where,flow;
  uniform float clock,wind,night;uniform vec3 sun;
  varying vec2 uv0;varying vec4 puff;varying float phase;
  void main(){
   float t=clock-where.w;
   if(t>2.65||t<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec3 p=where.xyz;
   p.xz+=flow.xy*(1.-exp(-1.7*t))+vec2(.83+wind,.32)*t;
   float r=.26+.95*t;
   p.y+=r*.54+.17*sin(t*2.+flow.z);
   vec4 eye=viewMatrix*vec4(p,1.);
   float nearFade=smoothstep(.92,3.45,-eye.z);
   eye.xy+=position.xy*r*vec2(1.36,1.);
   uv0=position.xy;
   phase=t*.69+flow.z;
   float rim=pow(max(0.,dot(normalize(p-cameraPosition),sun)),5.);
   vec3 lit=mix(vec3(.59,.632,.69)+vec3(.49,.31,.15)*rim,vec3(.082,.102,.151),night);
   lit+=vec3(.53,.058,.026)*night*exp(-t*3.);
   puff=vec4(lit,flow.w*nearFade*(1.-smoothstep(.14,2.65,t))*.38);
   gl_Position=projectionMatrix*eye;
  }`,
  fragmentShader:`
  varying vec2 uv0;varying vec4 puff;varying float phase;
  void main(){
   vec2 p=uv0;
   p+=.101*sin(5.*p.yx+phase)+.061*sin(10.*p+phase*2.);
   float cloud=1.-smoothstep(.03,1.,dot(p,p));
   float streak=.78+.19*cos(p.y*12.+sin(11.*p.x+phase)+phase);
   gl_FragColor=vec4(puff.rgb*(.81+.21*uv0.y),puff.a*cloud*streak);
  }`
 }))
 cloud.layers.set(2);cloud.frustumCulled=false;cloud.visible=false;cloud.renderOrder=4
 scene.add(rotor,cloud);cam.layers.enable(2)
 let count=0,last=-1,next=0,head=0,until=0
 function update(f,objects){
  rotor.count=0
  if(!f.pit)for(const o of objects){
   const c=o.owner
   if(!o.wheelRadius||!c||c===f.inside||c.wheelOffsets?.length!==4||rotor.count>=28)continue
   const hot=c.brakeTemp||0
   if(hot<.06)continue
   const i=rotor.count++
   const e=o.matrix.elements,r=c.frame.r
   const side=Math.sign((e[12]-c.x)*r[0]+(e[14]-c.z)*r[2])
   const size=o.wheelRadius
   mat.copy(o.matrix).multiply(scale.makeTranslation(size*.13*side,0,0)).scale(rad.setScalar(size))
   rotor.setMatrixAt(i,mat);heat.setX(i,hot)
  }
  rotor.visible=rotor.count>0
  if(rotor.visible){heat.needsUpdate=true;rotor.instanceMatrix.needsUpdate=true}
  const t=f.clock
  if(f.mode==='pause'){u.clock.value=t;cloud.visible=count>0&&t<until;return}
  if(!f.active||t<last||t-last>.55){count=next=head=until=0}
  last=t
  if(f.active&&t>=next&&f.weather.wet<.42&&!f.winterMap){
   next=t+(mobile||f.quality<.83?.068:.035)
   let added=0
   for(const c of f.grid){
    const power=Math.min(1,Math.max(c.drift||0,c.scrub||0,Math.abs(c.slideSlip||0)*1.65))
    if(power<.29||c.speed<8||c.crash||c.airborne||!c.feet||Math.hypot(c.x-cam.position.x,c.z-cam.position.z)>75)continue
    for(let i=0;i<c.feet.length;i++){
     const [x,,rear]=c.wheelOffsets[i]
     if(rear<=0||c.feet.length===3&&Math.abs(c.trikeAct?.bank||0)>.045&&i===(c.trikeAct.bank>0?1:0))continue
     const [a,b,d]=c.feet[i],{r,f:dir}=c.frame
     birth.setXYZW(head,a,b+.083,d,t)
     flow.setXYZW(head,dir[0]*c.speed*.071+r[0]*x,dir[2]*c.speed*.071+r[2]*x,head*1.57,power*(1-f.weather.wet)*(c===f.focus?.76:1))
     head=(head+1)%cap;count=Math.min(count+1,cap);until=t+2.65;added++
    }
   }
   if(added){birth.needsUpdate=true;flow.needsUpdate=true}
  }
  if(t>=until)count=head=0
  u.clock.value=t;u.sun.value.fromArray(f.weather.sun).normalize()
  u.night.value=f.weather.night;u.wind.value=f.weather.front?.[1]||0
  g.instanceCount=count;cloud.visible=count>0
 }
 const rad=new T.Vector3()
 update.stats=()=>({discs:rotor.count,smokeSlots:cloud.visible?count:0})
 update.dispose=()=>{scene.remove(rotor,cloud);rotor.dispose();disc.dispose();g.dispose();cloud.material.dispose();rotor.material.dispose()}
 return update
}
