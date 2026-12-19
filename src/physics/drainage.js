export function buildDrainage(lap, halfWidth, roadAt) {
 const width=32, height=4096, step=lap/height;
 const grades=new Float32Array(width*height), pixels=new Uint8Array(width*height);
 const bound=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const smooth=(a,b,x)=>{const t=bound((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const wrap=(x,n)=>((x%n)+n)%n;
 const index=(s,x)=>wrap(s,height)*width+x;
 const hash=(x,y)=>{
  let v=Math.imul(x+89,1836311903)^Math.imul(y+301,2971215073);
  v=Math.imul(v^(v>>>13),1274126177);
  return ((v^(v>>>16))>>>0)/4294967295;
 };
 const mix=(a,b,t)=>a+(b-a)*t;
 const patch=(s,x,along,across)=>{
  const p=s*along/height,q=x*across/width,i=Math.floor(p),j=Math.floor(q);
  const u=smooth(0,1,p-i),v=smooth(0,1,q-j);
  const a=wrap(i,along),b=wrap(i+1,along);
  return mix(mix(hash(a,j),hash(b,j),u),mix(hash(a,j+1),hash(b,j+1),u),v);
 };
 for(let s=0;s<height;s++)for(let x=0;x<width;x++){
  grades[index(s,x)]=roadAt((s+.5)*step,((x+.5)*2/width-1)*halfWidth)[1];
 }
 for(let s=0;s<height;s++)for(let x=0;x<width;x++){
  const center=grades[index(s,x)],before=grades[index(s-2,x)],after=grades[index(s+2,x)];
  const slope=Math.abs(after-before)/(4*step);
  const depression=(before+after)*.5-center;
  const lateral=(x+.5)*2/width-1;
  const left=grades[index(s,1)],right=grades[index(s,width-2)];
  const downhill=smooth(.008,.28,(left+right)*.5-center)*smooth(.14,.84,Math.abs(lateral));
  const drained=smooth(.014,.096,slope);
  const lowPoint=smooth(.014,.15,depression);
  const broad=patch(s,x,487,5),ragged=patch(s+72,x+13,1217,12);
  const breakUp=patch(s+42,x+25,1499,5);
  const accumulation=.47*broad+.36*ragged+.19*(breakUp-.5)+.15*downhill+.20*lowPoint-.36*drained;
  pixels[index(s,x)]=Math.round(255*smooth(.42,.73,accumulation));
 }
 function sample(station,lateral){
  const t=wrap(station,lap)*height/lap-.5,i=Math.floor(t);
  const u=bound((lateral/halfWidth+1)*width*.5-.5,0,width-1),j=Math.floor(u),k=Math.min(j+1,width-1);
  const a=mix(pixels[index(i,j)],pixels[index(i,k)],u-j);
  const b=mix(pixels[index(i+1,j)],pixels[index(i+1,k)],u-j);
  return mix(a,b,t-i)/255;
 }
 return {width,height,pixels,sample};
}

export function visibleRainCells(matrix,eye,clock,cells){
 // Test expanded world-space emitter boxes against the four side planes and
 // the near plane. Each surviving cell keeps its original world seed.
 const dx=clock*1.25,dz=clock*-.67;
 const x0=Math.floor((eye[0]-dx)/21)*21+dx;
 const z0=Math.floor((eye[2]-dz)/21)*21+dz;
 const centerY=eye[1]+4.5;
 const planes=[];
 for(const [component,sign] of [[0,1],[0,-1],[1,1],[1,-1],[2,1]]){
  const x=matrix[3]+sign*matrix[component],y=matrix[7]+sign*matrix[component+4];
  const z=matrix[11]+sign*matrix[component+8],w=matrix[15]+sign*matrix[component+12];
  planes.push([x,z,y*centerY+w+11.6*(Math.abs(x)+Math.abs(z))+16.6*Math.abs(y)]);
 }
 let count=0;
 for(let group=0;group<25;group++){
  const x=x0+(group%5-1.5)*21,z=z0+(Math.floor(group/5)-1.5)*21;
  if(planes.every(([a,b,c])=>a*x+b*z+c>=0))cells[count++]=group;
 }
 return count;
}
