// Grass Kickers • hand-inked character rigs and backgrounds
const kickArt=(()=>{
'use strict'
const ink='#17152d',ivory='#fff5d1',snow='#fffef2',dark='#241c39',gold='#ffd544',pink='#ff3652'
let c
const {sin,cos,abs,min,max,floor,PI}=Math
function target(ctx){c=ctx;c.lineJoin=c.lineCap='round'}
function start(x=0,y=0,sx=1,sy=sx,a=0){c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(sx,sy)}
function end(){c.restore()}
function finish(shape,f,w,s=ink){
 if(f){c.fillStyle=f;c.fill(shape)}
 if(w){c.strokeStyle=s;c.lineWidth=w;c.stroke(shape)}
}
function p(d,f,w=0,s){finish(new Path2D(d),f,w,s)}
function e(x,y,a,b,f,w=0,s=ink,r=0){
 c.beginPath();c.ellipse(x,y,a,b,r,0,PI*2)
 if(f){c.fillStyle=f;c.fill()}
 if(w){c.lineWidth=w;c.strokeStyle=s;c.stroke()}
}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function line(x,y,X,Y,w,s){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=s;c.stroke()}
function grad(y,h,...colors){
 const g=c.createLinearGradient(0,y,0,y+h)
 colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g
}
function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function paper(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;target(cv.getContext('2d'));return cv
}
// name, coat, shadow, light, gloves, trim, attack, style, power, speed, reach
const cast=[
 ['Hotpaw','#ff8227','#b33032','#ffda54','#e92e43','#ffdd6b','Sun flurry','Boxer',4,4,3],
 ['Riptusk','#3595ec','#294499','#75f3ff','#2960ae','#85fff9','Tidal crash','Bruiser',5,2,4],
 ['Hopscotch','#9fdd34','#138068','#ecff65','#187d6c','#ff4986','Tongue twister','Acrobat',2,5,4],
 ['Thornjack','#41cc87','#0a685e','#beff68','#129b79','#ffc143','Briar blitz','Counter',3,5,3],
 ['Gloomoth','#bb6ff5','#6735a7','#ffbdea','#453177','#ff7eb1','Moon dance','Trickster',3,4,4],
 ['Magmutt','#514662','#252038','#9b90aa','#403350','#ff7137','Fault line','Tank',5,1,5],
 ['Morello','#f84a5a','#922352','#ff9163','#e93157','#fbe58c','Spore storm','Brawler',5,3,3],
 ['Kuroak','#373964','#171634','#7474bc','#1f2150','#ffc539','Nightfall','Duelist',3,5,3],
 ['Dynastorm','#19bcbd','#194683','#62fcdb','#2355a4','#ffdc2e','Thunderclap','Charger',4,3,4],
 ['Pyroclast','#e6425a','#7d2456','#ff9968','#5d2454','#ffbc33','Skyburn','Dragon',4,4,4]
]
function gleam(x,y,r,col=snow){
 start(x,y,r/10);p('M-10 0Q-1-1 0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0',col);end()
}
function trail(id,t,body){
 const [,a,b,h,,z]=cast[id]
 start(-24,-77+body,1,1,sin(t*3)*.13)
 if(id===4||id===9){
  for(let j=0;j<2;j++){
   start(0,0,j?.84:1,j?.83:1,j?-.49:.2+sin(5*t)*.12)
   if(id===4){
    p('M0 0Q-138-14-102-119Q-42-127 0 0',b,6)
    p('M-12-14Q-105-45-94-105Q-51-107-12-14',z,3)
    e(-73,-81,13,22,ink,0,ink,-.48);e(-70,-87,6,11,h)
    p('M-98-85L-60-30 -83-46 -96-68',h)
   }else{
    p('M0 0Q-34-108-120-106Q-81-67-114-29Q-60-56-67-14Q-54-35 0 0',b,6)
    p('M-11-12Q-64-92-103-98Q-77-61-102-41Q-73-55-64-42L-81-76 -42-23',z,2)
   }
   end()
  }
 }else if(id===1){
  p('M-4-3Q-53 15-83-41L-80-22 -115-56Q-114-17-93 4Q-111 16-110 39L-71 15Q-34 40 5 15',a,5)
  p('M-11 10Q-57 28-84-1L-103 27 -71 11Q-32 36 0 14',b)
 }else if(id===0||id===7||id===2){
  const d='M-1 10Q-100 41-91-34Q-84-73-113-61'
  if(id===0){
   p(d,null,23);p(d,null,13,a)
   p('M-57 7l-5 17M-87-13l-15 4M-84-41l-14-6',null,8)
   e(-111,-61,12,10,ink);e(-116,-64,4,2,'#7f5471')
  }else{
   start(-1,-46,1,1,sin(t*6)*.09)
   p('M0 0Q-62 2-91-30L-83-18 -142-29Q-111-4-76 3L-98 8Q-59 28 0 16',id===7?pink:z,5)
   p('M-122-22L-84-9 -49 0 -76-1',ivory)
   end()
  }
 }else if(id===8){
  e(-12,-31,45,48,b,6);p('M-51-26Q-39-73 0-69L-21-22Z',a,3)
 }else if(id===3)e(-31,-3,22,23,ivory,5)
 else if(id===5){
  for(let j=0;j<3;j++){
   start(-21+j*8,14-j*26,1,1,j*.35)
   p('M7-12L-52-21 -29 13 4 15Z',b,5);p('M-44-16L-20 3 3-5',z)
   end()
  }
 }else{
  e(-34,3,19,18,ivory,5)
 }
 end()
}
function face(id,t,blink,mad){
 const [,a,b,h,g,z]=cast[id],soft=id===6||id===4
 function ear(x,y,s,tilt){
  start(x,y,s,1,tilt)
  if(id===0||id===6){
   e(0,-3,21,23,ink,3);e(0,-2,14,15,id===6?a:ivory);e(0,4,11,12,b)
  }else if(id===3){
   p('M-12 3Q-35-47 1-84L6-57 19-73Q26-34 8 1Z',a,5)
   p('M-5 0Q-14-31 0-52L4-41 12-50Q12-18 3-4',b)
   p('M-16-27L-23-44 -14-39 -9-57',h,2)
  }else if(id===4){
   p('M0 0Q13-68-29-58Q-44-45-28-36Q-19-43-2-10',g,5);e(-29,-54,7,9,z)
  }else if(id===9||id===5){
   p('M-10 12Q-14-17-36-47Q-1-40 17 5Z',id===9?gold:g,5)
   p('M-24-38L5 3 -5 2',id===9?pink:z)
  }
  end()
 }
 const wobble=sin(t*5)*.08
 ear(21,-21,-1,.18-wobble);ear(-34,-18,1,-.37+wobble)
 if(id===1){
  p('M-44 6Q-61-25-93-22Q-47-55-5-28L-23-69Q22-58 30-22',a,5)
  p('M-34-31L-67-32 -38-37 -13-25M-16-60Q6-51 21-28L4-31',h)
 }
 if(id===7||id===9||id===0){
  p(id===7?'M-33 17L-81 4 -57-5 -93-25 -39-23 -66-47 -24-40 -44-62Q7-60 29-21':'M-30 19L-62 1 -45-8 -62-26 -26-19 -35-40 -7-31 -15-53Q12-45 24-21',a,5)
  p('M-46-14L-20-8 -34-1 -22-2 -15 20 -47 5 -33-3',b)
 }
 if(id===2){
  e(-25,-21,28,27,a,5);e(27,-21,23,24,a,5)
  e(-24,-28,23,13,h);e(28,-28,17,11,h)
 }
 const head=id===2?'M-43-14Q-17-34 32-18Q76 9 39 30Q-17 52-48 19Q-56 6-43-14Z':
 'M-43 15Q-54-16-28-28Q1-44 32-25Q46-13 43 4L50 12Q42 33 10 37Q-24 41-43 15Z'
 p(head,a,5)
 p('M-39-14Q-38-1-21 15L-30 13Q-12 32 24 30Q-8 47-39 16L-43 3Z',b)
 p('M-32-23Q-9-41 28-25L5-26 -4-21 -8-24 -31-16',h)
 if(id===0||id===3||id===6){
  p('M-17 4L-51-6 -44 12 -58 12Q-28 39 12 32L35 23 4 9',ivory,3)
  p('M-38 13L-26 23 -31 20 -14 29 -38 22 -47 16',b)
  if(!id)p('M-41-13L-21-5 -36-4M-45 4L-22 10 -40 13M-27-27L-8-18 -17-32M-6-33L8-19 11-34M17-31L24-20 27-28',ink)
  if(id===3){e(-29,-10,6,8,b);e(-36,-18,3,4,b)}
 }
 if(id===5||id===8){
  p('M-43-11L-30-30 4-38 33-27 43-6 12 13 -14 25 -41 11Z',g,4)
  p('M-32-27L3-35 29-25 -1-22 -11-13 -33-17',h)
  p('M-38-10L-26 16 18 21 37 10 42-9 15-1',ink)
  if(id===8){
   p('M1-15Q12-31 4-62L25-51 48-78 47-51 82-57Q60-22 33-22L22-4Z',a,5)
   p('M20-16L17-41 27-34 40-57 38-37 68-49 43-32 31-30',h)
  }else{
   p('M19-7L38-27 45-59Q62-38 48 3Z',ivory,5);p('M48-44L48-10 36-6',z)
   p('M-41-9L-18 8 -37 1 -24 18',z)
  }
 }
 if(id===4){
  p('M-44-8Q-15-27 13-8Q32-29 42-12L32 17 3 33 -25 24Z',g,3)
  gleam(11,-18,8,gold)
 }
 if(id===1||id===2||id===9){
  p('M-28 10Q-3 11 35-1L57 7Q48 30 21 35Q-16 41-28 10',ivory,3)
  if(id!==2){p('M-38-4l11 16 -1-16 -6-5 2 14M-32-10l14 19 -5-14',ink);e(42,5,4,2,ink)}
 }
 // brow, sclera, iris and catchlight
 for(let j=1;j>=0;j--){
  start(j?35:-4,id===2?-15:id===5?2:-4,j?-.54:1,id===2?1.25:1)
  if(blink)p('M-16 1L9 7 -11 10',null,4)
  else{
   const visor=[5,7,8,4].includes(id)
   p('M-15-9Q-6-8 13 3Q7 16-5 12Q-15 10-15-9Z',visor?z:snow,3)
   e(3,5,visor?3:5,visor?5:7,visor?b:b,1);e(5,5,2.6,5,ink);e(1,3,2.3,2.3,snow);if(visor)p('M-12-5L9 4 -6 4',z)
   p('M-23-16Q-12-15 15 5L10 6Q0-1-13-6L-16-4Z',ink)
  }end()
 }
 if([0,3,6].includes(id)){
  e(22,18,14,10,ivory,2);e(7,18,15,10,ivory,2)
  p('M6 10Q15 6 24 11L15 19Z',ink,2);e(14,11,4,1.6,'#be7c6c')
  for(let n=0;n<3;n++)e(-3+5*n,16+4*(n%2),1.4,1.4,b)
 }
 if(id===7){
  p('M8 7Q37-5 60 21L20 34 0 19Z',z,4);p('M4 18L58 21 20 31', '#ef6a21',2);e(27,10,4,2,ink)
 }else if(mad){
  p('M-5 16Q16 21 39 13Q36 39 13 31Z',ink,2)
  p('M2 18L15 20 11 28M28 18L36 16 31 24',snow);e(20,28,6,3,pink)
 }else if(id===1||id===9||id===5){
  p('M-15 10Q6 19 48 10L41 21Q15 34-15 10Z',snow,3)
  p('M-4 16l10 8 4-9 10 9 7-10 8 8 5-10',null,2.3)
 }else p('M-5 19Q10 29 28 19L14 29Z',ink)
 if(id===6){
  p('M-57-11Q-51-57-11-62Q34-66 55-17Q16-9-11-16L-33-10Z',a,5)
  p('M-51-19Q-27-55 33-38Q-21-90-51-19',h)
  e(-26,-40,13,9,ivory);e(18,-44,10,7,snow);e(3,-26,6,5,ivory)
  p('M-55-9L-31-17 53-17Q21-8-55-9',b,3)
 }
 if(id===3){start(-27,-26,.95);for(let j=0;j<5;j++){c.rotate(PI*.4);e(0,-10,7,11,pink,2)}e(0,0,6,6,gold,2);end()}
}
function fist(id,x,y,s,a0){
 const [,a,b,h,g,z]=cast[id]
 start(x,y,s,s,a0)
 p('M-26-15L-13-22 8-20 11 16 -14 26 -27 18Z',z,4)
 p('M-20-10L-15 15 -25 13 -17 20 -8 17',b)
 p('M-13 10Q-19-14-10-21Q14-33 25-17L28 4 16 19 -4 19Z',g,5)
 p('M-12 2Q3 12 24-2L22 6 13 15 -6 15',ink)
 p('M-10-15Q-3-26 15-21L19-16 4-18 -10-9',id===0?'#ff9270':h)
 if(id!==0){
  p('M15-14L29-8 19-3 31 0 20 7 24 11 12 14 14 3Z',id===5||id===8?z:ivory,3)
  line(-6,-10,9,-5,3,ink)
 }else e(6,-20,7,3,ivory)
 e(-4,10,13,9,g,3,ink,.25)
 p('M-11 10L6 12 -2 16',b)
 end()
}
function fighter(id,t,state={}){
 const [,a,b,h,g,z]=cast[id],bulk=id===1||id===5||id===6
 const {walk=0,wind=0,hit=0,guard=0,strike=0,kick=0,upper=0,fly=0,cheer=0}=state
 const step=sin(t*14)*walk,bob=sin(t*4.8+id)*3-abs(step)*8
 const lift=bob+wind*14-strike*5+guard*9-hit*4-cheer*9
 const lean= -wind*17+strike*21-hit*23-guard*7-kick*33
 const hip=-66+lift*.45+(id===2?9:0),shoulder=-104+lift+[0,-4,15,-1,0,-4,7,-6,-1,-10][id]
 trail(id,t,lift)
 function limb(x,y,X,Y,r,color){
  line(x,y,X,Y,r+9,ink);line(x,y,X,Y,r,color);line(x,y-r*.24,X,Y-r*.24,r*.33,a)
 }
 for(const j of [1,-1]){
  const x=j===1?40+step*29+kick*144:-41-step*29+kick*30
  const y=-15-min(1,max(0,step*j))*20-(j===1?kick*91+fly*32:fly*6)
  const knee=(x*.57+22)-wind*5
  const ky=(hip+y)*.46-9-kick*(j===1?17:0)
  limb(j*15,hip,knee,ky,32,b);limb(knee,ky,x,y,26,g)
  start(x,y,1,1,j===1?-kick*.8:0)
  p('M-16 11L-14-9Q-10-23 5-15L13-10Q29-13 33 10L26 13 -15 13Z',j===1?b:a,4)
  if(id===2||id===4||id===7||id===8){p('M-14-3L9 0 20-5 28 5 22 8 -14 7Z',z,2);line(-6,-4,-2,2,3,ink)}else p('M-13 3L-7-5 2 6 9-4 14 5 19-5 29 7 26 9 -13 9',ivory,2)
  p('M-13-10L-2-14 7-11 -13-6',h);end()
 }
 const farX=64+strike*27+lean-wind*18-guard*16
 const farY=shoulder-7+sin(t*5)*3-guard*29+hit*23-cheer*49-kick*38
 limb(lean+20,shoulder,farX,farY,22,b)
 fist(id,farX,farY,.86,-.55)
 start(lean*.56,shoulder+15,bulk?1.33:id===4||id===3?.82:.99,1,lean*.006)
 p('M-34 31L-46 2Q-59-47 6-42Q62-41 29 33L7 44 -18 41Z',a,5)
 p('M-39-17L-12 10 32-2 26 30 -12 40 -33 29',b)
 p('M-19-18Q9-35 37-22L33 3 18 30 -7 20 -3 9 -13 12Z',id===8?g:ivory,3)
 p('M1 6L19 6 32-3 22 11 12 15',b)
 p('M-36 19Q-3 34 32 20L35 31Q2 46-36 31Z',g,4)
 e(16,31,9,7,z,3);if(!id) p('M-35 0L-15 10 -34 11',ink)
 end()
 // neckerchief
 start(lean,shoulder)
 p('M-39-21Q7 2 39-19L34-3 8 11 -26-1 -44-11Z',id===2?z:id===7?pink:g,4)
 p('M-24-10L14 0 25-6 9 5',z)
 end()
 start(lean+8,shoulder-43,bulk?1.11:1,1,.05+strike*.13-hit*.45+wind*.16)
 face(id,t,hit>.2||(t+id*.43)%3.7<.095,cheer>.2||strike>.43||hit>.1);end()
 const elbow=lean-49+strike*85-guard*29+wind*6
 const ey=shoulder+34-strike*25+hit*6-guard*24-cheer*40
 const hand=lean-14+strike*149-guard*19-wind*43-hit*31-cheer*43
 const hy=shoulder+4+sin(5*t+1)*4-strike*12-upper*strike*52-guard*38+wind*23+hit*31-cheer*63
 limb(lean-29,shoulder,elbow,ey,27,b)
 limb(elbow,ey,hand,hy,23,g)
 e(lean-31,shoulder,20,17,a,4);e(lean-36,shoulder-7,11,5,h)
 fist(id,hand,hy,bulk?1.26:1.16,-.67+strike*.68-guard*.38-cheer*.53)
}

// Painted valley. The plate is cached, only mist, birds and leaves move.
const greens=['#09374a','#0c5860','#148470','#40b971','#92db47','#d3ed5a']
function crown(x,y,r,R,pal=greens){
 for(let j=0;j<pal.length;j++){
  const d=1-j*.1
  for(let n=0;n<8;n++){
   const b=R()*PI*2,k=r*(.25+R()*.28)*d
   e(x+cos(b)*r*.52*d-j*r*.046,y+sin(b)*r*.33*d-j*r*.16,k,k*.79,pal[j])
  }
  for(let i=0;i<25;i++){
   const X=x+(R()-.63)*r*1.97,Y=y+(R()-.5)*r-j*r*.16
   e(X,Y,r*.08,r*.033,pal[j],0,ink,R()*1.8-1)
  }
 }
}
function tree(x,y,s,R){
 start(x,y,s)
 e(0,-1,78,18,'#062d435a')
 p('M-55 4L-22-10 -9-56 -48-106 -1-81 25-129 61-109 13-54 23-11 48 5 9 1 4 9 -26 0Z','#372641',3)
 p('M-40 0L-13-11 1-54 -11-78 17-98 7-42 9-18 23-3 4-11 -4 3 -8-8','#8c4a39')
 p('M-33-2L-16-10 2-48 -7-13','#e47a39')
 for(let j=0;j<5;j++)crown(53*cos(j*1.36),-111+sin(j*1.36)*29,53+R()*20,R,greens.slice(0,5))
 crown(0,-159,74,R)
 end()
}
function stones(x,y,s){
 start(x,y,s)
 p('M-44 0L-39-20 -12-32 25-27 39-19 44-3 14 5 -23 4Z','#233957')
 p('M-39-20L-12-32 25-27 39-19 25-13 -20-11','#a1bcac')
 p('M-39-18L-21-9 -12 1 -40-2','#628384')
 p('M-20-9L21-12 9-6 27-6 18 1 -10 0','#425267')
 p('M-36-22L-12-34 17-31 25-23 -3-25 -12-19','#c0df61')
 end()
}
function tuft(x,y,s,R,pal=greens){
 start(x,y,s)
 for(let j=0;j<10;j++){
  const X=R()*23-11,Y=-5-R()*12,l=(R()-.4)*11
  c.beginPath();c.moveTo(X-3,0);c.lineTo(X+l,Y);c.lineTo(X+3,-1);c.fillStyle=pal[1+floor(R()*(pal.length-1))];c.fill()
 }
 end()
}
function bloom(x,y,r,color){
 for(let j=0;j<5;j++)e(x+cos(j*1.257)*r,y+sin(j*1.257)*r,r*.7,r*.82,color)
 e(x,y,r*.61,r*.63,'#ffb428')
}
function shrine(x,y,s){
 start(x,y,s)
 for(let i of [-1,1]){
  start(i*33,0,i,1)
  p('M-5 0L-9-96 3-96 6 0Z','#5e2243');p('M-5-3L-8-84 -2-84 0-4','#f34a35')
  rect(-11,-9,22,11,dark);rect(-12,-14,24,5,'#f8af40');end()
 }
 rect(-51,-69,102,8,'#c63930')
 p('M-68-103Q0-86 68-103L61-85Q0-72-61-85Z',ink)
 p('M-60-94Q0-80 60-94L56-86Q0-75-56-86Z','#ff5534')
 rect(-8,-86,16,24,'#eeaa2c');rect(-6,-84,12,19,ink);gleam(0,-74,5,gold)
 end()
}
function vista(theme){
 const cv=paper(1200,640),R=rand(72),sunset=theme===1,night=theme===2
 const sky=night?['#15103c','#4e398b','#dd78aa']:sunset?['#713b9b','#ff7856','#ffe596']:['#226bd3','#38c8f1','#fff9b1']
 rect(0,0,1200,433,grad(0,407,...sky))
 const glow=c.createRadialGradient(650,169,15,650,169,199)
 glow.addColorStop(0,night?'#cdfcffa8':'#fff993f6');glow.addColorStop(1,'#fff6b300')
 rect(410,-31,475,420,glow)
 e(650,169,night?67:57,night?67:57,snow)
 if(night)for(let j=0;j<170;j++)gleam(1200*R(),240*R(),R()*3,'#fff9ce99')
 for(let j=0;j<32;j++){
  const x=R()*1200,y=R()*232+40,r=R()*47+9
  for(let i=0;i<9;i++){
   const k=R()*r+8
   const X=x+(R()-.5)*r*4
   e(X,y-k*.42,k,k*.57,night?'#8876be':sunset?'#ffce98':'#b0edff')
   e(X-6,y-k*.60,k*.96,k*.52,night?'#a394db':ivory)
  }
  e(x,y-4,r*2.5,6,night?'#a394db':ivory);e(x,y,r*3,3,night?'#d0afff':snow)
 }
 for(let j=0;j<3;j++){
  for(let i=-1;i<18;i++){
   const x=i*88+R()*50,top=200+71*j-abs(600-x)*(.25+j*.11)+R()*101
   const tones=night?['#79549d','#5a457f','#393272']:sunset?['#c46e83','#854474','#482659']:['#61b8d3','#328bb8','#255896']
   start(x,top,1,1.25+R()*.36)
   p('M-135 331L-56 83 -47 78 -33 31 -18 18 -8 0 11 5 48 59 63 63 130 315Z',tones[j])
   p('M-8 0L11 5 48 59 63 63 93 156 28 65 43 112 -4 44 -14 53 6 17',j===0?'#fff6d2bd':'#ffdb9466')
   p('M-8 0L-20 59 -14 40 -51 133 -26 77 -72 160 -31 37', '#ddfff438')
   end()
  }
 }
 rect(0,344,1200,150,grad(344,117,night?'#6e63bb':sunset?'#f29986':'#8decff','#077c9e','#084868'))
 for(let i=0;i<520;i++)rect(1200*R(),344+R()*101,2+R()*54,R()*3,'#edffff6c')
 for(let j=0;j<2;j++){
  start(j?1200:0,j?-20:0,j?-1:1,1)
  p('M0 400L0 226 74 206 130 218 216 141 316 160 374 210 400 232 484 234 462 263 457 350 513 382 424 378 380 385 315 365 155 411Z','#23365e')
  for(let i=0;i<90;i++){
   const X=R()*450,Y=X<375?231:247
   rect(X,Y,4+18*R(),(359-Y)*R(),['#196076','#2e7890','#193454'][i%3])
  }
  for(const [X,Y,w] of [[349,215,42],[407,237,19],[260,186,25]]){
   rect(X,Y,w,379-Y,grad(Y,379-Y,'#f6ffe8','#6bdaed','#12aeda'))
   for(let i=0;i<15;i++)rect(X+w*R(),Y,1+R()*3,R()*(370-Y),'#fffde7af')
   for(let i=0;i<30;i++)e(X+w*R(),368+R()*10,6+R()*23,R()*10,'#c5f4ff86')
  }
  if(j===1)shrine(292,191,.8)
  for(let i=0;i<=36;i++){
   const X=i*13
   if(abs(X-368)<21||abs(X-416)<14||abs(X-275)<15)continue
   crown(X,X>340?238:156+abs(X-271)*.39,18+R()*27,R,['#184c69','#136977','#2a927b','#7bc553'])
  }
  for(let i=0;i<10;i++)crown(i*32,404+R()*20,64,R)
  tree(62,411,1.84,R)
  shrine(116,425,1.65)
  // pennants
  for(let n=0;n<5;n++){
   const x=167+29*n,y=222+n*14
   line(x,y,x+30,y+14,3,ink)
   start(x,y,.92,1,.41);p('M0 0H28L9 34Z',n%2?gold:pink,1);end()
  }
  end()
 }
 if(theme)rect(0,0,1200,440,night?'#3314614a':'#ff642b24')
 rect(0,427,1200,214,grad(427,149,'#bde847','#417e42','#25394c'))
 for(let i=0;i<310;i++)tuft(1200*R(),438+R()*20,R()*2.1,R)
 p('M0 458Q600 406 1200 458V606H0Z',grad(444,131,'#ffe399','#efb370','#914556'))
 for(let j=0;j<400;j++){
  let x=R()*1200,y=452+R()*129
  e(x,y,1+R()*19,.5+R()*2,j%2?'#7e454b40':'#fff79785')
 }
 for(let j=0;j<6;j++)line(j*220,443,j*320-260,590,3,'#7d4e5559')
 for(let j=0;j<2;j++)e(600,506,318+j*22,43+j*4,null,3,'#ffebbc8c')
 for(let i=0;i<230;i++){
  const x=R()*1200,y=595-abs(x-600)*.069+R()*19
  e(x,y+31,71,49,'#103a43')
  tuft(x,y,2+R()*2,R,greens.slice(0,5))
  if(i%4===0)bloom(x,y-20,3+R()*5,i%3?ivory:pink)
 }
 return cv
}
function breeze(t){
 for(let n=0;n<4;n++){
  const x=455+((40*t+n*42)%304),y=177+24*sin(n+2*t)+n*11,k=6*sin(6*t+n*2)
  p('M'+(x-11)+' '+(y-k)+'q8 -2 11 '+k+'q5 '+(-k-3)+' 11 '+(-k),null,2,'#202550b0')
 }
 for(let i=0;i<44;i++){
  const x=625+sin(i*456)*126,y=361+cos(i*345)*14
  e(x,y,1+abs(sin(i*3+t*3))*8,.8,snow)
 }
 for(let i=0;i<40;i++){
  const x=(i*271+t*(18+i%7*9))%1280-40,y=sin(i*341)*206+268+sin(i+t*3)*18
  if(i%4===0)gleam(x,y,3+sin(i+t*4)*2,ivory)
  else e(x,y,3+i%6,1.6+i%2,i%3?'#a8ed3f':'#ffb448',0,ink,sin(t*3+i))
 }
}
const glyph={
 G:[58,'M55 0H12L0 13V60L11 72H55V29H28V43H38V55H18V17H55Z'],
 R:[56,'M0 72V0H42L53 11V35L44 43 56 72H36L25 47H18V72ZM18 16V32H34V16Z'],
 A:[60,'M0 72L14 0H46L59 72H40L38 59H21L19 72ZM24 44H35L30 14Z'],
 S:[52,'M51 0H11L0 11V34L12 44H32V56H0V72H40L51 61V38L40 28H19V16H51Z'],
 K:[58,'M0 72V0H18V27L35 0H56L33 34 57 72H35L18 43V72Z'],
 I:[22,'M0 0H20V72H0Z'],C:[50,'M49 0H11L0 11V61L11 72H49V54H19V18H49Z'],
 E:[48,'M0 0H47V16H18V28H42V43H18V56H47V72H0Z']
}
function logo(x,y,z,t){
 start(x,y,z,z,-.066+sin(t*2)*.012);c.transform(1,0,-.18,1,0,0)
 function word(str,Y,S,colors){
  start(0,Y,S)
  const size=[...str].reduce((n,k)=>n+glyph[k][0]+3,-3)
  const path=new Path2D()
  let X=-size*.5
  for(const l of str){
   const [w,d]=glyph[l]
   path.addPath(new Path2D(d),{a:1,b:0,c:0,d:1,e:X,f:0})
   X+=w+3
  }
  for(const [off,col,width] of [[10,'#fff4b0',15],[9,ink,12],[5,'#cd293e',9],[0,ink,9],[0,snow,1]]){
   start(0,off)
   c.lineWidth=width;c.strokeStyle=col;c.stroke(path)
   c.fillStyle=off?ink:grad(0,72,...colors);c.fill(path,'evenodd')
   end()
  }
  end()
 }
 word('GRASS',-94,1.13,['#fffed8','#fffed8','#eeff74','#72f542'])
 word('KICKERS',-7,1.08,['#fff8b7','#ffdd32','#ffb216','#ff6424'])
 end()
}
function cover(t){
 start(0,0)
 for(let i=0;i<90;i++){
  const a=i*.69,d=370+130*sin(i*442+t*4)
  start(600,320,1,.63,a);p('M'+d+' 0L910 -6 910 12',i%3?'#fffad599':'#0b334477');end()
 }
 logo(600,225,1.54,t);gleam(402,97,12+8*sin(4*t));gleam(829,314,12+9*cos(t*4))
 for(let j=0;j<2;j++){
  start(j?1092:109,755,j?-2.46:2.46,2.46,j?-.14:.14)
  fighter(j,t+.41,{wind:.38+.25*sin(t*4+j)});end()
 }
 
 end()
}

// The meadow has nine clearings. Each still-wild rival has a home.
const nests=[[1154,716],[691,598],[978,388],[829,1002],[1475,421],[388,920],[476,295],[1325,1048],[1666,792]]
const X0=924,Y0=698
function treeStamps(R){
 const ctx=c,list=[]
 for(let i=0;i<3;i++){
  const pic=paper(276,300)
  tree(138,272,1,R);list.push(pic)
 }
 target(ctx)
 return (x,y,s)=>c.drawImage(list[floor(R()*3)],x-s*138,y-s*272,276*s,300*s)
}
function meadow(){
 const cv=paper(1910,1370),R=rand(77)
 rect(0,0,1910,1370,grad(10,1320,'#2d9661','#95d54c','#43ad5b'))
 const stamp=treeStamps(R)
 for(let i=0;i<5500;i++){
  const x=R()*1910,y=R()*1370
  e(x,y,R()*20+2,R()*7,'#edff441d')
  if(i%5===0)line(x,y,x+3,y-5,3,'#17855565')
 }
 for(const [x,y] of nests.slice(0,8)){
  if(x===1154||x===978||x===691||x===829)continue
  const u=x-X0,v=y-Y0
  for(let i=0;i<320;i++){
   const r=R(),X=X0+u*r+cos(r*6)*80,Y=Y0+v*r+sin(r*6)*60
   e(X+R()*57,Y+R()*37,R()*40+12,24,'#ebd76f7f')
  }
 }
 e(X0,Y0,171,109,'#ffdf83')
 for(let j=0;j<24;j++){
  const f=j*PI/12
  e(X0+cos(f)*151,Y0+sin(f)*97,15,8,'#e9ab57',0,ink,f+1.57)
 }
 e(X0,Y0,115,69,null,7,'#fff497')
 for(let i=0;i<6;i++)e(X0+cos(i*1.047)*51,Y0+sin(i*1.047)*28,27,16,'#fff594',0,ink,i*1.047)
 for(let i=0;i<820;i++){
  const x=R()*1910,y=R()*1370
  if((x-X0)**2+(y-Y0)**2*2.3<28500)continue
  tuft(x,y,.55+.5*R(),R,greens.slice(1))
  if(i%4===0)bloom(x,y-9,2+R()*3,[ivory,'#ff6b5a',gold,'#7effef'][floor(R()*4)])
 }
 for(let y=152;y<1520;y+=75)for(let x=0;x<2010;x+=73){
  if(y>190&&y<1430&&x>100&&x<1820)continue
  stamp(x,y,1+R()*.55)
 }
 for(const [x,y] of [[332,626],[1179,305],[642,946],[937,1270],[1403,775],[802,335],[1557,1119],[643,266],[514,1132],[267,898]]){
  stones(x-45,y,.88);stamp(x,y,.87);stones(x+33,y+9,.72)
  for(let i=0;i<14;i++)tuft(x+R()*136-73,y+R()*23,1.5,R)
 }
 for(let x of [597,1247]){stones(x-52,563,.95);stones(x+43,578,1.1);stones(x,580,.7)}
 shrine(920,563,1.08)
 const field=c,patches=[]
 for(let j=0;j<7;j++){
  const pic=paper(50,46)
  e(25,35,19,11,'#197353');tuft(25,37,1.8+R()*.7,R)
  patches.push(pic)
 }
 target(field)
 for(let i=0;i<9;i++){
  const [x,y]=nests[i]
  e(x,y,148,91,'#338c49')
  for(let n=0;n<230;n++){
   const f=R()*6.28,r=R()**.5,u=x+cos(f)*r*138,v=y+sin(f)*r*87
   e(u,v,19,11,'#197353');tuft(u,v,1.7+R(),R)
  }
 }
 return cv
}
let blade
function grassRow(x,y,t,index,px,py){
 for(let i=-6;i<=6;i++){
  if(i*i+index*index*3>45)continue
  const u=x+i*20+sin(i*333+index)*9,v=y+9*cos(i*55+index*432)
  const bent=abs(u-px)<35&&abs(v-py)<45
  start(u,v,.99+.17*cos(i+index*487),bent?.51:1+.2*sin(i*756+index*6),bent?(u<px?-.8:.8):.18*sin(t*3+i+index))
  if(!blade){
   const ctx=c
   blade=paper(46,44);c.translate(22,42)
  p('M-14 0l-6-30 13 12 2-23 7 21 14-17 -4 28 9-6 -6 15Z','#065343')
  p('M-13-3l-5-23 14 15 -1-26 5 23 13-19 -7 26 9-5 -6 10Z','#51b231')
  p('M-17-26l9 10 -6-3M-5-37L1-22 -5-25M13-33L9-18 4-21', '#d9ff49')
   target(ctx)
  }
  c.drawImage(blade,-22,-42)
  end()
 }
}
function scout(t,w,back){
 const k=sin(13*t)*w
 start(0,0,1,1,-k*.055)
 e(-10+12*k,-8-6*k,9,8,ink);e(10-12*k,-8+6*k,9,8,ink)
 start(0,-abs(k)*5)
 p('M-19-41L-11-61 16-51 24-18 5-10 -18-15Z','#ff6726',4)
 p('M-15-22L18-29 20-21 -15-15', '#ffdb39')
 e(20-11*k,-25,8,11,'#fdaa69',3);e(-18+11*k,-25,8,11,'#fdaa69',3)
 p('M-5-49Q-32-67-55-47L-41-46 -48-35 -10-38',pink,4)
 e(1,-41,23,7,pink,3)
 e(3,-63,30,25,'#ffb464',3);e(-2,-80,34,19,'#392337',4)
 p('M-36-70L-42-90 -32-86 -32-98 -24-93 -13-110 -4-98 15-106 18-96 42-88 32-78 37-67 26-71 18-67 7-74 -10-70 -16-56 -27-58 -26-49Z','#40283b',4)
 p('M-34-83L-21-90 -18-84 3-99 -1-89 24-93 12-83', '#9f4933')
 if(!back){
  for(let i=0;i<2;i++){
   e(3+21*i,-55,3.7,6.5,ink);e(3+21*i,-57,1.6,2,snow)
   e(-6+28*i,-81,14-i*3,13,'#ffb224',4)
   e(-6+28*i,-81,10-i*3,9,'#1cabc7',2);line(-11+28*i,-80,-4+28*i,-86,4,snow)
  }
  e(-4,-49,5,2,'#ff6b46');p('M10-48Q14-44 18-48',null,2.2)
 }else{
  e(2,-59,29,19,'#40283b')
  p('M-23-32Q-4-48 19-32L19-13 -18-12Z','#2795b2',4)
  rect(-9,-28,15,6,gold)
 }
 end();end()
}
return {target,start,end,cast,ink,ivory,gold,pink,snow,rand,grad,e,p,line,rect,gleam,fighter,breeze,cover,vista,paper,nests,X0,Y0,meadow,grassRow,scout,logo}
})()
