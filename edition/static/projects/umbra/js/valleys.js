/**
 * The local contact problem, in a tangent plane normalised by the Sun's
 * angular radius. The first row of the lunar survey starts at lunar east,
 * increasing towards north. Both the optical pass and clock read the same
 * 23,040-point profile, including the offset of Delhi from the Earth axis.
 */
import {heights} from './limb-data.js';
const N=heights.length/2,step=Math.PI*2/N;
export const stride=3840;
const H=new Float64Array(N),C=new Float64Array(N),S=new Float64Array(N);
for(let i=0;i<N;i++){
    C[i]=Math.cos(i*step);S[i]=Math.sin(i*step);
    H[i]=(256*heights[2*i]+heights[2*i+1]-32768)*(.0005/1737.4);
}
export function relief(angle){
    const k=(angle/(2*Math.PI)%1+1)%1*N,i=Math.floor(k),t=k-i;
    return H[i%N]*(1-t)+H[(i+1)%N]*t;
}
// Evaluate internal contact without a cancellation-prone subtraction of
// almost equal areas. Every point must be outside (or inside) the solar disc.
export function clearance(X,Y,r){
    let low=4,high=0;
    for(let i=0;i<N;i++){
        const m=r*(1+H[i]);
        const value=m*(m+2*(C[i]*X+S[i]*Y));
        low=Math.min(low,value);high=Math.max(high,value);
    }
    const base=1-X*X-Y*Y;
    return .5*Math.min(base-low,high-base);
}
// Sums of nested unocculted rings become poorly conditioned in a valley.
// Instead integrate the visible radial intervals [m,s] from the Moon's
// centre. This formula is local to d<1. A² = 1 - d² + b², s = A - b.
// At distance v the solar mu coordinate is sqrt(A² - (v + b)²).
// Integrate (.4 + .6 mu) v dv exactly before summing over azimuth.
const cdf=new Float64Array(N);
const energy=new Float64Array(stride);
function aperture(p,rays=false,film=false){
    const {X,Y,r}=p,base=1-X*X-Y*Y;
    let area=0,power=0,widest=-2,narrowest=2;
    if(film)energy.fill(0);
    for(let i=0;i<N;i++){
        const b=C[i]*X+S[i]*Y,m=r*(1+H[i]),A2=base+b*b;
        const A=Math.sqrt(A2),s=A-b,w=s-m;
        widest=Math.max(widest,w);narrowest=Math.min(narrowest,w);
        if(w>0){
            const u=m+b,mu=Math.sqrt(w*(A+u));
            const flux=.5*w*(s+m);
            const moment=mu*mu*mu/3-.5*b*(A2*Math.atan2(mu,u)-u*mu);
            const light=.4*flux+.6*moment;
            power+=light;area+=flux;
            if(film)energy[Math.floor(i/6)]+=light/6;
        }
        if(rays)cdf[i]=power;
    }
    return {area:area*2/N,power:power*(2/(.8*N)),widest,narrowest};
}
export function refine(o,X,Y,amount){
    // Use a single epoch profile. During this short interval changing
    // libration is neglected, even when experimenting with a different orbit.
    const p={X,Y,r:o.r,amount};
    const {area,power,widest,narrowest}=aperture(p);
    o.irradiance+=(power-o.irradiance)*amount;
    o.obscured+=(1-area-o.obscured)*amount;
    o.phase=widest<=0?'total':narrowest>=0?'annular':'partial';
    o.gap+=(widest-o.gap)*amount;
    o.profile=p;
    return o;
}
export function sampleValleys(s,buffer){
    const p=s.profile;
    aperture(p,true);
    const total=cdf[N-1],n=buffer.length/2,cos=Math.cos(s.angle),sin=Math.sin(s.angle);
    if(!total)return buffer.fill(0);
    let j=0;
    for(let i=0;i<n;i++){
        while(j<N-1&&cdf[j]<=total*(i+.5)/n)j++;
        const b=C[j]*p.X+S[j]*p.Y,m=p.r*(1+H[j]);
        const edge=Math.sqrt(1-p.X*p.X-p.Y*p.Y+b*b)-b;
        const v=m+(edge-m)*((i*.61803398875+.5)%1);
        buffer[i*2]=s.x+v*(C[j]*cos+S[j]*sin);
        buffer[i*2+1]=s.y+v*(S[j]*cos-C[j]*sin);
    }
    return buffer;
}
// Blurring the measured flux along the arc keeps the narrowest beads
// visible on a phone. Three box passes approximate each Gaussian. Four
// widths share two extra RG rows on the same texture as the limb heights.
const a=new Float64Array(stride),b=new Float64Array(stride);
function blur(src,dst,r){
    const w=2*r+1;
    let sum=0;
    for(let j=-r;j<=r;j++)sum+=src[(j+stride)%stride];
    for(let i=0;i<stride;i++){
        dst[i]=sum/w;
        sum+=src[(i+r+1)%stride]-src[(i-r+stride)%stride];
    }
}
export function limbTexture(){
    const data=new Uint8Array(stride*8*2);
    data.set(heights);return data;
}
export function glare(p,data){
    aperture(p,false,true);
    for(const [k,r] of [2,6,20,51].entries()){
        blur(energy,a,r);blur(a,b,r);blur(b,a,r);
        const offset=heights.length+Math.floor(k*.5)*stride*2+(k&1);
        for(let i=0;i<stride;i++){
            data[offset+2*i]=Math.round(255*Math.sqrt(Math.max(0,Math.min(1,a[i]*256))));
        }
    }
}

