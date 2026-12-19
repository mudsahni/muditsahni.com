/* Midnight Run. Render a curved ribbon in perspective. Distant objects, lane
   paint, trees and rail posts share the same depth and lateral projection. */
'use strict'
window.midnightRoad=function(canvas,assets,reduced){
 const C=canvas.getContext('2d',{alpha:false})
 const {abs,sin,cos,floor,min,max,round,PI}=Math
 const clamp=(n,a=0,b=1)=>min(b,max(a,n))
 const hash=i=>{let n=(i*23879+51781)|0;n=Math.imul(n^(n>>>15),0x85ebca6b);return ((n^(n>>>12))>>>0)/4294967296}
 const TAU=PI*2
 let W,H,pixel,lean,portrait,horizon,depth,hp,carW,lane,playerY,turn,offset,tide,time,carX,thunder=-10
 let baseW,angle,side,vp,lines
 let texture,trees,forest,glowGold,glowRed,glowPink,shadow,vignette,bank
 const cached=[]
 const sheet=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el}
 function glow(color){
  const el=sheet(160,160),ctx=el.getContext('2d'),g=ctx.createRadialGradient(80,80,0,80,80,80)
  g.addColorStop(0,color+'ff');g.addColorStop(.18,color+'b0');g.addColorStop(.55,color+'33');g.addColorStop(1,color+'00')
  ctx.fillStyle=g;ctx.fillRect(0,0,160,160);return el
 }
 function spot(el,x,y,w,h,alpha){
  if(alpha<=0)return
  C.globalAlpha=clamp(alpha);C.drawImage(el,x-w*.5,y-h*.5,w,h);C.globalAlpha=1
 }
 // One repeat is 31 metres of paving. Compose the aggregate, potholes,
 // chipped paint and pools once. The transparent light map is sampled at the
 // same depth as the paving but tracks the moon, independent of the bends.
 function tarmac(){
  const w=pixel?248:1024,h=pixel?246:896
  const asphalt=sheet(w,h),ctx=asphalt.getContext('2d'),data=ctx.createImageData(w,h),d=data.data
  const light=sheet(w/2,h),q=light.getContext('2d'),shine=q.createImageData(w/2,h),r=shine.data
  const ripple=sheet(w/2,h),f=ripple.getContext('2d'),wake=f.createImageData(w/2,h),u=wake.data
  const palette=(n,step)=>pixel?floor(n/step+.4)*step:n
  for(let j=0;j<h;j++){
   const v=j/h
   const wave=.52*sin(58*TAU*v)+.32*sin(201*TAU*v)+.16*sin(13*TAU*v)
   const ice=hash(j)*.44+hash(j>>1)*.4+.19*wave
   const pool=.5+.3*sin(7*TAU*v)+.2*sin(23*TAU*v)
   const breakUp=hash(j*1213)
   const swerve=.026*sin(v*TAU*6)+.02*wave
   for(let i=0;i<w;i++){
    const l=(i/w-.5)*3.38,x=abs(l),dirt=hash(i+j*w)
    const n=hash(floor(i/(pixel?2:5))+13331*j)
    const noise=dirt*dirt*(.34+n*.77)
    const ridge=sin(l*128+swerve)+.36*cos(l*438+sin(l*44))
    const puddle=clamp(ice*1.6+pool*.5+sin(l*12+v*19)*.18+noise*.45-.83)
    const gravel=clamp((x-1.47)*6)
    const sheen=(.17+noise*1.28+.32*ridge+.56*puddle+.11*wave)*(1-gravel*.82)
    const k=4*(j*w+i)
    const amber=clamp(1-x*.75)*puddle**3*(.11+noise*1.23)
    // Two work-worn amber lines follow the bend all the way to the pass.
    const stripe=(abs(abs(l+.45)-.041)<(pixel?.019:.016)+.002*n)
    const edge=abs(x-1.456)<.013
    const paint=(stripe?1:edge?.63:0)*(.73+noise*.43+.19*wave-.16*(n<.13))
    const spark=dirt>.971&&n>.5?1:0
    d[k]=palette(7+sheen*23+amber*107+spark*26+paint*221,24)
    d[k+1]=palette(4+sheen*12+amber*31+spark*19+paint*(edge?161:102),16)
    d[k+2]=palette(11+sheen*(pixel?41:24)+spark*31+paint*(edge?130:11),31)
    d[k+3]=255
    if(i>=w/2)continue
    const a=abs(i*4/w-1+swerve),core=1/(1+a*a*65)
    const fog=1/(1+a*a*6)
    const flecks=hash(floor(i/(pixel?2:11))+j*599)
    const band=clamp(.34*wave+.46*breakUp+flecks*.85+noise*.2-.3)
    const salt=band*.7+noise*.76+.22*ice
    const power=(core*(.34+salt*1.34)+fog*(.18+salt*.73))*max(.09,.25+band*1.21-.15*ridge)
    const m=4*(j*w*.5+i)
    r[m]=palette(power*232,42);r[m+1]=palette(power**1.34*78,30)
    r[m+2]=palette(power**2*8,18);r[m+3]=255
    const beam=(.77*fog+.86*core)*salt*(.2+.8*band)
    u[m]=palette(beam*254,42);u[m+1]=palette(beam**1.7*48,22)
    u[m+2]=palette(beam*9,13);u[m+3]=255
   }
  }
  ctx.putImageData(data,0,0);q.putImageData(shine,0,0);f.putImageData(wake,0,0)
  return {asphalt,light,ripple,h}
 }
 function treeSheets(){
  const cuts=[0,.227,.501,.807,1],src=assets.trees
  const sprites=cuts.slice(0,4).map((a,i)=>{
   const w=cuts[i+1]-a,h=pixel?128:510,el=sheet(round(h*2*w),h),q=el.getContext('2d')
   q.drawImage(src,a*src.width,0,w*src.width,src.height,0,0,el.width,h)
   if(pixel){q.globalCompositeOperation='source-atop';q.fillStyle='#0a041a';q.fillRect(0,0,el.width,h)}
   return el
  })
  const woods=sheet(pixel?512:1500,pixel?120:290),ctx=woods.getContext('2d')
  for(let i=0;i<175;i++){
   const x=hash(i*819)*woods.width
   const h=(.18+hash(i*21)*.26+.37*(.5+.5*cos(x/woods.width*6*PI)))*woods.height
   for(const dx of [-woods.width,0,woods.width])ctx.drawImage(sprites[i%4],x+dx-h*.15,woods.height-h,h*.3,h)
  }
  forest=woods;return sprites
 }
 function shoulder(){
  const w=pixel?126:480,h=round(w*.46)
  const el=sheet(w,h),q=el.getContext('2d')
  // Ink silhouettes along the dark bank beyond the guardrail.
  for(let i=0;i<18;i++){
   const a=hash(i+345)
   const x=w*(.08+.78*a)
   const tall=h*(.15+.83*hash(i+6))*(.43+.57*sin(PI*a))
   q.drawImage(trees[i%4],x-.31*tall,h-tall,.62*tall,tall)
  }
  const edge=q.createLinearGradient(0,0,0,h)
  edge.addColorStop(0,pixel?'#622d78':'#3b2247')
  edge.addColorStop(1,'#090614');q.globalCompositeOperation='source-atop'
  q.globalAlpha=pixel?.65:.54;q.fillStyle=edge;q.fillRect(0,0,w,h)
  return el
 }
 function size(retro,light=false){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  portrait=w/h<.96;pixel=retro;lean=light
  const scale=retro?min(1,portrait?230/w:440/w,520/h):min(devicePixelRatio||1,2,1920/w,1700/h,Math.sqrt((light?680000:1880000)/(w*h)))
  W=canvas.width=round(w*scale);H=canvas.height=round(h*scale)
  C.imageSmoothingEnabled=!pixel
  canvas.style.imageRendering=pixel?'pixelated':'auto'
  // Keep the two sets of procedurally shaded textures available for instant switches.
  if(!cached[+pixel]){
   trees=treeSheets()
   cached[+pixel]={trees,forest,texture:tarmac(),bank:shoulder()}
  }
  ;({trees,forest,texture,bank}=cached[+pixel])
  if(!glowGold){glowGold=glow('#ff9f31');glowRed=glow('#ff2405');glowPink=glow('#c874ff');shadow=glow('#030105')}
  lines=new Float64Array((H+1)*7)
  baseW=min(W*(portrait?.336:.284),H*.53)
  vignette=C.createRadialGradient(W*.5,H*.48,min(W,H)*.32,W*.5,H*.48,Math.hypot(W,H)*.55)
  vignette.addColorStop(0,'#04010b00');vignette.addColorStop(.63,'#04010b19');vignette.addColorStop(1,'#020008a8')
 }
 function img(id){return assets[id+(pixel?'8':'')]}
 function camera(g){
  const z=tide/84
  // A hard cut low to the shoulder reveals the flank in the last beat. The
  // road, the car and the apparition still share a single camera transform.
  const e=g.enemy
  angle=!reduced&&e.eta<.84&&g.adjacent&&!(g.cut?.auto||g.rush&&!g.cut)
  side=Math.sign(e.lane-g.x)||-1
  const speed=1-.07*g.boost
  carW=angle?min(W*.526,H*.94):baseW*speed
  // Center the pair in the close camera even when a buffered hit lands
  // partway through a lane change. Keep the rod and its target in view.
  lane=angle?W*.48/abs(e.lane-g.x):carW*(portrait?1.083:1.16)
  const push=angle?side*W*.202:0
  offset=angle?g.x*lane+push:g.x*lane*(portrait?.225:.279)
  horizon=round(H*(portrait?(angle?.509:.466):(angle?.535:.502)))
  playerY=round(H*(portrait?(angle?.755:.753):(angle?.838:.846)))
  depth=playerY-horizon
  turn=baseW*(.49*sin(z+.45)+.31*sin(z*1.84+.65))
  hp=baseW*.44*cos(z*1.27+.4)
  vp=portrait?W*.555-turn*.157+(angle?side*.018*W:0):W*.5-turn*.21+(angle?side*.066*W:0)
  carX=at(1,g.x)
 }
 function center(p){
  const z=max(0,1-p)
  return W*.5-offset*p+(vp-W*.5)*(1-p)+p*z*z*(turn*5.4+hp*3.8*cos(p*7.7))
 }
 const at=(p,l)=>center(p)+l*lane*p
 const py=p=>horizon+p*depth
 function poly(color,...v){
  C.fillStyle=color;C.beginPath();C.moveTo(v[0],v[1])
  for(let i=2;i<v.length;i+=2)C.lineTo(v[i],v[i+1])
  C.closePath();C.fill()
 }
 function line(color,x1,y1,x2,y2,w){
  C.lineWidth=max(.84,w);C.strokeStyle=color;C.beginPath();C.moveTo(x1,y1);C.lineTo(x2,y2);C.stroke()
 }
 function sky(){
  const plate=img('pan')
  const margin=portrait?max(0,horizon-W*(pixel?.693:.808)):0
  const skyH=(horizon-margin)/(pixel?.947:.965),skyW=skyH*2
  const left=vp-(pixel?.505:.482)*skyW
  const sx=plate.width,sy=plate.height
  const moon=left+skyW*(pixel?.334:.35)
  C.fillStyle='#060311';C.fillRect(0,0,W,H)
  // Hold the moon circular, extending only the empty sides of the plate
  // for ultrawide screens. The far switchbacks meet the vanishing point.
  const l=.225,r=.627,x1=round(left+skyW*l),x2=round(left+skyW*r)
  C.save()
  if(margin>0){
   // Reflect the wisps at the very top into the safe area of tall phones.
   C.translate(0,margin)
   C.save();C.scale(1,-1)
   C.drawImage(plate,0,0,sx,.049*sy,left,-1,skyW,margin+2)
   C.restore()
   const night=C.createLinearGradient(0,-margin,0,0)
   night.addColorStop(0,'#090510');night.addColorStop(1,'#09051000')
   C.fillStyle=night;C.fillRect(0,-margin,W,margin)
  }
  if(left<=0&&left+skyW>=W)C.drawImage(plate,left,0,skyW,skyH)
  else{
   if(x1>0)C.drawImage(plate,0,0,l*sx,sy,0,0,x1+1,skyH)
   C.drawImage(plate,sx*l,0,(r-l)*sx,sy,x1,0,x2-x1,skyH)
   if(x2<W)C.drawImage(plate,r*sx,0,(1-r)*sx,sy,x2-1,0,W-x2+1,skyH)
  }
  C.restore()
  if(time-thunder<.21&&!reduced){
   C.fillStyle='rgba(209,171,250,'+((time-thunder<.07?.23:.08))+')';C.fillRect(0,0,W,horizon)
  }
  const h=H*.18,w=h*5.1
  const fog=C.createLinearGradient(0,horizon-.012*H,0,horizon+h*.38)
  fog.addColorStop(0,'#14082300');fog.addColorStop(.73,pixel?'#160c29':'#160c1a');fog.addColorStop(1,'#070412')
  C.fillStyle=fog;C.fillRect(0,horizon-.012*H,W,h+horizon)
  // Parallax on the low hillsides leaves an opening towards the pass.
  for(const sign of [-1,1]){
   const x=vp+(sign===-1?-w:0)+sign*baseW*.36
   C.save()
   C.translate(x+(sign===1?0:w),horizon)
   C.rotate(-sign*.18)
   C.globalAlpha=.49
   C.drawImage(forest,sign===1?0:-w,-h*.127,w,h*.35)
   C.restore()
  }
  return moon
 }
 function asphalt(g,moon){
  const t=texture,step=pixel?1:max(1,round(H/(lean?310:615)))
  const n=H-horizon
  const near=angle?5.15:8.1
  const stride=near*t.h/31
  // Perspective scanlines map world distance onto a moving ribbon. Filter
  // more rows per sample near the horizon to avoid sparkling noise there.
  let idx=0
  for(let row=0;row<=n;row+=step){
   const p=(row+.55*step)/depth,s=p*lane
   const mid=center(p),y=horizon+row
   const sample=floor(stride/p+g.meters*t.h/31)%t.h
   const count=min(t.h-sample,max(1,min(44,round(stride*step/(depth*p*p)))))
   const x=round(mid-1.69*s),w=max(2,round(3.38*s))
   C.drawImage(t.asphalt,0,sample,t.asphalt.width,count,x,y,w,step)
   // Specular path follows the moon towards the camera. Clip each fragment
   // to the road instead of letting it spill over the mountainside.
   const mx=mid+(moon-mid)*min(.75,p*.61)+sin(p*7+g.meters*.013)*s*.082
   const mw=lane*(.12+1.17*p)
   const l=max(x,mx-mw*.5),r=min(x+w,mx+mw*.5)
   if(r>l+.5){
    lines[idx++]=(l-mx+mw*.5)/mw*t.light.width
    lines[idx++]=sample;lines[idx++]=(r-l)/mw*t.light.width;lines[idx++]=count
    lines[idx++]=l;lines[idx++]=y;lines[idx++]=r-l
   }
  }
  // Batch additive drawing to avoid a GPU blend-mode change per road row.
  C.globalCompositeOperation='lighter'
  for(let i=0;i<idx;i+=7){
   const p=(lines[i+5]-horizon)/depth
   C.globalAlpha=clamp((.98-.23*p+.1*g.rain+.35*g.boost)*(pixel?.91:.95))
   C.drawImage(t.light,lines[i],lines[i+1],lines[i+2],lines[i+3],lines[i+4],lines[i+5],lines[i+6],step)
  }
  C.globalAlpha=1
  spot(glowGold,vp,horizon,baseW*.64,H*.078,.53)
  for(const s of [-1,1]){
   // Passing spray catches the dipped beams on either side of the bonnet.
   for(let j=0;j<5;j++){
    const p=.73-j*.062
    const bx=at(p,g.x+s*.29)
    spot(glowGold,bx,py(p),lane*(.66+j*.057),depth*(.42-j*.022),.18-.029*j)
   }
  }
  C.globalCompositeOperation='source-over'
 }
 function roadside(g){
  const interval=5.2,phase=g.meters%interval,start=floor(g.meters/interval)
  const end=(H-horizon)/depth
  const near=angle?5.15:8.1
  for(let i=lean?21:30;i>=0;i--){
   const z=i*interval-phase+3.1
   if(z<1.45)continue
   const p=near/z,q=near/(z+interval),k=start+i
   for(const sign of [-1,1]){
    const f=k*2+sign*33
    const tx=at(p,(2.26+hash(f)*.81)*sign),top=py(p)
    const h=lane*(1.61+hash(f+14)*2.38)*p,tree=trees[(k+(sign<0?3:0))%4]
    const stand=sign>0?cos(k*.39)>.12:sin(k*.43)>.92
    if(tx>-h*.31&&tx<W+h*.31&&p<end+.4&&stand&&p>.094&&(tx<W*.16||tx>W*.76)){
     const height=h*clamp((p-.087)*13)*clamp((abs(tx/W-.46)-.295)*8)
     if(height>1)C.drawImage(tree,round(tx-height*.22),round(top-height),round(height*.44),round(height))
    }
    const bx=at(p,(2.25+hash(f+2)*.24)*sign)
    if((!lean||i<15)&&bx>-lane*p&&bx<W+lane*p){
     const s=lane*p*(.96+hash(f+44)*.6)
     const bh=s*(sign>0?.49:.28)
     C.drawImage(bank,bx-s*.5,top-bh,s,bh)
    }
    const sz=lane*p
    const x=at(p,1.596*sign),x2=at(q,1.596*sign)
    const v=top-sz*.138,v2=py(q)-lane*.138*q
    if(min(x,x2)>W+sz*.08||max(x,x2)<-sz*.08)continue
    // Shaped steel rails with alternating reflective marker posts.
    C.fillStyle='#080410';C.fillRect(x-sz*.028,v,sz*.056,sz*.18)
    poly(pixel?'#371952':'#2b1922',x,v,x2,v2,x2,v2+lane*q*.066,x,v+sz*.066)
    line(pixel?'#ff8737':'#c17647',x,v,x2,v2,.009*sz)
    line('#0b0510',x,v+sz*.037,x2,v2+lane*q*.037,.019*sz)
    line('#925035',x,v+sz*.066,x2,v2+lane*q*.066,.006*sz)
    if(k%2||p<.062)continue
    const ly=v-sz*.105
    C.fillStyle='#d3af81';C.fillRect(x-sz*.018,ly-sz*.042,max(1,sz*.036),sz*.14)
    C.fillStyle='#3d1924';C.fillRect(x-sz*.018,ly,max(1,sz*.036),sz*.049)
    spot(glowGold,x,ly,sz*.29,sz*.31,.75)
    C.fillStyle=pixel?'#ffff9b':'#fff6bb'
    C.fillRect(round(x-sz*.015),round(ly),max(1,round(sz*.032)),max(1,round(sz*.023)))
   }
  }
 }
 function car(g){
  const x=carX,y=playerY,w=carW,h=w*(angle?.667:.56)
  const bob=reduced?0:h*.004*sin(g.meters*1.36)
  const flip=angle&&side>0?-1:1
  const cab=img(angle?'angle':'car')
  C.save();C.translate(x,y+bob);C.scale(flip,1)
  spot(shadow,0,-h*.036,w*1.61,h*.51,1)
  spot(shadow,0,-h*.051,w*1.42,h*.39,1)
  if(angle)spot(shadow,-.33*w,-.149*h,w*.58,h*.23,.98)
  C.globalCompositeOperation='lighter'
  const lampY=angle?-.417:-.39
  for(const sign of [-1,1]){
   const u=angle?(sign<0?-.082:.37):sign*.31
   const lx=w*u
   const wet=texture.ripple
   spot(glowRed,lx,h*.18,w*.53,h*1.4,.32+.095*g.boost)
   const streaks=pixel?24:lean?39:82
   const dim=min(h*1.75,H-y+h*.1)
   for(let i=0;i<streaks;i++){
    const t=i/streaks
    const r=(g.meters*.18+hash(i*17))%1
    const half=w*(.22+.17*t),dx=lx*(1+t*.43)+w*(angle?.21*t:0)
    const row=floor((tide*24+wet.height*(1-t)/(1+2*t))%wet.height)
    C.globalAlpha=clamp(.97-t*.81+r*.14)
    C.drawImage(wet,0,row,wet.width,min(2,wet.height-row),dx-half,t*dim,half*2,dim/streaks+1)
   }
   C.globalAlpha=1
  }
  C.globalCompositeOperation='source-over'
  C.rotate(reduced?0:g.steer*.038-turn/W*.052)
  const top=angle?-.858:-1
  C.drawImage(cab,-w*.5,h*top,w,h)
  if(flip<0){
   // The passenger-side camera reverses the silhouette. Keep the lettering
   // and number plate facing the viewer in either tracking shot.
   const patch=(u,v,a,b)=>{
    C.save();C.scale(-1,1)
    C.drawImage(cab,cab.width*u,cab.height*v,cab.width*a,cab.height*b,w*(.5-u-a),h*(top+v),w*a,h*b)
    C.restore()
   }
   patch(pixel?.563:.59,pixel?.648:.64,.14,.089)
   patch(.563,.463,.195,.036)
  }
  for(const sign of [-1,1]){
   const lx=w*(angle?(sign<0?-.082:.37):sign*.31)
   C.globalCompositeOperation='lighter'
   spot(glowRed,lx,h*lampY,w*.47,h*.51,.38)
   spot(glowGold,lx,h*lampY,w*.26,h*.13,pixel?.18:.34+g.boost*.29)
   if(g.boost>.025)spot(glowGold,lx,h*.09,w*.35,h*1.45,g.boost*.58)
   C.globalCompositeOperation='source-over'
   // The spray detaches from the base of each tyre and falls away in a fan.
   const wheel=angle?(sign<0?-.262:.286):sign*.37
   if(!reduced){
    C.globalCompositeOperation='lighter'
    const gold=sign<0||g.boost>.3
    const density=.72+g.rain*.26+g.boost*.23
    const dx=angle&&sign<0?.265:.27*sign
    const start=wheel+sign*.052
    const xx=w*start
    spot(gold?glowGold:glowPink,xx,0,w*.33,h*.21,density*.26)
    const drops=lean?54:pixel?61:124
    C.beginPath()
    for(let i=0;i<drops;i++){
     const a=(hash(i*37)+g.meters*.206)%1
     const scatter=hash(7*i)-.5
     const d=angle&&sign<0&&i%4===1
     const x0=d?-.454*w:xx
     const y0=d?-.149*h:0
     const tx=x0+w*(dx*a+(.037+a*.25)*scatter)
     const ty=y0+h*a*(.36*a-.48*hash(i+11))
     const fall=h*(.018*a+.003)
     C.moveTo(tx,ty)
     C.lineTo(tx+w*(dx+scatter*.25)*(.016+a*.093),ty+fall)
    }
    C.lineWidth=pixel?1:max(1,w*.0021)
    C.globalAlpha=density
    C.strokeStyle=gold?'#ffc494ad':'#e1b6ff88'
    C.stroke()
    C.globalAlpha=1;C.globalCompositeOperation='source-over'
   }
  }
  C.restore()
 }
 function phantom(g){
  const e=g.enemy,c=g.cut,age=c?.age||0
  const hit=c?.type==='hit',haunt=c?.type==='haunt',pass=c?.type==='pass'
  // It starts at the verge, then accelerates into the slipstream and briefly
  // keeps pace with the side window. All poses use a world-space road point.
  const eta=e.eta
  const p=1/(1+eta*(.39+.56*max(0,eta)))
  const dive=haunt?clamp(age/(c.scare?.36:.55)):0
  const drift=pass?age*1.77:0
  const verge=clamp((eta-1.21)*.47)
  const track=e.lane+verge*(e.lane||(g.count%2?1:-1))*.52
  const rawX=at(p,track)
  const x=rawX+(carX-rawX)*dive+drift*(rawX-carX)
  const y=py(p)-dive*carW*.371-sin(dive*PI)*carW*.238+drift*depth*1.44
  const h=(angle?min(H*.578,W*.438):carW*1.09)*p*(1-dive*.79+drift)
  const w=h*.637
  const hot=g.ready||g.swing?.locked
  return window.midnightSpecter(C,{sprite:img('haunt'),x,y,h,w,p,time,meters:tide,
   wind:turn/baseW,side,hot,hit,age,haunt,groundY:py(p),pixel,lean,reduced,hash,spot,glowGold,glowPink,
   rain:g.rain,charge:g.rush>0||!!c?.auto})
 }
 function passenger(g){
  const c=g.cut
  if(c?.type!=='haunt'||c.age<.39)return
  const fade=clamp((c.age-.39)*9)*clamp((c.length-c.age)*8)
  // Only the hood and eyes rise above the rear parcel shelf.
  const sprite=img('haunt'),w=carW*.236,x=carX-(angle?side*.13:0)*carW
  const y=playerY-carW*(angle?.415:.516)
  C.save()
  C.globalAlpha=fade*.91
  C.drawImage(sprite,sprite.width*.19,0,sprite.width*.62,sprite.height*.291,x-w*.31,y,w*.62,w*.46)
  C.globalCompositeOperation='lighter'
  spot(glowGold,x+w*.05,y+w*.127,w*.34,w*.178,fade*.94)
  C.restore()
 }
 function action(g,target){
  const cut=g.cut,hit=cut?.type==='hit',age=cut?.age||0
  if(g.swing&&(hit||!cut)){
   const side=g.swing.side,x=carX+side*carW*(angle?.311:.402),y=playerY-carW*(angle?.347:.34)
   const prog=hit?.28+age*1.21:g.swing.age/.36
   if(prog<1){
    const dx=hit||g.swing.locked?target.x-x:side*carW*.84
    window.drawIron(C,x,y,dx,hit||g.swing.locked?target.y-y:-carW*.15,prog,pixel)
   }
  }
  if(hit){
   const x=target.x,y=target.y
   if(cut.auto&&!reduced){
    const wave=clamp(age*3.2)
    C.save();C.globalCompositeOperation='lighter';C.globalAlpha=1-wave
    C.beginPath()
    C.ellipse(carX,playerY-carW*.1,carW*(.2+wave*3.3),carW*(.08+wave*.95),0,0,TAU)
    C.lineWidth=max(1,carW*.012);C.strokeStyle='#ffba36';C.stroke();C.restore()
   }
   C.globalCompositeOperation='lighter'
   spot(glowGold,x,y,carW*.85,carW*.71,.45-age*1.5)
   spot(glowGold,x,y,carW*.24,carW*.18,.98-age*3.9)
   for(let i=0;i<(pixel||lean?60:144);i++){
    const theta=hash(i)*TAU,vel=hash(i*45)*2.5+.28,d=carW*age*vel
    const ax=cos(theta),ay=sin(theta)
    const px=x+ax*d,py=y+ay*d+age*age*carW*.82
    C.globalAlpha=clamp(1-age*1.92)
    const spark=carW*vel*(i%7?.005:.024)
    line(i%3===0?'#fffbc5':'#ff7125',px,py,px-ax*spark,py-ay*spark,pixel?1:carW*.0021)
   }
   C.globalAlpha=1;C.globalCompositeOperation='source-over'
  }
 }
 function surge(g){
  if(reduced||g.boost<.04)return
  // As the charge discharges, streaks peel off both running boards and
  // carry the same warm light forward along the rails.
  C.save()
  C.globalCompositeOperation='lighter'
  const gain=g.boost
  for(const sign of [-1,1]){
   spot(glowGold,carX+sign*carW*.4,playerY-carW*.12,carW*.46,carW*.8,.52*gain)
   spot(glowRed,carX+sign*carW*.36,playerY+carW*.16,carW*.51,carW*1.7,.58*gain)
   C.beginPath()
   for(let i=1;i<(lean?20:42);i++){
    const t=(hash(i+sign*17)+tide*.027)%1
    const p=.26+t*t*1.2
    const dx=sign*(.56+hash(i*33)*.96)
    const y=lane*(.023+hash(i*15)*.46)
    const q=p+.012+t*t*.081
    C.moveTo(at(p,g.x+dx),py(p)-y*p)
    C.lineTo(at(q,g.x+dx),py(q)-y*q)
   }
   C.lineWidth=pixel?1:max(.8,carW*.003)
   C.strokeStyle='#ff9b3b'
   C.globalAlpha=.64*gain
   C.stroke()
  }
  C.restore()
 }
 function rain(g){
  if(g.rain<.05||reduced)return
  const n=floor((lean?159:pixel?148:409)*g.rain)
  C.strokeStyle=pixel?'#d6aafe83':'#edd7ed55';C.lineWidth=max(.7,W*.00074)
  C.beginPath()
  for(let i=0;i<n;i++){
   const d=hash(i+49),v=time*(.87+d*.89)
   const x=((hash(i+21)-v*.21+100)%1)*W,y=((hash(i*6)+v)%1)*H
   C.moveTo(x,y);C.lineTo(x-H*(.001+d*.004),y+H*(.004+d*.024))
  }
  C.stroke()
 }
 function insert(g){
  const c=g.cut
  const hurt=c.type==='haunt',age=c.age
  const art=img(hurt?'back':'cover')
  const ratio=art.width/art.height
  const h=min(H*(portrait?.393:.82),W/(portrait?(hurt?1.34:1.75):1.98))
  const top=round((H-h)*.5),w=max(W,h*ratio)
  C.fillStyle='#04030a';C.fillRect(0,0,W,H)
  C.drawImage(art,(W-w)/2,top,w,h)
  // In portrait, two narrow detail inserts flank the action like film strips.
  if(portrait){
   const inset=min((top-H*.11)*.92,W*.246)
   if(inset>0){
    const ghost=img('back'),rear=img('car')
    C.drawImage(ghost,ghost.width*.29,ghost.height*.184,ghost.width*.42,ghost.height*.255,0,top-inset-3,W,inset)
    C.drawImage(rear,0,rear.height*.45,rear.width,rear.height*.43,0,top+h+3,W,inset)
   }
  }
  if(!reduced){
   C.globalCompositeOperation='lighter'
   if(hurt){
    spot(glowGold,W*.5,top+h*.32,h*.35,h*.14,.19+.15*sin(age*11))
    C.globalAlpha=clamp(.32-abs(age-.54)*2.4)
    C.fillStyle='#b61c00';C.fillRect(0,top,W,h);C.globalAlpha=1
   }else{
    const x=W*.5-w*.26,y=top+h*.46
    for(let i=0;i<68;i++){
     const a=TAU*hash(i+5),d=h*hash(i*7)*1.63*(age-.19)
     const fx=x+d*cos(a),fy=y+d*sin(a)
     line('#ffae44',fx,fy,fx+cos(a)*h*.02,fy+sin(a)*h*.02,pixel?1:h*.003)
    }
   }
   C.globalCompositeOperation='source-over'
  }
  C.fillStyle='#e58121';C.fillRect(0,top,W,1);C.fillRect(0,top+h,W,1)
 }
 function render(g){
  if(!H)return
  time=g.t;tide=g.meters
  camera(g)
  if(!reduced&&g.cut&&(g.cut.scare&&g.cut.age>=.36||side<0&&g.cut.hero&&g.cut.age>=.35)){
   insert(g);return
  }
  const moon=sky();asphalt(g,moon);roadside(g)
  const target=phantom(g)
  car(g);surge(g);passenger(g);action(g,target);rain(g)
  C.fillStyle=vignette;C.fillRect(0,0,W,H)
 }
 return {size,render,lightning(){thunder=time}}
}
