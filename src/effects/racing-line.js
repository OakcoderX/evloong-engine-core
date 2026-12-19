import * as T from '../../vendor/three/three.module.js'

// Race-long compression and water displacement in road coordinates.
// A texel stores rubber, displaced water and the last contact (0.1 s ticks).
// One shared map for every car. Race physics never reads this visual cache.
export function racingLine(mobile){
 const width=mobile?64:128,height=mobile?2048:4096
 const pixels=new Uint8Array(width*height*4),map=new T.DataTexture(pixels,width,height)
 map.magFilter=map.minFilter=T.LinearFilter;map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 let epoch=-1,uploaded=-1,contacts=0
 const last=new Map()
 function update(f){
  if(f.pit||f.winterMap||!f.active||!f.roadSpan||f.photo)return
  if(epoch!==f.raceEpoch||uploaded>f.clock){
   epoch=f.raceEpoch;uploaded=-1;contacts=0;last.clear()
   pixels.fill(0);map.needsUpdate=true
  }
  if(f.clock-uploaded<(mobile?.2:.10))return
  const [span,lap]=f.roadSpan,scale=height/lap,tick=Math.min(65534,Math.floor(f.clock*10)+1)
  let dirty=false
  for(const car of f.grid){
   if(car.airborne||car.onBranch||car.crash||Math.abs(car.speed)<3){last.delete(car);continue}
   const prev=last.get(car),meters=prev?(car.s-prev.s+lap*1.5)%lap-lap*.5:0
   last.set(car,{s:car.s,side:car.side})
   if(!prev||meters<=0||meters>35)continue
   const wheel=car.wheelHalfTrack ?? .81
   const first=Math.floor(prev.s*scale),end=Math.floor((prev.s+meters)*scale)
   for(let row=first+1;row<=end;row++){
    const side=T.MathUtils.lerp(prev.side,car.side,(row/scale-prev.s)/meters)
    const base=(row%height)*width
    const center=(.5+side/span)*width-.5,reach=Math.ceil((wheel+.57)*width/span)
    for(let x=Math.max(0,Math.floor(center)-reach);x<=Math.min(width-1,center+reach);x++){
     const gap=Math.abs(Math.abs(x-center)*span/width-wheel)
     const force=1-T.MathUtils.smoothstep(gap,.073,.39)
     if(force<=0)continue
     const i=4*(base+x),slip=Math.min(1,Math.abs(car.drift||0)+Math.abs(car.brake||0)*.56)
     pixels[i]=Math.min(255,pixels[i]+Math.round(force*(63+slip*129)*(1-.73*f.weather.wet)))
     pixels[i+1]=Math.round(force*255*f.weather.wet)
     pixels[i+2]=tick>>8;pixels[i+3]=tick&255
    }
    dirty=true;contacts++
   }
  }
  uploaded=f.clock
  if(dirty)map.needsUpdate=true
 }
 update.map=map;update.stats=()=>contacts
 return update
}
