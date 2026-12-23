/**
 * UMBRA • local eclipse laboratory
 * Earth-centred inertial kilometres and seconds from nominal centre. Y north,
 * +Z towards the Sun's meridian, +X east. The encounter is constructed, not
 * a prediction for a calendar date. Kept separate from display-space scaling.
 */
import {Vector3,Matrix4,Quaternion} from './three.module.min.js';
import {refine,clearance,sampleValleys} from './valleys.js';
export const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
export const PI=Math.PI, TAU=PI*2, DEG=PI/180;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const mix=(a,b,k)=>a+(b-a)*k;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a)); return t*t*(3-2*t)};
export const ease=t=>t*t*t*(t*(6*t-15)+10);
export const unit=(a,b)=>a.clone().sub(b).normalize();
export const cross=(a,b)=>V().crossVectors(a,b).normalize();
export const R=6371, RM=1737.4, RS=695700, DS=151900000;
export const latitude=28.655, longitude=77.232, hour=2.4, dec=21.9;
export const day=86164.0905, limit=6300;
export const sun=V(0,Math.sin(dec*DEG),Math.cos(dec*DEG)).multiplyScalar(DS);
export const S=sun.clone().normalize(), east=V(1,0,0), north=cross(S,east);
export const initial=Object.freeze({distance:360600,dx:0,dy:0,tilt:0});
export const presets={
    total:{...initial},annular:{...initial,distance:404000},
    partial:{...initial,dy:840},clear:{...initial,dy:4800}
};
export const yaw=32*DEG;
// Scale only the axial Earth–Moon gap. Motion across the light beam, the
// radii of both bodies, eclipse times and the cone widths stay physical.
export function displayMoon(M,scale=1){
    return M.clone().addScaledVector(S,(scale-1)*M.dot(S));
}
const sin=Math.sin,cos=Math.cos,asin=Math.asin,acos=Math.acos,sq=x=>x*x;
const lat=latitude*DEG,hour0=hour*PI/12;
const yAxis=V(0,1,0);
export function frame(t=0){
    const h=hour0+t*TAU/day;
    const Y=V(cos(lat)*sin(h),sin(lat),cos(lat)*cos(h));
    const E=V(cos(h),0,-sin(h)), Z=cross(E,Y);
    // Local architectural frame. +X to the right looking along the courtyard.
    const A=E.clone().multiplyScalar(cos(yaw)).addScaledVector(Z,-sin(yaw));
    const B=cross(A,Y);
    const matrix=new Matrix4().makeBasis(A,Y,B);
    const Q=new Quaternion().setFromRotationMatrix(matrix);
    return {h,origin:Y.clone().multiplyScalar(R),E,Y,Z,A,B,Q,inverse:Q.clone().invert()};
}
const reference=frame();
const refSun=unit(sun,reference.origin);
const rotTilt=10*DEG; // direction of motion in the solar fundamental plane
const along=east.clone().multiplyScalar(cos(rotTilt)).addScaledVector(north,sin(rotTilt));
function orbit(t,m){
    // Choose the point on the reference line of sight whose geocentric
    // radius is m.distance. Then apply two *transverse* displacements.
    const v=reference.origin.dot(refSun);
    const l=Math.sqrt(m.distance**2-R**2+v*v)-v;
    const radial=reference.origin.clone().addScaledVector(refSun,l)
        .addScaledVector(east,m.dx).addScaledVector(north,m.dy).normalize();
    const axis=cross(radial,along);
    // Pivot the orbit about its line of nodes, 4 degrees before the encounter.
    const node=radial.clone().applyAxisAngle(axis,-4*DEG);
    const n=Math.sqrt(403503.24/m.distance**3);
    radial.applyAxisAngle(axis,n*t).applyAxisAngle(node,m.tilt*DEG);
    return radial.multiplyScalar(m.distance);
}
/** Fraction of unit solar disc hidden by a disc of radius r, offset d. */
export function overlap(d,r){
    if(d>=1+r) return 0;
    if(d<=Math.abs(1-r)) return Math.min(1,r*r);
    const a=acos(clamp((1+d*d-r*r)/(2*d),-1,1));
    const b=acos(clamp((r*r+d*d-1)/(2*r*d),-1,1));
    return clamp((a+r*r*b-d*sin(a))/PI);
}
/** Integrate a linear limb-darkening law as a positive sum of nested discs.
 * The central intensity is 1. u=0.60 approximates the visual band. */
