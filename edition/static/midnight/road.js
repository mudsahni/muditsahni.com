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
 let texture,trees,forest,glowGold,glowRed,glowPink,vignette,bank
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
 // Bake pools of light and wet stone into a repeating strip. Narrow scanlines
 // are sampled in perspective, so the asphalt travels with the car.
 function tarmac(){
  const w=pixel?192:860,h=pixel?144:640
  const el=sheet(w,h),ctx=el.getContext('2d'),data=ctx.createImageData(w,h),d=data.data
  for(let j=0;j<h;j++){
   const b=sin(j*.21)*.4+sin(j*1.41)*.3+sin(j*2.33)*.3
   for(let i=0;i<w;i++){
    const x=i/w,n=hash(i+j*w),a=hash(floor(i/5)+j*w)
    const grit=n*n*(.2+1.4*a)+.1*b
    const shade=abs(x-.5)*2
    let k=(j*w+i)*4
    let lum=(1-shade*.57)*(.35+grit)
    if(pixel)lum=floor(lum*3)*.36
    d[k++]=12+lum*(pixel?31:23);d[k++]=9+lum*15;d[k++]=19+lum*(pixel?51:29);d[k]=255
   }
  }
  ctx.putImageData(data,0,0);return el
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
  if(!glowGold){glowGold=glow('#ff9f31');glowRed=glow('#ff2405');glowPink=glow('#c874ff')}
  horizon=round(H*(portrait?.408:.419));playerY=round(H*(portrait?.754:.851))
  depth=playerY-horizon;carW=min(W*(portrait?.31:.258),H*.501)
  lane=carW*(portrait?1.13:1.25)
  vignette=C.createRadialGradient(W*.5,H*.48,min(W,H)*.32,W*.5,H*.48,Math.hypot(W,H)*.55)
  vignette.addColorStop(0,'#04010b00');vignette.addColorStop(.63,'#04010b24');vignette.addColorStop(1,'#020008ba')
 }
 function img(id){return assets[id+(pixel?'8':'')]}
 function center(p){
  const z=1-min(1,p)
  return W*.5-offset*p+turn*z*z+hp*z*z*sin(z*3.4)
 }
 const at=(p,l)=>center(p)+l*lane*p
 const py=p=>horizon+p*depth
 function poly(color,...v){
  C.fillStyle=color;C.beginPath();C.moveTo(v[0],v[1])
  for(let i=2;i<v.length;i+=2)C.lineTo(v[i],v[i+1])
  C.closePath();C.fill()
 }
 function strip(color,p,q,x1,x2){
  poly(color,at(p,x1),py(p),at(p,x2),py(p),at(q,x2),py(q),at(q,x1),py(q))
 }
 function line(color,x1,y1,x2,y2,w){
  C.lineWidth=max(.84,w);C.strokeStyle=color;C.beginPath();C.moveTo(x1,y1);C.lineTo(x2,y2);C.stroke()
 }
 function sky(){
  const p=img('pan')
  const skyH=max(horizon*1.285,min(.74*H,W/2.4*1.09)),skyW=max(W,skyH*2.4)
  const left=clamp((portrait?.418:.347)*W-.362*skyW+turn*.13,W-skyW,0)
  const top=horizon-.763*skyH
  C.fillStyle='#060312';C.fillRect(0,0,W,H)
  C.drawImage(p,left,top,skyW,skyH)
  if(time-thunder<.21&&!reduced){
   C.fillStyle='rgba(209,171,250,'+((time-thunder<.07?.27:.09))+')';C.fillRect(0,0,W,horizon)
  }
  const h=H*(portrait?.135:.225),w=h*4.8
  const shift=(turn*.58-tide*.005*W)%w
  for(let x=shift-w;x<W;x+=w)C.drawImage(forest,x,horizon-.64*h,w,h)
  const fog=C.createLinearGradient(0,horizon,0,horizon+h*.47)
  fog.addColorStop(0,'#14082300');fog.addColorStop(.6,pixel?'#230d37':'#211329');fog.addColorStop(1,'#080513')
  C.fillStyle=fog;C.fillRect(0,horizon,W,H-horizon)
  spot(glowGold,center(.03),horizon,lane*1.4,H*.14,pixel?.34:.41)
 }
 function asphalt(g){
  const end=(H-horizon)/depth+.045
  const step=pixel?(lean?2:1):max(2,round(H/(lean?188:370)))
  const t=texture
  // Cliff shoulders and reflective road, ordered from the vanishing point.
  for(let row=0;row<=H-horizon;row+=step){
   const p=(row+.55*step)/depth
   const x=center(p),s=p*lane,y=row+horizon
   const z=8.1/p
   const sample=floor((z+g.meters)*t.height/14)%t.height
   C.fillStyle=pixel?'#170d2d':'#1b131f'
   C.fillRect(round(x-1.8*s),y,round(3.6*s),step)
   C.drawImage(t,0,sample,t.width,min(t.height-sample,max(1,round(.84/p))),round(x-1.56*s),y,round(3.12*s)+1,step)
  }
  for(let j=1;j<40;j++){
   const p=j/40*end,q=(j+1.08)/40*end
   for(const sign of [-1,1]){
    strip(pixel?'#ee863c':'#c29268',p,q,sign*1.472,sign*1.491)
    strip(pixel?'#9144a8':'#5b4144',p,q,sign*1.531,sign*1.555)
   }
  }
  for(let n=0;n<30;n++){
   const d=4.9+7.2*n-g.meters%7.2
   const p=8.1/max(3.7,d),q=8.1/(d+3.24)
   for(const s of [-.5,.5])strip(pixel?'#ffae41':'#e8b56d',p,q,s-.014,s+.014)
  }
  // Moon glints, headlight cones and a mirrored path through the road grain.
  C.globalCompositeOperation='lighter'
  const x=at(1,g.x)
  spot(glowGold,center(.21),py(.19),lane*.88,depth*.49,.38)
  for(const side of [-1,1]){
   // Scatter the beams gradually in the mist, keeping them parallel to the lane.
   for(let j=0;j<6;j++){
    const p=.71-j*.068
    const bx=at(p,g.x+side*.29)
    spot(glowGold,bx,py(p),lane*(.57+j*.088),depth*(.59-j*.026),.245-.033*j)
   }
   const bx=x+side*carW*.34
   spot(glowGold,bx,py(.79),carW*.49,carW*.47,.19)
  }
  const number=lean?88:pixel?146:338
  for(let i=0;i<number;i++){
   const p=.05+1.52*hash(i*317+floor(g.meters*2))
   const d=hash(i+394)
   const xx=center(p)+lane*p*(.39*sin(i*.82)-.45-.35*d)
   C.fillStyle=d>.85?'#ffb4405a':pixel?'#d43d993b':'#ffa65a28'
   C.fillRect(round(xx),round(py(p)),max(1,round(p*carW*.029*d)),pixel?1:max(1,H*.0014*p))
  }
  C.globalCompositeOperation='source-over'
 }
 function roadside(g){
  const interval=6.25,phase=g.meters%interval,start=floor(g.meters/interval)
  const end=(H-horizon)/depth
  for(let i=lean?19:29;i>=0;i--){
   const z=i*interval-phase+4.85
   if(z<2)continue
   const p=8.1/z,q=8.1/(z+interval),k=start+i
   for(const side of [-1,1]){
    const f=k*2+side*33
    const tx=at(p,(2.1+hash(f)*1.1)*side),top=py(p)
    const h=lane*(1.4+hash(f+14)*1.94)*p,tree=trees[(k+(side<0?3:0))%4]
    if(tx>-h*.34&&tx<W+h*.34&&p<end+.4&&(side>0||hash(k+23)>.39)){
     C.drawImage(tree,round(tx-h*.21),round(top-h),round(h*.42),round(h))
     if(!lean)C.drawImage(trees[(k+2)%4],round(tx-h*.25),round(top-h*.23),round(h*.5),round(h*.31))
    }
    const bx=at(p,(2.06+hash(f+2)*.34)*side)
    if((!lean||i<12)&&bx>-lane*p&&bx<W+lane*p){
     const s=lane*p*(.89+hash(f+44)*.8)
     C.drawImage(bank,bx-s*.5,top-s*.485,s,s*.48)
    }
    const x=at(p,1.625*side),x2=at(q,1.625*side)
    const v=top-lane*.157*p,v2=py(q)-lane*.157*q
    const sz=lane*p
    if(min(x,x2)>W+sz*.08||max(x,x2)<-sz*.08)continue
    C.fillStyle=pixel?'#080318':'#16121e';C.fillRect(x-sz*.022,v-sz*.08,sz*.044,sz*.244)
    poly('#312539',x,v,x2,v2,x2,v2+lane*q*.045,x,v+sz*.045)
    line(pixel?'#db7649':'#c2835e',x,v,x2,v2,.009*sz)
    line('#090410',x,v+sz*.037,x2,v2+lane*q*.037,.012*sz)
    const ly=v-sz*.041
    spot(glowGold,x,ly,sz*.29,sz*.29,.78)
    C.fillStyle=pixel?'#ffff9b':'#fff6bb'
    C.fillRect(round(x-sz*.015),round(ly-sz*.017),max(1,round(sz*.033)),max(1,round(sz*.036)))
   }
  }
 }
 function car(g){
  const x=carX,y=playerY,w=carW,h=w*.56
  const bob=reduced?0:h*.004*sin(g.meters*1.36)
  C.save()
  C.translate(x,y+bob)
  C.fillStyle='#05030ad4';C.beginPath();C.ellipse(0,-h*.02,w*.56,h*.19,0,0,TAU);C.fill()
  C.globalCompositeOperation='lighter'
  for(const side of [-1,1]){
   const lx=w*.31*side
   spot(glowRed,lx,h*.24,w*.47,h*1.55,.46)
   for(let i=0;i<(lean?27:65);i++){
    const d=hash(i*3+floor(g.meters*2)),u=hash(i+34)-.5
    C.fillStyle=i%3?'#fa39164a':'#ff883244'
    C.fillRect((lx+.22*u*w)*(1+d*.37),h*(.03+.93*d),max(1,w*hash(i)*.048),pixel?1:max(1,h*.009))
   }
  }
  C.globalCompositeOperation='source-over'
  C.rotate(reduced?0:g.steer*.048-turn/W*.052)
  const cab=img('car')
  C.drawImage(cab,-w*.5,-h,w,h)
  for(const side of [-1,1]){
   const lx=w*.31*side
   C.globalCompositeOperation='lighter'
   spot(glowRed,lx,-h*.39,w*.54,h*.53,.36)
   spot(glowGold,lx,-h*.395,w*.29,h*.12,pixel?.14:.37)
   C.globalCompositeOperation='source-over'
   // Wheel spray travels outward and drops with gravity.
   if(!reduced)for(let i=0;i<(lean?21:45);i++){
    const phase=(hash(i)+g.meters*.22)%1
    const dx=w*(.37+.22*phase*hash(7*i))
    const dy=h*(phase*phase*.47-phase*.47*hash(i+13))
    C.fillStyle=i%4?'#d0c5eb56':'#f9995866'
    C.fillRect(side*dx,dy,max(1,w*.005),max(1,h*.008))
   }
  }
  C.restore()
 }
 function phantom(g){
  const e=g.enemy,age=g.cut?.age||0
  const near=1/(1+max(0,e.eta-.54)*1.51+min(e.eta,.54)*.27)
  const p=clamp(near,.08,1.09)
  const x=at(p,e.lane),h=carW*(portrait?.95:1.02)*p,w=h*.643,y=py(p)-sin(time*5)*h*.032
  const hit=g.cut?.type==='hit',gone=hit?min(age*3,1):0
  const hot=g.ready||g.swing?.locked
  C.save()
  spot(hot?glowGold:glowPink,x,y-h*.41,w*1.67,h*1.6,(hot?.83:.55)*(1-gone))
  C.globalAlpha=1-gone
  const ghost=img('haunt')
  C.drawImage(ghost,x-w*.5,y-h,w,h)
  if(!pixel){
   C.translate(x,y);C.scale(1,-.47)
   C.globalAlpha=.18*(1-gone);C.drawImage(ghost,-w*.49,-h,w,h)
  }
  C.restore()
  spot(glowGold,x+w*.06,y-h*.915,w*.22,h*.13,(1-gone)*.86)
  if(!hit&&!g.cut){
   const d=max(4,W*.009),yy=y-h-d*1.55
   const color=hot?'#fff196':'#ff9334'
   poly('#13081d',x-d*1.36,yy-1,x+d*1.36,yy-1,x,yy+d*1.48)
   poly(color,x-d,yy,x+d,yy,x,yy+d)
  }
  return {x,y:y-h*.44,w}
 }
 function action(g,target){
  const cut=g.cut,hit=cut?.type==='hit',age=cut?.age||0
  if(g.swing&&(hit||!cut)){
   const side=g.swing.side,x=carX+side*carW*.402,y=playerY-carW*.34
   const prog=hit?.28+age*1.21:g.swing.age/.36
   if(prog<1){
    const dx=hit||g.ready?target.x-x:side*carW*.84
    window.drawIron(C,x,y,dx,hit?target.y-y:-carW*.15,prog,pixel)
   }
  }
  if(hit){
   const x=target.x,y=target.y
   C.globalCompositeOperation='lighter'
   spot(glowGold,x,y,carW*1.45,carW*1.45,1-age*4)
   for(let i=0;i<(pixel||lean?60:144);i++){
    const theta=hash(i)*TAU,vel=hash(i*45)*2.5+.28,d=carW*age*vel
    const ax=cos(theta),ay=sin(theta)
    const px=x+ax*d,py=y+ay*d+age*age*carW*.82
    C.globalAlpha=clamp(1-age*1.92)
    line(i%3===0?'#fffbc5':'#ff7125',px,py,px-ax*vel*carW*.033,py-ay*vel*carW*.033,pixel?1:carW*.005)
   }
   C.globalAlpha=1;C.globalCompositeOperation='source-over'
  }
 }
 function rain(g){
  if(g.rain<.05||reduced)return
  const n=floor((lean?85:pixel?120:315)*g.rain)
  C.strokeStyle=pixel?'#c891ff85':'#c4bbfa61';C.lineWidth=max(1,W*.00077)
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
  const z=tide/76
  turn=lane*(.43*sin(z)+.25*sin(z*1.76+.6))
  hp=lane*.3*cos(z*.85)
  offset=g.x*lane*(portrait?.1:.24)
  carX=at(1,g.x)
  if(g.cut&&(g.cut.type==='haunt'?g.cut.age>=.22:g.cut.hero&&!reduced&&g.cut.age>=.218)){
   insert(g);return
  }
  sky();asphalt(g);roadside(g)
  const target=phantom(g)
  car(g);action(g,target);rain(g)
  C.fillStyle=vignette;C.fillRect(0,0,W,H)
 }
 return {size,render,lightning(){thunder=time}}
}
