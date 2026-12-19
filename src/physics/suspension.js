// Four-wheel branch extracted from EV-LOONG 1218-e2-rc71.
export function rideAxle(hz, bump, rebound, bar, extension, stroke) {
 return {omega:2*Math.PI*hz,bump,rebound,bar,extension,stroke};
}
const rideG = 9.81;
const limitRide = (value, low, high) => Math.min(high, Math.max(low, value));

export function createSuspension(setup) {
 const front=setup.front;
 return {frontGrip:1,rearGrip:1,load:new Float64Array([(1-front)/2,(1-front)/2,front/2,front/2]), compression: new Float64Array(4),
  velocity: new Float64Array(4), grip: 1, normalG: 1, pitch: 0, roll: 0, heave: 0};
}

export function stepSuspension(ride, setup, chassis, {gLong, gSide, grade, bank, verticalCurve, speed, airborne, twist}, dt) {
 const normalG = airborne ? 0 : limitRide(1 / Math.hypot(1, grade, bank) + speed * speed * verticalCurve / rideG, 0, 1.85);
 const front = limitRide(setup.front - (gLong + grade * rideG) * setup.cg / (setup.wheelbase * rideG), .16, .84);
 const aero=airborne?0:chassis.down*Math.min(1.14,(speed/(240/3.6))**2)/(setup.mass*rideG);
 // Keep mechanical wheel loads separate from aero. Preserve each axle sum
 // and the total roll moment even when an inside wheel is fully unloaded.
 const shift=limitRide((gSide+bank*rideG)*setup.cg/(setup.track*rideG),-.5,.5);
 const rear=1-front;
 const frontShift=limitRide(shift*chassis.transfer+twist*.88,
   Math.max(-front/2,shift-rear/2),Math.min(front/2,shift+rear/2));
 const rearShift=shift-frontShift;
 let grip=0,frontGrip=0,rearGrip=0;
 for(let i=0;i<4;i++){
  const isFront=i>=2,axle=isFront?chassis.front:chassis.rear;
  const rest=(isFront?setup.front:1-setup.front)*.5;
  const load=normalG*((isFront?front:rear)*.5+(i%2?-1:1)*(isFront?frontShift:rearShift));
  ride.load[i]=Math.max(0,load);
  const c=ride.compression,v=ride.velocity;
  // Small heave fraction under aero models ride-height regulation. Body
  // frequency fixes transient response; travel gain sets supported sag.
  const gain=39/(axle.omega*axle.omega);
  const target=limitRide((load-rest+aero*rest*.23)*gain,-axle.extension,axle.stroke);
  const damping=v[i]>=0?axle.bump:axle.rebound;
  v[i]+=((target-c[i])*axle.omega**2-2*damping*axle.omega*v[i])*dt;
  const capacity=rest*Math.pow(ride.load[i]/rest,.84);
  // A rapid transient temporarily consumes some contact capacity.
  const contact=capacity*(1-Math.min(.12,Math.abs(v[i])*.26));
  if(isFront)frontGrip+=contact;else rearGrip+=contact;
  grip+=capacity;
 }
 // Both wheels see the same pre-step displacement. Stop at the physical limits.
 for(let i=0;i<4;i+=2){
  const axle=i>=2?chassis.front:chassis.rear,c=ride.compression,v=ride.velocity;
  const link=(c[i]-c[i+1])*axle.bar*axle.omega**2*dt;
  v[i]-=link;v[i+1]+=link;
  for(let j=i;j<i+2;j++){
   const next=c[j]+v[j]*dt;
   c[j]=limitRide(next,-axle.extension,axle.stroke);
   if(next< -axle.extension||next>axle.stroke)v[j]=0;
  }
 }
 // Grip already carries the total normal load. Use only relative axle
 // capacity here so hills and jumps aren't applied twice.
 ride.frontGrip=frontGrip/Math.max(.01,grip*setup.front);
 ride.rearGrip=rearGrip/Math.max(.01,grip*(1-setup.front));
 const c=ride.compression;
 ride.normalG=normalG;
 ride.grip=limitRide(grip,.03,1.43);
 ride.heave=-(c[0]+c[1]+c[2]+c[3])*.25;
 ride.pitch=(c[0]+c[1]-c[2]-c[3])*.5/setup.wheelbase;
 ride.roll=(c[0]+c[2]-c[1]-c[3])*.5/setup.track;
}
