// RIFF MORTIS • a midnight show for two hands
const riffMortis=(()=>{
'use strict'
const el=id=>document.getElementById(id), canvas=el('rStage'), box=el('riff'), start=el('rStart'), deck=el('rKeys')
const ctx=canvas.getContext('2d',{alpha:false})
let c=ctx,W=1000,H=520,X=500,F=424,D=1,bg,fg,scale=1
const pi=Math.PI, sin=Math.sin, cos=Math.cos, min=Math.min,max=Math.max,abs=Math.abs,rand=Math.random,clamp=x=>max(0,min(1,x))
const K='#150e28',cream='#fff0bd',gold='#ffcc42',pink='#ff4173',lime='#c4ff42',ice='#7cfaff',grape='#53204e'
const paths=new Map()
function ink(d,f,s=K,w=3){
 let p=paths.get(d);if(!p){p=new Path2D(d);paths.set(d,p)}
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function dot(x,y,r,f,h=r,s,w=2,a=0){
 c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,h,a,0,pi*2);c.fill()
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
}
function line(x,y,b,d,f,w=2){c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(b,d);c.stroke()}
function at(x,y,sx=1,sy=sx,r=0){c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(sx,sy)}
function end(){c.restore()}
function grad(y,Y,...colors){
 const g=c.createLinearGradient(0,y,0,Y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');dot(x,y,r,g)}
function label(t,x,y,size,col=cream,stroke=4,align='center',font='Cond'){
 c.textAlign=align;c.textBaseline='middle';c.font='700 '+size+'px '+font+',sans-serif'
 if(stroke){c.lineWidth=stroke;c.strokeStyle=K;c.strokeText(t,x,y)}
 c.fillStyle=col;c.fillText(t,x,y)
}
function noise(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function layer(fn){
 const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height
 c=layer.getContext('2d');c.scale(D,D);c.lineJoin=c.lineCap='round'
 fn(noise(2255));c=ctx;return layer
}
function cross(x,y,s,r,color){
 at(x,y,s,s,r);ink('M-5 0L-6 -34L-17 -34L-18 -44L-6 -44L-6 -57L5 -57L5 -44L17 -44L17 -34L5 -34L6 0Z',color,null);end()
}
function castle(x,y,s){
 at(x,y,s,abs(s))
 ink('M-87 10L-84 -68L-100 -68L-71 -106L-68 -141L-62 -103L-47 -87L-44 -120L-52 -119L-28 -180L-25 -221L-20 -181L-1 -124L-8 -124L-7 -81L12 -98L18 -152L13 -151L35 -193L39 -228L42 -196L61 -149L53 -150L52 -90L67 -115L68 -129L89 -83L83 -84L83 6Z','#351437',null)
 for(const [a,b] of [[-30,-118],[-20,-118],[30,-148],[42,-148],[30,-115],[-74,-61],[0,-67],[10,-67],[67,-75]]){
  dot(a,b,2.7,'#ffbb5b',5);rect(a-2.7,b,5.4,9,'#ff9455')
 }
 cross(-25,-192,.47,0,'#351437');end()
}
function tree(x,y,s){
 at(x,y,s,abs(s))
 ink('M-30 10Q-6 -59 -20 -131L-41 -182L-40 -224L-58 -258L-35 -236L-32 -190L-11 -163L-1 -213L-17 -261L-8 -302L-7 -266L12 -219L49 -242L68 -276L75 -310L76 -280L110 -305L79 -268L58 -236L16 -198L3 -139L42 -161L64 -206L106 -213L130 -232L113 -207L73 -197L57 -167L92 -176L112 -163L88 -168L46 -151L4 -111Q-1 -40 36 6Z','#1e112f',null)
 ink('M47 -239L29 -273L30 -295L35 -274L55 -244M74 -201L83 -236L89 -212M9 -205L16 -262L21 -220M100 -209L123 -189L109 -210','#1e112f',null)
 end()
}
function scene(r){
 rect(0,0,W,H,grad(0,390,'#130e32','#43205c','#9b3163','#ff624d','#ffc259'))
 for(let i=0;i<190;i++){let x=r()*W,y=r()*236;dot(x,y,.25+r()*1.15,'#ffe9c3aa');if(i%14===0){line(x-3,y,x+3,y,cream,.8);line(x,y-4,x,y+4,cream,.8)}}
 const mx=X+.256*W,my=155,mr=min(100,W*.15)
 glow(mx,my,mr*2.2,'#ff7050')
 for(let k=3;k>0;k--)dot(mx,my,mr+k*7,'#ffb05012',mr+k*7,'#ff8e4f4d',1)
 dot(mx,my,mr,grad(my-mr,my+mr,'#fffbd2','#ffdf8b','#ff8746'),mr,'#ffe8a2',2)
 for(let i=0;i<52;i++){let a=r()*6.28,b=mr*.83*Math.sqrt(r());dot(mx+b*cos(a),my+b*sin(a),r()*11,'#e5754a29')}
 // Thin horizontal cloud banks streak across the moon.
 for(let i=0;i<27;i++){
  let x=r()*W,y=50+r()*213
  at(x,y,.35+r()*1.45,.3+r()*.55)
  ink('M-141 0Q-101 -3 -82 -8Q-71 -18 -45 -14Q-21 -42 10 -16Q29 -20 35 -9L126 -5L74 0L14 2L44 8L-62 6L-22 2Z',i%3?'#60205870':'#390f447e',null)
  line(-93,1,-26,1,'#ff92767a',1.8);end()
 }
 for(let i=0;i<3;i++){
  c.fillStyle=['#b23959','#7c2854','#57204c'][i];c.beginPath();c.moveTo(0,393)
  for(let j=0;j<W+12;j+=11)c.lineTo(j,261+i*25+sin(j/59+i*4)*19+sin(j/25+i)*9-r()*7)
  c.lineTo(W,393);c.fill()
 }
 castle(W*.155,317,.86)
 for(let i=0;i<44;i++){const x=r()*W;cross(x,330+sin(x*.021)*12,.3+r()*.64,r()*.6-.3,'#472048')}
 tree(6,340,.94);tree(W,348,-.8)
 for(let x=-4;x<W+15;x+=19){
  const h=333+sin(.013*x)*9
  line(x,h+36,x,h-30,K,3);dot(x,h-32,3,K,7);line(x,h-41,x,h-32,K,1)
  for(const y of [-16,0])line(x,h+y,x+19,333+sin(.013*(x+19))*9+y,K,3)
 }
 for(let i=0;i<27;i++){
  const x=r()*W;at(x,377,.45+r()*.68,.65+r()*.48,(r()-.5)*.45)
  ink('M-22 0L-20 -55Q-16 -78 2 -76Q21 -75 22 -55L24 0Z','#271634',K,4)
  ink('M-20 -44Q-23 -78 5 -74Q-16 -69 -14 -48L-17 -16Z','#743259',null)
  cross(0,-22,.55,0,K);end()
 }
 // Strings of tungsten bulbs, vanishing into the old theatre wings.
 for(const side of [-1,1]){
  at(side===1?0:W,0,side,1)
  for(let i=0;i<16;i++){
   const x=W*i/30,h=39+sin(i/15*pi)*36-i*3.5
   line(x,h,x+W/30,39+sin((i+1)/15*pi)*36-(i+1)*3.5,K,2)
   rect(x-3,h-1,6,9,K);glow(x,h+9,18,'#ff8b37c0');dot(x,h+9,3.4,i%3?'#ffdd74':'#ff8377',5)
  }end()
 }
 rect(0,361,W,133,grad(361,472,'#e96652','#733452','#351a39','#25132b'))
 for(let i=-12;i<13;i++)line(X+i*54,362,X+i*126,502,'#220f32',3)
 for(const y of [361,380,407,448,487]){rect(0,y,W,3,K);rect(0,y+3,W,2,'#ff915755')}
 for(let i=0;i<400;i++){let x=r()*W,y=364+r()*123;line(x,y,x+1+r()*30,y,i%2?'#210d2e70':'#ffa06645',.5+r())}
 glow(X,399,210,'#fd54864d')
 for(const side of [-1,1]){
  at(X+side*W*.397,372,side*.91,.91)
  rect(-51,-87,102,87,K);rect(-47,-83,94,78,'#4a2948');rect(-44,-80,88,72,'#211633')
  for(let i=0;i<7;i++)dot(-35+11*i,-74,2.1,i<4?gold:pink)
  for(const x of [-21,21])for(const y of [-51,-21]){
   dot(x,y,16,'#6c3654',16,K,3);dot(x,y,12,'#2d2040');dot(x,y,6,'#170f2b',6,'#96415a',2)
  }
  end()
 }
}
function crowd(r){
 rect(0,495,W,25,K)
 for(let i=0;i<W+64;i+=16){
  let y=480+r()*30
  dot(i,y,16+r()*10,'#100d22',26)
  if(r()>.56){
   at(i-6,y,.58,.53+r()*.43,(r()-.5)*1.25)
   ink('M-8 17L-6 -19Q-24 -39 -20 -42L-23 -61Q-21 -70 -16 -62L-9 -44L-6 -50L1 -51L5 -46L11 -64Q15 -71 17 -62L14 -36L9 -23L9 17Z','#100d22','#ff665679',1.6);end()
  }
 }
}
function bats(t){
 for(let i=0;i<6;i++){
  let x=W*((i*.185+t*.02)%1),y=115+33*sin(t*.91+i*8)+i*10
  at(x,y,.52+.2*sin(i),.6+.24*cos(i*2),sin(i+t)*.27)
  c.scale(1,.7+.46*sin(10*t+i));ink('M0 10Q-8 -1 -14 4Q-16 -6 -27 -5L-34 -14Q-14 -16 -4 -5L-4 -12L1 -8L5 -12L5 -4Q15 -17 33 -16L25 -6Q15 -7 13 3Q6 0 0 10Z',K,null);end()
 }
}

function flash(x,y,size,color=cream){
 at(x,y,size);ink('M0 -1Q.08 -.09 .78 0Q.08 .07 0 1Q-.08 .07 -.78 0Q-.08 -.07 0 -1',color,null);end()
}
function bolt(x,y,s,r,f=gold){
 at(x,y,s,s,r);ink('M4 -27L-15 4L-2 2L-8 25L17 -9L3 -5L15 -27Z',f,K,2.5);end()
}
function boot(x,s,angle,dx,dy){
 at(x,0,s,1,angle)
 // Pivot the flares above the ankles. The heels stay on the floor.
 const shift=s*dx*cos(angle)+dy*sin(angle),rise=dy*cos(angle)-s*dx*sin(angle)
 c.save();c.translate(0,-13);c.transform(1,0,-shift/51,1-rise/51,0,0);c.translate(0,13)
 ink('M-10 -63L16 -65L20 -38L30 -21L36 -12L15 -5L-7 -6L-8 -23L-16 -47Z',cream,K,5)
 ink('M-13 -52L-5 -45L2 -20L13 -8L-6 -6Z','#a47997',null)
 ink('M12 -55L17 -39L30 -21L13 -29L19 -28L12 -40Z',gold,null)
 c.restore()
 ink('M-3 -13L24 -20Q37 -21 39 -14Q53 -15 55 -7L54 -3L31 0L17 -2L-2 -1Z',K,K,3)
 ink('M3 -10L24 -16L13 -11L29 -15L25 -11L45 -11Q51 -11 52 -7L31 -7L10 -6Z','#ad525c',null)
 line(1,-3,46,-4,gold,1.6);end()
}
function noggin(t,howl,flick){
 // The greaser quiff and skull have independent pivots.
 ink('M-31 -37Q-55 -52 -36 -76Q-16 -94 23 -80L44 -73L27 -45L12 -28Z',K,K,6)
 ink('M-26 -30L-26 -17L-17 -4L8 -1L23 -7L29 -20L24 -36Z','#e9ae78',K,4)
 ink('M-27 -27Q-45 -36 -42 -60Q-41 -89 -6 -88Q29 -88 34 -64L34 -43Q40 -33 28 -29L23 -21L6 -19L-5 -25Z',cream,K,4)
 ink('M-36 -65L-9 -75L30 -61L-1 -54L-20 -32L-13 -26L-10 -21L-28 -25L-35 -40Z','#dab187',null)
 ink('M-29 -33Q-20 -22 -9 -28L-3 -24L24 -27Q16 -16 -2 -16L-15 -15Z',K,null)
 ink('M-14 -27L-10 -31Q-1 -23 27 -30L25 -22L12 -18L-2 -18Z','#fff8d1',K,2.5)
 for(let i=0;i<5;i++)line(-6+i*6,-25,-4+i*6,-19-abs(i-2)*.45,K,1.65)
 if(howl){
  ink('M-15 -20Q4 -12 23 -22Q19 1 4 2Q-5 3 -15 -20Z',K,K,2)
  ink('M-7 -8Q-3 -14 1 -11Q7 -15 15 -10Q8 6 -7 -8Z',pink,K,1.8)
  ink('M-10 -9Q4 4 20 -11L16 -2Q5 10 -5 2Z',cream,K,2)
 }
 ink('M11 -38Q5 -33 7 -30L11 -31L15 -30Q17 -33 11 -38Z',K,null)
 // Gold winged shades with scarlet reflected stage lights.
 ink('M-38 -53L-30 -60L8 -53L41 -65L37 -49Q31 -28 17 -39L10 -46L4 -39Q-15 -24 -25 -44L-29 -48Z',gold,K,3.4)
 ink('M-24 -54L5 -50Q1 -37 -11 -38Q-20 -38 -24 -54M14 -50L35 -59Q35 -44 26 -41Q20 -40 14 -50Z',K,null)
 ink('M-20 -52L-3 -49L-14 -48L-9 -45L-15 -42ZM19 -50L32 -56L24 -50L29 -49L22 -45Z','#f63856',null)
 flash(32,-56,7+2*sin(t*5))
 at(-6,-65,1,1,.036*sin(t*6)+flick)
 ink('M-26 24Q-53 15 -44 -8L-52 -5Q-54 -24 -37 -32L-42 -38Q-20 -35 -7 -43C24 -65 50 -54 59 -42Q68 -29 53 -18Q52 -10 41 -8C18 -4 7 -20 -8 -14Q-18 -10 -19 0L-26 -3L-23 21L-31 14Z',K,K,3)
 ink('M-41 -23Q-17 -27 3 -42Q39 -62 52 -36Q31 -51 11 -37Q-21 -18 -41 -23M-41 -7Q-9 -23 0 -24Q-28 -8 -32 4Z','#4c3b7f',null)
 ink('M-25 -28Q-9 -31 3 -41Q25 -56 42 -45Q21 -47 10 -39L16 -40L-1 -30L5 -36Q-5 -30 -25 -28M-42 -16L-22 -20L-36 -14Z','#8881d1',null)
 ink('M15 -25Q53 -6 52 -32Q48 -14 25 -29L38 -24Z','#853859',null)
 end()
}
function guitar(t,bash,sx,sy,lift){
 // A scarlet hollow-body, with a cream pickguard and a moving fretting hand.
 ink('M-40 -17C-34 -43 -15 -31 -2 -27Q6 -23 14 -32Q30 -40 39 -17L38 8Q41 23 28 28C11 34 12 22 4 25Q-17 45 -35 33Q-53 26 -40 -17Z','#761d3c',K,5)
 ink('M-42 -9C-42 -34 -21 -39 -7 -31Q5 -24 15 -35Q29 -46 39 -22L34 -10L39 8Q40 27 21 24Q12 18 4 20Q-19 40 -36 26Q-47 17 -42 -9Z',grad(-36,30,'#ffa133','#ff3d25','#b40c45'),cream,2.7)
 ink('M-36 -10Q-33 -29 -10 -27Q-32 -22 -36 -10M-8 17Q-27 31 -34 15Q-26 20 -8 17Z','#ffbc60',null)
 ink('M0 -13Q9 -27 21 -29L28 9L35 13Q29 20 10 13L-8 11Z',cream,K,1.8)
 ink('M9 -14L106 -14L106 -2L9 0Z','#4c2440',K,3)
 for(let i=14;i<105;i+=8)line(i,-12,i,-3,cream,1)
 for(let i=20;i<105;i+=16)dot(i,-7,1.4,gold)
 ink('M99 -15L122 -20L130 -14L125 -11L129 -6L123 -1L99 -1Z','#da273a',K,3)
 line(104,-9,121,-13,cream,2)
 for(let i=0;i<3;i++){dot(104+i*8,-17-i,2.5,gold,3,K,1.5);dot(104+i*8,-1,2.5,cream,3,K,1.5)}
 for(const x of [-26,-11,6]){rect(x,-16,7,18,K);rect(x+1,-15,4,16,'#edd199')}
 for(const y of [-11,-8,-5])line(-24,y,106,y,'#ffd791',.92)
 for(let i=0;i<3;i++)dot(-23+i*9,14+i%2*3,3.3,gold,3.3,K,1.7)
 at(59+sin(t*7)*5,-3)
 ink('M-11 -7L-13 -19L-7 -21Q-2 -17 0 -8L9 -5L18 -8L15 5L6 11L-6 9Z',cream,K,2.8)
 for(let i=0;i<4;i++)dot(-7+i*6,-4+abs(2-i),3.4,cream,6,K,1.6)
 end()
 // Picking arm pivots at the sleeve and crosses the strings.
 const x=-11+sin(t*8)*3,y=-13+18*bash+4*sin(t*12)
 const ey=-20+24*lift
 line(sx,sy,-49,ey,K,23);line(sx,sy,-49,ey,cream,16)
 line(-49,ey,x,y,K,20);line(-49,ey,x,y,'#e3c397',14)
 line(-47,ey-3,x-6,y-4,cream,7)
 for(let j=0;j<3;j++){
  const k=.34+j*.18
  dot(-49+(sx+49)*k,ey+(sy-ey)*k,2,gold,2,K,1)
 }
 at(x,y,1,1,bash*.3)
 ink('M-12 -8L-6 -12L0 -9L-4 8L-12 7Z',gold,K,2)
 ink('M-6 -7Q6 -13 12 -2L7 8L-1 9L-7 5Z',cream,K,2)
 for(let j=0;j<3;j++)line(2+j*3,4-j*2,4+j*3,7-j*2,K,1.4)
 end()
 flash(-33,-20,5+2*cos(t*4))
}
// Five hits earn a hip thrust. Ten earn the encore on the next beat.
let dance=null
function celebrate(){
 if(reduced)return
 let cue=beatIndex
 while(noteTime(cue)<run+.14)cue++
 dance={start:run,cue,again:combo%10===0,side:dir}
}
function ease(v){v=clamp(v);return v*v*(3-2*v)}
function pose(t){
 const peak=noteTime(dance.cue)
 const u=t-peak, v=u-beat
 // Overlap the recoil with the next windup, keeping the scarf a few frames behind.
 const windup=(age,phase)=>ease(age/.095)*(1-ease((phase+.125)/.12))
 const drive=p=>ease((p+.12)/.12)*(1-ease((p-.055)/.185))-.13*ease((p-.16)/.09)*(1-ease((p-.25)/.10))
 const glint=p=>ease((p+.032)/.04)*(1-ease((p-.055)/.135))
 const load=windup(t-dance.start,u)+(dance.again?windup(v+.22,v):0)
 const push=drive(u)+(dance.again?drive(v):0)
 const follow=drive(u-.044)+(dance.again?drive(v-.044):0)
 const spark=glint(u)+(dance.again?glint(v):0)
 return {load,push,follow,spark}
}
function hero(t,x,y,s,dir,hit,power,hurt=0){
 at(x,y,s*dir,s)
 const {load,push,follow,spark}=dance?pose(t):{load:0,push:0,follow:0,spark:0}
 // A new strum can turn the guitar mid-move without teleporting the hips.
 const side=dance?dance.side*dir:1
 const dx=side*(30*push-11*load),dy=13*load-7*push
 const dip=3*sin(t*2*pi/beat)+hit*5
 const lean=side*(.14*load-.49*push)
 dot(0,1,70,'#130a26a1',8)
 boot(-26,-1,.26,dx,dy)
 boot(21,1,-.25,dx,dy)
 at(dx,-56+dip+dy,1,1,-.08+hit*.19-hurt*.3+lean)
 // Streamers and the high collar move behind the playing arm.
 at(-15,-77,1,1,sin(t*9)*.08-hit*.15+.55*(push-follow)-.22*follow)
 ink('M0 2Q-24 -9 -47 3Q-73 13 -93 -3Q-85 17 -62 17L-74 22Q-54 33 -31 18L0 12Z','#cb144a',K,3)
 ink('M-83 6Q-54 24 -38 6L-26 5Q-42 19 -64 15Z','#ff5e48',null)
 end()
 ink('M-30 1L-22 -43L-39 -70L-57 -94L-23 -84L-5 -74L26 -86L44 -97L32 -62L25 -36L39 7L2 1Z',cream,K,4)
 ink('M-32 -73L-47 -87L-15 -77L5 -46L31 -81L20 -46L4 -32Z','#f7af35',K,2.7)
 ink('M-17 -72L4 -72L16 -79L5 -44Z','#d42e48',K,2.8)
 ink('M-32 -72L-24 -36L-7 -11L-23 -4L-28 -13L-19 -41Z','#c08589',null)
 ink('M-25 -15L24 -16L28 -2L-31 -1Z','#ffbb31',K,3)
 for(let i=-2;i<3;i++)dot(i*10,-9,2,K)
 bolt(-21,-49,.46,-.38)
 at(0,-75,1,1,-.1+sin(t*6)*.055+hit*.18+side*(.25*push-.31*follow))
 noggin(t,hit>.28||power||push>.48,side*.16*(follow-push));end()
 const lift=max(0,push*.72+follow*.28)
 const tilt=-.31-.23*hit-(power?.31:0)+.033*sin(7*t)-.82*lean+(side>0?.10:.49)*lift
 const gy=-17-30*lift
 at(-13,gy,1,1,tilt)
 // Work out the sleeves in guitar space so lifting it doesn't lift the shoulders.
 const sleeve=anchor=>[anchor*cos(tilt)-(65+gy)*sin(tilt),-anchor*sin(tilt)-(65+gy)*cos(tilt)]
 const [sx,sy]=sleeve(40),grip=57+sin(t*7)*5,ey=-13+24*lift
 line(sx,sy,40,ey,K,22);line(sx,sy,40,ey,cream,15)
 line(40,ey,grip,2,K,18);line(40,ey,grip,2,gold,11)
 guitar(t,hit,...sleeve(-15),lift);end()
 if(spark>0)flash(side*20,-9,16*spark)
 end()
 if(spark>0){
  at(dx+side*36,-57+dy+dip,side*spark,spark)
  ink('M6 -8L28 -28L36 -18ZM10 1L48 -6L46 6ZM5 9L34 17L28 27Z',gold,K,2.7)
  flash(44,-21,11,cream);end()
 }
 end()
}


function dead(t,x,y,z,side,type,hit=0,dead=0){
 const boss=type===3,shade=['#378578','#9274b9','#b84983','#419faa'][type],skin=['#9ce451','#dcbbff','#ff9a90','#67f7c9'][type],shirt=['#5e4cac','#346383','#942a64','#c2354a'][type]
 const beat=t*(type===2?12:6.9),step=sin(beat),bob=4*abs(step)
 at(x,y,z*-side,z)
 dot(0,1,42,'#10052190',7)
 at(0,-5-bob-dead*63,1,1,-hit*.32-dead*2.2)
 for(let j of [1,-1]){
  at(0,-45,1,1,.55*step*j)
  ink('M-13 -7L11 0L8 20L15 35L10 40L-7 36L-13 26Z',j===1?'#544574':'#302447',K,4)
  ink('M-7 35L9 35Q29 33 30 45L-9 46Z',K,K,3)
  line(-6,44,24,44,'#97576f',2);end()
 }
 at(-1,-43,1,1,.12+.08*step)
 ink('M-20 3L-30 -8L-22 -26Q-21 -51 -4 -55L20 -51L26 -22L19 -20L24 1L9 -5L-1 2L-10 -7Z',shirt,K,4)
 ink('M-16 -43L8 -24L17 -43L15 -6L-2 -10L-12 -23Z','#312040',null)
 ink('M-6 -49L5 -47L15 -49L8 -16Z','#f0dca3',K,2)
 line(0,-39,6,-18,pink,4)
 for(let j of [-1,1]){
  at(j===-1?10:-13,-37+j*3,1,1,.035+.17*step*j+hit*.7)
  ink('M9 -2L44 1L57 -4Q65 -6 69 1L68 9L63 5L61 13L55 8L50 16L43 11L17 14Z',j<0?shade:skin,K,3.2)
  ink('M-6 -6L17 -8L23 -2L20 4L28 12L8 13L-1 16Z',shirt,K,3)
  line(3,-4,14,-4,'#ff998177',3);line(27,8,41,7,shade,3);end()
 }
 // Crooked jaw, eyeballs, and glued-on stage costumes.
 at(9,-49+step*2,1,1,sin(beat+.4)*.13-hit*.35)
 ink('M-26 -20Q-37 -21 -34 -32Q-33 -35 -28 -33Q-36 -67 0 -65Q32 -63 32 -31L36 -23L28 -20L28 -3Q12 11 -6 3L-23 -7Z',skin,K,4)
 ink('M-27 -51Q-24 -37 -16 -35L-5 -30L-14 -20L0 -13L15 2L-7 1L-21 -9L-31 -30Z',shade,null)
 ink('M-13 -16Q0 -26 30 -17L28 -6Q10 5 -5 -2L-10 -9Z',K,K,2)
 for(let i=0;i<4;i++){rect(-6+i*9,-16+(i%2)*2,5,4+(i%3),cream);if(i%2)rect(-8+i*8,-6,5,5,cream)}
 if(type===0||boss){ink('M2 -4Q8 -2 14 -6Q20 11 11 14Q4 15 5 7Z','#fa4674',K,2);line(10,2,11,7,'#9f2041',1.4)}
 for(let j of [-1,1]){
  const a=8+j*14,b=-36+3*j
  dot(a,b,j>0?10:13,shade,j>0?13:15)
  dot(a,b-3,j>0?9:12,hit>.4?cream:'#fff4a3',j>0?11:13,K,3)
  dot(a+4,b-3,4,'#fa4b35',5);dot(a+5,b-3,2.4,K,3)
  if(boss||type===2)line(a-j*10,b-8,a+j*10,b-20,K,6)
 }
 ink('M12 -27L16 -23L8 -23Z',K,K,1.7)
 line(-23,-24,-15,-29,K,1.7);line(-23,-28,-19,-23,K,1.2)
 if(type===0){ink('M-27 -45L-36 -62L-24 -59L-30 -73L-10 -62L-3 -71L17 -61L24 -54L13 -57L-4 -55L-17 -59Z','#362044',K,3)}
 if(type===1){
  ink('M-28 -44L-39 -69Q-38 -88 -21 -88Q0 -82 28 -92L24 -63L40 -58L17 -52L-14 -51L-46 -38Z','#402e66',K,4)
  ink('M-33 -63L26 -72L25 -62L-32 -53Z',pink,K,2);dot(-15,-65,5,gold,5,K,2)
 }
 if(type===2)ink('M-24 -46L-49 -67L-19 -61L-38 -87L-7 -69L-14 -92L9 -67L22 -83L23 -58L10 -53Z',pink,K,4)
 if(boss){
  ink('M-30 -49L-42 -90L-19 -74L-13 -100L3 -78L20 -102L23 -74L41 -88L28 -54Z',gold,K,4)
  ink('M-31 -64L32 -69L29 -56L-29 -51Z','#f89724',K,2)
  for(let k=-1;k<=1;k++)dot(k*20,-60-k*2,4,k?ice:pink,5,K,1.4)
  flash(-12,-90,8)
 }
 end();end();end();end()
}
// Two rows of hand-cut marquee letters. Each key has a 50 × 76 face.
const glyph={
 R:'M0 76L2 1Q48 -5 48 20Q49 36 36 42L51 74L30 77L19 49L18 76ZM19 14L19 32Q33 30 31 20Q30 14 19 14Z',
 I:'M0 0H26L22 76H2Z',
 F:'M0 2L46 0L45 17L20 18V33L40 31L38 48L19 49L17 76L1 74Z',
 M:'M0 77L2 2L19 1L31 31L42 0L60 2L61 75H42V40L30 63L18 42V76Z',
 O:'M-1 37Q-1 0 24 0Q51 -1 51 36Q51 77 25 77Q-1 77 -1 37ZM18 38Q18 61 25 61Q33 60 32 37Q32 15 25 15Q18 16 18 38Z',
 T:'M0 0L50 1L49 18L34 17L35 75L14 77L16 18L1 19Z',
 S:'M46 23L30 24Q29 10 21 15Q13 21 32 31Q53 43 45 64Q39 79 19 76Q-3 75 0 49L17 47Q18 66 27 60Q33 53 12 40Q-6 29 2 13Q7 -1 26 0Q48 0 46 23Z'
}
function logo(){
 const letters=[]
 for(const [str,widths,sy,y,sx] of [['RIFF',[50,26,46,46],.88,0,1.08],['MORTIS',[62,53,50,51,26,47],1,69,1]]){
  let x=-.5*widths.reduce((a,b)=>a+b+4,0)
  Array.from(str).forEach((v,i)=>{letters.push([new Path2D(glyph[v]),x*sx,y+(i%2)*2,sx,sy,i]);x+=widths[i]+4})
 }
 for(let pass=0;pass<5;pass++){
  for(const [p,x,y,sx,sy,i] of letters){
   at(x,y+[8,6,2,0,0][pass],sx,sy,(i%3-1)*.035)
   c.strokeStyle=[K,'#a12848',K,K,y<10?cream:'#edffa8'][pass];c.lineWidth=[14,9,9,6,1.3][pass];c.stroke(p)
   c.fillStyle=pass<4?c.strokeStyle:y<10?grad(0,72,'#ffffdb','#ffdb5d','#ff7139'):grad(0,76,'#f2ff93','#c1fb3c','#68b825')
   c.fill(p,'evenodd');end()
  }
 }
 for(let j of [-1,1]){at(j*139,35,j,1);bolt(0,0,1.24,.45);line(15,9,47,-6,gold,4);line(19,14,41,9,pink,3);end()}
}


let mode='off',reduced=false,frame=0,last=0,t=0,run=0,stepper=0,points=0,best=0,hearts=3,combo=0,charge=0
let wave=0,index=0,next=0,dir=1,bash=0,hurt=0,shake=0,cool=0,solo=0,message='',msgTime=0
let mob=[],sparks=[],rings=[],words=[],beatIndex=0,kills=0
function resize(){
 const bounds=canvas.getBoundingClientRect()
 if(!bounds.width||!bounds.height)return
 W=Math.round(bounds.width/bounds.height*H);X=W/2;scale=min(1.05,W/715)
 D=min(2.3,max(1,window.devicePixelRatio*bounds.height/H))
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D)
 bg=layer(scene);fg=layer(crowd)
 ctx.setTransform(D,0,0,D,0,0);ctx.lineJoin=ctx.lineCap='round'
}
function titleScene(){
 const z=min(1.012,W/611), gap=min(W*.288,230)
 for(const side of [1,-1]){
  dead(t+side,X+side*gap*1.65,409,z*.88,side,side===1?0:2)
  dead(t+side*3,X+side*gap,434,z*1.17,side,side===1?2:0)
 }
 glow(X,304,230,'#ffcc473f')
 for(let i=0;i<6;i++){
  const side=i%2?-1:1, u=(t*.37+i*.18)%1
  at(X+side*z*(89+72*u+11*sin(u*7+i)),315-135*u,z*.72,z*.72,-.32+u*.52)
  c.globalAlpha=sin(u*pi)
  const color=i%3?gold:ice
  dot(-4,2,7,color,5,K,2,-.34);line(1,1,1,-19,K,6);line(1,1,1,-19,color,3)
  ink('M0 -21Q16 -17 10 -9L0 -14Z',color,K,1.6)
  end()
 }
 hero(t,X,444,z,1,(1+sin(t*6))*.28,false)
 const f=min(.95,W/490)
 at(X,23+sin(t*2)*3,f,f,-.085)
 logo();end()
 c.drawImage(fg,0,0,W,H)
 const width=best?205:313
 at(X,481,1,1,-.025);rect(-width/2,-15,width,32,K)
 label(best?'BEST   '+padded(best):'JOHNNY BONES  &  THE UNDEAD',0,2,20,cream,0);end()
}
function heart(x,y,on){
 at(x,y,.77)
 ink('M0 15L-15 0C-24 -12 -8 -21 0 -11C12 -23 24 -10 14 2Z',on?'#ff3855':'#56415d',K,4)
 if(on)dot(-9,-7,3,cream,2);end()
}
function padded(n){return String(n).padStart(6,'0')}
// The vinyl ghosts use the rhythm section's clock. The chart stays
// visible during the answer so the whole challenge works on mute.
let jam=null,backup=0,duets=0,backbeat=0,echoShot=null
const phrases=[['LRRL','RLLR','LLRL','RRLR'],['RLRRL','LRRLL','RLLRL','LLRLR'],['RLLRLR','LLRRLR','LRLLRR','RLRRLL']]
function jamDeck(text){
 const b=el('rSolo')
 b.disabled=!!text;b.querySelector('small').hidden=!!text
 if(!text){meter(charge);return}
 b.classList.toggle('hot',false)
 el('rFill').style.transform='scaleX(0)'
 b.querySelector('b').textContent=text;b.setAttribute('aria-label',text)
}
function startJam(){
 const options=phrases[wave]
 const notes=Array.from(options[Math.floor(rand()*options.length)],l=>l==='L'?-1:1)
 const cue=Math.ceil(run/beat+1.25)*beat
 const answer=cue+notes.length*beat
 jam={notes,cue,answer,deadline:answer+(notes.length+4)*beat,played:0,step:0,
      yourTurn:false,errors:0,aces:0,side:0,bounce:0,wrong:0,done:false}
 backup=0;echoShot=null;msgTime=0;cool=0;solo=0;dance=null
 jamDeck('Listen')
 el('rAnnounce').textContent='Ghost jam. Listen, then repeat '+notes.map(d=>d<0?'left':'right').join(', ')
}
function finishJam(won){
 const j=jam
 j.done=true;j.end=run+1.28;j.won=won
 if(won){
  duets++;backup=j.errors?3:5
  j.award=(j.errors?300:600)+100*j.aces
  points+=j.award
  for(const side of [-1,1])burst(side*X*.61,248,20,ice)
  for(let i=0;i<4;i++)sound('pick',rootNote()+[7,12,16,19][i],.29,.078*i)
 }else sound('low',-5,.34)
 jamDeck(won?'+'+j.award:'Next up')
 el('rAnnounce').textContent=won?'Ghost recruited for '+backup+' hits!':'Time up. No damage.'
}
function jamTick(dt){
 const j=jam
 j.bounce=max(0,j.bounce-dt*3.7);j.wrong=max(0,j.wrong-dt*3)
 if(j.done){
  if(run>=j.end){jam=null;jamDeck('');nextWave();backbeat=Math.ceil((next+beat)/beat)*beat}
  return
 }
 if(j.played<j.notes.length&&run>=j.cue+beat*j.played){
  j.side=j.notes[j.played++];j.bounce=1
  sound('pick',rootNote()+(j.side<0?12:19),.46)
  sound('pick',rootNote()+(j.side<0?19:26),.13,.035)
 }
 if(!j.yourTurn&&run>=j.answer-.13){
  j.yourTurn=true;jamDeck('Play!')
  el('rAnnounce').textContent='Your turn! '+j.notes.map(d=>d<0?'left':'right').join(', ')
 }
 if(run>=j.deadline)finishJam(false)
}
function answerJam(side){
 const j=jam
 if(!j.yourTurn||j.done)return
 if(side!==j.notes[j.step]){
  j.errors++;j.wrong=1;cool=.23;sound('low',-9,.42);return
 }
 const precise=abs(run/beat-Math.round(run/beat))*beat<.103
 j.bounce=1;j.side=side;j.wrong=0;j.step++;if(precise)j.aces++
 dir=side;bash=1;cool=.116;riff(side,precise)
 rings.push({side,d:.66,age:0,hot:true})
 if(j.step===j.notes.length)finishJam(true)
 else jamDeck(precise?'Ace!':j.step+' / '+j.notes.length)
}
// Take the closest available target on a downbeat. No target means no
// spent charge, including during a boss side swap.
function playBackup(dt){
 if(echoShot&&(echoShot.age+=dt)>.32)echoShot=null
 if(!backup||run<backbeat)return
 backbeat+=beat
 let a=null
 for(const v of mob)if(v.hp>0&&v.lock<=0&&(!a||v.d<a.d))a=v
 if(!a)return
 backbeat+=beat*3
 echoShot={age:0,side:a.side,offset:pos(a)/X,y:F-(a.type===3?180:111)*scale}
 backup--;sound('pick',rootNote()+19,.34);sound('pick',rootNote()+24,.19,.054)
 damage(a,1,false,true)
}
function recordGhost(x,y,s,side,pulse,wings=true){
 const rose=side>0,color=rose?'#ff789b':ice,shade=rose?'#cf275b':'#2677ac'
 const flap=reduced?0:sin(run*12)*.14
 at(x,y,s*(1+pulse*.08),s*(1+pulse*.13),reduced?0:sin(run*5+side)*.087-side*.06)
 if(wings)for(const d of [-1,1]){
  at(44*d,-4,d,1,d*(flap-.17-pulse*.34))
  ink('M-6 -8Q25 -1 61 -29Q66 -8 44 1L53 1Q49 13 26 17L37 20Q26 34 -5 21Z',cream,K,5)
  ink('M0 6Q31 3 52 -16Q36 4 10 10L34 8L12 16L23 21L-3 17Z',color,null)
  end()
 }
 // Rotating highlights and two engraved bands on a vinyl single.
 at(0,0,1,1,reduced?0:run*3*side)
 dot(0,0,62,K,62,color,4)
 for(const r of [57,52,44])dot(0,0,r,K,r,'#51436a',1.55)
 for(const d of [-1,1]){
  at(0,0,d,d)
  ink('M-24 -52Q-7 -59 9 -56L3 -26L-12 -28Z','#aa9ff545',null)
  ink('M15 -56L22 -53L10 -27L5 -29Z','#bebaff50',null);end()
 }
 end()
 dot(0,0,38,shade,38,K,4)
 // Skull with a hinged jaw, headphones and a lacquered quiff.
 at(0,4-pulse*3,side,1)
 ink('M-24 5L-22 28Q-17 44 0 44Q18 44 23 28L25 6Z',color,K,5)
 ink('M-23 9L22 10L17 29Q-5 42 -20 27Z',K,null)
 at(0,pulse*5)
 ink('M-15 22Q-3 26 15 22L13 30Q-2 37 -14 29Z',cream,K,2)
 line(-3,25,-3,32,K,2);line(5,25,5,31,K,2);end()
 ink('M-34 -3Q-40 -41 -5 -41Q34 -44 35 -10Q39 14 22 13L18 20Q-1 25 -17 20L-21 14Q-34 14 -34 -3Z',cream,K,5)
 ink('M-32 -11Q-34 7 -18 9L-14 18L-19 12Q-34 15 -32 -11Z',color,null)
 for(const d of [-1,1]){
  dot(14*d,-4,11,K,12)
  if(rose)flash(d*14,-4,7,color)
  else{
   line(14*d-4,-8,14*d+4,0,color,3)
   line(14*d-4,0,14*d+4,-8,color,3)
  }
  line(7*d,16,7*d,21,K,2)
 }
 ink('M-5 10L0 2L5 10Z',K,null);line(0,17,0,22,K,2)
 ink('M-39 -2Q-44 -47 0 -47Q41 -48 39 -4',null,K,10)
 ink('M-39 -2Q-44 -47 0 -47Q41 -48 39 -4',null,color,4)
 for(const d of [-1,1]){
  at(d*38,-4,d,1)
  ink('M-5 -17L4 -17Q13 -16 12 0Q13 17 4 17L-5 17Z',shade,K,4)
  line(3,-10,3,6,color,4);end()
 }
 if(rose){
  ink('M-26 -27L-34 -53L-14 -45L-18 -70L3 -53L11 -73L19 -55L35 -60L22 -28Q0 -21 -26 -27Z',pink,K,4)
  ink('M-14 -31L-24 -46L-8 -39L-10 -55L6 -40L11 -57L15 -43L23 -49L17 -32Z','#ffbc6e',null)
 }else{
  ink('M-33 -16Q-44 -47 -15 -53Q33 -70 38 -49Q42 -24 12 -31Q20 -24 29 -25Q7 -12 -12 -23Q-24 -29 -33 -16Z','#513396',K,5)
  ink('M-28 -32Q-18 -51 21 -50Q-5 -46 -10 -40Q3 -44 11 -40Q-16 -36 -28 -32Z',ice,null)
 }
 end();end()
}
function ghostStage(){
 const j=jam
 const beatFlash=reduced?0:(1-run/beat%1)**3
 rect(-8,-8,W+16,H+16,grad(0,H,'#170834f2','#170d54aa','#53206688'))
 for(const side of [-1,1]){
  const x=X+side*min(X*.665,302),y=253+(reduced?0:9*sin(run*4.6+side))
  const pulse=j.done&&j.won?beatFlash:j.side===side?j.bounce:0
  const color=side<0?ice:'#ff7397'
  at(x,420,side,1,reduced?0:.18*sin(run*2+side))
  ink('M-137 0L-40 -490L40 -490L137 0Z',side<0?'#55f7fc25':'#ff5bbb2e',null)
  dot(0,-5,126,color+'45',11)
  end()
  glow(x,y,170+pulse*50,color+'a0')
  for(let i=0;i<7;i++){
   const a=i*2*pi/7+(reduced?0:run*.6)
   flash(x+cos(a)*min(W*.159,125),y+sin(a)*100,6+pulse*8,i%2?color:cream)
  }
  const z=min(1.04,W/713)
  recordGhost(x,y,z,side,pulse)
  for(let i=-4;i<=4;i++){
   const n=1+Math.round((1+cos(i*1.4+(reduced?0:run*6)))*(1+beatFlash+2*pulse))
   for(let k=0;k<n;k++)rect(x+(i*14-5)*z,404-k*7,z*11,4,k>=5?gold:color)
  }
 }
}
function noteSpacing(n){return min(68,W/(n+1.3))}
function jamChart(){
 const j=jam, n=j.notes.length
 const title=j.done?(j.won?'GHOST RECRUITED!':'THEY GHOSTED YOU!'):j.yourTurn?'YOUR TURN!':'GHOST JAM'
 const sub=j.done?(j.won?backup+' BACKUP HITS   +'+j.award:'NO DAMAGE  •  KEEP ROCKING'):j.yourTurn?(j.wrong?'OOPS!  TRY AGAIN':'PLAY THE ARROWS IN ORDER'):'LISTEN, THEN COPY THE RIFF'
 label(title,X,34,Math.min(39,W*.063),j.done&&!j.won?cream:lime,7)
 label(sub,X,73,24,j.wrong&&!j.done?pink:cream,5)
 const space=noteSpacing(n)
 const selected=j.yourTurn?j.step:j.played-1
 for(let i=0;i<n;i++){
  const side=j.notes[i], x=X+(i-(n-1)/2)*space
  const active=i===selected&&!j.done,done=i<j.step
  const col=side===1?'#ff7397':ice
  const s=(space/70)*(active?1.11:1)
  at(x,120,s*.94,s*.94)
  if(active)glow(0,0,51,col+'ad')
  dot(0,3,27,K,27,K,4)
  dot(0,0,26,done?lime:active?col:K,26,done?lime:active?cream:col,active?4:2.5)
  if(done)ink('M-12 1L-3 11L14 -10',null,K,6)
  else{at(0,0,side,1);ink('M-14 -6L0 -6L0 -16L17 0L0 16L0 6L-14 6Z',active?K:col,null);end()}
  end()
 }
 if(j.yourTurn&&!j.done){
  const ratio=clamp((j.deadline-run)/(j.deadline-j.answer))
  const phase=run/beat%1
  if(!reduced){
   const pulse=(1-phase)**3
   for(const side of [-1,1])flash(X+side*min(179,W*.355),485,7+12*pulse,ice)
  }
  const len=min(317,W*.61)
  rect(X-len/2-3,478,len+6,14,K);rect(X-len/2,481,len*ratio,8,ratio<.28?pink:lime)
 }
}
function backingTrack(){
 const a=echoShot,x=W-65,y=87
 if(a){
  const f=clamp(a.age/.32)
  at(0,0);c.globalAlpha=1-f
  const tx=X+a.offset*X,ty=a.y
  c.beginPath();c.moveTo(x,y)
  for(let i=1;i<=8;i++){
   const u=i/8
   c.lineTo(x+(tx-x)*u,y+(ty-y)*u+(i===8?0:sin(5*i+f*9)*9))
  }
  for(const [width,color]of [[7,K],[5,ice],[1.8,cream]]){
   c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  flash(tx,ty,26*(1-f),ice);end()
 }
 recordGhost(x,y,.38,-1,a?1-a.age/.32:0,false)
 label('×'+backup,x+26,y+18,24,lime,5)
}
function status(){
 rect(0,0,W,83,grad(0,83,'#0f0923ed','#13092900'))
 label(padded(points),22,32,28,cream,5,'left','Mono')
 for(let j=0;j<3;j++)heart(W-26-j*34,32,j<hearts)
 if(jam){jamChart();return}
 if(backup||echoShot)backingTrack()
 label(wave===3?'THE GRAVE KING':'WAVE  '+(wave+1)+' / 3',X,31,W<600?24:27,gold,5)
 const boss=mob.find(a=>a.type===3&&a.hp>0)
 if(boss){
  rect(X-85,55,170,13,K);rect(X-82,58,164*boss.hp/bossHP,7,pink)
 }else if(wave<3){
  const n=sets[wave].length
  rect(X-71,54,142,8,K);rect(X-69,56,138*(index-mob.filter(a=>a.hp>0).length)/n,4,lime)
 }
 if(combo>=3)label(combo+' HIT!',24,68,23,ice,5,'left')
 const phase=run/beat%1, pulse=1-min(1,abs(phase-Math.round(phase))*5)
 const distance=70*scale+(1-phase)*min(185,W*.32)
 for(const side of [-1,1]){
  const a=X+side*70*scale, b=X+side*(70*scale+min(185,W*.32))
  line(a,451,b,451,'#fff3bd88',2)
  dot(a,451,9+pulse*2,K,9+pulse*2,pulse>.1?lime:cream,2.5)
  dot(X+side*distance,451,6,gold,6,K,1.4)
  if(!reduced&&pulse>.05)flash(a,451,pulse*17,lime)
 }
 label(solo>0?'SOLO!':'BEAT',X,452,W<620?20:23,solo>0?ice:pulse>.3?lime:cream,4)
 if(msgTime>0){
  at(X,113,min(1,.64+msgTime*2),min(1,.64+msgTime*2),-.04)
  label(message,0,0,42,lime,8);end()
 }
}
function streak(e){
 const f=clamp(e.age/.29),l=e.d*(X-58*scale)
 at(X+e.side*37*scale,F-101*scale,e.side,1)
 c.globalAlpha=(1-f)**.65
 const color=e.hot?ice:gold
 const x=49+(l-30)*(1-(1-min(1,f*2.7))**2)
 for(let i=0;i<4;i++){
  const y=i*8-11
  c.beginPath();c.moveTo(0,y);c.bezierCurveTo(x*.24,y-28,x*.47,y+24,x,y-16+sin(f*7+i)*12)
  c.lineWidth=i===2?5:1.6;c.strokeStyle=i===2?cream:color;c.stroke()
 }
 at(x,-11,1,1,-.18);c.fillStyle=color
 dot(-9,11,10,color,7,K,2,-.35);rect(-2,-26,5,37,color);ink('M0 -28L19 -22L19 -13L1 -18Z',color,null);end()
 end()
}
function paint(){
 if(!bg||mode==='off')return
 c=ctx
 at(!reduced?shake*sin(run*117):0,!reduced?shake*sin(run*92):0)
 c.drawImage(bg,-8,-8,W+16,H+16)
 bats(t)
 if(mode==='ready'){titleScene();end();return}
 if(jam)ghostStage()
 if(solo>0){
  glow(X,F-118*scale,300,'#00fff575')
  for(let i=0;i<12;i++){at(X,F-120*scale,1,1,pi*i/6+t*.9);ink('M0 0L-32 -450L44 -450Z','#70fff424',null);end()}
 }
 for(const a of mob){
  const x=X+a.side*(scale*55+a.d*(X-55*scale)), s=scale*[.97,1.08,.87,1.51][a.type]
  if(a.hp>0&&a.type===1){
   for(let k=0;k<a.hp;k++)dot(x+(k-(a.hp-1)/2)*13,F-(a.type===1?211:192)*s,4.3,a.type===1?pink:gold,4.3,K,2)
  }
  at(x,F+a.d*3)
  if(a.hp<=0)c.globalAlpha=clamp(1-a.dead/.38)
  dead(t+a.phase,0,0,s,a.side,a.type,a.hit,a.dead*2.8)
  end()
 }
 // A short windup leads into the pick stroke, then the strings rebound.
 hero(run,X,F,scale,dir,min(1,(1-bash)*5,bash*1.35),solo>0,hurt)
 for(const e of rings)streak(e)
 for(const e of sparks){
  at(X+e.x,e.y,e.size*clamp(e.life*6),e.size*clamp(e.life*6),e.r)
  if(e.kind===1)flash(0,0,1,e.color)
  else if(e.kind===2)ink('M-1 -.2Q-1.4 -1 -.7 -.4L.7 -.4Q1 -1 1 -.2Q1.5 .9 .6 .3L-.7 .3Q-1.5 1 -1 -.2Z',cream,K,.18)
  else rect(-.8,-.4,1.6,.8,e.color);end()
 }
 for(const e of words){
  at(max(63,min(W-63,X+e.x)),e.y-e.age*61,1,1,e.r)
  c.globalAlpha=clamp((.62-e.age)*7);label(e.str,0,0,30,e.color,6);end()
 }
 c.drawImage(fg,0,0,W,H)
 end()
 if(hurt>0&&!reduced){c.globalAlpha=hurt*.44;rect(0,0,W,H,'#fe1f4f');c.globalAlpha=1}
 status()
 if(mode==='paused'||mode==='over'||mode==='won'){
  rect(0,0,W,H,'#0c04269e')
  const title=mode==='paused'?'INTERMISSION':mode==='won'?'KILLER SHOW!':'DEAD SILENCE'
  at(X,H*.45,1,1,-.05)
  label(title,0,5,min(88,W/7.7),'#d41f45',14)
  label(title,0,-3,min(88,W/7.7),mode==='over'?cream:lime,7);end()
  label(mode==='paused'?'THE DEAD CAN WAIT.':kills+' ZOMBIES  •  BEST '+padded(best),X,H*.61,25,gold,6)
 }
}

// Audio engine. Procedural plucked strings feed a soft-clipping amp and
// short slapback delay. The 12-bar backing band shares the game clock.
const bpm=132, beat=60/bpm
let ac,bus,echo,muted=false,cache=new Map()
const progression=[0,0,0,0,5,5,0,0,7,5,0,7]
function warm(){
 if(muted)return
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)()
   bus=ac.createGain();bus.gain.value=.46
   const limit=ac.createDynamicsCompressor()
   limit.threshold.value=-12;limit.ratio.value=5;limit.attack.value=.003;limit.release.value=.1
   bus.connect(limit).connect(ac.destination)
   echo=ac.createDelay();echo.delayTime.value=.118
   const tail=ac.createGain();tail.gain.value=.17;echo.connect(tail).connect(bus)
  }
  if(ac.state!=='running')ac.resume().catch(()=>{})
  volume(.46)
 }catch{ac=null}
}
function volume(n){if(ac&&bus){bus.gain.cancelScheduledValues(ac.currentTime);bus.gain.setTargetAtTime(n,ac.currentTime,.016)}}
function sample(kind,pitch){
 const key=kind+pitch
 if(cache.has(key))return cache.get(key)
 const len=({pick:.59,low:.34,hat:.09,kick:.27,crack:.19,pop:.14,ow:.4})[kind]
 const sr=24000,n=Math.ceil(len*sr),buf=ac.createBuffer(1,n,sr),a=buf.getChannelData(0)
 const f=110*2**(pitch/12),random=noise(841),exp=Math.exp
 let lastNoise=0,mem=0
 for(let i=0;i<n;i++){
  const u=i/sr, phase=2*pi*f*u, white=2*random()-1
  const noiseHi=white-lastNoise;lastNoise=white
  let v=0
  if(kind==='pick'){
   const snap=phase+.21*(1-exp(-u*130))+.045*sin(34*u)
   let string=0
   for(let k=1;k<=7;k++)string+=sin(snap*k+k*k*.0007*phase)*sin(k*1.18)*exp(-k*u*2.15)/k
   v=Math.tanh(3.75*string+noiseHi*.2*exp(-u*145))*exp(-u*5.8)
  }else if(kind==='low')v=Math.tanh(1.35*sin(phase)+.52*sin(2*phase)+.24*sin(3*phase))*exp(-u*6.7)
  else if(kind==='kick')v=sin(295*u+8.6*(1-exp(-u*70)))*exp(-u*14)
  else if(kind==='crack')v=(.53*white+.46*sin(1090*u)*exp(-u*30))*exp(-u*20)
  else if(kind==='hat')v=noiseHi*exp(-u*50)
  else if(kind==='pop')v=(sin(2600*u-7900*u*u)*.74+.35*white)*exp(-u*32)
  else v=(sin(760*u-614*u*u)*.74+.5*white)*exp(-u*9)
  mem+=((kind==='pick'?.63:.92))*(v-mem);a[i]=mem*min(1,i/28,(n-i)/150)
 }
 cache.set(key,buf);return buf
}
function sound(kind,pitch,level,delay=0){
 if(!ac||muted)return
 const a=ac.createBufferSource(),gain=ac.createGain()
 a.buffer=sample(kind,pitch);gain.gain.value=level;a.connect(gain);gain.connect(bus)
 if(kind==='pick')gain.connect(echo)
 a.start(ac.currentTime+delay)
}
function rootNote(){return progression[Math.floor(run/beat/4)%12]}
function noteTime(i){return (Math.floor(i/2)+i%2*.62)*beat}
function rhythm(){
 // Swing the eighth notes. Schedule just ahead of the visual downbeat.
 while(noteTime(beatIndex)<=run+.048){
  let down=Math.floor(beatIndex/2),off=beatIndex%2,n=down%4,base=progression[Math.floor(down/4)%12]
  const time=max(0,noteTime(beatIndex)-run)
  if(dance&&(beatIndex===dance.cue||dance.again&&beatIndex===dance.cue+2)){
   sound('crack',0,.18,time);sound('pick',base+19,.23,time);sound('pick',base+24,.17,time+.02)
  }
  if(!off){
   sound('low',base-12+[0,4,7,9,12,9,7,4][down%8],.42,time)
   sound(n%2?'crack':'kick',0,n%2?.39:.64,time)
  }else if(n===3||n===1)sound('low',base-12+(n===3?7:5),.23,time)
  sound('hat',0,off?.106:.069,time)
  if(off&&solo>0)sound('pick',base+[12,15,17,19,22,24,22,19][down%8],.25,time)
  beatIndex++
 }
}
function riff(side,strong){
 const f=rootNote()+ (side>0?7:0)
 sound('pick',f,.45);sound('pick',f+7,.28,.012);sound('pick',f+12,.26,.019)
 if(strong)sound('pick',f+16,.18,.026)
}
function soundLabel(){
 setLabel(el('rMute'),muted?'quiet':'sound',muted?'Turn sound on':'Mute sound')
}
const bossHP=18
const sets=['llrrlLrrlrlR','rlLrRl>lrrL<rLlR','R<rLl>Rl<r>LrLlR><lr','Bl<rL>lRllrL<r>R']
// Lowercase walkers, two-hit top hats, sprinting punks, and the Grave King.
function spawn(letter){
 const boss=letter==='B'
 const type=boss?3:'<>'.includes(letter)?2:letter===letter.toUpperCase()?1:0
 const side='lL<'.includes(letter)?-1:1
 const hp=[1,2,1,bossHP][type]
 const speed=type===3?.182:(.244+.034*wave)*(type===2?1.64:type===1?.88:1)
 mob.push({type,side,hp,hit:0,dead:0,d:.99,phase:rand()*3,speed,lock:0})
}
function shout(str,duration=1.15){
 message=str;msgTime=duration;el('rAnnounce').textContent=str
}
function nextWave(){
 wave++;index=0;next=run+(wave===0?.46:1.1)
 shout(wave===3?'BOSS FIGHT!':'WAVE '+(wave+1),1.05)
 if(wave>0){hearts=min(3,hearts+1);sound('kick',0,.6);sound('pick',wave*3,.37)}
}
function meter(n){
 const was=charge
 charge=min(8,n)
 el('rFill').style.transform='scaleX('+charge/8+')'
 el('rSolo').classList.toggle('hot',charge===8)
 el('rSolo').setAttribute('aria-label',charge===8?'Unleash guitar solo':'Solo charge '+charge+' of 8')
 el('rSolo').querySelector('b').textContent=charge===8?'Solo!':'Solo '+charge+'/8'
 if(was<8&&charge===8){
  shout('SOLO READY!',.9)
  sound('pick',19,.22);sound('pick',24,.22,.08)
 }
}
function word(x,y,str,color){words.push({x,y,str,color,age:0,r:rand()*.22-.11})}
function burst(x,y,n,col){
 for(let i=0;i<(reduced?3:n);i++){
  const a=rand()*pi*2,f=50+rand()*290
  sparks.push({x,y,vx:f*cos(a),vy:f*sin(a)-95,life:.25+rand()*.37,r:a,kind:i%8===0?2:i%3===0?1:0,size:rand()*7+4,color:[gold,cream,col,pink][i%4]})
 }
}
function pos(a){return a.side*(scale*55+a.d*(X-55*scale))}
function damage(a,power,perfect,all=false){
 const x=pos(a),y=F-(a.type===3?180:111)*scale
 a.hp-=power;a.hit=1
 if(a.type===3)a.lock=.34
 if(a.hp<=0){
  a.hp=0;kills++
  const award=(a.type===3?1000:100+50*a.type)*(1+min(4,Math.floor(combo/5)))+(perfect?50:0)
  points+=award
  word(x,y-57*scale,perfect?'ACE! +'+award:'+'+award,perfect?ice:cream)
  burst(x,y,a.type===3?68:23,lime);sound('pop',0,.185)
 }else{
  burst(x,y,11,ice);a.d=min(.88,a.d+(a.type===3?.022:.1))
  word(x,y-72*scale,perfect?'KRAK!':'POW!',gold)
  // Swap sides at two thirds and one third health, even on a solo hit.
  if(a.type===3&&Math.ceil(a.hp*3/bossHP)<Math.ceil((a.hp+power)*3/bossHP)){
   a.side*=-1;a.d=.85
  }
 }
 if(!all){
  combo++
  if(combo%5===0)celebrate()
  meter(charge+(perfect?2:1))
 }
 shake=max(shake,perfect?4:2.8)
}
function strum(side){
 if(mode!=='play'||cool>0)return
 if(jam){answerJam(side);return}
 warm();dir=side;bash=1;cool=.177
 const onBeat=abs(run/beat-Math.round(run/beat))*beat<.088
 riff(side,onBeat)
 let a=null
 for(const other of mob)if(other.hp>0&&other.side===side&&other.lock<=0&&(!a||other.d<a.d))a=other
 rings.push({side,d:a?a.d:1.12,age:0,hot:onBeat})
 if(a)damage(a,solo>0?3:onBeat?2:1,onBeat)
 // A ghost beating a strum to the same target shouldn't cost a combo.
 else if(solo<=0&&!(echoShot&&echoShot.side===side&&echoShot.age<.21)){combo=0}
}
function unleash(){
 if(mode!=='play'||jam||charge!==8)return
 warm();meter(0);solo=3.5;shake=7;bash=1;shout('FACE MELTER!',1)
 for(let i=0;i<2;i++)rings.push({side:i?1:-1,d:1.13,age:0,hot:true})
 for(const a of mob)if(a.hp>0)damage(a,3,false,true)
 for(let i=0;i<6;i++)sound('pick',rootNote()+[0,4,7,12,16,19][i],.29,.048*i)
}
function finish(won){
 best=max(best,points)
 try{localStorage.empRiffBest=String(best)}catch{}
 msgTime=0;shake=0;hurt=0
 show(won?'won':'over')
 for(let i=0;i<4;i++)sound('pick',(won?[0,4,7,12]:[7,3,0,-5])[i],.34,i*.105)
}
function tick(dt){
 t+=dt
 if(mode!=='play')return
 run+=dt;rhythm()
 if(dance&&run>noteTime(dance.cue)+(dance.again?beat:0)+.41)dance=null
 bash=max(0,bash-dt*4.9);cool=max(0,cool-dt);hurt=max(0,hurt-dt*2.3)
 shake=max(0,shake-dt*27);msgTime-=dt;solo-=dt
 if(jam)jamTick(dt)
 else if(backup||echoShot)playBackup(dt)
 if(!jam&&index<sets[wave].length&&run>=next){
  spawn(sets[wave][index++])
  next+=beat*[2.5,2,1.5,1.5][wave]
 }
 for(const a of mob){
  a.hit=max(0,a.hit-dt*4.9);a.lock-=dt
  if(a.hp<=0){a.dead+=dt;continue}
  a.d-=dt*a.speed*(a.hit>.22?.2:1)
  if(a.d<0){
   if(hurt<=0){hearts--;hurt=1;combo=0;dance=null;shake=6;sound('ow',0,.47);burst(a.side*33,F-93*scale,13,pink)}
   if(a.type===3){a.side*=-1;a.d=.85}else{a.hp=0;a.dead=.35}
   if(!hearts){finish(false);return}
  }
 }
 mob=mob.filter(a=>a.dead<.39)
 for(const p of sparks){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=570*dt;p.life-=dt;p.r+=dt*7}
 sparks=sparks.filter(v=>v.life>0)
 rings=rings.filter(e=>(e.age+=dt)<.29)
 words=words.filter(e=>(e.age+=dt)<.62)
 if(wave===3&&!mob.some(a=>a.type===3)&&index>0){finish(true);return}
 if(!jam&&wave<3&&index===sets[wave].length&&!mob.length)startJam()
}
function show(state){
 mode=state
 const play=state==='play',paused=state==='paused',intro=state==='ready'
 el('rIntro').hidden=play;deck.hidden=!play;box.classList.toggle('playing',play)
 el('rPause').disabled=!play&&!paused
 setLabel(el('rPause'),paused?'play':'pause',paused?'Resume game':'Pause game')
 if(play){canvas.focus({preventScroll:true});return}
 if(paused||intro)volume(0)
 start.textContent=intro?'Start show':paused?'Resume':state==='won'?'Encore':'Retry'
 el('rTip').textContent=intro?'Strum left or right. Hit on beat for double damage. Copy ghost riffs for backup.':
  paused&&jam?'Listen, then copy the arrows from left to right. A clean riff earns five backup hits.':
  paused?'Hit zombies to charge your solo. Tap Solo or press Space when it turns green.':
  (state==='won'?'The King has left the graveyard. ':'Tough crowd. ')+points+' points · '+duets+(duets===1?' duet':' duets')
 if(!intro)el('rAnnounce').textContent=el('rTip').textContent
 start.focus({preventScroll:true})
}
function go(){
 if(mode==='play'||mode==='off')return
 warm()
 if(mode!=='paused'){
  t=run=points=charge=combo=kills=bash=shake=cool=solo=hurt=beatIndex=0
  jam=echoShot=null;duets=backup=0;jamDeck('')
  dance=null;hearts=3;wave=-1;dir=1;mob=[];sparks=[];words=[];rings=[];meter(0);nextWave()
 }
 last=performance.now();stepper=0;show('play');paint()
}
function pause(){
 if(mode==='play'){show('paused');paint()}
 else if(mode==='paused')go()
}
function loop(now){
 if(mode==='off')return
 if(mode==='play'||(mode==='ready'&&!reduced)){
  stepper+=min(.1,max(0,(now-last)/1000))
  while(stepper>=1/120){tick(1/120);stepper-=1/120}
  paint()
 }
 last=now;frame=requestAnimationFrame(loop)
}
function suspend(){if(mode==='play')pause();else volume(0)}
function launch(r){
 reduced=r;t=0;last=performance.now();stepper=0
 try{best=Number(localStorage.empRiffBest)||0;muted=localStorage.empRiffMuted==='yes'}catch{}
 soundLabel();show('ready');resize();paint();frame=requestAnimationFrame(loop)
}
function destroy(){jam=echoShot=null;backup=0;dance=null;mode='off';volume(0);cancelAnimationFrame(frame);bg=fg=null;canvas.width=canvas.height=1}
start.onclick=go;el('rPause').onclick=pause
el('rMute').onclick=()=>{
 muted=!muted
 try{localStorage.empRiffMuted=muted?'yes':'no'}catch{}
 if(muted)volume(0);else if(mode==='play')warm()
 soundLabel();if(mode==='play')canvas.focus({preventScroll:true})
}
for(const [id,fn] of [['rLeft',()=>strum(-1)],['rRight',()=>strum(1)],['rSolo',unleash]]){
 const b=el(id)
 b.onpointerdown=e=>{if(e.button===0){e.preventDefault();fn()}}
 b.onclick=e=>{if(!e.detail)fn()}
}
canvas.onpointerdown=e=>{
 if(mode!=='play'||e.button!==0)return
 e.preventDefault()
 const b=canvas.getBoundingClientRect()
 const x=(e.clientX-b.x)*W/b.width
 // The lit arrow itself is a valid touch target, even when it points
 // across the stage. Everywhere else the two halves work as usual.
 if(jam&&jam.yourTurn&&!jam.done){
  const n=jam.notes.length,y=(e.clientY-b.y)*H/b.height
  const dx=x-X-(jam.step-(n-1)/2)*noteSpacing(n)
  if(dx*dx+(y-120)**2<=31**2){strum(jam.notes[jam.step]);return}
 }
 strum(x<X?-1:1)
}
canvas.oncontextmenu=e=>e.preventDefault()
document.addEventListener('keydown',e=>{
 if(mode==='off'||e.metaKey||e.ctrlKey||e.altKey)return
 const key=e.code
 if(key==='KeyP'){if(!e.repeat)pause();e.preventDefault();return}
 if(key==='Space'&&e.target.tagName==='BUTTON'&&e.target!==start)return
 if(!['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(key))return
 e.preventDefault();if(e.repeat)return
 if(key==='Space'){if(mode==='play')unleash();else go()}
 else if(mode==='play')strum(key==='ArrowLeft'||key==='KeyA'?-1:1)
})
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
new ResizeObserver(()=>{if(mode!=='off'){resize();paint()}}).observe(canvas)
return {launch,destroy}
})()

