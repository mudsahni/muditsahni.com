/**
 * Leave a paused photograph and enter the corresponding live world.
 * Both use the centre of a 24 fps shutter interval, even at a cut. Keep
 * the bodies in the simulator, never derive a position from movie pixels.
 */
import {DEG,R,clamp,mix,smooth,ease} from './astronomy.js';
import {getEuler,blend,sample,station,adapt} from './director.js';
import {film,cuts,flight} from './film.js';
import {look} from './world.js';
import {kiteCentre} from './peepal.js';
import {anchor,blades,displaced,secondGap,printAt} from './sunpath.js';

export function readFrame(text){
    if(!/^\d{1,4}$/.test(text||''))return null;
    const i=Number(text);
    return i>=0&&i<2016?i:null;
}
function walk(p,aspect,min=39){
    const {x,y,z}=p.pos;
    const e=getEuler(p.q);
    const fov=clamp(p.fov,min,74);
    return {x,y,z,yaw:e.y/DEG,pitch:e.x/DEG,fov:fov*54/adapt(54,aspect,0)};
}
function magnification(p){
    if(p.mag!=null)return p.mag;
    const {x,y,z}=p.pos;
    const height=Math.hypot(x,y+R*1000,z)*.001-R;
    return 1+4.3*smooth(.8,50,p.fov)*(1.-smooth(.2,165,height));
}
function set(n,k,params={}){
    n.level=n.goal=k;
    Object.assign(n.want,params);Object.assign(n.now,params);
}
// An embedded 16:9 film and a phone often have very different frames.
// Start with identical rays in the shared rectangle. Then open the gate,
// changing the field of view and bank in 3D as more sky becomes visible.
function openFrame(t,n,pose,aspect,held){
    if(!held||!n.motion)return null;
    const filmAspect=16/9,base=film(t).pose;
    const ratio=filmAspect/aspect;
    const angle=base.q.angleTo(pose.q)/DEG;
    const move=clamp(1.05+.32*Math.abs(Math.log(ratio))+.0175*angle,.8,3.08);
    const x=Math.min(ratio,1),y=Math.min(1./ratio,1);
    let age=0,released=false;
    return {
        x,y,live:true,
        release(){released=true},
        view(p,dt){
            age+=dt*(released?1.+move*1.44:1.);
            const a=smooth(.51,.51+move,age);
            if(a>=1){this.live=false;this.x=this.y=1;return p}
            this.x=Math.pow(x,1.-a);
            this.y=Math.pow(y,1.-a);
            const f=blend(base,p,a);
            const half=(v)=>Math.tan(v*DEG*.5);
            const d=half(base.fov)*Math.pow(half(p.fov)/half(base.fov),a);
            f.fov=2.*Math.atan(d/this.y)/DEG;
            f.mag=mix(magnification(base),magnification(p),a);
            f.fade=mix(base.fade??1,p.fade??1,a);
            // The camera stays with the wind-driven aperture.
            if(base.optic&&p.optic)f.pos.copy(p.pos);
            return {...p,...f};
        }
    };
}
export function enterMoment(n,frame,aspect,held=false){
    const t=(frame+.5)/24;
    const {sim,shot,pose}=film(t,aspect);
    const x=(t-cuts[shot])/(cuts[shot+1]-cuts[shot]);
    const k=mix(x,ease(x),.377);
    n.reset();
    // Crane and macro shots settle onto a walkable mark or an optical
    // station. The two flights use the very same rail as free navigation.
    let local=true;
    if(shot===0||shot===18){
        set(n,-1);
    }else if(shot===1){
        n.walk=walk(look([-1.803,1.68,1.774],[-.31,3.15,1.52],48),aspect);
    }else if(shot===2){
        n.walk=walk(pose,aspect);
    }else if(shot===3){
        n.walk=walk(look([3.55,1.44,.15],[2.77,.353,.193],46),aspect);
    }else if(shot===4){
        n.walk=walk(look([.803,1.624,2.78],kiteCentre,53),aspect);
    }else if(shot===5||shot===17){
        n.walk=walk(pose,aspect);
    }else if(shot===6){
        set(n,-.748);
    }else if(shot===7){
        set(n,-1,{trace:1});local=false;
    }else if(shot===8){
        set(n,1);
        n.roofwalk=walk(pose,aspect);
        n.roofwalk.z=Math.max(7.095,n.roofwalk.z);
    }else if(shot>=9&&shot<=11){
        set(n,1,{gaze:1});n.solar=true;local=false;
    }else if(shot===12){
        const [level,az,el,d]=sample(flight,t);
        if(t<41.32)set(n,0,{leaves:1});
        else{
            set(n,level,{az,el,orbitRadius:1.-d});
            if(level<7){
                const base=station(sim,level,{...n.now,walk:n.walk,aspect});
                const q=getEuler(base.q.clone().invert().multiply(pose.q));
                set(n,level,{lookX:q.y/DEG,lookY:q.x/DEG,focal:pose.fov/base.fov});
            }
        }
        local=t<41.32;
    }else if(shot===13){set(n,9,{rise:1});local=false}
    else if(shot===14||shot===16){set(n,pose.flight);local=false}
    else if(shot===15){
        set(n,10,{az:mix(60.7,76.91,k),el:mix(17.75,20.3,k)});local=false;
    }
    const target=n.update(0,sim,aspect,t);
    const offset=target.q.clone().invert().multiply(pose.q);
    const zoom=pose.fov/target.fov;
    const opening=n.level;
    const roll=pose.q.angleTo(target.q)/DEG;
    const length=local&&n.motion?clamp(.81+target.pos.distanceTo(pose.pos)*.41+roll*.006,1.26,2.87):0;
    const delta=pose.pos.clone().sub(target.pos);
    const settle=shot===13?4.2:1.76;
    let elapsed=0,live=true,releasing=false,zoomMix=1,hold=0;
    const gate=openFrame(t,n,pose,aspect,held);
    return {shot,sim,t,birds:pose.birdTime,gate,
        release(){releasing=true},
        follow(p,s,dt){
            const g=this.gate;
            if(g?.live)hold+=dt;
            const view=this.track(p,s,dt);
            return g?.live?g.view(view,dt):view;
        },
        // Corrections in orbital space are residuals relative to the live
        // rail. Never interpolate across two positions of a moving body.
        track(p,s,dt){
            if(!live)return p;
            elapsed+=dt;
            // Hold the starting composition through the page crossfade.
            const age=Math.max(0,elapsed-Math.max(.73,hold));
            if(shot>=9&&shot<=11){
                if(releasing)zoomMix=clamp(zoomMix-dt/(n.motion?.91:.23));
                const w=smooth(.46,1,n.now.gaze)*(1.-smooth(.0,.58,n.now.valley))*smooth(0.,1.,zoomMix);
                p.pos.addScaledVector(delta,w);
                p.q.slerp(p.q.clone().multiply(offset),w);
                p.fov=clamp(p.fov*Math.pow(zoom,w),.076,98.);
                p.exposure=mix(p.exposure??1,pose.exposure??1,w);
                if(!w)live=false;
                return p;
            }
            if(shot===7){
                const w=smooth(.72,1,n.now.trace);
                const centre=displaced(blades[0],t+elapsed,.32+.73*s.sky);
                p.pos.lerp(centre.addScaledVector(s.dir,-mix(.112,.052,k)),w);
                p.q.slerp(p.q.clone().multiply(offset),w);
                p.fov*=Math.pow(zoom,w);
                p.exposure=mix(p.exposure??1,pose.exposure??1,w);
                if(!w)live=false;
                return p;
            }
            if(!local){
                const w=n.motion?(1.-smooth(.11,settle,age))*(1.-smooth(.06,.49,Math.abs(n.level-opening))):0;
                if(!w){live=false;return p}
                p.pos.addScaledVector(delta,w);
                p.q.slerp(p.q.clone().multiply(offset),w);
                p.fov*=Math.pow(zoom,w);
                if(pose.mag!=null)p.mag=mix(magnification(p),pose.mag,w);
                p.exposure=mix(p.exposure??1,pose.exposure??1,w);
                return p;
            }
            if(shot===18){
                // The second leaf, just above the slab in the last shot.
                // Return to the first one when the clock is rewound.
                const w=smooth(-.68,-1,n.level)*(1.-smooth(0,.32,n.now.trace))*smooth(3620,4380,s.t);
                if(w)p.pos.addScaledVector(printAt(secondGap,s.dir).sub(anchor(s)),w);
                if(n.level>=-.68||n.now.trace>=.32||s.t<3620)live=false;
            }
            const initial=local&&age<length&&Math.abs(n.level-opening)<.57;
            if(!initial){
                if(shot!==18)live=false;
                return p;
            }
            let u=smooth(.08,length,age);
            u=Math.max(u,smooth(.025,.56,Math.abs(n.level-opening)),smooth(.0,.25,n.now.trace));
            u=Math.max(u,smooth(.0,120.,Math.abs(s.t-sim.t)));
            // Shift focus with the real-time lens as we leave the picture.
            const q=blend(pose,p,u);
            return {...p,...q,mag:mix(magnification(pose),magnification(p),u),
                rack:(pose.rack??0)*(1.-u),conjugate:pose.conjugate};
        }
    };
}
