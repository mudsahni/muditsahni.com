/* Road coordinates are metres. The pass carries the car forward and the
   driver owns its entire lateral path, including while the iron is out. */
(function(global){
 'use strict'
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
 const EDGE=4.1,MAX_SIDE_SPEED=7.6,NOSE=1.5,REACH=16
 const CHARGE=7,DURATION=4
 // Each row describes a sweep: distance, exit offset, side of ghost, flames.
 // An optional fifth value shortens a gentle turn into a pair on later runs.
 // The last few metres of every sweep stay clear on the indicated line.
 const PASS=[
  [88,0,-1,5], [75,-2.35,1,5], [68,-.4,-1,4], [82,1.63,-1,6],
  [60,1.28,1,3,39], [68,2.98,-1,4], [72,1.47,-1,5], [95,-.43,-1,3],
  [71,-2.85,1,4], [83,1.42,-1,6], [59,.44,1,3,36], [67,-1.35,1,4],
  [62,-.27,-1,3], [70,-2.7,1,5], [96,.05,1,4], [73,2.91,-1,5],
  [61,.37,1,3,38], [70,-.35,-1,5], [67,-2.95,1,4], [84,.45,1,6],
  [65,2.38,-1,4], [79,-.45,-1,5], [58,-1.2,-1,3,35], [91,.2,1,4]
 ]
 class Drive {
  constructor(emit=()=>{},rng=Math.random,cruise=false,stage=1){
   this.emit=emit;this.random=rng;this.cruise=!!cruise
   this.stage=Math.max(1,Math.floor(stage))
   this.level=this.cruise?0:Math.min(this.stage-1,5)
   this.length=this.cruise?Infinity:2400
   this.finished=this.won=false
   this.x=this.steer=this.t=this.meters=0
   this.xp=100;this.v=21;this.rain=1;this.nextThunder=2.3
   this.hit=this.chain=this.longest=this.score=this.lights=this.charge=this.boost=0
   this.objects=[];this.index=this.end=this.exit=0
   this.populate()
  }
  get danger(){
   if(this.cruise||this.boost||this.finished)return 0
   const ghost=this.objects.find(o=>o.kind==='ghost'&&!o.result)
   return ghost ? clamp(1-(ghost.s-this.meters)/58,0,1) : 0
  }
  place(kind,s,x){
   this.objects.push({kind,s,x,result:null,age:0,side:x<this.x?-1:1,points:0,delta:0})
  }
  populate(){
   while(this.end<this.meters+250){
    const i=this.index++,row=i%PASS.length
    if(row===0)this.mirror=i===0?(this.stage%2?1:-1):(this.random()<.5?1:-1)
    const [distance,goal,side,n,pair]=PASS[row]
    const variation=i===0?0:(this.random()-.5)*6
    const gap=this.level&&pair ? pair : distance*(this.cruise?1.15:1-.026*this.level)+variation
    const end=this.end+gap
    if(end>this.length-6){this.end=this.length+250;break}
    const x=(goal+(i===0?0:(this.random()-.5)*.3))*this.mirror
    // Keep a quiet stretch before each trail. Ease the path into the turn,
    // leaving the driver on a safe iron strike 2.65 m from the apparition.
    const span=Math.min((n-1)*12.5,gap*.73)
    for(let j=0;j<n;j++){
     const u=j/(n-1),arc=u*(.72+.28*u*(3-2*u))
     this.place('light',end-3-span*(1-u),this.exit+(x-this.exit)*arc)
    }
    this.place('ghost',end,x+side*this.mirror*2.65)
    this.exit=x;this.end=end
   }
  }
  flare(){
   if(this.finished||this.boost>0||this.charge<CHARGE)return false
   this.charge=0;this.boost=DURATION;this.emit('rush')
   // A last-instant press also clears ghosts already inside the radius.
   for(const o of this.objects){
    if(o.s>this.meters+REACH)break
    if(!o.result&&o.kind==='ghost')this.contact(o,true)
   }
   return true
  }
  contact(o,powered){
   const dx=Math.abs(o.x-this.x)
   o.side=o.x<this.x?-1:1
   o.result='pass'
   let charged=false
   if(o.kind==='light'){
    if(dx>=1.15)return
    o.result='pickup';o.points=25;this.lights++
    if(!powered&&this.charge<CHARGE)charged=++this.charge===CHARGE
   }else if(powered||(dx+1e-9>=1.45&&dx<=3.5)){
    o.result=powered?'flare':'graze'
    o.points=(powered?200:150)+10*Math.min(this.chain,10)
    o.delta=Math.min(5,100-this.xp)
    this.hit++;this.chain++;this.longest=Math.max(this.longest,this.chain)
   }else{
    this.chain=0
    if(dx>3.5||this.cruise)return
    o.result='crash';o.delta=-Math.min(22,this.xp)
    this.v*=.76
   }
   this.xp+=o.delta;this.score+=o.points
   this.emit(o.result,o)
   if(charged)this.emit('charged',o)
  }
  step(dt,axis){
   // Integrate damped lateral velocity exactly, including the short coast
   // after release. There is no auto-centering or discrete steering target.
   const aim=axis*(.8+.2*Math.abs(axis)),tau=axis===0 ? .068 : .106
   const change=(aim-this.steer)*(1-Math.exp(-dt/tau))
   this.steer+=change
   this.x=clamp(this.x+MAX_SIDE_SPEED*(aim*dt-tau*change),-EDGE,EDGE)
   const shoulder=clamp((Math.abs(this.x)-3.5)/.6,0,1)
   const powered=this.boost>0
   const pace=this.cruise?25:30+this.level*1.5
   const target=(pace-(pace-21)*Math.exp(-this.t/9)+(powered?11:0))*(1-.22*shoulder)
   const dv=(target-this.v)*(1-Math.exp(-dt*2.4))
   this.meters=Math.min(this.length,this.meters+target*dt-dv/2.4)
   this.v+=dv;this.t+=dt
   this.rain=clamp(.45+.66*Math.cos(this.t*.235)+.17*Math.cos(this.t*.52),0,1)
   if(this.t>=this.nextThunder&&this.rain>.7){
    this.nextThunder=this.t+16;this.emit('thunder')
   }
   for(const o of this.objects){
    if(o.result){o.age+=dt;continue}
    if(o.s>this.meters+REACH)break
    if(o.s<=this.meters+(powered&&o.kind==='ghost'?REACH:NOSE)){
     this.contact(o,powered)
     if(!this.xp)break
    }
   }
   this.boost=this.boost-dt>1e-9 ? this.boost-dt : 0
   while(this.objects.length&&this.objects[0].age>.65)this.objects.shift()
   if(this.xp<=0||this.meters>=this.length){
    this.finished=true;this.won=this.xp>0
    this.emit(this.won?'win':'over')
   }else this.populate()
  }
  tick(seconds,axis=0){
   axis=clamp(axis,-1,1)
   while(seconds>0&&!this.finished){
    const dt=Math.min(seconds,1/120,this.boost||Infinity)
    this.step(dt,axis);seconds-=dt
   }
   for(const o of this.objects)if(!o.result)o.side=o.x<this.x?-1:1
  }
 }
 global.MidnightDrive=Drive
})(window)
