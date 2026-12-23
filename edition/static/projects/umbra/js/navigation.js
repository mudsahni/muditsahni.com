/** Movement, collisions and changes of scale. The Solar System has no
 * dependency on this module. The camera can leave without resetting it. */
import {V,clamp,mix,smooth,ease,DEG,S,north,east,displayMoon,RM} from './astronomy.js';
import {station,home,labels,sample,blend,clearing} from './director.js';
import {X,Z,pool,treeBase,deck,roof,steps} from './architecture.js';
import {terracePots} from './household.js';
import {eyeFromEci} from './world.js';

const approach=(a,b,x)=>Math.abs(b-a)<.00001?b:mix(a,b,1-Math.exp(-x));
// Arc-length-like coordinate for the hand-directed rail. More time is
// needed at a doorway and at closest approach to the lunar mountains.
// The primitive of a smoothstep gives a continuous, positive speed map.
function ramp(s,a,b){
    if(s<=a)return 0;
    if(s>=b)return s-.5*(a+b);
    const u=(s-a)/(b-a);
    return (b-a)*u*u*u*(1.-.5*u);
}
export function travel(s){
    return s*1.42-.52*ramp(s,.86,1.97)-.20*ramp(s,6.8,7.63)
        +.51*(ramp(s,6.42,6.78)-ramp(s,7.75,8.07))
        +2.1*ramp(s,8.06,8.38)-1.36*ramp(s,9.21,9.68)
        +1.15*(ramp(s,7.96,8.18)-ramp(s,8.24,8.53))
        +1.87*(ramp(s,8.61,8.80)-ramp(s,9.05,9.28))
        -.68*(ramp(s,9.15,9.47)-ramp(s,9.48,9.68));
}
export function coordinate(x){
    let a=-1,b=10;
    for(let i=0;i<28;i++){
        const m=(a+b)*.5;
        if(travel(m)>x)b=m;else a=m;
    }
    return .5*(a+b);
}
// Spend time on turning the eye, including on the first and last few
// metres after a walk. Measure the proposed rail once when a destination
// is requested. The table reparametrises it without changing its geometry.
function meter(f,n,s,aspect){
    const steps=Math.ceil(f.d*24);
    const dt=f.d/steps,at=i=>coordinate(mix(f.start,f.end,smooth(0,1,i/steps)));
    const opt={walk:n.walk,roofwalk:n.roofwalk,aspect,actual:n.want.actual};
    const cost=new Float32Array(steps+1),cdf=new Float32Array(steps+1);
    let last=station(s,at(0),opt);
    for(let i=1;i<=steps;i++){
        const q=station(s,at(i),opt);
        const spin=q.q.angleTo(last.q)/(dt*DEG*84);
        cost[i]=Math.pow(1.+spin**4,.25);
        last=q;
    }
    for(let i=1;i<=steps;i++){
        const a=cost[i];
        const b=Math.max(cost[i-1]||0,cost[i+1]||0);
        const c=Math.max(cost[i-2]||0,cost[i+2]||0);
        cdf[i]=cdf[i-1]+dt*Math.max(a,.28+.72*b,.58+.42*c);
    }
    f.d=cdf[steps];
    f.clock=t=>{
        let lo=0,hi=steps;
        const seconds=t*f.d;
        while(hi-lo>1){
            const j=(hi+lo)>>1;
            if(cdf[j]<seconds)lo=j;else hi=j;
        }
        return (lo+(seconds-cdf[lo])/(cdf[hi]-cdf[lo]))/steps;
    };
}
const toRoof=()=>({x:3.97,y:9.49,z:7.39,yaw:29.4,pitch:-22.9,fov:63});

const startValues={rise:0,lookX:0,lookY:0,az:0,el:0,gaze:0,follow:0,actual:0,rays:0,orbitRadius:1,focal:1,valley:0,reserve:0,leaves:0,trace:0};
const pillars=[];
for(let i=0;i<=5;i++)for(let k of [-1,1]){
    pillars.push([-X+i*2*X/5,Z*k,.427],[X*k,-Z+i*2*Z/5,.427]);
}
const solid=[[pool.x,pool.z,1.72],[treeBase.x,treeBase.z,1.38],...pillars,
    ...terracePots.map(([x,z,r])=>[x,z,r+.17]),[-4.17,-4.83,.52],[-3.45,-4.91,.47],[-3.69,-4.34,.36]];
