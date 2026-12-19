import * as T from '../../vendor/three/three.module.js'
// A clear cover transmits the underlying housing. Add only reflected radiance.
export function cover(uni){
 return new T.ShaderMaterial({
  uniforms:uni,transparent:true,depthWrite:false,side:T.FrontSide,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`varying vec3 n,v;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   n=normalMatrix*normal;v=-p.xyz;
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`varying vec3 n,v;
  uniform vec3 solar;
  uniform samplerCube priorProbe,metalProbe;
  uniform float wet,dark,phase,probeReady,lamps;
  void main(){
   vec3 N=normalize(n),V=normalize(v);
   vec3 ray=reflect(-V,N)*mat3(viewMatrix);
   float F=.043+.957*pow(1.-clamp(dot(N,V),0.,1.),5.);
   vec3 sky=vec3(.37,.48,.61)*smoothstep(.08,.6,ray.y)*(1.-dark);
   if(probeReady>.5)sky=mix(textureCube(priorProbe,ray).rgb,textureCube(metalProbe,ray).rgb,phase);
   float sun=pow(max(0.,dot(N,normalize(V+mat3(viewMatrix)*solar))),720.);
   float strip=exp(-pow(abs(ray.y-.17)*37.,2.))*smoothstep(.16,.68,abs(ray.x));
   vec3 light=F*sky+vec3(.7,.84,1.)*strip*(.095+.25*lamps)+vec3(5.,4.4,3.9)*sun*(1.-wet)*(1.-dark);
   gl_FragColor=vec4(light,0.);
  }`
 })
}
// Only steel, posts and reflectors in the mixed road buffers block the sun.
// The proxy has its own draw range and shares the immutable vertex stream.
const invisible=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false})
export function barrier(g){
 const kind=g.attributes.kind,idx=g.index,out=[]
 const count=idx?idx.count:kind.count
 for(let i=0;i<count;i+=3){
  const a=idx?idx.getX(i):i,m=kind.getX(a)
  if(m===63||m===10||m===61)out.push(a,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2)
 }
 if(!out.length)return
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',g.attributes.position);geom.setIndex(out)
 const mesh=new T.Mesh(geom,invisible)
 mesh.matrixAutoUpdate=false;mesh.castShadow=true
 return mesh
}

// A single transparent draw for all six curved panes. Use the same pair of
// completed environment captures as the paint, without another camera pass.
export function cabinGlass(uni){
 const glass=new T.ShaderMaterial({
  uniforms:uni,transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`varying vec3 n,v;
   varying float frit;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;v=-p.xyz;frit=1.-color.r;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec3 n,v;
   varying float frit;
   uniform samplerCube priorProbe,metalProbe;
   uniform float phase,probeReady,insideCar,dark,wet;
   uniform vec3 solar;
   void main(){
    vec3 V=normalize(v),N=normalize(n);
    float mu=dot(N,V);
    // A view through the opposite side has much less reflected light.
    float outer=step(0.,mu)*(1.-insideCar);
    float rim=pow(1.-clamp(abs(mu),0.,1.),3.);
    vec3 ray=reflect(-V,N)*mat3(viewMatrix);
    float sun=pow(max(0.,dot(ray,solar)),460.)*(1.-wet);
    vec3 env=mix(vec3(.06,.079,.09),vec3(.48,.66,.88),smoothstep(-.11,.38,ray.y));
    env*=1.-dark*.91;
    if(probeReady>.5){
     vec3 local=mix(textureCube(priorProbe,ray).rgb,textureCube(metalProbe,ray).rgb,phase);
     env=mix(env,local/(1.+.38*local),.79);
    }
    vec3 tint=vec3(.067,.14,.166)*(1.-.8*dark);
    vec3 enamel=mix(tint,env,.57+.39*rim)+vec3(3.6,3.3,3.)*sun*(1.-dark);
    float alpha=mix(.064,.267,outer)+(.04+.46*outer)*rim;
    gl_FragColor=vec4(mix(enamel,vec3(.012,.021,.025),frit),mix(alpha,.93,frit));
   }`
 })
 glass.forceSinglePass=true
 return glass
}
