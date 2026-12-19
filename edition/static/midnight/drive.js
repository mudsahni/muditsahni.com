/* The game clock is independent of rendering, presentation and viewport size. */
(function(global){
 'use strict'
 const bound=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
 class Drive {
  constructor(emit=()=>{},rng=Math.random){
   this.emit=emit;this.random=rng;this.x=this.lane=this.t=this.meters=0
   this.v=17;this.xp=100;this.hit=this.chain=this.longest=this.misses=0
   this.rain=.65;this.nextThunder=5;this.nextMile=500
   this.cut=null;this.swing=null;this.finished=false;this.steer=0
   this.enemy={lane:-1,eta:3.45};this.count=1
  }
  get adjacent(){return Math.abs(Math.abs(this.x-this.enemy.lane)-1)<.37}
  get reach(){return this.enemy.eta<=.54&&this.enemy.eta>=-.22}
  get ready(){return !this.cut&&!this.finished&&!this.swing&&this.reach&&this.adjacent}
  get danger(){return bound(1-this.enemy.eta/2.65,0,1)}
  move(dir){
   if(this.finished||this.cut||this.swing?.locked)return
   this.lane=bound(this.lane+Math.sign(dir),-1,1)
  }
  strike(){
   if(this.finished||this.cut||this.swing)return
   const side=Math.sign(this.enemy.lane-this.x)||(this.lane===-1?1:-1)
   this.swing={locked:this.ready,age:0,side,contact:false,checked:false}
   this.emit('swing')
  }
  next(){
   this.cut=null;this.swing=null
   if(this.xp<=0){this.finished=true;this.emit('over');return}
   this.count++
   const i=this.count,level=Math.min(i/38,1)
   // A gentle opening, then regularly force a change of lane.
   const seq=[-1,0,1,1,-1,0]
   const lane=i<=seq.length?seq[i-1]:i%4===0?this.lane:Math.floor(this.random()*3)-1
   this.enemy={lane,eta:3.05-1.35*level+this.random()*.38}
  }
  resolve(ok){
   const collision=Math.abs(this.x-this.enemy.lane)<.63
   const delta=ok?Math.min(5,100-this.xp):-Math.min(this.xp,collision?25:20)
   this.xp+=delta
   if(ok){
    this.hit++;this.chain++;this.longest=Math.max(this.longest,this.chain)
    this.cut={type:'hit',age:0,length:.71,delta,hero:this.chain%5===0||this.hit===1}
    this.emit('hit')
   }else{
    this.misses++;this.chain=0
    this.cut={type:'haunt',age:0,length:1.18,delta,collision}
    this.emit('haunt')
   }
  }
  step(dt){
   if(this.finished)return
   const c=this.cut
   if(c){
    const old=c.age
    c.age+=dt
    if(c.type==='haunt'&&old<.54&&c.age>=.54)this.emit('hurt')
    if(c.age>=c.length)this.next()
    // Encounters always start on the other side of a cut.
    if(this.finished)return
    dt*=c.type==='hit'?.22:.14
   }
   this.t+=dt
   this.v=17+11*(1-Math.exp(-this.t/4))+Math.min(20,this.t*.17)
   this.meters+=this.v*dt
   this.rain=bound(.43+.78*Math.cos(this.t*.263+1.14)+.13*Math.cos(this.t*.82),0,1)
   if(this.t>this.nextThunder&&this.rain>.72){
    this.nextThunder=this.t+9+this.random()*15;this.emit('thunder')
   }
   if(this.meters>=this.nextMile){this.nextMile+=500;this.emit('milestone')}
   if(c)return
   const dif=this.lane-this.x
   this.x+=Math.sign(dif)*Math.min(Math.abs(dif),dt*5.3,Math.abs(dif)*(1-Math.exp(-15*dt)))
   this.steer+=(bound(dif*2.5,-1,1)-this.steer)*(1-Math.exp(-13*dt))
   this.enemy.eta-=dt
   if(this.swing){
    const s=this.swing
    s.age+=dt
    if(!s.checked&&s.age>=.092){
     s.checked=true
     if(s.locked||(this.adjacent&&this.reach&&s.side*(this.enemy.lane-this.x)>0)){
      s.contact=true;this.resolve(true);return
     }
     this.emit('miss')
    }
    if(s.age>=.36)this.swing=null
   }
   if(this.enemy.eta<-.22&&!this.swing?.locked)this.resolve(false)
  }
  tick(seconds){
   let time=seconds
   while(time>0&&!this.finished){const h=Math.min(time,1/90);this.step(h);time-=h}
  }
 }
 global.MidnightDrive=Drive
})(window);
