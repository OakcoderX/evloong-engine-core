import * as T from '../../vendor/three/three.module.js'

// Ground-anchored debris is evaluated from the current/replayed convoy.
// The same leaves move for another viewpoint, without a second simulation.
export function wheelAir(scene,mobile){
 const clock={value:0},line={value:Array.from({length:7},()=>new T.Vector4())}
 const blend={transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}
 const fans=mobile?6:12
 const leafCount=mobile?430:990
 const strip=new T.InstancedBufferGeometry()
 strip.setAttribute('position',new T.Float32BufferAttribute([
  0,.14,0, -.31,0,-.82, .46,0,-.71, .85,0,-.39, .45,0,-.17,
  1,0,.14, .4,0,.28, .34,0,.73, 0,0,1,-.37,0,.69,-.44,0,.37,
  -.97,0,.11,-.51,0,-.18,-.81,0,-.49,-.47,0,-.52
 ],3))
 const faces=[]
 for(let i=1;i<15;i++)faces.push(0,i,i===14?1:i+1)
 strip.setIndex(faces)
 const attr=(geometry,key,n)=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(4*n),4)
  a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(key,a);return a
 }
 const base=attr(strip,'seed',leafCount),road=attr(strip,'road',leafCount)
 const lap={value:1},illum={value:1}
 const leaves=new T.Mesh(strip,new T.ShaderMaterial({side:T.DoubleSide,
  uniforms:{clock,line,lap,illum},
  vertexShader:`
   uniform float clock,lap,illum;
   uniform vec4 line[7];attribute vec4 road,seed;varying vec3 tint;
   void main(){
    float hot=0.,sway=0.;
    float id=seed.w;
    for(int i=0;i<7;i++){
     float along=mod(line[i].x-road.x+.5*lap,lap)-.5*lap;
     float off=road.y-line[i].y;
     float t=clamp((along+1.)/(9.+line[i].z*.43),0.,1.);
     float energy=sin(t*3.14159)*smoothstep(8.,44.,line[i].z)*(1.-smoothstep(1.,3.8,abs(off)));
     if(energy>hot){hot=energy;sway=sign(off)*sqrt(energy);}
    }
    float a=15.*id+hot*(4.+id*13.);
    vec3 v=position*(.045+.092*id);
    float spin=sin(a+clock*3.4)*hot*2.2;
    v.yz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*v.yz;
    v.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xz;
    vec3 p=seed.xyz+v;
    p.xz+=road.zw*(sway*(1.+id*1.5)+.23*sin(a+clock*6.)*hot);
    p.y+=.027+hot*(.3+id*2.1);
    vec3 colour=mix(vec3(.54,.041,.008),vec3(.94,.49,.034),fract(id*73.53));
    tint=colour*illum*(.52+.5*id+.32*position.y+.34*hot);
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
 }))
 const quads=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const center=attr(quads,'puff',fans*14),info=attr(quads,'lamp',fans*14)
 const spray=new T.Mesh(quads,new T.ShaderMaterial({...blend,uniforms:{clock,illum},
  vertexShader:`
   attribute vec4 puff,lamp;
   varying vec2 q;varying vec4 shade;varying float phase;
   uniform float clock,illum;
   void main(){
    q=position.xy;
    vec4 p=modelViewMatrix*vec4(puff.xyz,1.);
    p.xy+=q*puff.w*vec2(1.24,.79);
    float light=lamp.z;
    phase=lamp.y*67.+lamp.w;
    vec3 mist=vec3(.41,.54,.64)*(.17+illum*.77);
    shade=vec4(mix(mist,vec3(1.42,.055,.016),light),lamp.x*smoothstep(1.4,4.8,-p.z));
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 q;varying vec4 shade;varying float phase;
   void main(){
    float t=max(0.,1.-dot(q,q));
    float noise=.73+.18*sin(q.x*12.+sin(q.y*8.)+phase)+.09*cos(q.y*19.+phase);
    gl_FragColor=vec4(shade.rgb,shade.a*t*t*noise);
   }`
 }))
 for(const o of [spray,leaves]){o.visible=false;o.layers.set(2);o.frustumCulled=false;scene.add(o)}
 spray.renderOrder=5
 let block=-1,slots=0
 function scatter(f){
  const first=Math.floor(f.focus.s/12)*12-48
  if(block===first)return
  block=first
  let n=0
  const density=mobile?2:5
  for(let i=0;i<188;i++){
   let state=Math.imul(first+i+3197,13508749)
   const r=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296
   const s=first+i
   const spread=.5+.5*Math.sin(s*.139+Math.sin(s*.413))
   for(let j=0;j<density;j++){
    const at=s+r(),q=f.trackAt(at)
    const side=(r()<.5?-1:1)*f.roadHalf*(.08+.94*Math.pow(r(),.35+spread*1.38))
    const p=f.roadAt(at,side)
    base.setXYZW(n,p[0],p[1],p[2],r())
    road.setXYZW(n++,q.s,side,q.rx,q.rz)
   }
  }
  strip.instanceCount=n;road.needsUpdate=base.needsUpdate=true
 }
 function update(f){
  spray.visible=leaves.visible=false;slots=0
  if(f.pit||f.wide||f.aerial||f.winterMap||!f.roadAt||!f.focus)return
  const w=f.weather
  clock.value=f.clock;lap.value=f.roadSpan[1];illum.value=(1-w.night*.81)*(1-w.wet*.28)
  if(w.wet<.14&&(f.region==='akina'||f.region==='nord'||(f.region==='nyc'&&f.focus.s>3900&&f.focus.s<6630))){
   scatter(f)
   for(let i=0;i<7;i++){
    const c=f.grid[i]
    line.value[i].set(c?.s||0,c?.side||0,f.reducedMotion||!c||c.airborne||c.onFlorenz?0:c.speed,0)
   }
   leaves.visible=true
  }
  const wet=w.wet*(1-(f.shelter||0))
  if(wet<.1||f.reducedMotion)return
  for(const c of f.grid){
   if(c.speed<10||c.airborne||c.onFlorenz||c.crash||Math.hypot(c.x-f.b.origin[0],c.z-f.b.origin[2])>105)continue
   const v=T.MathUtils.smoothstep(c.speed,9,47),bike=c.vehicle==='bunny'
   const opacity=wet*v*(c===f.focus&&!f.broadcast?.085:.23)*(bike?.52:1)*(12/fans)
   for(let j=0;j<fans;j++){
    const t=((j+f.clock*(2.26+v))%fans)/fans
    const place=c.s-(bike?.86:1.94)-t*(5+v*12)
    const q=f.trackAt(place)
    for(const side of [-1,1]){
     const swirl=Math.sin(t*6.28+side+q.s*.83)
     const x=c.side+side*((bike?.18:.85)+t*(1.3+.55*swirl))
     const y=q.y+q.bank*x+.19+t*(1.03+v)+.15*t*swirl
     center.setXYZW(slots,q.x+q.rx*x,y,q.z+q.rz*x,.44+2.45*t)
     const brake=Math.min(1,Math.max(c.brake||0,-(c.gLong||0)*.14))
     const red=(.12*w.night+brake*.85)*(1-T.MathUtils.smoothstep(t,.02,.52))
     info.setXYZW(slots++,opacity*(1-t*t),t,red,side)
    }
   }
  }
  quads.instanceCount=slots;spray.visible=slots>0
  if(slots)info.needsUpdate=center.needsUpdate=true
 }
 update.stats=()=>[leaves.visible?strip.instanceCount:0,slots]
 update.dispose=()=>{for(const o of [leaves,spray]){scene.remove(o);o.material.dispose();o.geometry.dispose()}}
 return update
}