export function incident(d,r){
    if(d>=1+r) return 1;
    if(r>=1+d) return 0;
    const u=.60, count=64;
    let L=(1-u)*(1-overlap(d,r)), total=1-u;
    for(let i=0;i<count;i++){
        const q=Math.sqrt(1-((i+.5)/count)**2);
        const w=u*q*q/count;
        L+=w*(1-overlap(d/q,r/q));total+=w;
    }
    return clamp(L/total);
}
export function classify(d,r){
    if(d>=1+r) return 'clear';
    if(d<=r-1) return 'total';
    if(d<=1-r) return 'annular';
    return 'partial';
}
export function measure(p,M,flux=true){
    const a=sun.clone().sub(p), b=M.clone().sub(p);
    const rs=asin(RS/a.length()),rm=asin(RM/b.length());
    a.normalize();b.normalize();
    const theta=2*asin(clamp(a.distanceTo(b)/2));
    const d=theta/rs, r=rm/rs;
    const obscured=overlap(d,r);
    const irradiance=flux?incident(d,r):1-obscured;
    return {a,b,rs,rm,theta,d,r,obscured,irradiance,phase:classify(d,r)};
}
// Parallel-transport the Earth-locked lunar east vector to the observer's
// sky plane. The azimuth is then independent of the local horizon roll.
function lunarAxes(M,dir){
    const front=M.clone().normalize().negate(),east=cross(yAxis,front);
    const q=new Quaternion().setFromUnitVectors(front,dir.clone().negate());
    east.applyQuaternion(q);
    return [east,cross(east,dir)];
}
export function angleFromEast(M,dir,right){
    const [x,y]=lunarAxes(M,dir);
    return Math.atan2(y.dot(right),x.dot(right));
}
function toLunar(o,M){
    const [x,y]=lunarAxes(M,o.a);
    const u=x.dot(o.b),v=y.dot(o.b),k=o.d/Math.max(1e-20,Math.hypot(u,v));
    return [u*k,v*k];
}
export function local(o,M){
    o.gap=o.d+1-o.r;
    const band=Math.abs(o.d-Math.abs(o.r-1));
    if(band<.013&&o.d<.18){
        const [X,Y]=toLunar(o,M);
        refine(o,X,Y,1-smooth(.0045,.013,band));
    }
    return o;
}
export function shadow(M){
    // External and internal tangents to the extended photosphere and Moon.
    const axis=unit(M,sun),range=M.distanceTo(sun);
    const ci=asin((RS-RM)/range),co=asin((RS+RM)/range);
    const apex=RM/sin(ci),outer=RM/sin(co);
    const mid=-M.dot(axis),p=M.clone().addScaledVector(axis,mid);
    const chord=R*R-p.lengthSq();
    const dist=chord>0?mid-Math.sqrt(chord):mid;
    const centre=M.clone().addScaledVector(axis,dist);
    return {axis,ci,co,apex,outer,dist,centre,onEarth:chord>=0,
        innerRadius:(apex-dist)*Math.tan(ci),outerRadius:(outer+dist)*Math.tan(co)};
}
export function solve(t=0,m=initial){
    const earth=frame(t),M=orbit(t,m),o=local(measure(earth.origin,M),M);
    // Unit vectors tangent to the line of sight, expressed in building axes.
    const dir=o.a.clone().applyQuaternion(earth.inverse);
    const lunar=o.b.clone().applyQuaternion(earth.inverse);
    const right=cross(dir,yAxis), up=cross(right,dir);
    const delta=lunar.clone().addScaledVector(dir,-lunar.dot(dir));
    const sep=delta.normalize().multiplyScalar(o.d);
    const x=sep.dot(right), y=sep.dot(up);
    const gap=o.gap,angle=angleFromEast(M,o.a,cross(o.a,earth.Y));
    const event=1-smooth(.00008,.014,Math.max(gap,0));
    // Visual adaptation is separate from radiometric power. No direct beam
    // remains inside the umbra. Sky fill carries the twilight there.
    const f=o.irradiance;
    const light=Math.pow(f,.43);
    const sky=smooth(.00,.18,light)*.24+.76*Math.pow(f,.27);
    return {...o,M,earth,dir,lunar,right,up,x,y,t,angle,gap,event,light,sky,
        cone:shadow(M),rotation:earth.h-longitude*DEG};
}
export function apparent(t,m=initial,terrain=true){
    const M=orbit(t,m),o=measure(frame(t).origin,M,terrain);
    return terrain?local(o,M):o;
}
/** Find local minimum separation, then the four contact times by bracketing.
 * Called on geometry edits, never on every animation frame. */
