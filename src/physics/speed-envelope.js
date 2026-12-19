// Brake-planning pass extracted from EV-LOONG 1218-e2-rc71.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function buildSpeedEnvelope(track,gap){
 // Backward pass from each apex. Reserve cornering grip for turn-in and
 // allow for the braking actuator and downhill sections before the corner.
 const speedLimit=Float32Array.from(track,p=>Math.sqrt(12.4/Math.max(.001,Math.abs(p.curve))));
 for(let lap=0;lap<2;lap++)for(let i=speedLimit.length-1;i>=0;i--){
  const deceleration=8.4+clamp(track[i].grade,-.15,.15)*7;
  speedLimit[i]=Math.min(speedLimit[i],Math.sqrt(speedLimit[(i+1)%speedLimit.length]**2+2*gap*deceleration));
 }
 return speedLimit
}
