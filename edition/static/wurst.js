// Wurst Words • The very unofficial German oral exam
const wurstWords=(()=>{
'use strict'
// Each tile gives one sense. The rest is the professor's commentary.
// Use | at compound boundaries as an optional break on narrow phones.
const mild=[
 ['Draht|esel','Bicycle','“Wire donkey.” Eats no hay. Still refuses to go uphill.'],
 ['Faul|tier','Sloth','“Lazy animal.” A bit rich from a species that invented the remote.'],
 ['Nackt|schnecke','Slug','“Naked snail.” Please knock before lifting a flowerpot.'],
 ['Wasch|bär','Raccoon','“Wash bear.” Immaculate hands. Criminal record.'],
 ['Meer|schwein|chen','Guinea pig','“Little sea pig.” Wrong habitat. Wrong animal. Nailed the size.'],
 ['Nasch|katze','Someone with a sweet tooth','A snacking cat. You only came into the kitchen for a glass of water.'],
 ['Glüh|birne','Light bulb','“Glow pear.” Finally, a fruit with a screw fitting.'],
 ['Esels|brücke','Memory trick','“Donkey bridge.” For crossing that awkward gap between “I know this” and “um”.'],
 ['Eintags|fliege','Mayfly','“One-day fly.” Also a flash in the pan. Think of your last gym membership.'],
 ['Gänse|haut','Goosebumps','“Goose skin.” A standing ovation from your follicles.'],
 ['Schild|kröte','Turtle','“Shield toad.” Medieval siege equipment with a lettuce habit.'],
 ['Stink|tier','Skunk','“Stink animal.” The naming committee went home early.'],
 ['Fleder|maus','Bat','A fluttering mouse. The only mammal here with a night shift and a cape.'],
 ['Nil|pferd','Hippo','“Nile horse.” Do not attempt dressage.'],
 ['Glüh|würmchen','Firefly','“Little glow worm.” The original low-energy lighting.'],
 ['Ohr|wurm','A tune stuck in your head','“Ear worm.” Also an earwig. Let’s hope it’s the tune.'],
 ['Kummer|speck','Comfort-eating fat','“Grief bacon.” A breakup, as measured in trousers.'],
 ['Back|pfeifen|gesicht','A punchable face','A face that seems to be asking for a slap. Often seen on LinkedIn.'],
 ['Fern|weh','Longing for faraway places','“Far ache.” Homesick for a place you’ve never been.'],
 ['Fremd|scham','Secondhand cringe','When the best man starts rapping and your body tries to leave itself.'],
 ['Schaden|freude','Glee at others’ woes','“Damage joy.” Your boss has just replied all. Again.'],
 ['Kopf|kino','A movie in your mind','“Head cinema.” Tonight at two, every awkward thing you said in 2014.'],
 ['Tor|schluss|panik','Fear that time is running out','“Gate-closing panic.” Suddenly everyone you know owns a house.'],
 ['Zwei|samkeit','Intimate time together','Just the two of you. And the waiter who checks in every six minutes.'],
 ['Drei|käse|hoch','A small child','“Three cheeses high.” The metric system had a difficult childhood.'],
 ['Welt|schmerz','World-weariness','“World pain.” The news is on and you’ve just sighed in italics.'],
 ['Schnaps|zahl','A number like 777','“Booze number.” All the digits are identical. You can put the glasses down.'],
 ['Feier|abend','Quitting time','“Celebration evening.” That holy moment when the laptop clicks shut.'],
 ['Kater','Hangover','Also a tomcat. Both can wake you at six and make you regret last night.'],
 ['Brücken|tag','Workday bridging holidays','“Bridge day.” One strategic day of leave and Thursday meets Sunday.'],
 ['Kabel|salat','Tangled wires','“Cable salad.” Best served behind a television.'],
 ['Sitz|fleisch','Staying power','“Sitting flesh.” The ability to outlast a meeting that began yesterday.'],
 ['Hüft|gold','Love handles','“Hip gold.” Finally, an asset that appreciates over Christmas.'],
 ['Bett|hupferl','Bedtime treat','A little something before sleep. Hotel pillows are its natural habitat.'],
 ['Schlaf|mütze','Sleepyhead','“Sleep cap.” A person who sets seven alarms and negotiates with each one.'],
 ['Pech|vogel','An unlucky person','“Bad-luck bird.” Always in the queue that needs a price check.'],
 ['Angst|hase','Coward','“Fear hare.” All ears, no nerve.'],
 ['Wackel|pudding','Jelly dessert','“Wobble pudding.” The only dessert that applauds itself.'],
 ['Wonne|proppen','A bundle of joy','“Delight plug.” Usually a rosy, well-fed baby with strong opinions.'],
 ['Schnaps|idee','A harebrained idea','“Booze idea.” Remember when we were going to buy a pub?'],
 ['Quatsch|kopf','A windbag','“Nonsense head.” Has a podcast. Obviously.'],
 ['Brillen|schlange','Indian cobra','“Spectacles snake.” Also a schoolyard insult for someone in glasses.'],
 ['Lack|affe','A vain dandy','“Varnished monkey.” Checks his reflection in a spoon.'],
 ['Saft|laden','A badly run business','“Juice shop.” Your parcel is both out for delivery and in Belgium.'],
 ['Schnabel|tier','Platypus','“Beak animal.” Several departments worked on this one. None spoke.'],
 ['Zungen|brecher','Tongue twister','“Tongue breaker.” Please sign the waiver before saying it three times.'],
 ['Luft|schloss','A pipe dream','“Air castle.” Glorious views. No planning permission.'],
 ['Ohr|feige','A slap on the ear','“Ear fig.” Very rarely found in a fruit salad.']
]
const spicy=[
 ['Korinthen|kacker','A petty nitpicker','“Currant shitter.” Actually, those are raisins. See? You’ve met one.'],
 ['Arsch|geige','An absolute arsehole','“Arse violin.” First chair in the orchestra of people who take calls on speaker.'],
 ['Klug|scheißer','A know-it-all','“Clever shitter.” Begins every sentence with “Well, technically…”'],
 ['Liebes|töter','Passion-killing underwear','“Love killer.” Elastic so high it doubles as a scarf.'],
 ['Morgen|latte','Morning wood','Literally a morning plank. Nothing to do with your coffee order.'],
 ['Schürzen|jäger','A womaniser','“Apron hunter.” Somehow still can’t find the kitchen.'],
 ['Sitz|pinkler','A sit-down pisser','“Seated pisser.” A controversial figure in German bathroom politics.'],
 ['Kotz|brocken','A thoroughly vile person','“Chunk of puke.” Finally, a word we can put on the masthead.'],
 ['Arsch|kriecher','A shameless suck-up','“Arse crawler.” His natural habitat is directly behind the boss.'],
 ['Schniedel','Willy','A childish word for a penis. Very little career potential in urology.'],
 ['Mucke|fuck','Coffee substitute','Sounds filthy. It’s just disappointing coffee.'],
 ['Arsch|bombe','Cannonball dive','“Arse bomb.” A pool entry judged by the number of dry towels ruined.']
]
function shuffle(list){
 const copy=list.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
// Show the article in the review, without giving away a match.
const neuter=new Set('Faultier Meerschweinchen Stinktier Nilpferd Glühwürmchen Backpfeifengesicht Fernweh Kopfkino Sitzfleisch Hüftgold Betthupferl Schnabeltier Luftschloss'.split(' '))
const feminine=new Set('Nacktschnecke Naschkatze Glühbirne Eselsbrücke Eintagsfliege Gänsehaut Schildkröte Fledermaus Fremdscham Schadenfreude Torschlusspanik Zweisamkeit Schnapszahl Schlafmütze Schnapsidee Brillenschlange Ohrfeige Arschgeige Morgenlatte Arschbombe'.split(' '))
const article=n=>neuter.has(n)?'das':feminine.has(n)?'die':'der'
const clean=word=>word.replaceAll('|','')
function draw(pool,n,seen){
 const recent=new Set(seen)
 return [...shuffle(pool.filter(w=>!recent.has(w[0]))),...shuffle(pool.filter(w=>recent.has(w[0])))].slice(0,n)
}
function deal(rude,seen=[]){
 const per=rude?3:4,normal=draw(mild,per*3,seen),dirty=rude?draw(spicy,3,seen):[]
 return Array.from({length:3},(_,i)=>{
  const de=shuffle(normal.slice(i*per,i*per+per).concat(dirty.slice(i,i+1)))
  const en=shuffle(de)
  // Never give away the whole board in parallel rows.
  if(en.every((w,j)=>de[j]===w))en.push(en.shift())
  return {de,en}
 })
}
function newGame(rude,seen){
 const boards=deal(rude,seen)
 let index=0,first=null,links=[],errors=0,points=0,chain=0
 const history=[]
 const game={
  get board(){return boards[index]},get index(){return index},get first(){return first},
  get links(){return links},get errors(){return errors},get points(){return points},
  get history(){return history},get done(){return links.length===4},
  get seen(){return boards.flatMap(b=>b.de.map(w=>w[0]))},
  pick(side,row){
   const word=game.board[side]?.[row]
   if(!word||links.some(l=>l.word===word))return
   if(!first||first.side===side){
    first=first?.row===row?null:{side,row,word}
    return {type:'select'}
   }
   const prev=first
   first=null
   if(prev.word!==word){
    errors++;chain=-1
    return {type:'miss',prev}
   }
   const award=100+Math.min(chain,4)*25
   chain=Math.max(0,chain)+1
   points+=award
   const link={word,de:game.board.de.indexOf(word),en:game.board.en.indexOf(word),award}
   links.push(link);history.push(link)
   return {type:'match',link}
  },
  next(){
   if(!game.done||index===2)return false
   index++;links=[];first=null
   return true
  }
 }
 return game
}

// The Alpine stage is printed once at the actual display density. Only
// the professor, his waving pretzel and the small glints move.
const $=id=>document.getElementById(id),box=$('wurst'),canvas=$('wScene'),ctx=canvas.getContext('2d')
const ink='#221326',red='#ee4330',cream='#fff2c5',gold='#ffce34',green='#139374'
const {sin,cos,PI}=Math,paths=new Map()
let c=ctx
function path(d,fill,stroke=ink,width=4){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 if(fill){c.fillStyle=fill;c.fill(p,'evenodd')}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function oval(x,y,w,h,f,s,b=3,r=0){
 c.beginPath();c.ellipse(x,y,w,h,r,0,PI*2)
 if(f){c.fillStyle=f;c.fill()}
 if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}
}
function line(x,y,u,v,f=ink,b=3){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=f;c.lineWidth=b;c.stroke()
}
function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function at(x,y,z=1,v=z,r=0){c.save();c.translate(x,y);c.rotate(r);c.scale(z,v)}
function end(){c.restore()}
function shine(x,y,z,f=cream){
 at(x,y,z);path('M0 -27Q1 -2 19 0Q2 2 0 27Q-2 2 -19 0Q-2 -2 0 -27',f,null);end()
}
function flower(x,y,z){
 at(x,y,z)
 for(let i=0;i<9;i++){
  c.rotate(PI*2/9)
  oval(0,-12,5,10,cream,ink,1.65)
 }
 oval(0,0,9,9,gold,ink,2);oval(-3,-3,2,2,cream);end()
}
function pretzel(x,y,z,a){
 at(x,y,z,z,a)
 const loop='M-25 28C24 1 18 -32 39 -32C79 -32 75 41 2 41C-78 41 -72 -32 -36 -32C-11 -32 -16 2 29 31'
 for(const [f,w] of [[ink,26],['#b4491e',18],['#f69734',12]])path(loop,null,f,w)
 path('M-48 -27Q-55 -22 -56 -12M24 -19Q33 -37 46 -30M-30 29Q11 7 21 -19',null,ink,3)
 for(const [x,y] of [[-55,4],[-47,-23],[-37,-33],[-22,-17],[-12,4],[3,15],[31,-28],[51,-26],[61,-3],[50,19],[31,34],[-24,35],[4,39],[-37,28],[-7,22]]){
  line(x,y,x+3,y-3,cream,3.4)
 }
 end()
}
function hat(){
 // A little felt hat with a golden cord, mountain flower and feather.
 path('M-63 1L-51 -58Q-47 -74 -24 -69Q-11 -65 4 -70Q16 -77 30 -62L62 6Z',green,ink,6)
 path('M-44 -37L-39 -61Q-24 -56 -15 -62Q-28 -51 -44 -37M28 -60L56 1H-3Q32 -26 28 -60','#095452',null)
 path('M-60 -18Q2 -10 50 -24L59 -6Q-27 13 -62 -2Z',gold,ink,4)
 path('M-55 -10L-49 -14M-42 -5L-34 -13M-28 -5L-22 -12M24 -9L30 -18M34 -11L41 -19',null,'#b35022',2.6)
 path('M-50 -12Q-96 -29 -104 -60L-94 -56Q-107 -72 -111 -107Q-74 -100 -62 -73L-61 -83Q-44 -60 -50 -12Z',red,ink,4)
 path('M-48 -2Q-76 -77 -99 -93M-84 -77L-70 -70M-70 -56L-88 -62M-62 -38L-61 -57',null,cream,3)
 path('M-91 -8Q-84 -15 -56 -9Q14 6 77 -20Q104 -30 94 -8Q66 28 -14 21Q-90 16 -91 -8Z',green,ink,6)
 path('M-85 -6Q-24 14 83 -12Q61 14 -15 16Q-62 14 -85 -6','#073f47',null)
 path('M-31 3Q-4 7 16 2',null,'#72d88b',3)
 flower(-53,-19,.96)
}
function professor(x,y,s,t,cheer,cringe){
 const bob=sin(t*3)*3-14*cheer+cringe*10,blink=Math.abs(t%4-3.73)<.067
 at(x,y,s)
 // Shoes and knees stay put when the casing bounces.
 for(let k of [-1,1]){
  at(33*k,104,k,1)
  path('M-12 -16L18 -18L17 28L1 41L-11 26Z',cream,ink,5)
  line(-10,5,18,5,red,5);line(-10,15,17,15,red,3)
  path('M-13 46L-14 29Q-2 34 18 22Q56 3 55 39Q44 51 3 48L2 44Z','#47263a',ink,5)
  path('M23 25Q35 19 43 25M-10 41Q14 44 50 38',null,'#e39463',3)
  end()
 }
 at(0,bob,1,1,sin(t*2.6)*.028+.08*cheer-.1*cringe)
 // Rubber arms with white cuffs
 const hose='M-43 18C-112 3 -126 54 -67 68'
 path(hose,null,ink,24);path(hose,null,'#533146',13)
 path('M-93 47L-100 72L-79 80L-70 56Z',cream)
 oval(-66,69,22,21,cream,ink,5)
 const wave=.085*sin(t*3.8)-.42*cheer+.23*cringe
 at(58,16,1,1,wave)
 path('M0 0Q45 59 83 -13',null,ink,26)
 path('M0 0Q45 59 83 -13',null,'#533146',14)
 path('M60 -3L85 -26L105 -5L81 16Z',cream,ink,5)
 oval(93,-29,29,29,cream,ink,5)
 pretzel(99,-83,.87,-.12+.11*sin(t*2))
 path('M75 -45Q73 -65 91 -60Q111 -49 92 -35Q77 -26 75 -45Z',cream)
 path('M108 -46Q129 -53 125 -32Q135 -19 114 -10Q92 -14 108 -46Z',cream)
 path('M105 -23L116 -30',null,ink,3)
 end()
 // A grilled bratwurst, lightly blistered.
 path('M-54 76C-28 9 -107 -12 -85 -100C-74 -161 26 -177 49 -107C65 -48 85 35 61 84Q5 119 -54 76Z','#db4b27',ink,7)
 path('M-73 -98Q-43 -151 23 -115Q49 -96 55 8L19 31Q-30 27 -67 -44Z','#ff8439',null)
 path('M-74 -92Q-91 -30 -36 16L-33 59L-51 54Q-42 17 -70 -23Q-89 -51 -74 -92','#992333',null)
 path('M-59 -90Q-70 -68 -63 -54M-59 -43L-56 -36',null,'#ffcf85',7)
 for(const [a,b] of [[-50,-20],[-41,-16],[-43,-26],[51,-19],[47,-10],[44,-16]])oval(a,b,2,2,'#a02f25')
 // Leather breeches embroidered in gold
 path('M-58 39Q14 56 68 30L64 99L13 116L1 97L-11 117L-69 105Z','#643447',ink,6)
 for(let k of [-1,1]){
  at(39*k,38,k,1)
  path('M-13 17L-8 -45L12 -46L8 16Z','#72333d',ink,4)
  oval(-2,4,6,6,gold,ink,2)
  path('M-22 52Q-1 61 14 50M-14 46Q6 47 7 23',null,'#fea835',3)
  end()
 }
 path('M-49 56Q2 74 62 45L61 54Q17 82 -48 63Z',gold,ink,2)
 flower(4,81,.62)
 path('M0 27L-29 14Q-39 14 -31 43L0 34Q47 59 39 16Z','#28be95',ink,4)
 oval(3,31,9,10,gold,ink,4)
 // Spectacles, monocle chain, mouth and a very opinionated moustache.
 at(1,-51,1,1,.05*sin(t*2)+cheer*.13)
 for(const k of [-1,1]){
  const u=k*22
  oval(u,-6,23,32,cream,ink,4)
  if(blink||cringe>.17||k===1&&cheer>.31){
   path(k<0?'M-36 -12L-14 -4L-36 0':'M34 -12L12 -4L34 0',null,ink,5)
  }else{
   oval(u+7,-7+sin(t*2.7)*4,10,17,ink)
   oval(u+11,-14+sin(t*2.7)*4,3.8,5,cream)
  }
 }
 oval(-23,-2,29,31,null,ink,6);oval(-23,-2,29,31,null,gold,2.8)
 path('M-50 4Q-78 28 -39 68',null,ink,5)
 path('M-50 4Q-78 28 -39 68',null,gold,2)
 if(cringe>.2)oval(4,50,14,14,ink)
 else{
  path('M-16 39Q11 51 39 27Q34 66 11 67Q-5 67 -16 39Z',ink)
  path('M-9 41Q11 49 34 35L30 44Q13 54 -5 49Z',cream,null)
  path('M0 60Q10 52 23 60Q12 70 0 60',red,null)
 }
 at(4,22+cheer*4,1,1,.07*sin(t*6))
 for(let k of [-1,1]){
  at(0,0,k,1,-k*.09*cheer)
  path('M-3 1C23 -20 48 31 65 -4Q65 -17 57 -11Q56 -7 61 -7Q51 4 50 -9Q50 -25 66 -18C98 2 53 49 2 11Z',ink,ink,2)
  path('M15 7Q43 25 59 10Q43 31 15 7','#61364a',null)
  end()
 }
 end()
 oval(6,15,23,15,'#ff5340',ink,4,-.1);oval(0,10,8,4,'#ffb580')
 end()
 at(-22,-121,1,1,-.19+.15*cheer);hat();end()
 end();end()
}
function mountain(x,y,z){
 at(x,y,z)
 path('M-194 208L-81 83L-63 80L-4 -9L42 41L56 38L176 208Z','#966699','#352545',4)
 path('M-4 -9L42 41L56 38L176 208L51 170L9 92L26 108L-9 27L-55 82Z','#514982',null)
 path('M-83 89L-59 65L-4 -9L42 41L56 38L97 97L57 74L62 106L25 62L29 83L-2 41L-24 86L-20 61L-64 119L-61 92Z',cream,'#50314d',3)
 path('M-148 182L-65 108L-87 158L-29 99L-55 165L-108 177M51 116L99 148L81 143L101 172Z','#ea968c',null);end()
}
function fir(x,y,z){
 at(x,y,z)
 path('M-5 0V-24L-35 -14L-19 -44L-29 -39L-14 -66L-22 -61L0 -117L21 -63L12 -67L32 -40L19 -45L35 -14L5 -24V0Z','#103e48',ink,3)
 path('M-27 -21L-9 -47L-21 -44L-6 -73L-11 -67L1 -101L-4 -33Z','#288862',null)
 end()
}
const letters={
 W:'M0 3L30 0L37 60L47 7H65L74 57L79 0L108 1L91 98L62 100L54 66L46 99L16 97Z',
 U:'M3 1L35 0L35 61Q36 81 47 76Q54 75 54 61L53 0H85L83 64Q82 101 44 100Q3 103 4 62Z',
 R:'M4 2H47C87 2 95 44 63 57L85 98L49 99L35 64L35 100H3ZM35 22V45Q50 45 50 33Q50 21 35 22',
 S:'M73 11L63 33Q42 16 35 27C30 37 84 39 76 72Q67 117 0 90L9 64Q33 85 42 73C50 62 -3 66 4 27Q11 -14 73 11Z',
 T:'M0 1L87 0L86 30L60 28L61 100L26 98L28 28L3 30Z',
 O:'M45 0C103 0 101 102 44 100C-11 99 -12 1 45 0M44 23C31 21 32 78 45 76C57 78 57 24 44 23',
 D:'M4 1L38 0Q87 1 84 54Q82 106 4 99ZM35 22L35 78Q52 77 52 50Q52 24 35 22',
 '!':'M1 1L41 1L35 63L8 65ZM22 70Q41 70 39 86Q38 101 20 100Q0 98 4 83Q4 70 22 70'
}
function letterpress(word,y,z,face){
 const sizes={W:109,U:85,R:85,S:77,T:86,O:87,D:84,'!':42}
 const w=Array.from(word,ch=>sizes[ch]+3).reduce((a,b)=>a+b,0)
 for(const [dy,f,out,wd] of [[11,ink,ink,18],[8,red,red,11],[0,ink,ink,10],[0,face,null,0]]){
  let x=-w/2
  for(const ch of word){
   const a=sizes[ch],dx=x+a/2
   at(dx*z,y+dy+dx*dx*.0004,z,z*1.11,.00055*dx)
   c.transform(1,0,-.07,1,-a/2+4,-50)
   path(letters[ch],f,out,wd);end();x+=a+3
  }
 }
}
function banner(){
 at(692,230,.9,.94,-.093)
 letterpress('WURST',-70,1.27,cream)
 letterpress('WORDS!',60,1.18,gold)
 at(0,199,1.03,.99,.065)
 path('M-230 -26L-175 -21L178 -22L230 -27L212 2L231 32L178 27L-180 26L-231 30L-217 1Z',red,ink,5)
 path('M-184 -29H183V29H-184Z',cream,ink,5)
 for(const k of [-1,1])flower(k*157,0,.72)
 c.font='700 35px Cond,sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle=ink;c.fillText('DEUTSCH  /  ENGLISH',0,-1)
 end();end()
}
function alpine(title){
 const g=c.createLinearGradient(0,0,0,438)
 g.addColorStop(0,'#108ab5');g.addColorStop(.67,'#78dfd1');g.addColorStop(1,cream)
 rect(0,0,1000,532,g)
 for(let k=0;k<21;k++){
  at(206,290,1,1,k*2*PI/21)
  path('M0 0L-90 -990H98Z','#fff37f2b',null);end()
 }
 oval(205,254,189,189,'#ffd650',cream,4)
 for(let i=0;i<12;i++){
  at((i*307+117)%1080,(i*101)%230+48,.72+i%4*.17)
  path('M-145 5L-71 -2Q-56 -28 -40 -15Q-25 -56 9 -40Q33 -13 39 -19Q60 -26 68 -3L117 5Z','#fff0c6',null)
  path('M-32 1L30 -2L92 4Z','#eeaf72',null);end()
 }
 for(let i=0;i<7;i++)mountain(i*177-15,[187,211,260,190,230,230,156][i],1.08)
 path('M0 321Q148 371 350 330T728 364T1000 306V532H0Z','#348961',ink,4)
 path('M0 344Q173 340 426 418Q701 359 1000 351V526H0Z','#a6c74e',ink,4)
 for(let i=0;i<32;i++)fir((73*i)%1040,414+13*sin(i*.43),.3+(i%7)*.068)
 path('M0 430Q517 354 1000 434V532H0Z','#66993f',ink,4)
 for(const k of [-1,1]){
  at(k===1?0:1000,0,k,1)
  fir(19,487,1.37);fir(54,489,1.02)
  path('M0 477Q72 459 99 487Q156 474 213 510L529 509V532H0Z','#064740',ink,4)
  for(let i=0;i<7;i++)flower(9+i*43,484+32*sin(.27*i),1.04-i*.07)
  end()
 }
 for(let x=0;x<1030;x+=37){
  const y=-14+38*sin(PI*x/1000)
  at(x,y,1,1,.23*cos(PI*x/1000))
  path('M0 0H34L17 41Z',x%2?cream:red,ink,2.8)
  end()
 }
 path('M0 -14Q500 60 1000 -14',null,ink,6)
 if(title)banner()
 let n=18
 const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<10000;i++)rect(random()*1000,random()*532,random()*4,.9,i%2?'#fff8d438':'#40142827')
 for(let y=2;y<532;y+=5)for(let x=0;x<1000;x+=5)oval(x+y%2*2.5,y,1,1,'#20072222')
}
function poster(t){
 oval(194,483,126,16,'#150d35ab')
 professor(194,316,1.09,t,0,0)
 for(const [x,y] of [[59,171],[67,386],[343,99],[941,383],[635,369],[391,163]]){
  const z=.7+.19*sin(x+t*4)
  shine(x,y,z,ink);shine(x,y,z*.75)
 }
}
// Board UI
let game,page='off',dirty=true,muted=false,reduced=false
let backing,w,h,wide,raf=0,last=0,emotion='',since=0
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('empWurst'+key))??def}catch{return def}}
const store=(key,val)=>{try{localStorage.setItem('empWurst'+key,JSON.stringify(val))}catch{}}
const thread=['#ffcf61','#ff9977','#96e385','#d7b7ff']
const de=$('wDE'),en=$('wEN'),wire=$('wWire')
function printArt(){
 if(page==='off')return
 const b=$('wArt').getBoundingClientRect()
 if(!b.width||!b.height)return
 const scale=Math.min(2,window.devicePixelRatio||1)
 w=b.width;h=b.height;wide=matchMedia('(orientation:landscape) and (max-height:565px)').matches
 const width=Math.round(w*scale),height=Math.round(h*scale)
 if(backing&&canvas.width===width&&canvas.height===height)return
 backing=document.createElement('canvas')
 backing.width=canvas.width=width;backing.height=canvas.height=height
 c=backing.getContext('2d');c.lineJoin=c.lineCap='round'
 if(page==='intro')c.scale(width/1000,height/532)
 else{
  const z=Math.max(width/1000,height/532)
  c.translate(0,(height-532*z)*.68);c.scale(z,z)
 }
 alpine(page==='intro')
 c=ctx;c.lineJoin=c.lineCap='round';paint(performance.now())
}
function paint(now){
 if(!backing)return
 c.setTransform(1,0,0,1,0,0);c.drawImage(backing,0,0)
 const t=reduced?.25:now/1000
 if(page==='intro'){
  c.scale(canvas.width/1000,canvas.height/532);poster(t)
 }else{
  c.scale(canvas.width/w,canvas.height/h)
  const age=Math.max(0,(now-since)/1000)
  const pop=reduced?.55:age<1?Math.min(1,age*10)*(1-age**3):0
  const good=emotion==='good'?pop:0,bad=emotion==='bad'?pop:0
  const z=wide?Math.min(w/430,h/580):Math.min(w/1290,h/354)
  const x=wide?w*.415:w*.112
  professor(x,wide?h*.48:h*.58+42*z,z,t,good,bad)
  if(good&&!reduced)for(let i=0;i<5;i++){
   const a=i*.7+3.36
   shine(x+cos(a)*z*(125+age*54),h*.42+sin(a)*z*(80+age*37),z*good*1.15)
  }
 }
}
function update(now){
 if(page==='off'||document.hidden||reduced){raf=0;return}
 if(now-last>=30){paint(now);last=now}
 raf=requestAnimationFrame(update)
}
function schedule(){
 if(!raf&&!reduced&&page!=='off'&&!document.hidden)raf=requestAnimationFrame(update)
}
function say(title,joke,mood=''){
 $('wSay').textContent=title;$('wJoke').textContent=joke
 emotion=mood;since=performance.now();paint(since)
}
function display(to){
 page=to;box.dataset.page=to
 $('wIntro').hidden=to!=='intro';$('wGame').hidden=to!=='board'
 $('wBubble').hidden=to==='intro';$('wResults').hidden=to!=='results'
 box.scrollTop=0;backing=null;printArt();schedule()
}
function taste(value){
 dirty=value
 $('wDirty').setAttribute('aria-pressed',String(dirty))
 $('wMild').setAttribute('aria-pressed',String(!dirty))
}
function intro(){
 game=null;taste(dirty);display('intro')
 $('wStart').focus({preventScroll:true})
}
function card(side,row){return (side==='de'?de:en).children[row]}
function tiles(list,lang,col){
 col.replaceChildren()
 list.forEach((word,i)=>{
  const b=document.createElement('button'),span=document.createElement('span')
  b.type='button';b.setAttribute('aria-pressed','false')
  span.textContent=lang==='de'?word[0].replaceAll('|','\u00ad'):word[1]
  b.setAttribute('aria-label',lang==='de'?clean(word[0]):word[1])
  b.setAttribute('aria-keyshortcuts',lang==='de'?String(i+1):'ABCD'[i])
  b.append(span);b.onclick=()=>choose(lang,i);col.append(b)
 })
}
function stats(){
 $('wRound').textContent='Round '+(game.index+1)+' / 3'
 $('wPoints').textContent=game.points+' pts'
 Array.from($('wLights').children).forEach((node,i)=>node.classList.toggle('lit',i<game.links.length))
}
function render(){
 const {board,index}=game
 wire.replaceChildren()
 tiles(board.de,'de',de);tiles(board.en,'en',en)
 $('wNext').hidden=true
 $('wHint').textContent='Pick a card from each side.'
 stats()
 say(['Guten Tag!','Sehr gut!','Final round!'][index],[
  'I’m Professor Wurst. Match each German word to its English meaning.',
  'Four more. Please keep your sausage inside the vehicle.',
  'My reputation is at steak. I mean stake. This is why I teach German.'
 ][index])
 de.firstElementChild.focus({preventScroll:true})
}
function play(){
 const seen=read('Seen',[])
 game=newGame(dirty,Array.isArray(seen)?seen:[])
 store('Seen',game.seen);store('Dirty',dirty)
 display('board');render();chime('deal')
}
function connect(link){
 const color=thread[game.links.length-1]
 for(const side of ['de','en']){
  const b=card(side,link[side])
  b.disabled=true;b.removeAttribute('aria-pressed')
  b.classList.add('linked');b.style.setProperty('--thread',color)
 }
 const a=link.de*100+50,b=link.en*100+50
 for(const [col,width] of [[ink,7],[color,3.5]]){
  const p=document.createElementNS('http://www.w3.org/2000/svg','path')
  p.setAttribute('d','M0 '+a+'C47 '+a+' 53 '+b+' 100 '+b)
  p.setAttribute('vector-effect','non-scaling-stroke')
  p.style.stroke=col;p.style.strokeWidth=width
  wire.append(p)
 }
}
const flops=[
 ['Nein!','Those two have agreed to see other people.'],
 ['Ach du lieber!','I just felt a dictionary close itself.'],
 ['Nope.','Even my moustache is disappointed.'],
 ['Fast!','That means “almost”. I’m being generous.'],
 ['Mein Gott!','You’ve put the wrong two in a room again.']
]
function choose(side,row){
 if(page!=='board')return
 const old=game.first,action=game.pick(side,row)
 if(!action)return
 for(const b of box.querySelectorAll('.miss'))b.classList.remove('miss')
 if(old)card(old.side,old.row).setAttribute('aria-pressed','false')
 const tile=card(side,row)
 if(action.type==='select'){
  tile.setAttribute('aria-pressed',String(!!game.first))
  $('wHint').textContent=game.first?'Now pick the '+(side==='de'?'English meaning.':'German word.'):'Pick a card from each side.'
  chime('select');return
 }
 if(action.type==='miss'){
  card(old.side,old.row).classList.add('miss');tile.classList.add('miss')
  say(...flops[(game.errors-1)%flops.length],'bad')
  $('wHint').textContent='Next match earns 75 pts. Try again.'
  chime('miss');return
 }
 const {link}=action
 connect(link);stats()
 say(clean(link.word[0])+'  +'+link.award,link.word[2],'good')
 chime(game.done?'deal':'right')
 if(game.done){
  $('wNext').hidden=false
  $('wNext').textContent=game.index===2?'My diploma':'Next round'
  $('wHint').textContent='All four matched!'
  $('wNext').focus({preventScroll:true})
 }else{
  $('wHint').textContent=clean(link.word[0])+' = '+link.word[1]
  de.querySelector('button:enabled').focus({preventScroll:true})
 }
}
function results(){
 const {errors,points}=game
 const best=Math.max(points,Number(read('Best',0))||0)
 store('Best',best)
 display('results')
 say(errors===0?'Summa cum bratwurst!':errors<=4?'Wunderbar!':'You passed. Somehow.',
  errors===0?'Flawless. I’m afraid you’re now qualified to replace me.':
  errors<=4?'Your diploma is in the post. The postman is a dachshund.':'I graded on a curve. A very long, sausage-shaped curve.','good')
 $('wGrade').textContent=points+' pts · '+errors+' '+(errors===1?'miss':'misses')+' · Best '+best
 const list=$('wNotes');list.replaceChildren()
 for(const {word} of game.history){
  const entry=document.createElement('div'),title=document.createElement('b'),line=document.createElement('p')
  title.lang='de';title.textContent=article(clean(word[0]))+' '+clean(word[0])
  line.textContent=word[2]
  entry.append(title,' = '+word[1],line);list.append(entry)
 }
 list.scrollTop=0;$('wAgain').focus({preventScroll:true});chime('finish')
}
function next(){
 if(page!=='board'||!game.done)return
 if(!game.next()){results();return}
 render();chime('deal')
}
// Short accordion stings. Sharing a gain node makes closing and muting
// cancel even notes which haven't started yet.
let ac,master
function quiet(){
 if(master){master.disconnect();master=null}
}
function chime(which){
 if(muted||document.hidden)return
 try{
  if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)()
  if(ac.state!=='running')ac.resume().catch(()=>{})
  if(!master){master=ac.createGain();master.gain.value=.13;master.connect(ac.destination)}
  const pitches={select:[74],right:[67,76],miss:[46,41],deal:[55,64,67,72],finish:[48,60,64,67,60,67,72]}[which]
  pitches.forEach((pitch,i)=>{
   const t=ac.currentTime+i*.092,f=440*2**((pitch-69)/12),len=which==='select'?.075:.22
   for(const k of [1,2.01]){
    const osc=ac.createOscillator(),gain=ac.createGain()
    osc.frequency.value=f*k;osc.type=which==='miss'?'sawtooth':'triangle'
    if(which==='miss')osc.frequency.exponentialRampToValueAtTime(f*k*.78,t+len)
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.73/(k*k),t+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,t+len)
    osc.connect(gain).connect(master);osc.start(t);osc.stop(t+len+.01)
   }
  })
 }catch{muted=true;soundLabel()}
}
function soundLabel(){setLabel($('wSound'),muted?'quiet':'sound',muted?'Turn on sound':'Mute sound')}
$('wSound').onclick=()=>{
 muted=!muted;store('Mute',muted);soundLabel()
 if(muted)quiet();else chime('right')
}
$('wMild').onclick=()=>taste(false)
$('wDirty').onclick=()=>taste(true)
$('wStart').onclick=$('wAgain').onclick=play
$('wChange').onclick=intro
$('wNext').onclick=next
document.addEventListener('keydown',e=>{
 if(page!=='board'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(/^[1-4]$/.test(e.key))choose('de',Number(e.key)-1)
 else if(/^[a-d]$/i.test(e.key))choose('en','abcd'.indexOf(e.key.toLowerCase()))
 else return
 e.preventDefault()
})
new ResizeObserver(printArt).observe($('wArt'))
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();else schedule()})
function launch(r){
 reduced=r;dirty=read('Dirty',true)!==false;muted=read('Mute',false)===true
 soundLabel();intro()
}
function destroy(){
 page='off';game=null;quiet();cancelAnimationFrame(raf);raf=0
 backing=null;canvas.width=canvas.height=1
}
return {launch,destroy}
})()
