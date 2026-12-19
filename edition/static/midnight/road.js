/* One fixed chase lens. Everything that touches the pass is placed by
   station and lateral offset, shared between the two render styles. */
'use strict'
window.midnightRoad=function(canvas,assets,reduced){
 const C=canvas.getContext('2d',{alpha:false})
 const {abs,sin,cos,floor,min,max,round,PI}=Math
 const clamp=(n,a=0,b=1)=>min(b,max(a,n))
 const hash=i=>{let n=(i*23879+51781)|0;n=Math.imul(n^(n>>>15),0x85ebca6b);return ((n^(n>>>12))>>>0)/4294967296}
 const TAU=PI*2
 let W,H,pixel,lean,cam,skyPlate,skyPad,moonX,env,vignette,glowGold,glowRed,glowPink,shadow,texture,trees,forest,bank
 let lightningAt=-100,now=0,samples
 const view={},FAR=190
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

 // Noir only. Light and wet aggregate repeat every 31 metres. Neither
 // changes phase between frames. Pixel mode uses solid fills and geometry.
 function tarmac(){
  const w=768,h=672
  const asphalt=sheet(w,h),ctx=asphalt.getContext('2d'),data=ctx.createImageData(w,h),d=data.data
  const light=sheet(w/2,h),q=light.getContext('2d'),shine=q.createImageData(w/2,h),r=shine.data
  const ripple=sheet(w/2,h),f=ripple.getContext('2d'),wake=f.createImageData(w/2,h),u=wake.data
  for(let j=0;j<h;j++){
   const v=j/h
   const wave=.52*sin(58*TAU*v)+.32*sin(201*TAU*v)+.16*sin(13*TAU*v)
   const ice=hash(j)*.44+hash(j>>1)*.4+.19*wave
   const pool=.5+.3*sin(7*TAU*v)+.2*sin(23*TAU*v)
   const breakUp=hash(j*1213)
   const swerve=.026*sin(v*TAU*6)+.02*wave
   for(let i=0;i<w;i++){
    const l=(i/w-.5)*3.38,x=abs(l),dirt=hash(i+j*w)
    const n=hash(floor(i/5)+13331*j)
    const noise=dirt*dirt*(.34+n*.77)
    const ridge=sin(l*128+swerve)+.36*cos(l*438+sin(l*44))
    const puddle=clamp(ice*1.6+pool*.5+sin(l*12+v*19)*.18+noise*.45-.83)
    const gravel=clamp((x-1.47)*6)
    const sheen=(.17+noise*1.28+.32*ridge+.56*puddle+.11*wave)*(1-gravel*.82)
    const k=4*(j*w+i)
    const amber=clamp(1-x*.75)*puddle**3*(.11+noise*1.23)
    const edge=abs(x-1.43)<.012
    const paint=edge?.47*(.7+noise*.43+.19*wave):0
    const spark=dirt>.971&&n>.5?1:0
    d[k]=7+sheen*23+amber*107+spark*26+paint*221
    d[k+1]=4+sheen*12+amber*31+spark*19+paint*161
    d[k+2]=11+sheen*24+spark*31+paint*130
    d[k+3]=255
    if(i>=w/2)continue
    const a=abs(i*4/w-1+swerve),core=1/(1+a*a*65)
    const fog=1/(1+a*a*6)
    const flecks=hash(floor(i/11)+j*599)
    const band=clamp(.34*wave+.46*breakUp+flecks*.85+noise*.2-.3)
    const salt=band*.7+noise*.76+.22*ice
    const power=(core*(.34+salt*1.34)+fog*(.18+salt*.73))*max(.09,.25+band*1.21-.15*ridge)
    const m=4*(j*w*.5+i)
    r[m]=power*232;r[m+1]=power**1.34*78
    r[m+2]=power**2*8;r[m+3]=255
    const beam=(.77*fog+.86*core)*salt*(.2+.8*band)
    u[m]=beam*254;u[m+1]=beam**1.7*48
    u[m+2]=beam*9;u[m+3]=255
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
  pixel=retro;lean=light
  const scale=pixel?min(1,(w/h<.97?288:528)/w,624/h):
   min(devicePixelRatio||1,2,1920/w,1760/h,Math.sqrt((lean?720000:1850000)/(w*h)))
  W=canvas.width=round(w*scale);H=canvas.height=round(h*scale)
  canvas.style.imageRendering=pixel?'pixelated':'auto'
  C.imageSmoothingEnabled=!pixel
  cam=window.midnightPass(W,H)
  if(!cached[+pixel]){
   trees=treeSheets()
   cached[+pixel]={trees,forest,texture:pixel?null:tarmac(),bank:shoulder()}
  }
  ;({trees,forest,texture,bank}=cached[+pixel])
  if(!glowGold){
   glowGold=glow('#ff9f31');glowRed=glow('#ff2405');glowPink=glow('#ae8dff');shadow=glow('#030105')
  }
  samples=new Float64Array((H+1)*7)
  env={project:cam.project,W,H,pixel,lean,spot,glowGold}
  vignette=C.createRadialGradient(W*.5,H*.48,min(W,H)*.33,W*.5,H*.48,Math.hypot(W,H)*.55)
  vignette.addColorStop(0,'#04010b00');vignette.addColorStop(.61,'#04010b13');vignette.addColorStop(1,'#020008ac')
  panorama()
 }
 function poly(color,...v){
  C.fillStyle=color;C.beginPath();C.moveTo(v[0],v[1])
  for(let i=2;i<v.length;i+=2)C.lineTo(v[i],v[i+1])
  C.closePath();C.fill()
 }
 function line(color,x1,y1,x2,y2,w){
  C.lineWidth=max(.78,w);C.strokeStyle=color;C.beginPath();C.moveTo(x1,y1);C.lineTo(x2,y2);C.stroke()
 }
 // All sky scaling happens here, once per resize. While driving the only
 // motion in this layer is a horizontal pan with the camera heading.
 function panorama(){
  const sky=assets[pixel?'pan8':'pan'],horizon=cam.horizon
  skyPad=round(W*.24)
  const sw=W+2*skyPad,sh=horizon+round(H*.064)
  skyPlate=sheet(sw,sh)
  const q=skyPlate.getContext('2d'),a=sky.width,b=sky.height
  const radius=min(W*.176,H*.115)
  const height=radius*2/(pixel?.377:.316),width=height*2
  moonX=round(W*(cam.vertical?.36:.327))
  const left=skyPad+moonX-width*(pixel?.334:.35)
  const base=horizon-height*(pixel?.638:.612)
  const u=.122,v=.795
  const x0=round(left+u*width),x1=round(left+v*width)
  function layers(){
   if(x0>0)q.drawImage(sky,0,0,a*u,b,0,base,x0+1,height)
   q.drawImage(sky,a*u,0,a*(v-u),b,x0,base,x1-x0,height)
   if(x1<sw)q.drawImage(sky,a*v,0,a*(1-v),b,x1-1,base,sw-x1+1,height)
  }
  q.fillStyle='#0b0514';q.fillRect(0,0,sw,sh)
  layers()
  if(base>0){
   const night=q.createLinearGradient(0,base,0,base+height*.13)
   night.addColorStop(0,'#0b0514')
   night.addColorStop(1,'#0b051400')
   q.fillStyle=night;q.fillRect(0,0,sw,base+.13*height)
  }
  const fade=q.createLinearGradient(0,0,0,horizon)
  fade.addColorStop(0,'#0b0514bb')
  fade.addColorStop(.36,'#0b051400')
  fade.addColorStop(.8,'#14071600')
  fade.addColorStop(1,pixel?'#27133aec':'#241329ed')
  q.fillStyle=fade;q.fillRect(0,0,sw,sh)
 }
 function sky(){
  const pan=-cam.heading*W*.37
  const h=cam.horizon
  C.fillStyle=pixel?'#0a071b':'#100a16';C.fillRect(0,0,W,H)
  C.drawImage(skyPlate,round(pan)-skyPad,0)
  if(now-lightningAt<.17&&!reduced){
   C.fillStyle=now-lightningAt<.065?'#f4d7ff28':'#dccaff0d';C.fillRect(0,0,W,h)
  }
  const height=H*.139,width=height*5.17
  C.globalAlpha=pixel?.63:.51
  const offset=(-cam.heading*cam.focal*.78)%width
  for(let x=offset-width;x<W;x+=width)C.drawImage(forest,round(x),round(h-height*.64),round(width)+1,round(height))
  C.globalAlpha=1
  const mist=C.createLinearGradient(0,h-H*.042,0,h+H*.06)
  mist.addColorStop(0,'#321a3300')
  mist.addColorStop(.5,pixel?'#46205d':'#402134')
  mist.addColorStop(1,pixel?'#110921':'#110b18')
  C.fillStyle=mist;C.fillRect(0,h-H*.042,W,H)
  // A second, deeper ridge closes the gap between the distant fog and
  // the ground beneath the nearest firs. It pans with the same horizon.
  for(let x=offset-width;x<W;x+=width){
   C.drawImage(forest,round(x),round(h-height*.21),round(width)+1,round(height*1.22))
  }
  return moonX+pan
 }
 // Nearest-sampled grain would shimmer on the horizon. Integrate a longer
 // piece of asphalt there, then overlay a separate, softer specular band.
 function highway(g,moon){
  const t=texture,step=pixel?1:max(1,round(H/(lean?328:600)))
  const h=cam.horizon,first=round(h+cam.eye*cam.focal/FAR)
  const shift=moon-W*.5
  let idx=0
  for(let y=first;y<H;y+=step){
   const {s,x,unit:k}=cam.row(y+step*.5,view)
   const half=k*5.76,l=round(x-half),r=round(x+half)
   const dist=s-g.meters
   if(pixel){
    // A restricted palette and unbroken paint strokes. The occasional
    // group of water glints has a fixed position in the world.
    C.fillStyle=dist>87?'#412049':dist>41?'#301945':dist>17?'#241338':'#18102e'
    C.fillRect(l,y,r-l,1)
    C.fillStyle='#100a20'
    for(const sign of [-1,1]){
     const nx=round(x+sign*k*5.18)
     C.fillRect(nx,y,sign*max(1,round(k*.55)),1)
     C.fillStyle='#ce7990'
     C.fillRect(nx,y,sign*max(1,round(k*.076)),1)
     C.fillStyle='#100a20'
    }
    if(dist<57){
     const band=floor(s/4),f=s-band*4
     const pos=x+k*(hash(band*449)*7.3-3.65)
     if(f<.18||f>.29&&f<.37||f>.62&&f<.75){
      const width=f<.18?1.4:f<.37?.7:.33
      const dx=f<.18?-.58:f<.37?-.64:.08
      C.fillStyle=hash(band*231)>.77&&f<.18?'#814050':'#41214c'
      C.fillRect(round(pos+k*dx),y,round(k*width),1)
     }
    }
   }else{
    const sample=floor((s/31%1+1)*t.h)%t.h
    const count=min(t.h-sample,max(1,min(60,round(t.h*step/(31*k*(y-h)/cam.focal)))))
    C.drawImage(t.asphalt,0,sample,t.asphalt.width,count,l,y,r-l,step)
    const mx=W*.5+shift*.8+(x-W*.5)*.15
    const mw=k*5.37
    const a=max(l,mx-mw*.5),b=min(r,mx+mw*.5)
    if(b-a>1){
     samples[idx++]=(a-mx+mw*.5)/mw*t.light.width
     samples[idx++]=sample;samples[idx++]=(b-a)/mw*t.light.width;samples[idx++]=count
     samples[idx++]=a;samples[idx++]=b-a
     // Keep the entry aligned to y even when the moon goes off the shoulder.
     samples[idx++]=y
    }
   }
   const paint=max(pixel?1:.82,k*.112)
   C.fillStyle=pixel?'#ffa642':'#dd8a35'
   if(k*.23<1.25)C.fillRect(round(x),y,max(1,round(k*.23)),step)
   else for(const sign of [-1,1]){
    const xx=x+sign*.124*k-paint*.5
    C.fillRect(pixel?round(xx):xx,y,pixel?round(paint):paint,step)
   }
  }
  C.globalCompositeOperation='lighter'
  if(!pixel){
   C.globalAlpha=.52+.22*g.rain
   for(let i=0;i<idx;i+=7){
    C.drawImage(t.light,samples[i],samples[i+1],samples[i+2],samples[i+3],samples[i+4],samples[i+6],samples[i+5],step)
   }
   C.globalAlpha=1
  }
  // The dipped beams follow the car, so the next lights are readable
  // against the warm reflection when steering toward the moon.
  for(const dir of [-1,1]){
   const p=cam.project(g.meters+5,g.x+dir*.82+g.steer*.8)
   spot(glowGold,p.x,p.y,p.k*4.7,p.k*3.6,pixel?.085:.21)
  }
  C.globalCompositeOperation='source-over'
 }
 function guard(s,side){
  const a=cam.project(s,side*5.55),b=cam.project(s+4,side*5.55)
  if(!b.k||!a.k||max(a.x,b.x)<-a.k*.22||min(a.x,b.x)>W+a.k*.22)return
  const x=a.x,y=a.y-a.k*.6,u=b.x,v=b.y-b.k*.6
  C.fillStyle=pixel?'#0a081b':'#09070e'
  C.fillRect(round(x-.071*a.k),round(y),max(1,round(.142*a.k)),.7*a.k)
  poly(pixel?'#30203a':'#281820',x,y,u,v,u,v+b.k*.19,x,y+a.k*.19)
  line(pixel?'#ef9060':'#e4a267',x,y,u,v,a.k*.032)
  if(!pixel)line('#824c3a',x,y+a.k*.16,u,v+b.k*.16,a.k*.018)
  if(s%16===0){
   const top=y-a.k*.33
   C.fillStyle=pixel?'#dca970':'#dac0a5'
   C.fillRect(round(x-a.k*.062),round(top),max(1,round(a.k*.124)),.33*a.k)
   const m=max(1,round(a.k*.14))
   if(!pixel)spot(glowGold,x,top,m*7,m*7,.62)
   C.fillStyle='#ffc46b';C.fillRect(round(x-m*.5),round(top),m,m)
  }
 }
 // Each 8 m block is an immutable stand of trees. Visibility culling checks
 // only its full projected bounds. Screen position NEVER changes its height.
 function verge(s){
  const i=s/8
  const thick=(s%2400+2400)%2400>=1480
  for(const side of [-1,1]){
   const key=i*13+side*71
   const p=cam.project(s+hash(key+13)*5,side*(7.75+hash(key)*5))
   const opacity=clamp((FAR-p.z)/68)
   if(!p.k||!opacity)continue
   if(hash(key-5)<(thick?.75:side===1?.58:.28)){
    const h=p.k*(4.5+hash(key+31)*6.6),w=h*.44
    if(p.x+w*.52>=0&&p.x-w*.52<=W){
     spot(shadow,p.x,p.y,w*2.35,h*.35,opacity)
     C.globalAlpha=opacity
     C.drawImage(bank,p.x-w*.75,p.y-h*.16,w*1.5,h*.17)
     C.drawImage(trees[floor(hash(key+2)*4)],p.x-w*.5,p.y-h,w,h)
     C.globalAlpha=1
    }
   }
   const b=cam.project(s+2,side*(7.3+hash(key+2)*1.9))
   if(b.k&&b.x+b.k*3>0&&b.x-b.k*3<W){
    const height=b.k*(.68+hash(key+10)*1.6)
    C.globalAlpha=opacity
    C.drawImage(bank,b.x-b.k*2.9,b.y-height,b.k*5.8,height)
    C.globalAlpha=1
   }
  }
 }
 // A line of lanterns leads to the summit. The stripe and both rows of
 // lamps share the same road coordinates as the finish in the simulation.
 function lanterns(g,s){
  const left=g.length-s
  if(g.cruise||left>64||left< -16)return
  const alpha=clamp((142-s+g.meters)/66)
  if(!alpha)return
  C.save()
  if(left===0){
   C.globalAlpha=.76*alpha
   for(let i=0;i<2;i++){
    for(let j=0;j<20;j++){
     const u=s+.52*i,v=(j-10)*.52
     const a=cam.project(u,v),b=cam.project(u+.52,v)
     const c=cam.project(u+.52,v+.52),d=cam.project(u,v+.52)
     poly((i+j)%2?'#180d21':'#ffdb88',a.x,a.y,b.x,b.y,c.x,c.y,d.x,d.y)
    }
   }
  }
  for(const side of [-1,1]){
   const p=cam.project(s,side*5.33),k=p.k
   if(!k||p.x<-k*3||p.x>W+k*3)continue
   const x=p.x,y=p.y-k*(left===0?5.7:3.5)
   C.globalAlpha=alpha
   C.fillStyle='#140c15';C.fillRect(x-k*.11,y,k*.22,p.y-y)
   C.fillStyle='#e98134';C.fillRect(x-side*.1*k,y,max(1,k*.025),p.y-y)
   C.fillStyle='#401520';C.fillRect(x-k*.3,y-k*.94,k*.6,k*1.13)
   C.fillStyle='#ff7422';C.fillRect(x-k*.24,y-k*.86,k*.48,k*.93)
   C.fillStyle='#fff2b0';C.fillRect(x-k*.15,y-k*.81,k*.3,k*.83)
   C.globalCompositeOperation='lighter'
   spot(glowGold,x,y-k*.33,k*4.4,k*5.3,alpha*.81)
   spot(glowGold,x,p.y,k*5,k*1.95,alpha*.64)
   C.globalCompositeOperation='source-over'
  }
  C.restore()
 }
 function scenery(g){
  const start=floor((g.meters-28)/8)*8,end=floor((g.meters+FAR)/8)*8
  for(let s=end;s>=start;s-=8){
   const section=(s%2400+2400)%2400
   if(section>=800&&section<1248){
    if(s%16===0)window.midnightBridge(C,env,s)
   }else verge(s)
   if(s>=g.length-64)lanterns(g,s)
   C.globalAlpha=clamp((FAR-s+g.meters)/76)
   for(const dir of [-1,1]){guard(s+4,dir);guard(s,dir)}
   C.globalAlpha=1
  }
 }
 function flareDrop(o,p,g){
  const a=clamp(1-o.age/.31)
  const r=max(pixel?2:2.2,p.k*.32)
  const x=pixel?round(p.x):p.x
  const y=round(p.y-p.k*(.64+(reduced?0:.058*sin(g.t*4+.18*o.s))))
  if(o.result==='pickup'){
   if(a>0&&!reduced){
    const car=cam.project(g.meters,g.x)
    for(let i=0;i<8;i++){
     const t=TAU*i/8,d=(1-a)*.76*car.k
     const tx=car.x+cos(t)*d,ty=car.y-car.k*1.1+sin(t)*d
     line('#ffdb68',tx,ty,tx+cos(t)*r*.22,ty+sin(t)*r*.22,pixel?1:r*.091)
    }
   }
   return
  }
  if(p.z<3||p.z>108)return
  C.save()
  C.globalCompositeOperation='lighter'
  spot(glowGold,x,y,r*7,r*8,.57)
  spot(glowGold,x,p.y+r*.37,r*2.5,r*(pixel?2.5:4.9),.61)
  C.restore()
  // Amber will-o'-the-wisps form a line beside the ghosts. Keep the
  // white flame core distinct from the violet silhouette at all scales.
  poly('#8e260c',x,y-2*r,x+r*1.06,y+r*.31,x,y+1.35*r,x-1.06*r,y+r*.31)
  poly('#ffac19',x,y-1.89*r,x+r*.88,y+r*.26,x,y+1.18*r,x-r*.88,y+r*.26)
  poly('#fff7ab',x+r*.06,y-1.02*r,x+r*.54,y+r*.3,x,y+1.06*r,x-r*.55,y+r*.32)
 }
 function ghost(o,p,g){
  const hit=o.result==='graze'||o.result==='flare'
  const crash=o.result==='crash'
  const age=o.age
  // A missed ghost in Cruise may pass straight through the car. Fade it
  // at the rear axle, before it can expand to fill the chase camera.
  const visibility=o.result==='pass'?clamp(1-age/.14):clamp((142-p.z)/36)
  if(!visibility)return
  if(hit&&age>.49||crash&&age>.245||p.z<2||p.z>142)return
  const side=o.result?o.side:o.x<g.x?-1:1
  const gap=abs(o.x-g.x)
  const reach=gap>=1.45&&gap<=3.5
  const groundY=p.y
  const lift=crash?clamp(age*4):0
  const h=p.k*(pixel?3.77:3.57)*(1-lift*.7),w=h*.624
  const car=cam.project(g.meters,g.x)
  const x=p.x+(car.x-p.x)*lift
  const y=p.y-lift*(p.y-car.y+car.k*1.05)-sin(PI*lift)*car.k*.91
  const charge=g.boost>0
  const hot=reach&&o.s-g.meters<12
  if(!pixel){
   return window.midnightSpecter(C,{sprite:assets.haunt,x,y,h,w,p:p.k/car.k,time:g.t,meters:g.meters,
    visibility,wind:cam.bend,side,hot,hit,age,haunt:crash,groundY,pixel,lean,reduced,hash,spot,glowGold,glowPink,rain:g.rain,charge})
  }
  if(hit&&age>.15)return
  const opacity=hit?clamp(1-age*7):visibility
  spot(shadow,p.x,groundY,w*1.6,h*.27,opacity*.98)
  spot(glowPink,p.x,groundY,w*1.11,h*.27,opacity*.35)
  spot(glowPink,x,y-h*.56,w*2.14,h*1.31,opacity*.51)
  if(hot)spot(glowGold,x,y-h*.51,w*1.73,h,opacity*.32)
  C.save();C.globalAlpha=opacity
  if(h>25&&!crash){
   C.fillStyle='#8652be'
   C.fillRect(round(x-w*.22),round(groundY+h*.023),round(w*.35),1)
   C.fillRect(round(x-w*.08),round(groundY+h*.063),round(w*.22),1)
  }
  window.midnightPixel.ghost(C,{x,y,w,h,time:g.t,side,charge,reduced})
  C.restore()
 }
 function baby(g,car,w,h){
  const x=car.x,y=car.y,charge=g.boost>0
  const steer=clamp(g.steer+cam.bend*.28,-1,1)
  spot(shadow,x,y,w*1.57,h*.59,1)
  C.save()
  for(const dir of [-1,1]){
   const dx=x+dir*w*.315
   if(pixel){
    // Broken tail-light streaks. Roll the ripples gently with the car.
    spot(glowRed,dx,y+h*.12,w*.46,h*.98,.34)
    const colors=['#d84120','#f76429','#b8332b','#bd3629','#94212b','#752035','#552039']
    for(let i=0;i<7;i++){
     const t=i/7,phase=i*2.3+(reduced?0:g.t*5)
     const cx=dx+w*(t*(dir*.07-steer*.07)+.023*sin(phase))
     C.fillStyle=colors[i]
     const r=round(w*(.097-.062*t+.024*cos(phase)))
     C.fillRect(round(cx-r),round(y+h*t*(.39+t*.28)),r*2,max(1,round(h*(.066-.052*t))))
    }
   }else{
    const wet=texture.ripple,N=lean?20:53,step=min(h*1.56,H-y)/N
    C.globalCompositeOperation='lighter'
    spot(glowRed,dx,y+h*.22,w*.52,h*1.36,.42)
    for(let i=0;i<N;i++){
     const t=i/N,row=floor((g.meters*21+wet.height*(1-t)/(1+t*2))%wet.height)
     const half=w*(.23+.12*t)
     C.globalAlpha=.91-t*.83
     C.drawImage(wet,0,row,wet.width,min(2,wet.height-row),dx-half+w*t*(dir*.1-steer*.15),y+t*N*step,half*2,step+1)
    }
    C.globalAlpha=1;C.globalCompositeOperation='source-over'
   }
  }
  if(pixel)window.midnightPixel.car(C,{x,y,w,h,steer,time:g.t,charge,reduced})
  else{
   C.save();C.translate(x,y)
   if(!reduced)C.rotate(steer*.043)
   C.drawImage(assets.car,-w*.5,-h,w,h)
   C.restore()
  }
  C.globalCompositeOperation='lighter'
  for(const dir of [-1,1]){
   const tx=x+dir*w*.313
   if(!pixel)spot(glowRed,tx,y-h*.39,w*.53,h*.52,.41)
   if(charge){
    spot(glowGold,tx,y-h*.33,w*.68,h*1.1,.85)
    spot(glowGold,tx,y+h*.34,w*.57,h*2.34,.59)
   }
   if(!reduced&&(!pixel||g.rain>.66)){
    const n=pixel?7:lean?19:40
    C.beginPath()
    for(let i=0;i<n;i++){
     const t=(hash(i*23)+g.meters*.213)%1
     const px=x+dir*w*(.363+.28*hash(i+21)*t)-g.steer*t*w*.13
     const py=y+h*t*(.47*t-.5*hash(i*7))
     C.moveTo(px,py);C.lineTo(px+dir*w*t*.022,py+h*.025)
    }
    C.lineWidth=pixel?1:max(1,w*.003)
    C.strokeStyle=charge?'#ffaf44c0':pixel?'#ae91ce83':'#e4b9ffa0'
    C.stroke()
   }
  }
  C.restore()
 }
 function action(g,o,c,w,h){
  const dist=o.s-g.meters
  const side=o.result?o.side:o.x<g.x?-1:1
  if(o.result==='crash'){
   const age=o.age
   if(age>.61)return
   C.save()
   C.globalAlpha=clamp(min(age*9,(.62-age)*7))
   C.fillStyle='#c02a1b40';C.fillRect(0,0,W,H)
   const x=c.x,y=c.y-h*.87
   C.beginPath();C.rect(x-.16*w,y,.32*w,h*.196);C.clip()
   if(pixel)window.midnightPixel.ghost(C,{x,y:y+h*.63,w:w*.244,h:h*.62,time:g.t,reduced})
   else C.drawImage(assets.haunt,x-w*.113,y,w*.226,h*.667)
   C.restore()
   return
  }
  const graze=o.result==='graze',blast=o.result==='flare'
  const dx=abs(o.x-g.x)
  if(!(graze||blast)&&!(dist>1.5&&dist<5.2&&dx>=1.45&&dx<=3.5&&!g.boost))return
  if(o.age>.47)return
  const px=cam.project(max(g.meters-2.7,o.s),o.x)
  // Couple the iron to the moving car. Fragments continue along the road,
  // but the rod withdraws before the original impact leaves the camera.
  const baseX=c.x+side*w*.39,baseY=c.y-w*.344
  const dest=cam.project(g.meters+max(.36,dist),o.x)
  const tx=dest.x,ty=dest.y-dest.k*2.17
  const progress=graze?.295+o.age*2.92:clamp((5.2-dist)/3.7)*.295
  if(!blast&&progress<1&&side*(tx-baseX)>0){
   window.drawIron(C,baseX,baseY,tx-baseX,ty-baseY,progress,pixel)
  }
  if(!(graze||blast)||!px.k)return
  const x=px.x,y=px.y-px.k*2.17
  C.save();C.globalCompositeOperation='lighter'
  spot(glowGold,x,y,w*.97,w*.97,1-o.age*4.3)
  if(!reduced)for(let i=0;i<(pixel?11:lean?32:66);i++){
   const theta=hash(i)*TAU,vel=hash(i*45)*2.15+.38,d=w*o.age*vel
   const ax=cos(theta),ay=sin(theta)
   const xx=x+ax*d,yy=y+ay*d+o.age*o.age*w*.52
   C.globalAlpha=clamp(1-o.age*3.25)
   line(i%3?'#ff792a':'#fffab2',xx,yy,xx-ax*w*.047,yy-ay*w*.047,pixel?1:w*.005)
  }
  C.restore()
 }
 function rain(g){
  if(reduced||g.rain<.06)return
  const n=floor((pixel?42:lean?150:282)*g.rain)
  C.strokeStyle=pixel?'#eac5ff78':'#edd7ed49';C.lineWidth=max(.7,W*.00074)
  C.beginPath()
  for(let i=0;i<n;i++){
   const d=hash(i+49),v=g.t*(.84+d*.7)
   const x=((hash(i+21)-v*.21+10000)%1)*W,y=((hash(i*6)+v)%1)*H
   C.moveTo(x,y);C.lineTo(x-H*(.002+d*.004),y+H*(.004+d*.021))
  }
  C.stroke()
 }
 function render(g){
  if(!cam)return
  now=g.t
  cam.follow(g)
  const moon=sky()
  highway(g,moon);scenery(g)
  const car=cam.project(g.meters,g.x)
  const w=car.k*2.31,h=w*(pixel?.537:.56)
  for(let i=g.objects.length-1;i>=0;i--){
   const o=g.objects[i]
   if(o.s-g.meters>145||o.age>.52)continue
   const station=o.result&&o.result!=='pass'?max(g.meters-2.7,o.s):o.s
   const p=cam.project(station,o.x)
   if(o.kind==='light')flareDrop(o,p,g)
   else ghost(o,p,g)
  }
  baby(g,car,w,h)
  for(const o of g.objects){
   if(o.s>g.meters+16.5)break
   if(o.kind==='ghost')action(g,o,car,w,h)
  }
  rain(g)
  C.fillStyle=vignette;C.fillRect(0,0,W,H)
 }
 return {size,render,lightning(){lightningAt=now}}
}
