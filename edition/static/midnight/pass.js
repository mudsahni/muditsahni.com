/* World coordinates are metres. Route position, shoulder, guardrails, lamps,
   trees, lights and ghosts are all independent of the observer. */
'use strict'
window.midnightPass=(W,H)=>{
 const {sin,cos,atan,min,round}=Math
 const vertical=W/H<.97
 const horizon=round(H*(vertical?.435:.416))
 const axle=round(H*(vertical?.738:.822))
 const boom=vertical?9.7:10.8
 const k0=min(W*(vertical?.128:.092),H*.203)
 const focal=boom*k0,eye=(axle-horizon)/k0
 // Smooth, fixed bends. A particular bend has the same radius, entrance
 // and exit no matter the speed or the time it takes to reach it.
 const east=s=>20*sin(s/102+.47)+8.8*sin(s/55-1.86)+2.5*sin(s/32+.1)
 const slope=s=>20/102*cos(s/102+.47)+8.8/55*cos(s/55-1.86)+2.5/32*cos(s/32+.1)
 function world(s,lateral=0){
  const t=slope(s),a=lateral/Math.sqrt(1+t*t)
  return {x:east(s)+a,z:s-a*t}
 }
 let cameraX,cameraZ,cs,sn,heading,bend
 function follow(run){
  const s=run.meters
  // The camera follows part of the car's lateral travel. Its height, lens
  // and boom are fixed even when a pickup, strike or boost is in progress.
  const pivot=world(s,run.x*(vertical?.575:.42))
  heading=atan((east(s+17)-east(s-6))/23)
  cs=cos(heading);sn=sin(heading)
  cameraX=pivot.x-boom*sn
  cameraZ=pivot.z-boom*cs
  bend=(slope(s+9)-slope(s-9))*7
 }
 function project(s,offset=0){
  const p=world(s,offset)
  const dx=p.x-cameraX,dz=p.z-cameraZ
  const z=sn*dx+cs*dz
  const k=z>.35?focal/z:0
  return {x:W*.5+(cs*dx-sn*dz)*k,y:horizon+eye*k,k,z}
 }
 // Invert the road's ground plane at the centre of a scanline. Two Newton
 // steps recover the fixed station of the centreline. Sample both edges at
 // the same camera depth for exact perspective, including under steering.
 function row(y,out){
  const k=(y-horizon)/eye
  const z=focal/k
  let s=cameraZ+z*cs
  for(let it=0;it<2;it++){
   s-=((east(s)-cameraX)*sn+(s-cameraZ)*cs-z)/(sn*slope(s)+cs)
  }
  const t=slope(s)
  out.s=s
  out.k=k
  out.x=W*.5+k*((east(s)-cameraX)*cs-(s-cameraZ)*sn)
  out.unit=k*Math.sqrt(1+t*t)/(cs+t*sn)
  return out
 }
 return {world,follow,project,row,horizon,axle,eye,focal,boom,vertical,
  get heading(){return heading},get bend(){return bend}}
}
