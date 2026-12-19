/* The apparition is anchored at the projection of its contact with the road.
   Its robe catches the wind while the two sleeves reach independently. */
'use strict';
window.midnightSpecter=(()=>{
 const {sin,cos,min,max,round}=Math,TAU=Math.PI*2
 const sat=n=>min(1,max(0,n))
 const rigs=new WeakMap()
 let shadow
 function shade(){
  if(!shadow){
   shadow=document.createElement('canvas')
   shadow.width=shadow.height=96
   const q=shadow.getContext('2d'),g=q.createRadialGradient(48,48,0,48,48,48)
   g.addColorStop(0,'#090413');g.addColorStop(.41,'#090413a8');g.addColorStop(1,'#09041300')
   q.fillStyle=g;q.fillRect(0,0,96,96)
  }
  return shadow
 }
 // One-time cutouts in hundredths of each painting's width and height.
 // Keep the original moonlit side facing left in both lanes.
 function rig(sprite,pixel){
  if(rigs.has(sprite))return rigs.get(sprite)
  // Trim empty space from the moving pieces so the renderer only has to
  // sample the small patch of fabric which belongs to each joint.
  const H=min(sprite.height,400),W=round(sprite.width*H/sprite.height)
  const layer=(w=W,h=H)=>{
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   return c.getContext('2d')
  }
  // Grade the figure into the dark pass. Preserve alpha around the smoke so
  // the moving lights behind it still break through the silhouette.
  function tint(ctx){
   if(pixel)return
   ctx.globalCompositeOperation='source-atop'
   ctx.fillStyle='#08030c33'
   ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)
  }
  const body=layer()
  body.drawImage(sprite,0,0,W,H)
  tint(body)
  body.globalCompositeOperation='destination-out'
  function cut(left,top,width,height,d,remove=d){
   const part=layer(round(width*W),round(height*H)),path=new Path2D(d)
   part.save()
   part.translate(-left*W,-top*H);part.scale(W/100,H/100);part.clip(path)
   part.drawImage(sprite,0,0,100,100);part.restore()
   tint(part)
   body.save();body.scale(W/100,H/100)
   body.fill(new Path2D(remove));body.restore()
   return {image:part.canvas,left,top,width,height}
  }
  const left=cut(0,.12,.47,.34,pixel?
   'M0 29L6 29 25 23 34 21 41 13 45 15 37 23 30 28 21 39 15 42 15 35 9 45 0 45Z':
   'M0 28L15 28 33 22 42 13 46 15 37 22 31 34Q25 41 15 45L19 38 16 32 9 40 0 40Z',
   pixel?'M0 30H13L14 40 0 45Z':'M0 28H16L15 39H0Z')
  const right=cut(.63,.15,.37,.33,pixel?
   'M64 16L68 18 71 25 87 31 100 30 100 47 88 47 85 37 74 40 64 45 65 30Z':
   'M64 16L68 17 73 24 87 29 100 28 100 45 87 45 85 34 75 38 65 44 65 31Z',
   pixel?'M86 30H100V47H85Z':'M87 28H100V45H86Z')
  const hood=cut(.38,0,.37,.22,'M39 0H74L70 11 65 12 61 19 56 21 49 16 44 10Z')
  const result={body:body.canvas,left,right,hood}
  rigs.set(sprite,result)
  return result
 }
 return function specter(C,{sprite,x,y,groundY=y,h,w,p,time,meters,wind,side,hot,hit,age,haunt,
  pixel,lean,reduced,hash,spot,glowGold,glowPink,rain,charge,visibility=1}){
  const near=sat((p-.28)*1.7),lit=hot||charge||hit
  const fly=hit?sat(age/.46):0,opacity=visibility*(1-sat((fly-.07)*1.48))
  const contact=haunt?sat(1-age*4.2):opacity
  const clock=reduced?0:time+age*.6,air=reduced?0:meters*.037+clock*1.7
  const gust=reduced?0:.45*wind+.24*sin(air*.67)+side*near*.51
  const reach=reduced?0:haunt?1:near
  const leanIn=-side*reach*(haunt?.10:.034)
  const angle=reduced?0:.028*sin(air)+leanIn+.036*wind
  const hem=y+(pixel?0:h*.023*contact)
  const tx=x+w*.024+h*.63*sin(angle),ty=hem-h*.63*cos(angle)
  const target={x:tx,y:ty,w}
  if(h<1||fly>=1)return target
  C.save()
  const unit=max(1,w*.005)
  // A dark wake interrupts the moon path. Long, broken glints underneath
  // spread towards the viewer and shorten as the spirit breaks apart.
  if(contact>0){
   C.save()
   if(haunt)C.translate(0,groundY-y)
   const cx=x-w*.034,shine=(lit?.90:.38)*contact*(pixel?1:.56)
   spot(shade(),cx,y,w*1.48,h*.32,contact)
   if(!pixel)spot(shade(),cx-w*.052,y+h*.085,w*.76,h*.52,contact*.72)
   // The wet surface picks up a foreshortened silhouette. Sample separate
   // bands with slightly different normals rather than a clean mirror.
   if(h>24){
    const slices=lean?7:pixel?12:21
    C.save();C.translate(cx,y);C.scale(1,-1)
    for(let i=0;i<slices;i++){
     const u=i/slices,k=hash(i+41)
     const shift=u*(.14*sin(air*3+i*7)-gust*.27)
     const width=w*(1+shift+u*.34)
     C.globalAlpha=contact*(.53-.29*u)*(.36+.64*k)
     C.drawImage(sprite,0,sprite.height*(1-u-.96/slices),sprite.width,sprite.height*.96/slices,
      w*shift-width*.5,h*.41*u,width,h*.41*(.35+k*.72)/slices)
    }
    C.restore()
   }
   C.globalCompositeOperation='lighter'
   spot(glowPink,cx,y,w*1.52,h*.21,(pixel?.31:.086)*contact)
   spot(glowGold,cx-w*.11,y+h*.097,w*.41,h*.38,shine*.38)
   // Backlight the hood through the spray while it is still in the distance.
   spot(glowGold,x-w*.17,y-h*.69,w*1.38,h*.89,(1-near)*contact*.55)
   spot(glowPink,x+w*.27,y-h*.55,w*1.3,h*1.2,(1-near)*contact*.48)
   const n=h<28?0:lean?15:pixel?23:54
   for(let i=0;i<n;i++){
    const u=(hash(i*97)+air*.51)%1,a=hash(i+389)-.5
    const gold=a<0||lit&&i%3
    const dx=w*(a*(.42+u*.21)-u*gust*.17)
    const dy=h*(.015+u*u*.48)
    C.globalAlpha=shine*(1-u*.94)*(.36+hash(i*17)*.64)
    C.fillStyle=gold?(i%4?'#ff8d23':'#ffe592'):'#ba7ae9'
    C.fillRect(round(cx+dx),round(y+dy),max(1,round(w*(.012+hash(i)*(pixel?.13:.057)))),pixel?1:unit)
   }
   // Curved bow waves and spray drift out of the headlights.
   if(!reduced&&h>28){
    for(let i=0;i<3;i++){
     const t=(i/3+air*.54)%1
     C.globalAlpha=(1-t)*(.24+rain*.39)*contact*(pixel?1:.52)
     C.lineWidth=pixel?1:unit*.74
     C.strokeStyle=lit?'#ffc05a':'#b38ad7'
     C.beginPath()
     C.ellipse(cx-w*t*.085*gust,y+h*.043*t,w*(.09+t*.53),h*(.008+t*.062),0,.24,2.91)
     C.stroke()
    }
   }
   C.restore()
  }
  if(opacity>0){
   C.save()
   C.translate(x,hem);C.rotate(angle)
   if(hit)C.translate(w*side*fly*.33,-h*fly*.14)
   // Loose scraps drag through the surface, swept outwards by the tyres.
   if(!pixel&&h>52&&contact>0){
    for(let i=0;i<(lean?5:9);i++){
     const t=(air*.48+hash(i+997))%1,dir=i%2?1:-1
     const a=w*(dir*.052+gust*.052)
     const b=w*(dir*(.12+t*.26)+t*gust*.12)
     C.globalAlpha=contact*sin(t*Math.PI)*.68
     C.fillStyle=i%3?'#090411':'#351623'
     C.beginPath();C.moveTo(a,-h*.19)
     C.bezierCurveTo(-a,-h*.11,a,h*.008,b,h*t*.047)
     C.bezierCurveTo(-a,-h*.011,-a,-h*.073,a-w*.048,-h*.209)
     C.fill()
    }
   }
   // Tapered folds spool away from the shoulders. The wave travels from
   // the fixed seam out to the free end with a phase lag on each edge.
   const lineCount=lean||h<45?4:pixel?6:10
   for(let i=0;i<lineCount;i++){
    const dir=i%2?1:-1,phase=air*2+i*5.4
    const a=w*(.055+dir*.14),b=h*(-.82+hash(i+19)*.55)
    const drift=w*(gust*.39+dir*(.22+hash(i*14)*.22+fly*.29))
    const lift=h*(.10+.14*hash(i*6)+.07*sin(phase-.9))
    const endX=a+drift+w*.08*cos(phase-1.7),endY=b+lift+h*.087*sin(phase-2.1)
    const bendX=a+drift*.52+w*.14*sin(phase)
    const thick=h*(.014+hash(i+87)*.024)
    C.globalAlpha=(pixel?.93:.72)*opacity
    C.fillStyle=i%3===0?'#080413':dir<0?'#25131a':'#1f1030'
    C.beginPath()
    C.moveTo(a,b)
    C.bezierCurveTo(bendX,b+thick*cos(phase),a+drift*.25,b+lift,endX,endY)
    C.bezierCurveTo(a+drift*.31,b+lift+thick*2,bendX,b+thick*2,a,b+thick*2)
    C.fill()
    C.globalAlpha=(lit?.74:.43)*opacity
    C.lineWidth=pixel?1:max(.7,w*.005)
    C.strokeStyle=dir<0||charge?'#ffae50':'#ba83e2'
    C.beginPath();C.moveTo(a,b)
    C.bezierCurveTo(bendX,b+thick*cos(phase),a+drift*.25,b+lift,endX,endY)
    C.stroke()
   }
   const fade=opacity*(.86+near*.14)
   const tilt=reduced||h<32?0:.065*sin(clock*3.1)-side*reach*.11
   C.globalAlpha=fade
   if(pixel&&h<32)C.drawImage(sprite,-w*.5,-h,w,h)
   else{
    const r=rig(sprite,pixel)
    function limb(part,ax,ay,turn){
     C.save();C.translate((ax-.5)*w,(ay-1)*h)
     C.rotate(turn)
     C.drawImage(part.image,(part.left-ax)*w,(part.top-ay)*h,part.width*w,part.height*h)
     C.restore()
    }
    const raise=haunt?.36:.22
    C.drawImage(r.body,-w*.5,-h,w,h)
    limb(r.left,.40,.17,reduced?0:.03+.09*sin(air*1.5)+raise*reach*(side>0?1:.37)+fly*.55)
    limb(r.right,.66,.20,reduced?0:-.03+.09*sin(air*1.6+.8)-raise*reach*(side<0?1:.37)-fly*.65)
    limb(r.hood,.56,.15,tilt)
   }
   // Warm highlights stay on the eyes and the backlit edge of the shroud.
   const eyeY=pixel?.108:.085,eyeX=w*.06+h*(.15-eyeY)*sin(tilt)
   C.globalCompositeOperation='lighter'
   spot(glowGold,eyeX,h*(eyeY-1),w*.23,h*.085,opacity*(lit?.78:.50))
   C.globalAlpha=opacity
   C.fillStyle=lit?'#fff6be':'#ff9811'
   for(const e of [-1,1]){
    const size=max(1,w*(lit?.014:.009))
    C.fillRect(eyeX+w*.021*e-size*.5,h*(eyeY-1)-size*.34,size,max(.88,size*.68))
   }
   spot(glowGold,-w*.24,-h*.52,w*.45,h*.85,opacity*(lit?.26:.09))
   if(lit)spot(glowGold,w*.024,-h*.63,w*.41,h*.29,opacity*(.41+.15*sin(clock*16)))
   C.restore()
  }
  // Tiny cinders graze the cloth and the road. On contact the wind tears
  // out dark scraps behind the iron's spray of bright sparks.
  if(h>25&&!reduced){
   const n=lean?11:pixel?16:30
   for(let i=0;i<n;i++){
    const u=(hash(i+190)+air*.44)%1,dir=i%2?1:-1
    if(hit){
     const t=sat((fly-hash(i)*.14)*1.13)
     const theta=hash(i+25)*TAU,dist=w*t*(.37+hash(i*7))
     const fx=tx+cos(theta)*dist+w*side*t*.28,fy=ty+sin(theta)*dist+h*(hash(i*8)-.5)*.76+h*t*t*.42
     const dx=cos(theta+t*8)*w*.054,dy=sin(theta+t*8)*h*.047
     C.globalAlpha=sat(t*9)*sat((1-t)*2)
     C.fillStyle=i%4===0?'#f09a52':'#140a21'
     C.beginPath();C.moveTo(fx,fy);C.lineTo(fx+dx,fy+dy)
     C.lineTo(fx-dy*.3,fy+dx*.3);C.fill()
    }else{
     const spray=i%3===0
     const fx=x+w*(dir*(.11+.50*u)*hash(i+50)+u*gust*.39)
     const fy=(spray&&haunt?groundY:y)-h*(spray?u*(1-u)*(.25+rain*.40):.14+hash(i+70)*.76-.20*u)
     C.globalAlpha=visibility*sin(u*Math.PI)*(lit?.96:.73)*(spray?contact:1)
     C.fillStyle=spray?'#f0bd96':i%2?'#f98626':'#ffc668'
     C.fillRect(round(fx),round(fy),pixel?1:unit*(spray?1:1.7),pixel?1:unit)
    }
   }
  }
  C.restore()
  return target
 }
})();
