/*
 * Table for one. The sky and the paper live in the document. Only the
 * moving foreground belongs to the canvas. See edition/print-cover.mjs
 * for the original artwork and the sprite sheet source rectangles.
 */
(()=>{
'use strict'
const at=id=>document.getElementById(id), canvas=at('cosmos'), ctx=canvas.getContext('2d')
// The responsive print underneath the stage also works without a 2D context.
if(!ctx)return
const ink='#05070e', black='#030407', cream='#fff3cf', gold='#ffdb30', fire='#fc3d1e', aqua='#59ded0'
const {PI,cos,sin,abs,pow,max,min}=Math,T=PI*2
const clamp=n=>max(0,min(1,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n)),mix=(x,y,n)=>x+(y-x)*n
let paper,c=ctx,W,H,phone,X,Y,R,stock,clock=0,phase=0,frameId=0,last=0,aimX=0,aimY=0,lookX=0,lookY=0
const skyImage=at('coverSky'),art=new Image(),paths=new Map()
let ready=false,scaleX=1,scaleY=1
let dots,shadow
function within(x,y,a=0,s=1,h=s){c.save();c.translate(x,y);c.rotate(a);c.scale(s,h)}
function end(){c.restore()}
function pen(p,color,stroke,width){
 if(color){c.fillStyle=color;c.fill(p,'evenodd')}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function draw(d,color=null,stroke=ink,w=3){
 if(typeof d==='string'){
  if(!paths.has(d))paths.set(d,new Path2D(d))
  d=paths.get(d)
 }
 pen(d,color,stroke,w)
}
function oval(x,y,r,h,color,outline=null,w=2,a=0){
 const p=new Path2D();p.ellipse(x,y,r,h,a,0,T);pen(p,color,outline,w)
}
function line(d,width=3,color=ink){draw(d,null,color,width)}
function curve(coords,width,color){
 const p=new Path2D();p.moveTo(coords[0],coords[1]);p.bezierCurveTo(...coords.slice(2));line(p,width,color)
}
function arc(x,y,r,h,a,b,color,w){
 c.beginPath();c.ellipse(x,y,r,h,0,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function star(x,y,r,color,ang=0){
 within(x,y,ang,r)
 draw('M0 -1Q.06 -.11 .74 0Q.067 .08 0 1Q-.08 .08 -.74 0 Q-.07 -.12 0 -1Z',color,null);end()
}
function seed(n){
 return ()=>((n=(1664525*n+1013904223)>>>0)/4294967296)
}
function screen(color,step,r){
 // Two tiny halftone tiles (8×8 and 6×6), copied once into patterns.
 const tile=document.createElement('canvas')
 tile.width=tile.height=step*2
 const q=tile.getContext('2d')
 if(!q)return color
 for(const [x,y] of [[0,0],[0,2],[2,0],[2,2],[1,1]]){
  q.beginPath();q.arc(x*step,y*step,r,0,T);q.fillStyle=color;q.fill()
 }
 return ctx.createPattern(tile,'repeat')||color
}
const acid='#c6f528', pear='#f5ff70'
const alphabet=[
 ['P',0,1,-4,65,24,117,.97,.05],
 ['U',144,5,-1,68,70,122,1.04,.08],
 ['K',295,5,1,74,35,74,.91,-.14],
 ['E',452,1,3,66,43,82,1.14,.06]
]
// Keep the tap targets in the same coordinate system as the ink. Ignore
// small idle oscillations and never make a reader chase a flying link.
const guide=at('coverMap'), spots=guide?.children?.length===6?guide.children:null, positions=[]
const touch=matchMedia('(hover:none)')
let hint='waiting'
if(spots){
 spots[5].onclick=()=>at('random').click()
 guide.addEventListener('click',()=>{hint='done';guide.classList.remove('invite')})
}
// Reactions run on the same clock as the ink. A tap remains a normal link.
// Touch users also get a silent glimpse of one visitor at a time at rest.
let highlightSpot=-1, touchedAt=0
function reactionTime(index){
 return !journey&&!watch.hidden&&highlightSpot===index&&clock-touchedAt<=1.2?clock-touchedAt:Infinity
}
function greet(i,quiet=false){
 if(paused||journey||sleeping()||watch.hidden||!ready||positions[i]?.flying)return
 if(i===highlightSpot&&clock-touchedAt<.55)return
 highlightSpot=i;touchedAt=clock
 if(!quiet&&i===3&&audible)playLick()
}
if(spots){
 for(let i=0;i<5;i++){
  const el=spots[i]
  el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')greet(i)})
  el.addEventListener('focus',()=>{
   if(!el.matches(':focus-visible'))return
   // A keyboard user must keep focus even if their link was due to fly.
   if(phase<5.87&&!watch.hidden&&!paused){
    freeze();resetBookmark();settle();rememberShow();scene(clock);schedule()
   }
   greet(i)
  })
  el.addEventListener('pointerdown',e=>{if(e.isPrimary)greet(i)})
 }
}
function pin(i,x,y,flying=false){
 if(!spots)return
 const link=spots[i],prev=positions[i]
 if(prev?.flying!==flying)link.classList.toggle('flying',flying)
 if(prev&&(flying||(abs(prev.x-x)<6&&abs(prev.y-y)<6))){
  prev.flying=flying
  return
 }
 positions[i]={x,y,flying}
 link.style.left=(100*x/W).toFixed(2)+'%'
 link.style.top=(100*y/H).toFixed(2)+'%'
}
function invite(z){
 if(!spots||hint==='done')return
 // One invitation on touch screens, in the quiet beat after the bite.
 const quiet=z>=9.98&&z<13.8&&!journey&&!watch.hidden
 if(hint==='waiting'&&quiet&&phone&&touch.matches){
  hint='open'
  guide.classList.add('invite')
 }else if(hint==='open'&&(!quiet||!phone)){
  hint='done'
  guide.classList.remove('invite')
 }
}
function bubble(x,y,r){
 within(x,y,-.34,r)
 oval(0,.18,1,1,'#eaff73')
 oval(0,0,1,1,'#61960b')
 oval(0,-.08,.88,.88,'#aee212')
 arc(0,-.08,.77,.79,.32,2.2,'#8bb608',.19)
 oval(-.26,-.49,.38,.19,'#ffffdf',null,0,-.34)
 oval(-.61,-.1,.1,.11,cream)
 end()
}

// The little figures have the same 110 × 110 local stage as the souvenir
// plates in print-cover.mjs. Only articulate the figure under the pointer.
function printChunk(i){
 c.drawImage(art,i*275,1467,275,275,-55,-55,110,110)
}
function drawIllustration(L){
 const u=reactionTime(L.i)
 if(!(u>=0&&u<1.2)){printChunk(L.i);return}
 const pop=pulse(u,0,.14,.72,1.16)
 within(0,-1.8*pop,0,1+.1*pop+.11*spring(u,7,17))
 if(L.i===0){grandstand(u);printChunk(L.i)}
 if(L.i===1){printChunk(L.i);gilt(u)}
 if(L.i===2)cyclotron(u,pop)
 if(L.i===3)riff(u,pop)
 end()
}
function grandstand(u){
 // A little wave sweeps through the seats behind the stone wall.
 for(let j=0;j<5;j++){
  const t=u-.045*j
  const jump=pulse(t,0,.14,.67,.96)
  if(jump<.01)continue
  const x=10*j-16,y=4-jump*(30+6*sin(18*t)+abs(j-2)*2)
  within(x,y,-.15+.26*sin(18*t),1,.53+.47*jump)
  const shirt=[fire,aqua,cream,fire,aqua][j]
  if(j===3){
   within(3,0,.22*sin(15*t)-.28)
   line('M0 0V-27',3)
   draw('M0 -26Q7 -31 17 -23L10 -21L14 -16Q7 -20 0 -15Z',fire,ink,2.4)
   line('M4 -23L7 -23',1.8,cream)
   end()
  }
  draw('M-4 28L-4 5L-8 -2L-7 -5L0 3L7 -5L8 -2L4 5L4 29',shirt,ink,2.5)
  oval(0,-2,4.4,5.3,cream,ink,2.6)
  end()
 }
}
function gilt(u){
 const amount=pulse(u,0,.11,.82,1.18)
 const sweep=mix(-62,84,span(u,0,.74))
 c.save()
 c.clip(new Path2D('M-32 24V10L-25 5L-21 -9L-13 -24Q-13 -39 0 -41Q13 -39 13 -24L21 -9L25 5L32 10V24Z'))
 const glint=c.createLinearGradient(sweep-37,-34,sweep+12,-18)
 glint.addColorStop(0,'#ffbd2400');glint.addColorStop(.33,'#ffd63299')
 glint.addColorStop(.52,'#fffad9ef');glint.addColorStop(.64,'#ffe9549c')
 glint.addColorStop(1,'#ffbd2400')
 draw('M-40 -50H40V35H-40Z',glint,null)
 end()
 within(0,15,0,amount)
 draw('M-7 10V0Q0 -11 7 0V10Z',gold,null)
 draw('M-5 10V0Q0 -7 5 0V10Z',cream,null)
 end()
 for(const [x,y,delay] of [[-24,0,0],[1,-40,.21],[25,16,.44],[-8,12,.64]]){
  const t=u-delay,s=pulse(t,0,.15,.15,.48)
  if(s<=.01)continue
  star(x,y,24*s,ink,t-.14)
  star(x,y,21*s,gold,t-.14)
  star(x,y,16*s,'#fffced',t-.14)
 }
}
function cyclotron(u,pop){
 // Three fast laps, exactly back to the printed electron positions.
 const spin=3*T*span(u,0,1.16)
 for(let k=0;k<3;k++){
  within(0,0,k*PI/3+.18)
  oval(0,0,39,14,null,ink,7)
  oval(0,0,39,14,null,aqua,2.8)
  end()
 }
 const s=1+.19*pop*cos(spin*2)
 oval(0,0,11*s,11*s,fire,ink,3)
 oval(-2,-3,4,3,cream)
 for(let k=0;k<3;k++){
  within(0,0,k*T/3+.18)
  const a=spin
  for(let j=3;j>0;j--){
   const b=a-j*.15
   const r=(4.8-j)*pop
   if(r>.01)oval(39*cos(b),14*sin(b),r,r,gold)
  }
  oval(39*cos(a),14*sin(a),4.7+2*pop,4.7+2*pop,cream,ink,3)
  end()
 }
}
function riff(u,pop){
 const chord=pulse(u,0,.08,.68,.93)
 const strum=sin(27*u)*chord,head=.20*chord*sin(13.5*u-.9)
 const sun='#ffc34a'
 draw('M-17 9Q-24 11 -25 23L-34 28L-29 32L-14 28L-5 18L9 33L24 34L25 29L16 24L8 4Z','#227f90',ink,3.8)
 draw('M-25 21L-20 28L-32 34Q-44 31 -25 21M9 27L18 26Q35 33 24 35L11 35Z',ink,ink,2)
 within(-8,12,-.11*pop+.04*strum);c.translate(8,-12)
 draw('M-25 -5L-12 -13L5 -8L14 6L-14 18L-29 1Z',aqua,ink,3)
 draw('M-18 -8L-10 2L-9 -7L0 0L5 -5L-2 -13Z',cream,ink,2.6)
 within(0,-9,head);c.translate(0,9)
 draw('M-16 -25L4 -33L16 -24L18 -18L15 -8Q6 -3 -6 -6L-18 -13Z','#ffb36b',ink,3.4)
 draw('M-14 -11Q-16 -21 -20 -22Q-29 -31 -12 -41L-14 -35Q4 -47 15 -37Q25 -29 11 -26L-7 -25L-9 -12Z',ink,ink,2.7)
 line('M-13 -30Q-5 -39 7 -36',2.6,aqua)
 draw('M-9 -23L19 -22L17 -16L11 -15L7 -19L4 -14L-4 -15Z',ink,ink,2.2)
 line('M-3 -20L0 -18M10 -20L13 -18',1.7,aqua)
 line('M3 -11L9 -10',2.5,cream)
 end()
 within(3,7,-.54-.18*chord+.08*strum)
 line('M-4 2L32 0',7,ink)
 line('M-4 2L35 0',2.5,sun)
 draw('M-22 -12Q-9 -20 -4 -8Q0 -6 5 -8Q17 -4 6 4L-3 5Q-21 22 -27 8Q-32 0 -22 -12Z',fire,ink,3)
 oval(-9,0,5.5,5,cream,ink,2.5)
 line('M-19 -7L-19 6M-14 0H14',1.9,ink)
 oval(36,-1,6.2,3.6,sun,ink,2.5)
 oval(21,0,5,4,cream,ink,2.5)
 end()
 within(-24,-2,.58*strum);c.translate(24,2)
 draw('M-27 -4Q-35 2 -22 11L-15 14L-10 9L-15 4L-19 4L-21 -4Z',aqua,ink,2.5)
 oval(-13,9,5,4,cream,ink,2.2)
 end();end()
 for(let j=0;j<3;j++){
  const parked=j===0&&u>.7
  const t=parked?0:clamp((u-.22*j)/.67)
  const size=sin(t*PI)
  if(j&&size<.01)continue
  const x=j===1?-20-18*t:23+11*t
  const scale=1+.28*size
  within(x,-24-6*t,.31*sin(5*t),scale)
  c.globalAlpha*=j?size:parked?span(u,.86,1.17):1-span(t,.61,1)
  line('M1 0V-14L10 -11',5,ink)
  oval(-3,0,6,4.6,ink)
  if(size>.01){
   c.globalAlpha*=size
   line('M1 0V-14L10 -11',2.2,gold)
   oval(-3,0,4,2.7,gold)
  }
  end()
 }
}
function chomp(u){
 const springBack=spring(u-.28,8,18)+.65*spring(u-.55,9,21)
 const open=pulse(u,0,.18,.2,.28)+.71*pulse(u,.34,.45,.49,.55)
 const snap=pulse(u,.18,.28,.33,.43)+.83*pulse(u,.46,.55,.62,.94)
 const bite=.51*open
 const s=1+.14*open+.2*snap
 within(-4*open+7*snap,-3*open-4*snap,-.16*open+.13*snap+.13*springBack,s,s-.12*springBack)
 // Lift the fixed jaw off the plate, then hinge its lower half at the cheek.
 c.save()
 c.clip(new Path2D('M-56 -56H56V-6L42 -5L-4 0L5 17L8 19L18 23V56H-56Z'))
 c.drawImage(art,1100,1467,275,275,-55,-55,110,110)
 end()
 within(-4,0,-.108,1,1-.57*snap)
 c.rotate(.108);c.translate(4,0)
 const throat=new Path2D()
 throat.moveTo(-4,0);throat.lineTo(42,-5)
 throat.lineTo(-4+42*cos(bite)-5*sin(bite),42*sin(bite)+5*cos(bite))
 throat.bezierCurveTo(27,20+31*bite,9,24+12*bite,-4,0)
 pen(throat,ink,ink,2.5)
 within(-4,0,bite);c.translate(4,0)
 draw('M6 11Q27 13 38 5Q31 21 15 20Q7 19 6 11Z',aqua,ink,3.6)
 draw('M2 4Q17 -3 25 9Q17 15 7 11Z',fire,null)
 line('M30 10L26 7L25 10M16 12L14 9L13 12',2,cream)
 end()
 draw('M-1 0L7 -1L4 6ZM10 -1L19 -2L15 6ZM22 -2L29 -3L26 5ZM31 -3L39 -4L35 3Z',cream,null)
 end()
 line('M-4 0L42 -5M-7 3Q-8 -1 -4 -4',2.5)
 if(snap>.01){
  c.globalAlpha*=snap
  draw('M-18 -30L0 -21L13 -28Q10 -40 1 -33Q-11 -42 -18 -30Z','#22bdbc',ink,2.8)
  line('M-18 -30L0 -21L13 -28',3.4)
 }
 end()
 if(snap>.01){
  within(54,-13,-.1,snap)
  line('M6 -5L19 -15M10 2L25 2M6 9L16 17',7)
  line('M6 -5L19 -15M10 2L25 2M6 9L16 17',3,gold)
  end()
 }
}

function rexPose(A,dinner){
 const {z,t}=A
 const launch=span(z,3.81,4.38),home=span(z,4.948,5.49)
 const away=launch-home
 const [px,py]=dinner?A.letters[0].base(85,49):[(phone?94:123)+4*sin(t*1.7)+(phone?.947:1.03)*85,(phone?296:276)+4*sin(t*1.7)+36]
 const strain=pulse(z,3,3.55,3.84,4.13)
 const kick=spring(z-5.82,6.8,18)
 const lurch=sin(PI*away)
 const stretchJerk=spring(z-3.53,5.6,24)
 const closeX=px+strain*(phone?-27:127)+15*kick+stretchJerk*(phone?-13:27)
 const closeY=py+strain*(phone?54:-21)+11*kick+stretchJerk*(phone?25:-6)
 const dx=phone?cubic(closeX,closeX-68,68,A.mouth[0],away):mix(closeX,A.mouth[0],away)
 const dy=phone?cubic(closeY,closeY+165,A.mouth[1],A.mouth[1],away):mix(closeY,A.mouth[1],away)+(z>4.94?31:42)*lurch
 const size=(phone?.85:.895)*(1+.044*dinner)*(1-smooth((away-.45)/.54))*(1+.32*lurch+.15*strain+.15*kick)
 return {px,py,dx,dy,away,strain,lurch,kick,size}
}
function passenger(P,A,dinner){
 const {z,t}=A
 const {px,py,dx,dy,away,strain,lurch,kick,size}=A.rex
 pin(4,px,py,away>.01||strain>.1)
 if(size<.01)return
 // His claws are still on the noodle after the last knot is gone.
 const stretch=pulse(z,3.12,3.54,4,4.24)
 if(stretch>0){
  const anchor=P?[P.x-7,P.y]:A.mouth
  twine([dx-9*size,dy+31*size],anchor,t,12*stretch,27*(1-stretch)+9+6*sin(z*17))
 }
 const dazed=heist?pulse(z,5.48,5.78,6.23,6.55):pulse(z,5.48,5.78,6.83,7.12)
 const shake=.19*sin((z-6.78)*44)*pulse(z,6.78,6.88,7,7.18)
 within(dx,dy+.9*sin(4.3*t),-.14+sin(3.2*t)*.053+.29*strain+.28*kick+lurch*.48+T*span(z,5,5.8)+shake,size,size*(1-.12*strain))
 const u=reactionTime(4)
 if(u>=0&&u<1.2)chomp(u)
 else printChunk(4)
 // Keep the tiny claws above the strand while the rest of him hangs on.
 const grip=dinner*(1-span(z,3.96,4.23))
 if(grip>.01){
  within(-6,32,0,grip)
  noodle('M-42 14C-14 24 -25 -9 1 -4S11 19 41 3',10)
  for(const xx of [-12,11]){
   within(xx,-6+3*strain,.11)
   draw('M-10 2C-8 -14 11 -11 10 4L5 10L3 4L0 11L-4 3L-7 9Z',cream,ink,2.2)
   end()
  }
  end()
 }
 if(dazed>.001){
  // One short double take, then a head shake to clear the stars.
  for(const x of [-9,7]){
   within(x,-23,13*z,dazed*(x<0?1:.83))
   oval(0,0,10,10,cream,ink,2.6)
   line('M1 0Q2 -2 0 -2C-4 -2 -4 4 0 4C8 4 7 -7 -1 -7Q-6 -7 -7 -3',2.4)
   end()
  }
  within(0,-51,.15,dazed)
  oval(0,0,32,7,null,ink,5)
  oval(0,0,32,7,null,cream,1.8)
  for(let j=0;j<3;j++){
   const a=6*z+T*j/3
   within(32*cos(a),7*sin(a),a*2)
   draw('M0 -12L4 -4L12 -4L6 2L8 10L0 6L-8 10L-6 2L-12 -4L-4 -4Z',gold,ink,2.7);end()
  }
  end()
 }
 const surprise=pulse(z,2.66,2.85,3.12,3.39)
 if(surprise>0){
  within(38,-34,.45,surprise)
  line('M0 -18V-4',10,ink);line('M0 -18V-4',5,gold)
  oval(0,6,4.6,4.6,gold,ink,3);end()
 }
 end()
}


const pasta='#ffca49', tomato='#f04418'
function noodle(p,w,sauced=false){
 line(p,w+5,ink)
 line(p,w,sauced?'#e43a13':'#e27917')
 within(0,-w*.105)
 line(p,w*.65,sauced?'#ff7620':pasta)
 c.translate(0,-w*.085)
 line(p,w*.21,sauced?'#ffbe45':'#fff1a0')
 end()
}
function meatball(){
 draw('M-17 -9Q-12 -20 -1 -18Q11 -21 17 -8Q23 2 15 13Q8 20 -4 18Q-15 19 -19 6Q-23 -3 -17 -9Z','#9a310e',ink,3.6)
 draw('M-17 -8Q-4 -24 12 -12L13 -3Q7 -5 4 2Q-1 -3 -5 3Q-10 2 -14 9Q-20 4 -17 -8Z','#df5720',null)
 draw('M-17 -9Q-4 -24 11 -14Q21 -9 17 -2C14 -6 10 -4 10 3Q6 10 3 2Q4 -8 -2 -6Q-13 -4 -17 -9Z',tomato,'#721f10',1.7)
 line('M-11 -11Q-7 -15 -2 -14M4 -13L6 -12',3,'#fff4bf')
 for(const [x,y] of [[-11,0],[2,11],[-5,8],[13,6]])oval(x,y,2.1,1.65,'#541c0a')
 draw('M-10 12Q2 17 11 9Q5 20 -10 12','#561d12',null)
}
function basil(){
 draw('M0 0Q-25 -3 -21 -21Q-3 -19 0 0M0 0Q-2 -22 16 -24Q21 -5 0 0Z','#92cf31',ink,3.2)
 line('M-14 -13L0 0L10 -16',2.3,'#2b5716')
}
function sauce(){
 draw('M-29 0Q-28 -13 -17 -10Q-8 -23 1 -12Q16 -14 17 -9Q25 -11 31 -5Q38 4 23 4Q13 5 15 13Q17 24 10 23Q5 22 7 12Q9 2 0 3Q-7 9 -14 3Q-21 1 -25 5Q-30 7 -29 0Z',tomato,ink,3)
 line('M-19 -5Q-11 -4 -11 -9Q-8 -13 -4 -10M10 -7L15 -6M10 14L10 18',2.6,'#ffbf73')
}

// Each cubic runs from the loose end to the last bend on the page.
// Keep the lettering as real lengths of pasta. The long strokes and
// overpasses peel at slightly different times to open up the braids.
const recipes=[
 [ // P
  [19, 41,157, 6,186,8,118,14,88, 17,55,-2,12,55,12, 98,12,133,4,133,55, 133,116,66,94,23,106],
  [17, 25,158, 59,142,21,103,38,89, 50,79,86,92,109,80, 129,70,114,28,96,29, 66,31,47,14,34,44, 20,82,63,96,44,120],
  [17, 48,157, 55,124,18,111,23,87, 26,61,55,69,47,35, 39,5,83,17,106,21],
  [14, 124,42, 137,89,88,71,67,90, 48,108,3,93,17,62]
 ],
 [ // U
  [19, 111,15, 143,-1,123,69,132,96, 146,172,89,159,55,159, -9,157,22,69,13,32, 6,5,37,3,39,23],
  [18, 92,16, 82,50,120,67,112,104, 109,134,104,151,64,142, 20,133,27,113,34,79, 41,50,9,40,27,14],
  [16, 114,12, 96,40,137,56,111,79, 79,108,115,138,66,126, 25,116,66,93,49,57, 40,36,60,29,45,12],
  [16, 125,47, 121,20,85,34,94,71, 108,122,148,151,78,157, 48,160,33,127,14,109],
  [14, 17,96, 33,74,57,44,32,27]
 ],
 [ // K
  [19, 119,13, 100,-1,94,25,75,39, 54,54,44,78,27,87, 64,86,90,168,118,157],
  [19, 116,147, 108,105,81,106,71,79, 93,64,109,34,130,27],
  [16, 132,132, 117,113,66,81,55,87, 69,59,102,66,113,32, 120,18,124,18,126,17],
  [16, 129,145, 87,163,108,97,51,102, 35,54,94,65,87,29],
  [19, 31,15, 69,-4,44,48,48,83, 53,127,64,175,20,155, -4,142,25,102,14,67, 5,37,12,11,33,13],
  [16, 43,148, 14,115,51,89,34,62, 26,49,17,24,42,20],
  [15, 18,141, 7,94,62,96,44,56, 39,41,22,36,22,19]
 ],
 [ // E
  [19, 123,40, 138,5,119,8,89,12, 65,17,21,-2,17,36, 7,87,30,96,14,137, 6,176,95,148,115,159, 130,164,140,139,124,132],
  [18, 111,18, 93,54,43,2,35,41, 27,81,62,60,105,67, 133,72,124,102,97,96, 54,86,24,103,33,126, 42,156,108,129,111,151],
  [16, 130,141, 93,162,73,119,40,136, 34,105,65,111,48,77, 18,15,99,59,121,29],
  [15, 112,82, 80,69,58,115,25,83, 6,62,61,31,30,20],
  [14, 104,136, 79,145,52,159,39,146, 15,119,4,111,32,75, 41,62,80,89,91,82]
 ]
]
// Sample once by length so a bend feeds the fork at the same speed
// as a straight run. Avoid allocating a cache entry per animated path.
function tracePasta([width,x,y,...knots]){
 const points=[[x,y,0]]
 let length=0
 for(let i=0;i<knots.length;i+=6){
  const [ax,ay,bx,by,cx,cy]=knots.slice(i,i+6)
  const n=Math.max(15,Math.ceil((Math.hypot(x-ax,y-ay)+Math.hypot(bx-ax,by-ay)+Math.hypot(cx-bx,cy-by))/4))
  for(let j=1;j<=n;j++){
   const u=cubic(x,ax,bx,cx,j/n),v=cubic(y,ay,by,cy,j/n)
   const prev=points[points.length-1]
   length+=Math.hypot(u-prev[0],v-prev[1])
   points.push([u,v,length])
  }
  x=cx;y=cy
 }
 for(const p of points)p[2]/=length
 // Only two resting outlines per strand, one for each layout.
 const still=[false,true].map(narrow=>{
  const path=new Path2D()
  const mark=(a,b)=>[(a-.106*b)*(narrow?.953:1.02),b*(narrow?.961:.942)-.068*a]
  path.moveTo(...mark(points[0][0],points[0][1]))
  for(let j=0;j<knots.length;j+=6){
   path.bezierCurveTo(...mark(knots[j],knots[j+1]),...mark(knots[j+2],knots[j+3]),...mark(knots[j+4],knots[j+5]))
  }
  return path
 })
 return {width,points,still}
}
const bundles=recipes.map(rows=>rows.map(tracePasta))
// Each strand takes a different turn at the front of the queue.
// Small screens start at the foot of the E, large ones at its crown.
const stagger=(i,k)=>.213*k/(bundles[i].length-1)
const peel=(i,k,d)=>stagger(i,k)+.327*(phone&&i===3&&k===0?1-d:d)

// Local coordinates include the black outline and shiny, uneven ends.
// The top of each letter follows the slope of the gold type.
function typeset(i,A){
 const {t,z}=A
 const slant=-.068
 const x=(phone?80:116)+[0,151,307,461][i]*(phone?.966:1.03)+3*sin(t*1.7)
 const y=(phone?292:278)-[0,10,20,31][i]+3*sin(t*1.7)
 const sx=phone?.953:1.02,sy=phone?.961:.942
 const base=(a,b)=>[x+sx*(a-.106*b),y+sy*b+slant*a]
 // E, K, U, P in overlapping waves. Release fills the first 54%
 // of each wave, leaving 46% for the very last point to reach the lips.
 const start=2.035+(3-i)*.363
 const age=(z-start)/1.192
 // The final tuck runs from the rotating fork to the moving mouth.
 const catchUp=span(z,2.78,3.24)
 const ex=mix(A.hook[0],A.mouth[0],catchUp),ey=mix(A.hook[1],A.mouth[1],catchUp)
 const strain=pulse(age,-.14,.02,.02,.27)
 const [midX,midY]=base(71,91)
 const travel=(a,b,delay,k=0)=>{
  const [u,v]=base(a,b)
  const q=clamp((age-delay)/.46)
  const x=u-(phone?2:7)*strain,y=v+(phone?-6:3)*strain
  if(!q)return [x,y,q]
  if(q===1)return [ex,ey,q]
  // The bends draw together as the wave travels toward the tines.
  const f=q*q*(2.25-1.25*q)
  const gather=span(f,0,.68)
  const X=mix(x,midX,gather),Y=mix(y,midY,gather)
  const spread=(k-(bundles[i].length-1)*.5)
  const bow=sin(PI*f)
  const wave=bow*(25*sin(10.8*f-13.8*z+i*.8)+11*sin(16*f-18*z+1.18*k)+spread*10)
  const flick=sin(1.43*k-19*z+f*14)*pulse(q,.01,.18,.2,.47)
  if(phone){
   const bend=span(i,1,3)
   return [cubic(X,X*.65+14,28,ex,f)+wave+18*flick+140*bend*f*(1-f)**3,
    cubic(Y,Y+175,ey+18,ey,f)+wave*.44+135*bend*f*(1-f)**3,q]
  }
  return [mix(X,ex,f)+wave*.18,mix(Y,ey,f)+wave+bow*24+25*flick,q]
 }
 const [ix,iy,q]=travel(...[[29,110],[73,99],[35,79],[55,85]][i],.283,i===2?3:2)
 const [ax,ay]=travel(78,89,.266,1)
 const scale=[.81,.83,.92,.94][i]*(1+.23*sin(PI*q))*(1-span(q,.46,1))
 return {i,base,travel,age,ix,iy,x:ax,y:ay,scale,angle:slant+.042*sin(t*2+i*3)+(i%2?-1:1)*q*1.67,
   bend:0,dist:clamp(age),active:age<1}
}
// On a phone the twirl begins below the word. The curled end of
// the E hangs from the lower stroke to the fork. The fork draws the loop
// taut, and the rest of the letter comes after it.
function firstLoop(L,A){
 const {t,hook:[x,y]}=A
 const unravel=span(L.age,.01,.51)
 const size=1-span(L.age,.376,.51)
 if(size<.01)return
 if(!phone){
  const [a,b]=L.travel(123,40,0)
  twine([a,b],[x,y],t,13*size,13*(1-unravel))
  return
 }
 const [a,b]=L.travel(14,137,.097)
 const slack=1-unravel
 const wave=slack*(13*sin(t*3.8)+16)
 const p=new Path2D()
 p.moveTo(a,b)
 const u=mix(a,x,.45),v=mix(b,y,.51)-19*slack
 p.bezierCurveTo(a-13*slack,b+114*slack,u+73*slack,v-49*slack+wave,u,v)
 p.bezierCurveTo(u-88*slack,v+54*slack-wave,x+76*slack,y-73*slack,x,y)
 noodle(p,12.5*size)
}
// Little flecks of sauce spin off at the instant a bend comes free.
function whip(L){
 const {i,age}=L
 const f=span(age,.206,.62)
 if(f<=0||f>=1)return
 const [x,y]=L.travel(68,85,.18,2)
 const side=i%2?1:-1
 const size=sin(PI*f)
 within(x,y,phone?1.98:.14,size,size*side)
 curve([-55,56,-29,71,-3,69,17,62],3.2,cream)
 curve([-80,45,-67,53,-60,56,-50,58],2.6,gold)
 flake(-39,87,.64,-1.3+.64*f)
 oval(-59,80,4,3,tomato,ink,1)
 star(-20,-64,13,cream,f)
 end()
}

function braid(L){
 const rows=bundles[L.i]
 const strokes=[]
 const anchored=L.age<=0
 if(anchored){
  const [x,y]=L.travel(0,0,0)
  within(x,y)
 }
 for(let k=0;k<rows.length;k++){
  const {points,width,still}=rows[k]
  if(anchored){strokes.push({path:still[+phone],width});continue}
  const delay=stagger(L.i,k)
  const size=1-span(L.age-delay,.728,.787)
  if(size<.02)continue
  // Draw a smooth curve through a sparse set of samples. A taut
  // length needs fewer points than the original tight loops.
  const pts=[]
  const stride=3
  for(let j=0;j<points.length-1+stride;j+=stride){
   const [u,v,d]=points[min(j,points.length-1)]
   const p=L.travel(u,v,peel(L.i,k,d),k)
   if(p[2]!==1||!pts.length||pts[pts.length-1][2]!==1)pts.push(p)
  }
  if(pts.length<2)continue
  const path=new Path2D()
  path.moveTo(pts[0][0],pts[0][1])
  for(let j=1;j<pts.length;j++){
   const a=pts[j-2]||pts[0],b=pts[j-1],d=pts[j],e=pts[j+1]||d
   path.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,
    d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])
  }
  strokes.push({path,width:width*size*(1-.44*span(L.age-delay,0,.41))})
 }
 // The contact shadow unifies the strokes. Highlights stay on the
 // upper edge of every individual strand, even as its tangent rotates.
 const drop=1-span(L.age,.016,.246)
 if(drop>.015){
  within(0,6*drop)
  for(const {path,width} of strokes)line(path,width+6.5,ink)
  for(const {path,width} of strokes)line(path,width+1,'#84240d')
  end()
 }
 for(const {path,width} of strokes){
  line(path,width+5.5,ink);line(path,width,'#d5570a')
  within(-.65,-.14*width)
  line(path,width*.68,'#ffcd42')
  c.translate(0,-.156*width);line(path,width*.19,'#fff5b8')
  end()
 }
 if(anchored)end()
}

// The fork and the dinosaur each pull a loose end of the braid.
function twine(a,b,t,w,sag){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
 if(w<.5||len<2)return
 const dir=dx<0?-1:1
 const curl=sin(t*7.2)*min(17,len*.12)
 within(a[0],a[1],Math.atan2(dy,dx))
 const p=new Path2D()
 p.moveTo(0,0)
 p.bezierCurveTo(len*.18,dir*(sag+curl),len*.36,dir*(sag*.94-curl),len*.55,dir*sag*.31)
 p.bezierCurveTo(len*.8,dir*(-sag*.28+curl),len*.89,dir*(sag*.23-curl),len,0)
 noodle(p,w)
 end()
}
// Each topping has a home on a bend in the type.
const ingredients=[
 [['leaf',23,42,.77,-.48],['ball',24,75,.95,.08],['red',27,162,.78,.2],['drop',34,190,.53,-.2],['red',95,12,.73,.22],['red',86,90,.57,-.18]],
 [['red',31,13,.83,.06],['ball',112,65,.89,.2],['leaf',32,136,.86,.7],['leaf',108,140,.75,-.36],['ball',71,154,1.02,-.09],['red',114,20,.5,.17]],
 [['red',27,48,.7,.12],['leaf',91,41,.64,-.74],['red',118,21,.8,-.41],['red',25,155,.83,-.12],['drop',36,182,.54,-.11],['leaf',94,136,.89,.51],['ball',119,146,.91,.1]],
 [['red',112,13,.86,.23],['leaf',47,24,.88,-.6],['red',110,83,.58,.24],['leaf',83,143,.82,.49],['ball',39,140,.89,.12],['red',103,156,.75,-.26]]
].map((items,i)=>items.map(item=>{
 // Pin the garnish to a material point on the closest noodle.
 const [,a,b]=item
 let near=Infinity,knot=0,layer=0
 const rows=bundles[i]
 for(let k=0;k<rows.length;k++){
  for(const [u,v,d] of rows[k].points){
   const dist=(a-u)**2+(b-v)**2
   if(dist>=near)continue
   near=dist
   knot=d
   layer=k
  }
 }
 return [...item,knot,layer]
}))
function dress(L,A){
 for(const [kind,a,b,size,rot,knot,k] of ingredients[L.i]){
  const [x,y,q]=L.travel(a,b,peel(L.i,k,knot),k)
  if(q>.97)continue
  within(x,y,rot+.053*sin(A.t*3+a)+q*(a%2?3:-3),size*(1-span(q,.26,.98)))
  if(kind==='leaf')basil()
  else if(kind==='ball'){meatball();napoli(-1,-11,.54,-.12)}
  else if(kind==='drop')flake(0,4*sin(A.t*4),1,0)
  else napoli(0,0,1,0)
  end()
 }
}

// The top crust moves with the five letterforms. In its own drawing
// space the E starts at x=6, the T at 236 and the tip of the Y at 684.
function napoli(x,y,s,a=0){
 within(x,y,a,s)
 draw('M-30 1Q-27 -11 -16 -10Q-11 -20 0 -15Q15 -15 18 -8Q32 -9 33 4Q30 9 27 6Q17 -2 17 11C21 29 6 31 7 18Q8 7 2 7C-5 11 -3 2 -13 4C-18 15 -33 11 -30 1Z','#be190b',ink,3.3)
 draw('M-28 2Q-23 -10 -15 -8Q-7 -19 4 -13Q14 -12 17 -6Q28 -7 30 3Q16 -5 15 9C14 23 9 26 10 15Q12 4 2 4Q-3 8 -9 1Q-16 -2 -22 6Q-28 10 -28 2Z','#ff3810',null)
 line('M-20 -4L-15 -5M-10 -9Q-5 -14 2 -10M11 16L11 20',3.1,'#ffefa0')
 end()
}
function flake(x,y,s,lean){
 within(x,y,lean,s)
 draw('M1 -13Q1 -8 7 0C12 13 -10 13 -7 1Q-4 -3 1 -13Z','#ff3810',ink,2.8)
 oval(-3,1,1.6,3,cream,null,0,.32);end()
}
function crown(A){
 const {t,z,kick}=A
 const jerk=pulse(z,2,2.32,3.55,4.21)
 const slap=spring(z-5.35,5,15),shake=spring(z-2.24,3.8,20)
 const flex=sin(2.87*t)*1.8+shake*11+slap*14
 const wave=sin(t*2.19+.6)
 // Cut the edge of the type with deep, uneven contact shadows.
 line('M6 30C11 -10 48 10 79 4S135 32 173 6S226 34 260 10M560 11C620 14 654 -4 684 38',26,'#59110985')
 within(0,1.5+flex*.43,0,1,1+flex*.012)
 draw('M-13 23C-8 -3 18 -14 39 -11Q43 -29 74 -22Q98 -36 150 -26Q196 -29 203 -12Q241 -3 245 13L215 9L160 -4L97 1Z','#a32a11',ink,5)
 noodle('M12 18 C22 -37 66 6 98 -23S159 17 201 -6S236 0 258 2',20,true)
 noodle('M-3 35 C-23 9 7 -15 30 -6C51 4 67 -41 91 -27 S119 15 155 -12 S198 -22 214 -3',18)
 noodle('M1 43 C-6 14 45 -31 82 -8 S140 15 184 -1 S212 30 245 13',17)
 within(181,-15+1.3*wave,.54,1.36,1.21);basil();end()
 within(130,-31+1.8*wave,-.1+.07*wave+.52*shake-.49*slap,1.43,1.32)
 meatball();napoli(-1,-11,.56,-.12);end()
 noodle('M-16 45C-19 4 51 -1 69 -11 C108 -33 119 11 165 -6 C207 -22 186 8 223 12',15)
 napoli(157,-4,1.06,.21);napoli(32,2,.63,-.52)
 noodle('M-5 34C-2 -1 35 22 65 -5 S123 9 146 4 S176 -12 208 0 C238 14 230 36 256 10',13)
 napoli(91,3+.24*flex,.65+.09*wave,.21)
 // A short end hooks the crossbar, with its own delayed pendulum.
 let p=new Path2D()
 const sw=6*sin(2.9*t)+9*jerk+13*slap
 p.moveTo(221,5);p.bezierCurveTo(260,52,264,-14,305,1)
 p.bezierCurveTo(355,21,361,-36,388,10)
 p.bezierCurveTo(403,41,369+sw,53,384+sw,74+flex)
 noodle(p,13)
 const tip=new Path2D(),w=4*sin(t*3)+7*slap
 tip.moveTo(359,8);tip.bezierCurveTo(337,-34,324,16,313+w,37+flex)
 tip.bezierCurveTo(308+w,49+flex,299+w,52+flex,292+w,49+flex)
 noodle(tip,13)
 napoli(269,2,.58,-.14)
 flake(-30,16+5*wave,.72,.5)
 flake(-16,0+3*wave,.39,-.7)
 end()
 // Smaller second helping on the Y. Keep a clean patch of type in between.
 within(629,1+wave+slap*5,.03*wave+.08*slap)
 noodle('M-68 11 C-48 8 -44 -29 -10 -11 S18 -24 46 -8 S48 19 62 39',16,true)
 noodle('M-61 4 C-33 -3 -11 -44 19 -14 C36 5 65 -27 71 14 C76 55 46 34 49 72',15)
 noodle('M-49 11 C-12 17 -3 -38 44 -3 Q66 16 63 45',13)
 napoli(43,5,.91,.54);napoli(-57,8,.59,-.31)
 flake(63,61+6*wave,.98,-.18);flake(67,85+5*wave,.47,.05)
 end()
 const twinkle=pulse(z,1.34,1.52,1.53,1.75)+pulse(z,7.8,8,8.01,8.26)
 if(twinkle>0)star(107,-44,17*twinkle,cream,.21)
}
// A continuous strand drapes from the shoulder of the E (Y on wide
// screens). Its free end winds around the moving fork before the bite.
function looseEnd(A,x,y,dinner){
 const {t,z,hook}=A
 const pull=span(z,1.79,2.35)
 const f=dinner*(1-pull)
 const sway=sin(3.22*t-1.4),curl=sin(2.5*t+.72)
 const recoil=spring(z-2.47,4,17)+spring(z-5.65,4,14)
 const tip=phone?[x+15+17*sway,y+332+13*curl]:[x+34+10*curl,y+115+7*sway]
 const a=mix(tip[0],hook[0],f),b=mix(tip[1],hook[1],f)
 const r=1-.56*pull+.56*span(z,5,5.4)
 const p=new Path2D()
 p.moveTo(x,y)
 if(phone){
  // Slide the last bend down with the fork. All the upper bends stay
  // clear of the little Roman ruin, even while he tugs on the end.
  const k=x-65+curl*5,belly=18*recoil
  p.bezierCurveTo(x+1,y+53,k-14,y+58,k+8,y+111)
  p.bezierCurveTo(k+23,y+147,k+65+8*r,y+145,k+19,y+186)
  const v=mix(y+247,b-59,f*.53),u=k+30+belly+7*sway
  p.bezierCurveTo(k-27,y+227,k+6+belly,v-35,u,v)
  p.bezierCurveTo(u+24,v+35,a+9-22*sway,b-45,a,b)
 }else{
  const k=x+62+10*recoil
  const v=mix(y+68,b-12,f),u=mix(k,a-28,f)
  p.bezierCurveTo(x+4,y+48,u+15-31*f,y+25,u,v)
  p.bezierCurveTo(u-13+30*f,v+33-22*f,a+18+7*sway-29*f,b-14+16*f,a,b)
 }
 noodle(p,13.6)
 if(phone){
  napoli(x-48,y+78,.61,-.8)
  flake(x-73,y+110+4*curl,.64,.28)
 }else napoli(x+45,y+41,.56,.56)
}

let stars=[]
function sprinkle(){
 const rand=seed(264)
 stars=[]
 for(let i=0;i<53;i++){
  const x=W*rand(),y=H*rand()
  if(y<86||(!phone&&x<637&&y>458))continue
  stars.push([x,y,3+rand()*10,rand()*6])
 }
}
function sky(t,pull){
 for(const [x,y,r,phase] of stars){
  const f=sin(t*1.3+phase)
  star(x,y,r*(.69+.41*f),phase<2?gold:cream,phase*.12)
 }
 // Curves at several radii run into the event horizon.
 within(X,Y,-.54,R/155)
 const narrow=innerWidth<960
 for(let i=0;i<45;i++){
  const f=(i*.391+.15*t+pull*.35)%1
  const a=(i%2?PI:0)+f*1.61+.12*sin(i*23)
  const rx=155+(i%2&&narrow?160:265)*(1-f),ry=149+35*(1-f)
  const x=cos(a)*rx,y=ry*sin(a)
  c.globalAlpha=clamp((1-f)*4)*clamp(f*4)
  arc(0,0,rx,ry,a-.04-(i%5)*.036,a,i%3?cream:ink,i%4+1)
  if(i%7===0)star(x,y,11,cream,a)
 }
 c.globalAlpha=1;end()
 // Chips of planetary rock. Each little moon has its own eccentric path.
 for(let i=0;i<6;i++){
  const f=(i*.611+t*.069+pull*.16)%1
  const a=-2.82+f*2.58+i*.39
  const rx=(phone?327:344)-174*f,ry=298-f*129
  const x=X+cos(a)*rx,y=Y+sin(a)*ry
  c.globalAlpha=clamp(f*7)*clamp((1-f)*6)*(phone?1:clamp((y-84)/31))
  within(x,y,a+t*.75,(1-f*.6)*(.4+i*.11))
  const rock='M-21 -6L-11 -15L1 -16L11 -11L18 1L14 11L-5 17L-15 11Z'
  draw(rock,i%3===1?aqua:gold,ink,3.5)
  draw('M-19 -8L-12 5L3 6L13 0L16 4L13 10L-4 15L-14 10Z',ink,null)
  line('M-13 -10L-9 -12L0 -13',2.6,cream)
  oval(1,-4,4.3,3.4,ink)
  oval(-6,0,2,1.6,ink)
  end()
 }
 c.globalAlpha=1
}
// All clocks below are in seconds. Z describes the comedy beats, while
// t keeps the offbeat drift of the paper planets continuous through replays.
const span=(z,a,b)=>smooth((z-a)/(b-a))
const pulse=(z,a,b,d,e)=>span(z,a,b)-span(z,d,e)
function spring(t,k=6.5,f=16){return t<=0?0:sin(t*f)*Math.exp(-t*k)}
function acting(z,t){
 const see=pulse(z,1.28,1.83,4.21,4.7)
 const reach=pulse(z,1.57,2.12,2.13,3.27)
 const eat=pulse(z,1.97,2.82,4.33,4.59)
 const shock=pulse(z,4.32,4.54,4.82,5.06)
 const gasp=pulse(z,4.76,5.01,5.53,5.93)
 const toss=span(z,6.34,6.58)-span(z,6.58,6.75)-.68*pulse(z,6.61,6.75,6.75,7.14)
 const sniff=heist?0:pulse(z,8.5,8.72,8.97,9.11)
 const realise=heist?pulse(z,7.13,7.32,8.48,8.93):pulse(z,8.04,8.21,8.84,9.08)
 const snack=heist?.83*pulse(z,7.01,7.31,7.85,8.21):pulse(z,7.04,7.35,7.47,7.59)+sniff
 const gulp=heist?.87*pulse(z,8.04,8.28,8.82,9.04):pulse(z,7.47,7.56,7.57,7.78)+pulse(z,8.98,9.09,9.11,9.27)
 const anticipation=pulse(z,1.25,1.59,1.59,1.97)
 const kick=pulse(z,4.78,5.01,5.07,5.6)
 const chew=shock*(.61+.39*cos((z-4.42)*T*3.7))
 const wind=pulse(z,2.04,2.92,4.05,4.54)
 const puff=pulse(z,4.31,4.68,5.53,5.84)
 const retreat=pulse(z,4.25,4.7,4.87,5.9)
 const world=R/155
 const lift=pulse(z,2.09,3.26,4.33,4.89)
 // The head and the mouth share one transform. Everything the character
 // eats lands at this same moving point, even while his head turns.
 const tilt=-.12+.046*sin(t*2.06)+.145*eat-.16*shock+.24*kick+.11*anticipation+.02*sin(z*17)*eat-.17*snack+.14*gulp+(heist?-.21:.165)*realise-.08*sniff
 const fx=-21-13*realise-12*eat+9*shock+25*kick,fy=3+sin(t*2.13)*4-3*shock+6*kick-10*snack+6*gulp+13*realise
 const mx=4-snack*25+sniff*24-eat*40+shock*5-gasp*14,my=55+2.5*chew-6*gasp
 const mouth=[X+world*(fx+mx*cos(tilt)-my*sin(tilt)),Y+world*(fy+mx*sin(tilt)+my*cos(tilt))]
 const flinch=spring(z-4.99,6.6,17)
 // Aim the tines in stage space and solve back along the shaft to the wrist.
 // As the wrist rolls it takes a little of the pasta around the fork with it.
 const idle=-.265+.095*sin(t*1.91)
 const bite=1.36+.018*sin(z*11)
 const angle=idle+.145*anticipation+reach*(phone?.29:-.28)+lift*(bite-idle)+retreat*(-.28)+.47*kick+.16*flinch-.24*toss
 // Grip a little higher on the shaft as it crosses the caption.
 const length=208-23*lift-13*reach-9*anticipation-16*kick-(phone?0:24*pulse(z,2.37,2.85,3.04,3.48))
 const ix=-230+10*sin(1.94*t)+14*anticipation+length*sin(idle+.145*anticipation)
 const iy=84+11*sin(t*2)+24*anticipation-length*cos(idle+.145*anticipation)
 // The two layouts approach a different point on the same tangle.
 const catchX=phone?-212:-340,catchY=phone?-233:-50
 const tracking=span(z,1.61,2.1)-span(z,3.32,4.19)
 const drag=(z<2.11?0:sin(PI*span(z,2.11,3.26)))
 let tipX=mix(ix,catchX,tracking)-drag*(phone?38:0)
 let tipY=mix(iy,catchY,tracking)+drag*(phone?24:-6)
 const forkX=(mouth[0]-X)/world-42,forkY=(mouth[1]-Y)/world-2
 tipX=mix(tipX,forkX,lift)-29*toss-42*retreat-12*kick-drag*(phone?53:5)
 tipY=mix(tipY,forkY,lift)+43*toss+3*retreat+33*kick+drag*(phone?74:0)
 const handX=tipX-length*sin(angle),handY=tipY+length*cos(angle)
 const hook=[X+tipX*world,Y+tipY*world]
 return {z,t,see,reach,realise,eat:eat+snack,shock:shock+gulp,gasp,kick,chew,wind,puff,retreat,lift,
  fx,fy,mx,my,tilt,mouth,flinch,angle,length,handX,handY,hook,drag,anticipation}
}
function cubic(a,b,d,e,t){
 const k=1-t
 return k*k*k*a+3*k*k*t*b+3*k*t*t*d+t*t*t*e
}
// A meniscus flows into a round, weighted tip. During release the neck
// narrows first, then springs back independently of the falling bead.
function drip(x,y,s,h,lean=0,pinch=0,retract=0){
 within(x,y,lean,s)
 const neck=7-6.7*pinch,r=(8.8+.8*pinch)*(1-.87*retract)
 const d=new Path2D()
 d.moveTo(-16,-2)
 d.bezierCurveTo(-7,-2,-neck,h*.26,-neck,h*.45)
 d.bezierCurveTo(-neck,h*.69,-r,h-6,-r,h)
 d.bezierCurveTo(-r,h+1.45*r,r,h+1.35*r,r,h)
 d.bezierCurveTo(r,h-6,neck,h*.69,neck,h*.45)
 d.bezierCurveTo(neck,h*.29,9,-2,16,-2)
 draw(d,'#acd915',ink,4)
 curve([-15,-5,-6,-10,4,-1,15,-6],6,'#aedb13')
 curve([r-2,h-4,r,h+2,4,h+.78*r,0,h+.78*r],3.8*(1-retract),'#688e0a')
 curve([-5,-6,-6,2,-3,3,-neck*.5,h*.39],3.1*(1-.84*pinch),pear)
 oval(-.4*r,h-1,.3*r,.46*r,'#ffffd1',null,0,.25)
 end()
}
// Both passes share a clock. The top half of the neck recoils into the P
// while the lower half falls in front of the lower edge of the lettering.
const dropAge=t=>(t+.54)%4.6-1.49
const dropVisible=z=>1-pulse(z,1.68,2.1,6,6.48)
function liquid(L,A){
 const {i}=L,{t,z}=A
 const sway=.075*sin(t*2.1+i*2)-.065-.22*L.bend
 const wobble=sin(t*(1.86+i*.21)+i*2.15)
 // Most drops cling. The drop in the hollow of the P breaks away.
 if(i===0){
  const age=dropAge(t),release=dropVisible(z)
  const grow=age<0?span(age,-1.49,0)*release:0
  const retract=age>=0?(1-span(age,0,.16))*release:0
  const neck=pulse(age,-.38,0,0,.15)*release
  const h=16+28*grow+5*retract-12*spring(age,9,21)*release+2*wobble*(1-grow-retract)
  drip(86,105,1,h,sway*(1-grow-retract),neck,retract)
  drip(108,100,.52,12-3*wobble,-.2)
 }else if(i===1){
  drip(103,156,1.06,19+8*wobble+2*sin(t*3.3),sway)
 }else if(i===2){
  drip(29,158,.83,21+6*wobble,sway+.12)
  drip(112,159,.55,15-4*wobble,sway-.09)
 }else{
  drip(90,158,1.04,22+7*wobble,sway-.07)
  drip(108,39,.74,10-4*wobble,sway)
 }
 // A slow stream of air pockets under the painted surface of each letter.
 const f=(t*(.34+.037*i)+.21+i*.32)%1
 const r=(i===1?6:4.8)*pulse(f,0,.22,.82,1)
 if(r>.01)bubble([27,34,22,17][i]+3*sin(f*T),[87,97,110,145][i]-f*55,r)
}
function raindrop(P,A){
 const age=dropAge(A.t)
 if(!P||age<0||age>.59)return
 const visible=dropVisible(A.z)
 if(visible<.01)return
 // Project the point of detachment through the same slant as the P.
 const tx=86-P.w,ty=105+44-84
 const v=tx*sin(P.a)+ty*cos(P.a),u=tx*cos(P.a)-ty*sin(P.a)-.128*v
 const x=P.x+u*P.sx*cos(P.bank)-v*P.sy*sin(P.bank)
 const y=P.y+u*P.sx*sin(P.bank)+v*P.sy*cos(P.bank)
 // The last bubble pops just below the P.
 const land=y+43,tilt=P.bank
 const fall=clamp(age/.275)
 if(fall<1){
  const stretch=sin(PI*fall)*.24
  within(x,mix(y,land-4,fall*fall),0,visible*(1-stretch),visible*(1+stretch))
  draw('M0 -14C-1 -8 -9 -5 -9 1C-9 13 9 13 9 1Q9 -4 0 -14Z','#bde719',ink,3.3)
  oval(-3,0,2.3,3.7,cream,null,0,.27);end()
  return
 }
 const f=clamp((age-.275)/.315)
 within(x,land,tilt)
 const rise=sin(f*PI)
 oval(0,-2,visible*(11+17*f)*(1-f),visible*5*(1-f),acid,ink,1.8)
 for(let i=-1;i<2;i++){
  const r=visible*(1-f)*(i?5.6:4)
  oval(i*(7+22*f),-4-(i?17:24)*rise,r,r*1.29,acid,ink,1.9,-i*.74)
 }
 end()
}
// The splash and all four letters leave exactly the same moving point.
// A fast front, followed by a thinner tail that releases from the lips.
function splashPath(A,x,y,f){
 const [mx,my]=A.mouth
 const dx=phone?328:236
 const left=phone?-7:x+149
 return [cubic(mx,mx-dx,left,x,f),
  cubic(my,my+(phone?-86:89),y+(phone?122:70),y,f)]
}
function fountain(A,pieces){
 const {t,z}=A
 if(z<=4.9||z>=5.76)return
 const start=span(z,5.565,5.76),front=span(z,4.9,phone?5.305:5.365)
 const x=(phone?142+12*sin(13*t):171+236*span(z,5.3,5.69)),y=(phone?408:365)+8*cos(t*9)
 const dose=sin(PI*min(1,(front-start)*.62))
 if(dose<.01)return
 const points=[]
 for(let i=0;i<=96;i++){
  const u=i/96,f=mix(start,front,u)
  const [px,py]=splashPath(A,x,y,f)
  const [qx,qy]=splashPath(A,x,y,f+.003)
  const a=Math.atan2(qy-py,qx-px)
  const lip=.28+.72*span(u,0,.13)
  const r=dose*lip*(10+u*26+u*7*sin(20*f-30*t)+3*sin(37*f-42*t))
  const ripple=9*sin(22*f-26*t)*sin(f*PI)
  points.push([px-ripple*sin(a),py+ripple*cos(a),-sin(a)*r,cos(a)*r])
 }
 function ribbon(a,b,lo,hi,fill,edge,w){
  const path=new Path2D()
  a*=3;b*=3
  for(let i=a;i<=b;i++){
   const [x,y,dx,dy]=points[i]
   if(i===a)path.moveTo(x+dx*lo,y+dy*lo)
   else path.lineTo(x+dx*lo,y+dy*lo)
  }
  for(let i=b;i>=a;i--){
   const [x,y,dx,dy]=points[i]
   path.lineTo(x+dx*hi,y+dy*hi)
  }
  path.closePath();pen(path,fill,edge,w)
 }
 if(phone){
  // A secondary crest carries the new letters out of the splash.
  for(let i=1;i<pieces.length;i++){
   const a=pieces[i-1],b=pieces[i],r=17*b.bend
   if(r<.2)continue
   const path=new Path2D()
   path.moveTo(a.x,a.y)
   path.bezierCurveTo(a.x+45,a.y-67,b.x-21,b.y-48,b.x,b.y)
   line(path,r*2+3,ink);line(path,r*2,acid)
   within(0,-r*.44);line(path,r*.3,pear);end()
   oval(b.x,b.y,r*1.24,r*1.4,acid,ink,2)
  }
 }
 const gradient=c.createLinearGradient(points[0][0],0,points[96][0],0)
 gradient.addColorStop(0,'#c0f21e');gradient.addColorStop(.65,'#a8d606');gradient.addColorStop(1,'#dbff29')
 ribbon(0,32,-1,1,gradient,ink,4*dose)
 ribbon(1,32,-.92,-.54,'#79ac07')
 ribbon(2,18,.43,.71,pear)
 ribbon(20,31,.38,.64,cream)
 for(const i of [15,48,72,90]){
  const [x,y,dx,dy]=points[i]
  bubble(x-dx*.15,y-dy*.15,4*dose)
 }
 // Break up the banks of the ribbon. Droplets stretch, then let go.
 for(let j=0;j<5;j++){
  const phase=((z-4.9)*2.35+j*.2)%1
  const [bx,by,dx,dy]=points[10+Math.floor(phase*82)]
  const scale=sin(PI*phase)*dose
  if(scale<.03)continue
  const d=(j%2?1:-1)*(1+phase*2)
  within(bx+dx*d,by+dy*d,Math.atan2(-dx,dy),scale)
  draw('M-20 -2Q-6 -1 2 -8C23 -17 27 6 11 8Q-1 10 -20 -2Z',acid,ink,3.3)
  oval(8,-4,5,2.3,cream,null,0,-.35);end()
 }
 const [cx,cy]=points[96]
 oval(cx,cy,32*dose,28*dose,acid,ink,3*dose)
 oval(cx-9*dose,cy-16*dose,10*dose,4*dose,cream,null,0,-.24)
 for(let j=0;j<14;j++){
  const a=clamp((z-4.93-j*.029)/.49)
  if(a<=0||a>=1)continue
  const r=sin(PI*a)*(5+j%4*2.5)
  const [x,y]=splashPath(A,phone?108+j*32:165+32*j,phone?359:310,a)
  const lean=(j%2?-1:1)*sin(PI*a)*(38+j%5*12)
  within(x+(phone?lean:12),y+(phone?0:lean),a*2-.6,r)
  oval(0,0,.73,1.36,acid,ink,.22)
  oval(-.21,-.6,.2,.35,cream);end()
 }
}
function serving({z}){return z>4.48?0:1}

// The green letters take a separate, springy flight back into print.
function place(i,A){
 if(serving(A))return typeset(i,A)
 const {t,z}=A
 const [,offset,slope,tilt,w,px,py,k,da]=alphabet[i]
 const order=3-i
 const launch=phone?5.067+i*.102:4.907+.103*i,land=5.414+.088*i
 const out=clamp((z-launch)/(land-launch))
 const dist=1-smooth(out)
 const jump=spring(z-land,7.5,16)
 const idle=4*sin(t*1.7)
 const scaleX=phone?.947:1.03
 const bank=-.08+.018*sin(t*1.4)
 const a=tilt*PI/180
 const u=offset+w*cos(a)-84*sin(a),v=slope+w*sin(a)+84*cos(a)
 const bx=(u-.128*v)*scaleX,by=v*.94
 const hx=(phone?94:123)+idle+bx*cos(bank)-by*sin(bank)
 const hy=(phone?296:276)+idle+bx*sin(bank)+by*cos(bank)
 let x,y
 if(phone){
  // A single high crest rolls left to right. The letters unfurl
  // just behind the crest, like four impacts from one splash.
  x=cubic(118+i*68,60+i*130,hx-21,hx,1-dist)
  y=cubic(643-i*44,520-i*21,hy+29,hy,1-dist)
 }else{
  ;[x,y]=splashPath(A,hx,hy,1-dist)
 }
 const turn=sin(PI*dist)*(-.29+.126*i)
 const snap=sin(PI*out)
 x-=24*jump
 y+=17*jump
 const wobble=jump*.14+sin(t*1.9+i*1.6)*.007
 const wgt=smooth((out-.12)*1.25)
 const sx=scaleX*(wgt+.18*snap)*(1+.14*jump)
 const sy=.94*(wgt+.025*snap)*(1-.16*jump)
 const scale=smooth(out*1.22)
 const iconLean=bank+a+da+.14*jump+sin(t*1.83+order*2)*.045
 const ly=py-84,lx=px-w
 const ix=x+(lx-.128*ly)*scaleX*scale+snap*(phone?-22:9)
 const iy=y+(ly+lx*bank)*scale-(27+order*4)*snap
 const angle=iconLean+snap*(i%2?-.58:.44)
 return {i,w,x,y,sx,sy,a,bank:bank+turn+wobble,ix,iy,angle,scale:k*scale*(1+.33*snap),dist,
  active:dist<.9999,bend:snap}
}

function inkLetter(L,A){
 const {x,y,i,sx,sy,bank,a,w}=L
 if(sy<.004||sx<.003)return
 within(x,y,bank,sx,sy)
 c.transform(1,0,-.128,1,0,0);c.rotate(a);c.translate(-w,-84)
 c.drawImage(art,i*448,560,448,522,-30,-25,224,261)
 liquid(L,A)
 end()
}
function title(A){
 const {t,z,kick}=A
 const bob=4*sin(t*1.7),xs=phone?94:123,ys=phone?296:276
 const recoil=spring(z-5.33,5.8,15)
 const letters=A.letters
 for(const L of letters)pin(L.i,L.ix,L.iy,L.dist>.03)
 invite(z)
 const pieces=letters.filter(l=>l.active)
 const P=pieces.find(L=>L.i===0),dinner=serving(A)
 const x=xs+25,y=ys-112+bob*.6-8*kick-10*recoil
 const a=-.066+.009*sin(.97*t)-.013*kick,s=phone?.802:.835
 within(x,y,a,s,.687)
 c.transform(1,0,-.13,1,0,0);c.drawImage(art,0,0,1668,560,-110,-48,834,280);end()
 const dx=phone?-6*s:690*s,dy=phone?24:33
 looseEnd(A,x+dx*cos(a)-dy*sin(a),y+dx*sin(a)+dy*cos(a),dinner)
 within(x,y,a,s,1);crown(A);end()
 accents(A,pieces)
 if(dinner){
  if(letters[3].active)firstLoop(letters[3],A)
  for(const L of pieces)whip(L)
  for(const L of pieces)braid(L)
  for(const L of pieces)dress(L,A)
 }else{
  fountain(A,pieces)
  for(const L of pieces)inkLetter(L,A)
 }
 for(const L of pieces){
  if(L.scale<.018)continue
  within(L.ix,L.iy,L.angle,L.scale)
  drawIllustration(L)
  end()
 }
 passenger(P,A,dinner)
 if(!dinner)raindrop(P,A)
}

// The wet highlights are tied to distance, not frame number. Two short
// arcs give each green letter a painted smear on its way back.
function accents(A,pieces){
 const {t,z,hook}=A
 for(const L of pieces){
  const n=L.bend
  if(n<.24)continue
 const angle=phone?1.31-.52*L.dist:0
  within(L.x,L.y,angle,-1,1)
  const reach=38+49*L.sx
  const width=span(n,.24,.89)
  for(let i=0;i<2;i++){
   const h=(i?1:-1)*(42*L.sy+9),d=reach+width*39+i*8
   curve([-d,h,-d+13,h+2,-reach+3,h-13,-reach+16,h-4],width*2.6,i?cream:pear)
   if(n>.48){
    const x=-d-12-9*i
    oval(x,h-6*sin(t*12+L.i+3*i),6*width,3.4*width,acid,ink,1.6)
   }
  }
  end()
 }
 const twirl=pulse(z,2.026,2.118,2.143,2.36)
 if(twirl>0){
  const x=hook[0]+(phone?0:9),y=hook[1]-21
  star(x,y,55*twirl,gold,t*2)
  star(x,y,47*twirl,cream,t*2+.51)
 }
 const arc=pulse(z,2.22,2.47,2.84,3.09)
 if(arc>.001){
  within(hook[0],hook[1],A.angle)
  for(let i=0;i<2;i++){
   const b=z*12+i*PI
   c.beginPath();c.ellipse(0,11,65,23,.13,b,b+1.4*arc)
   c.strokeStyle=cream;c.lineWidth=arc*3;c.stroke()
  }
  end()
 }
 // The star pop leads the letters out of the mouth. Its pieces scatter
 // on their own arcs and evaporate before they reach the reading controls.
 for(let i=0;i<10;i++){
  const f=clamp((z-4.929-i*.008)/.52)
  if(f<=0||f>=1)continue
  const size=sin(PI*f),offset=-1.4+i*.297
  const theta=(phone?1.15:0)+offset*.52
  const d=(1-(1-f)**2)*(156+(i%3)*59)
  const x=A.mouth[0]-d*cos(theta),y=A.mouth[1]-d*sin(theta)+21*f*f
  if(i%3===2)star(x,y,19*size,cream,offset+f)
  else oval(x,y,(9-i%3)*size,4.8*size,i%2?acid:gold,ink,1.8,theta)
 }
}

function cheek(x,y,s){
 within(x,y,-.16,s,1)
 draw('M-14 1Q-6 -16 13 -9Q-4 -9 -14 1',cream,null)
 line('M-21 -6L-18 -12M-14 -12L-12 -16',2.6,fire)
 end()
}
function eye(x,y,rx,ry,ang,open,surprise,dx=lookX,dy=lookY){
 within(x,y,ang)
 if(open<.095)line('M-31 1Q-3 -19 29 0',8,cream)
 else{
  c.scale(1,open)
  oval(0,0,rx,ry,cream,black,3)
  within(-9+dx*7+surprise*10,-1+dy*12,0,1-.54*surprise,1-.57*surprise)
  draw('M-17 -10C-15 -38 16 -38 18 -3C20 37 -15 43 -18 3L-4 -2Z',black,null)
  oval(6,-15,3.9,5.6,cream);end()
 }
 end()
}
// A single set of lip controls interpolates the grin, the round intake,
// closed cheeks and the release. The teeth disappear behind the upper lip.
function lips(A){
 const {t,z,eat,gasp,puff,chew,shock,mx,my}=A
 const round=min(1,eat+gasp)
 const smile=(1-round)*(1-shock)
 const tension=sin((z-3.16)*19)*pulse(z,3.06,3.37,3.98,4.21)
 const height=max(1.4,(43+1.4*sin(t*4))*smile+eat*(28+tension*4)+gasp*(31+4*spring(z-5.01))-chew*4)
 const half=86*smile+eat*(21.6+3*tension)+25*gasp+42*shock
 within(mx,my,-.04-eat*.11)
 const sy=height/43, sw=half/86
 within(0,0,0,sw,sy)
 const open=new Path2D()
 open.moveTo(-86,-36*smile)
 open.bezierCurveTo(-54-round*32,-20-round*38,40+round*46,-16-round*42,86,-41*smile)
 open.bezierCurveTo(50+36*round,68-round*9,-49-37*round,70-round*11,-86,-36*smile)
 open.closePath()
 pen(open,black)
 c.save();c.clip(open)
 const teeth=span(smile,.14,1)
 if(teeth>.001){
  within(0,-53*(1-teeth))
  draw('M-98 -66H97L96 -34C47 12 -32 25 -95 -24Z',cream,cream,3)
  line('M-54 -4L-52 -21M-23 -11L-23 6M11 -10L9 12M46 -15L43 7M69 -23L66 -3',2.7)
  draw('M-4 3L3 11L-10 11Z',black,null)
  end()
 }
 within(-3,6+(1-max(teeth,gasp))*30,0,1+.55*gasp,1+.35*gasp)
 draw('M-52 34Q-30 -3 2 12Q31 -7 57 24L48 60H-48Z',fire,black,3)
 line('M-2 10Q7 10 16 18',2.8)
 line('M-30 16Q-23 12 -17 12',3.7,'#ffaf56')
 end()
 c.restore()
 pen(open,null,cream,min(12,(2.5+1.45*round)/min(sw,sy)))
 end()
 if(eat>.02&&shock<.85){
  within(0,0,0,span(eat,.57,.98)*(1-shock))
  curve([-27,-24,-43,-17,-40,14,-28,26],3,cream)
  line('M32 -8Q44 -6 54 -18M31 11Q45 12 49 19',3,cream)
  end()
 }
 if(shock>.35){
  within(2,2,0,span(shock,.35,.92))
  line('M-49 -3Q-38 8 -26 3Q-13 14 1 6Q15 15 28 5Q41 9 51 -5',4.8,cream)
  line('M-13 19Q-5 25 6 20',3.5,cream);end()
 }
 end()
}
// Follow the same trajectories that put the food on the fork. Short
// saccades shift from one ingredient to the next, then to the late T. rex.
function gaze(A){
 const {z,t,see,letters,rex}=A
 let dx=lookX,dy=lookY
 function toward(x,y,w){
  const u=x-X+16,v=y-Y+34
  const d=Math.hypot(u,v,32)
  dx=mix(dx,1.05+2.22*u/d,w)
  dy=mix(dy,1.36*v/d,w)
 }
 if(see>0){
  let x=letters[3].ix,y=letters[3].iy
  for(let i=2;i>=0;i--){
   const s=2.79+(2-i)*.363
   x=mix(x,letters[i].ix,span(z,s,s+.116))
   y=mix(y,letters[i].iy,span(z,s,s+.116))
  }
  const watchRex=span(z,3.69,3.82)
  toward(mix(x,rex.dx,watchRex),mix(y,rex.dy,watchRex),see)
 }
 if(z>=5.58&&z<8.51){
  const follow=pulse(z,5.58,6,heist?8.22:7.45,heist?8.5:7.73)
  const chase=heist?pulse(z,6.54,6.87,6.98,7.36):0
  dx=mix(dx,heist?-1.16+1.9*chase:-1.04+1.92*span(z,6.86,7.42),follow)
  dy=mix(dy,-1.12+.20*sin(6*t)+(heist?.84*span(z,7.3,8):2.39*span(z,7.09,7.43)),follow)
 }
 const wait=pulse(z,9.04,9.24,9.57,9.88)
 dx=mix(dx,1.22,wait);dy=mix(dy,0,wait)
 if(highlightSpot>=0&&positions[highlightSpot]){
  const p=positions[highlightSpot],u=reactionTime(highlightSpot)
  if(!p.flying&&u<1.2)toward(p.x,p.y,pulse(u,0,.15,.79,1.2))
 }
 return [dx,dy]
}

// Draw the last strand in mouth space. Its slack travels to the end as
// the lips pucker, with the sauce bead lagging by a few frames.
function stray(A){
 const {z,mx,my}=A
 if(heist||z<7.60||z>9.17)return
 const unfurl=span(z,7.6,7.96),slurp=span(z,8.65,8.98)
 const length=unfurl*(1-slurp)
 if(length>.003){
  const wiggle=sin(12*z)*4+spring(z-7.95,4.6,13)*12
  const sx=mx+mix(39,0,span(z,8.49,8.78))
  const sy=my+5
  within(sx,sy,.14+.11*sin(7.2*z),min(1,length*3),length)
  const p=new Path2D()
  const tip=4+wiggle-19*slurp
  p.moveTo(0,0)
  p.bezierCurveTo(-12,23,23+wiggle,28,6+wiggle,51)
  p.bezierCurveTo(-14+wiggle,76,tip-14,92,tip,92)
  p.bezierCurveTo(tip+11,94,tip+18,84,tip+8,78)
  noodle(p,12.5)
  napoli(5+wiggle,56,.5,-.42)
  end()
 }
 const snap=sin(PI*span(z,8.86,9.17))
 if(snap>.01)for(const s of [-1,1])star(mx+s*49,my+18,15*snap,gold,.27)
}
function face(A,mini=false,wink=0){
 const {t,z,fx,fy,tilt,see,eat,shock,gasp,kick,chew,puff,anticipation}=A
 if(mini)within(0,0);else within(X,Y,0,R/155)
 oval(0,0,151,151,black)
 arc(0,0,152,152,-1.99,-1.15,cream,3)
 arc(0,0,152,152,1.25,2.12,gold,3)
 if(!mini){
  arc(0,0,151,151,.41,.87,cream,2.6)
  arc(0,0,151,151,2.18,2.68,cream,2.6)
 }
 within(fx,fy,tilt)
 const blink=min(1,abs((t+1.09)%4.76-.45)*12,abs((t+1.09)%4.76-.74)*17)
 const b=sin(t*2.2)*3,wide=1+.12*shock-.14*eat
 const cross=mini||heist?0:A.realise
 const puzzledLook=!mini&&heist?A.realise:0
 const close=heist?pulse(z,7.32,7.39,7.41,7.5):pulse(z,7.43,7.51,7.54,7.66)+pulse(z,8.89,8.99,9.06,9.16)
 const open=(1-gasp)*(1-close)*(1-.19*anticipation)*mix(blink,1,pulse(z,1.21,1.58,9.17,9.38))
 const [dx,dy]=mini?[wink,0]:gaze(A)
 const pupil=min(1,shock+.55*puzzledLook)
 eye(-26,-34-chew*5,35,52*wide+4*wink,.21,open,pupil,mix(dx,2.94,cross),mix(dy,1.27,cross))
 if(wink<.91)eye(47,-36-chew*4,37,54*wide,.22,open*(1-wink),pupil,mix(dx,-.85,cross),mix(dy,1.26,cross))
 else line('M17 -27Q42 -62 80 -36Q44 -47 17 -27Z',10,cream)
 within(-15,-97-b-14*shock+8*anticipation-11*wink-11*puzzledLook+9*cross,-.06-.38*eat-.12*wink)
 draw('M-48 20C-43 -3 -20 -20 7 5Q-28 -4 -48 20',cream,null);end()
 within(58,-101+b-12*shock+25*wink+11*puzzledLook-8*cross,.03+.33*eat+.26*wink)
 draw('M-30 7C-3 -23 26 -7 35 18Q5 -4 -30 7',cream,null);end()
 cheek(-81-10*puff,26-7*puff,1);cheek(95+10*puff,19-6*puff,-1)
 if(puff>.002){
  for(const s of [-1,1]){
   // One cheek catches dinner first. Air shifts to the other one
   // just before the outburst and they deflate in the same order.
   const pressure=s<0?pulse(z,4.31,4.57,5.53,5.71):pulse(z,4.46,4.78,5.64,5.84)
   if(pressure<.005)continue
   const sway=s*.17*sin((z-4.61)*16)*pulse(z,4.31,4.56,4.94,5.27)
   within(s*(80+8*sway),51-6*sway,.14*s,pressure*(1.33+sway)*s,pressure*(1.34+.11*chew+sway))
   oval(0,4,44,43,cream,ink,3)
   draw('M-40 16Q-7 51 40 -1Q45 35 9 45Q-28 52 -40 16',shadow,null)
   line('M-13 -5L-3 -16M-3 -1L7 -12M7 0L13 -8',3.2,fire)
   line('M0 -26C34 -41 50 9 14 22',4.3,cream)
   line('M12 -6L7 4M22 -5L18 4',3.3,fire);end()
  }
 }
 lips(A)
 if(!mini)stray(A)
 end();end()
}

function fork(){
 draw('M-6 -62L-11 -154Q-36 -157 -37 -184L-38 -242L-29 -243L-22 -185L-16 -184L-16 -244L-8 -245L-3 -186L2 -186L7 -247L16 -246L15 -187L21 -189L29 -244L38 -242L36 -183Q34 -159 9 -154L7 -59L17 44Q17 63 1 66Q-16 66 -16 47Z',cream,ink,5)
 draw('M-31 -180Q-9 -158 30 -181Q26 -162 5 -161L1 -67L-2 -156Q-23 -160 -31 -180Z','#60b9c5',null)
 line('M-22 -169L-11 -163M6 34L5 49M-24 -196L-27 -222M18 -200L20 -221',2)
 line('M-4 -139L-3 -90',2.4,gold)
}
function fist(){
 draw('M24 -6Q45 -9 63 18C87 51 44 73 20 60Q-8 53 -20 33Z',cream,ink,6)
 draw('M25 48Q42 61 55 48Q70 37 60 17Q83 42 58 57Q38 68 25 48','#7cadae',null)
 draw('M-41 9Q-50 42 -21 48C5 58 18 39 36 34C64 11 42 -43 11 -43L-30 -36Z',cream,ink,5)
 draw('M-23 -17Q-65 -18 -52 12Q-56 40 -28 38L-7 36Q10 30 -1 15Q16 -1 -7 -15Z',cream,ink,5)
 draw('M-36 32Q-28 35 -3 29Q-14 45 -38 33M-52 7Q-48 15 -17 14Q-42 24 -52 13','#88bfbc',null)
 line('M-51 13Q-36 18 -14 14M26 10Q24 21 11 27M28 21L20 28',3)
 draw('M-45 -13C-62 -35 -34 -53 -8 -44Q6 -41 9 -28Q10 -12 -11 -13Q-29 -4 -45 -13Z',cream,ink,5)
 draw('M36 9C62 -34 22 -63 -12 -54Q-32 -49 -24 -33Q-20 -25 -2 -26Q-16 -4 -2 7Q10 17 28 4',cream,ink,5)
 line('M-2 -26Q5 -29 16 -24M-34 -38L-44 -32M3 -46L11 -45M20 -43L15 -35',2.6)
 draw('M2 6Q26 8 35 -25Q35 -2 23 5Q11 13 2 6','#87b4ae',null)
}
function arm(q){
 curve(q,32,cream);curve(q,27,ink);curve(q.map((v,i)=>v-(i%2?8:0)),2.8,'#29404a')
}
function leftArm(A){
 const {handX:x,handY:y,wind}=A
 within(X,Y,0,R/155)
 const elbow=min(241,y+125)+9*wind
 arm([-114,66,-127,229+wind*16,x+76,elbow,x,y])
 end()
}
function forkHand(A){
 const {handX:x,handY:y,angle,length,z}=A
 within(X,Y,0,R/155)
 within(x,y,angle,.93)
 // The four tines rotate about the shaft. Coils grow from the point
 // of contact and peel away as the last of the pasta runs out.
 const twist=span(z,2.07,2.95)
 const rot=twist*T
 const face=.24+.76*Math.sqrt(.023+.977*cos(rot)**2)
 within(0,0,0,face,length/(.93*219));fork()
 const coil=pulse(z,2.15,2.7,3.92,4.23)
 for(let i=0;i<3;i++){
  const f=span(coil,i*.14,1-i*.08)
  if(f<.012)continue
  const n=176+i*18-sin(rot)*4
  within(0,-n,0,f/face,f)
  const strand=new Path2D()
  strand.moveTo(-44,3)
  strand.bezierCurveTo(-41,16+3*i,40,9,44,-11)
  if(i===0){
   const d=sin(A.t*13)*12
   strand.moveTo(-44,3)
   strand.bezierCurveTo(-63,-18,-62+d,23,-54+d,34)
  }
  noodle(strand,11,i===1)
  if(i===2){within(21,5,-.22,.58);sauce();end()}
  end()
 }
 end();fist();end();end()
}

// The delinquent pigeon. The very tip of his bill is the grab point.
function pigeon(time){
 const a=T*3.6*time, flap=sin(a), drag=sin(a-.78)
 const slate='#607698', pearl='#d4e5e4', grey='#9aafc4', plum='#38314b', jade='#23a6a6'
 within(0,0,.04*sin(a-1.4))
 // Far wing beats a fraction ahead of the visible one.
 within(55,4,-.89-.96*sin(a+.1),.96,1.10)
 draw('M-6 7 Q-7 -23 16 -26 Q36 -30 68 -17 C88 -8 77 3 55 -1 Q72 12 42 10 Q40 18 22 11 Q8 17 -6 7Z',slate,ink,4)
 draw('M20 -24Q43 -25 69 -15Q43 -21 20 -19ZM45 -12L70 -7L42 -8Z',cream,null)
 draw('M23 -24 Q34 -19 30 -7 L24 1 Q29 -16 15 -23Z',plum,null)
 end()
 // Fan tail, shoestring legs.
 within(83,6,-.15+.13*drag)
 draw('M-3 6 Q44 -22 52 -8 Q54 -2 42 0 Q60 2 42 12 Q22 21 -2 16Z',plum,ink,4)
 draw('M5 5 Q39 -14 45 -9 L37 -2 L47 4 Q35 12 12 14Z',grey,null)
 line('M15 7L45 -1M31 -4L34 0M34 2L39 9',3)
 end()
 for(const f of [-1,1]){
  within(75+7*f,19,.28+f*.29*cos(a*.5))
  const leg='M-1 0Q11 13 27 8 M28 8L35 0 M27 8L40 7 M27 8L35 15'
  line(leg,9);line(leg,4.5,'#f86436')
  if(f===1){
   // Some people clearly have no intention of paying you back.
   within(28,8,.44+.23*sin(a*.86))
   draw('M0 -6 C15 -14 24 -12 42 -17 L47 6Q32 14 1 10Z','#bdec78',ink,3.5)
   line('M9 6Q18 10 43 3L40 -12Q23 -10 7 -6',1.8,'#275249')
   oval(25,-1,8,9,'#235a44')
   line('M27 -5Q18 -4 25 -1T23 3M25 -7V5',2,cream)
   end()
   line('M27 6L34 11',7);line('M27 6L34 11',3.6,'#f86436')
  }
  end()
 }
 // Belly, iridescent collar, and swept-back crest.
 draw('M16 -3 C10 -25 26 -38 45 -32 Q57 -43 65 -34 L55 -28 Q74 -29 60 -18 C64 -5 85 -11 105 8 Q112 19 94 22 C77 39 38 40 25 20 Q19 11 16 -3Z',grey,ink,4.6)
 draw('M31 15Q45 39 91 21Q79 33 56 33Q34 31 31 15Z',cream,null)
 draw('M16 -3 C10 -25 26 -38 45 -32 Q57 -43 65 -34 L55 -28 Q74 -29 60 -18 Q62 -10 73 -9 Q68 9 54 15 L56 9Q45 24 39 20L41 15L32 22Q18 14 16 -3Z',slate,ink,4)
 draw('M24 7 Q46 15 61 -16 L66 -10 Q64 3 50 9 L53 3 Q39 21 24 7Z',jade,null)
 draw('M39 5 Q47 3 49 -7 Q50 1 44 4 L56 -5 Q47 10 37 8Z',aqua,null)
 draw('M36 15Q47 11 58 3Q56 9 48 13L47 10Q43 16 36 15Z','#d990be',null)
 line('M21 -26 Q32 -36 44 -30L51 -33',2.3,cream)
 // Two wing joints let the primaries fold and trail on the recovery.
 within(66,1,-.35-.95*flap)
 within(17,0,.05+.39*(flap-drag),.91+.12*cos(a),1)
 draw('M-18 -5 C-19 -29 10 -29 24 -24 C54 -19 72 -30 69 -17 Q67 -10 51 -8 C71 -9 56 8 37 6 Q50 13 27 15 C24 23 -20 15 -18 -5Z',plum,ink,4.4)
 draw('M17 -20Q40 -17 64 -20Q54 -12 20 -12L51 -6Q43 1 17 -3L34 7L12 8Z',slate,null)
 line('M20 -20 Q44 -17 62 -21',2.5,cream)
 end()
 draw('M-8 4 C-9 -17 11 -29 31 -24 Q50 -16 31 -10 Q47 -4 31 3 Q42 13 21 13 Q3 17 -8 4Z',pearl,ink,4)
 draw('M-2 2 Q14 -10 28 -10 Q44 -3 27 0 Q33 12 12 11 Q2 10 -2 2Z',grey,null)
 draw('M17 -21 Q33 -10 22 11 L15 11 Q22 -8 10 -16ZM27 -22 Q43 -16 30 -10 Q41 -2 29 4 Q36 -10 23 -22Z',ink,null)
 line('M3 -9Q12 -21 23 -21',2.5,cream)
 end()
 // Butter wouldn't melt.
 oval(31,-14,15.8,16,cream,ink,3.2,.33)
 oval(27,-12,8,10,ink)
 oval(26,-15,3.1,3.3,cream)
 draw('M9 -26 Q16 -27 24 -22 Q34 -35 48 -28 Q32 -26 26 -16 Q14 -18 9 -26Z',ink,null)
 draw('M0 0 Q4 -11 21 -7 Q26 -1 34 -1 Q23 14 0 0Z','#f48126',ink,3.6)
 draw('M0 0 Q6 -12 21 -7 Q24 -3 34 -1 Q19 4 0 0Z',gold,ink,3)
 draw('M10 -7 Q14 -16 20 -9 Q25 -7 21 -4Z',cream,ink,2.4)
 line('M31 -6Q38 -4 36 2',2.6)
 end()
}

// Intercept the same tossed meatball. The beak, bill and ball share the
// contact point even when a replay starts on a different fork swing.
function theft(A,x,y){
 const z=A.z
 const entry=span(z,6.12,7.04),depart=clamp((z-7.04)/1.16)
 const approach=clamp((z-6.12)/.92)
 const dive=sin(PI*entry)
 const away=depart*(.61+.39*depart)
 const tuck=pulse(z,6.93,7.055,7.08,7.35)
 const scale=(phone?1.14:1.01)*(1+.11*tuck)
 const bx=mix(mix(W+20,x+19,1-(1-approach)**1.45),-224,away)
 const by=mix(mix(phone?551:188,y,entry),phone?582:262,depart)
   -dive*(phone?48:24)+11*sin(PI*depart*4)+16*tuck
 const angle=.08*sin(PI*entry)-.19*sin(PI*depart)-.17*tuck
 if(depart>0){
  within(bx-18,by+1,angle+sin(z*19)*.18,1.28)
  meatball();napoli(-1,-10,.53,-.19);end()
 }
 within(bx,by,angle,scale*(1+.07*tuck),scale*(1-.09*tuck))
 if(approach>.2&&depart<.76){
  const streak=pulse(z,6.31,6.54,7.62,7.91)*(1-tuck)
  if(streak>.01){
   within(161,5,0,streak)
   line('M-14 -4L39 -6M2 -17L62 -18',3,cream)
   line('M1 7L24 7',3,gold);end()
  }
 }
 pigeon(z-6.06);end()
 if(tuck>.01){
  for(const [u,v] of [[-28,-42],[1,43],[-55,-19]]){
   star(bx+u,by+v,tuck*17,ink,.16);star(bx+u,by+v,tuck*13,gold,.16)
  }
 }
}
function puzzled(z){
 const doubleTake=pulse(z,7.46,7.69,8.54,8.86)
 if(!heist||doubleTake<=0)return
 const pop=doubleTake+.19*spring(z-7.65,8,24)
 within(X+R*.94,Y-R*.93,.16+spring(z-7.71,6,21)*.25,pop)
 const q='M-26 -13C-33 -56 39 -53 26 -14C21 0 3 -3 5 12L-11 13C-16 -7 9 -13 7 -23Q3 -36 -8 -22L-8 -13Z'
 draw(q,ink,cream,10)
 draw(q,gold,ink,5)
 oval(-2,29,10,10,ink,cream,5)
 oval(-2,29,8,8,gold,ink,4);end()
}

// The fork keeps a little marinara on the tines. The first meatball
// goes down with the noodles. The last lands back on the fork, waits
// a beat and gets a second, much smaller gulp.
function encore(A){
 const {t,z,hook,angle,mouth}=A
 if(journey>0)return
 const ready=serving(A),feed=ready*(1-span(z,2.78,3.13))
 if(feed>0||(z>3.12&&z<3.26)){
  const swing=10*sin(t*4.1)+21*sin(PI*span(z,1.6,2.1))
  if(feed>.001){
   within(...hook,angle,feed*R/155)
   noodle('M-39 5C-14 29 18 -15 39 1',14)
   const q=new Path2D();q.moveTo(39,1);q.bezierCurveTo(70,24,32+swing,47,46+swing,74)
   noodle(q,13)
   end()
  }
  const f=span(z,2.77,3.26)
  const r=(46+swing)*ready*R/155,h=77*ready*R/155,k=ready*(1-span(z,3.11,3.26))
  const mx=hook[0]+r*cos(angle)-h*sin(angle),my=hook[1]+r*sin(angle)+h*cos(angle)
  within(mix(mx,mouth[0],f),mix(my,mouth[1],f),angle-.23+sin(4.1*t)*.17+2*f,1.63*k)
  meatball();napoli(-1,-11,.55,-.14);end()
 }
 const ret=span(z,5.46,5.99)
 if(z<5.46||z>(heist?8.22:7.78))return
 const grab=heist&&z>7.04
 const go=clamp(((grab?7.04:z)-6.7)/.76)
 const catchIt=spring(z-5.99,7,21)
 // At release the wrist stops steering the flight. Retain the pose
 // at takeoff even when the animation is scrubbed or resumed.
 const tip=go?acting(6.7,t-(z-6.7)).hook:hook
 const sx=tip[0]-6-12*catchIt,sy=tip[1]-32-30*abs(catchIt)
 const size=span(z,5.46,5.64)*(1-span(go,.91,1))
 // The last fraction of its flight accelerates into the little round
 // mouth, keeping the ball outside the silhouette of the eyes.
 const target=grab?acting(7.04,t-(z-7.04)).mouth:mouth
 const x=mix(mix(target[0],sx,1-(1-ret)**2),target[0],.48*go+.52*go**8)
 const y=mix(mix(target[1],sy,ret),target[1],go)
  -(phone?61:94)*sin(PI*ret)-((phone?88:99)+(heist?(phone?42:28):0))*4*go*(1-go)
 const stretch=.13*sin(PI*ret)+.18*catchIt+.16*go
 if(!grab&&size>.001){
  if(ret<1||go>0){
   const streak=sin(PI*(1-ret+go))
   const theta=go?Math.atan2(-.92+go*.59,-.12-go**6):Math.atan2(sy-mouth[1]-260*cos(PI*ret),sx-mouth[0])+PI
   within(x,y,theta,streak)
   curve([35,-22,52,-20,61,-13,78,-10],3.6,cream)
   curve([42,4,55,6,62,9,69,11],2.6,gold);end()
  }
  within(x,y,-5*(1-ret)+go*5+.07*sin(9*t),size*1.33*(1-stretch),size*1.33*(1+stretch))
  meatball();napoli(-1,-10,.53,-.19);end()
 }
 if(heist){if(z>=6.12)theft(A,x,y);return}
 const pop=sin(PI*span(z,7.42,7.77))
 if(pop>.001){
  for(let s of [-1,1]){
   star(mouth[0]+69*s,mouth[1]-2,15*pop,gold,.2)
   star(mouth[0]+83*s,mouth[1]+19,9*pop,cream,.31)
  }
 }
}

// Store the torn edge as paths. It follows the current paper colour
// without retaining another canvas or masking the caption below.
function stockEdge(){
 const rand=seed(23),edge=new Path2D(),dots=new Path2D()
 edge.moveTo(-5,114)
 for(let x=-5;x<W+7;x+=2+4*rand()){
  const y=56+sin(x*.01)*6-10*sin(x*.022)+4*cos(x*.05)+rand()*5+(!phone?smooth((740-x)/230)*clamp((960-innerWidth)/200)*24:0)
  edge.lineTo(x,y)
 }
 edge.lineTo(W+6,114);edge.closePath()
 for(let x=0;x<W;x+=5){
  for(let y=35;y<95;y+=5){
   const r=2.9*clamp((89-y)/40)*clamp(.1+cos(.019*x))
   if(r>.15){const a=x+y%10*.5;dots.moveTo(a+r,y);dots.arc(a,y,r,0,T)}
  }
 }
 return {edge,dots}
}
function tear(){
 within(0,H-110)
 within(0,-6);draw(stock.edge,'#03050a','#03050a',4);end()
 draw(stock.edge,paper,paper,2);c.clip(stock.edge)
 draw(stock.dots,'#b56a303b',null);end()
}
function rightArm(t,kick){
 const x=phone?473:1152, y=H-(phone?58:53)
 const wristX=x+(phone?138:156),wristY=y-94
 arm([X+.71*R,Y+R*.57,W+16+kick*38,Y+100+sin(t*2)*31,W-17,wristY-38,wristX,wristY])
 arm([wristX,wristY,wristX-42,wristY+20,x+83,y-80,x+44,y-42])
 within(x+52,y-53,.83+.08*sin(t*2))
 draw('M-36 -7C-54 -41 41 -41 43 -4L38 25L-36 13Z',cream,ink,6)
 line('M-30 -6Q-2 -28 34 -11',2);end()
 within(x,y,0,1.07)
 draw('M-68 4C-66 -58 4 -83 49 -43Q72 -19 56 9L39 28L-36 26Z',cream,ink,6);end()
 }
function fingers(t,kick){
 const x=phone?473:1152, y=H-(phone?58:53)
 // The fingers on this side of the torn edge cast their own contact shadows.
 within(x,y,-.06,1.14,1.12)
 for(let i=2;i>=0;i--){
  const tap=(i===1?8:6)*pow(max(0,cos(3*t+i*.72)),9)
  within(-43+i*37,4-i*2-tap-kick*12,-.13+i*.15,1,i===1?1:.85)
  oval(5,19+tap,22,22,'#531c1c4a')
  draw('M-21 -12C-24 -43 12 -44 17 -19Q21 -7 19 14C14 47 -21 38 -21 12Z',cream,ink,5.5)
  draw('M-18 7Q-5 35 15 14Q9 36 -7 30Q-18 26 -18 7','#88b8b3',null)
  line('M-15 -12Q-9 -21 -3 -19M3 -17L6 -15',2);end()
 }
 end()
}
function burp(A){
 const {z,kick}=A
 if(z<4.89||z>5.78)return
 const pop=span(z,4.89,5.07)-span(z,5.51,5.78)
 const extra=spring(z-5.066,9.5,23)
 const scale=(pop+.225*extra)*(phone?.72:.91)
 within(X-R*(phone?-.85:.99),Y-R*(phone?1.09:.89),phone?.21:-.24-.103*extra,scale*R/155)
 const p=new Path2D()
 for(let i=0;i<28;i++){
  const a=i*PI/14,r=i%2?.63:.95+sin(i*26)*.17
  p.lineTo(cos(a)*r*182,sin(a)*r*114)
 }
 p.closePath()
 draw(p,fire,cream,13);draw(p,dots,ink,7)
 c.transform(1,0,-.14,1,0,0)
 c.font='700 88px Cond, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.lineWidth=13;c.strokeStyle=ink;c.strokeText('BURP!',0,3);c.fillStyle=gold;c.fillText('BURP!',0,-2)
 end()
}
// The archive sends up the last morsel. Its travel is synchronized to the
// swallow, including the little hop on landing.
const marker=at('lucky').querySelector('svg')
let travel=null
function resetBookmark(){
 if(travel){marker.style.transform='';travel=null}
}
function bookmark(A){
 const {z}=A
 if(journey>0||z<3.47||z>6.12){
  resetBookmark();return
 }
 if(!travel){
  const a=canvas.parentElement.getBoundingClientRect(),b=marker.getBoundingClientRect()
  const k=W/a.width
  travel={x:(b.left+b.width/2-a.left)*k,y:(b.top+b.height/2-a.top)*k,k}
 }
 const v=span(z,3.47,4.31)-span(z,4.93,5.8)
 const {x,y,k}=travel
 const bounce=spring(z-5.8,11,22)
 const a=mix(x,X-57,v)-(phone?83*sin(PI*v):0)
 const b=mix(y,Y+52,v)-(z>4.7?-.025:.08)*sin(PI*v)*(X-x)-13*bounce
 const size=max(0,(1-v)**.55+.08*bounce)
 // Move the real star. The stage used to stretch another 235 CSS pixels
 // behind the subtitle and controls just to draw this traveller.
 marker.style.transform='translate('+(a-x)/k+'px,'+(b-y)/k+'px) rotate('+(v*644-27*bounce)+'deg) scale('+size+')'
}
function paintFrame(t){
 // Explicitly erase even when the browser silently skips an image copy.
 c=ctx;c.setTransform(1,0,0,1,0,0)
 c.clearRect(0,0,canvas.width,canvas.height)
 c.beginPath();c.setTransform(scaleX,0,0,scaleY,0,0)
 c.globalAlpha=1;c.globalCompositeOperation='source-over'
 c.lineJoin=c.lineCap='round'
 const A=acting(journey>0||watch.hidden?rest:phase,t)
 A.letters=alphabet.map((_,i)=>place(i,A))
 A.rex=rexPose(A,serving(A))
 sky(t,A.wind)
 // The shoulders disappear behind the rim. Keep the fork and its
 // spaghetti in front so the tines can still reach the mouth.
 if(journey<.25){
  within(X,Y,0,1-smooth(journey*4));c.translate(-X,-Y)
  leftArm(A);rightArm(t,A.kick)
  end()
 }
 if(journey>0)oval(X,Y,R*.965,R*.965,black)
 else face(A)
 const spit=A.z>=4.885&&A.z<5.84
 if(!spit)title(A)
 if(journey<.25){
  within(X,Y,0,1-smooth(journey*4));c.translate(-X,-Y)
  forkHand(A)
  end()
 }
 if(spit)title(A)
 encore(A)
 puzzled(A.z)
 tear()
 if(journey<.25){
  within(X,Y,0,1-smooth(journey*4));c.translate(-X,-Y)
  fingers(t,A.kick);end()
 }
 burp(A)
 bookmark(A)
}

// A separate drawing surface lets the character leave the stage, roll
// along the paper seam and dock in the button. All positions are measured
// from the actual heading, including when its filter bar sticks to the top.
const lucky=at('lucky'), traveller=at('traveller')
let journey=0, docked=false
function portrait(t=0,target=traveller){
 const wink=pulse(t,.115,.23,.435,.59)
 const tilt=.045*pulse(t,0,.11,.11,.21)-.16*pulse(t,.1,.275,.415,.67)+.055*spring(t-.61,12,28)
 const glint=pulse(t,.17,.31,.34,.57)
 const p=target.getContext('2d')
 if(!p)return
 const k=target.width/460
 p.setTransform(k,0,0,k,230*k,230*k);p.clearRect(-230,-230,460,460)
 p.lineJoin=p.lineCap='round';c=p
 within(0,0,-.4+tilt*.5)
 oval(0,0,185,180,gold,ink,12)
 arc(0,0,201,189,-2.45,.5,fire,17);arc(0,0,201,189,.87,3.66,fire,17)
 arc(0,0,215,185,-.69,.1,ink,8);arc(0,0,211,189,2.3,2.87,ink,7)
 arc(0,0,166,166,.68,4.55,cream,8)
 end()
 within(0,0,tilt)
 face(acting(0,0),true,wink);end()
 if(glint>.001){
  star(144,-114,69*glint,ink,.23)
  star(144,-114,52*glint,gold,.23)
  star(144,-114,27*glint,cream,.23)
 }
 c=ctx
}
// The cover rests while the reader browses. Only wake the little portrait
// for a wink, and only once it has reached the visible archive heading.
let winkTimer=0, winkFrame=0, inSight=false
function cueWink(){
 if(journey!==1||!inSight||document.documentElement.classList.contains('paused')){
  clearTimeout(winkTimer)
  if(winkFrame){cancelAnimationFrame(winkFrame);portrait()}
  winkTimer=winkFrame=0
 }else if(!winkTimer&&!winkFrame)winkTimer=setTimeout(beginWink,1100)
}
function beginWink(){
 winkTimer=0
 const start=performance.now()
 function step(now){
  const t=max(0,now-start)*.001
  if(t<.88){
   portrait(t);winkFrame=requestAnimationFrame(step)
  }else{
   portrait();winkFrame=0
   winkTimer=setTimeout(beginWink,7000+Math.random()*5400)
  }
 }
 winkFrame=requestAnimationFrame(step)
}
const meal=at('meal'), biteButton=at('bite'), watch=at('encore'), pauseButton=at('coverPause')
const lead=1.5, firstBeat=1.12, finish=9.82, rest=14
const trackEnd=()=>heist?7.23:7.8
let paused=false, manual=false, audible=false
// The opening gets one performance in this tab, even on a reload. The
// animation clock keeps ticking after the story clock has reached rest.
let performed=document.documentElement.dataset?.seen==='yes', replayCount=0
if(performed)phase=rest
// A rare first visit, or a guarantee for anyone who plays it five times.
let heist=!performed&&Math.random()<1/8
function rememberShow(){
 if(performed)return
 performed=true
 try{sessionStorage.setItem('empCoverPlayed','yes')}catch{}
}
function settle(){
 phase=rest;heist=false;highlightSpot=-1;touchedAt=clock
 highlight(false)
}
let audio, buffer, loading, voice, mediaOnly=false, mediaToken=0, mediaActive=false
function control(button,label,icon){
 button.title=label
 button.setAttribute('aria-label',label)
 button.querySelector('use').setAttribute('href','#'+icon)
}
function setPaused(value){
 paused=value
 pauseButton.classList.toggle('active',value)
 control(pauseButton,value?'Resume animation':'Pause animation',value?'play':'pause')
}
function highlight(value){
 manual=value
 watch.classList.toggle('active',value)
}
// Only one mix of short accents can be audible. Stop it along with
// the narration when the cover yields to a game, a reader or another tab.
let accent
function hush(){
 if(!accent)return
 const {context,bus}=accent
 accent=null
 const now=context.currentTime
 bus.gain.cancelScheduledValues(now)
 bus.gain.setTargetAtTime(0,now,.003)
}
function mixer(context){
 hush()
 const bus=context.createGain()
 bus.connect(context.destination)
 accent={context,bus}
 return bus
}
function releaseBus(source,bus){
 source.onended=()=>{
  bus.disconnect()
  if(accent?.bus===bus)accent=null
 }
}
function playLick(){
 try{
  const ac=window.empAudio?.context?.()||audio
  if(ac?.state!=='running'||!ac.createOscillator)return
  const bus=mixer(ac),now=ac.currentTime
  // Three picked notes and a bent third. Short second partials add a
  // bright attack while the last string keeps ringing.
  for(const [j,hz] of [164.81,196,220].entries()){
   const start=now+j*.22
   for(const h of [1,2]){
    const osc=ac.createOscillator(),env=ac.createGain()
    osc.type=h===1?'triangle':'sine'
    osc.frequency.setValueAtTime(hz*h*.99,start)
    osc.frequency.exponentialRampToValueAtTime(hz*h,start+.014)
    if(j===2)osc.frequency.exponentialRampToValueAtTime(246.94*h,start+.18)
    const tail=h===2?.11:j===2?.58:.26
    env.gain.setValueAtTime(0,start)
    env.gain.linearRampToValueAtTime(h===1?.135:.046,start+.006)
    env.gain.exponentialRampToValueAtTime(.0001,start+tail)
    osc.connect(env).connect(bus)
    if(j===2&&h===1)releaseBus(osc,bus)
    osc.start(start);osc.stop(start+tail+.01)
   }
  }
 }catch{hush()}
}
function lastSlurp(){
 if(!audible||heist||!buffer||audio?.state!=='running'||!buffer.duration)return
 const late=phase-8.66
 if(late<0||late>.24)return
 const start=audio.currentTime,end=start+.33-late
 const node=audio.createBufferSource(),bus=mixer(audio)
 node.buffer=buffer
 node.playbackRate.value=1.25
 node.connect(bus)
 bus.gain.setValueAtTime(0,start)
 bus.gain.linearRampToValueAtTime(.72,start+.012)
 bus.gain.setValueAtTime(.72,end-.04)
 bus.gain.linearRampToValueAtTime(0,end)
 releaseBus(node,bus)
 node.start(start,lead+3.98+late*1.25)
 node.stop(end)
}
function stopAudio(){
 hush()
 stopTrack()
}
function stopTrack(){
 if(voice){
  const {source,gain}=voice
  voice=null
  const now=audio.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setTargetAtTime(0,now,.003)
  source.stop(now+.016)
 }
 if(mediaActive){mediaActive=false;mediaToken++;meal.pause()}
}
function setSound(value){
 audible=value
 control(biteButton,value?'Mute sound':'Turn on sound',value?'sound':'quiet')
 at('feed').disabled=watch.hidden&&!audible
 if(!value)stopAudio()
}
setSound(!!window.empAudio?.enabled)
window.empAudio?.subscribe(setSound)
// Decode once. A late decode never starts a stale play request. Only the
// current visible frame can start a source, at its own soundtrack offset.
function unlock(){
 if(!audible||mediaOnly)return
 try{
  if(!audio||audio.state==='closed')audio=window.empAudio?.context?.()||new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state!=='running')audio.resume().catch(()=>{if(audio.state!=='running')mediaOnly=true})
  if(!loading)loading=fetch(meal.src).then(r=>r.arrayBuffer())
   .then(bytes=>audio.decodeAudioData(bytes))
   .then(decoded=>{buffer=decoded})
   .catch(()=>{mediaOnly=true})
 }catch{mediaOnly=true}
}
function mediaPlay(offset){
 const token=++mediaToken
 mediaActive=true
 const failed=()=>{if(token===mediaToken)setSound(false)}
 try{
  meal.currentTime=offset
  meal.play()?.catch(failed)
 }catch{failed()}
}
meal.onended=()=>{
 if(!meal.ended)return
 mediaActive=false
}
meal.onerror=()=>{if(mediaActive)setSound(false)}
function sleeping(){return document.hidden||document.documentElement.classList.contains('still')}
function syncAudio(){
 if(!audible||paused||!ready||journey||sleeping()||phase>=trackEnd()){
  stopTrack();return
 }
 const offset=lead+phase
 if(mediaOnly){
  if(!mediaActive)mediaPlay(offset)
  return
 }
 if(!buffer||audio.state!=='running')return
 const now=audio.currentTime
 if(voice)return
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=buffer
 source.connect(gain).connect(audio.destination)
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(1,now+.008)
 source.start(now,offset,trackEnd()-phase)
 voice={source,gain,start:now-offset}
}
function dock(paint=true){
 const a=canvas.parentElement.getBoundingClientRect(),b=lucky.getBoundingClientRect()
 const start=phone?.24:.14
 let u=ready&&a.height>0?clamp((-a.top/a.height-start)/(.91-start)):0
 if(watch.hidden)u=u<.5?0:1
 if(journey===u&&docked)return
 const previous=journey
 journey=u;docked=true
 if(spots)spots[5].hidden=!!u
 if(journey&&!previous){
  freeze();resetBookmark()
  if(!paused&&!watch.hidden){settle();rememberShow()}
 }
 cueWink()
 at('coverControls').style.visibility=u>.065?'hidden':''
 at('coverControls').style.opacity=String(clamp(1-u/.065))
 marker.style.opacity=String(1-smooth((u-.86)/.12))
 traveller.style.opacity=u?'1':'0'
 if(!u)traveller.style.transform=''
 else{
  const dx=a.left+a.width*X/W-b.left-b.width/2,dy=a.top+a.height*Y/H-b.top-b.height/2
  const full=2*R*a.width/W/(b.width*1.44*302/460)
  const t=smooth(u)
  let x=dx*(1-t),y=dy*pow(1-t,2.7)-sin(PI*clamp((t-.41)/.59))*b.width*1.27,size=mix(full,1,smooth(u*2.33))
  if(phone){
   // Duck under the fork and roll down the left margin, clear of the links.
   const gutter=-b.left-b.width*.065
   x=mix(dx,gutter,smooth(u/.52))-gutter*smooth((u-.83)/.17)
   y=dy*(1-t)
   size=mix(full,.52,smooth(u*2.38))+.48*smooth((u-.82)/.18)
  }
  traveller.style.transform='translate('+x+'px,'+y+'px) rotate('+(-360*t)+'deg) scale('+size+')'
 }
 // Once the arms have folded, only the travelling portrait moves.
 if(paint&&ready&&min(previous,u)<.25)scene(clock)
 if(!journey&&previous)schedule()
}
function resizeStage(){
 const r=canvas.parentElement.getBoundingClientRect()
 if(!(r.width>0&&r.height>0))return false
 phone=matchMedia('(max-width:716px)').matches
 W=phone?720:1440;H=phone?1030:685
 X=phone?415:1082;Y=phone?699:336;R=phone?149:156
 positions.length=0
 pin(5,X,Y)
 // Cap the working set on high-DPI screens. After a loss use one
 // backing pixel per stage unit at most until the next navigation.
 const res=min(compact?1:phone?1.5:1.4,max(.82,devicePixelRatio*r.width/W))
 paper=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
 const width=Math.round(W*res),height=Math.round(H*res)
 if(canvas.width!==width)canvas.width=width
 if(canvas.height!==height)canvas.height=height
 scaleX=canvas.width/W;scaleY=canvas.height/H
 return true
}
function resetSurface(q){return q.isContextLost?.()||q.lineCap!=='round'}
function schedule(){
 if(!frameId&&ready&&!paused&&!journey&&!sleeping())frameId=requestAnimationFrame(tick)
}
function freeze(){
 cancelAnimationFrame(frameId);frameId=last=0
 stopAudio()
}
function tick(now){
 frameId=0
 if(!ready||journey||paused||sleeping())return
 if(last&&now-last<(phase>=finish&&clock-touchedAt>1.2?31:14)){schedule();return}
 if(resetSurface(ctx)){recover();return}
 // Between the recorded track and the final grin, hold at least a
 // couple of frames on the reaction even on a very slow device.
 const tail=phase>=trackEnd()&&phase<finish
 const dt=last?min(tail?.12:.35,max(0,now-last)*.001):0
 last=now
 clock+=dt
 // A sound source can finish during a stalled frame. Its clock only
 // owns the recorded portion, never the silent beat or the next cue.
 const previous=phase
 if(voice&&audio.state!=='running')stopAudio()
 if(voice)phase=max(phase,min(trackEnd(),audio.currentTime-voice.start-lead))
 else if(mediaActive&&!meal.paused&&!meal.seeking&&meal.readyState>=2)
  phase=min(trackEnd(),max(phase+dt,meal.currentTime-lead))
 else phase=min(rest,phase+dt)
 if(previous<8.66&&phase>=8.66)lastSlurp()
 if(phase>=finish){
  if(manual)highlight(false)
  rememberShow()
  if(phase===rest&&spots&&touch.matches&&clock-touchedAt>8){
   greet((highlightSpot+1)%5,true)
  }
 }
 syncAudio()
 const ease=1-Math.exp(-7*dt)
 lookX+=(aimX-lookX)*ease;lookY+=(aimY-lookY)*ease
 scene(clock)
 schedule()
}
function run(){
 dock();cueWink()
 at('feed').disabled=watch.hidden&&!audible
 if(sleeping()){
  freeze()
  if(watch.hidden&&ready){settle();setPaused(false);scene(clock)}
 }else{
  // A game or TV session may have unlocked sound while the cover slept.
  if(audible&&ready&&!journey&&!paused&&!loading&&window.empAudio?.active)unlock()
  schedule()
 }
}
function replay(){
 if(watch.hidden){
  if(audible){stopAudio();mediaPlay(lead+firstBeat)}
  return
 }
 freeze();resetBookmark();setPaused(false)
 phase=firstBeat;highlightSpot=-1;touchedAt=clock
 heist=++replayCount%5===0
 highlight(true)
 unlock()
 if(journey){
  window.scrollTo({top:0,behavior:'instant'})
  dock()
 }
 // A tap while loading is already represented by phase and manual.
 if(!ready){
  if(!retry){attempts=0;redraw()}
  return
 }
 scene(clock)
 syncAudio();schedule()
}
watch.onclick=at('feed').onclick=replay
pauseButton.onclick=()=>{
 setPaused(!paused)
 if(paused)freeze()
 else{unlock();syncAudio();schedule()}
}
biteButton.onclick=()=>{
 if(window.empAudio)window.empAudio.set(!audible)
 else setSound(!audible)
 if(!audible)return
 if(watch.hidden){mediaPlay(lead+firstBeat);return}
 unlock()
 syncAudio()
}
window.addEventListener('pointermove',e=>{
 if(!ready||journey||!frameId||e.pointerType==='touch')return
 const b=canvas.parentElement.getBoundingClientRect()
 if(!b.width||!b.height)return
 aimX=clamp(((e.clientX-b.left)/b.width*W-X)/520+.5)*2-1
 aimY=clamp(((e.clientY-b.top)/b.height*H-Y)/440+.5)*2-1
},{passive:true})
new MutationObserver(changes=>{
 if(changes.some(change=>change.attributeName==='data-edition'))redraw()
 else run()
}).observe(document.documentElement,{attributes:true,attributeFilter:['class','data-edition']})
// A last panel at the bottom of the page. This is a static drawing with a
// hover lift, so it doesn't restart the scene while someone is reading.
function tailpiece(){
 const pen=at('peek').getContext('2d')
 if(!pen)return
 pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,540,286)
 pen.setTransform(2,0,0,2,0,0);pen.lineJoin=pen.lineCap='round';c=pen
 within(121,137,-.19,.691)
 for(let i=0;i<4;i++){
  const r=165-i*9
  arc(0,0,r,r,3.07+i*.085,5.86+i*.12,[ink,fire,gold,cream][i],i===0?15:10)
 }
 oval(0,0,139,139,black,ink,4)
 eye(-37,-44,35,51,.15,1,0);eye(41,-42,36,52,.17,1,0)
 draw('M-76 -99Q-58 -134 -25 -104Q-51 -114 -76 -99M13 -104Q53 -132 76 -85Q48 -111 13 -104',cream,null)
 end()
 within(239,145,.09,.57,.46);fork();end()
 for(const [x,y,r] of [[24,41,11],[46,16,6],[200,45,7],[246,8,5]])star(x,y,r,fire)
 c=ctx
}
function smallPrint(){
 tailpiece();portrait();portrait(0,at('reader-orb'))
}
smallPrint()
for(const target of [traveller,at('peek'),at('reader-orb')])target.addEventListener('contextrestored',smallPrint)
new IntersectionObserver(([entry])=>{
 inSight=entry.isIntersecting
 cueWink()
}).observe(lucky)
window.addEventListener('scroll',()=>dock(),{passive:true})

// The original responsive print stays above the stage while assets load,
// during a failed draw and throughout restoration. Never show a half-frame.
let previousWidth,retry=0,attempts=0,compact=false,probeAt=0,stableAt=0
function retireStage(){
 ready=false;freeze();resetBookmark()
 canvas.classList.remove('live')
 docked=false;dock(false)
 c=ctx
}
function recover(){
 retireStage()
 if(retry)return
 compact=true;dots=shadow=null
 // Drop any stale pixels, clipping stack or drawing state. A real GPU
 // context loss may take longer than the retries. Its restore event wins.
 if(!ctx.isContextLost?.())canvas.width=1
 if(attempts<3&&!document.hidden){
  attempts++
  retry=setTimeout(()=>{retry=0;redraw()},attempts*220)
 }
}
function titlePrinted(){
 // The first E's stem is opaque throughout every pose. With the sky
 // outside the canvas a dropped sprite copy leaves this pixel clear.
 const x=Math.floor((phone?138:167)*scaleX),y=Math.floor((phone?218:198)*scaleY)
 try{return ctx.getImageData(x,y,1,1).data[3]>200}
 catch(error){
  // Drawing can still work in browsers that restrict pixel reads.
  if(error.name==='SecurityError'||error.name==='NotAllowedError')return true
  throw error
 }
}
function scene(t){
 if(!ready)return false
 try{
  paintFrame(t)
  if(ctx.isContextLost?.()||(t>=probeAt&&!titlePrinted())){
   recover();return false
  }
  if(t>=probeAt)probeAt=t+2
  if(attempts&&t>=stableAt)attempts=0
  return true
 }catch(error){
  console.warn('Cover frame interrupted',error)
  recover();return false
 }
}
function redraw(){
 if(document.hidden||retry)return
 const mobile=matchMedia('(max-width:716px)').matches
 if(!art.complete||!art.naturalWidth||!skyImage.complete||!skyImage.naturalWidth||
    (skyImage.naturalHeight>skyImage.naturalWidth)!==mobile){
  retireStage();return
 }
 if(ctx.isContextLost?.()){recover();return}
 try{
  if(!resizeStage())return
  resetBookmark()
  if(!dots)dots=screen('#d6342199',4,2.1)
  if(!shadow)shadow=screen('#0b122775',3,1.4)
  sprinkle();stock=stockEdge()
  ready=true;docked=false;dock(false)
  probeAt=clock;stableAt=clock+5
  if(!scene(clock))return
  canvas.classList.add('live')
 }catch(error){
  console.warn('Cover redraw deferred',error)
  recover();return
 }
 run()
}
function resumeStage(){
 if(document.hidden)return
 clearTimeout(retry);retry=attempts=0
 redraw()
}
canvas.addEventListener('contextlost',recover)
canvas.addEventListener('contextrestored',resumeStage)
window.addEventListener('pagehide',retireStage)
window.addEventListener('pageshow',event=>{
 if(event.persisted){smallPrint();resumeStage()}
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)retireStage()
 else resumeStage()
})
new ResizeObserver(([entry])=>{
 const width=entry.contentRect.width
 if(width!==previousWidth){previousWidth=width;redraw()}
}).observe(canvas.parentElement)
for(const image of [art,skyImage]){
 let retries=0
 image.addEventListener('load',redraw)
 image.addEventListener('error',()=>{
  retireStage()
  if(retries++<2)setTimeout(()=>{
   if(!image.naturalWidth)image.src=image.getAttribute('src')
  },retries*1200)
 })
}

previousWidth=canvas.parentElement.getBoundingClientRect().width;dock(false)
art.src='/art/cover-ink.webp'
})()
