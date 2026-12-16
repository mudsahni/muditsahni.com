// Grass Kickers • fixed 60 Hz combat. Distances are stage units, durations are ticks.
const grassKickers=(()=>{
'use strict'
const A=kickArt,{cast,nests,X0,Y0,ink,ivory,gold,pink,snow}=A
const {abs,sign,min,max,hypot,sin,cos,PI,floor,round}=Math
const clamp=(n,l,h)=>max(l,min(n,h))
function duelist(id,x){
 return {id,x,y:0,vx:0,vy:0,dir:x<0?1:-1,health:100,red:100,power:20,guard:0,repeated:0,previous:'',guardLock:0,
  stun:0,action:null,chain:0,link:0,walk:0,buff:0,queue:'',ttl:0,hits:0,combo:0,
  think:36,plan:'in',wait:0,retort:false,blink:0}
}
function parseDuel(value){
 const parts=/^([0-9])([0-9])([0-9])-(\d{1,7})-(\d{1,8})$/.exec(value||'')
 if(!parts||parts[1]===parts[2]||Number(parts[5])<1)return null
 const [,id,rival,rank,seed,ticks]=parts.map(Number)
 return {id,rival,rank,seed,ticks}
}
function duelCode(f){
 return ''+f.hero.id+f.cpu.id+f.rank+'-'+f.seed+'-'+f.ticks
}
function bout(id,rival,rank,seed=floor(Math.random()*10000000)){
 return {seed,random:A.rand(seed),hero:duelist(id,-201),cpu:duelist(rival,201),rank,stop:0,ticks:0,finish:false,events:[],record:0}
}
function emit(f,type,u,v,extra={}){
 f.events.push({type,id:u.id,x:u.x,y:u.y,dir:u.dir,enemy:u===f.cpu,target:v.id,...extra})
}
function request(u,key){
 if(u.health<=0||!['jab','heavy','super'].includes(key))return
 u.queue=key;u.ttl=14
}
// Hit frames and recovery allow jab > cross > kick, or two jabs into a launcher.
function startMove(f,u,v,k){
 const [, , , , , , , ,p,s,r]=cast[u.id],heavy=k==='heavy',superMove=k==='super'
 const combo=u.link?u.chain:0,kick=!heavy&&!superMove&&combo===2
 if(superMove&&u.power<100)return false
 const wind=superMove?15:heavy?23-s*2:kick?8:10-s
 u.action={k,wind,frame:0,land:false,kick,cross:combo===1,superMove,heavy,
  end:wind+(superMove?26:heavy?23:kick?19:13),range:174+9*r+(heavy?12:kick?28:0),
  damage:superMove?29:heavy?12+p*1.5:kick?10+p:6+p,
  step:superMove?34:heavy?6:8}
 u.queue='';u.guard=0;u.repeated=u.previous===k?u.repeated+1:1;u.previous=k
 if(superMove){
  u.power=0;u.stun=0;f.stop=22
  emit(f,'super',u,v)
 }else emit(f,heavy?'wind':'swing',u,v)
 return true
}
function enemy(f){
 const u=f.cpu,v=f.hero,n=f.rank,d=abs(v.x-u.x)
 if(u.stun||u.action)return {x:0}
 if(u.retort){
  u.retort=false;u.wait=38;u.think=12
  request(u,u.power>=100?'super':'heavy')
  return {x:0}
 }
 const a=v.action
 // Repeated moves become easier for experienced rivals to read.
 if(n&&a&&!a.read&&!u.guardLock&&d<=a.range+18&&!a.land&&a.wind-a.frame<=5&&!u.y){
  a.read=true
  const predicted=v.repeated>(a.heavy?1:3)
  if(f.random()<(predicted?.18+n*.10:n*.027)){
   u.guardLock=32;u.plan='guard';u.think=10;u.queue=''
   return {x:0,guard:true}
  }
 }
 if(--u.think<=0){
  u.think=6+floor(f.random()*11)
  if(d>226)u.plan='in'
  else if(u.wait>0)u.plan=f.random()<.29?'back':'rest'
  else if(v.action&&!v.action.land&&f.random()<.05+n*.025)u.plan='guard'
  else if(f.random()<.11)u.plan='back'
  else{
   request(u,u.power===100&&n>=2?'super':f.random()<.53?'heavy':'jab')
   u.wait=round(45+f.random()*18-n*3)
   u.plan='rest'
  }
 }
 return {x:u.plan==='in'?u.dir*.76:u.plan==='back'?-u.dir*.56:0,guard:u.plan==='guard'}
}
function advance(f,u,v,cmd){
 const speed=cast[u.id][9]
 for(const k of ['stun','link','guardLock','ttl','wait','combo','blink','buff'])if(u[k])u[k]--
 if(!u.ttl)u.queue=''
 if(!u.combo)u.hits=0
 u.walk=0
 u.red=max(u.health,u.red-.43)
 if(!u.stun&&u.queue&&(!u.action||(u.action.land&&u.action.k==='jab'&&!u.action.kick&&u.action.frame>=u.action.wind+5))){
  if(!startMove(f,u,v,u.queue))u.queue=''
 }
 u.guard=cmd.guard&&!u.action&&!u.stun&&!u.y?u.guard+1:0
 if(!u.stun&&!u.action){
  if(cmd.jump&&!u.y&&!u.guard){u.vy=13;emit(f,'jump',u,v)}
  if(!u.guard){
   u.x+=cmd.x*(4.5+speed*.61)*(u.buff?.48:1)
   u.walk=abs(cmd.x)
  }
 }
 if(u.action){
  const a=u.action
  a.frame++
  if(a.frame<=a.wind&&abs(v.x-u.x)>135){
   u.x+=u.dir*min(a.step,abs(v.x-u.x)-135)
  }
  if(a.frame>a.end)u.action=null
 }
 u.x+=u.vx;u.vx*=.83
 u.y=max(0,u.y+u.vy);u.vy=u.y?u.vy-.85:0
 u.x=clamp(u.x,-418,418)
}
function connect(f,u,v){
 const a=u.action
 if(!a||a.land||a.frame<a.wind||a.frame>a.wind+4||abs(v.x-u.x)>a.range||v.y>u.y+(a.heavy?116:74)||u.y-v.y>112)return
 a.land=true
 const {heavy,superMove,kick}=a,perfect=v.guard&&v.guard<=8
 if(perfect){
  if(v===f.cpu)v.retort=true
  u.stun=29;u.action=null;u.link=0;u.vx=-u.dir*8
  v.power=min(100,v.power+30);f.stop=5
  emit(f,'parry',v,u);return
 }
 if(v.guard&&!heavy&&!superMove){
  v.vx=u.dir*8;v.power=min(100,v.power+10);u.link=0;f.stop=3;emit(f,'block',v,u);return
 }
 const broken=v.guard>0
 const strength=u===f.cpu?.48+f.rank*.039:.77-f.rank*.025
 const damage=round(a.damage*strength*(broken?.6:1)*(u.hits>1&&!superMove?.76:1))
 u.chain=u.link?(u.chain+1)%3:1
 u.link=heavy||superMove||kick?0:32
 u.hits++;u.combo=48
 if(u===f.hero)f.record=max(f.record,u.hits)
 v.health=max(0,v.health-damage)
 v.action=null;v.stun=superMove?36:heavy||kick?21:14;v.blink=8;v.guard=0;v.link=0;v.hits=0
 v.vx=u.dir*(superMove?23:heavy||kick?22:5);v.vy=superMove?12:heavy?9:kick?5:1
 v.power=min(100,v.power+damage*1.15)
 u.power=min(100,u.power+(superMove?0:heavy?25:18))
 if(superMove){
  // Each signature has a different follow-up.
  switch(u.id){
   case 0:v.stun=49;break
   case 1:v.vx=u.dir*37;v.health=max(0,v.health-6);break
   case 2:v.vx=u.dir*4;v.vy=14;break
   case 3:u.power=45;break
   case 4:v.buff=174;break
   case 5:v.vy=16;v.stun=46;break
   case 6:u.health=min(100,u.health+16);break
   case 7:a.end=a.frame+5;break
   case 8:v.power=max(0,v.power-60);break
   case 9:v.health=max(0,v.health-9);break
  }
 }
 f.stop=superMove?10:heavy||kick?6:3
 emit(f,broken?'break':'hit',v,u,{big:superMove||heavy||kick,burst:superMove,count:u.hits,attack:u.id})
 if(!v.health){
  f.finish=true;f.stop=12;v.vx=u.dir*21;v.vy=12
  emit(f,'ko',v,u)
 }
}
function step(f,cmd){
 if(f.finish)return
 f.ticks++
 if(f.stop){f.stop--;return}
 const u=f.hero,v=f.cpu
 advance(f,u,v,cmd);advance(f,v,u,enemy(f))
 const gap=v.x-u.x
 if(gap<120){
  u.x=clamp((v.x+u.x-120)/2,-418,298);v.x=u.x+120
 }
 // Alternate trade priority instead of favouring a constant side.
 const first=f.ticks%2?u:v,other=first===u?v:u
 connect(f,first,other)
 if(!f.finish&&!f.stop)connect(f,other,first)
}
function stance(u){
 const pose={strike:0,kick:0,upper:0,walk:u.walk,guard:min(u.guard/3,1),hit:min(1,u.stun/12),fly:min(1,u.y/40)}
 const a=u.action
 if(!a)return pose
 const prev=a.frame-a.wind
 pose.wind=prev<-3?sin(a.frame/(a.wind-2)*1.57):max(0,-prev/3)
 const punch=prev<0?max(0,1+prev/3):prev<5?1:max(0,1-(prev-5)/max(1,a.end-a.wind-5))**2
 if(a.kick)pose.kick=punch
 else{pose.strike=punch;pose.upper=a.heavy?1:a.cross?.47:0}
 return pose
}
function loadProgress(data){
 if(!data||!Array.isArray(data.team)||!data.team.every(i=>Number.isInteger(i)&&cast[i])||!data.team.length||data.team[0]>2||!data.team.includes(data.active))return {team:[],active:0,wins:0}
 const team=Array.from(new Set(data.team))
 return {team,active:data.active,wins:max(team.length-1,Number.isSafeInteger(data.wins)?data.wins:0)}
}
// Runtime

const el=n=>document.getElementById('k'+n),box=el('ickers'),canvas=el('View'),c=canvas.getContext('2d')
const {start,end,p,e,grad,rect,gleam,line,fighter}=A
const superBtn=box.querySelector('[data-k=super]'),stick=el('Stick'),pad=el('Pad')
const key={},padKeys={jab:'j',heavy:'k',guard:'l',super:'i'}
const coarse=matchMedia('(pointer:coarse)')
let W,H,narrow,mode='off',clock=0,age=0,raf=0,last=0,lag=0,low=false,muted=true
let duel,player,progress,selected=0,f,paused=false,home,spots=[],rival,chosenSpot,plate,scene,world,found=false,fx=[],splash=null,shake=0,stickID=null,axis=[0,0],goTo,leap=false,menuAction,otherAction
const info=['Stuns the rival','Hits like a wave','Pulls rivals close','Refills 45% power','Slows the rival','Launches sky high','Heals 16 HP','Recovers instantly','Drains rival power','Deals extra damage']
function read(k){try{return JSON.parse(localStorage.getItem('empGK'+k))}catch{return null}}
function saveData(k,d){try{localStorage.setItem('empGK'+k,JSON.stringify(d))}catch{}}
function status(t){el('Status').textContent=t;canvas.setAttribute('aria-label',t)}
function switchMode(next){
 mode=next;age=0;release();paused=false;popup=null
 el('Copy').hidden=true
 const field=mode==='field',fight=mode==='fight'||mode==='intro'||mode==='ko'
 pad.hidden=!(field||fight);el('Menu').hidden=!pad.hidden
 el('Moves').hidden=!fight;el('Field').hidden=!field
 el('Pause').hidden=pad.hidden||mode==='ko';el('Faces').hidden=mode!=='pick'
 setLabel(el('Pause'),'pause','Pause game')
 if(!pad.hidden)canvas.focus({preventScroll:true})
}
function menu(text,label,action,alt,other){
 el('Menu').hidden=false;pad.hidden=true
 el('Tip').textContent=text;el('Go').textContent=label;el('Go').disabled=false
 el('Alt').hidden=!alt;el('Alt').textContent=alt||''
 menuAction=action;otherAction=other
 el('Go').focus({preventScroll:true})
 status(text+' '+label)
}
function openTitle(){
 duel=null
 switchMode('title')
 const has=progress.team.length
 menu(has?has+' of 10 fighters recruited. '+progress.wins+(progress.wins===1?' win.':' wins.'):'Explore the tall grass. Beat wild rivals to recruit them.',has?'Continue':'Choose partner',()=>has?roam():picker(),has?'Team':null,picker)
}
function permitted(id){return progress.team.length?progress.team.includes(id):id<3}
function picker(){
 switchMode('pick')
 selected=progress.active
 const grid=el('Faces');grid.replaceChildren()
 cast.forEach(([name,a,b,h],i)=>{
  const button=document.createElement('button'),pic=A.paper(152,152)
  const ctx=pic.getContext('2d'),ok=permitted(i)
  rect(0,0,152,152,grad(0,156,b,a,h));start(70,277,1.26);fighter(i,.36);end()
  if(!ok){
   rect(0,0,152,152,'#17113175')
   e(120,116,12,14,null,7,snow);rect(100,116,40,29,ivory);e(120,126,4,5,ink)
  }
  button.appendChild(pic);button.title=name+(ok?'':' · Locked')
  button.setAttribute('aria-label',button.title);button.onclick=()=>select(i)
  grid.appendChild(button)
 })
 A.target(c)
 select(selected)
}
function select(id){
 selected=id
 const ok=permitted(id),exists=progress.team.length
 menu(ok?cast[id][6]+' · '+info[id]:exists?'Win a fight against '+cast[id][0]+' to recruit them.':'Choose one of the first three. Recruit the rest in battle.',
 ok?(exists?'Take along':'Into the grass'):'Locked',()=>{
  if(!permitted(selected))return
  if(!progress.team.length)progress.team.push(selected)
  progress.active=selected;saveData('V1',progress);roam()
 },'Back',()=>exists&&player?roam():openTitle())
 el('Go').disabled=!ok
 const grid=el('Faces')
 for(let i=0;i<10;i++)grid.children[i].setAttribute('aria-pressed',String(id===i))
 if(!ok)grid.children[id].focus({preventScroll:true})
 status([cast[id][0],cast[id][7],el('Tip').textContent].join('. '))
}
function roam(){
 if(!world){world=A.meadow();A.target(c)}
 if(!player)player={x:X0,y:Y0,dir:1,back:false,bx:X0-70,by:Y0+8,bd:1,walk:0,grace:0}
 switchMode('field')
 player.grace=36
 const starter=progress.team[0],all=progress.team.length===10
 const order=[1,2,0,3,6,7,4,5,8,9].filter(id=>id!==starter)
 spots=nests.map(([x,y],i)=>({x,y,id:order[i],wild:all||!progress.team.includes(order[i])}))
 if(all)spots.filter(o=>o.id===progress.active).forEach(o=>o.id=starter)
 status('Walk with '+cast[progress.active][0]+'. Move with arrows, WASD or drag toward the yellow markers. T opens your team.')
 el('Field').querySelector('p').textContent=coarse.matches||narrow?'Drag to the rustling grass':'WASD or arrows to move · T for team'
 el('Team').textContent='Team '+progress.team.length+'/10'
}
const seconds=t=>(t/60).toFixed(2)+'s'
function challenge(){
 switchMode('duel')
 const {id,rival:opp,ticks}=duel
 menu(cast[id][0]+' vs '+cast[opp][0]+'. Beat '+seconds(ticks)+'. Your team is safe.','Fight',()=>encounter({id:opp}),'Main game',openTitle)
}
function encounter(o){
 rival=o.id;chosenSpot=o
 switchMode('intro')
 f=duel?bout(duel.id,rival,duel.rank,duel.seed):bout(progress.active,rival,min(9,progress.team.length-1))
 fx=[];shake=0;splash=null
 const theme=f.rank===8?2:f.rank%3
 if(scene!==theme){plate=A.vista(theme);A.target(c);scene=theme}
 status('Wild '+cast[rival][0]+'! J jab, K heavy, L guard, I super. Move with arrows or WASD. Up to jump.')
 superBtn.classList.remove('armed')
 sound('meet')
}
function settle(){
 const win=f.hero.health>0
 found=!duel&&win&&!progress.team.includes(rival)
 if(!duel&&win){
  progress.wins++
  if(found)progress.team.push(rival)
  saveData('V1',progress)
 }
}
function finish(){
 const win=f.hero.health>0
 switchMode('out')
 sound(win?'win':'lose')
 el('Copy').hidden=!win
 el('Copy').textContent='Copy duel'
 el('Copy').title='Copy a challenge link to this fight'
 if(duel){
  menu(win?'Your time '+seconds(f.ticks)+' · Target '+seconds(duel.ticks):'Timed guard can stop even a super.','Rematch',()=>encounter(chosenSpot),'Main game',openTitle)
  return
 }
 menu(win?(found?cast[rival][0]+' joined your team! ':'Victory! ')+progress.team.length+'/10 recruited.':'Time a guard just before a hit to stun your rival.',
  win?'Keep walking':'Rematch',()=>win?leave():encounter(chosenSpot),win?'Team':'Retreat',()=>{leave();if(win)picker()})
}
function leave(){
 player=null;roam()
}
function pause(){
 if(el('Pause').hidden)return
 paused=!paused
 release();silence()
 setLabel(el('Pause'),paused?'play':'pause',paused?'Resume game':'Pause game')
 if(paused){redraw();menu(coarse.matches||narrow?'Move with the stick. Push up to jump.':'Move with WASD or arrows. Up to jump. P to pause.','Resume',pause,'Title',()=>{player=null;openTitle()})}
 else{unlock();el('Menu').hidden=true;pad.hidden=false;status(mode==='field'?'Return to the grass':'Fight resumed. Health '+f.hero.health+'. Rival '+f.cpu.health+'.');canvas.focus({preventScroll:true})}
}
function track(o){return hypot(player.x-o.x,(player.y-o.y)*1.5)}
function steer(){
 return [axis[0]+(key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0),
 axis[1]+(key.s||key.arrowdown?1:0)-(key.w||key.arrowup?1:0)]
}
function walk(){
 const u=player
 let [x,y]=steer()
 if(goTo){
  if(hypot(x,y)>.15)goTo=null
  else{
   x=goTo.x-u.x;y=goTo.y-u.y
   if(hypot(x,y)<6){x=y=0;goTo=null}
  }
 }
 const norm=max(hypot(x,y),1)
 x/=norm;y/=norm
 if(abs(x)>.05)u.dir=sign(x)
 if(x||y)u.back=y<-.25
 const ox=u.x,oy=u.y
 u.x=clamp(ox+x*4.3,140,1770);u.y=clamp(oy+y*4.3,218,1250)
 for(const [tx,ty] of trunks){
  const dx=u.x-tx,dy=(u.y-ty)*1.4,r=hypot(dx,dy)
  if(r<39&&r){u.x=tx+dx/r*39;u.y=ty+dy/r*28}
 }
 u.walk=min(1,hypot(ox-u.x,oy-u.y)/3)
 const dx=u.x-u.bx,dy=u.y-u.by,l=hypot(dx,dy)
 if(abs(dx)>7)u.bd=sign(dx)
 const dist=min(5.4,max(0,l-64)*.17)
 u.bx+=dx/max(1,l)*dist;u.by+=dy/max(1,l)*dist;u.bw=dist/5
 if(u.grace)u.grace--
 const closest=spots.filter(o=>o.wild).sort((a,b)=>track(a)-track(b))[0]
 home=closest
 if(closest&&track(closest)<106&&!u.grace)encounter(closest)
}
const trunks=[[332,626],[1179,305],[642,946],[937,1270],[1403,775],[802,335],[1557,1119],[643,266],[514,1132],[267,898],[862,563],[978,563],[597,563],[1247,563]]
let popup=null
function feedback(){
 for(const ev of f.events){
  const {type,x,y,big,burst,dir}=ev
  sound(type)
  if(type==='super'){splash={...ev,left:54};continue}
  if(type==='jump'||type==='swing'||type==='wind')continue
  if(type==='ko'){settle();switchMode('ko');continue}
  const guard=type==='parry'||type==='block',heavy=big||type==='parry'
  if(!low)shake=heavy?13:6
  if(type==='parry'||type==='break'||ev.count>1||type==='block'){
   popup={x,life:38,label:guard?type.toUpperCase()+'!':type==='break'?'BREAK!':ev.count+' HITS!',color:guard?'#8affff':gold}
  }
  for(let i=0;i<(low?5:burst?62:heavy?30:15);i++){
   const a=i*2.39,v=3+Math.random()*(heavy?22:14)
   fx.push({x:x+dir*25,y:y+108,dx:cos(a)*v,dy:sin(a)*v,life:9+floor(Math.random()*13),col:i%3===0?snow:guard?'#6cfaff':i%3===1?gold:cast[ev.attack??ev.id][1]})
  }
  fx.push({x:x+dir*25,y:y+108,dx:0,dy:0,star:heavy?1.5:1,life:10,col:guard?'#84fbff':gold})
  status('Health '+f.hero.health+'. Rival '+f.cpu.health+'. Power '+round(f.hero.power)+'.')
 }
 f.events.length=0
 superBtn.classList.toggle('armed',f.hero.power>=100)
}
function update(){
 clock+=1/60;age++
 if(mode==='field')walk()
 else if(mode==='intro'&&age>=111)switchMode('fight')
 else if(mode==='fight'||mode==='ko'){
  if(mode==='fight'){
   const cmd={x:clamp(steer()[0],-1,1),guard:key.l,jump:leap}
   if(!f.stop)leap=false
   step(f,cmd);feedback()
  }else if(age>87){finish();return}
  if(popup&&!--popup.life)popup=null
  if(splash&&!--splash.left)splash=null
  shake*=.79
  if(f.stop<4||mode==='ko')for(const a of fx){a.x+=a.dx;a.y+=a.dy;a.dy-=.44;a.dx*=.92;a.life--}
  fx=fx.filter(a=>a.life>0)
 }
 music()
}

// Camera and compositing
function type(label,x,y,size,col=ivory,align='center',w=0,limit=W,plain=false){
 c.font=(plain?'700 ':'italic 700 ')+size+'px '+(plain?'DM':'Cond')+', sans-serif'
 c.textAlign=align;c.textBaseline='middle'
 if(w){c.lineWidth=w;c.strokeStyle=ink;c.strokeText(label,x,y,limit)}
 c.fillStyle=col;c.fillText(label,x,y,limit)
}
function banner(x,y,width,height,color){
 start(x,y);c.transform(1,0,-.135,1,0,0)
 rect(-width/2-4,-height/2-4,width+8,height+10,ink)
 rect(-width/2,-height/2,width,height,color)
 end()
}
function background(t){
 start(W/2,H/2,max(W/1200,H/640))
 c.translate(-600,-320);c.drawImage(plate,0,0);A.breeze(t)
 end()
}
function cover(t){
 background(t)
 if(!narrow)A.cover(t)
 else{
  A.logo(W/2,239,1.75,t)
  for(let j=0;j<2;j++){
   start(j?W-124:124,873,j?-1.83:1.83,1.83,j?-.09:.09)
   fighter(j,t+.23,{wind:.35+.21*sin(t*4+j)});end()
  }
 }
 banner(W/2,narrow?H-77:531,373,51,ink)
 type('THE WILD TEN',W/2,narrow?H-76:532,38,'#c5fa43')
}
function pickScreen(t){
 const [name,a,b,h,,,attack,style,...stats]=cast[selected]
 background(t);rect(0,0,W,H,grad(0,H,'#120f2c44','#15152e32','#141125'))
 const X=narrow?176:324,Y=narrow?466:467,S=narrow?1.18:1.52
 start(X,Y)
 for(let j=0;j<4;j++)e(0,0,171+j*9,26+j*4,j===0?b:null,3,j%2?h:ink)
 e(0,-4,129,24,'#14112599')
 start(0,-6,S);fighter(selected,t);end();end()
 const l=narrow?351:630,dw=narrow?373:455
 banner(W*.5,57,482,62,ink)
 type(progress.team.length?'YOUR TEAM':'PICK YOUR PARTNER',W*.5,56,48,'#cbfd49')
 start(l,117)
 type(name.toUpperCase(),0,51,narrow?78:89,h,'left',13,dw)
 type(style.toUpperCase()+'  /  '+attack.toUpperCase(),0,120,37,ivory,'left',8,dw)
 for(let j=0;j<3;j++){
  const y=188+j*55
  type(['POWER','SPEED','REACH'][j],0,y,35,snow,'left',7)
  for(let i=0;i<5;i++)banner(148+i*(narrow?44:52),y,narrow?35:43,21,stats[j]>i?j===0?gold:h:'#373054')
 }
 end()
}
function camera(){
 const s=narrow?1.32:1.27
 return [s,clamp(player.x-W/2/s,0,world.width-W/s),clamp(player.y-H*.56/s,0,world.height-H/s)]
}
function field(t){
 const [s,x,y]=camera(),u=player
 start(0,0,s);c.translate(-x,-y);c.drawImage(world,0,0)
 const layers=[]
 for(const o of spots){
  if(abs(o.x-u.x)>790||abs(o.y-u.y)>590)continue
  for(let j=-3;j<=3;j++){
   const Y=o.y+j*23
   layers.push([Y,()=>A.grassRow(o.x,Y,t+(o.wild?sin(5*t)*.7:0),j,u.x,u.y)])
  }
 }
 layers.push([u.by,()=>{
  e(u.bx,u.by,38,10,'#13294569')
  start(u.bx,u.by,u.bd*.398,.398)
  fighter(progress.active,t,{walk:u.bw||0});end()
 }],[u.y,()=>{
  e(u.x,u.y,31,10,'#13294569')
  start(u.x,u.y,u.dir*.86,.86);A.scout(t,u.walk,u.back);end()
 }])
 layers.sort((a,b)=>a[0]-b[0])
 for(const [,draw] of layers)draw()
 for(const o of spots){
  if(!o.wild)continue
  const alert=track(o)<194
  start(o.x,o.y-48+sin(t*5+o.id)*6)
  if(alert){
   start(0,49,.25);fighter(o.id,t);end()
  }
  start(0,alert?-40:0)
  p('M-23-1Q-27-37 0-37Q27-37 23-1L0 20Z',alert?pink:gold,4)
  type(alert?'!':'?',0,-11,36,ink)
  end()
  for(let n=0;n<4;n++)gleam(sin(n*8)*53,cos(n*33+t)*27,6+3*sin(n*4+t*6))
  end()
 }
 end()
 for(let i=0;i<22;i++){
  const k=i*2.331
  e((k*371+t*62)%W,(k*126+sin(t*2+k)*35+H)%H,9,3,i%2?'#dcff8c':'#fff4a6',0,ink,sin(t+k))
 }
 banner(155,51,246,55,ink);type('RUMBLE VALE',155,52,38,ivory)
 // North-up map and player position
 const X=W-120
 rect(X-82,23,182,134,ink);rect(X-77,28,172,124,'#255653')
 for(const o of spots)e(X-77+o.x*.09,28+o.y*.09,6,6,o.wild?gold:'#439683',2)
 e(X-77+u.x*.09,28+u.y*.09,9,9,pink,3,snow)
 if(home&&abs(home.x-u.x)+abs(home.y-u.y)>260){
  const a=Math.atan2(home.y-u.y,home.x-u.x)
  start((u.x-x)*s+cos(a)*134,(u.y-y)*s-23+sin(a)*120,1,1,a)
  p('M17 0L-8-16 -4 0 -8 16Z',gold,5);end()
 }
 if(age<285){
  banner(W/2,H-55,narrow?548:578,58,ink)
  type(progress.team.length===10?'CHAMPION TOUR  /  FIND A REMATCH':'FIND A RIVAL IN THE TALL GRASS',W/2,H-53,39,gold)
 }
}
function showHUD(t){
 for(let j=0;j<2;j++){
  const u=j?f.cpu:f.hero,[name,a,b,h]=cast[u.id]
  const span=W*.5-(narrow?100:118),X=j?W-24:24
  start(X,0,j?-1:1,1)
  c.transform(1,0,-.12,1,0,0)
  rect(8,67,span+16,49,ink);rect(13,72,span+6,39,'#392447')
  rect(16,76,span*u.red/100,31,pink)
  rect(16,76,span*u.health/100,31,grad(76,31,'#ffffa9','#b8f443','#5ac74b'))
  for(let n=1;n<10;n++)rect(16+n*span/10,76,2,31,'#1b143335')
  rect(13,112,span*.74,24,ink)
  rect(17,117,(span*.74-8)*u.power/100,13,u.power>=100?gold:'#57f3ff')
  end()
  type(name.toUpperCase(),X+(j?-5:5),39,narrow?43:48,snow,j?'right':'left',9,span)
  if(u.health&&u.power>=100)type('SUPER!',X+(j?-4:4),163,37,gold,j?'right':'left',8)
  if(u.buff)type('SLOW',X+(j?-4:4),198,30,'#aceeff',j?'right':'left',6)
 }
 banner(W/2,80,110,72,ink)
 type('VS',W/2,80,60,gold)
}
function fighterLayer(u,t,ko){
 const a=u.action,pose=stance(u)
 const drop=ko?min(1,age/38):0,z=!u.health?drop:0
 const follow=1-(1-drop)**3
 const Y=-(1-drop)*u.y-112*sin(z*PI)-92*z
 const X=u.x*(1-follow)-u.dir*follow*(u.health?159:118)
 start(X,0,u.dir,1)
 e(-77*z,0,111-u.y*.34,18,'#2813365a');e(-106*z,0,77,10,'#210f2a69')
 start(0,Y+z*9,1,1,-z*PI*.483)
 if(ko&&u.health){pose.cheer=clamp((age-8)/21,0,1);pose.strike*=1-follow;pose.kick*=1-follow;pose.fly=0}
 const flash=u.blink&&u.blink%3!==0&&!ko
 if(flash)c.globalAlpha=.69
 if(a?.superMove&&!ko){
  if(!low)rush(u.id,t,a.frame/23)
  for(let j=1;j<6;j++){
   const i=(j*.24+t*4)%1
   e(18-145*i,-98+sin(i*7)*49,227*i,54*i,cast[u.id][3]+'6f')
   line(-257*i,-84*j/3,2,-84*j/3,4,ivory)
  }
 }
 if(a&&(pose.kick>.35||pose.strike>.35)&&!ko){
  const X=pose.kick?126:100
  start(X,-96,1,1,-pose.upper*.53)
  p('M-100-79Q145-47 92 44Q99-35-100-79',a.superMove?snow:cast[u.id][3])
  p('M-95-60Q79-44 108 3Q73-33-95-60',ivory);end()
 }
 fighter(u.id,u.stun?t*.18:t,pose)
 if(u.guard){
  e(65,-102,29,88,'#71edff55',4,u.guard<9?snow:'#6de9ff')
  p('M62-164Q104-95 65-37Q89-104 62-164',snow)
 }
 end();end()
}
// A two-beat special: an inked portrait cuts in, then the elemental trail
// follows the attacker's fist. Both are driven by the combat clock.
function signature(t){
 const {id,left,enemy}=splash,[,a,b,h,,z,name]=cast[id]
 const sign=enemy?-1:1,progress=clamp((54-left)/18,0,1)
 const Y=H*(narrow?.308:.315)
 if(left>32&&!low){
  const dy=120*min(1,(54-left)/5,(left-32)/5)
  start(W*.5,Y,sign,1,-.06*sign)
  c.beginPath();c.rect(-W,-dy,W*2,dy*2);c.clip()
  rect(-W,-dy,2*W,2*dy,grad(-dy,2*dy,b,a,b))
  for(let i=0;i<54;i++){
   rect(((i*313+progress*366)%(W*1.8))-W*.98,cos(i*561)*dy,140+sin(i*224)*129,1+i%6,i%2?h:ink)
  }
  start(-W*.28+progress*69,378,2.6)
  fighter(id,.38,{wind:.58});end()
  rect(-W,dy-6,W*2,6,ivory);rect(-W,-dy,W*2,6,ivory)
  start(W*.193,0,sign,1)
  type(name.toUpperCase(),0,0,86,snow,'center',17,W*.52)
  end();end()
 }else if(left>10){
  const k=min(1,left/20)
  start(W*.5,Y,1,1,-.026)
  c.globalAlpha=k
  type(name.toUpperCase(),0,0,59,h,'center',11,W*.73);end()
 }
}
function rush(id,t,m){
 const [,a,b,h,,z]=cast[id]
 start(37,-111,1,1,-.12)
 for(let j=0;j<9;j++){
  const n=(m+j/9)%1,xx=106-337*n,yy=sin(j*2.4+t*14)*(38+43*n)
  start(xx,yy,1-n*.77)
  c.globalAlpha=(1-n)*.93
  const color=j%2?z:h
  switch(id){
   case 0:case 9:
    p('M42 0Q29-28-30-17L-16-9 -87-6 -51 4 -122 15 -15 12Q29 29 42 0',id?pink:'#ff7b19',2)
    p('M35 0L19-9 -16-5 0-2 -66 7 22 7Z',gold);break
   case 1:
    p('M31 8Q28-43-28-14Q-7-19 2-7L-80 7Z',h,3,b);e(15,-20,6,4,snow);break
   case 2:e(0,0,23,21,'#ecfc7655',4,z);e(6,-11,6,3,snow);break
   case 3:start(0,0,1,1,-n*.76);p('M32 0Q0-29-35 0Q4 23 32 0',h,3,b);line(-50,1,14,-2,2,b);end();break
   case 4:e(0,0,21,21,h);e(-7,-9,17,17,b);gleam(20,2,8);break
   case 5:p('M-20-17L14-23 31 6 -14 20Z',a,4,z);p('M-20-17L14-23 5-12',h);break
   case 6:e(0,0,22,22,pink,4);e(3,-7,8,8,ivory);e(-9,10,5,5,ivory);break
   case 7:p('M41 0L-58-14 -39-3 -122 1 -50 12Z',ink);p('M31 0L-23-7 -63 1Z',color);break
   case 8:p('M57-4L-32-12 -9 0 -107-3 -6 15 -18 6Z',gold,3,b);break
  }
  end()
 }
 end()
}

function arena(t){
 const gap=f.cpu.x-f.hero.x
 const away=mode==='ko'?1-(1-min(1,age/38))**3:0
 const zoom=min(narrow?1.54:1.47,W/(gap+(narrow?212:314)),H*.697/(242+max(f.hero.y,f.cpu.y)))*(1-away)+(narrow?.99:1.34)*away
 const base=H*(narrow?.779:.812),xCenter=clamp((f.hero.x+f.cpu.x)/2,-502+W/(2*zoom),502-W/(2*zoom))
 const focus=zoom*1004<W?0:xCenter*(1-away)
 const dx=shake*sin(age*31),dy=shake*cos(age*24)
 start(dx,dy)
 const magnify=max((base+10)/514,(W+60)/1200)
 start(W*.5-600*magnify-clamp(focus*.21,-(1200*magnify-W)/2,(1200*magnify-W)/2),base-516*magnify,magnify)
 c.drawImage(plate,0,0);A.breeze(t)
 end()
 if(splash&&splash.left>15){
  rect(-15,-15,W+30,H+30,'#1e114aaf')
  for(let i=0;i<32;i++)rect(sin(i*127+age*.2)*W,cos(i*432)*H,W*.68,2+i%6,cast[splash.id][3]+'85')
 }
 start(W/2-focus*zoom,base,zoom)
 const layers=f.hero.action?[f.cpu,f.hero]:[f.hero,f.cpu]
 for(const u of layers)fighterLayer(u,t,mode==='ko')
 for(const a of fx){
  c.globalAlpha=min(1,a.life/5)
  start(a.x,-a.y)
  if(a.star){
   const r=a.star*(16-a.life)*4
   e(0,0,r,r,null,5,snow)
   for(let i=0;i<11;i++){
    c.rotate(PI*2/11)
    p('M-12 0L0 -'+r*(i%2?1.6:1)+' 14 0Z',a.col)
   }
   gleam(0,0,r*.9)
  }else line(0,0,-a.dx*1.7,a.dy*1.7,6,a.col)
  end()
 }
 c.globalAlpha=1;end();end()
 showHUD(t)
 if(popup&&mode==='fight'){
  const pos=W/2+(popup.x-focus)*zoom
  type(popup.label,clamp(pos,130,W-130),H*.32+popup.life*.7,52,popup.color,'center',10,260)
 }
 if(splash&&mode==='fight')signature(t)
 const hint=(coarse.matches||narrow)?'JAB ×3 FOR A COMBO   /   HOLD GUARD TO BLOCK':'J ×3  COMBO     K  HEAVY     L  GUARD     I  SUPER     ↑  JUMP'
 if(mode==='intro'){
  if(age<12&&!low&&!paused){
   for(let j=0;j<13;j++){
    const d=max(0,W*(1-age/12)+sin(j*8)*40)
    rect(j%2?W-d:0,H*j/13,d,H/13+2,ink)
   }
  }
  if(age<76){
   banner(W/2,H*.56,W*.73,85,ink)
   type('WILD '+cast[rival][0].toUpperCase()+'!',W/2,H*.56,72,ivory,'center',0,W*.67)
  }else type('FIGHT!',W/2,H*.51,146,gold,'center',18)
 }else if(mode==='ko'&&age>6){
  type('K.O.!',W/2,H*.355,150+min(30,age*3),gold,'center',20)
 }
 if(mode!=='ko'){
  rect(0,H-54,W,54,'#121125db')
  type(f.hero.power===100?'SUPER READY  /  '+cast[f.hero.id][6].toUpperCase():hint,W/2,H-27,narrow?32:31,f.hero.power===100?gold:snow,'center',0,W*.95)
 }
}
function results(t){
 const won=f.hero.health>0,champ=won&&found&&progress.team.length===10
 background(t)
 rect(0,0,W,H,'#1a103875')
 for(let i=0;i<2;i++){
  const x=W*(i?.72:.28),id=i?rival:f.hero.id,s=narrow?1.22:1.43
  start(x,H*.82,i?-s:s,s)
  e(0,0,106,17,'#160f36aa')
  fighter(id,t,{cheer:won||i?1:0,hit:won||i?0:.6});end()
 }
 if(won)for(let i=0;i<64;i++){
  start((i*217+sin(t*6+i)*15)%W,(i*173+t*131)%H,1,1,t*5+i)
  rect(0,0,8,14,[gold,snow,pink,'#85fddd'][i%4]);end()
 }
 banner(W/2,H*.155,W*.86,115,ink)
 type(duel&&won?(f.ticks<duel.ticks?'TIME BEATEN!':'TRY FOR FASTER!'):champ?'VALE CHAMPION!':won?found?cast[rival][0].toUpperCase()+' JOINS!':'YOU WIN!':'KNOCKED OUT!',W/2,H*.15,85,won?gold:pink,'center',0,W*.8)
 type((f.hero.health===100?'PERFECT  /  ':'')+seconds(f.ticks).toUpperCase()+'   /   BEST COMBO  '+f.record+(duel?'':'   /   '+progress.wins+(progress.wins===1?' WIN':' WINS')),W/2,H*.919,41,snow,'center',9,W*.91)
}
function redraw(){
 const time=low?0.31:clock
 A.target(c)
 rect(0,0,W,H,ink)
 if(mode==='duel'){
  background(time)
  rect(0,0,W,H,'#15103669')
  for(let j=0;j<2;j++){
   const s=narrow?1.27:1.52
   start(W*(j?.74:.26),H*.823,j?-s:s,s)
   e(0,0,110,16,'#28133668')
   fighter(j?duel.rival:duel.id,clock);end()
  }
  banner(W/2,H*.144,W*.71,100,ink)
  type('BEAT  '+seconds(duel.ticks).toUpperCase(),W/2,H*.14,80,gold)
  type('VS',W/2,H*.56,85,gold,'center',11)
  type('RIVAL CHALLENGE',W/2,H*.923,46,ivory,'center',9)
 }
 else if(mode==='title')cover(time)
 else if(mode==='pick')pickScreen(time)
 else if(mode==='field')field(time)
 else if(mode==='out')results(time)
 else if(mode!=='off')arena(clock)
 if(paused){
  rect(0,0,W,H,'#141229dd')
  type('PAUSED',W/2,H*.28,88,gold)
  const help=mode==='field'?['Drag or tap to walk into tall grass.','Look for yellow markers.','Win a fight to recruit a rival.']:
   [coarse.matches||narrow?'Drag the stick up to jump.':'Move with arrows or WASD. Up to jump.','Jab ×3 for a combo. Heavy breaks guard.','Tap guard just before impact to parry.','Use Super when the blue meter fills.']
  help.forEach((msg,j)=>type(msg,W/2,H*.45+j*52,32,ivory,'center',0,W*.9,true))
 }
}

// Original chip score and short foley, using the game clock.
let ac,bus,beat=0,metronome=0
function silence(){if(bus){bus.disconnect();bus=null}metronome=0}
function unlock(){
 if(muted)return
 try{
  ac=window.empAudio.context()
  if(!bus){bus=ac.createGain();bus.gain.value=.32;bus.connect(ac.destination)}
 }catch{muted=true;soundLabel()}
}
function note(freq,end,len,vol=.2,kind='triangle',delay=0){
 if(!bus||muted||document.hidden)return
 const osc=ac.createOscillator(),g=ac.createGain(),time=ac.currentTime+delay
 osc.type=kind;osc.frequency.setValueAtTime(freq,time);osc.frequency.exponentialRampToValueAtTime(end,time+len)
 g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(vol,time+.005);g.gain.exponentialRampToValueAtTime(.0001,time+len)
 osc.connect(g).connect(bus);osc.start(time);osc.stop(time+len+.02)
}
function sound(ev){
 if(ev==='hit'||ev==='break'||ev==='ko'){
  note(160,34,.24,.78,'sine');note(343,45,.1,.36,'sawtooth')
  note(1000,125,.042,.27,'square');if(ev==='ko')note(104,25,.83,.36,'square',.16)
 }else if(ev==='parry'||ev==='block'){note(1554,610,.17,.19,'square');note(2370,1130,.26)}
 else if(ev==='super'){note(90,850,.35,.29,'sawtooth');note(440,100,.51,.31,'square',.24)}
 else if(ev==='win'||ev==='lose'||ev==='meet'){
  const melody=ev==='meet'?[440,659,880]:ev==='win'?[392,523,659,784,1046,988,1046]:[220,196,164,130]
  melody.forEach((n,i)=>note(n,n,.33,.24,'square',i*.097))
 }else if(ev==='swing'||ev==='wind')note(ev==='wind'?164:370,55,.14,.13,'sawtooth')
 else note(250,620,.11,.29)
}
function music(){
 if(!bus||muted||!['field','fight'].includes(mode)||metronome-->0)return
 const duel=mode==='fight',chord=[0,-5,-3,-7][floor(beat/8)%4],i=beat%8
 const base=110*2**(chord/12)
 if(i%2===0||duel)note(base,base,.19,.19)
 const melody=[12,19,24,27,26,19,24,14,12,19,24,26,31,27,26,19]
 if(i!==3&&i!==6){const n=base*2**(melody[beat%16]/12);note(n,n,.25,duel?.061:.13,duel?'square':'triangle')}
 if(duel&&i%2===0)note(127,30,.105,.33,'sine')
 if(duel&&i%4===2)note(2134,195,.06,.054,'sawtooth')
 beat++;metronome=duel?6:11
}
function soundLabel(){setLabel(el('Sound'),muted?'quiet':'sound',muted?'Turn on sound':'Mute sound')}
function release(){
 for(const k in key)delete key[k]
 for(const b of pad.querySelectorAll('.held'))b.classList.remove('held')
 resetStick();leap=false;goTo=null
}
function trigger(k){
 if(paused||mode!=='fight')return
 if(k==='w'||k==='arrowup')leap=true
 for(const act in padKeys)if(k===padKeys[act])request(f.hero,act)
}
function down(ev){
 if(mode==='off'||ev.metaKey||ev.altKey||ev.ctrlKey)return
 const k=ev.key.toLowerCase()
 if(!ev.repeat&&k==='p'){pause();return}
 if(paused)return
 if(mode==='field'&&k==='t'&&!ev.repeat){picker();return}
 if(mode==='pick'&&['arrowright','arrowleft','arrowup','arrowdown'].includes(k)){
  ev.preventDefault();select((10+selected+({arrowright:1,arrowleft:-1,arrowup:-5,arrowdown:5})[k])%10);return
 }
 if(!['field','intro','fight'].includes(mode)||!['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s','j','k','l','i'].includes(k))return
 ev.preventDefault()
 if(ev.repeat)return
 unlock();key[k]=true;trigger(k)
}
function up(ev){delete key[ev.key.toLowerCase()]}
function resetStick(){stickID=null;axis=[0,0];stick.firstElementChild.style.transform=''}
function drag(ev){
 if(ev.pointerId!==stickID)return
 const b=stick.getBoundingClientRect(),x=ev.clientX-b.left-b.width/2,y=ev.clientY-b.top-b.height/2
 const mag=max(hypot(x,y),b.width*.24)
 const ax=x/mag,ay=y/mag
 if(ay<-.54&&axis[1]>=-.54)trigger('w')
 axis=[abs(ax)<.13?0:ax,abs(ay)<.13?0:ay]
 stick.firstElementChild.style.transform='translate('+ax*46+'%,'+ay*46+'%)'
}
stick.onpointerdown=ev=>{
 ev.preventDefault();unlock()
 if(stickID!=null)return
 stickID=ev.pointerId;stick.setPointerCapture(stickID);drag(ev)
}
stick.onpointermove=drag
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=ev=>{if(ev.pointerId===stickID)resetStick()}
function point(ev){
 const [s,x,y]=camera(),r=canvas.getBoundingClientRect()
 goTo={x:x+(ev.clientX-r.left)*W/r.width/s,y:y+(ev.clientY-r.top)*H/r.height/s}
}
canvas.onpointerdown=ev=>{
 if(paused||mode!=='field')return
 unlock();canvas.setPointerCapture(ev.pointerId);point(ev)
}
canvas.onpointermove=ev=>{if(!paused&&mode==='field'&&canvas.hasPointerCapture(ev.pointerId))point(ev)}
canvas.onpointercancel=()=>goTo=null
for(const btn of pad.querySelectorAll('[data-k]')){
 const k=padKeys[btn.dataset.k]
 let pointer
 btn.onpointerdown=ev=>{
  ev.preventDefault();unlock();pointer=ev.pointerId;btn.setPointerCapture(pointer)
  key[k]=true;trigger(k);btn.classList.add('held')
 }
 btn.onpointerup=btn.onlostpointercapture=btn.onpointercancel=ev=>{
  if(ev.pointerId!==pointer)return
  pointer=null;btn.classList.remove('held');key[k]=false
 }
 btn.onclick=ev=>{if(!ev.detail)trigger(k)}
}
el('Copy').onclick=async()=>{
 if(mode!=='out'||!f.hero.health)return
 const url=new URL('/',location.href)
 url.searchParams.set('duel',duelCode(f))
 url.hash='grass-kickers'
 try{
  await navigator.clipboard.writeText(url.href)
  el('Copy').textContent='Copied!'
  status('Challenge link copied')
 }catch{window.prompt('Copy the duel link',url.href)}
}
el('Go').onclick=()=>{unlock();sound('menu');menuAction?.()}
el('Alt').onclick=()=>{unlock();otherAction?.()}
el('Team').onclick=picker
el('Pause').onclick=()=>{unlock();pause()}
window.empAudio?.subscribe(on=>{
 if(mode==='off')return
 muted=!on;soundLabel()
 if(muted)silence();else if(!document.hidden)unlock()
})
el('Sound').onclick=()=>{
 window.empAudio.set(muted)
 if(!muted)sound('menu')
}
function hide(){
 if(mode==='off')return
 release();silence()
 if(!paused&&['fight','intro','field'].includes(mode))pause()
}
function size(){
 if(mode==='off')return
 narrow=matchMedia('(max-width:760px) and (orientation:portrait)').matches
 W=narrow?770:1200;H=narrow?850:640
 canvas.width=W;canvas.height=H
 redraw()
}
function frame(time){
 if(mode==='off')return
 const dt=last?min(83,time-last):0;last=time
 if(!paused&&!document.hidden){
  lag+=dt
  const paint=lag>=1000/60
  while(lag>=1000/60){update();lag-=1000/60}
  if(paint)redraw()
 }
 raf=requestAnimationFrame(frame)
}
function launch(reduce){
 low=reduce;progress=loadProgress(read('V1'));muted=!window.empAudio?.enabled
 soundLabel()
 scene=0;plate=A.vista(0);A.target(c)
 duel=parseDuel(new URLSearchParams(location.search).get('duel'))
 if(duel)challenge();else openTitle()
 size()
 document.addEventListener('keydown',down);document.addEventListener('keyup',up)
 window.addEventListener('blur',hide);window.addEventListener('resize',size)
 document.addEventListener('visibilitychange',visibility)
 last=lag=clock=beat=0
 raf=requestAnimationFrame(frame)
}
function visibility(){if(document.hidden)hide()}
function destroy(){
 mode='off';cancelAnimationFrame(raf);release();silence()
 document.removeEventListener('keydown',down);document.removeEventListener('keyup',up)
 window.removeEventListener('blur',hide);window.removeEventListener('resize',size)
 document.removeEventListener('visibilitychange',visibility)
 world=plate=player=f=home=null;fx=[];el('Faces').replaceChildren()
 canvas.width=canvas.height=1
}
return {launch,destroy}
})()