for(let i=-2;i<=2;i++)solid.push([-4.78+.032*i,1.56+.425*i,.592],[4.77-.021*i,-3.73+.38*i,.586]);
function projectOut(w,a,b,r){
    let x=w.x-a,y=w.z-b,d=Math.hypot(x,y);
    if(d>r||!d)return;
    w.x=a+r*x/d;w.z=b+r*y/d;
}
function gallery(w,ax,az){
    if(Math.abs(w.x)<ax&&Math.abs(w.z)<az){
        if(ax-Math.abs(w.x)<az-Math.abs(w.z))w.x=Math.sign(w.x||1)*ax;
        else w.z=Math.sign(w.z||1)*az;
    }
}
// Heights under the camera track a smoothed stair profile. The rail separates
// the two flights, with a wide landing at the north end of the gallery.
export function step(w,dx,dz,feet){
    const {start,end}=steps;
    const prevZ=w.z,prevX=w.x,x=w.x+dx,z=w.z+dz;
    const a=6.09,b=7.13,c=8.02;
    const lower=feet<deck-.25,upper=feet>deck+.25;
    const inFlight=w.x>a&&w.z> end&&w.z<start&&feet<=roof+.1;
    w.x=clamp(x,-7.76,7.967);w.z=clamp(z,-8.47,8.47);
    if(z>end-.04&&z<start+.015&&w.x>a-.12){
        if(!inFlight){
            if(w.x<a&&feet<deck-.1)w.x=Math.min(w.x,a-.12);
            if(prevZ>end&&prevZ<start&&x>a-.12){
                if(feet>roof-.1)w.x=Math.min(w.x,b-.235);
                else w.x=Math.min(w.x,a-.12);
            }
            if(prevZ>=start&&((lower&&x>=b)||(upper&&x<b)))w.z=Math.max(w.z,start+.04);
            if(prevZ<=end&&(upper||lower))w.z=Math.min(w.z,end-.04);
        }
        if((inFlight||w.x>a)&&w.z<start&&w.z>end){
            if((inFlight?prevX:w.x)<b){
                if(!upper)w.x=clamp(w.x,a+.23,b-.19);
            }else w.x=clamp(w.x,b+.205,c-.089);
        }
    }
    let f;
    if(w.x>a&&w.z> end&&w.z<start&&((w.x<b&&feet<deck+.12)||(w.x>b&&feet>=deck-.15))){
        const m=(start-w.z)/(start-end);
        f=w.x<b?mix(.164,deck,m):mix(roof,deck,m);
    }else if(feet<deck*.49){
        f=.164*smooth(-.48,.17,Math.max(Math.abs(w.x)-X,Math.abs(w.z)-Z));
    }else f=feet<(deck+roof)/2?deck:roof;
    if(f<.24){
        for(const p of solid)projectOut(w,...p);
    }else if(f<roof-.12){
        gallery(w,X+.135,Z+.135);
        for(const p of pillars)projectOut(w,...p);
    }else{
        gallery(w,X+.04,Z+.04);
        for(const k of [-1,1]){
            for(let i=0;i<8;i++){
                const a=i*Math.PI*.25;
                projectOut(w,k*(X+1.1)+.88*Math.cos(a),k*(Z+1.08)+.88*Math.sin(a),.244);
            }
        }
    }
    return f;
}
// Prefer eyes-on-Moon direct manipulation. The hit area is broad enough for
// a finger even when the disc is smaller than 20 CSS pixels.
export function moonHit(s,pose,camera,width,height){
    const p=eyeFromEci(s,displayMoon(s.M,pose.scale??1));
    const q=p.clone().applyMatrix4(camera.matrixWorldInverse);
    if(q.z>=0)return null;
    const r=RM*1000/(-2*q.z*Math.tan(pose.fov*.5*DEG))*height;
    p.project(camera);
    if(Math.abs(p.x)>1+2*r/width||Math.abs(p.y)>1+2*r/height)return null;
    return {x:(p.x+1)*width*.5,y:(1-p.y)*height*.5,r};
}
export function grabMoon(s,pose,model,height,solar){
    const scale=pose.scale??1;
    const right=V(1,0,0).applyQuaternion(pose.q).applyQuaternion(s.earth.Q);
    const up=V(0,1,0).applyQuaternion(pose.q).applyQuaternion(s.earth.Q);
    const forward=V(0,0,-1).applyQuaternion(pose.q).applyQuaternion(s.earth.Q);
    const eye=pose.pos.clone().multiplyScalar(.001).applyQuaternion(s.earth.Q).add(s.earth.origin);
    const depth=displayMoon(s.M,scale).sub(eye).dot(forward);
    const mpp=2*depth*Math.tan(.5*pose.fov*DEG)/height;
    const {dx,dy,distance}=model;
    return (x,y)=>{
        const delta=right.clone().multiplyScalar(mpp*x).addScaledVector(up,-mpp*y);
        const d=solar?0:delta.dot(S)/scale;
        return {dx:clamp(dx+delta.dot(east),-5400,5400),
            dy:clamp(dy+delta.dot(north),-5400,5400),
            distance:clamp(distance+d,352000,412000)};
    };
}
export class Navigation{
    constructor(){
        this.reset();this.motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    reset(){
        this.walk=home();this.roofwalk=null;this.feet=.164;
        this.feetStation=0;this.elevated=false;
        this.keys=new Set();this.pad=V();this.speed=V();
        this.level=this.goal=0;
        this.v=0;this.leg=null;this.turn=null;this.solar=false;this.last=0;
        this.now={...startValues};this.want={...startValues};
        this.align=null;
    }
    get here(){
        return labels.reduce((n,a)=>Math.abs(a[0]-this.level)<Math.abs(n[0]-this.level)?a:n);
    }
    get idle(){return !this.leg&&Math.abs(this.level-this.goal)<.0001&&this.now.leaves===this.want.leaves&&this.now.trace===this.want.trace}
    get walking(){
        if(!this.idle||this.solar||this.now.gaze>.02||this.now.leaves)return null;
        if(this.level===0)return this.walk;
        if(this.level===1)return this.roofwalk??(this.roofwalk=toRoof());
        return null;
    }
    get movable(){return this.solar&&this.now.gaze>.97||this.level>=9.94}
    toggleSun(){
        if(this.solar){this.fly(this.last,{leaves:this.lastLeaves??0,trace:this.lastTrace??0});return}
        this.last=this.goal;this.lastLeaves=this.want.leaves;this.lastTrace=this.want.trace;
        this.fly(1);this.solar=true;
    }
    realign(){
        if(this.align)return;
        const {az,el,lookX,lookY}=this.now;
        const shorten=x=>x-360*Math.round(x/360);
        const a=shorten(az),b=shorten(lookX);
        const angle=Math.max(Math.abs(a),Math.abs(b),Math.abs(el),Math.abs(lookY));
        if(angle>1.8&&this.motion){
            const d=clamp(.3+Math.max(Math.hypot(a,el),Math.hypot(b,lookY))/65,.31,3.68);
            this.align={az:a,el,lookX:b,lookY,t:0,d};
        }
    }
    fly(n,options={}){
        if(this.leg&&this.goal===n&&!this.want.trace&&!this.solar&&!this.turn&&!Object.keys(options).length)return;
        this.solar=false;
        const {az=0,el=0}=options;
        this.turn=(az||el)?{az,el,time:0}:null;
        Object.assign(this.want,{rise:0,gaze:0,follow:0,lookX:0,lookY:0,orbitRadius:1,focal:1,valley:0,leaves:0,trace:0},options,{az:0,el:0});
        this.realign();this.speed.set(0,0,0);this.elevated=false;
        this.goal=clamp(n,-1,10);
        const start=travel(this.level),end=travel(this.goal),span=Math.abs(end-start);
        this.leg=span>.00001?{start,end,t:0,d:this.motion?.919+span*.844:.32}:null;
        this.v=0;
        if(!this.leg)this.level=this.goal;
    }
    scrub(n){
        this.solar=false;this.leg=null;this.turn=null;this.realign();this.speed.set(0,0,0);this.elevated=false;
        this.goal=clamp(n,-1,10);
        this.want.rise=this.want.gaze=this.want.follow=this.want.leaves=this.want.trace=0;
        this.want.orbitRadius=this.want.focal=1;
        this.want.az=this.want.el=this.want.lookX=this.want.lookY=0;
    }
    wheel(delta,local=false){
        if(local||this.solar){
            const prop=this.level>=7&&!this.solar&&!this.want.rise?'orbitRadius':'focal';
            this.want[prop]=clamp(this.want[prop]*Math.exp(delta*.0019),prop==='focal'?.33:.50,2.32);
            return;
        }
        const s=this.leg?this.level:this.goal;
        const gain=s<1.2?.00176:s>7.9?.00185:.00314;
        this.scrub(s+clamp(delta,-230,230)*gain);
    }
    stop(){
        if(this.leg||this.goal!==this.level){this.leg=null;this.goal=this.level;this.v=0;if(this.level!==0)this.want.leaves=0;}
    }
    rotate(x,y,size){
        if(this.solar||this.want.trace||this.now.trace)return;
        if(this.turn||this.align){
            this.turn=null;this.align=null;
            for(const k of ['az','el','lookX','lookY'])this.want[k]=this.now[k];
        }
        if(this.want.leaves){
            this.want.lookX+=x*54*this.now.focal/size;
            this.want.lookY=clamp(this.want.lookY+y*54*this.now.focal/size,-87,86);return;
        }
        if(this.want.rise){
            this.want.lookX+=x*9.25*this.now.focal/size;
            this.want.lookY=clamp(this.want.lookY+y*9.25*this.now.focal/size,-98,78);return;
        }
        const a=this.walking;
        const scale=68*this.now.focal/size;
        if(a){
            a.yaw+=x*scale;a.pitch=clamp(a.pitch+y*scale,-88,88);
        }else if(this.level>=7){
            this.want.az-=x*164/size;
            this.want.el=clamp(this.want.el-y*153/size,-128,165);
        }else{
            this.want.lookX+=x*scale;this.want.lookY=clamp(this.want.lookY+y*scale,-138,138);
        }
    }
    stride(dt){
        const w=this.walking,K=k=>+this.keys.has(k);
        if(!w)return;
        const fast=K('ShiftLeft')||K('ShiftRight');
        const right=K('KeyD')-K('KeyA')+this.pad.x;
        const back=K('KeyS')-K('KeyW')+this.pad.z;
        const r=(fast?3.35:1.86)/Math.max(1,Math.hypot(right,back));
        const phi=w.yaw*DEG;
        const dx=(right*Math.cos(phi)+back*Math.sin(phi))*r;
        const dz=(-right*Math.sin(phi)+back*Math.cos(phi))*r;
        const speed=this.speed;
        speed.x=approach(speed.x,dx,dt*12);speed.z=approach(speed.z,dz,dt*12);
        if(speed.lengthSq()<.000001&&this.feet===null)return;
        if(this.feet===null||this.level!==this.feetStation){
            this.feetStation=this.level;
            this.feet=w.feet??(this.level===1?roof:.164);
        }
        if(speed.lengthSq()>.000001){
            w.feet=this.feet=step(w,speed.x*dt,speed.z*dt,this.feet);
            this.elevated=true;
        }
        if(this.elevated)w.y=approach(w.y,this.feet+1.51,dt*14);
        // A walk to the uppermost landing hands control to the roof camera.
        if(this.level===0&&this.feet>=roof-.01&&w.z>=steps.start){
            this.roofwalk={...w};this.walk=home();this.level=this.goal=1;
        }else if(this.level===1&&this.feet<=.18&&w.z>=steps.start){
            this.walk={...w};this.roofwalk=toRoof();this.level=this.goal=0;
        }
    }
    update(dt,sim,aspect,clock=4){
        const trace=this.want.trace&&this.level===-1&&!this.leg&&!this.now.gaze;
        const fromLeaf=!trace&&this.now.trace>0;
        if(trace||fromLeaf){
            const duration=this.motion?(trace?7.14:6.32):.29;
            this.now.trace=clamp(this.now.trace+(trace?dt:-dt)/duration);
        }
        const leaves=this.want.leaves&&this.level===0&&!this.leg&&this.now.gaze<.001;
        const fromTree=!leaves&&this.now.leaves>0;
        if(leaves||fromTree){
            const w=this.walk;
            const d=Math.hypot(w.x-clearing.x,w.y-clearing.y,w.z-clearing.z);
            const duration=this.motion?clamp(1.35+d*.337,1.86,6.1):.28;
            this.now.leaves=clamp(this.now.leaves+dt/duration*(leaves?1:-1.25));
        }
        const landing=this.want.rise&&this.level===9&&!this.leg;
        const remaining=this.motion?dt/4.32:dt*3.7;
        const takingOff=!landing&&this.now.rise>0;
        this.now.rise=clamp(this.now.rise+(landing?remaining:-remaining*(this.leg?1.05:1.24)));
        const returning=this.level>=7&&this.goal<7;
        const offset=Math.max(Math.abs(this.now.az),Math.abs(this.now.el),200*Math.abs(1-this.now.orbitRadius),100*this.now.follow);
        const liningUp=this.leg&&this.align&&this.align.d>1.3&&this.level>=7&&this.align.t<.72;
        if(fromLeaf||fromTree||takingOff||liningUp||(!this.solar&&this.now.gaze>.49)||(returning&&this.level<7.09&&offset>.135)){
            // Finish the camera move at this scale first.
        }else if(this.leg){
            const f=this.leg;
            if(this.motion&&!f.clock)meter(f,this,sim,aspect);
            f.t=Math.min(1,f.t+dt/f.d);
            const u=f.clock?f.clock(f.t):f.t;
            this.level=coordinate(mix(f.start,f.end,smooth(0,1,u)));
            if(f.t===1){this.level=this.goal;this.leg=null}
        }else if(this.level!==this.goal){
            // Integrate the spring in travel units. Cap a rapid wheel or
            // pinch at close approach to keep the Moon in view.
            const x=travel(this.level),target=travel(this.goal);
            const k=11,delta=x-target,rate=this.v+k*delta;
            const next=target+(delta+rate*dt)*Math.exp(-k*dt);
            this.v=clamp((this.v-rate*k*dt)*Math.exp(-k*dt),-2.69,2.69);
            let advance=clamp(next-x,-2.69*dt,2.69*dt);
            if(dt>0&&Math.abs(advance)>1.e-5){
                // A short section can include a long pan after walking or
                // rolling the camera. Bound it in angle as well as metres.
                // Look up to 50 ms ahead to ease into a bend.
                const opt={walk:this.walk,roofwalk:this.roofwalk,aspect,actual:this.now.actual};
                const here=station(sim,this.level,opt).q;
                const angle=a=>here.angleTo(station(sim,coordinate(x+a),opt).q)/DEG;
                const budget=dt*138;
                const lead=Math.max(1,Math.min(.05/dt,Math.abs(delta/advance)));
                const rate=Math.max(angle(advance),angle(advance*lead)/lead)/budget;
                advance/=Math.pow(1.+rate**4,.25);
                if(rate>.8){
                    if(angle(advance)>budget){
                        let lo=0,hi=1;
                        for(let i=0;i<7;i++){
                            const t=.5*(lo+hi);
                            if(angle(advance*t)<=budget)lo=t;
                            else hi=t;
                        }
                        advance*=lo;
                    }
                    this.v=clamp(this.v,-Math.abs(advance)/dt,Math.abs(advance)/dt);
                }
            }
            this.level=coordinate(x+advance);
            if(Math.abs(this.v)<.002&&Math.abs(this.level-this.goal)<.00025){
                this.level=this.goal;this.v=0;
            }
        }
        // A single large wheel impulse must not skip across the point where
        // an orbit changes into a local camera, even on a slow frame.
        if(returning&&this.level<7&&offset>.135){
            this.level=7;this.v=0;
            if(this.leg)this.leg.t=Math.max(0,this.leg.t-dt/this.leg.d);
        }
        this.stride(dt);
        this.want.gaze=this.solar&&Math.abs(this.level-1.)<.062?1:0;
        if(this.turn&&this.idle&&!this.align){
            const turn=this.turn;
            turn.time=clamp(turn.time+dt*(this.motion?.337:3));
            this.want.az=turn.az*smooth(0,1,turn.time);
            this.want.el=turn.el*smooth(0,1,turn.time);
            if(turn.time>=1)this.turn=null;
        }
        for(const p of Object.keys(startValues)){
            if(p==='rise'||p==='leaves'||p==='trace')continue;
            // station() already eases the sky rotation and focal pull.
            // An exponential driver here used to spend almost all its
            // time settling after the important part of the tilt.
            if(p==='follow'&&this.motion){
                const target=this.level<7?0:this.want.follow;
                const delta=target-this.now.follow;
                if(delta){
                    const v=Math.min(1.28,.096+3.44*Math.sqrt(Math.min(this.now.follow,1-this.now.follow)));
                    this.now.follow+=clamp(delta,-v*dt,v*dt);
                }
                continue;
            }
            if(p==='gaze'){
                const step=dt/(this.motion?(this.want.gaze?2.6:2.14):.27);
                this.now.gaze+=clamp(this.want.gaze-this.now.gaze,-step,step);
                continue;
            }
            const k=p==='valley'?3.85:p==='actual'?3.1:p==='rays'||p==='follow'?5:10;
            const target=p==='follow'&&this.level<7?0:this.want[p];
            this.now[p]=approach(this.now[p],target,dt*(this.motion?k:22));
        }
        if(this.align){
            const a=this.align;
            a.t=clamp(a.t+dt/a.d);
            for(const k of ['az','el','lookX','lookY'])this.now[k]=a[k]*(1.-smooth(0,1,a.t));
            if(a.t===1)this.align=null;
        }
        const o={...this.now,clock,aspect,walk:this.walk,roofwalk:this.roofwalk};
        const pose=station(sim,this.level,o);
        pose.rays=this.now.rays*smooth(6.83,7.31,this.level);
        return pose;
    }
}
