/* The game clock is independent of rendering, presentation and viewport size. */
(function(global){
 'use strict'
 const bound=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
 const OPENING=[-1,0,1,1,-1,0]
 const RUSH_BEATS=[1.04,.84,1.12]
 const EARLY=.54,LATE=-.22,BUFFER=.16
 class Drive {
  constructor(emit=()=>{},rng=Math.random,cruise=false){
   this.emit=emit;this.random=rng;this.cruise=cruise
   this.x=this.lane=this.t=this.meters=0
   this.v=17;this.xp=100;this.hit=this.chain=this.longest=this.misses=0
   this.score=this.perfects=this.charge=this.rush=this.rushes=this.boost=0
   this.rain=1;this.nextThunder=5;this.nextMile=500
   this.cut=null;this.swing=null;this.buffered=false;this.finished=false;this.steer=0
   this.enemy={lane:OPENING[0],eta:3.45};this.count=this.manual=1
  }
  get adjacent(){return Math.abs(Math.abs(this.x-this.enemy.lane)-1)<.37}
  get reach(){return this.enemy.eta<=EARLY&&this.enemy.eta>=LATE}
  get ready(){return !this.rush&&!this.cut&&!this.finished&&!this.swing&&this.reach&&this.adjacent}
  // The 300 ms sweet spot is centered just before passing the car. Snapshot it
  // at input, so a valid press stays perfect through the iron's follow-through.
  get sweet(){return this.ready&&this.enemy.eta<=.22&&this.enemy.eta>=-.08}
  get danger(){return this.cruise||this.rush||this.cut?0:bound(1-this.enemy.eta/2.65,0,1)}
  move(dir){
   if(this.finished||this.cut||this.swing?.locked)return
   this.lane=bound(this.lane+Math.sign(dir),-1,1)
  }
  strike(){
   if(this.finished||this.cut||this.swing||this.rush)return
   // A thumb can reach Strike before the car finishes the lane change.
   // Wait for alignment, but never award contact from the wrong lane.
   const aligning=this.reach&&!this.adjacent&&Math.abs(this.lane-this.enemy.lane)===1
   if(aligning||(this.enemy.eta>EARLY&&this.enemy.eta<=EARLY+BUFFER)){
    this.buffered=true;return
   }
   const side=Math.sign(this.enemy.lane-this.x)||(this.lane===-1?1:-1)
   this.swing={locked:this.ready,perfect:this.sweet,age:0,side,contact:false,checked:false}
   this.emit('swing')
  }
  next(){
   const afterRush=this.cut.auto&&!this.rush
   this.cut=null;this.swing=null;this.buffered=false
   if(this.xp<=0){this.finished=true;this.emit('over');return}
   this.count++
   if(this.rush){
    // Sweep all three lanes on alternating runs, starting from opposite sides.
    this.enemy={lane:(this.rush-2)*(this.rushes%2?1:-1),eta:RUSH_BEATS[this.rush-1]}
    return
   }
   // Only manual encounters increase difficulty. Leave a long open stretch
   // after a rush or every seventh approach and keep Cruise at an easy tempo.
   const i=++this.manual,level=this.cruise?0:Math.min(i/38,1)
   const lane=i<=OPENING.length?OPENING[i-1]:i%4===0?this.lane:Math.floor(this.random()*3)-1
   const rest=afterRush||i%7===0?1.18:0
   const rhythm=i<=3 ? 0 : i%3===0 ? .21 : -.17
   this.enemy={lane,eta:2.86-1.12*level+this.random()*.35+rhythm+rest}
  }
  banish(auto){
   const perfect=!auto&&this.swing.perfect
   const direct=auto&&Math.abs(this.x-this.enemy.lane)<=.44
   const delta=Math.min(auto?8:perfect?10:5,100-this.xp)
   const points=((auto?150:perfect?200:100)+Math.min(this.chain,10)*10)*(direct?2:1)
   this.xp+=delta;this.score+=points
   this.hit++;this.chain++;this.longest=Math.max(this.longest,this.chain)
   if(perfect)this.perfects++
   if(auto)this.rush--
   else this.charge+=perfect?2:1
   const startsRush=this.charge>=4
   if(startsRush){this.charge=0;this.rush=3;this.rushes++}
   const hero=startsRush&&this.rushes%3===1
   const length=hero ? .72 : auto ? .46 : .52
   this.cut={type:'hit',age:0,length,delta,hero,perfect,auto,direct,points,startsRush}
   this.emit('hit')
   if(startsRush)this.emit('rush')
  }
  pass(){
   this.misses++;this.chain=0
   // Keep all earned charge on a miss, even when the streak breaks.
   if(this.cruise){this.cut={type:'pass',age:0,length:.44,delta:0};return}
   const collision=Math.abs(this.x-this.enemy.lane)<.63
   const delta=-Math.min(this.xp,collision?25:12)
   this.xp+=delta
   const scare=this.misses===1||this.misses%4===0||this.xp===0
   this.cut={type:'haunt',age:0,length:scare?1.02:.74,delta,collision,scare}
   this.emit('haunt')
  }
  step(dt){
   if(this.finished)return
   const c=this.cut
   if(c){
    const old=c.age
    c.age+=dt
    if(c.type==='haunt'&&old<.54&&c.age>=.54)this.emit('hurt')
    if(c.age>=c.length)this.next()
    if(this.finished)return
    // Let the landscape keep moving through ordinary hits and clean passes.
    dt*=c.hero||c.scare ? .22 : c.type==='pass' ? 1 : c.auto ? .87 : .52
   }
   this.t+=dt
   this.boost+=((this.rush?1:0)-this.boost)*(1-Math.exp(-dt*4))
   this.v=17+11*(1-Math.exp(-this.t/4))+Math.min(this.cruise?5:20,this.t*.17)+this.boost*12
   this.meters+=this.v*dt
   this.rain=bound(.43+.78*Math.cos(this.t*.263+.05)+.13*Math.cos(this.t*.82),0,1)
   if(this.t>this.nextThunder&&this.rain>.72){
    this.nextThunder=this.t+9+this.random()*15;this.emit('thunder')
   }
   if(this.meters>=this.nextMile){this.nextMile+=500;this.emit('milestone')}
   if(c)return
   // Preserve a confirmed strike's reach during the 92 ms wind-up, even if
   // a lane change began on the same frame. Finish steering after the cut.
   const dif=this.swing?.locked?0:this.lane-this.x
   this.x+=Math.sign(dif)*Math.min(Math.abs(dif),dt*5.3,Math.abs(dif)*(1-Math.exp(-15*dt)))
   this.steer+=(bound(dif*2.5,-1,1)-this.steer)*(1-Math.exp(-13*dt))
   this.enemy.eta-=dt
   if(this.rush&&this.enemy.eta<=.12){this.banish(true);return}
   if(this.buffered&&this.reach){this.buffered=false;this.strike()}
   if(this.swing){
    const s=this.swing
    s.age+=dt
    if(!s.checked&&s.age>=.092){
     s.checked=true
     if(s.locked||(this.adjacent&&this.reach&&s.side*(this.enemy.lane-this.x)>0)){
      s.contact=true;this.banish(false);return
     }
     this.emit('miss')
    }
    if(s.age>=.36)this.swing=null
   }
   if(this.enemy.eta<LATE&&!this.swing?.locked)this.pass()
  }
  tick(seconds){
   let time=seconds
   while(time>0&&!this.finished){const h=Math.min(time,1/90);this.step(h);time-=h}
  }
 }
 global.MidnightDrive=Drive
})(window);
