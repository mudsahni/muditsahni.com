/*
 * Table for one. The spaghetti, lettering, expressions and rubber-hose limbs
 * are inked in stage coordinates. Only the printed orange disk is a still.
 */
(()=>{
'use strict'
const at=id=>document.getElementById(id), canvas=at('cosmos'), ctx=canvas.getContext('2d')
// The responsive print underneath the stage also works without a 2D context.
if(!ctx)return
const ink='#05070e', black='#030407', cream='#fff3cf', gold='#ffdb30', fire='#fc3d1e', aqua='#59ded0'
const {PI,cos,sin,abs,pow,max,min}=Math,T=PI*2
const clamp=n=>max(0,min(1,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n)),mix=(x,y,n)=>x+(y-x)*n
let extra=0,paper, c=ctx,W,H,phone,X,Y,R,base,stock,clock=0,phase=0,frameId=0,last=0,loaded=false,aimX=0,aimY=0,lookX=0,lookY=0
const disk=new Image(),paths=new Map()
let ready=false,scaleX=1,scaleY=1,plates=[]
let bowls, dots,shadow,screenGreen,up,lower,relics,rex
function layer(width,height,res=1){
 const pic=document.createElement('canvas')
 pic.width=width*res;pic.height=height*res
 const q=pic.getContext('2d')
 q.scale(res,res);q.lineJoin=q.lineCap='round'
 return q
}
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
 const q=layer(step*2,step*2)
 for(const [x,y] of [[0,0],[0,2],[2,0],[2,2],[1,1]]){
  q.beginPath();q.arc(x*step,y*step,r,0,T);q.fillStyle=color;q.fill()
 }
 return c.createPattern(q.canvas,'repeat')
}
const letters={
 E:'M0 0L103 -2L101 36L45 36L44 61L90 58L91 91L44 92L45 119L105 117L105 153L-1 156Z',
 A:'M-5 156L22 -1L94 -2L122 154L75 155L72 129L44 130L40 156ZM47 98L68 98L57 40Z',
 T:'M-2 0L117 -1L117 40L80 40L79 156L35 157L35 40L-1 40Z',
 M:'M0 1L57 -1L75 69L93 0L149 -2L150 155L107 156L108 73L89 155L60 156L41 74L41 155L-1 156Z',
 Y:'M-2 0L46 1L66 59L85 0L130 -2L87 98L88 155L41 156L42 98Z',
 P:'M0 20Q-1 2 14 1C39 2 38 -10 52 -5Q60 -1 77 -3Q130 -6 131 47C133 96 111 109 72 108Q52 106 55 124C57 142 62 163 44 163Q16 161 9 166Q-7 169 -1 140C4 102 -5 95 0 69Q2 55 0 20ZM55 42L55 71Q54 80 68 75Q85 67 81 49C79 32 55 27 55 42Z',
 U:'M0 14Q-2 -1 14 0C30 2 54 -13 54 9C58 39 49 55 54 71L53 104C52 128 83 125 83 104C84 83 79 82 82 58Q86 45 82 10Q81 -8 100 -5C114 -1 134 -14 136 6C139 25 132 39 136 67L136 104Q138 166 68 166Q-1 165 0 108C3 83 -4 67 1 48Q3 37 0 14Z',
 K:'M0 12Q0 -8 19 -4Q27 -1 40 -3Q58 -6 55 12L54 49Q54 56 59 48L84 4Q88 -5 100 -4C117 -1 154 -12 139 12L102 63Q95 74 103 86L144 151Q153 168 131 163Q122 160 101 162Q87 164 82 153L58 105Q53 97 54 110L55 144Q58 161 42 160C29 158 20 166 6 162Q-3 159 0 141L0 107C4 85 -4 69 0 50Q3 33 0 12Z',
 B:'M0 11Q-1 -6 18 -3C51 0 66 -8 84 -1C103 6 134 -8 132 13Q133 45 117 41C103 38 93 43 81 40Q57 33 55 45L54 55Q54 64 67 61L105 62Q119 62 116 77Q117 97 105 96L67 95Q53 94 54 103L54 111Q52 123 66 120C89 116 91 124 114 120Q130 118 128 133C130 148 131 164 111 160Q85 157 65 161C45 164 19 158 9 161Q-5 163 0 142L0 80Q-3 62 1 53Q4 43 0 11Z'
}
// Letterpress plates. B is the wider bottom E. The two baselines bow a little in opposite directions.
function slab(){
 const q=layer(834,280,2);c=q
 const word=new Path2D(), all=[['E',6,4,-2],['A',117,0,-1],['T',236,-2,0],['M',401,-1,.6],['Y',554,2,2]]
 within(110,48)
 for(const [l,x,y,angle] of all){
  word.addPath(new Path2D(letters[l]),new DOMMatrix().translate(x,y).rotate(angle))
 }
 function press(x,y,fill,outline,thick){within(x,y);pen(word,fill,outline,thick);end()}
 const gradient=c.createLinearGradient(0,-1,0,159)
 gradient.addColorStop(0,'#fff473');gradient.addColorStop(.4,'#ffe037');gradient.addColorStop(1,'#ffac11')
 for(let i=24;i>=0;i-=2)press(i*.58,i,ink,cream,17)
 for(let i=24;i>=0;i-=2)press(i*.58,i,ink,ink,12)
 for(let i=22;i>0;i--)press(i*.58,i,i>18?'#ba1a11':fire,null)
 press(11,19,shadow,null)
 press(0,0,gradient,ink,10)
 c.save();c.clip(word,'evenodd')
 for(let i=0;i<15;i++){
  c.globalAlpha=(i+1)/15;c.fillStyle=dots;c.fillRect(-20,42+9*i,745,9)
 }
 c.globalAlpha=1
 press(2,5,null,'#fff9ad',3)
 const rand=seed(22)
 for(let i=0;i<1350;i++){
  const x=rand()*700,y=rand()*164
  oval(x,y,rand()*1.7,rand()*.7,i%2?'#f7f1b9ad':'#9c241441')
 }
 c.restore();end();c=ctx
 return q.canvas
}
// Each piece of the lower word has its own ink plate. The letters leave
// one by one, and the little drawings can come free of the green surface.
const acid='#c6f528', pear='#f5ff70', moss='#467508', pine='#163e07', sun='#ffc34a'
const alphabet=[
 ['P',0,1,-4,65,24,117,.97,.05],
 ['U',144,5,-1,68,70,122,1.04,.08],
 ['K',295,5,1,74,35,74,.91,-.14],
 ['B',452,1,3,66,43,82,1.14,.06]
]
// Bright spot colours, with green reflected light on the undersides.
function colosseum(){
 within(0,0,-.08)
 const wall='M-39 14L-35 -13Q-26 -24 -11 -26L-9 -21L-2 -18L4 -12L14 -11L17 -17L28 -14L36 -6L39 17Q10 31 -23 23Z'
 draw(wall,cream,ink,4)
 draw('M-35 -11Q-25 -20 -11 -21L-9 -17L-1 -16L4 -10L20 -7L27 -13L35 -6L37 17Q6 28 -21 22L-37 14Z',sun,null)
 draw('M14 -10L28 -13L35 -5L38 16Q27 22 12 23L18 2Z','#e87330',null)
 line('M-34 -7Q-21 -16 -12 -16M-36 4Q-11 -9 35 0M-38 15Q-10 3 37 11',3.3,ink)
 line('M-35 6Q-13 -5 34 2M-34 16Q-8 6 32 12',1.8,cream)
 for(let i=-3;i<4;i++){
  const x=i*10,y=x*x*.005
  for(let j=0;j<(i===-2?3:2);j++){
   within(x,20-y-12*j,.011*x,1-abs(i)*.09,.94)
   draw('M-3 0L-3 -5C-3 -10 3 -10 3 -5L3 0Z',ink,null)
   end()
  }
 }
 draw('M-42 17L-30 20L-21 18L-10 22L-17 24Q14 19 24 24L40 19L35 26Q-4 33 -40 23Z',acid,pine,2.3)
 end()
}
// A stepped vimana with a domed crown, a finial, repeated cornices
// and a small carved entrance.
function temple(){
 within(0,-5)
 draw('M-31 30L-31 12L-24 9L-21 -4L-15 -11L-12 -20L-6 -25Q-7 -36 0 -38Q8 -35 7 -24L13 -19L17 -12L23 1L25 10L31 14L31 30Z','#ff9d32',ink,4)
 draw('M1 -23L20 10L28 13L29 30L6 30Z','#bb4520',null)
 draw('M-13 -21Q-12 -33 0 -33Q13 -33 13 -21Z',sun,ink,3.1)
 line('M-8 -25L-5 -29',2.2,cream)
 oval(0,-37,3.6,4.4,sun,ink,2.3)
 for(let k=0;k<5;k++){
  const x=13+k*5,y=-18+k*8
  within(0,y)
  for(let j=-k;j<=k;j++)oval(j*5,-4,1.45,2.8,ink)
  curve([-x,-2,-x+6,1,x-5,1,x,-2],4,ink)
  line('M-11 2L-3 2',1.8,cream);end()
 }
 draw('M-30 31V15L-18 14V30M17 30V14H30V31ZM-10 30V17Q0 6 10 17V30Z',ink,ink,2.5)
 line('M-25 18V28M24 18V28M-5 26V19Q-2 15 1 16',3,gold)
 line('M-35 31H36M-39 36H40',3.8,ink)
 draw('M-37 33L-19 37L-5 33L7 37L29 34L35 38L-14 42L-38 39Z',acid,pine,1.6)
 line('M-18 33H30',1.9,cream);end()
}
function atom(){
 for(let k=0;k<3;k++){
  within(0,0,k*PI/3+.18)
  oval(0,0,39,14,null,ink,7)
  oval(0,0,39,14,null,aqua,2.8)
  end()
 }
 oval(0,0,11,11,fire,ink,3)
 oval(-2,-3,4,3,cream)
 for(const a of [.18,2.27,4.37])oval(39*cos(a),39*sin(a),4.7,4.7,cream,ink,3)
}
// A tiny original rockabilly player. Sunglasses, boots, a red hollow-body
// guitar and a little bit of lightning in his hair.
function rocker(){
 draw('M-17 9Q-24 11 -25 23L-34 28L-29 32L-14 28L-5 18L9 33L24 34L25 29L16 24L8 4Z','#227f90',ink,3.8)
 draw('M-25 21L-20 28L-32 34Q-44 31 -25 21M9 27L18 26Q35 33 24 35L11 35Z',ink,ink,2)
 draw('M-25 -5L-12 -13L5 -8L14 6L-14 18L-29 1Z',aqua,ink,3)
 draw('M-18 -8L-10 2L-9 -7L0 0L5 -5L-2 -13Z',cream,ink,2.6)
 draw('M-16 -25L4 -33L16 -24L18 -18L15 -8Q6 -3 -6 -6L-18 -13Z','#ffb36b',ink,3.4)
 draw('M-14 -11Q-16 -21 -20 -22Q-29 -31 -12 -41L-14 -35Q4 -47 15 -37Q25 -29 11 -26L-7 -25L-9 -12Z',ink,ink,2.7)
 line('M-13 -30Q-5 -39 7 -36',2.6,aqua)
 draw('M-9 -23L19 -22L17 -16L11 -15L7 -19L4 -14L-4 -15Z',ink,ink,2.2)
 line('M-3 -20L0 -18M10 -20L13 -18',1.7,aqua)
 line('M3 -11L9 -10',2.5,cream)
 within(3,7,-.54)
 line('M-4 2L32 0',7,ink)
 line('M-4 2L35 0',2.5,sun)
 draw('M-22 -12Q-9 -20 -4 -8Q0 -6 5 -8Q17 -4 6 4L-3 5Q-21 22 -27 8Q-32 0 -22 -12Z',fire,ink,3)
 oval(-9,0,5.5,5,cream,ink,2.5)
 line('M-19 -7L-19 6M-14 0H14',1.9,ink)
 oval(36,-1,6.2,3.6,sun,ink,2.5)
 oval(21,0,5,4,cream,ink,2.5)
 end()
 draw('M-27 -4Q-35 2 -22 11L-15 14L-10 9L-15 4L-19 4L-21 -4Z',aqua,ink,2.5)
 oval(-13,9,5,4,cream,ink,2.2)
 line('M24 -24V-38L33 -35',2.8)
 oval(20,-24,5,3.7,ink)
}
function souvenir(fn){
 const q=layer(110,110,2.5);c=q
 within(55,55);fn();end();c=ctx
 return q.canvas
}
// Specks under the glaze and little gas bubbles breaking the surface.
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
function glaze(i){
 const rim=[
  'M-4 31Q7 17 18 24C29 32 27 62 39 58C51 54 33 23 58 20C89 24 94 1 134 32',
  'M-4 29Q4 34 12 29C35 12 25 68 40 59Q48 55 46 41Q44 23 60 27M76 25Q96 40 103 27C118 10 129 38 143 28',
  'M-8 28C16 9 5 66 23 53C31 46 15 13 61 31M74 23Q93 30 101 23C115 11 114 40 139 26',
  'M-2 45Q13 49 14 36C14 14 31 21 34 39C39 58 50 52 47 38C42 11 79 30 91 23C118 11 114 39 138 25'
 ][i]
 for(const segment of rim.split(/(?=M)/)){
  const left=Number.parseInt(segment.slice(1),10)
  draw(segment+'V-16H'+left+'Z','#f6ff674d',null)
 }
 line(rim,2.2,'#a4d30a92')
 const shine=[
  'M10 54C11 35 3 10 25 10Q38 10 45 6M55 6Q68 10 77 6',
  'M11 38C13 23 2 11 23 10L37 7M93 31C89 5 96 6 111 6',
  'M10 39C8 32 10 25 10 16Q8 5 21 6L30 7M86 21Q94 4 101 6L118 6',
  'M11 28C6 8 14 6 29 8Q45 9 56 6M65 6Q73 4 81 8M64 72Q73 69 95 72M78 130L94 131'
 ][i]
 line(shine,9,'#f2ff78');line(shine,5.2,'#ffffd9')
 const air=[
  [[29,30,9],[43,22,4],[18,74,5],[32,63,2.5],[82,14,4],[70,90,5],[38,86,4],[110,18,3]],
  [[24,30,6],[40,22,3],[14,74,4],[23,102,2],[116,23,9],[105,36,3],[111,108,5],[103,95,2],[119,77,3]],
  [[32,17,6],[41,25,3],[16,125,6],[30,116,3],[94,33,6],[121,16,4],[99,135,9],[111,125,4],[122,148,3],[40,129,3]],
  [[26,24,7],[40,17,3],[64,18,4],[109,24,9],[122,15,3],[28,120,6],[62,141,5],[107,136,5]]
 ][i]
 for(const b of air)bubble(...b)
}
function cast(i){
 const q=layer(224,261,2);c=q
 const plate=new Path2D(letters[alphabet[i][0]])
 within(30,25)
 const coat=c.createLinearGradient(0,-6,10,160)
 coat.addColorStop(0,'#eaff66');coat.addColorStop(.27,'#cefa09')
 coat.addColorStop(.64,'#b4e408');coat.addColorStop(1,'#89c000')
 for(let j=23;j>=0;j-=2){
  within(j*.58,j);pen(plate,ink,cream,17);end()
 }
 for(let j=23;j>=0;j-=2){
  within(j*.58,j);pen(plate,ink,ink,12);end()
 }
 for(let j=21;j>=0;j--){
  within(j*.58,j);pen(plate,j>16?'#1e520a':moss,null);end()
 }
 within(11,19);pen(plate,shadow);end()
 pen(plate,coat,ink,9)
 c.save();c.clip(plate,'evenodd')
 c.fillStyle=screenGreen
 for(let j=0;j<20;j++){
  c.globalAlpha=j*.049;c.fillRect(-5,38+j*7,165,7)
 }
 c.globalAlpha=1
 within(-5,-7);pen(plate,null,'#68961091',13);end()
 within(4,5);pen(plate,null,'#f5ff7b',6.4);end()
 within(-2,-4);pen(plate,null,'#598b08',4.3);end()
 const rand=seed(773+i)
 for(let n=0;n<320;n++){
  oval(rand()*157,rand()*175,1.4*rand(),rand()*.9,n%2?'#f6ffc574':'#24500642')
 }
 glaze(i)
 c.restore()
 end();c=ctx;return q.canvas
}
// A hitchhiker in the bowl of the P, drawn at the same scale as the other
// inclusions. The lower jaw has a separate hinge so it can do a double take.
function dinosaur(){
 // tail, striped back and a short row of orange scutes
 draw('M-21 11Q-36 25 -48 -2Q-50 26 -24 28L-7 27L-4 14Z','#139790',ink,3.6)
 draw('M-26 12L-35 3L-28 -1L-36 -12L-29 -16L-33 -26L-23 -26L-26 -36L-15 -32L-11 -41L-1 -35L8 -40L12 -29Z','#ff8020',ink,3)
 draw('M-26 28Q-24 16 -27 1Q-33 -28 -14 -32Q-8 -36 8 -32L21 -24L37 -21Q44 -20 44 -8L41 0L12 6L5 19Q-1 31 -13 31Z','#22bdbc',ink,3.6)
 draw('M-27 -10L-15 -5L-27 -2M-25 3L-15 7L-24 11M-23 15L-15 20L-23 23','#087169',null)
 draw('M-11 28Q-8 8 9 1L21 7L2 22L0 30Z','#fddd69',ink,2)
 draw('M-4 0L42 -5Q34 21 12 15Q3 11 -4 0Z',ink,ink,2.5)
 draw('M6 11Q27 13 38 5Q31 21 15 20Q7 19 6 11Z',aqua,ink,3.6)
 draw('M2 4Q17 -3 25 9Q17 15 7 11Z',fire,null)
 draw('M-1 0L7 -1L4 6ZM10 -1L19 -2L15 6ZM22 -2L29 -3L26 5ZM31 -3L39 -4L35 3Z',cream,null)
 line('M-4 0L42 -5M-7 3Q-8 -1 -4 -4',2.5)
 line('M30 10L26 7L25 10M16 12L14 9L13 12',2,cream)
 oval(6,-24,8,11,cream,ink,2.8)
 oval(-9,-23,9.6,13,cream,ink,2.8)
 oval(-5,-21,4.4,6,ink);oval(9,-22,3.6,5,ink)
 oval(-4,-23,1.5,2,cream);oval(10,-24,1.2,1.6,cream)
 line('M-19 -34Q-14 -40 -8 -40M17 -17Q29 -22 37 -17',2.4,cream)
 oval(29,-11,2.4,2.8,ink);oval(38,-12,1.6,2.7,ink)
 oval(-15,-5,2.5,2.4,'#087169');oval(-20,-11,1.7,1.8,'#087169')
 for(const k of [-22,0]){
  within(k,27,-.13)
  draw('M-3 3Q-3 -10 7 -8Q15 -7 14 2Z',aqua,ink,3.2)
  draw('M-3 1L0 10L4 1L7 10L11 0L14 7L16 -1Z',cream,ink,1.7)
  end()
 }
}
// Cached canvases can lose their backing stores independently of the stage.
// Keep their construction repeatable so a restore never reuses empty artwork.
function printPlates(){
 dots=screen('#d6342199',4,2.1);shadow=screen('#0b122775',3,1.4)
 screenGreen=screen('#39760b9e',4,1.95)
 up=slab();lower=alphabet.map((_,i)=>cast(i))
 relics=[colosseum,temple,atom,rocker].map(souvenir)
 rex=souvenir(dinosaur);bowls=alphabet.map((_,i)=>nest(i))
}
function passenger(P,A,dinner){
 const {z,t}=A
 const launch=span(z,3.74,4.4),home=span(z,4.948,5.49)
 const away=launch-home
 if(away>.999)return
 const atHome=1-away
 const px=dinner*26+(phone?94:123)+4*sin(t*1.7)+(phone?.947:1.03)*85
 const py=dinner*8+(phone?296:276)+4*sin(t*1.7)+36
 const strain=pulse(z,3,3.56,3.63,4.12)
 const kick=spring(z-5.82,6.8,18)
 const lurch=sin(PI*away)
 const closeX=px+strain*(phone?-42:127)+15*kick
 const closeY=py+strain*(phone?46:-21)+11*kick
 const dx=phone?cubic(closeX,closeX-68,68,A.mouth[0],away):mix(closeX,A.mouth[0],away)
 const dy=phone?cubic(closeY,closeY+165,A.mouth[1],A.mouth[1],away):mix(closeY,A.mouth[1],away)+(z>4.94?31:42)*lurch
 const size=(phone?.85:.895)*(1+.35*dinner)*(1-smooth((away-.45)/.54))*(1+.32*lurch+.15*strain+.15*kick)
 if(size<.01)return
 if(strain>.01&&P)twine([dx-14,dy+17],[P.x-7,P.y],t,10*strain,18)
 const dazed=pulse(z,5.48,5.78,6.83,7.12)
 const shake=.19*sin((z-6.78)*44)*pulse(z,6.78,6.88,7,7.18)
 within(dx,dy+.9*sin(4.3*t),-.14+sin(3.2*t)*.053+.29*strain+.28*kick+lurch*.48+T*span(z,5,5.8)+shake,size,size*(1-.12*strain))
 c.drawImage(rex,-55,-55,110,110)
 // Keep the tiny claws above the strand while the rest of him hangs on.
 const grip=dinner*(1-span(z,3.67,4.19)+span(z,6,7))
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
// Four loose tangles, tucked into one another. Each one peels away on
// its own beat. The free strands between them are animated in stage space.
function nest(i){
 const q=layer(244,220,1.75);c=q
 within(122,110,0,i%2?-1:1,1)
 const dye=c.createLinearGradient(0,-74,12,80)
 dye.addColorStop(0,'#ff7431');dye.addColorStop(.5,'#af230c');dye.addColorStop(1,'#72142a')
 draw('M-92 7Q-101 -33 -52 -44Q-35 -84 16 -63Q57 -74 72 -35Q109 -10 86 30Q69 79 24 63Q-17 93 -49 66Q-96 57 -92 7Z',dye,ink,7)
 const bunch=[
  'M-90 35 C-114 -8 -64 -83 -25 -55 S61 -42 71 -8 S73 61 26 77 C-31 94 -14 24 -69 18',
  'M-74 53C-98 6 -8 -8 -53 -39C-91 -66 -94 5 -50 -1C-7 -7 -24 -87 28 -73C68 -62 94 -7 54 17C3 48 31 -2 94 -23',
  'M-64 40C-37 95 -2 65 15 42 C45 -3 -39 -47 17 -54 C59 -61 24 -20 65 0 S72 72 24 57',
  'M-84 36C-52 54 -58 -3 -17 -10C27 -19 16 -74 55 -49C96 -23 14 12 49 49 C69 69 108 46 98 -2',
  'M-96 -15 C-98 55 -16 3 -7 39 C4 80 -50 101 -83 53 C-120 -4 -4 -72 11 -24 S-4 59 58 48',
  'M-83 -5C-81 -39 -38 -54 -29 -24C-18 14 -75 10 -48 39S45 5 64 22S73 73 26 64'
 ]
 for(let j=0;j<bunch.length;j++){
  within((i-1.5)*sin(j)*4,sin(j*3+i*7)*7,.067*sin(j*5+i*13))
  noodle(bunch[j],j===0?20:15+j%3*1.8,j===0||j===4)
  end()
 }
 within(-63,12,-.61,1.21);sauce();end()
 within(20,-56,.58,.79);sauce();end()
 within(26,48,.13,1.1);sauce();end()
 within(-45,-45,.48,.84);basil();end()
 within(25,29,-.23,1.09);basil();end()
 if(i!==1){
  within(i===3?71:-20,i===3?-30:48,-.26,1.44);meatball();end()
 }
 const rnd=seed(402+i)
 for(let j=0;j<23;j++){
  const x=rnd()*162-81,y=rnd()*109-48
  oval(x,y,.8+rnd()*1.5,1.1,j%4?'#541109b0':cream,null,0,rnd()*PI)
 }
 end();c=ctx
 return q.canvas
}
function serve(L,A){
 const {i,x,y,sx,sy,bank,dist}=L
 const b=sin(A.t*2.3+i*4)
 within(x,y+5*b+7,bank+b*.037+sin(PI*dist)*(.33-.22*i),sx*(1+.019*b),sy*(.97-.03*b))
 c.drawImage(bowls[i],-122,-110,244,220)
 end()
}
// A pair of strands unwinds between adjacent bites. The final piece
// links to the tines and then directly to the moving lips.
function twine(a,b,t,w,sag,turn=0){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
 if(w<.5||len<2)return
 const dir=dx<0?-1:1
 const curl=sin(t*7.2+turn)*min(17,len*.12)
 within(a[0],a[1],Math.atan2(dy,dx))
 const p=new Path2D()
 p.moveTo(0,0)
 p.bezierCurveTo(len*.18,dir*(sag+curl),len*.36,dir*(sag*.94-curl),len*.55,dir*sag*.31)
 p.bezierCurveTo(len*.8,dir*(-sag*.28+curl),len*.89,dir*(sag*.23-curl),len,0)
 noodle(p,w)
 end()
}
function pastaTrain(pieces,A){
 const {hook,mouth,t,z}=A
 const snag=pulse(z,2.08,2.3,4.1,4.36)
 for(let j=0;j<pieces.length;j++){
  const L=pieces[j],next=pieces[j+1],pull=next?1:snag
  if(!pull)continue
  const to=next?next.mid:hook
  for(let k=0;k<2;k++){
   const f=next?1-next.dist:snag
   const sag=(k?1:-1)*(26+45*f+7*sin(t*4+L.i))*(phone&&!next?.54:1)
   twine(L.mid,to,t+k,13*pull,sag,j*4+k)
  }
 }
 const sip=pulse(z,2.98,3.25,4.21,4.39)
 if(sip>0)twine(hook,mouth,t,12*sip,10*sin(t*20))
}
function garnish(pieces,A){
 const {t}=A
 for(let j=0;j<pieces.length;j++){
  const L=pieces[j],next=pieces[j+1]
  const f=1-span(next?next.dist:L.dist,.002,.38)
  if(f<.01)continue
  const y=L.y+L.sy*(51+5*cos(t*3+j)),x=L.x
  const to=next?[next.x-14,next.y+44*next.sy]:[x+L.sx*62,L.y+5]
  twine([x-36,y],to,t+j*.31,15*f,34+6*sin(t*3+j*4))
  if(next){
   within((x+next.x)/2,y+16,.15*sin(t*4+j),f)
   if(j===1)basil()
   if(j===0||j===2)meatball()
   else sauce()
   end()
  }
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
 const f=dinner*(1-pull+span(z,5,5.4))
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
// Sauce stretches over the front row of pasta. Each bead clings to its
// own strand, then goes with it as the noodle unwinds.
function ragu(pieces,A){
 for(const L of pieces){
  const i=L.i,phase=A.t*3.6+3*i
  const s=1-span(L.dist,0,.26)
  if(s<.01)continue
  const x=L.x+[-34,29,19,47][i]*L.sx
  const y=L.y+[66,78,59,58][i]*L.sy+5*sin(phase)
  napoli(x,y,s*[.84,.79,.77,.88][i],.22*cos(phase))
  if(i===1||i===3){
   within(x-22,y-6,-.44+sin(phase)*.15,.93*s)
   basil();end()
  }
  if(i===0||i===2)flake(x+12,y+32+4*sin(phase),.54*s,.2*cos(phase))
 }
}

let stars=[]
function scenery(res){
 const q=layer(W,H,res);c=q
 c.fillStyle='#070e1b';c.fillRect(0,0,W,H)
 const rand=seed(264)
 stars=[]
 // Ragged, spotted patches of sky printed in a second ink.
 for(let x=-8;x<W;x+=6){
  for(let y=6;y<H;y+=6){
   const f=sin(x*.009+y*.019)+sin(x*.0192-y*.024)+sin(x*.006-y*.008)+sin((x+y)*.044)*.3
   const a=(f-1.18+.26*rand())*clamp((y-30)/155)
   if(a>.16)oval(x+(y%12?3:0),y,a*1.48,a*1.42,'#0c575e')
  }
 }
 for(let i=0;i<1820;i++){
  const x=W*rand(),y=H*rand()
  if(y<86&&rand()<.9 || !phone&&x<637&&y>458&&rand()<.9)continue
  if(i%34===0)stars.push([x,y,3+rand()*10,rand()*6])
  else{
   const r=pow(rand(),4)*1.3+.31
   oval(x,y,r,r*(rand()*.5+.67),[cream,'#ffcd50','#3e887e','#ffffdf87','#d4d8ec6c'][i%5])
  }
 }
 if(loaded){
  const size=R*4.31, sheet=layer(size,size,res)
  sheet.drawImage(disk,0,0,size,size)
  const g=sheet.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2)
  g.addColorStop(0,'#000');g.addColorStop(.74,'#000');g.addColorStop(1,'#0000')
  sheet.globalCompositeOperation='destination-in';sheet.fillStyle=g;sheet.fillRect(0,0,size,size)
  c.drawImage(sheet.canvas,X-size*.49,Y-size*.49,size,size)
  sheet.canvas.width=0
 }
 // Shaded header with a few starlit pinholes.
 const gr=c.createLinearGradient(0,0,0,phone?131:147)
 gr.addColorStop(0,'#070e1bde');gr.addColorStop(.52,'#070e1b9e');gr.addColorStop(1,'#070e1b00')
 c.fillStyle=gr;c.fillRect(0,0,W,150)
 c=ctx;base=q.canvas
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
 const snack=pulse(z,7.04,7.35,7.47,7.59),gulp=pulse(z,7.47,7.56,7.57,7.78)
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
 const tilt=-.12+.046*sin(t*2.06)+.145*eat-.16*shock+.24*kick+.11*anticipation+.02*sin(z*17)*eat-.17*snack+.14*gulp
 const fx=-21-12*eat+9*shock+25*kick,fy=3+sin(t*2.13)*4-3*shock+6*kick-10*snack+6*gulp
 const mx=4-snack*25-eat*40+shock*5-gasp*14,my=55+2.5*chew-6*gasp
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
 return {z,t,see,reach,eat:eat+snack,shock:shock+gulp,gasp,kick,chew,wind,puff,retreat,lift,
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
// Draw across a diagonal, curling edge as a new forkful winds itself up.
// The same wipe plays at the end of an idle cycle and on a manual replay.
function serving({z}){
 if(z>=refillStart)return span(z,refillStart,refillEnd)
 return z>4.48?0:1
}
function refill(A,pieces,f){
 if(f<=0||f>=1){
  if(f===1){
   pastaTrain(pieces,A)
   for(const L of pieces)serve(L,A)
  }else{
   fountain(A,pieces)
   for(const L of pieces)inkLetter(L,A)
  }
  return
 }
 const edge=mix(-117,phone?811:922,f),y=phone?357:336
 const seam=new Path2D()
 seam.moveTo(edge+40,y-236)
 seam.bezierCurveTo(edge-104,y-131,edge+139,y+9,edge-10,y+104)
 seam.bezierCurveTo(edge-71,y+149,edge+28,y+185,edge+12,y+237)
 let newDish
 for(let side=0;side<2;side++){
  const p=new Path2D(seam),outside=side?-200:W+180
  p.lineTo(outside,y+237);p.lineTo(outside,y-236);p.closePath()
  c.save();c.clip(p)
  if(side){newDish=p;pastaTrain(pieces,A)}
  for(const L of pieces)side?serve(L,A):inkLetter(L,A)
  c.restore()
 }
 const arc=new Path2D()
 const s=min(1,sin(PI*f)*4)
 within(edge,y-.08*(edge-360),0,s)
 arc.moveTo(9,-70)
 arc.bezierCurveTo(35,-32,38,71,-29,63)
 arc.bezierCurveTo(-63,58,-41,17,-14,51)
 arc.bezierCurveTo(11,94,-12,100,-24,102)
 noodle(arc,14)
 within(4,-63,-.39,.75);basil();end()
 end()
 return newDish
}

function place(i,A){
 const {t,z,mouth}=A
 const [_,offset,slope,tilt,w,px,py,k,da]=alphabet[i]
 const order=3-i
 // The rightmost knot lifts first. The farthest letter launches first on the return.
 const start=2.11+order*.297,stop=3.34+order*.307
 const launch=phone?5.067+i*.102:4.907+.103*i,land=5.414+.088*i
 const returnTrip=z>=4.86
 const f=clamp((z-start)/(stop-start))
 const out=clamp((z-launch)/(land-launch))
 const dist=returnTrip?1-smooth(out):f*f*(2-f)
 const pull=returnTrip?0:sin(PI*f)
 const delay=returnTrip?0:pulse(z,start-.19,start+.05,start+.05,start+.38)
 const jump=spring(z-land,7.5,16)
 const idle=4*sin(t*1.7)
 const scaleX=phone?.947:1.03
 const bank=-.08+.018*sin(t*1.4)
 const a=tilt*PI/180
 const u=offset+w*cos(a)-84*sin(a),v=slope+w*sin(a)+84*cos(a)
 const bx=(u-.128*v)*scaleX,by=v*.94
 const hx=(phone?94:123)+idle+bx*cos(bank)-by*sin(bank)
 const hy=(phone?296:276)+idle+bx*sin(bank)+by*cos(bank)
 const [ex,ey]=mouth
 // Position the mass of the letter on a curve, then rotate and stretch it
 // along the direction of travel. The return is a separate, springy throw.
 let x,y,turn
 if(returnTrip){
  if(phone){
   // A single high crest rolls left to right. The letters unfurl
   // just behind the crest, like four impacts from one splash.
   const v=1-dist
   x=cubic(118+i*68,60+i*130,hx-21,hx,v)
   y=cubic(643-i*44,520-i*21,hy+29,hy,v)
  }else{
   ;[x,y]=splashPath(A,hx,hy,1-dist)
  }
  turn=sin(PI*dist)*(-.29+.126*i)
 }else if(phone){
  x=cubic(hx,hx-28,84,ex,dist)-sin(PI*dist)*(i*18+3)
  y=cubic(hy,hy+165,ey+10,ey,dist)
  turn=sin(PI*dist)*(.43+i*.11)
 }else{
  x=mix(hx,ex,dist)
  y=mix(hy,ey,dist)+sin(PI*dist)*(-3+14*sin(i*1.72+t*5))
  turn=sin(PI*dist)*(-.13+i*.117)
 }
 const snap=sin(PI*out)*(returnTrip?1:0)
 x+=-delay*12-24*jump
 y+=delay*7+17*jump
 const wobble=jump*.14+sin(t*1.9+i*1.6)*.007
 const squash=1-.088*delay+.14*jump
 const wgt=returnTrip?smooth(clamp((out-.12)*1.25)):pow(1-dist,1.04)
 const sx=scaleX*(wgt+pull*(phone?.03:.44)+.18*snap)*squash
 const sy=.94*(wgt+pull*(phone?.08:-.04)+.025*snap)*(1+.14*delay-.16*jump)
 const scale=returnTrip?smooth(out*1.22):1-smooth((dist-.21)/.77)
 const iconLean=bank+a+da+.14*jump+sin(t*1.83+order*2)*.045
 const food=serving(A)*(1-span(dist,0,.72))
 const ly=py-84+[-16,-32,-8,0][i]*food,lx=px-w+[4,0,9,10][i]*food
 const loose=returnTrip?snap:sin(PI*dist)
 const ix=x+(lx-.128*ly)*scaleX*scale+loose*(phone?-22:9)
 const iy=y+(ly+lx*bank)*scale-((returnTrip?27:19)+order*4)*loose
 const angle=iconLean+loose*(i%2?-.58:.44)
 return {i,w,x,y,sx,sy,a,bank:bank+turn+wobble,ix,iy,angle,scale:k*scale*(1+.33*loose+food*[.26,.29,.33,.22][i]),dist,
  active:dist<.9999,bend:loose,mid:[x,y]}
}
function inkLetter(L,A){
 const {x,y,i,sx,sy,bank,a,w}=L
 if(sy<.004||sx<.003)return
 within(x,y,bank,sx,sy)
 c.transform(1,0,-.128,1,0,0);c.rotate(a);c.translate(-w,-84)
 c.drawImage(lower[i],-30,-25,224,261)
 liquid(L,A)
 end()
}
function title(A){
 const {t,z,kick}=A
 const bob=4*sin(t*1.7),xs=phone?94:123,ys=phone?296:276
 const recoil=spring(z-5.33,5.8,15)
 const pieces=alphabet.map((_,i)=>place(i,A)).filter(l=>l.active)
 const P=pieces.find(L=>L.i===0),dinner=serving(A)
 const x=xs+25,y=ys-112+bob*.6-8*kick-10*recoil
 const a=-.066+.009*sin(.97*t)-.013*kick,s=phone?.802:.835
 within(x,y,a,s,.687)
 c.transform(1,0,-.13,1,0,0);c.drawImage(up,-110,-48,834,280);end()
 const dx=phone?-6*s:690*s,dy=phone?24:33
 looseEnd(A,x+dx*cos(a)-dy*sin(a),y+dx*sin(a)+dy*cos(a),dinner)
 within(x,y,a,s,1);crown(A);end()
 accents(A,pieces)
 const newDish=refill(A,pieces,dinner)
 for(const L of pieces){
  if(L.scale<.018)continue
  within(L.ix,L.iy,L.angle,L.scale)
  c.drawImage(relics[L.i],-55,-55,110,110)
  end()
 }
 passenger(P,A,dinner)
 if(dinner>0){
  c.save();if(newDish)c.clip(newDish)
  garnish(pieces,A);ragu(pieces,A)
  c.restore()
 }
 if(!dinner)raindrop(P,A)
}

// The wet highlights are tied to distance, not frame number. Two short
// arcs give each letter a painted smear just as the fork takes its weight.
function accents(A,pieces){
 const {t,z,hook}=A
 for(const L of pieces){
  const n=L.bend
  if(n<.24)continue
  const dir=z>4.9?-1:1
  const angle=phone?1.31-.52*L.dist:0
  within(L.x,L.y,angle,dir,1)
  const reach=38+49*L.sx
  const width=span(n,.24,.89)
  for(let i=0;i<2;i++){
   const h=(i?1:-1)*(42*L.sy+9),d=reach+width*39+i*8
   curve([-d,h,-d+13,h+2,-reach+3,h-13,-reach+16,h-4],width*2.6,i?cream:z<4.5?gold:pear)
   if(n>.48){
    const x=-d-12-9*i
    oval(x,h-6*sin(t*12+L.i+3*i),6*width,3.4*width,z<4.5?tomato:acid,ink,1.6)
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
 const open=(1-gasp)*(1-pulse(z,7.43,7.51,7.54,7.66))*(1-.19*anticipation)*mix(blink,1,pulse(z,1.21,1.58,5.92,6.33))
 const follow=mini?0:pulse(z,5.68,5.96,7.43,7.58)
 const dx=mini?wink:mix(mix(lookX,-.83,see),-1+1.13*span(z,6.77,7.41),follow)
 const dy=mini?0:mix(mix(lookY,phone?-1+eat*1.82:.11+.67*eat,see),-.81+.19*sin(6*t)+1.78*span(z,7.12,7.44),follow)
 eye(-26,-34-chew*5,35,52*wide+4*wink,.21,open,shock,dx,dy)
 if(wink<.91)eye(47,-36-chew*4,37,54*wide,.22,open*(1-wink),shock,dx,dy)
 else line('M17 -27Q42 -62 80 -36Q44 -47 17 -27Z',10,cream)
 within(-15,-97-b-14*shock+8*anticipation-11*wink,-.06-.38*eat-.12*wink)
 draw('M-48 20C-43 -3 -20 -20 7 5Q-28 -4 -48 20',cream,null);end()
 within(58,-101+b-12*shock+25*wink,.03+.33*eat+.26*wink)
 draw('M-30 7C-3 -23 26 -7 35 18Q5 -4 -30 7',cream,null);end()
 cheek(-81-10*puff,26-7*puff,1);cheek(95+10*puff,19-6*puff,-1)
 if(puff>.002){
  for(const s of [-1,1]){
   within(80*s,51,.14*s,puff*1.33*s,puff*(1.34+.12*chew))
   oval(0,4,44,43,cream,ink,3)
   draw('M-40 16Q-7 51 40 -1Q45 35 9 45Q-28 52 -40 16',shadow,null)
   line('M-13 -5L-3 -16M-3 -1L7 -12M7 0L13 -8',3.2,fire)
   line('M0 -26C34 -41 50 9 14 22',4.3,cream)
   line('M12 -6L7 4M22 -5L18 4',3.3,fire);end()
  }
 }
 lips(A)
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

// The fork keeps a little marinara on the tines. The first meatball
// goes down with the noodles. The last lands back on the fork, waits
// a beat and gets a second, much smaller gulp.
function encore(A){
 const {t,z,hook,angle,mouth}=A
 if(journey>0)return
 const ready=serving(A),feed=ready*(1-span(z,2.78,3.13)+span(z,5,5.4))
 if(feed>0||(z>3.12&&z<3.26)){
  const swing=10*sin(t*4.1)+21*sin(PI*span(z,1.6,2.1))
  if(feed>.001){
   within(...hook,angle,feed*R/155)
   noodle('M-39 5C-14 29 18 -15 39 1',14)
   const q=new Path2D();q.moveTo(39,1);q.bezierCurveTo(70,24,32+swing,47,46+swing,74)
   noodle(q,13)
   end()
  }
  const f=span(z,2.77,3.26)-span(z,5,5.4)
  const r=(46+swing)*ready*R/155,h=77*ready*R/155,k=ready*(1-span(z,3.11,3.26)+span(z,5,5.4))
  const mx=hook[0]+r*cos(angle)-h*sin(angle),my=hook[1]+r*sin(angle)+h*cos(angle)
  within(mix(mx,mouth[0],f),mix(my,mouth[1],f),angle-.23+sin(4.1*t)*.17+2*f,1.63*k)
  meatball();napoli(-1,-11,.55,-.14);end()
 }
 const ret=span(z,5.46,5.99)
 if(z<5.46||z>7.78)return
 const go=clamp((z-6.7)/.76)
 const catchIt=spring(z-5.99,7,21)
 // At release the wrist stops steering the flight. Retain the pose
 // at takeoff even when the animation is scrubbed or resumed.
 const tip=go?acting(6.7,t-(z-6.7)).hook:hook
 const sx=tip[0]-6-12*catchIt,sy=tip[1]-32-30*abs(catchIt)
 const size=span(z,5.46,5.64)*(1-span(go,.91,1))
 // The last fraction of its flight accelerates into the little round
 // mouth, keeping the ball outside the silhouette of the eyes.
 const x=mix(mix(mouth[0],sx,1-(1-ret)**2),mouth[0],.48*go+.52*go**8)
 const y=mix(mix(mouth[1],sy,ret),mouth[1],go)
  -(phone?61:94)*sin(PI*ret)-(phone?88:99)*4*go*(1-go)
 const stretch=.13*sin(PI*ret)+.18*catchIt+.16*go
 if(size>.001){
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
 const pop=sin(PI*span(z,7.42,7.77))
 if(pop>.001){
  for(let s of [-1,1]){
   star(mouth[0]+69*s,mouth[1]-2,15*pop,gold,.2)
   star(mouth[0]+83*s,mouth[1]+19,9*pop,cream,.31)
  }
 }
}

function stockEdge(res){
 const q=layer(W,110,res);c=q
 const rgb=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
 const rand=seed(23)
 const p=new Path2D();p.moveTo(-5,110)
 for(let x=-5;x<W+7;x+=2+4*rand()){
  const y=56+sin(x*.01)*6-10*sin(x*.022)+4*cos(x*.05)+rand()*5+(!phone?smooth((740-x)/230)*clamp((960-innerWidth)/200)*24:0)
  p.lineTo(x,y)
 }
 p.lineTo(W+6,110);p.closePath()
 c.save();c.translate(0,-6);draw(p,'#03050a','#03050a',4);c.restore()
 draw(p,rgb,rgb,2);c.clip(p)
 for(let x=0;x<W;x+=5){
  for(let y=35;y<95;y+=5){
   const r=2.9*clamp((89-y)/40)*clamp(.1+cos(.019*x))
   if(r>.15)oval(x+y%10*.5,y,r,r,'#b56a303b')
  }
 }
 c=ctx;stock=q.canvas
 return p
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
const starPath=new Path2D('M17 0h6l-1 13 8-10 5 4-10 9 13-5 2 6-13 3 13 3-2 6-13-5 10 9-5 4-8-10 1 13h-6l1-13-8 10-5-4 10-9-13 5-2-6 13-3-13-3 2-6 13 5L5 7l5-4 8 10Z')
function resetBookmark(){
 if(travel){marker.style.visibility='';travel=null}
}
function bookmark(A){
 const {z}=A
 if(journey>0||z<3.47||z>6.12){
  resetBookmark();return
 }
 if(!travel){
  const a=canvas.parentElement.getBoundingClientRect(), b=marker.getBoundingClientRect()
  const k=W/a.width,theme=getComputedStyle(document.documentElement)
  travel={x:(b.left+b.width/2-a.left)*k,y:(b.top+b.height/2-a.top)*k,r:b.width*k/40,
   hue:theme.getPropertyValue('--red').trim(),shade:theme.getPropertyValue('--ink').trim()}
  marker.style.visibility='hidden'
 }
 const v=span(z,3.47,4.31)-span(z,4.93,5.8)
 const {x,y,r,hue,shade}=travel
 const bounce=spring(z-5.8,11,22)
 const a=mix(x,X-57,v)-(phone?83*sin(PI*v):0)
 const b=mix(y,Y+52,v)-(z>4.7?-.025:.08)*sin(PI*v)*(X-x)-13*bounce
 const size=(1-v)**.55+.08*bounce
 if(size<.002)return
 within(a,b,(v*644-27*bounce)*PI/180,r*size)
 c.translate(-18,-18);pen(starPath,shade)
 c.translate(-2,-2);pen(starPath,hue);end()
}
function scene(t){
 // A backing-store reset drops the device-pixel transform. Always draw in
 // stage coordinates, even on the first frame after a resize or tab restore.
 c=ctx;c.setTransform(scaleX,0,0,scaleY,0,0)
 c.lineJoin=c.lineCap='round'
 const A=acting(journey>0||at('punch').hidden?8:phase,t)
 if(extra>0){c.fillStyle=paper;c.fillRect(0,H-1,W,extra+3)}
 c.drawImage(base,0,0,W,H)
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
 c.drawImage(stock,0,H-110,W,110)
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
const lucky=at('lucky'), traveller=at('traveller'), bar=lucky.closest('.toolbar')
let journey=0, docked=false
function portrait(t=0){
 const wink=pulse(t,.115,.23,.435,.59)
 const tilt=.045*pulse(t,0,.11,.11,.21)-.16*pulse(t,.1,.275,.415,.67)+.055*spring(t-.61,12,28)
 const glint=pulse(t,.17,.31,.34,.57)
 const p=traveller.getContext('2d')
 p.setTransform(1,0,0,1,230,230);p.clearRect(-230,-230,460,460)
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
const lead=1.5, firstBeat=1.12, finish=7.8, refillStart=16.65, refillEnd=18.25, cycle=18.4
let paused=false, manual=false, audible=false, mutedByUser=false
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
function stopAudio(){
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
 if(!value)stopAudio()
}
// Decode once. A late decode never starts a stale play request. Only the
// current visible frame can start a source, at its own soundtrack offset.
function unlock(){
 if(!audible||mediaOnly)return
 try{
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)()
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
 if(at('punch').hidden)setSound(false)
}
meal.onerror=()=>{if(mediaActive)setSound(false)}
function sleeping(){return document.documentElement.classList.contains('still')}
function syncAudio(){
 if(!audible||paused||!ready||journey||sleeping()||phase>=finish){
  stopAudio();return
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
 source.start(now,offset)
 voice={source,gain,start:now-offset}
}
function dock(paint=true){
 const a=canvas.parentElement.getBoundingClientRect(),b=lucky.getBoundingClientRect()
 const start=phone?.24:.14
 let u=ready&&a.height>0?clamp((-a.top/a.height-start)/(.91-start)):0
 if(at('punch').hidden)u=u<.5?0:1
 const archiveTop=at('archive').getBoundingClientRect().top
 bar.classList.toggle('pinned',archiveTop<1)
 bar.classList.toggle('raised',archiveTop< -3)
 if(journey===u&&docked)return
 const previous=journey
 journey=u;docked=true
 if(journey&&!previous){
  freeze();resetBookmark()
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
 const res=min(phone?1.8:1.55,max(.82,devicePixelRatio*r.width/W))
 // The canvas reaches to the bottom of the archive star. Crossing the
 // paper seam requires no per-frame style writes or second render surface.
 extra=phone?Math.ceil(235*W/r.width):125
 paper=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
 canvas.style.height=(H+extra)/H*100+'%'
 const width=Math.round(W*res),height=Math.round((H+extra)*res)
 if(canvas.width!==width)canvas.width=width
 if(canvas.height!==height)canvas.height=height
 scaleX=canvas.width/W;scaleY=canvas.height/(H+extra)
 return res
}
// All our drawing surfaces use round caps. A silent reset restores the
// default butt cap, so we can notice a lost layer without reading pixels.
function resetSurface(q){return q.lineCap!=='round'||q.isContextLost?.()}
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
 if(last&&now-last<(phase>=8.3&&phase<refillStart?28:14)){schedule();return}
 if(resetSurface(ctx)||plates.some(resetSurface)){recover();return}
 const dt=last?min(.35,max(0,now-last)*.001):0
 last=now
 clock+=dt
 // A slow paint must never cause a seek through the slurp or burp.
 // Sample the playing soundtrack directly until it reaches the quiet hold.
 if(voice&&audio.state!=='running')stopAudio()
 if(voice)phase=max(phase,min(finish,audio.currentTime-voice.start-lead))
 else if(mediaActive&&!meal.paused&&!meal.seeking&&meal.readyState>=2)
  phase=max(phase+dt,min(finish,meal.currentTime-lead))
 else phase=(phase+dt)%cycle
 if(manual&&phase>=finish)highlight(false)
 syncAudio()
 const ease=1-Math.exp(-7*dt)
 lookX+=(aimX-lookX)*ease;lookY+=(aimY-lookY)*ease
 scene(clock)
 schedule()
}
function run(){
 dock();cueWink()
 if(sleeping()){
  freeze()
  if(at('punch').hidden&&ready){highlight(false);setPaused(false);phase=8;scene(clock)}
 }else schedule()
}
function replay(){
 if(at('punch').hidden){
  stopAudio();setSound(true);mediaPlay(lead+firstBeat);return
 }
 freeze();resetBookmark();setPaused(false)
 phase=firstBeat
 highlight(true)
 setSound(!mutedByUser)
 unlock()
 if(journey){
  window.scrollTo({top:0,behavior:'instant'})
  dock()
 }
 // A tap while loading is already represented by phase and manual.
 if(!ready){if(loaded&&!retry)redraw();return}
 scene(clock)
 syncAudio();schedule()
}
at('punch').onclick=watch.onclick=at('feed').onclick=replay
pauseButton.onclick=()=>{
 setPaused(!paused)
 if(paused)freeze()
 else{unlock();syncAudio();schedule()}
}
biteButton.onclick=()=>{
 mutedByUser=audible
 setSound(!audible)
 if(!audible)return
 if(at('punch').hidden){mediaPlay(lead+firstBeat);return}
 if(!paused&&(journey||(phase>=finish&&phase<refillStart))){replay();return}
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
tailpiece();portrait()
at('reader-orb').getContext('2d').drawImage(traveller,0,0,120,120)
new IntersectionObserver(([entry])=>{
 inSight=entry.isIntersecting
 cueWink()
}).observe(lucky)
window.addEventListener('scroll',()=>dock(),{passive:true})

// Keep the printed cover in place until a complete frame has been painted.
// In particular, never resize a visible canvas when the vortex finishes loading.
let previousWidth, retry, attempts=0
function release(pic){
 if(!pic)return
 pic.removeEventListener('contextlost',recover)
 pic.width=0
}
function recover(){
 if(retry)return
 ready=false;freeze();resetBookmark()
 canvas.classList.remove('live')
 cancelAnimationFrame(frameId)
 docked=false;dock(false)
 for(const pic of [base,stock,up,rex,...(bowls||[]),...(lower||[]),...(relics||[])])release(pic)
 plates=[]
 base=stock=up=rex=lower=relics=bowls=null
 c=ctx
 if(attempts<2){
  attempts++
  retry=setTimeout(()=>{retry=0;redraw()},attempts*160)
 }
}
// The gold stem of the first E never leaves the cover. Test one pixel at
// startup/restore only. Some engines silently drop canvas-to-canvas copies.
function titlePrinted(){
 if(ctx.isContextLost?.())return false
 try{
  const x=(phone?138:167)*scaleX,y=(phone?218:198)*scaleY
  const [red,green]=ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data
  return red>100&&green>55
 }catch{
  // Privacy settings can disable readback without affecting rendering.
  return true
 }
}
function redraw(){
 if(!loaded||ctx.isContextLost?.())return
 const res=resizeStage()
 if(!res)return
 resetBookmark()
 try{
  const fresh=!up
  if(fresh){
   printPlates()
   for(const pic of [up,rex,...bowls,...lower,...relics])pic.addEventListener('contextlost',recover)
  }
  // The starfield doesn't depend on the paper colour.
  if(!base||base.width!==Math.floor(W*res)||base.height!==Math.floor(H*res)){
   release(base);scenery(res);base.addEventListener('contextlost',recover)
  }
  release(stock);stockEdge(res);stock.addEventListener('contextlost',recover)
  plates=[base,stock,up,rex,...bowls,...lower,...relics].map(pic=>pic.getContext('2d'))
  ready=true;docked=false;dock(false)
  scene(clock)
  if(plates.some(resetSurface)||(fresh&&!titlePrinted())){recover();return}
  canvas.classList.add('live')
  clearTimeout(retry);retry=0
  attempts=0
 }catch(error){
  console.warn('Cover redraw deferred',error)
  recover();return
 }
 run()
}
canvas.addEventListener('contextlost',recover)
canvas.addEventListener('contextrestored',()=>{
 clearTimeout(retry);retry=0;attempts=0;redraw()
})
window.addEventListener('pageshow',event=>{
 if(event.persisted){recover();clearTimeout(retry);retry=0;redraw()}
})
new ResizeObserver(([entry])=>{
 const width=entry.contentRect.width
 if(width!==previousWidth){previousWidth=width;redraw()}
}).observe(canvas.parentElement)
disk.onload=()=>{loaded=true;redraw()}
// Keep the print through a transient network error instead of painting half a scene.
disk.onerror=()=>{disk.onerror=null;setTimeout(()=>{disk.src='/art/vortex.webp'},1250)}
disk.src='/art/vortex.webp'
previousWidth=canvas.parentElement.getBoundingClientRect().width;dock(false)
})()
