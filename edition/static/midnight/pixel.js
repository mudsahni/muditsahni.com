/* Low-resolution cels for Midnight Run. Draw directly on a pixel grid so
   fine highlights stay solid when the game is scaled to the screen. */
'use strict';
window.midnightPixel=(()=>{
 const {round,abs,min,max,sin,PI}=Math
 const ink='#09071b',plum='#281640',grape='#563078',iris='#9156cf'
 const lilac='#d89bff',ice='#ffe6ff',fire='#ff8935',honey='#ffcb52',ivory='#fff6bb'
 const cars=new Map(),robes=new Map()
 function sheet(w,h){
  const image=document.createElement('canvas')
  image.width=w;image.height=h
  const q=image.getContext('2d')
  function box(color,x,y,width=1,height=1){
   q.fillStyle=color;q.fillRect(x,y,width,height)
  }
  // Inclusive endpoints leave neither gaps nor anti-aliased fringe pixels.
  function line(color,...points){
   q.fillStyle=color
   for(let i=2;i<points.length;i+=2){
    const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y
    const steps=max(1,abs(dx),abs(dy))
    for(let j=0;j<=steps;j++)q.fillRect(x+round(j*dx/steps),y+round(j*dy/steps),1,1)
   }
  }
  function poly(color,...points){
   for(let y=0;y<h;y++){
    const row=[]
    for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
     const u=points[j+1],v=points[i+1]
     if((u>y)!==(v>y))row.push(round(points[j]+(points[i]-points[j])*(y-u)/(v-u)))
    }
    row.sort((a,b)=>a-b)
    for(let i=0;i<row.length;i+=2)box(color,row[i],y,row[i+1]-row[i]+1)
   }
   line(color,...points,points[0],points[1])
  }
  return {image,box,line,poly}
 }
 function impala(yaw,lit){
  const {image,box,line,poly}=sheet(82,44)
  const light=lit?ivory:lilac
  // Rear axle and wheel wells. The cabin shifts slightly over the axle
  // under steering. The number plate stays in the middle of the bumper.
  box(ink,11,35,60,6)
  for(const left of [true,false]){
   const x=left?7:65
   box(ink,x,36,10,7);box(ink,x+1,43,8)
   box(left?fire:iris,left?x:x+9,37,1,5)
   box(plum,x+(left?2:7),39,1,4)
  }
  const a=yaw
  poly(ink,8,14,14+a,3,17+a,1,24+a,0,57+a,0,64+a,1,67+a,3,73,14,
   79,19,81,25,81,33,78,38,74,39,7,39,3,38,0,33,0,25,2,19)
  line(light,22+a,0,57+a,0,64+a,1,67+a,3,73,14)
  line(iris,54+a,1,62+a,2,65+a,3,71,14)
  line(fire,8,14,14+a,3,17+a,1,24+a,0,38+a,0)
  line(ivory,9,14,15+a,3,18+a,2,24+a,1,32+a,1)
  // Window trim, reflections on the rear glass and the driver's silhouette.
  poly(grape,12+a,13,17+a,4,21+a,3,60+a,3,64+a,4,69+a,13)
  poly(plum,15+a,12,19+a,5,62+a,5,67+a,12)
  line(lilac,12+a,13,17+a,4,20+a,3,61+a,3,64+a,4,69+a,13)
  line(honey,12+a,13,17+a,4,20+a,3,25+a,3)
  line(iris,17+a,10,19+a,6,21+a,6)
  box(ink,38+a,6,6,2);box(ink,40+a,4,1,2)
  poly(ink,21+a,13,24+a,11,24+a,8,26+a,7,29+a,7,31+a,9,31+a,11,35+a,13)
  box(ink,51+a,11,10,3);box(ink,52+a,10,8)
  box(lilac,12+a,14,58)
  // Distinct flat facets on the boot, with moonlight on the left edge.
  poly(plum,3,19,9,14,72,14,78,19,64,18,19,18)
  line(light,10,14,71,14,77,17,79,21,80,24)
  line(iris,44,15,68,15,75,18,77,21)
  line(grape,28,16,59,16,72,18)
  line(iris,42,17,61,17,73,19)
  poly('#853654',3,20,9,14,24,14,13,17)
  line(honey,1,24,3,19,9,14,25,14)
  line(fire,5,20,10,16,20,15)
  line(ivory,8,16,11,14,18,14)
  line(ivory,5,18,11,17,15,17)
  line(grape,3,22,18,20,63,20,78,22)
  // A tiny bow tie and chrome lock above the plate.
  box(lilac,35,21,12);box(ice,39,20,4,3);box('#e44a39',39,21,4)
  box(iris,27,25,28);box(grape,27,27,28,2);box(ice,40,26,2,2)
  for(const left of [true,false]){
   const x=left?2:52
   const rim=left?honey:light
   box(rim,x,24,28,6);box(ice,x+1,23,26);box(iris,x+1,30,26)
   box(ink,x+1,24,26,6)
   for(let j=0;j<3;j++){
    const t=x+1+j*9
    box('#c92142',t,25,8,4);box('#fa3b25',t+1,24,6,6)
    box(fire,t+1,25,6,4);box(lit?ivory:honey,t+1,26,6,2)
   }
   // A deep violet chrome bumper with a narrow strip of reflected road.
   const b=left?1:51
   box(grape,b,31,30,3);box(plum,b+2,34,27,3)
   line(iris,b+2,33,b+3,36,b+4,37,b+27,37)
   box(light,b,31,30);box(ice,b+2,31,16)
   box(left?fire:iris,b+5,32,9)
   box(left?ivory:lilac,b+8,32,3)
   const guard=left?29:50
   box(ink,guard,31,3,8);box(ice,guard,31,3);box(iris,guard,32,1,6)
  }
  box(fire,32,31,18,8);box(honey,32,31,18,7);box(ivory,32,31,18)
  return image
 }
 // Use native-size letters. A single column or row lost to resampling
 // would erase the stems of the B or merge the arms of the Y.
 function plate(large){
  const {image,box}=sheet(large?23:17,large?9:7)
  const glyphs=large
   ? {B:[30,17,17,30,17,17,30],A:[14,17,17,31,17,17,17],Y:[17,17,10,4,4,4,4]}
   : {B:[6,5,6,5,6],A:[2,5,7,5,5],Y:[5,5,2,2,2]}
  const columns=large?5:3
  box(honey,0,0,image.width,image.height)
  for(let i=0;i<4;i++){
   const rows=glyphs['BABY'[i]]
   for(let y=0;y<rows.length;y++)for(let x=0;x<columns;x++){
    if(rows[y]&(1<<(columns-1-x)))box(ink,(large?0:1)+i*(columns+1)+x,1+y)
   }
  }
  return image
 }
 const labels=[]
 // The lower folds lag behind the shoulders, and the long shreds snap
 // back at different moments to keep the silhouette alive.
 function wraith(frame,lit){
  const {image,box,line,poly}=sheet(44,72)
  const phase=frame*PI/4
  const sway=round(2*sin(phase)),tail=round(3*sin(phase-1.6))
  const left=round(2*sin(phase-.6)),right=round(2*sin(phase+1.3))
  const rim=lit?ivory:lilac,edge=lit?honey:iris
  // Long, loose ribbons of the veil visible behind the arms.
  for(const dir of [-1,1]){
   const off=dir<0?left:right
   const mx=x=>dir<0?x:43-x
   const light=dir<0?honey:rim
   poly(grape,mx(17),14,mx(12),15,mx(7),11+off,mx(4),12+off,mx(2),15+off,
    mx(6),13+off,mx(10),17,mx(13),19,mx(17),18)
   line(light,mx(2),15+off,mx(4),12+off,mx(7),11+off,mx(12),15,mx(16),14)
   // Bent arms and two separate claw tips reach out from each sleeve.
   const palm=27+off
   poly(grape,mx(17),17,mx(11),19,mx(8),23+off,mx(3),palm-1,mx(0),palm+3,
    mx(1),palm+6,mx(3),palm+2,mx(5),palm+5,mx(5),palm+2,
    mx(8),palm+1,mx(7),palm+9,mx(11),palm+5,mx(15),24,mx(17),22)
   poly(ink,mx(13),21,mx(9),palm,mx(5),palm,mx(7),palm+1,
    mx(9),palm+1,mx(8),palm+6,mx(14),palm-1)
   line(rim,mx(7),palm+9,mx(9),palm+5,mx(10),palm+2)
   line(light,mx(1),palm+6,mx(0),palm+3,mx(3),palm-1,mx(8),23+off,mx(11),19,mx(16),17)
   line(rim,mx(5),palm+5,mx(4),palm+2,mx(3),palm+2)
   line(ice,mx(5),palm-1,mx(8),palm-2)
  }
  // Flame-shaped body tapers all the way down to the road.
  poly(ink,14,18,29,18,35,25,32,33,36+sway,42,30+sway,38,31+sway,48,
   28+tail,54,25+sway,56,28+tail,60,27+tail,64,22+tail,67,20+tail,71,
   18+tail,66,21+tail,61,15+sway,56,12+sway,50,11+sway,54,9+sway,49,
   11+sway,39,6+sway,44,9+sway,34,10,27)
  poly(grape,28,18,33,25,31,31,35+sway,39,30+sway,36,29+sway,47,
   24+sway,54,27+tail,59,26+tail,63,21+tail,67,23+tail,62,
   20+sway,54,25+sway,45,26+sway,37,23+sway,32)
  poly(edge,31,23,34,26,32,33,36+sway,42,30+sway,37,30+sway,47,
   23+sway,55,26+tail,60,22+sway,57,21+sway,54,27+sway,45,27+sway,35)
  line(rim,29,18,35,25,33,33,36+sway,42,30+sway,38)
  line(rim,31+sway,38,31+sway,48,25+sway,56,28+tail,60,27+tail,64,
   22+tail,67,20+tail,71)
  line(ice,29+sway,43,29+sway,47,25+sway,51)
  poly(grape,16,20,11,30,10+sway,39,16+sway,32,13+sway,46,17+sway,52,
   20+tail,58,19+sway,51,17+sway,45,22+sway,35,21,26)
  line(fire,14,19,10,27,9+sway,34,6+sway,44,11+sway,39,9+sway,49,11+sway,54)
  line(honey,14,19,10,27,10+sway,34,7+sway,41)
  line(honey,11+sway,54,12+sway,50,15+sway,56,21+tail,61,18+tail,66,20+tail,71)
  line(rim,14,25,13,31,11+sway,36,17+sway,32,16+sway,39,13+sway,46,15+sway,50)
  line(iris,20,27,22+sway,36,18+sway,45,20+sway,51)
  line(grape,26,28,23+sway,38,20+sway,44)
  // Pointed hood. Keep the eye sockets dark even at full charge.
  poly(grape,22,0,28,4,31,10,31,14,34,22,28,20,23,27,
   21,31,16,22,11,20,13,13,13,8,17,3)
  poly(edge,22,1,28,5,30,10,30,15,33,21,29,18,27,18,27,12,21,6,16,11,13,16,14,9,18,4)
  line(rim,22,0,28,4,31,10,31,14,34,22,28,20,23,27,21,31)
  line(honey,22,0,17,3,13,8,13,13,11,20,16,22,21,31)
  line(ice,21,1,17,4,15,7)
  poly(ink,22,5,28,12,27,18,22,26,16,18,15,13,18,9)
  line(fire,22,5,18,9,15,13,16,18,20,22)
  line(ice,22,5,18,9,16,13)
  line(lilac,23,6,28,12,27,18,24,22)
  for(const x of [18,23]){
   box(fire,x,13,3,3);box(ivory,x,13,3,2)
   box(honey,x+(x===18?0:2),12)
  }
  return image
 }
 // A simpler intermediate pose keeps the edge of the hood continuous
 // between the distant silhouette and the detailed, near-camera pose.
 function drifter(frame,lit){
  const {image,box,line,poly}=sheet(22,36)
  const a=frame*PI/4,t=round(1.5*sin(a)),u=round(1.5*sin(a-1.6))
  const rim=lit?ivory:lilac
  poly(ink,10,2,14,4,16,10,20,13+t,21,18+t,17,15+t,
   16,19,18+t,23,15+t,22,14+t,27,10+u,35,6+t,29,
   5+t,23,3+t,25,5,17,4,15-t,0,18-t,1,13-t,6,9)
  poly(grape,12,12,15,9,20,13+t,20,15+t,17,14+t,15,18,17+t,23,
   14+t,21,12+t,25,9+u,30,10+u,35,7+t,28,9+t,22)
  line(rim,15,8,20,13+t,21,18+t,18,15+t,16,15+t,16,19,18+t,23,
   15+t,22,14+t,27,10+u,35)
  line(honey,6,9,1,13-t,0,18-t,4,15-t,5,17,3+t,25,
   5+t,23,6+t,29,10+u,35)
  line(iris,7,12,8,17,6+t,21,10+t,18,8+t,24,10+u,28)
  line(lilac,14,14,12+t,22,10+u,25)
  poly(iris,11,0,15,4,16,10,11,15,6,9,6,5)
  line(rim,11,0,15,4,16,10,11,15)
  line(honey,11,0,6,5,6,9,11,15)
  poly(ink,11,3,14,6,14,9,11,13,7,9,7,7)
  line(ice,11,3,7,6)
  box(honey,8,7,2,2);box(honey,12,7,2,2)
  box(ivory,8,7,2);box(ivory,12,7,2)
  return image
 }
 // At a distance, draw one big hood with a pair of bright eyes rather
 // than trying to scale down all of the narrow folds from the close cel.
 function distant(frame,lit,w){
  const h=round(w*1.64)
  const {image,box,line,poly}=sheet(w,h)
  const x=round((w-1)/2),r=w-1
  const tail=x+(frame?1:-1),rim=lit?ivory:lilac
  const eye=round(h*.217),arms=round(h*.4),heel=round(h*.72)
  const a=round(w*.2),b=r-a
  poly(iris,x,0,b,eye-1,b,arms-1,r,arms+1,r,arms+3,b,arms+2,b,heel,tail,h-1,
   a,heel,a,arms+2,0,arms+3,0,arms+1,a,arms-1,a,eye-1)
  line(rim,x,0,b,eye-1,b,arms-1,r,arms+1,r,arms+3,b,arms+2,b,heel,tail,h-1)
  line(ivory,x,0,a,eye-1,a,arms-1,0,arms+1,0,arms+3,a,arms+2,a,heel,tail,h-1)
  if(w>=10){
   poly(grape,x,arms,x+1,arms+2,x-1,heel,tail,h-3,x-2,heel)
   line(lilac,b-1,arms+1,x+1,heel)
  }
  const offset=w<12?1:2
  poly(ink,x,1,x+offset,eye-1,x+offset,eye+1,x,arms+1,x-offset,eye+1,x-offset,eye-1)
  box(honey,x-offset,eye,offset,offset);box(honey,x+1,eye,offset,offset)
  return image
 }
 function draw(C,image,x,y,w,h){
  C.save()
  C.imageSmoothingEnabled=false
  C.drawImage(image,round(x)-round(w/2),round(y)-round(h),round(w),round(h))
  C.restore()
 }
 function car(C,{x,y,w,h,steer=0,charge=false,reduced=false}){
  const yaw=reduced?0:round(max(-1,min(1,steer))*3)
  const key=yaw+(charge?8:0)
  if(!cars.has(key))cars.set(key,impala(yaw,!!charge))
  draw(C,cars.get(key),x,y,w,h)
  if(w>=64&&h>=34){
   const i=+(w>=112&&h>=56)
   if(!labels[i])labels[i]=plate(i===1)
   const tag=labels[i]
   C.drawImage(tag,round(x)-Math.floor(tag.width/2),round(y)-round(h*.204)-Math.floor(tag.height/2))
  }
 }
 function ghost(C,{x,y,w,h,time=0,charge=false,reduced=false}){
  // The amber rim remains moonward as the car passes on either side.
  const frame=reduced?0:Math.floor(time*10)%8
  const width=round(w),lit=!!charge
  if(width<1||h<1)return
  if(width<17){
   // At this scale one dropped column would make an eye disappear.
   const grid=max(7,width),pose=frame<4?0:1
   const key=32+grid*4+pose+(lit?2:0)
   if(!robes.has(key))robes.set(key,distant(pose,lit,grid))
   draw(C,robes.get(key),x,y,w,h)
  }else{
   const key=frame+(lit?8:0)+(width<34?16:0)
   if(!robes.has(key))robes.set(key,(width<34?drifter:wraith)(frame,lit))
   draw(C,robes.get(key),x,y,w,h)
  }
 }
 return {car,ghost}
})();
