/** Camera rail. Each entry is a control point, not a level switch.
 * Horizontal distances are parametrised by the logarithm of eye height. */
import * as T from './three.module.min.js';
import {V,PI,TAU,S,DEG,R,RM,displayMoon,solve,east,north,clamp,mix,smooth,ease} from './astronomy.js';
import {orbitPose,look,quat,eyeFromEci} from './world.js';
import {anchor,blades,displaced} from './sunpath.js';
import {pickup} from './passages.js';
import {X,Z,roof,deck,steps,stairElevation} from './architecture.js';

export const labels=[
    [-1,'Under the peepal'],[0,'The courtyard'],[1,'The terrace'],[2,'Old Delhi'],
    [4.25,'The Yamuna'],[5,'The stratosphere'],[6,'Low Earth orbit'],[7,'The shadow'],
    [8,'In the umbra'],[8.55,'Beyond the Moon'],[9,'The lunar limb'],[10,'Earth & Moon']
];
export const home=()=>({x:.038,y:1.398,z:6.917,pitch:3.36,yaw:1.71,fov:54.8});
export const getEuler=q=>new T.Euler().setFromQuaternion(q,'YXZ');
export const facing=(yaw,pitch,roll=0)=>new T.Quaternion().setFromEuler(new T.Euler(pitch*DEG,yaw*DEG,roll*DEG,'YXZ'));
const poseOf=(p,fov,yaw,pitch,roll=0)=>({pos:p,q:facing(yaw,pitch,roll),fov});
const clampRange=(x,a,b)=>clamp(x,Math.min(a,b),Math.max(a,b));
function slope(x,y,a,b){
    const dx=x/a,dy=y/b;
    if(dx*dy<=0)return 0;
    return 3*(a+b)/((a+2*b)/dx+(2*a+b)/dy);
}
// Shape-preserving piecewise cubic interpolation, even on nonuniform knots.
export function sample(seq,t){
    let i=0;while(i<seq.length-2&&t>seq[i+1][0])i++;
    const [p,a,b,q]=[seq[i-1],seq[i],seq[i+1],seq[i+2]];
    const h=b[0]-a[0],f=clamp((t-a[0])/h),w=f*f*(3.-2.*f);
    const y=[];
    for(let k=1;k<a.length;k++){
        const m=p?slope(a[k]-p[k],b[k]-a[k],a[0]-p[0],h):0;
        const n=q?slope(b[k]-a[k],q[k]-b[k],h,q[0]-b[0]):0;
        y.push(mix(a[k],b[k],w)+h*f*(1-f)*((1-f)*m-f*n));
    }
    return y;
}
const ground=[
    // station, elevation, right, towards entrance, yaw, pitch, vertical field
    [0,1.398,.038,6.917,1.71,3.36,54.8],
    [.19,2.02,.987,5.57,10.21,6.74,58],
    [.39,3.68,2.781,4.03,29,2.17,60.],
    [.58,5.79,3.95,3.83,43.2,-12.,64.],
    [.78,8.84,4.52,5.55,38.,-24.,64.3],
    [1,9.49,3.97,7.39,29.4,-22.9,63.],
    [1.24,12.81,4.53,9.53,23.,-26.,60.3],
    [1.49,18.7,5.85,13.48,20.,-36.2,56],
    [1.78,31.97,8.53,20.1,20.3,-49.4,55],
    [2,53,11.,29,20.83,-56.3,53.2],
    [2.44,145,16,68,13.1,-63.9,52.6],
    [3,612,11,184,3.1,-72.9,47],
    [3.56,2160,-257,587,-11.5,-74.,46],
    [4,6710,-1108,1750,-18.,-68.,48.],
    [4.52,20900,-5250,21500,-18.3,-45.,51.],
    [5,64600,-34400,120000,-14.,-28.9,56.],
    [5.53,216000,-145000,421000,-18.7,-23.5,58.],
    [6,690000,-439000,823000,-28.,-32.1,62.],
    [6.37,1970000,-1376000,2160000,-31.,-45.34,57.],
    [6.73,6760000,-1639000,2560000,-32.,-72.,47.],
    [7,17600000,0,0,-32.,-90.,39.2]
].map(([s,h,x,z,yaw,pitch,fov])=>[s,Math.log(h),x/h,z/h,yaw,pitch,fov]);

