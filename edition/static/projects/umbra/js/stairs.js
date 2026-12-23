import {V,smooth,mix,clamp} from './astronomy.js';
import {home,blend,sample,facing,adapt,nearPose} from './director.js';
import {pickup} from './passages.js';
import {roof,deck,steps} from './architecture.js';

// A paced walking route under the arcade and up the two real flights.
// Each key gives X, Z, yaw and pitch. Each step shares the builder's rise.
const track=[
    [0,.038,6.917,1.71,3.36],
    [1.80,1.995,5.493,-77.,-3.],
    [3.36,4.718,5.26,-83.,-.9],
    [4.21,6.22,5.243,-64.53,-.43],
    [5.21,6.681,4.40,-5.,6.8],
    [6.,6.67,3.35,-.8,14.],
    [8.45,6.67,-.52,.33,20.],
    [10.24,6.67,-2.935,-13.,10.2],
    [11.17,7.046,-3.416,-97.,0.],
    [11.96,7.625,-3.09,-170.,11.3],
    [13.,7.621,-1.887,-179.4,15.],
    [15.41,7.621,1.425,-180.81,18.45],
    [17.14,7.65,3.737,-186.55,2.38],
    [18.08,7.55,5.01,-234.59,-6.22],
    [19.31,5.714,5.52,-295.8,-13.51],
    [20.81,4.27,7.273,-328.3,-21.],
    [21.68,3.97,7.39,-330.6,-22.9]
];
// Let the eye linger on the painted kite at the turn. Integrate two
// smoothstep speed ramps so both the turn and the stride keep their phase.
const glance=1.28;
export const climbDuration=21.68+glance;
function pace(t){
    const ramp=.62, linger=glance/.944-ramp, start=11.1+.5*glance-ramp-linger*.5;
    const a=t-start,b=a-ramp-linger;
    const integral=x=>x<0?0:x>ramp?x-.5*ramp:ramp*((x/ramp)**3)*(1-.5*x/ramp);
    return t-.944*(integral(a)-integral(b));
}
export function approachTime(w){
    const h=home(),d=Math.hypot(w.x-h.x,w.y-h.y,w.z-h.z);
    const q=facing(w.yaw,w.pitch).angleTo(facing(h.yaw,h.pitch));
    return d<.02&&q<.019?0:clamp(d*.28+q*.379,.6,5.2);
}
export function climb(t,s,start,aspect){
    if(t<0){
        const from=nearPose(s,0,{walk:start}),target=nearPose(s,0);
        const k=smooth(-approachTime(start),0,t);
        const p=blend(from,target,k);p.pos=pickup(start,target.pos,k,'door');
        p.fov=adapt(p.fov,aspect,0);
        return p;
    }
    t=pace(t);
    const [x,z,bearing,pitch]=sample(track,t);
    const f=smooth(0,1.2,t),end=smooth(17.7,climbDuration-glance,t);
    const weight=clamp((steps.start-z)/(steps.start-steps.end));
    const height=t<11?.164+weight*(deck-.164):roof-weight*(roof-deck);
    const walk=Math.sin(11.058*t)*.019*f*(1-end);
    const y=height+mix(1.45,1.6,end)+walk;
    const a={pos:V(x,y,z),q:facing(bearing,pitch,.16*Math.sin(t*5.529)*f*(1-end)),fov:adapt(mix(63,63,end),aspect,1)};
    if(t>=1.3)return a;
    const begin=nearPose(s,0);begin.fov=adapt(begin.fov,aspect,0);
    return blend(begin,a,smooth(0,1.3,t));
}