export function contacts(m=initial,terrain=true){
    let a=-limit,b=limit;
    for(let i=0;i<48;i++){
        const u=(2*a+b)/3,v=(a+2*b)/3;
        if(apparent(u,m,false).d<apparent(v,m,false).d)b=v;else a=u;
    }
    const closest=(a+b)/2;
    function residual(t,inside){
        const M=orbit(t,m),o=measure(frame(t).origin,M,false);
        const f=o.d-(inside?Math.abs(o.r-1):o.r+1);
        if(inside&&terrain&&Math.abs(f)<.0045){
            const [X,Y]=toLunar(o,M);
            return clearance(X,Y,o.r);
        }
        return f;
    }
    let peak=closest;
    if(terrain){
        // In a graze the last valley can face away from the line of
        // centres. Look for a short central episode on either side of
        // closest alignment before declaring that there is no totality.
        const c=apparent(closest,m,false);
        if(Math.abs(c.d-Math.abs(c.r-1))<.0045&&residual(closest,true)>0){
            const minimum=fn=>{
                let a=Math.max(-limit,closest-122),b=Math.min(limit,closest+122);
                const ratio=(Math.sqrt(5)-1)*.5;
                let x=b-(b-a)*ratio,y=a+(b-a)*ratio,f=fn(x),g=fn(y);
                for(let i=0;i<26;i++){
                    if(f<g){b=y;y=x;g=f;x=b-(b-a)*ratio;f=fn(x)}
                    else{a=x;x=y;f=g;y=a+(b-a)*ratio;g=fn(y)}
                }
                return (a+b)/2;
            };
            const centre=minimum(t=>residual(t,true));
            if(residual(centre,true)<=0)peak=centre;
            else if(c.r>1){
                const darkest=minimum(t=>-apparent(t,m).obscured);
                if(apparent(darkest,m).obscured>apparent(closest,m).obscured)peak=darkest;
            }
        }
    }
    function edge(end,inside){
        const f=t=>residual(t,inside);
        if(f(peak)>0||f(end)<0)return null;
        let lo=peak,hi=end;
        for(let i=0;i<34;i++){
            const q=(lo+hi)/2;if(f(q)>0)hi=q;else lo=q;
        }
        return (lo+hi)/2;
    }
    return {peak,closest,c1:edge(-limit,false),c2:edge(-limit,true),c3:edge(limit,true),
        c4:edge(limit,false),best:apparent(peak,m,terrain)};
}
// A continuous centre-weighted clock: half the rail surrounds last light.
const K=4.6, D=Math.sinh(K);
export const timeOf=v=>limit*Math.sinh((v*2-1)*K)/D;
export const dialOf=t=>.5+.5*Math.asinh(t/limit*D)/K;
export function clockText(t){
    const seconds=Math.round((12+hour+(82.5-longitude)/15)*3600+t);
    const n=i=>String(i).padStart(2,'0');
    return n(Math.floor(seconds/3600))+':'+n(Math.floor(seconds/60)%60)+':'+n(seconds%60);
}
/** Equal-brightness quadrature samples of visible sunlight for soft shadows.
 * Split rings into equal visible sectors. The unobscured side lies opposite
 * the lunar offset in the solar tangent basis. */
export function discSamples(sim,buffer){
    if(sim.profile)return sampleValleys(sim,buffer);
    const {r,d,x,y}=sim,count=buffer.length/2,N=96;
    const rings=new Float64Array(N),arcs=new Float64Array(N);
    let weight=0;
    // Restrict the quadrature to rings with a possibility of sunlight.
    // This keeps even a sub-pixel sliver sampled right up to contact.
    const start=clamp(r-d)**2;
    const radius=i=>Math.sqrt(start+(1-start)*(i+.5)/N);
    for(let i=0;i<N;i++){
        const rho=radius(i);
        let arc=PI;
        if(rho+d<=r)arc=0;
        else if(d>0&&rho+r>d&&rho+d>r&&r+d>rho)
            arc=acos(clamp((r*r-rho*rho-d*d)/(2*d*rho),-1,1));
        weight+=arc*(.4+.6*Math.sqrt(1-rho*rho));rings[i]=weight;arcs[i]=arc;
    }
    let j=0;
    const base=Math.atan2(-y,-x);
    for(let i=0;i<count;i++){
        while(j<N-1&&rings[j]<=weight*(i+.5)/count)j++;
        const phi=base+arcs[j]*(((i*.61803398875+.5)%1)*2-1);
        const rad=radius(j);
        buffer[i*2]=cos(phi)*rad;buffer[i*2+1]=sin(phi)*rad;
    }
    return buffer;
}
