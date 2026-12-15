// Print the fixed artwork once, outside the browser. Run from the repo
// root with @napi-rs/canvas 1.2.1 available. The site serves the checked-in
// WebPs directly. This is an optional art tool, not a CI dependency.
import { createCanvas, DOMMatrix, Path2D, loadImage } from '@napi-rs/canvas'
import { writeFileSync } from 'node:fs'

const output='edition/static/art/'
const disk=await loadImage(output+'vortex.webp')
const paths=new Map()
const ctx=createCanvas(1,1).getContext('2d')
let c=ctx, W,H,X,Y,R,phone,base
const ink='#05070e', black='#030407', cream='#fff3cf', gold='#ffdb30', fire='#fc3d1e', aqua='#59ded0'
const {PI,cos,sin,abs,pow,max,min}=Math,T=PI*2
const clamp=n=>max(0,min(1,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n)),mix=(x,y,n)=>x+(y-x)*n
let bowls, dots,shadow,screenGreen,up,lower,relics,rex
function layer(width,height,res=1){
 const pic=createCanvas(Math.round(width*res),Math.round(height*res))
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
function printPlates(){
 dots=screen('#d6342199',4,2.1);shadow=screen('#0b122775',3,1.4)
 screenGreen=screen('#39760b9e',4,1.95)
 up=slab();lower=alphabet.map((_,i)=>cast(i))
 relics=[colosseum,temple,atom,rocker].map(souvenir)
 rex=souvenir(dinosaur);bowls=alphabet.map((_,i)=>nest(i))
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
function scenery(res){
 const q=layer(W,H,res);c=q
 c.fillStyle='#070e1b';c.fillRect(0,0,W,H)
 const rand=seed(264)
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
  if(i%34===0){rand();rand()} // Moving stars are inked by the player.
  else{
   const r=pow(rand(),4)*1.3+.31
   oval(x,y,r,r*(rand()*.5+.67),[cream,'#ffcd50','#3e887e','#ffffdf87','#d4d8ec6c'][i%5])
  }
 }
 {
  const size=R*4.31, sheet=layer(size,size,res)
  sheet.drawImage(disk,0,0,size,size)
  const g=sheet.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2)
  g.addColorStop(0,'#000');g.addColorStop(.74,'#000');g.addColorStop(1,'#0000')
  sheet.globalCompositeOperation='destination-in';sheet.fillStyle=g;sheet.fillRect(0,0,size,size)
  c.drawImage(sheet.canvas,X-size*.49,Y-size*.49,size,size)
 }
 // Shaded header with a few starlit pinholes.
 const gr=c.createLinearGradient(0,0,0,phone?131:147)
 gr.addColorStop(0,'#070e1bde');gr.addColorStop(.52,'#070e1b9e');gr.addColorStop(1,'#070e1b00')
 c.fillStyle=gr;c.fillRect(0,0,W,150)
 c=ctx;base=q.canvas
}

// Source rectangles in cover.js follow these rows. Each sprite already
// has transparent padding for filtering when rotated or scaled.
printPlates()
const atlas=createCanvas(1792,1742)
const print=atlas.getContext('2d')
print.drawImage(up,0,0)
lower.forEach((pic,i)=>print.drawImage(pic,i*448,560))
bowls.forEach((pic,i)=>print.drawImage(pic,i*427,1082))
;[...relics,rex].forEach((pic,i)=>print.drawImage(pic,i*275,1467))
writeFileSync(output+'cover-ink.webp',atlas.encodeSync('webp',92))
for(const mobile of [true,false]){
 phone=mobile
 W=phone?720:1440;H=phone?1030:685
 X=phone?415:1082;Y=phone?699:336;R=phone?149:156
 scenery(phone?1.7:1.4)
 writeFileSync(output+(phone?'sky-phone':'sky-wide')+'.webp',base.encodeSync('webp',87))
}
