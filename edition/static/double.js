// Double Shot • an EMP Arcade short in three acts
const doubleShotGame=(()=>{
'use strict'
const {PI,cos,sin,min,max,abs,floor,round}=Math, TAU=2*PI
const clamp=n=>max(0,min(1,n)),ease=n=>{n=clamp(n);return n*n*(3-2*n)}
const mix=(a,b,t)=>a+(b-a)*t
const lanes=[0,1,2], names=['Left','Middle','Right'], acts=['House blend','Double trouble','Last orders']
const count=24,step=1/120
function game(random=Math.random) {
 return {random,phase:'intro',time:0,age:0,act:0,round:0,lives:3,score:0,streak:0,
  run:0,tips:0,beans:0,saves:0,perfects:0,lane:1,x:1,from:1,moveAge:2,direction:0,
  locked:1,dodged:false,scars:[],targets:[],bonus:-1,safe:-1,cue:0,flight:0,result:'',gain:0,
  events:[],dodges:0}
}
function enter(g,phase){
 g.phase=phase;g.age=0;g.events.push(phase)
}
function warn(g){
 const a=g.act=floor(g.round/8),i=g.round%8
 const pick=l=>l[floor(g.random()*l.length)]
 // A volley locks its lanes once, then never tracks the player.
 // Every opening has at least one way out, even after a very late move.
 const choices=lanes.filter(k=>k!==g.lane)
 const double=a===0?i===7:a===1?i%3!==1:i!==3
 const safe=pick(choices)
 g.targets=double?lanes.filter(k=>k!==safe):[g.lane]
 g.safe=safe;g.bonus=g.beans<3&&(!double||i%3===2)?safe:-1
 g.cue=(g.round===0?1.38:[.76,.55,.38][a])+.08*(i%3===0)
 g.flight=[.85,.73,.595][a]-(i===7?.045:0)
 g.locked=g.lane;g.dodged=false;g.result='';g.gain=0
 enter(g,'warn')
}
function move(g,lane){
 if(!lanes.includes(lane)||lane===g.lane||!['intro','warn','fly'].includes(g.phase))return
 g.from=g.x;g.direction=Math.sign(lane-g.x);g.lane=lane;g.moveAge=0
 if(g.phase==='fly')g.dodged=g.targets.includes(g.locked)&&!g.targets.includes(lane)
 g.events.push('move')
}
function settle(g){
 g.round++
 if(!g.dodged||g.targets.includes(g.lane))g.run=0
 if(g.targets.includes(g.lane)){
  g.streak=0
  if(g.beans===3){g.beans=0;g.saves++;g.result='duck'}
  else{g.lives--;g.result='spill'}
 }else{
  g.streak++;g.dodges++
  for(const lane of g.targets){
   const id=g.round*2+lane
   g.scars.push({lane,dx:sin(id*7.62)*61,dy:cos(id*3.1)*69,a:id})
  }
  const bean=g.lane===g.bonus
  if(bean)g.beans++
  if(g.dodged){g.perfects++;g.run++}
  const tips=g.run>0&&g.run%3===0
  if(tips)g.tips++
  g.gain=100+25*min(8,g.streak-1)+(g.dodged?150:0)+(bean?50:0)+(tips?500:0)
  g.score+=g.gain
  g.result=tips?'tip':bean&&g.beans===3?'charged':g.dodged?'perfect':bean?'bean':'clear'
 }
 enter(g,'impact')
}
function advance(g,dt){
 if(g.phase==='won'||g.phase==='lost')return
 g.time+=dt;g.age+=dt;g.moveAge+=dt
 g.x=mix(g.from,g.lane,1-Math.pow(1-clamp(g.moveAge/.19),3))
 switch(g.phase){
  case 'intro':if(g.age>=1.48)warn(g);break
  case 'warn':
   if(g.age>=g.cue){g.locked=g.lane;enter(g,'fly')}
   break
  case 'fly':if(g.age>=g.flight)settle(g);break
  case 'impact':
   if(g.age<(g.result==='spill'?.86:g.result==='tip'?1.06:.55))break
   if(!g.lives)enter(g,'lost')
   else if(g.round===count){g.score+=g.lives*500;enter(g,'won')}
   else if(g.round%8===0){g.act++;enter(g,'intro')}
   else warn(g)
   break
 }
}
// Stage
const el=id=>document.getElementById('ds'+id)
const canvas=el('View'),c=canvas.getContext('2d'),go=el('Go'),pause=el('Pause'),sound=el('Sound')
const keys=Array.from(el('Keys').children)
const gold='#ffcb42',cream='#fff4d6',ink='#140c1c',hot='#ff393e',teal='#73ffe3'
let W,H,phone,mode='off',g,art,session=0,frameId=0,prev=0,lag=0,clock=0,low=false,best=0,muted=false
let lastKeys='',pulse=0,beat=0,compact=false,sample=0,frames=0
const floorY=()=>H*(phone?.702:.744), high=()=>H*(phone?.375:.49)
const xOf=lane=>W*(.5+(lane-1)*(phone?.312:.267))
function at(x=0,y=0,scale=1,a=0){c.save();c.translate(x,y);if(a)c.rotate(a);if(scale!==1)c.scale(scale,scale)}
function end(){c.restore()}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,color,edge,thickness=2){
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU)
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=thickness;c.stroke()}
}
function line(x,y,u,v,color,d=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=d;c.stroke()
}
function fade(y,h,a,b){
 const grad=c.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,a);grad.addColorStop(1,b);return grad
}
function glow(x,y,r,color){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,grad)
}
function label(t,x,y,size,fill=cream,limit=W,edge=6,align='center',family='Cond'){
 c.textAlign=align;c.textBaseline='middle';c.font='700 '+size+'px '+family+',sans-serif'
 if(edge){c.lineWidth=edge;c.strokeStyle=ink;c.strokeText(t,x,y,limit)}
 c.fillStyle=fill;c.fillText(t,x,y,limit)
}
function burst(x,y,r,color,n=8,twist=0){
 at(x,y,r,twist);c.fillStyle=color;c.beginPath()
 for(let i=0;i<2*n;i++){
  const a=PI*i/n,q=i%2?.27:i%4===0?1:.6
  c.lineTo(cos(a)*q,sin(a)*q)
 }
 c.closePath();c.fill();end()
}
function sash(x,y,w,h,t,size,color=gold,fill=ink,tilt=-.035){
 at(x,y,1,tilt)
 c.transform(1,0,-.18,1,0,0)
 rect(-w/2+4,-h/2+5,w,h,'#9a2226');rect(-w/2,-h/2,w,h,fill)
 label(t,0,0,size,color,w-22,0);end()
}
// Native cel bounds and foot registration, all from a single decoded sheet.
const cels=[
 [64,1,308,510,220],[412,30,545,448,633],[972,20,555,467,1325],
 [17,644,560,360,285],[596,490,352,532,770],[1012,488,517,533,1240]
]
function actor(pose,x,y,height,bob=0){
 const [sx,sy,w,h,pivot]=cels[pose]
 at(x,y,height/510)
 const lean=pose===1||pose===2
 c.drawImage(art.tony,sx,sy,w,h,sx-pivot,-h-bob,w,h+bob)
 if(!low&&(pose===0||pose===4||lean)){
  const cup=[[84,154], [143,155],[139,191], [], [33,579]][pose]
  at(cup[0],cup[1]-sy-h-bob)
  for(let j=0;j<2;j++){
   c.beginPath()
   for(let i=0;i<=14;i++)c.lineTo(sin(clock*4+i*.48+j*2)*6+j*10-5,-3-i*3.4)
   c.strokeStyle=fade(-49,50,'#fff4d400','#fff4d4b0');c.lineWidth=3;c.stroke()
  }
  end()
 }
 end()
}
function logo(x,y,width){
 at(x,y,width/1230);c.translate(-618,0)
 c.beginPath();c.moveTo(0,0);c.lineTo(1230,0);c.lineTo(1230,400)
 c.lineTo(1120,486);c.lineTo(155,486);c.lineTo(0,394);c.closePath();c.clip()
 c.drawImage(art.bill,230,0,1230,486,0,0,1230,486);end()
}
function goon(side,title=false){
 const w=W*(phone?(title?.42:.34):(title?.258:.195))
 const h=w*.75, x=side?W-w:0
 const fire=!title&&g.phase==='fly'&&attacks().some(a=>a.side===side)
 const recoil=fire&&!low?sin(clamp(g.age/.19)*PI):0
 const y=H-h+2+recoil*13+(low?0:3*sin(clock*3+side*2))
 at(x,y)
 c.beginPath();c.moveTo(0,side?.18*h:0);c.lineTo(w,side?0:.18*h);c.lineTo(w,h+5);c.lineTo(0,h+5);c.clip()
 c.drawImage(art.bill,side?1102:0,422,side?650:636,475,0,0,w,h+5)
 end()
 return [x+w*(side?.033:.965),y+h*.184]
}
function room(z=0,dark=.22){
 const h=max(H,W*941/1672)*(1+z),w=h*1672/941
 c.drawImage(art.hall,(W-w)/2-(g?g.x-1:0)*z*140,(H-h)*.64,w,h)
 rect(0,0,W,H,'rgba(15,2,22,'+dark+')')
 rect(0,0,W,H*.32,fade(0,H*.32,'#0a0115ae','#10072100'))
 const edge=c.createLinearGradient(0,0,W,0)
 for(const [x,v] of [[0,'#0a031778'],[.29,'#0a031700'],[.71,'#0a031700'],[1,'#0a031778']])edge.addColorStop(x,v)
 rect(0,0,W,H,edge)
 // Leave the damage behind the actors, never in a persistent canvas buffer.
 if(mode==='play'||mode==='paused')for(const m of g.scars){
  const x=xOf(m.lane)+m.dx,y=aimY()+m.dy
  at(x+(x-W*.5)*z-(g.x-1)*z*140,y+(y-H*.64)*z,1,m.a)
  burst(0,0,16,'#ecad6c88',8);oval(0,0,7,8,'#170818','#d88f60bb',2)
  line(-3,-4,0,-5,'#000',2);end()
 }
}
function bills(t,amount=12){
 for(let i=0;i<amount;i++){
  const f=(i*.381+t*(.14+i%4*.024))%1
  const k=1+(i%5)*.12
  at(W*((i*.733+.035)%1)+sin(t*2+i)*54,H*(f*1.28-.14),k,t*1.9+i)
  c.scale(1,.15+.85*abs(sin(i+t*3.7)))
  rect(-26,-12,52,24,'#14211f');rect(-25,-11,50,22,'#bde495');rect(-22,-9,44,18,'#429c6f')
  oval(0,0,9,9,'#204139');label('$',0,0,15,'#d5ffae',16,0)
  for(let s of [-1,1])oval(17*s,0,4,5,'#cafaa6')
  end()
 }
}
function comet(x,y,a,s,trail){
 at(x,y,s,a)
 const f=c.createLinearGradient(-trail,0,0,0);f.addColorStop(0,'#ff491200');f.addColorStop(.8,'#ff7221aa');f.addColorStop(1,'#fff988')
 rect(-trail,-6,trail,12,f);line(-trail*.58,-1,-15,-1,'#fff7ab',3)
 glow(0,0,40,'#ffe263')
 c.beginPath();c.moveTo(-19,-10);c.lineTo(0,-10);c.quadraticCurveTo(14,-9,20,0)
 c.quadraticCurveTo(14,9,0,10);c.lineTo(-19,10);c.closePath()
 c.fillStyle=fade(-10,20,'#ffde73','#963113');c.fill();c.strokeStyle='#451426';c.lineWidth=2;c.stroke()
 line(-15,-6,6,-6,'#fffdb5',4);line(-15,6,5,6,'#ff864e',2);oval(-18,0,4,10,'#f5a842','#732119')
 end()
}
function title(){
 const t=low?0:clock
 room(.035,.23);bills(t,phone?9:15)
 const x=phone?.484*W:.705*W,y=H*(phone?1.025:1.104),h=H*(phone?.552:.978)
 glow(x,y-h*.52,h*.83,'#ff650093')
 for(let i=0;i<4;i++){
  const p=(t*.38+i*.251+.05)%1
  comet(W*(i%2?1-p:p),H*(.94-.86*p+i*.056),i%2?3.63:-.48,.87+i*.13,226)
 }
 actor(5,x,y,h,sin(t*3)*6)
 goon(0,true);goon(1,true)
 const lx=phone?W/2:W*.306,lw=phone?W*.91:W*.547
 const ly=(phone?.081:.157)*H+sin(t*2)*4
 label('T O N Y   M O N T A N A   I N',lx,ly-(phone?32:30),phone?25:23,cream,lw*.75,6)
 logo(lx,ly,lw)
 if(!low){
  const t0=(t/2.9)%1
  if(t0<.42)burst(lx+lw*(-.27+t0*1.36),ly+lw*(.098-t0*.13),sin(t0*PI/.42)*27,'#fffbea',4,t)
 }
 sash(lx,ly+lw*.393+(phone?33:36),phone?478:423,phone?54:51,'SAY HELLO TO MY LITTLE BLEND!',phone?36:34,cream)
 if(best)label('BEST  '+best.toLocaleString('en-US'),W*(phone?.5:.357),H*(phone?.938:.787),phone?28:27,gold,W*.32,6)
}
function bean(x,y,r,bright=true){
 at(x,y,r/24,-.65)
 oval(0,0,16,23,bright?'#ef8b1a':'#53303d',ink,5)
 oval(0,0,15,22,null,bright?'#ffdf62':'#9d6764',3)
 c.beginPath();c.moveTo(2,-20);c.bezierCurveTo(-11,-8,12,8,-1,21)
 c.strokeStyle=bright?'#6a261d':'#221124';c.lineWidth=4;c.stroke()
 if(bright)line(-9,-10,-11,-2,'#fff7b6',3)
 end()
}
function cup(x,y,s,full){
 at(x,y,s)
 const white=full?cream:'#795267',a=full?gold:'#977059'
 oval(17,0,8,8,null,a,4);oval(0,14,23,4,a,ink,2)
 c.beginPath();c.moveTo(-18,-9);c.lineTo(18,-9);c.quadraticCurveTo(15,16,0,14);c.quadraticCurveTo(-15,16,-18,-9)
 c.fillStyle=white;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()
 oval(0,-9,17,5,full?'#702317':'#27111c',a,3)
 if(full)line(-12,-1,12,-1,'#d7832d',3)
 end()
}
function hud(){
 const h=phone?117:81
 rect(0,0,W,h+2,fade(0,h,'#100715fa','#160818d8'))
 rect(0,h,W,2,'#efb65788')
 for(let i=0;i<3;i++){
  cup((phone?51:52)+i*(phone?54:56),phone?38:39,phone?1.04:1.05,g.lives>i)
  bean(W-(phone?145:224)+i*42,phone?83:42,phone?18:19,g.beans>i)
 }
 if(phone)label('CUPS LEFT',107,84,24,gold,165,0)
 else label(g.beans===3?'AUTO DUCK':'3 = DUCK',W-35,41,23,g.beans===3?teal:cream,93,0,'right')
 const cx=phone?W/2:W*.445
 label('ACT '+(g.act+1)+'   /   '+acts[g.act].toUpperCase(),cx,phone?42:31,phone?31:27,cream,phone?296:350,0)
 const dots=phone?31:33,done=g.round-8*g.act
 for(let i=0;i<8;i++)rect(cx+dots*(i-4)+3,phone?78:55,dots-6,8,i<done?gold:i===done?'#fff9df':'#714353')
 label(String(g.score).padStart(6,'0'),phone?W-25:W*.727,phone?36:41,phone?44:48,gold,phone?158:186,0,'right')
}
function attacks(){
 return g.targets.map((lane,i)=>({lane,side:g.targets.length>1?i:lane===1?g.round%2:lane/2}))
}
function flightFraction(){
 // A fast launch, then hang in the air. The final third is the dodge window.
 const t=clamp(g.age/g.flight)
 return t<.24?.52*(1-Math.pow(1-t/.24,2)):.52+.48*Math.pow((t-.24)/.76,1.7)
}
function aimY(){return floorY()-high()*.63}
function pad(k,active){
 const x=xOf(k),y=floorY()+3,wide=phone?93:126
 const marked=active&&g.targets.includes(k),selected=g.lane===k
 const col=marked?hot:selected?teal:cream
 if(active){
  const ww=wide*.89
  rect(x-ww,aimY()-high()*.37,2*ww,high(),
   fade(aimY()-high()*.37,high(),marked?'#fd104300':'#6decd400',marked?'#ff0b467a':'#42fff417'))
  if(marked){
   for(let s of [-1,1])line(x+s*ww,y-12,x+s*ww,y-high()*.86,fade(y-high()*.88,high()*.88,'#ff534000','#ff493bbf'),3)
  }
 }
 oval(x,y,wide,17,'#080218a0',ink,9);oval(x,y,wide,17,null,col,5)
 if(selected)oval(x,y,wide-13,10,col+'66')
 if(marked)for(let j=-3;j<=3;j++){
  const u=x+wide*j*.18
  line(u-6,y+7,u+5,y-7,'#ff745366',4)
 }
 if(active&&k===g.bonus){
  const bx=x+(selected?(phone?54:77):0),by=selected?y-54:aimY()+sin(clock*5)*7
  glow(bx,by,73,'#ffbd28e0');bean(bx,by,selected?32:43)
  burst(bx+18,by-21,11+sin(clock*6)*5,cream,4)
 }
}
function target(k){
 const x=xOf(k),y=aimY()
 const t=g.phase==='warn'?g.age/g.cue:1
 const r=(phone?70:71)*(1.27-.27*ease(t))
 at(x,y)
 oval(0,0,r,r,'#eb001032','#490817',10)
 oval(0,0,r,r,null,'#ff5a48',5)
 c.beginPath();c.arc(0,0,r,-PI/2,TAU*t-PI/2);c.lineWidth=6;c.strokeStyle='#fff8bf';c.stroke()
 for(let i=0;i<4;i++){
  line(r-14,0,r+12,0,'#65081a',9);line(r-14,0,r+12,0,cream,4);c.rotate(PI/2)
 }
 if(g.phase==='warn'){
  burst(0,0,44,'#d91328',9,.22)
  label('!',0,-1,59,cream,48,4)
 }
 end()
}
function speed(t){
 if(low||!t)return
 at(W*.5,aimY())
 for(let i=0;i<48;i++){
  const a=TAU*(i+.2*sin(i*11))/48
  const r=(.69+.12*sin(i*7+clock*5))
  line(cos(a)*W*.78,sin(a)*H*.82,cos(a)*W*.56*r,sin(a)*H*.65*r,
   'rgba(255,219,130,'+t*(.19+.12*cos(i))+')',2+i%5)
 }
 end()
}
function volley(sources){
 for(const {lane,side} of attacks()){
  const x=xOf(lane),y=aimY(),[ax,ay]=sources[side]
  const a=Math.atan2(y-ay,x-ax)
  const flying=g.phase==='fly', p=flying?flightFraction():0
  const bx=mix(ax,x,p),by=mix(ay,y,p)
  if(!flying){
   c.setLineDash([9,10]);line(ax,ay,x,y,'#ffab79bd',3);c.setLineDash([])
   glow(ax,ay,36,'#fd3438fa')
  }else{
   const f=clamp(1-g.age/.22)
   if(f>0){glow(ax,ay,105*f,'#ff9829');burst(ax,ay,88*f,gold,9,g.age*2);burst(ax,ay,51*f,'#fffacd',8)}
   line(ax,ay,bx,by,'#ffb43994',5);line(ax,ay,bx,by,'#fff7adc4',2)
   for(let j=1;j<=3;j++){
    const q=p-.086*j
    if(q<=0)continue
    at(mix(ax,x,q),mix(ay,y,q),1,a)
    oval(0,0,6,12+j*4,null,'#fffddc85',2);end()
   }
   comet(bx,by,a,1.05+.53*(1-p),min(113,p*180))
  }
 }
}
const sparks=[[.4,.6],[.8,.35],[.3,.24],[.54,.82],[.94,.32]]
function debris(x,y,t,spill){
 if(low)return
 t=clamp(t/.56)
 at(x,y);c.globalAlpha=1-t*t
 for(let i=0;i<22;i++){
  const a=(i*2.34)%TAU,q=sparks[i%5],d=t*(68+q[0]*148)
  const b=cos(a)*d,v=sin(a)*d-83*t+144*t*t
  if(spill)oval(b,v,3+q[1]*6,4+q[0]*9,'#8d351b','#ffc581')
  else line(b,v,b+cos(a)*18,v+sin(a)*18,i%2?gold:cream,2+i%4)
 }
 end()
}
function player(){
 const x=xOf(g.x),y=floorY(),h=high(),hit=g.phase==='impact'
 const moving=g.moveAge<.26,close=g.phase==='fly'&&(g.dodged||g.age/g.flight>.61&&!g.targets.includes(g.lane))||hit&&g.age<(g.result==='tip'?.79:.31)
 const duck=hit&&g.result==='duck'||g.phase==='fly'&&g.beans===3&&g.targets.includes(g.lane)&&g.age/g.flight>.77
 const pose=hit&&g.result==='spill'?5:duck?3:
   g.phase==='intro'&&g.act>0&&g.age<1.1&&g.moveAge>.26?4:moving||close?g.direction<0?1:2:0
 const jump=low?0:sin(PI*clamp(g.moveAge/.21))*h*.055
 if(moving&&!low){
  const old=xOf(g.from),a=1-g.moveAge/.25
  for(let i=0;i<8;i++){
   const yy=y-h*(.19+i*.086)
   line(x,yy,mix(x,old,.6+.3*sin(i)),yy,'rgba(133,255,239,'+.58*a+')',2+i%4)
  }
 }
 if(hit&&g.result==='spill')glow(x,y-h*.65,h,'#ff0808cb')
 if(g.beans===3||hit&&g.result==='duck'){
  oval(x,y-h*.49,h*.34,h*.535,'#10fefa14',teal,3)
  glow(x,y-h*.55,h*.62,'#55ffcd8c')
 }
 const lean=pose===1||pose===2
 const edge=lean&&phone?(g.lane===0?10:g.lane===2?-34:0):0
 const size=pose===3?.765:1
 actor(pose,x+edge,y-jump,h*size,low?0:sin(clock*5)*5)
 if(hit&&g.result==='spill')debris(x+h*.3,y-h*.69,g.age,true)
}
function play(){
 const {phase,age,result}=g,active=phase==='warn'||phase==='fly'
 const slow=phase==='fly'?ease(age/.18):phase==='impact'?1-ease(age/.25):0
 const jolt=phase==='impact'&&!low?clamp(1-age/.23)*(result==='spill'?15:4):0
 if(jolt)rect(0,0,W,H,ink)
 at(jolt*sin(age*142),jolt*cos(age*167))
 const tips=phase==='impact'&&result==='tip'
 room(low?0:slow*.047+(tips?.04:0),.29+.14*slow+(tips?.16:0))
 if(slow)rect(0,0,W,H,'rgba(16,54,107,'+.26*slow+')')
 speed(tips?1:slow)
 if(tips&& !low)bills(age*3.8,27)
 for(const k of lanes)pad(k,active)
 player()
 if(active)for(const k of g.targets)target(k)
 else if(phase==='impact'){
  for(const k of g.targets){
   const x=xOf(k),y=aimY()
   if(result!=='spill'){
    const r=1-clamp(age/.22)
    if(r){burst(x,y,80*r,gold,11);burst(x,y,51*r,cream)}
    debris(x,y,age,false)
   }
  }
  if(result==='spill'&&!low)rect(0,0,W,H,'rgba(255,52,24,'+.25*(1-clamp(age/.28))+')')
 }
 const sources=[goon(0),goon(1)]
 if(active)volley(sources)
 end()
 hud()
 const top=phone?188:126
 if(phase==='intro'){
  sash(W/2,top,phone?472:404,phone?68:55,'ACT '+(g.act+1)+'   •   '+acts[g.act].toUpperCase(),phone?42:36)
  label(['Dodge the red targets!','Two goons. One good suit.','The decaf cartel arrives.'][g.act],W/2,phone?top+72:H*.897,phone?35:34,cream,W*.86,7)
 }else if(phase==='impact'){
  const call={tip:'DIRTY MONEY!',duck:'AUTO DUCK!',spill:['MY ESPRESSO!','MY SHIRT!','THAT WAS IMPORTED!'][g.lives],
    perfect:'CLOSE SHAVE!',charged:'AUTO DUCK READY!',bean:'NICE BEAN!',clear:'CLEAN!'}[result]
  const words=call+(g.gain?'   +'+g.gain:'')
  sash(W/2,top, min(W*.82,words.length*18+65),phone?60:53,words,phone?39:36,ink,result==='spill'?'#ff8972':result==='charged'||result==='duck'?teal:gold)
 }else if(phase==='fly'){
  sash(W/2,top,phone?310:273,49,'BULLET TIME',phone?38:33,ink,teal,-.025)
 }else if(g.round===0)label('TAP A CLEAR LANE',W/2,top,phone?40:33,cream,W*.72,8)
 else if(g.streak>1)label(g.streak+' IN A ROW',W/2,top,phone?36:31,gold,W*.73,7)
 if(tips)label('3 CLOSE SHAVES  +500',W*.5,H*.915,phone?25:27,gold,W*(phone?.39:.42),6)
 else if(active&&g.bonus!==-1&&g.round<5)label('3 BEANS = AUTO DUCK',W*.5,H*.915,phone?25:26,cream,W*(phone?.37:.42),6)
 else if(g.beans===3&&phase!=='intro'&&phone)label('DUCK READY',W*.5,H*.915,29,teal,W*.36,6)
 else if(active&&g.round>4&&g.round<15)label('3 CLOSE SHAVES = +500',W*.5,H*.915,26,gold,W*.38,6)
}
function finish(){
 const win=g.phase==='won',cx=W*(phone?.5:.305),y=phone?142:151
 room(.025,.54)
 if(win)bills(low?0:clock,21)
 const h=H*(phone?.505:.885),x=phone?.49*W:W*.748
 glow(x,H*.67,h*.76,win?'#50ebca77':'#f32c1a8c')
 actor(win?4:5,x,H*(phone?.984:.964),h,low?0:sin(clock*4)*6)
 const title=win?'THE BREW IS YOURS':'OUT OF ESPRESSO'
 sash(cx,y-63,phone?302:288,47,win?'BALCONY CLEARED':'THE CARTEL WINS',30,ink,win?teal:gold)
 label(title,cx,y+20,phone?80:84,cream,phone?636:642,12)
 label(g.score.toLocaleString('en-US'),cx,y+128,113,gold,W*.53,10)
 label('BEST  '+best.toLocaleString('en-US'),cx,y+206,35,cream,W*.6,7)
 label(g.dodges+' DODGES    /    '+g.perfects+' CLOSE SHAVES',cx,y+262,phone?34:32,teal,W*.8,7)
 if(g.tips>0&&!phone)label('DIRTY MONEY   +'+500*g.tips,cx,y+306,27,gold,412)
 if(phone){goon(0);goon(1)}
}
// A small, original synth score. Notes and the tape slowdown follow game time.
let audio,bus,hiss
function quiet(){
 if(bus){bus.disconnect();bus=null}
}
function unlock(){
 if(muted)return
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
  if(!bus){bus=audio.createGain();bus.gain.value=.39;bus.connect(audio.destination)}
  if(!hiss){
   hiss=audio.createBuffer(1,round(audio.sampleRate*.5),audio.sampleRate)
   const samples=hiss.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
 }catch{quiet()}
}
function note(a,b,d,v,type='sine',delay=0){
 if(!bus||muted)return
 const t=audio.currentTime+delay,noise=type==='noise'
 const src=noise?audio.createBufferSource():audio.createOscillator(),env=audio.createGain()
 if(noise){
  src.buffer=hiss;src.loop=true
  const f=audio.createBiquadFilter();f.type='bandpass';f.Q.value=1.6
  f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+d)
  src.connect(f);f.connect(env)
 }else{
  src.type=type;src.frequency.setValueAtTime(a,t);src.frequency.exponentialRampToValueAtTime(b,t+d)
  src.connect(env)
 }
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+.008)
 env.gain.exponentialRampToValueAtTime(.0001,t+d)
 env.connect(bus);src.start(t);src.stop(t+d+.01)
}
function chime(win){
 const arp=win?[330,494,659,784,988,1319]:[330,277,220,146,110]
 arp.forEach((n,i)=>note(n,win?n:n*.75,.42,.26,'triangle',i*.095))
}
function sfx(e){
 if(e==='move')note(590,2700,.16,.24,'noise')
 if(e==='intro'||e==='warn'){
  note(740,740,.14,.14)
  if(e==='intro'||g.targets.length===2)note(990,990,.16,.14,'sine',.09)
 }
 if(e==='fly'){
  note(2200,110,.35,.64,'noise');note(139,31,.42,.55)
  note(1400,170,g.flight,.105,'triangle',.025)
 }
 if(e==='impact'){
  if(g.result==='spill'){note(440,61,.41,.36,'sawtooth');note(1600,340,.36,.53,'noise')}
  else{
   note(940,2500,.2,.37,'noise')
   if(g.result==='charged'||g.result==='duck'||g.result==='tip')chime(true)
   else if(g.result!=='clear'){
    note(980,980,.22,.21);note(1480,1480,.19,.17,'sine',.07)
   }
  }
 }
}
function music(dt){
 pulse-=dt*(g.phase==='fly'?.4:1)
 if(pulse>0)return
 pulse+=.138-g.act*.011
 const n=beat++%32,base=[82.41,65.41,73.42,61.74][floor(n/8)]
 if(n%4===0)note(143,38,.18,.36)
 else note(6700,3100,.045,.12,'noise')
 if(n%8===4)note(1280,780,.16,.24,'noise')
 if([0,2,3,6].includes(n%8)){
  const p=base*(n%8===3?2:1)
  note(p,p*.94,.22,.175,'triangle')
 }
 if(n%4===2){
  const p=base*[4,6,8,9.5,12,9.5,8,6][floor(n/4)]
  note(p,p,.32,.082,'triangle')
 }
}
// The canvas is purely visual. The same lane controls work on the entire
// playing surface, the three buttons, and the keyboard.
function read(key){try{return localStorage.getItem('empDouble'+key)}catch{return null}}
function write(key,v){try{localStorage.setItem('empDouble'+key,v)}catch{}}
function paint(){
 if(!art||mode==='off')return
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height)
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
 c.lineJoin='round';c.lineCap='round'
 if(mode==='ready')title()
 else if(mode==='done')finish()
 else{
  play()
  if(mode==='paused'){
   rect(0,0,W,H,'#0d0616ca')
   sash(W/2,H*.45,374,91,'PAUSED',68,ink,gold)
   label('The coffee can wait.',W/2,H*.45+100,39,cream)
  }
 }
}
function resize(){
 if(mode==='off')return
 phone=matchMedia('(max-width:760px) and (orientation:portrait)').matches
 W=phone?720:1200;H=phone?940:640
 const scale=compact?min(.94,max(.73,canvas.clientWidth*1.6/W)):
  min(1.5,max(.83,canvas.clientWidth*(window.devicePixelRatio||1)/W))
 const w=round(W*scale),h=round(H*scale)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 paint()
}
function soundLabel(){setLabel(sound,muted?'quiet':'sound',muted?'Unmute game':'Mute game')}
function updateKeys(){
 const active=g.phase==='fly'||g.phase==='warn'
 const state=g.lane+'-'+(active?g.targets.join(''):'')
 if(lastKeys===state)return
 lastKeys=state
 keys.forEach((b,i)=>{
  const danger=active&&g.targets.includes(i)
  b.setAttribute('aria-pressed',String(i===g.lane))
  b.classList.toggle('danger',danger)
  b.setAttribute('aria-label',names[i]+' lane'+(danger?', targeted':''))
 })
}
function screen(next){
 mode=next;lastKeys=''
 const live=mode==='play',paused=mode==='paused'
 el('Menu').hidden=live;el('Keys').hidden=!live;pause.hidden=!live&&!paused
 setLabel(pause,paused?'play':'pause',paused?'Resume game':'Pause game')
 const labels={
  loading:['Brewing espresso…','Loading'],
  error:['The artwork didn’t load. Check your connection and try again.','Retry'],
  ready:['Tap a clear lane to dodge. Wait for bullet time to score more.','Start game'],
  paused:['Use 1, 2, 3 or tap a lane. Three gold beans save you from one hit.','Resume']
 }
 if(mode==='done'){
  const win=g.phase==='won'
  const joke=win?g.lives===3?'Not a drop spilled. The rug, however, is a write-off.':'Tony finishes his coffee. The cartel gets the bill.':
   g.round<5?'Try the lane without a red target. The suit is dry-clean only.':'Three espressos down. The carpet will never recover.'
  labels.done=[joke,'Play again']
  el('Live').textContent=(win?'You win. ':'Game over. ')+g.score+' points.'
 }
 if(live){updateKeys();canvas.focus({preventScroll:true})}
 else{
  const [tip,label]=labels[mode];go.textContent=label;go.disabled=mode==='loading';el('Tip').textContent=tip
  if(!go.disabled)go.focus({preventScroll:true})
 }
 prev=lag=0;paint()
}
function animate(now){
 frameId=0
 if(mode==='off'||mode==='paused'||!art||document.hidden)return
 const elapsed=prev?min(.1,(now-prev)/1000):0
 // Cap high-refresh screens, and shed resolution once on a slow device.
 // Keep the 120 Hz game clock and touch response independent of pixel cost.
 if(mode==='play'&&prev&&elapsed<.015){schedule();return}
 if(mode==='play'&&!compact){
  sample+=elapsed
  if(++frames>=36){
   if(sample>1.28){compact=true;resize()}
   frames=sample=0
  }
 }
 // Idle screens only need 30 fps.
 if(mode==='play'||!prev||elapsed>=.031){
  prev=now;clock+=elapsed
  if(mode==='play'){
   lag+=elapsed
   while(lag>=step){advance(g,step);lag-=step}
   for(const event of g.events){
    sfx(event)
    if(event==='warn')el('Live').textContent=lanes.filter(i=>!g.targets.includes(i)).map(i=>names[i]).join(' or ')+' clear'
   }
   g.events.length=0
   if(g.phase==='won'||g.phase==='lost'){
    if(g.score>best){best=g.score;write('Best',best)}
    chime(g.phase==='won');screen('done')
   }else{music(elapsed);updateKeys()}
  }
  paint()
 }
 schedule()
}
function schedule(){
 if(!frameId&&art&&!document.hidden&&(mode==='play'||!low&&(mode==='ready'||mode==='done')))frameId=requestAnimationFrame(animate)
}
function start(){
 if(mode==='error'){load();return}
 if(!['ready','paused','done'].includes(mode))return
 if(mode!=='paused')quiet()
 unlock()
 if(mode!=='paused'){g=game();pulse=beat=clock=0;sfx('intro')}
 screen('play');schedule()
}
function freeze(){
 if(mode==='paused'){start();return}
 if(mode!=='play')return
 quiet();screen('paused')
}
function choose(i){
 if(mode!=='play')return
 move(g,i);updateKeys()
}
function down(e){
 if(mode==='off'||e.altKey||e.ctrlKey||e.metaKey)return
 const code=e.key.toLowerCase()
 if(code==='p'){if(!e.repeat)freeze();return}
 if((code===' '||code==='enter')&&e.target===canvas){e.preventDefault();if(!e.repeat)start();return}
 if(mode!=='play')return
 const lane=({'1':0,'2':1,'3':2,a:0,s:1,d:2,arrowleft:max(0,g.lane-1),
  arrowright:min(2,g.lane+1),arrowdown:1,arrowup:1})[code]
 if(typeof lane==='number'){e.preventDefault();if(!e.repeat)choose(lane)}
}
canvas.addEventListener('pointerdown',e=>{
 if(mode!=='play'||e.button!==0)return
 e.preventDefault()
 const box=canvas.getBoundingClientRect()
 choose(min(2,max(0,floor((e.clientX-box.left)*3/box.width))))
})
keys.forEach((b,i)=>{
 b.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();choose(i)}})
 b.onclick=e=>{if(!e.detail)choose(i)}
})
go.onclick=start;pause.onclick=freeze
sound.onclick=()=>{
 muted=!muted;write('Mute',muted?'1':'0');soundLabel()
 if(muted)quiet()
 else{unlock();note(880,1320,.21,.2)}
}
function hide(){
 if(mode==='play')freeze()
 quiet();prev=0;cancelAnimationFrame(frameId);frameId=0
}
function show(){if(mode!=='off'){prev=0;resize();schedule()}}
function visibility(){if(document.hidden)hide();else show()}
function getImage(name){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  img.onload=()=>resolve(img);img.onerror=reject;img.src='/art/double-'+name+'.webp'
 })
}
async function load(){
 const token=++session
 screen('loading')
 try{
  const [hall,tony,bill]=await Promise.all(['hall','tony','bill'].map(getImage))
  if(token!==session)return
  art={hall,tony,bill}
 }catch{
  if(token===session)screen('error')
  return
 }
 screen('ready');schedule()
 document.fonts?.ready.then(()=>{if(token===session)paint()})
}
function launch(reduce){
 low=reduce;clock=frames=sample=0;compact=false;g=null
 best=max(0,parseInt(read('Best'),10)||0);muted=read('Mute')==='1';soundLabel()
 mode='loading';resize()
 window.addEventListener('resize',resize);window.addEventListener('blur',hide);window.addEventListener('focus',show)
 window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show)
 document.addEventListener('keydown',down);document.addEventListener('visibilitychange',visibility)
 canvas.addEventListener('contextlost',hide);canvas.addEventListener('contextrestored',show)
 load()
}
function destroy(){
 mode='off';session++;quiet();cancelAnimationFrame(frameId);frameId=0
 window.removeEventListener('resize',resize);window.removeEventListener('blur',hide);window.removeEventListener('focus',show)
 window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show)
 document.removeEventListener('keydown',down);document.removeEventListener('visibilitychange',visibility)
 canvas.removeEventListener('contextlost',hide);canvas.removeEventListener('contextrestored',show)
 art=g=null;el('Live').textContent='';canvas.width=canvas.height=1
}
return {launch,destroy}
})()
