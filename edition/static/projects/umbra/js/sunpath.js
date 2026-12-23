/**
 * Two leaves, one stone. The Sun travels along a small circle on the
 * observer's sky. A fixed aperture sweeps a conic on the horizontal floor.
 * Use the same construction to grow the tree, dress the paving, operate
 * the close camera and project the two apertures in the vertex shader.
 */
import {V,solve,cross,frame,limit} from './astronomy.js';

export const hero=V(2.60,0,3.12);
export const gapHeight=3.40,closingHeight=4.2;
export const firstRay=solve(-1660).dir;
export function aperture(p,h,d){return p.clone().addScaledVector(d,h/d.y)}
export function printAt(p,d){return p.clone().addScaledVector(d,-p.y/d.y)}
export const leafGap=aperture(hero,gapHeight,firstRay);
export const lastRay=solve(4730).dir;
export const secondGap=aperture(hero,closingHeight,lastRay);
export const anchor=s=>printAt(leafGap,s.dir);
export const axis=V(0,1,0).applyQuaternion(frame().inverse);
const middle=solve(0).dir,declination=axis.dot(middle);
const lower=middle.dot(solve(-limit).dir);
const returnRay=solve(4615).dir;
const closingRays=[4500,4615,4731].map(t=>solve(t).dir);
const opening=solve(-1660),last=solve(4730);
function blade(p,normal,tip,wind,blur,s){
    const down=tip.addScaledVector(normal,-tip.dot(normal)).normalize();
    const side=cross(normal,down);
    const radius=p.y/s.dir.y*blur*s.rs;
    return {p,normal,down,side,wind,blur,radius};
}
export const blades=[
    blade(leafGap,middle,V(.06,-.24,-.96),.04,.063,opening),
    blade(secondGap,returnRay,V(-.39,.18,.88),.08,.047,last)
];
export function inSunPath(p,w){
    // Allow for the outer limb of the extended source, wind and
    // topocentric parallax. Flip rays on the paving side of the leaf.
    const dx=p.x-leafGap.x,dy=p.y-leafGap.y,dz=p.z-leafGap.z;
    const r=Math.sqrt(dx*dx+dy*dy+dz*dz),sgn=dy<0?-1:1;
    if(Math.abs(sgn*(dx*axis.x+dy*axis.y+dz*axis.z)-r*declination)<w+.0052*r
        &&sgn*(dx*middle.x+dy*middle.y+dz*middle.z)>r*(lower-.004)-w)return true;
    // The second leaf is in direct light at the end of the film.
    const x=p.x-secondGap.x,y=p.y-secondGap.y,z=p.z-secondGap.z;
    const q=x*returnRay.x+y*returnRay.y+z*returnRay.z;
    return x*x+y*y+z*z-q*q<(w+.0137*Math.abs(q))**2;
}
export function crosses(p,q,w){
    const n=Math.max(1,Math.ceil(p.distanceTo(q)/.041));
    const point=V();
    for(let j=0;j<=n;j++)if(inSunPath(point.lerpVectors(p,q,j/n),w+.02))return true;
    return false;
}
// An accurate floor locus for keeping fallen leaves clear of the image.
// Solving the quadratic in z at a given x avoids time sampling.
export function traceZ(x){
    const a=leafGap.x-x,b=leafGap.y,k=a*axis.x+b*axis.y;
    const A=axis.z*axis.z-declination**2,B=2.*k*axis.z;
    const C=k*k-declination**2*(a*a+b*b);
    return leafGap.z+(B+Math.sqrt(Math.max(0,B*B-4*A*C)))/(2*A);
}
export function inFrame(g){
    // A point on another optical path coincides with the tracked one
    // precisely when the line through both holes points at the Sun.
    if(closingRays.some(v=>printAt(g,v).distanceTo(hero)<.152))return true;
    const d=g.clone().sub(leafGap),r=d.length();
    if(r<.165)return true;
    const side=d.y<0?-1:1;
    return Math.abs(side*d.dot(axis)-r*declination)<.119
       && side*d.dot(middle)>r*lower-.12;
}
export function displaced(b,t,wind){
    const {x,y,z}=b.p,k=b.wind*wind;
    return V(x+k*(.023*Math.sin(1.42*t+z)+.012*Math.cos(3.07*t+x*4)),y,
        z+k*(.018*Math.sin(1.78*t+x)+.008*Math.sin(4.11*t+z*.7)));
}
export const flutter=`
vec2 flutter(vec3 p,float t){
    return vec2(.023*sin(1.42*t+p.z)+.012*cos(3.07*t+p.x*4.),
                .018*sin(1.78*t+p.x)+.008*sin(4.11*t+p.z*.7));
}`;

