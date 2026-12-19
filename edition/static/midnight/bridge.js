/* Each lattice bay belongs to two permanent stations along Blackwater Bridge.
   Only one in four bays has an overhead portal, keeping the sky open. */
'use strict'
window.midnightBridge=(()=>{
 const rail=5.96,cap=8.25
 const {min,max,round}=Math
 const clamp=x=>min(1,max(0,x))
 const night={iron:'#090610',steel:'#1a1121',edge:'#442637',gold:'#95502c',lamp:'#ffdf97'}
 const retro={iron:'#09061a',steel:'#241339',edge:'#512456',gold:'#ba5829',lamp:'#fff5b5'}

 function portal(C,a,b,paint,detail){
  // Roof chord, its underside, and a triangular knee at each upright.
  const ax=a.x,bx=b.x,ay=a.y-a.k*9.2,by=b.y-b.k*9.2
  C.fillStyle=paint.iron;C.beginPath()
  C.moveTo(ax,ay);C.lineTo(bx,by)
  C.lineTo(bx,by+b.k*.73);C.lineTo(ax,ay+a.k*.73)
  C.fill()
  if(detail){
   C.fillStyle=paint.edge;C.beginPath()
   C.moveTo(ax,ay);C.lineTo(bx,by)
   C.lineTo(bx,by+b.k*.07);C.lineTo(ax,ay+a.k*.07)
   C.fill()
  }
  for(const sign of [-1,1]){
   const p=sign<0?a:b
   C.save()
   C.translate(p.x,p.y-9.2*p.k);C.scale(-sign*p.k,p.k)
   C.fillStyle=paint.iron;C.beginPath()
   C.moveTo(-.31,.04);C.lineTo(.25,.04);C.lineTo(.25,.63)
   C.lineTo(2.86,.63);C.lineTo(.22,3.32);C.lineTo(-.31,3.32)
   C.fill()
   if(detail){
    C.fillStyle=paint.steel;C.beginPath()
    C.moveTo(.41,.83);C.lineTo(2.18,.83);C.lineTo(.41,2.63);C.fill()
    C.fillStyle=paint.edge;C.fillRect(-.37,-.045,.7,.12)
    C.fillRect(.36,.83,.049,1.77)
    C.fillRect(-.33,3.14,.62,.089)
   }
   C.restore()
  }
 }

 function lamp(C,env,p,sign,paint,alpha){
  const {pixel,spot,glowGold}=env
  const k=p.k,x=p.x-sign*k*.84,y=p.y-k*5.78
  C.fillStyle=paint.iron
  C.fillRect(min(p.x,x)-.05*k,y-k*.63,k*.94,max(1,k*.115))
  C.fillRect(x-k*.046,y-k*.56,max(1,k*.092),k*.46)
  C.fillRect(x-k*.35,y-k*.25,k*.7,max(1,k*.21))
  // The lamp and its wet reflection stay tied to the same abutment.
  C.globalCompositeOperation='lighter'
  spot(glowGold,x,y,k*2.6,k*2.7,.42*alpha)
  spot(glowGold,x,p.y,k*2.25,k*.87,.24*alpha)
  if(!pixel)spot(glowGold,x,y,k*1.25,k*.77,.55*alpha)
  C.globalCompositeOperation='source-over'
  C.globalAlpha=alpha;C.fillStyle=paint.lamp
  C.fillRect(round(x-k*.235),round(y-k*.065),max(1,round(k*.47)),max(1,round(k*.13)))
 }

 return function bridge(C,env,s){
  const i=(s%2400-800)/16
  if(i<0||i>=28)return
  const {project,W,H,pixel,lean}=env,paint=pixel?retro:night
  const a=project(s,-rail),b=project(s,rail)
  const farL=project(s+16,-rail),farR=project(s+16,rail)
  if(!(farL.k>0||farR.k>0))return
  const width=min(W*1.18,H*1.5)
  const k=max(a.k,b.k)
  // Fade distant, already full-height assemblies into the valley mist.
  const depth=a.z??(k>0?width/k:0)
  const alpha=clamp((172-depth)/83)
  if(!alpha)return
  const wide=i%4===0,detail=depth<(lean?48:75)
  C.save()
  C.globalAlpha=alpha
  if(i===27&&farL.k>0&&farR.k>0)portal(C,farL,farR,paint,detail)
  for(const sign of [-1,1]){
   let p=sign<0?a:b
   const q=sign<0?farL:farR
   if(!(q.k>0))continue
   const visible=p.k>0&&p.k<width
   let start=0
   if(!visible){
    // Clip a strut that crosses the camera plane. Its tip must continue
    // out of frame after the nearest upright has passed behind the driver.
    const m=project(s+15,sign*rail)
    if(!(m.k>q.k))continue
    start=clamp(1-(1/q.k-1/width)/(1/q.k-1/m.k)/16)
    p=project(s+16*start,sign*rail)
    if(!(p.k>0))continue
   }
   if(min(p.x,q.x)>W+2*p.k||max(p.x,q.x)<-2*p.k)continue
   // Vertical dimensions and girder gauges are expressed in metres.
   function beam(h1,h2,w,color){
    const y1=p.y-(h1+(h2-h1)*start)*p.k,y2=q.y-h2*q.k
    C.fillStyle=color;C.beginPath()
    C.moveTo(p.x,y1);C.lineTo(q.x,y2)
    C.lineTo(q.x,y2+w*q.k);C.lineTo(p.x,y1+w*p.k);C.fill()
   }
   beam(cap,cap,.34,paint.iron)
   const from=i%2?.94:cap,to=i%2?cap:.94
   beam(from,to,pixel?.49:.4,paint.iron)
   if(detail){
    beam(cap,cap,.052,paint.edge)
    beam(from,to,.051,sign>0?paint.edge:paint.steel)
    beam(1,1,.21,paint.iron)
   }
   const post=(point,heavy)=>{
    const w=point.k*(heavy?.54:.34),y=point.y-point.k*cap
    const left=point.x-w/2
    C.fillStyle=paint.iron
    C.fillRect(left,y,max(1,w),point.y-y)
    if(!detail)return
    const inside=sign<0?left+w*.8:left
    C.fillStyle=paint.edge;C.fillRect(inside,y,w*.2,point.k*cap)
    C.fillStyle=paint.steel;C.fillRect(left-w*.15,y,w*1.3,point.k*.22)
    C.fillRect(left-w*.29,point.y-point.k*1.28,w*1.58,point.k*1.3)
    C.fillStyle=paint.gold;C.fillRect(left-w*.29,point.y-point.k*1.28,w*1.58,point.k*.05)
   }
   if(i===27)post(q,true)
   if(!visible)continue
   post(p,wide)
   if(wide||((i&1)===0&&sign===(i%8===2?1:-1)))lamp(C,env,p,sign,paint,alpha)
  }
  if(wide&&a.k>0&&b.k>0&&a.k<width&&b.k<width)portal(C,a,b,paint,detail)
  C.restore()
 }
})()