export function blend(a,b,k){
    const p=a.pos.clone().lerp(b.pos,k);
    return {pos:p,q:a.q.clone().slerp(b.q,k),fov:Math.exp(mix(Math.log(a.fov),Math.log(b.fov),k)),
        focus:mix(a.focus??3,b.focus??3,k),stop:mix(a.stop??0,b.stop??0,k),
        optic:mix(a.optic??0,b.optic??0,k),exposure:mix(a.exposure??1,b.exposure??1,k),
        scale:mix(a.scale??1,b.scale??1,k)};
}
function railPoint(t){
    const [lh,x,z]=sample(ground,t),h=Math.exp(lh);
    return V(h*x,h,h*z);
}
const gates=[railPoint(.436),railPoint(.807),railPoint(1.223)];
// Unwrap once against the middle heading of the arc. Choosing the
// shortest quaternion against a moving endpoint can reverse the pan by
// a half-turn while lifting away from a rear-facing walk position.
const fromWalk=(walk,centre,yaw,pitch,k)=>{
    const a=walk.yaw-360*Math.round((walk.yaw-centre)/360);
    return facing(mix(yaw,a,k),mix(pitch,walk.pitch,k));
};
const moved=(w,x,y,z)=>Math.abs(w.x-x)+Math.abs(w.z-z)+Math.abs(w.y-y)>.12;
export function nearPose(sim,level,o={}){
    const start=o.walk??home();
    const origin=poseOf(V(start.x,start.y,start.z),start.fov,start.yaw,start.pitch);
    if(level<=0){
        const k=-level,p=anchor(sim);
        const offset=V(.012,.162,.113).multiplyScalar(.805);
        const lens=look(p.clone().add(offset),p,30.2,{focus:offset.length(),stop:.0135});
        const closest=look(p.clone().add(V(.128,.613,.752)),p,38,{focus:.91,stop:.005});
        const study=look([0,1.04,4.23],[.178,0,1.33],48,{focus:3.14,stop:.002});
        if(k<=0)return origin;
        if(k<.51){
            const f=smooth(0,.51,k),p=blend(origin,study,f);
            if(moved(start,.038,1.398,6.917))p.pos=pickup(start,study.pos,f,'study');
            return p;
        }
        return k<.783?blend(study,closest,smooth(.51,.783,k)):blend(closest,lens,smooth(.783,1.,k));
    }
    const [lh,x,z,yaw,pitch,fov]=sample(ground,level),h=Math.exp(lh);
    const p=V(h*x,h,h*z);
    const pose=poseOf(p,fov,yaw,pitch);
    // The lens emerges from cumulus and finds the bend in the Yamuna.
    // Turn around its local axes so the bend remains in a portrait frame.
    if(level>3.76&&level<4.91){
        const bend=smooth(3.76,4.25,level)*(1.-smooth(4.25,4.91,level));
        pose.q.multiply(facing(-8.2*bend,-4.61*bend));
    }
    if(o.walk&&level<.51){
        const k=1.-smooth(.0,.51,level);
        const base=home();
        if(moved(start,base.x,base.y,base.z)){
            const run=clamp(level/.436);
            const at=pickup(start,gates[0],mix(run,smooth(0,1,run),.52),'lift');
            p.lerp(at,1.-smooth(.372,.501,level));
        }else p.addScaledVector(V(start.x-base.x,start.y-base.y,start.z-base.z),k);
        pose.q.copy(fromWalk(start,20.6,yaw,pitch,k));
        pose.fov+=k*(start.fov-base.fov);
    }
    if(o.roofwalk&&Math.abs(level-1)<.42){
        const a=o.roofwalk;
        const k=1.-smooth(.0,.42,Math.abs(level-1));
        if(moved(a,3.97,9.49,7.39)){
            const up=level>=1,delta=Math.abs(level-1.);
            const run=clamp(delta/(up?.223:.193));
            const at=pickup(a,gates[up?2:1],mix(run,smooth(0,1,run),.56),up?'sky':'terrace');
            p.lerp(at,1.-smooth(up?.17:.14,up?.281:.247,delta));
        }else p.addScaledVector(V(a.x-3.97,a.y-9.49,a.z-7.39),k);
        pose.q.copy(fromWalk(a,31.5,yaw,pitch,k));pose.fov=mix(pose.fov,a.fov,k);
    }
    return pose;
}
const centred=solve(0);
const transit=[
    [7,23971,39.2,0],
    [7.24,43900,27.43,.31],
    [7.53,97600,15.,.79],
    [7.795,203000,8.7,1],
    [8,306000,6.2,1],
    [8.18,350000,5.34,1],
    [8.334,382000,5.61,1],
    [8.55,406600,6.61,1]
];
const moonPath=[
    // Optical axis distance from Moon, transverse distance, latitude, focal stop, target mix.
    [8, -54600,0,0,6.20,0],
    [8.12,-21600,1290,126,5.51,0],
    [8.21,-5200,2770,1090,5.33,0],
    [8.278,5800,3080,1250,5.39,0],
    [8.39,30200,3780,1260,5.71,.18],
    [8.55,46000,4570,1030,6.61,.59],
    [8.69,35330,7110,700,9.41,.88],
    [8.84,10100,8650,-200,23.83,1],
    [9,1130,4190,-321,56.2,1],
    [9.145,-1320,3760,-618,50.,1],
    [9.31,-3610,6380,-1065,41.32,1],
    [9.54,-9980,14300,-1280,33.,1],
    [9.76,-18010,32240,342,39.2,1],
    [10,-23100,46700,1800,41.4,1]
];
// The lunar inset is a fixed place, tied to the same frame as the limb map.
// The local vertical is the camera up vector. Earth sits just over the relief.
export function orientale(s,{lon=-106,lat=-19,h=91,fov=15.2,bank=0,pitch=-2.61,yaw=0}={}){
    const front=s.M.clone().normalize().negate();
    const x=crossUp(front,V()),y=V().crossVectors(front,x).normalize();
    const radial=front.clone().multiplyScalar(Math.cos(lat*DEG)*Math.cos(lon*DEG));
    radial.addScaledVector(x,Math.cos(lat*DEG)*Math.sin(lon*DEG));
    radial.addScaledVector(y,Math.sin(lat*DEG));
    const camera=s.M.clone().addScaledVector(radial,RM+h);
    const p=orbitPose(s,camera,V(),radial,fov);
    p.q.multiply(facing(yaw,pitch,bank));p.flight=9;
    return p;
}
export function spacePose(s,t,opt={}){
    const {M,earth:E,cone}=s;
    const d=M.length(),scale=1.-.89*smooth(9.23,9.77,t)*(1-(opt.actual??0));
    const up=V(0,1,0);
    let eye,pivot,pose;
    if(t<=8){
        const [radius,fov,amount]=sample(transit,t);
        const r=radius+smooth(7.,8.,t)*(d-360600);
        const axis=M.clone().addScaledVector(cone.axis,d-r);
        const dir=E.Y.clone().lerp(axis.clone().normalize(),amount).normalize();
        eye=dir.multiplyScalar(mix(r,axis.length(),amount));
        if(opt.follow)eye.lerp(s.cone.centre.clone().normalize().multiplyScalar(eye.length()),opt.follow*(1.-smooth(7.14,7.55,t)));
        pivot=V();
        pose=orbitPose(s,eye,pivot,up,fov);
    }else{
        const [z,x,y,fov,k]=sample(moonPath,t);
        const rel=cone.axis.clone().multiplyScalar(-z).addScaledVector(east,x).addScaledVector(north,y);
        const target=displayMoon(M,scale);
        const lock=smooth(9.63,10.,t);
        target.lerp(displayMoon(centred.M,scale),lock);
        eye=target.clone().add(rel);
        const spanAdjust=(scale-.11)*smooth(9.65,10,t);
        eye.addScaledVector(east,spanAdjust*392000).addScaledVector(S,-spanAdjust*188000);
        const end=smooth(9.62,10.,t);
        pivot=target.clone().multiplyScalar(1.-.572*end);
        pose=orbitPose(s,eye,pivot,up,fov,scale);
        if(k<1.){
            const earth=orbitPose(s,eye,V(),up,fov,scale);
            pose.q.copy(earth.q).slerp(quat(pose.pos,eyeFromEci(s,pivot),up.clone().applyQuaternion(E.inverse)),k);
            pivot.multiplyScalar(smooth(.0,.83,k));
        }
    }
    const lambda=opt.az??0,phi=opt.el??0;
    let rotation=new T.Quaternion();
    if(lambda||phi){
        const tang=crossUp(eye,pivot);
        const v=new T.Quaternion().setFromAxisAngle(tang,phi*DEG);
        rotation.setFromAxisAngle(up,lambda*DEG).multiply(v);
    }
    const q=E.inverse.clone().multiply(rotation).multiply(E.Q);
    const focus=eyeFromEci(s,pivot);
    const floor=.78-.195*smooth(8.55,8.98,t)-.155*smooth(9.27,9.9,t);
    const gain=clamp(opt.orbitRadius??1,floor,3.);
    pose.pos.sub(focus).applyQuaternion(q).multiplyScalar(gain).add(focus);
    pose.q.premultiply(q);
    // Never let a dolly or an off-axis experiment pass through a body.
    const moon=eyeFromEci(s,displayMoon(M,scale)),earth=eyeFromEci(s,V());
    for(const [body,r] of [[moon,RM+48],[earth,R+120]]){
        const rel=pose.pos.clone().sub(body),d=rel.length()*.001;
        if(d<r)pose.pos.copy(body).addScaledVector(rel.normalize(),r*1000);
    }
    pose.pivot=focus;
    if(opt.rise>0&&Math.abs(t-9)<.12){
        const r=smooth(0,1,opt.rise)*(1.-smooth(.0,.12,Math.abs(t-9)));
        const crop=smooth(1.,.54,opt.aspect||1.78);
        const near=orientale(s,{lon:-105.38,lat:-8.89,h:80.2,fov:5.53,
            pitch:-.923,yaw:.676-.598*crop,bank:-3.21});
        // Track the approaching horizon, not a straight pan between targets.
        // At the same time bring the altimeter in exponentially so the last
        // kilometres do not rush by while the camera looks toward the Earth.
        const a=pose.pos.clone().sub(moon),b=near.pos.clone().sub(moon);
        const h=Math.exp(mix(Math.log(a.length()*.001-RM),Math.log(80.2),r));
        const up=a.normalize().lerp(b.normalize(),r).normalize();
        const pos=moon.clone().addScaledVector(up,(RM+h)*1000);
        const view=earth.clone().sub(pos).normalize();
        const horizon=-Math.acos(RM/(RM+h))/DEG;
        const theta=Math.asin(clamp(view.dot(up),-1,1))/DEG;
        const focus=blend(pose,near,r);focus.pos=pos;
        const f=smooth(.6,1,r);
        const pitch=mix(horizon-theta-(1-r)*14.7-2.35,-.923,f);
        const q=quat(pos,earth,up).multiply(facing((.676-.598*crop)*r,pitch,-3.21*r));
        focus.q.copy(pose.q).slerp(q,smooth(0,.81,r));return focus;
    }
    return pose;
}
function crossUp(eye,focus){
    return V().crossVectors(V(0,1,0),eye.clone().sub(focus)).normalize();
}
export function adapt(fov,aspect,level,rise=0){
    const a=smooth(1.39,.52,aspect);
    const main=smooth(9.57,10.,level);
    const double=smooth(8.03,8.47,level)*(1.-smooth(8.67,8.88,level));
    const extra=smooth(1.79,1.48,aspect)*.127+smooth(1.56,.48,aspect)*.79;
    let factor=1.+a*(.24+.13*smooth(1.56,2.34,level)+.241*smooth(-.71,-1.,level));
    factor=mix(factor,1.+extra,main);
    // Give both limbs breathing room in narrow screens, including at the
    // brief two-body composition just beyond the Moon.
    const portrait=smooth(.8,.427,aspect);
    const globe=smooth(6.71,6.978,level)*(1.-smooth(7.34,7.83,level));
    factor+=(.47*a+.205*portrait)*double+.46*portrait*globe;
    // The lateral crescent has the largest angular diameter a little
    // beyond the nominal Moon station. Fit that limb through a tall gate
    // without changing the path of the observer or the ground-level lens.
    const limb=smooth(8.89,9.07,level)*(1.-smooth(9.16,9.387,level));
    factor+=(.94*portrait+.096*smooth(.91,.643,aspect))*limb*(1.-rise);
    const vfov=Math.atan(Math.tan(.5*fov*DEG)*factor)*2/DEG;
    return vfov<92?vfov:92+5*Math.tanh((vfov-92)/5);
}
export const clearing=V(3.58,1.924,4.14);
// Run the path of a ray backwards, keeping the moving opening centred
// as the image grows from a speck of light to a miniature observatory.
// Use the actual subtended angle. The close view adds a virtual solar
// filter, not the magnification used in the wide architectural shots.
function followRay(p,s,o){
    const k=clamp(o.trace),turn=smooth(.063,.441,k);
    const narrow=smooth(1.17,.46,o.aspect||1.78);
    const a=displaced(blades[0],o.clock??4,.32+.73*s.sky);
    const range=(a.y-.73)/s.dir.y;
    const near=.092-.0204*(1.-smooth(0,.38,s.sky));
    const d=range*Math.pow(near/range,smooth(.292,.891,k));
    const along=a.clone().addScaledVector(s.dir,-d);
    // First draw straight back from the image so it cannot slide out
    // of the close lens. Lift the head about world vertical at the
    // fountain, keeping the architectural horizon level as it passes.
    const foot=anchor(s);
    p.pos.sub(foot).multiplyScalar(1.+2.18*smooth(0,.225,k)).add(foot);
    p.pos.lerp(along,smooth(.091,.38,k));
    const start=getEuler(p.q),finish=getEuler(quat(a,a.clone().add(s.dir)));
    const sweep=smooth(.081,.438,k);
    p.q.copy(facing(mix(start.y,finish.y,sweep)/DEG,mix(start.x,finish.x,turn)/DEG,1.54*Math.sin(turn*PI)));
    const focal=smooth(.57,.999,k);
    const macroFov=2.29+(2.72+.385*smooth(.49,.40,o.aspect??1.78))*narrow;
    const angle=mix(p.fov,55.+11.*narrow,smooth(.013,.202,k));
    p.fov=angle*Math.pow(macroFov/angle,focal);
    p.mag=mix(5.3,1.,smooth(.353,.699,k));
    p.optic=smooth(.614,.826,k);
    p.exposure=mix(1.,mix(.48,1.,1.-smooth(0,.38,s.sky)),turn);
    p.exposure*=1.+.67*p.optic;
    p.focus=mix(p.focus,d,turn);
    p.stop*=1.-smooth(.0,.151,k);
}
export function station(s,level,o={}){
    level=clamp(level,-1,10);
    const p=level<7?nearPose(s,level,o):spacePose(s,level,o);
    p.flight=level;
    if(o.aspect){
        p.fov=adapt(p.fov,o.aspect,level,o.rise);
        const narrow=smooth(1.58,.47,o.aspect);
        // Bank the system diagonally in portrait so neither disc needs cropping.
        // Spread the roll across the transit. The dolly slows at the limb,
        // so the second shoulder can be shorter in station space.
        const double=sample([[7.38,0.],[7.903,.303],[8.094,.412],[8.314,.82],
            [8.496,1.],[8.627,1.],[8.858,.464],[9.013,0.]],level)[0];
        const roll=narrow*(55.8*smooth(9.46,10.,level)+(67.7+31.6*smooth(1.11,.426,o.aspect))*double);
        if(roll>0)p.q.multiply(facing(0,0,roll));
    }
    if(o.trace&&level===-1)followRay(p,s,o);
    if(o.leaves&&level===0){
        // Direct the eye between two real branches. The solar vector
        // changes with the dial and the framing includes daylight Venus.
        const k=clamp(o.leaves),a=smooth(.03,.992,k);
        const tilt=quat(clearing,clearing.clone().add(s.dir));
        p.pos=pickup(o.walk??home(),clearing,mix(k,smooth(0,1,k),.90),'leaves');
        p.q.slerp(tilt,a);
        p.fov=mix(p.fov,48.9+7.13*smooth(1.,.38,o.aspect??1.78),a);
        const meter=1.265-.968*smooth(.013,.79,Math.sqrt(s.sky));
        p.exposure=mix(1.,meter,a);
        p.mag=mix(5.3,7.44,a);
    }
    if(o.focal)p.fov=clamp(p.fov*o.focal,.52,98.);
    if(o.lookX||o.lookY){
        p.q.multiply(facing(o.lookX||0,o.lookY||0));
    }
    if(o.gaze){
        const k=clamp(o.gaze);
        const dir=s.dir.clone();
        // A grazing-eclipse study frames the west-side valleys which
        // transmit the remaining light around a +110 km displacement.
        const edge=smooth(.25,.98,k)*smooth(0,1,o.valley||0);
        if(edge){
            dir.addScaledVector(s.right,-.962*s.rs*edge).addScaledVector(s.up,-.215*s.rs*edge);
        }
        const q=quat(p.pos,p.pos.clone().add(dir));
        p.q.slerp(q,smooth(0,.625,k));
        const wide=Math.max(1.47,.87/(o.aspect||16/9))*(1.+.125*(o.reserve||0));
        const tel=mix(wide,Math.max(.188,.111/(o.aspect||16/9)),edge);
        p.fov=Math.exp(mix(Math.log(p.fov),Math.log(tel*(o.focal||1)),smooth(.50,1.,k)));
        p.optic=smooth(.52,.93,k);
        p.stop=0;
    }
    return p;
}
