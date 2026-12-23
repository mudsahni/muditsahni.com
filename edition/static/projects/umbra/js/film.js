/**
 * A circular study for light, stone, strings and the sound of wings.
 * The guided journey and the film are two performances of this same edit.
 * Knots for time are deliberately independent of the camera. Every image,
 * even the telescope inserts, goes through the observatory's public solver.
 */
import {solve,V,clamp,mix,smooth,ease,DEG} from './astronomy.js';
import {sample,station,facing,orientale} from './director.js';
import {look,skyPose,quat} from './world.js';
import {hero,anchor,displaced,blades} from './sunpath.js';
import {kiteCentre} from './peepal.js';
import {waterLevel} from './architecture.js';

export const duration=84;
export const cuts=[0,3.625,5.875,8.25,11.875,15.125,19.75,22.625,24.625,
    27.375,29.5,31.375,38.875,58.875,62.125,64.5,68.875,76.375,79.375,84];
export function shotAt(t){
    for(let i=1;i<cuts.length;i++)if(t<cuts[i])return i-1;
    return cuts.length-2;
}
const timeCurve=[
    [0,-1660],[3.625,-1649],[5.875,-1640],[8.25,-1570],[11.875,-1490],
    [15.125,-1380],[18.45,-1151],[19.75,-973],[22.625,-647],
    [24.625,-320],[26.45,-239],[27.375,-203],[28.25,-176],[29.5,-158.39],
    [29.88,-157.18],[30.474,-155.69],[30.94,-154.554],[31.375,-149.6],[34,-119],[38.875,-73],[42,-39],
    [48,-6],[52,30],[54,122],[55.6,386],[58.875,1324],
    [62.125,1641],[64.5,1786],[69.375,1930],[72,2200],[75.75,3100],
    [79.375,4500],[82.35,4729],[84,4731]
];
// At about 48 s the lens follows the shaft of shadow through monsoon clouds.
// Hold the horizon in frame as the Earth's radius first becomes legible.
export const flight=[
    [38.875,.196,0,0,0],[40.75,.234,0,0,0],[42.375,.409,0,0,0],
    [43.5,.973,0,0,0],[44.625,1.508,0,0,0],[46.1,2.777,0,0,0],
    [47.73,3.971,0,0,0],[49.53,4.951,0,0,0],[51.37,5.994,0,0,0],
    [52.86,6.565,0,0,0],[54.9,7.,0,0,0],[56.5,7.017,1.7,1.32,.077],
    [58.875,7.191,9.76,3.2,.186]
];
const descent=[
    [68.875,7.092],[69.615,6.907],[70.59,6.431],[71.531,5.512],
    [72.47,4.305],[72.691,4.037],[72.93,3.953],[73.188,3.836],
    [73.84,3.042],[74.611,1.983],[75.52,1.071],[76.375,.559]
];
function dolly(a,b,u,fov,focus=0,stop=0,exp=1){
    const offset=(p,q)=>V(...p).lerp(V(...q),u);
    const pos=offset(a[0],b[0]),at=offset(a[1],b[1]);
    const F=Array.isArray(fov)?mix(...fov,u):fov;
    return look(pos,at,F,{focus:focus||pos.distanceTo(at),stop,exposure:exp});
}
function sun(s,fov,x=0,y=0,exposure=1,roll=0){
    const p=skyPose(s,fov,1);
    p.q.multiply(facing(x,y,roll));
    p.exposure=exposure;return p;
}
function pocket(s,k,narrow,closing=false){
    // A second small opening projects the restored Sun onto the precise
    // point of stone that opened the film. The cut always uses the same lens.
    const p=closing?hero:anchor(s);
    const v=mix(.0,.995,k);
    const delta=V(mix(.012,-.025,v),mix(.139,.207,v),mix(.09,.153,v));
    if(!closing)delta.multiplyScalar(.81);
    const goal=p.clone().add(V(-(.006+.006*v)*(1.-narrow),0,-.001));
    return look(p.clone().add(delta),goal,30.2,{focus:delta.length(),stop:.022,exposure:.89});
}
function take(s,t,i,x,k,narrow,aspect){
    switch(i){
    case 0:return pocket(s,k*.82,narrow);
    case 1:{
        const p=dolly([[-.627,3.226,1.588],[-.268,3.158,1.487]],
                     [[-.708,3.272,1.487],[-.308,3.193,1.452]],k,[34,30],0,.015,1.18);
        p.q.multiply(facing((1.12+2.62*(1.-k)**2)*narrow,0));
        return p;
    }
    case 2:{
        const lift=smooth(6.86,7.65,t);
        const a=dolly([[4.142,1.017,.112],[3.194,.553,-.79]],
                      [[4.021,1.256,.824],[2.631,.889,-.429]],.84*k+.16*lift,[27,35],0,.0087);
        // Pan from the pigeon to the brass top as the bird rises.
        a.q.multiply(facing(8.44*smooth(6.62,7.94,t)*narrow,11.*lift,0));
        return a;
    }
    case 3:{
        const p=dolly([[1.766,1.38,.238],[1.481,.353,.262]],
                     [[1.467,1.491,.048],[1.313,.353,.141]],k,[24,22],0,.009,.95);
        // A reflected subject is optically farther away than the surface.
        // Pull in dioptres, from a petal on the water to the inverted kite.
        const image=kiteCentre.clone();image.y=2.*waterLevel-image.y;
        const imageDistance=image.sub(p.pos).dot(V(0,0,-1).applyQuaternion(p.q));
        p.rack=smooth(9.21,10.886,t);
        p.conjugate=1./mix(1./p.focus,1./imageDistance,p.rack);
        return p;
    }
    case 4:{
        const p=dolly([[.183,3.143,2.034],[.56,3.755,.481]],
                     [[.878,3.531,2.202],[.759,3.867,.421]],k,[42,39],0,.009,1.05);
        p.q.multiply(facing(mix(-4.1,.63,k)*narrow,0));
        return p;
    }
    case 5:
        return dolly([[.021,1.214,6.996],[-.26,1.836,-.577]],
                     [[1.395,1.716,5.782],[-.557,2.336,-.154]],k,[54,57],0,.0018,1.13);
    case 6:{
        // The camera finds a fan of crescents under the east branch.
        const p=anchor(s).add(V(.183,0,-.799));
        const pos=p.clone().add(V(mix(.332,.176,k),mix(1.29,.694,k),mix(1.5,.68,k)));
        const aim=p.clone().add(V(-.059,0.,-.074));
        return look(pos,aim,mix(43,35,k),{stop:.008,focus:pos.distanceTo(p),exposure:1.12});
    }
    case 7:{
        // A match cut from the scattered crescents to their source.
        // Only six centimetres of dolly at the far end of the ray.
        const p=sun(s,mix(1.743,.951,k),-.013,.054,1.16,-5.8);
        const distance=mix(.112,.052,k);
        p.pos=displaced(blades[0],t,.32+.73*s.sky).addScaledVector(s.dir,-distance);
        return p;
    }
    case 8:
        return dolly([[4.47,8.941,6.656],[.4,7.11,-1.058]],
                     [[3.87,9.891,6.95],[.25,9.536,-2.084]],k,[49,41],0,0,1.27);
    case 9:return sun(s,mix(1.18,.984,k),.016,.047,1.08,0);
    case 10:return sun(s,mix(.245,.205,k),mix(.039,.028,k),.247,.902,-2.5);
    case 11:{
        const aperture=ease(clamp(x*.91+.069));
        return sun(s,mix(.963,2.268,aperture),.009*(1.-aperture),.018*(1.-aperture),mix(.964,1.16,k));
    }
    case 12:{
        const [level,az,el,d]=sample(flight,t);
        const p=station(s,level,{az,el,aspect,orbitRadius:1.-d});
        const canopy=V(mix(3.53,3.69,smooth(38.875,40.3,t)),mix(1.85,2.52,smooth(38.875,40.8,t)),4.14);
        p.pos.lerp(canopy,1.-smooth(40.07,42.45,t));
        const centre=quat(p.pos,p.pos.clone().add(s.dir));
        const release=ease(clamp((t-39.8)/2.69));
        p.q.slerp(centre,1.-release);
        p.fov=mix(49.1+1.8*narrow,p.fov,smooth(39.8,42.49,t));
        // A look across the terrace at the distant sunset.
        const horizon=smooth(42.53,43.95,t)*(1.-smooth(44.18,45.88,t));
        const sky=facing(23.4,-4.11,0.);
        p.q.slerp(sky,horizon*.986);
        p.fov=mix(p.fov,41.4+10.56*narrow,horizon);
        p.exposure=1.+.34*horizon;
        p.exposure*=1.1+.22*(1-smooth(46,49,t));
        // Let the eye open a little at the densest part of the shadow
        // before the atmosphere rolls over into sunlit terrain.
        p.exposure*=1.+.43*smooth(45.4,47.13,t)*(1.-smooth(48.41,50.18,t));
        p.mag=mix(7.44,1.,smooth(41,50,t));
        return p;
    }
    case 13:
        return orientale(s,{lon:mix(-105.792,-105.34,k),lat:mix(-8.83,-8.93,k),
            h:mix(74.23,82.54,k),fov:mix(4.23,5.25,k),
            bank:mix(-3.41,-2.53,k),pitch:mix(-.736,-.811,k),yaw:mix(.318,.51,k)*(1.-.91*narrow)});
    case 14:{
        const level=mix(8.348,8.554,ease(.071+x*.884));
        const p=station(s,level,{aspect});p.exposure=.9;
        return p;
    }
    case 15:{
        const p=station(s,10,{az:mix(60.7,76.91,k),el:mix(17.75,20.3,k),aspect});
        p.exposure=1.34;return p;
    }
    case 16:{
        const [level]=sample(descent,t);
        const p=station(s,level,{aspect});
        p.exposure=1.029-.126*smooth(2.1,1.39,level)*smooth(.705,1.074,level);return p;
    }
    case 17:{
        return dolly([[2.641,2.02,5.175],[-1.031,1.585,-.85]],
                     [[.49,1.084,4.377],[-.423,.59,.329]],k,[53,59],0,.002,1.02);
    }
    case 18:return pocket(s,1.-k,narrow,true);
    }
}
export function film(t,aspect=16/9){
    t=clamp(t,0,duration);
    const i=shotAt(t),x=(t-cuts[i])/(cuts[i+1]-cuts[i]);
    const narrow=smooth(1.41,.53,aspect);
    // Smooth shoulders with some carry through the cuts.
    const k=mix(x,ease(x),.377);
    const [time]=sample(timeCurve,t);
    const sim=solve(time);
    const pose=take(sim,t,i,x,k,narrow,aspect);
    if(i!==12&&i!==14&&i!==15&&i!==16){
        // The afternoon Sun projects an elongated ellipse at this camera
        // angle. Keep the whole return of the light inside a phone frame.
        const last=mix(1.98,2.36,smooth(79.68,83.06,t));
        const widen=[1.43,1.687,1.56,1.19,1.86,1.38,1.16,mix(1.796,1.42,k),1.36,1.49,1.25,1.5,1,1.18,1,1,1,1.39,last];
        const tall=clamp(.452/aspect,1.,1.315);
        pose.fov=2*Math.atan(Math.tan(pose.fov*.5*DEG)*mix(1,widen[i]*tall,narrow))/DEG;
    }
    pose.grain=.0265;
    pose.fade=smooth(.0,.84,t)*(1.-smooth(82.47,83.923,t));
    pose.birdTime=t<23?t:t<48?23:t;
    return {sim,pose,shot:i};
}
