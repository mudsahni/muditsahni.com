// Abbey Roadkill • a crossing in four parts
const abbeyRoadkill=(()=>{
'use strict'
const $=id=>document.getElementById(id),stage=$('aStage'),box=$('abbey'),start=$('aStart')
const ink='#20152c',paper='#fff2c7',gold='#ffca30',fire='#ff5129',mint='#75edcd',pink='#ff5881',plum='#53234b'
const {sin,cos,PI,min,max,abs,floor}=Math
const clamp=v=>min(1,max(0,v)),smooth=v=>clamp(v)**2*(3-2*clamp(v))
let W,H,F,D,sky,twilight,street,texture,logo,portrait,ctx=stage.getContext('2d',{alpha:false}),c=ctx
const paths=new Map()
function path(d,f,s=ink,w=3){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function dot(x,y,r,f,h=r,s,w=2,a=0){
 c.beginPath();c.ellipse(x,y,r,h,a,0,2*PI)
 if(f){c.fillStyle=f;c.fill()}
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
}
function line(x,y,u,v,f=ink,w=2){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=f;c.stroke()
}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function at(x,y,z=1,v=z,r=0){c.save();c.translate(x,y);c.rotate(r);c.scale(z,v)}
function end(){c.restore()}
function label(text,x,y,sz,f=paper,outline=0,align='center'){
 c.textAlign=align;c.textBaseline='middle';c.font='700 '+sz+'px Cond,sans-serif'
 if(outline){c.lineWidth=outline;c.strokeStyle=ink;c.strokeText(text,x,y)}
 c.fillStyle=f;c.fillText(text,x,y)
}
function sparkle(x,y,s,f=paper,r=0){
 at(x,y,s,s,r);path('M0 -21Q2 -2 15 0Q2 2 0 21Q-2 2 -15 0Q-2 -2 0 -21',f,null);end()
}
function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function layer(w,h,draw,scale=D){
 const p=document.createElement('canvas'),old=c
 p.width=Math.ceil(w*scale);p.height=Math.ceil(h*scale)
 c=p.getContext('2d');c.scale(p.width/w,p.height/h)
 c.lineJoin=c.lineCap='round';draw(seed(1969));c=old;return p
}
// The insect orchestra. Coordinates are in boot soles, with the head
// and instrument on separate pivots so the backbeat can lag the walk.
const suits=['#ef4774','#23bdb1','#ff9432','#fff5cf']
const shells=['#ffbf41','#a6e262','#74dfdf','#ffc145']
function boot(x,y,r,coat){
 at(x,y+min(0,r)*-11+12*(1-cos(r)),1,1,r)
 path('M-6 -2L-7 26L6 26L7 1Z',coat)
 path('M-7 19L4 19L7 24Q26 21 27 30L10 32L0 30L-1 32H-8Z',ink)
 line(13,26,20,26,paper,1.6);end()
}
function axe(i,q){
 if(i===0){
  at(16,-41,1,1,.1*sin(q))
  for(const k of [-1,1]){
   line(k*10,-4,k*22,-21+sin(q*2+k)*6,ink,5)
   line(k*10,-4,k*22,-21+sin(q*2+k)*6,gold,2.4)
  }
  path('M-21 -4H21V14Q1 22 -21 14Z','#f14632')
  for(let k=-18;k<18;k+=12){line(k,0,k+6,14,paper,2);line(k+6,14,k+12,0,gold,2)}
  dot(0,-4,21,paper,5,ink,3);end();return
 }
 at(10,-40,1,1,[-.25,-.58,-.36,-.48][i]+.075*sin(q))
 if(i===1){
  path('M-5 -13C-33 -26 -35 20 -9 17Q-1 11 9 13C31 22 32 -14 14 -11Q3 -8 -5 -13Z','#d67423')
  path('M-13 -8Q-5 -7 -9 -2M-13 10Q-6 11 -8 6',null,ink,2)
 }else if(i===2){
  dot(-4,1,18,gold,17,ink,3);dot(-4,1,13,fire,12,ink,1.8);dot(-4,1,7,ink)
 }else{
  path('M-6 -13Q2 -6 10 -16L21 -16Q10 -8 17 -2Q19 7 26 7Q18 18 10 11L1 11C-25 34 -37 -27 -6 -13Z',fire)
  path('M-1 -6L10 -9Q7 3 15 7L-3 8Z',paper,ink,1.3)
 }
 const n=i===2?61:53
 rect(5,-4,n,8,ink);rect(6,-2,n,4,'#b35030')
 for(let x=16;x<n;x+=6)line(x,-3,x,3,paper,.8)
 line(-13,0,n,0,paper,1.7);line(-13,-4,-13,5,ink,2)
 at(n,0)
 path('M0 -4L12 -8L18 3L0 4Z',i===1?gold:fire)
 for(const k of [4,11])for(const v of [-1,1])dot(k,v*6,2.1,paper,2,ink,1)
 end();dot(32,4,6,paper,6,ink,2.4);end()
}
function bug(i,x,y,s,q,air=0,bow=0,hurt=0){
 const color=suits[i],face=shells[i],walk=sin(q),bob=abs(cos(q))*3,blink=sin(q*.4+i*4)>.992
 at(x,y,s,s*(1-.44*bow),hurt*-.16)
 for(const k of [-1,1])boot(k*6,-32-bob,k*(walk*.72*(1-air)+air*.98),color)
 at(0,-bob,1,1,.07*walk+.2*bow)
 // Folded wing case with spots, and one fluttering flight wing.
 at(-14,-50,1,1,.52+.11*walk+air*(.73+.32*sin(q*4)))
 dot(-8,7,12,fire,22,ink,3)
 dot(-12,-1,3,ink);dot(-7,11,3.5,ink)
 dot(-7,-9,7,'#fffce2',17,ink,2,-.36);line(-9,-14,-4,1,'#ce8f47',1.3);end()
 path('M-12 -70L10 -68Q19 -54 20 -29Q0 -25 -19 -31L-13 -43Z',color)
 path('M-8 -67L7 -44L12 -66Z',paper,ink,2)
 path('M-4 -65L6 -65L8 -48Z',ink)
 for(let a=0;a<3;a++)line(-13,-55+6*a,-5,-53+6*a,gold,2)
 axe(i,q)
 const strum=sin(q*2)
 line(-13,-59,-16,-45,ink,14);line(-16,-45,3,-43+4*strum,ink,14)
 line(-13,-59,-16,-45,color,8);line(-16,-45,3,-43+4*strum,color,8)
 dot(2,-43+4*strum,6.5,paper,6.5,ink,2.3)
 // Face, antennae and a different fringe on each player.
 at(0,-91+2*sin(q*2-.7),1,1,-.07+walk*.065-air*.19+hurt*.37)
 for(const k of [-1,1]){
  at(-4+k*9,-23,k,1,k*(.24*sin(q-.6)+air*.55))
  path('M0 0Q5 -30 21 -20',null,ink,3)
  dot(21,-20,4.5,face,4.5,ink,2.5);end()
 }
 dot(0,-3,39,paper,36,paper,2)
 dot(0,-3,36,ink,33,ink,3)
 path('M-23 0Q-21 -24 9 -25Q36 -25 35 6Q33 34 3 30Q-21 31 -23 0',face,ink,3)
 path('M-20 10Q-7 30 29 20Q8 42 -17 23Z','#8c39284d',null)
 dot(-21,9,8,face,8,ink,2.3)
 for(const k of [-1,1]){
  const X=12+k*11
  if(i===1&&!hurt){
   dot(X,3,11,ink,10,ink,2);line(X-6,4,X+1,-4,'#877da2',3)
  }else{
   dot(X,2,10,paper,12,ink,1.8)
   if(hurt){line(X-4,-2,X+4,6,ink,3);line(X+4,-2,X-4,6,ink,3)}
   else if(blink)line(X-7,3,X+7,3,ink,2.8)
   else{dot(X+3,2,5,ink,8);dot(X+5,0,1.8,'white')}
   if(i===3)dot(X,3,12,null,12,ink,3.2)
  }
 }
 if(i===3||i===1)line(-22,0,-10,3,ink,3)
 dot(14,11,i===0?10:7,'#ff8045',i===0?7:5,ink,2)
 if(i===2)path('M14 14Q0 7 -3 18Q-9 22 -10 16Q-6 32 14 19Q32 28 33 16Q32 20 28 17Q21 10 14 14',ink,ink,2)
 else if(hurt||i===0||air>.4)dot(10,21,5,ink,4+air*2)
 else path('M0 16Q10 23 23 17Q10 31 0 16',paper,ink,2.3)
 path([
  'M-36 9Q-54 -41 -1 -39Q40 -38 40 -6L14 -10L16 -6L-11 -9L-17 12L-24 -1Z',
  'M-35 20Q-50 -41 0 -38Q28 -42 41 -7Q16 -5 9 -13L7 -8L-10 -10L-15 13L-24 -2L-29 25Z',
  'M-36 21Q-53 -43 4 -39Q42 -36 39 -8Q12 -9 7 -20L10 -13Q-8 -16 -17 13L-25 -2L-32 23Z',
  'M-36 18Q-56 -32 -7 -37Q20 -45 39 -16L44 -11L27 -12L29 -8L-4 -12L-15 9L-22 -4L-29 17Z'
 ][i],ink)
 path('M-32 -12Q-29 -33 1 -33Q-12 -29 -19 -19L-18 -25L-25 -17L-24 -23Z','#5e435e',null)
 path('M-23 -28Q-15 -32 -7 -32',null,'#a1828a',1.8)
 line(-31,0,-32,6,'#6d4970',2)
 end();end();end()
}
function stone(x,y,s,t,fly,type=0){
 at(x,y,s,s)
 if(fly)for(const side of [-1,1]){
  at(27*side,-13,side,1,.3*side*sin(t*19))
  path('M0 0Q12 -31 53 -39Q55 -26 40 -17L51 -19Q46 -3 33 -2L43 -1Q35 13 4 9Z',paper,ink,3)
  path('M8 3Q17 -12 37 -24M18 1L31 -7',null,'#eb8236',2.7);end()
 }
 at(0,0,1,1,-t*4)
 path('M-45 -4L-37 -28L-16 -43L10 -44L32 -32L45 -10L43 13L26 36L1 45L-25 38L-41 20Z',type===1?'#88528e':'#605783',ink,4)
 path('M-44 -3L-36 -27L-15 -41L11 -42L-9 -29L-29 -21L-39 5Z','#b2a4be',null)
 path('M-30 31L0 27L25 17L43 -9L41 12L25 34L2 43Z','#302541',null)
 for(let i=0;i<7;i++){at(0,0,1,1,i*.91);dot(35,2,3.1,'#30243f',5);dot(33,-6,1.7,'#30243f');end()}
 end()
 at(-6,-1,1,1,.1*sin(10*t))
 if(type===1){
  path('M-38 -14L-42 -39L-24 -32L-19 -49L-9 -34L8 -54L10 -41L35 -48L24 -32L50 -35L35 -18L51 2L28 2Z',ink)
  path('M-39 -27Q-8 -41 33 -30L45 -13Q16 -20 -37 -11Z',fire)
  for(let i=-2;i<=2;i++)dot(i*14,-25+i*i*1.3,2.6,paper)
 }else{
  path('M-43 -9Q-31 -51 1 -42Q33 -48 49 -18L35 -23L50 9L32 -2L36 10L17 -6L-6 -28L-5 -15L-15 -25L-27 -10L-27 -18Z',ink)
  path('M-20 -32Q5 -45 26 -32L18 -34L22 -29L6 -34L13 -26Z','#71425a',null)
 }
 for(const k of [-1,1]){
  at(-9+k*12,-9,1,1,-k*.36)
  dot(0,0,11,paper,9,ink,2.5);dot(-4,1,5,ink,6);dot(-5,-1,1.4,paper)
  line(-10,-7,10,-7,ink,5);end()
 }
 path('M-38 5Q-28 -6 -15 1Q-8 -5 6 1Q23 7 33 3Q29 13 20 16Q12 41 -15 35Q-44 34 -38 5Z','#ff402b',ink,3)
 path('M-33 9Q-23 13 -13 8Q-4 14 19 9Q8 31 -16 28Q-26 26 -33 9',ink,ink,1)
 path('M-31 9Q-22 13 -13 8Q-6 12 12 10Q-18 23 -31 9',paper,null)
 at(-13,20,1+.1*sin(t*17),1,.2*sin(t*14))
 path('M15 1C-13 -9 -15 17 -39 12Q-51 7 -52 14Q-43 35 -21 28Q-4 23 2 11Q8 3 15 1Z','#ff6484',ink,2.4)
 path('M-3 4Q-13 17 -27 20',null,'#a51e4a',2)
 line(-42,18,-37,21,paper,2.5);end()
 end();end()
}

// A screen-printed London. Cache the tiny windows, dots and lettering,
// then move the bus, railings and crossing at different speeds.
function flower(x,y,s,f,r){
 at(x,y,s,s,r)
 for(let i=0;i<7;i++){c.rotate(PI*2/7);dot(0,-12,7,f,10,ink,1.6)}
 dot(0,0,10,gold,10,ink,2)
 dot(-3,-2,1.3,ink,3);dot(3,-2,1.3,ink,3)
 path('M-5 2Q0 9 5 2',null,ink,1.5);end()
}
function tower(x,y,s){
 const deep='#663652',ochre='#ed8249',light='#ffce65'
 at(x,y,s,s,-.067)
 path('M-33 0V-158L-40 -166L-37 -224L-30 -226L-24 -263L-12 -285L-10 -311L0 -356L10 -311L13 -282L25 -262L30 -228L37 -225L40 -166L33 -158V0Z',ochre,deep,4)
 path('M-31 -222L-15 -263H14L32 -222M-11 -310L0 -356L11 -310M-13 -282H13L22 -265H-21Z',deep)
 for(let x=-18;x<25;x+=9)line(x,-275,x,-262,light,3)
 rect(-40,-225,80,66,deep)
 dot(-4,-192,27,light,27,ochre,3);dot(-4,-192,24,paper,24,deep,2)
 for(let i=0;i<12;i++){at(-4,-192,1,1,i*PI/6);line(0,-22,0,-19,deep,2);end()}
 line(-4,-192,2,-208,ink,3);line(-4,-192,-16,-192,ink,3)
 for(let i=-28;i<=28;i+=9){line(i,-152,i,-4,deep,5);line(i+3,-149,i+3,-5,light,1.5)}
 for(const h of [-310,-288,-230,-155,-143,-84]){rect(-36,h,72,5,deep);rect(-36,h,72,2,light)}
 for(let i of [-1,1]){line(i*36,-218,i*36,-252,deep,3);dot(i*36,-248,3,light)}
 end()
}
function city(r,night=false){
 const g=c.createLinearGradient(0,0,0,F)
 g.addColorStop(0,night?'#211347':'#18b4c5')
 g.addColorStop(.55,night?'#783c87':'#94e4cd')
 g.addColorStop(1,night?'#ff8358':paper)
 rect(0,0,W,H,g)
 // Bands of colour emerging from the clouds
 at(W*.56,F-40,W/1100,(F+100)/620,-.14)
 const bands=night?['#352061','#56349d','#c93a90','#ff6163','#ff994b']:['#673582','#f04d78',fire,gold,paper]
 for(const [i,f] of bands.entries()){
  c.beginPath();c.arc(0,0,440-i*32,-PI,0)
  c.lineWidth=34;c.strokeStyle=f;c.stroke()
 }
 end()
 for(let j=0;j<14;j++){
  const x=r()*W,y=F*(.05+r()*.66)
  at(x,y,.4+r()*.85)
  path('M-160 1L-106 -5Q-95 -29 -66 -21Q-43 -60 -7 -43Q4 -96 66 -80Q108 -67 96 -30Q124 -31 126 -11L170 0L67 3L82 11L-60 10L-42 5Z',night?'#683977':paper,null)
  path('M20 -32C83 -2 110 -63 62 -69C28 -73 36 -40 56 -47Q70 -53 55 -59M-45 -14Q-5 -57 17 -20',null,night?'#8d539c':'#eda968',3)
  end()
 }
 for(let j=0;j<(night?99:32);j++)sparkle(r()*W,r()*F*.68,r()*.85+.22,paper,.2)
 for(let k=0;k<2;k++)for(let x=-30;x<W;){
  const h=F-93-r()*120+k*25,w=40+floor(r()*47)
  const f=night?(k?'#3e244f':'#713763'):(k?'#ac4c60':'#df7772')
  rect(x,h,w,F-h,f);rect(x+7,h-22,9,30,f);rect(x+6,h-26,12,6,f)
  for(let a=8;a<w-8;a+=14)for(let b=8;b<F-h-67;b+=22)rect(x+a,h+b,7,13,r()<.4?gold:night?'#381f4a':'#83395a')
  x+=w+4
 }
 tower(W*.81,F-48,portrait?1.12:1.04)
 for(let i=0;i<30;i++){
  const x=r()*W,y=F-78-r()*43,size=r()*50+25
  dot(x,y,size,night?'#1a1a4a':'#265368');dot(x-8,y-6,size*.84,night?'#243365':'#1d867f')
  for(let j=0;j<8;j++)dot(x-size/2+r()*size,y-size*.8+r()*size*.57,2,night?'#736fbc':'#8cc561',4,null,0,.75)
 }
 rect(0,F-91,W,36,'#5c3b54')
}
function doubleDecker(x,y,s){
 at(x,y,s,s)
 path('M-125 -27V-118Q-125 -140 -101 -140H87Q111 -140 111 -116V-65L127 -56V-9L-120 -10Z','#e93436',ink,4)
 rect(-122,-85,231,26,paper);label('THE  LONG  &  WINDING  ROAD',-6,-71,19,ink)
 for(let j of [-128,-53])for(let i=-115;i<104;i+=37){
  rect(i,j,31,35,ink);rect(i+3,j+3,25,24,'#72cfc8');dot(i+15,j+18,7,ink,8)
  line(i+7,j+14,i+14,j+6,paper,2)
 }
 for(const k of [-83,79]){dot(k,-11,20,ink);dot(k,-11,10,paper);dot(k,-11,5,plum)}
 rect(104,-35,20,13,gold);end()
}
function railing(){
 for(let x=0;x<240;x+=16){
  line(x,F-118,x,F-57,ink,3);dot(x,F-117,3.5,ink,6)
 }
 for(const y of [F-108,F-99,F-73])rect(0,y,240,4,ink)
 rect(0,F-63,240,36,plum);rect(0,F-63,240,6,'#ffb453')
 rect(0,F-53,240,8,'#ab5362')
 line(120,F-53,120,F-43,ink,3)
}
function sign(x,y,s){
 at(x,y,s,s,-.055)
 for(let a of [-76,76]){line(a,20,a,89,ink,10);line(a-2,20,a-2,87,paper,2)}
 path('M-106 -35H106V33H-106Z',paper,ink,4)
 label('ABBEY ROAD',-21,-10,35,ink)
 label('NW8',76,-9,23,'#cf3431')
 label('CITY OF WESTMINSTER',0,18,18,'#c82e2a');end()
}
function skies(){
 // A daisy sun gives way to a vinyl moon for the closing number.
 const dusk=smooth((run-score[12].due+3.2)/2.6)
 if(dusk>0){
  c.globalAlpha=dusk;c.drawImage(twilight,0,0,W,H);c.globalAlpha=1
 }
 const up=smooth((run-score[6].due+3.2)/2)
 if(!up)return
 const x=W*.18,y=(portrait?317:194)+(1-up)*141
 c.globalAlpha=up
 at(x,y,portrait?1.25:.94)
 if(dusk<1){
  c.globalAlpha=up*(1-dusk)
  at(0,0,1,1,reduced?0:run*.18)
  for(let i=0;i<18;i++){c.rotate(PI/9);dot(0,-61,11,fire,25,ink,2)}
  end();dot(0,0,57,gold,57,ink,3)
  path('M-36 15Q3 38 37 15Q4 62 -36 15',paper,ink,3)
  line(-51,-18,51,-18,ink,6)
  for(const k of [-1,1]){dot(22*k,-10,19,ink,17);line(k*22-7,-6,k*22+1,-15,paper,4)}
 }
 if(dusk){
  c.globalAlpha=dusk
  at(0,0,1,1,reduced?0:run*1.7)
  dot(0,0,74,ink,74,paper,3)
  for(let i=33;i<74;i+=5)dot(0,0,i,null,i,'#644072',1.7)
  for(let i=0;i<2;i++){
   path('M-35 -60Q-9 -71 14 -67L5 -33L-16 -31Z','#fff4cf45',null)
   c.rotate(PI)
  }
  dot(0,0,30,pink);dot(0,0,21,gold);dot(0,0,6,ink)
  end()
  sparkle(39,-52,1.48,paper)
 }
 end();c.globalAlpha=1
}
function landscape(dist,playing=false){
 c.drawImage(sky,0,0,W,H)
 if(playing)skies()
 doubleDecker(W-190-((dist*.26+230)%(W+650))+230,F-80,.95)
 for(let x=-(dist*.47%240);x<W;x+=240)c.drawImage(street,x,0,240,H)
 for(let x=132-dist*.47%(W+530);x<W+170;x+=W+530)sign(x,F-130,.95)
 // Separate the performers from the traffic with a wash of stage light.
 const haze=c.createLinearGradient(0,F-300,0,F-38)
 haze.addColorStop(0,'#ffe8ab00');haze.addColorStop(1,playing?'#ffe1af99':'#ffe1af59')
 rect(0,F-300,W,262,haze)
 rect(0,F-42,W,H-F+42,'#432d50')
 const span=portrait?121:142
 for(let x=-(dist%span)-span;x<W+span;x+=span){
  const u=x-W/2
  c.beginPath();c.moveTo(x,F-32);c.lineTo(x+span*.56,F-32)
  c.lineTo(x+span*.69+.21*u,H);c.lineTo(x+.21*u,H)
  c.closePath();c.fillStyle='#ffdfa3';c.fill()
 }
 rect(0,F-42,W,18,'#28123855')
 rect(0,H-22,W,22,ink);rect(0,H-21,W,5,'#d86152')
 for(let x=-(dist*1.23%700);x<W+80;x+=700){
  for(const [k,f] of [gold,fire,pink,paper].entries()){
   const y=H-24+sin(k*6.7+x*.007)*8
   flower(x+k*39,y,.84+k%2*.24,f,k+x*.003)
  }
 }
}
// Original cut lettering. Each outline is inked as a single word before
// the coloured faces go on, leaving one shared drop shadow.
const letters={
 A:'M0 99Q9 44 26 2L60 0Q70 30 80 98L50 100L47 80L32 81L29 98ZM35 62L45 61L40 30Z',
 B:'M4 99L2 5Q75 -14 71 24Q70 42 55 47Q77 51 74 72Q72 103 4 99ZM32 20V41Q46 40 45 28Q44 19 32 20M32 58L33 81Q48 80 47 68Q47 58 32 58',
 E:'M2 3L65 0L62 25L32 24L32 38L58 36L56 59L31 60L32 76L67 71L65 96L2 100Z',
 Y:'M0 2L32 0L42 36L52 1L81 2L55 62L55 100L24 98L26 61Z',
 R:'M3 5Q74 -13 74 26Q75 49 54 54L81 96L47 100L33 62L32 98L3 100ZM31 20V43Q47 43 46 28Q45 19 31 20',
 O:'M41 0C91 -3 91 99 40 100C-16 100 -9 1 41 0ZM40 22C31 21 30 79 40 78C51 77 49 23 40 22',
 D:'M3 3Q79 -13 79 49Q78 106 4 99ZM33 22L33 78Q49 76 48 47Q47 22 33 22',
 K:'M2 1L33 2L32 39L49 1L80 0L54 46L83 96L49 100L32 60L33 98L3 100Z',
 I:'M2 2L36 0L34 97L4 100Z',
 L:'M3 0L34 2L32 74L61 70L64 97L1 100Z'
}
function word(str,x,y,z,v,color,bend){
 const items=[]
 let wide=0
 for(const ch of str){
  const w=({E:67,I:36,L:64,B:74})[ch]||80
  items.push([ch,wide+w/2,w]);wide+=w+3
 }
 at(x,y,z,v,-.07)
 for(const [off,f,b,stroke] of [[10,ink,ink,17],[4,paper,paper,15],[0,ink,ink,11],[0,color,null,0]]){
  for(const [ch,x,w] of items){
   const u=x/wide-.5
   at(x-wide/2,off+bend*u*u,1,1,2*bend*u/wide)
   c.transform(1,0,-.065,1,-w/2+3,-50)
   let p=paths.get(ch)
   if(!p){p=new Path2D(letters[ch]);paths.set(ch,p)}
   if(b){c.strokeStyle=b;c.lineWidth=stroke;c.stroke(p)}
   c.fillStyle=f;c.fill(p,'evenodd')
   end()
  }
 }
 end()
}
function titleArt(){
 const x=W*.49,h=portrait?263:H*.233,z=portrait?.985:min(1.16,H/547)
 at(x,h,z,z)
 word('ABBEY',-15,-57,1.24,1.04,gold,72)
 word('ROADKILL',0,46,1,.99,fire,49)
 for(const side of [-1,1]){
  at(side*294,-53-side*7,side,1,.17*side)
  path('M-30 23L18 -51L15 -12L66 -28L35 3L65 13Z',gold,ink,5)
  path('M14 37L73 34L26 49Z',fire,ink,4)
  end()
 }
 end()
}
function resize(){
 const b=stage.getBoundingClientRect()
 if(!b.width||!b.height)return
 const width=b.width/b.height<1.35?820:1120,height=Math.round(width*b.height/b.width)
 const ratio=min(1.6,max(.85,b.width*(window.devicePixelRatio||1)/width))
 if(sky&&W===width&&H===height&&D===ratio)return
 W=width;H=height;D=ratio;portrait=W===820;F=H-(portrait?144:98)
 stage.width=Math.ceil(W*D);stage.height=Math.ceil(H*D)
 ctx.setTransform(stage.width/W,0,0,stage.height/H,0,0)
 ctx.lineJoin=ctx.lineCap='round'
 sky=layer(W,H,city);twilight=layer(W,H,r=>city(r,true));street=layer(240,H,railing)
 logo=layer(W,H,titleArt)
 texture=layer(W,H,r=>{
  for(let j=0;j<H;j+=5)for(let i=0;i<W;i+=5){
   dot(i+(j%2)*2.5,j,.3+r()*.94,'#38123e2a')
  }
  for(let j=0;j<13000;j++)rect(r()*W,r()*H,r()*4,.95,r()<.5?'#fff9d044':'#3b163833')
 },1)
}
function poster(t){
 landscape(0)
 c.drawImage(logo,0,0,W,H)
 if(portrait){
  at(W*.48,465,1,1,-.065)
  path('M-272 -28Q0 -44 276 -28L265 -2L278 24Q0 11 -272 28L-258 1Z',ink)
  label('THE FAB FOUR',-144,-4,35,paper)
  label('VS',-23,-6,27,gold)
  label('THE ROLLING STONES',118,-5,33,paper)
  end()
 }
 const u=portrait?1.29:min(1.5,H/390)
 for(let i=0;i<4;i++){
  const x=W*(.32+i*.172),q=t*7.6+i*.63
  dot(x,F+8,40*u,'#23132fa1',8*u)
  bug(i,x,F+2+5*sin(i*2),u,q)
 }
 const s=portrait?1.82:min(2.22,H/267)
 dot(W*.131,F+5,49*s,'#24182e99',9*s)
 at(W*.134,F-46*s+3*sin(9*t),-1,1,-.15)
 stone(0,0,s,t,false);end()
 for(let i=0;i<3;i++)line(6,F-56*s+19*i,W*.05-8*i,F-56*s+19*i,paper,5)
 for(const [x,y] of [[.12,.35],[.19,.16],[.84,.34],[.88,.12]]){
  sparkle(W*x,H*y,1+.42*sin(t*5+x*44),ink,.22);sparkle(W*x,H*y,.7+.3*sin(t*5+x*44),paper,.22)
 }
 c.drawImage(texture,0,0,W,H)
}

// One clock drives the music, obstacle spacing and four delayed copies
// of a gesture. Changing orientation changes the stride, never the beat.
const beat=60/132
const sides=[
 ['TWIST AND SHOUT','JJJDJD',4],
 ['HERE COMES THE TON','DJJDDJ',3.5],
 ['GIMME SHELTER','JDJBDJ',3],
 ['A HARD DAY’S NIGHT','DJBJDB',2.5]
]
const score=[]
let bar=6
for(const [act,[,pattern,gap]] of sides.entries()){
 for(const key of pattern){
  score.push({key,act,due:bar*beat})
  bar+=gap
 }
 bar+=3
}
const lastNote=score.at(-1).due
let mode='off',run=0,points,best=0,lives,streak,cleared,steps,rocks,travel,flash,notice,
    sparks,muted=false,reduced=false,raf=0,last,remaining,index,hitAt,drum,finishAt
function lag(act){return .265-act*.022}
function stride(){return portrait?89:106}
function front(){return (portrait?69:99)+3*stride()}
function setup(){
 run=points=streak=cleared=travel=flash=index=0
 lives=3;steps=[];sparks=[];notice=null;hitAt=-3;finishAt=Infinity;drum=-1
 rocks=score.map(r=>({...r,hit:false,passed:false}))
}
function pose(time){
 for(let n=steps.length-1;n>=0;n--){
  const a=steps[n],f=(time-a.when)/.94
  if(f<0){
   if(time>=a.pressed&&f>-.22)return {up:0,bow:.3*sin(-f*PI/.22)}
   continue
  }
  if(f>=1)break
  if(a.duck)return {up:0,bow:smooth(f/.16)*smooth((1-f)/.16)}
  return {up:4*f*(1-f),bow:0}
 }
 return {up:0,bow:0}
}
function move(duck){
 if(mode!=='play'||!lives||run>=lastNote)return
 const next=rocks.find(a=>a.due>run)
 const cue=next&&next.due-run<=1.09
 // A slightly early press waits at the kerb. A second press can change
 // the move before takeoff. Once airborne, no double jump is possible.
 if(steps.at(-1)?.when>run)steps.pop()
 const free=(steps.at(-1)?.when??-2)+.94
 if(free>run+.17&&(!cue||free>next.due-.2))return
 const when=max(run,free,cue?next.due-.72:run)
 steps.push({duck,when,pressed:run})
 fx(duck?'down':'hop')
 const b=$(duck?'aDuck':'aJump')
 b.classList.add('hit');b.release=run+.14
}
function shout(text,color,time=.86){notice={text,color,start:run,time}}
function pop(x,y,hot){
 if(reduced)return
 for(let i=0;i<14;i++){
  const angle=i*2.4,speed=85+Math.random()*260
  sparks.push({x,y,u:cos(angle)*speed,v:sin(angle)*speed-90,t:0,f:hot?[pink,fire,gold][i%3]:[mint,gold,paper][i%3]})
 }
}
function finish(won){
 best=max(points,best)
 try{localStorage.empAbbeyBest=String(best)}catch{}
 show(won?'won':'lost');fx(won?'win':'lose')
}
function tick(dt){
 if(mode!=='play')return
 run+=dt;flash=max(0,flash-dt*3.2)
 for(const id of ['aJump','aDuck'])if($(id).release<run){
  $(id).classList.remove('hit');$(id).release=Infinity
 }
 for(const p of sparks){p.t+=dt;p.x+=dt*p.u;p.y+=dt*p.v;p.v+=600*dt}
 sparks=sparks.filter(p=>p.t<.52)
 if(run>=finishAt){finish(!!lives);return}
 if(!lives)return
 const target=rocks[index]
 const act=target?.act??3
 travel+=stride()/lag(act)*.68*dt
 const pulse=floor(run*2/beat)
 if(pulse>drum){drum=pulse;music(pulse)}
 if(!index&&run<dt*1.1)shout(sides[0][0],gold,1.38)
 // Each player meets the same rock one stride later. Check the centre
 // of each crossing and count a collision only once per stone.
 for(const a of rocks){
  if(a.due-run>dt)break
  if(a.hit||a.passed)continue
  const wait=lag(a.act)
  for(let k=0;k<4;k++){
   const time=a.due+k*wait
   if(run<time||run-dt>=time)continue
   const p=pose(time-k*wait),fly=a.key==='D',big=a.key==='B'
   if(fly?p.bow<.82:p.up<(big?.62:.47)){
    a.hit=true;hitAt=run;lives--;flash=1;streak=0
    pop(front(),F-70,true);fx('bonk')
    shout(['OUCH!','HELP!','NO SATISFACTION!'][2-lives],pink)
    if(!lives)finishAt=run+.62
    break
   }
   if(!k){
    const used=steps[steps.length-1]
    a.perfect=abs(time-used.when-.47)<.095
   }
   if(k===3){
    a.passed=true;streak++;cleared++
    const extra=streak%4===0
    const value=(big?200:100)+(a.perfect?50:0)+(extra?250:0)
    points+=value
    if(extra&&lives<3){lives++;shout('GET BACK!  +1 LIFE',mint)}
    else if(extra)shout('FAB FOUR!  +'+value,gold)
    else shout((a.perfect?'GROOVY!  +':'+')+value,a.perfect?gold:paper,.56)
    pop(front()-3*stride(),F-124,false);fx(extra?'fab':'coin')
   }
  }
 }
 if(target&&run>=target.due+3*lag(act)){
  index++
  if(index===rocks.length){if(lives)finishAt=run+.86}
  else if(rocks[index].act!==act)shout(sides[act+1][0],gold,1.42)
 }
}
function heart(x,y,s,f){
 at(x,y,s);path('M0 17C-40 -8 -12 -29 0 -13C12 -29 40 -8 0 17Z',f,ink,3)
 if(f===pink)line(-11,-8,-8,-11,paper,3)
 end()
}
function plaque(text,x,y,sz,col){
 at(x,y,1,1,-.045)
 c.font='700 '+sz+'px Cond,sans-serif'
 const w=c.measureText(text).width/2+sz*.54
 rect(-w+4,-sz*.68+6,w*2,sz*1.36,ink)
 rect(-w,-sz*.68,w*2,sz*1.36,col)
 c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(-w,-sz*.68,w*2,sz*1.36)
 label(text,0,-1,sz,ink)
 end()
}
function hud(){
 const y=portrait?61:43
 rect(0,0,W,y*2,ink)
 rect(0,y*2,W,5,gold)
 const act=rocks[index]?.act??3
 const size=portrait?1.18:1
 for(let j=0;j<3;j++)heart(38*size+j*47*size,y,size,j<lives?pink:'#604258')
 label('TRACK '+(act+1)+' / 4',W/2,y*.68,portrait?36:27,paper)
 for(let k=0;k<6;k++)rect(W/2-108+37*k,1.32*y,31,10,rocks[act*6+k].passed?mint:rocks[act*6+k].hit?fire:'#65526c')
 label(String(points).padStart(5,'0'),W-26,y,portrait?56:46,gold,0,'right')
 if(notice&&run-notice.start<notice.time){
  const age=run-notice.start
  at(W/2,portrait?225:147,1+(reduced?0:.09*sin(age*29)*max(0,1-age*4)))
  plaque(notice.text,0,0,portrait?46:37,notice.color);end()
 }
}
function obstacle(a){
 const t=a.due-run,v=stride()/lag(a.act),x=front()+v*t
 if(x>W+132||x< -118)return
 const fly=a.key==='D',big=a.key==='B'
 const s=big?1.47:fly?.90:1.06
 const y=F-(fly?152+6*sin(12*t):s*44+abs(sin(13*t))*5)
 dot(x,F+3,s*42,'#180e2e80',fly?5:10)
 if(!reduced)for(let i=0;i<4;i++){
  let u=(run*3+i*.26)%1
  line(x+35*s+55*u,y+i*13-18,x+40*s+97*u,y+i*13-18,paper,3*(1-u)+1)
 }
 // Let the face hang for a beat between somersaults. The outside
 // of the rock keeps spinning while the tongue catches up.
 const turns=(front()-x)/(355*s)+.23
 const angle=fly||reduced?0:-2*PI*smooth((turns-floor(turns)-.43)/.57)
 at(x,y,1,1,angle)
 dot(0,0,48*s,paper)
 stone(0,0,s,run*1.5,fly,a.act%2)
 end()
 if(t<1.09&&t>.015&&!a.hit){
  const yy=y-(fly?115:big?133:111)
  const color=fly?mint:gold
  const xx=min(W-86,x)
  plaque(fly?'DUCK':big?'JUMP!':'JUMP',xx,yy,portrait?39:32,color)
  at(xx,yy+47,1,fly?1:-1)
  path('M-20 -6L0 9L20 -6',null,ink,15)
  path('M-20 -6L0 9L20 -6',null,color,7);end()
 }
}
function playfield(){
 const dx=reduced?0:flash*6*sin(run*69)
 if(dx)rect(0,0,W,H,ink)
 at(dx,0)
 landscape(reduced?0:travel,true)
 for(const a of rocks)if(a.key==='D')obstacle(a)
 const a=rocks[index]||rocks.at(-1)
 for(let k=3;k>=0;k--){
  const x=front()-stride()*k
  const delta=k*lag(a.act)
  const hurt=clamp(1-abs(run-hitAt-delta-.15)*4)
  const p=pose(run-delta),lift=p.up*211
  dot(x,F+5,37-17*p.up,'#23132890',9-5*p.up)
  bug(3-k,x,F-lift,portrait?.99:1.08,run*8.4+k*.73,p.up,max(p.bow,hurt),hurt)
 }
 for(const a of rocks)if(a.key!=='D')obstacle(a)
 for(const p of sparks)sparkle(p.x,p.y,1-p.t/.52,p.f,p.t*9)
 end()
 if(flash&&!reduced)rect(0,0,W,H,'rgba(255,64,52,'+flash*.22+')')
 hud()
 c.drawImage(texture,0,0,W,H)
}
function result(){
 const won=mode==='won',pause=mode==='pause'
 const y=H*.44
 rect(0,0,W,H,'#190c28bd')
 at(W/2,y,portrait?.89:1,portrait?.89:1,-.05)
 path('M-362 -122L357 -122L370 117L-357 128Z',paper,ink,9)
 path('M-337 -98H335L341 97L-335 103Z',null,fire,3)
 label(pause?'INTERMISSION':won?'STILL TOGETHER!':'THE BAND SPLIT UP',0,-38,76,ink)
 const line2=pause?'THE DRUMMER NEEDS A LOO BREAK.':won?(cleared===24?'24 STONES. ONE VERY TIRED DRUMMER.':'THEY GOT BY WITH A LITTLE HELP.'):'ANOTHER HIT SINGLE.'
 label(line2,0,44,37,'#ad2f35')
 for(const k of [-1,1])flower(k*343,k*93,1.85,pink,.3*k)
 end()
 if(!pause)plaque(points+' PTS     /     BEST '+best,W/2,y+173,37,gold)
}
function paint(){
 if(!sky)return
 if(mode==='intro'){poster(run);return}
 playfield()
 if(mode!=='play')result()
}

// Transport. A short plucked envelope, alternating bass, offbeat chords,
// snare and tambourine. The music and effects share one disposable bus.
let audio,bus,hiss
function quiet(){
 if(bus){
  const old=bus
  old.gain.setTargetAtTime(0,audio.currentTime,.008)
  setTimeout(()=>old.disconnect(),85)
  bus=null
 }
}
function wake(){
 if(muted)return
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   const n=floor(audio.sampleRate*.16)
   hiss=audio.createBuffer(1,n,audio.sampleRate)
   const data=hiss.getChannelData(0)
   for(let i=0;i<n;i++)data[i]=Math.random()*2-1
  }
  if(audio.state!=='running')audio.resume().catch(()=>{})
  if(!bus){bus=audio.createGain();bus.gain.value=.6;bus.connect(audio.destination)}
 }catch{muted=true;soundLabel()}
}
function note(key,duration,gain,wave='triangle',delay=0,bend=0){
 if(!bus)return
 const t=audio.currentTime+delay,env=audio.createGain()
 let src
 if(wave==='noise'){
  src=audio.createBufferSource();src.buffer=hiss
  const filter=audio.createBiquadFilter()
  filter.type='highpass';filter.frequency.value=key
  src.connect(filter).connect(env)
 }else{
  src=audio.createOscillator();src.type=wave
  const hz=440*2**((key-69)/12)
  src.frequency.setValueAtTime(hz,t)
  if(bend)src.frequency.exponentialRampToValueAtTime(hz*2**(bend/12),t+duration*.78)
  src.connect(env)
 }
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain,t+.006)
 env.gain.exponentialRampToValueAtTime(.0001,t+duration)
 env.connect(bus);src.start(t);src.stop(t+duration+.01)
}
function music(n){
 if(!bus)return
 const b=n%8,root=[38,43,38,45,47,43,40,45][floor(n/8)%8]
 if(!(b%2)){
  note(root+[0,7,12,7][b/2],.45,.29)
  if(b%4)note(1550,.15,.13,'noise')
  else note(47,.17,.24,'sine',0,-19)
 }else{
  for(const j of [0,1,2])note(root+24+[0,root===47||root===40?3:4,7][j],.18,.074,'triangle',j*.008)
 }
 note(6700,b%4===3?.135:.062,.074,'noise')
}
function fx(name){
 if(!bus)return
 if(name==='hop')note(61,.26,.18,'triangle',0,15)
 if(name==='down')note(67,.19,.18,'triangle',0,-16)
 if(name==='bonk'){note(48,.32,.22,'sawtooth',0,-17);note(580,.16,.24,'noise')}
 const seq={coin:[79,86],fab:[67,71,74,79],win:[62,69,74,78,81,86],lose:[60,59,58,48]}[name]
 seq?.forEach((key,i)=>note(key,name==='coin'?.18:.43,.15,'triangle',i*(name==='coin'?.054:.1)))
}
function soundLabel(){setLabel($('aMute'),muted?'quiet':'sound',muted?'Turn on sound':'Mute sound')}
function show(value){
 mode=value
 const playing=mode==='play',paused=mode==='pause'
 $('aKeys').hidden=!playing;$('aIntro').hidden=playing
 $('aPause').disabled=!playing&&!paused
 setLabel($('aPause'),paused?'play':'pause',paused?'Resume game':'Pause game')
 if(playing){stage.focus({preventScroll:true});return}
 for(const key of ['aDuck','aJump'])$(key).classList.remove('hit')
 if(paused)quiet()
 start.textContent=mode==='intro'?'Start tour':paused?'Resume':mode==='won'?'Encore':'Reunite'
 $('aTip').textContent=mode==='intro'?'Jump the Rolling Stones. Duck the flying ones. One tap moves all four beetles.':
  paused?(portrait?'Tap left to duck or right to jump. Dodge four in a row to recover a life.':'Jump with ↑ or Space. Duck with ↓. Four clean dodges recover a life.'):
  (mode==='won'?'Tour complete! ':'Tour cancelled. ')+cleared+' dodged · '+points+' points · Best '+best
 start.focus({preventScroll:true})
}
function frame(now){
 raf=0
 if(now-last<(mode==='intro'?30:13)){schedule();return}
 const dt=min(.1,max(0,(now-last)*.001));last=now
 if(mode==='play'){
  remaining+=dt
  while(remaining>=1/120&&mode==='play'){tick(1/120);remaining-=1/120}
 }else if(mode==='intro'&&!reduced)run+=dt
 paint();schedule()
}
function schedule(){
 if(!raf&&!document.hidden&&(mode==='play'||mode==='intro'&&!reduced))raf=requestAnimationFrame(frame)
}
function go(){
 if(mode==='off'||mode==='play')return
 if(mode!=='pause'){quiet();setup()}
 wake();last=performance.now();remaining=0;show('play');paint();schedule()
}
function pause(){
 if(mode==='pause')go()
 else if(mode==='play'){show('pause');paint()}
}
function suspend(){if(mode==='play')pause();else quiet()}
function launch(r){
 reduced=r;run=.75
 try{best=Number(localStorage.empAbbeyBest)||0;muted=localStorage.empAbbeyMute==='yes'}catch{}
 soundLabel();show('intro');resize();paint();last=performance.now();schedule()
}
function destroy(){
 mode='off';cancelAnimationFrame(raf);raf=0;quiet()
 sky=twilight=street=texture=logo=null;stage.width=stage.height=1
}
start.onclick=go
$('aPause').onclick=pause
$('aMute').onclick=()=>{
 muted=!muted
 try{localStorage.empAbbeyMute=muted?'yes':'no'}catch{}
 soundLabel()
 if(muted)quiet()
 else if(mode==='play'){wake();fx('coin')}
 if(mode==='play')stage.focus({preventScroll:true})
}
for(const id of ['aDuck','aJump']){
 const b=$(id)
 b.onpointerdown=e=>{if(e.button===0){e.preventDefault();move(id==='aDuck')}}
 b.onclick=e=>{if(!e.detail)move(id==='aDuck')}
}
stage.onpointerdown=e=>{
 if(mode!=='play'||e.button!==0)return
 e.preventDefault()
 const b=stage.getBoundingClientRect()
 move(e.clientX<b.left+b.width/2)
}
stage.oncontextmenu=e=>e.preventDefault()
document.addEventListener('keydown',e=>{
 if(mode==='off'||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
 if(e.code==='Space'&&e.target.tagName==='BUTTON')return
 if(!['Space','KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
 e.preventDefault()
 if(e.repeat)return
 if(mode==='play')move(['ArrowLeft','ArrowDown','KeyS'].includes(e.code))
 else if(e.code==='Space')go()
})
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else schedule()})
new ResizeObserver(()=>{if(mode!=='off'){resize();paint()}}).observe(stage)
return {launch,destroy}
})()
