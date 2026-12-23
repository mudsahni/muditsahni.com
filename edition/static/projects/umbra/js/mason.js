/**
 * Small constructive geometry library. Dimensions are metres. Local facades
 * look along +Z. A single indexed mesh per finish replaces thousands of draws.
 */
import * as T from './three.module.min.js';
import {V,DEG,PI,TAU,cross} from './astronomy.js';
import {colors} from './common.js';

const {cos,sin,hypot}=Math;
const tintCache=new Map();
function rgb(t){
    if(Array.isArray(t))return t;
    if(t===undefined)return [1,1,1];
    if(tintCache.has(t))return tintCache.get(t);
    const c=colors(t);tintCache.set(t,c);return c;
}
export function tint(c,t=1){return rgb(c).map(k=>k*t)}
const density={stone:.74,ochre:.6,lime:.385,paving:.405,paving2:.51,bark:1,timber:.78,indigo:.77};
export class Batch{
    constructor(compact=false){
        this.compact=compact;this.m=new Map();
        this.origin=V();this.angle=0;this.sn=0;this.cs=1;
    }
    use(type){
        if(!this.m.has(type))this.m.set(type,{p:[],n:[],u:[],c:[],k:[],idx:[]});
        return this.m.get(type);
    }
    frame(x=0,y=0,z=0,a=0){
        this.origin.set(x,y,z);this.angle=a;this.sn=sin(a);this.cs=cos(a);
    }
    sub(x,y,z,a,fn){
        const old=this.origin.clone(),oa=this.angle;
        this.frame(...this.pt(x,y,z).toArray(),a+oa);fn();this.frame(...old.toArray(),oa);
    }
    pt(x,y,z){
        return V(this.origin.x+this.cs*x+this.sn*z,this.origin.y+y,this.origin.z+this.cs*z-this.sn*x);
    }
    point(g,p,n,u,v,c,k=0){
        const i=g.p.length/3;
        g.p.push(this.origin.x+this.cs*p.x+this.sn*p.z,this.origin.y+p.y,this.origin.z+this.cs*p.z-this.sn*p.x);
        g.n.push(this.cs*n.x+this.sn*n.z,n.y,this.cs*n.z-this.sn*n.x);
        g.u.push(u,v);g.c.push(...rgb(c));g.k.push(k);return i;
    }
    quad(type,a,b,c,d,col,uv,n,k=[0,0,0,0]){
        const g=this.use(type);
        n??=cross(b.clone().sub(a),d.clone().sub(a));
        if(!uv){
            const s=density[type]??1;
            let u=Math.abs(n.x)>.75?a.z*s:a.x*s,v=Math.abs(n.y)>.75?-a.z*s:a.y*s;
            if(type==='timber'||type==='indigo'){
                // Shift the run of wood across independently hung leaves.
                const {x:ox,z:oz}=this.origin;
                u+=.631*ox+.29*oz;v+=.473*oz-.31*ox;
            }
            const x=a.distanceTo(b)*s,y=d.distanceTo(a)*s;
            uv=[u,v,u+x,v,u+x,v+y,u,v+y];
        }
        const i=this.point(g,a,n,uv[0],uv[1],col,k[0]);
        this.point(g,b,n,uv[2],uv[3],col,k[1]);this.point(g,c,n,uv[4],uv[5],col,k[2]);
        this.point(g,d,n,uv[6],uv[7],col,k[3]);g.idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    face(type,x,y,z,w,h,c,repeat=1,v=repeat){
        this.quad(type,V(x-w/2,y-h/2,z),V(x+w/2,y-h/2,z),V(x+w/2,y+h/2,z),V(x-w/2,y+h/2,z),c,[0,0,repeat,0,repeat,v,0,v]);
    }
    floor(type,x,y,z,w,h,c,repeat=1,v=repeat){
        this.quad(type,V(x-w/2,y,z+h/2),V(x+w/2,y,z+h/2),V(x+w/2,y,z-h/2),V(x-w/2,y,z-h/2),c,[0,0,repeat,0,repeat,v,0,v]);
    }
    box(type,x,y,z,w,h,d,col,open=false){
        const L=x-w*.5,H=x+w*.5,B=y-h*.5,Tp=y+h*.5,F=z+d*.5,G=z-d*.5;
        this.quad(type,V(L,B,F),V(H,B,F),V(H,Tp,F),V(L,Tp,F),col);
        this.quad(type,V(H,B,F),V(H,B,G),V(H,Tp,G),V(H,Tp,F),col);
        this.quad(type,V(L,B,G),V(L,B,F),V(L,Tp,F),V(L,Tp,G),col);
        this.quad(type,V(L,Tp,F),V(H,Tp,F),V(H,Tp,G),V(L,Tp,G),col);
        if(!open){
            this.quad(type,V(H,B,G),V(L,B,G),V(L,Tp,G),V(H,Tp,G),col);
            this.quad(type,V(L,B,G),V(H,B,G),V(H,B,F),V(L,B,F),col);
        }
    }
    lathe(type,x,y,z,profile,sides,col,angle=0,sharp=sides<10){
        if(this.compact&&!sharp&&sides>11&&type!=='stone')sides=Math.max(8,Math.round(sides*.56));
        const g=this.use(type),du=(density[type]??1);
        let run=(type==='stone'||type==='timber')?(.22*x+.78*z+.1*this.origin.x)%1:0;
        for(let j=0;j+1<profile.length;j++){
            const [r0,y0]=profile[j],[r1,y1]=profile[j+1];
            if(y1===y0&&r1===r0)continue;
            const len=hypot(r1-r0,y1-y0);
            let start=g.p.length/3;
            for(let i=0;i<=(sharp?sides-1:sides);i++){
                for(let a=0;a<(sharp?2:1);a++){
                    const k=i+a,phi=angle+k/sides*TAU;
                    const mid=sharp?angle+(i+.5)/sides*TAU:phi;
                    const n=V(sin(mid)*(y1-y0),r0-r1,cos(mid)*(y1-y0)).normalize();
                    const u=k/sides*TAU*(r0+r1)/2*du;
                    this.point(g,V(x+r0*sin(phi),y0+y,z+r0*cos(phi)),n,u,run*du,col);
                    this.point(g,V(x+r1*sin(phi),y1+y,z+r1*cos(phi)),n,u,(run+len)*du,col);
                }
                if(i<sides){
                    const k=start+i*(sharp?4:2);
                    g.idx.push(k,k+2,k+3,k,k+3,k+1);
                }
            }
            run+=len;
        }
    }
    cylinder(type,x,y,z,r,h,c,n=12,rTop=r){
        this.lathe(type,x,y,z,[[0,0],[r,0],[rTop,h],[0,h]],n,c);
    }
    // Parallel-transported frustum with optional fluting and bark UVs.
    tube(type,pts,radii,sides,col,flute=0,uvScale=1,wind=null){
        if(this.compact&&type!=='bark')sides=Math.min(sides,type==='metal'||type==='twig'?3:6);
        const g=this.use(type),first=g.p.length/3;
        let along=0,right;
        const bark=type==='bark';
        const x0=bark?(pts[0].x*.78+pts[0].z*.36)%1:0;
        const y0=bark?(pts[0].y*.457+pts[0].z*.535)%1:0;
        // Keep a continuous grain along the axis of a tapered root. Use
        // the circumference of the swelling, not that of the narrow tip.
        const r0=typeof radii==='number'?radii:radii[0];
        const average=bark&&typeof radii!=='number'?radii.reduce((s,x)=>s+x,0)/radii.length:r0;
        const circumference=bark?TAU*average*1.38:TAU*r0;
        const span=bark&&circumference>.52?Math.max(1,Math.round(circumference)):Math.max(.08,circumference)*uvScale;
        for(let i=0;i<pts.length;i++){
            const prev=pts[Math.max(0,i-1)],next=pts[Math.min(i+1,pts.length-1)];
            const dir=next.clone().sub(prev).normalize();
            if(i===0)right=cross(Math.abs(dir.y)>.9?V(0,0,1):V(0,1,0),dir);
            else{
                right.addScaledVector(dir,-right.dot(dir)).normalize();
                along+=prev.distanceTo(pts[i]);
            }
            const depth=cross(dir,right);
            const rad=typeof radii==='number'?radii:radii[i];
            for(let j=0;j<=sides;j++){
                const t=j/sides*TAU;
                const delta=flute*(bark&&sides<19?
                    .66*sin(3*t+.71*along)+.32*sin(5*t+.42*along)+.15*cos(6*t-along):
                    .45*sin(5*t+.8*along)+.34*cos(9*t+along)+.21*cos(15*t-.75*along));
                const normal=right.clone().multiplyScalar(cos(t)).addScaledVector(depth,sin(t));
                const p=pts[i].clone().addScaledVector(normal,rad*(1+delta));
                if(flute){
                    normal.addScaledVector(right,delta*.7).normalize();
                }
                this.point(g,p,normal,x0+j/sides*span,y0+along*uvScale,col,wind?.[i]??0);
                if(i>0&&j>0){
                    const k=first+i*(sides+1)+j;
                    g.idx.push(k-sides-2,k-sides-1,k,k-sides-2,k,k-1);
                }
            }
        }
        if(bark){
            // Follow the actual ridges around and along the branch. At the
            // texture seam the two copies of a vertex use the same neighbours.
            const v=(ring,j,into)=>into.fromArray(g.p,3*(first+ring*(sides+1)+(j+sides)%sides));
            const dx=V(),dy=V(),a=V(),normal=V();
            for(let i=0;i<pts.length;i++){
                for(let j=0;j<=sides;j++){
                    const k=3*(first+i*(sides+1)+j);
                    v(i,j+1,dx).sub(v(i,j-1,a));
                    v(Math.min(i+1,pts.length-1),j,dy).sub(v(Math.max(i-1,0),j,a));
                    normal.fromArray(g.n,k);
                    const faced=a.crossVectors(dx,dy).normalize();
                    if(faced.dot(normal)>0)normal.lerp(faced,.71).normalize().toArray(g.n,k);
                }
            }
        }
    }
    orb(type,x,y,z,w,h,d,col,n=12,m=8,tilt=0){
        if(this.compact){
            const r=Math.max(w,h,d);
            if(r<.009)return;
            if(r<.058){
                // One smooth-shaded octahedron for a flower or stud.
                const g=this.use(type),start=g.p.length/3;
                for(const [i,j,k] of [[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]])
                    this.point(g,V(x+w*i,y+h*j,z+d*k),V(i,j,k),.5+.5*i,.5+.5*j,col);
                for(let i=1;i<=4;i++){
                    const j=i%4+1;
                    g.idx.push(start,start+j,start+i,start+5,start+i,start+j);
                }
                return;
            }
            n=Math.min(n,r<.093?7:9);m=Math.min(m,r<.093?4:6);
        }
        const g=this.use(type),start=g.p.length/3;
        for(let i=0;i<=m;i++){
            const b=(i/m-.5)*PI,f=cos(b);
            for(let j=0;j<=n;j++){
                const a=j/n*TAU;
                const normal=V(sin(a)*f,sin(b),cos(a)*f);
                const p=V(x+w*normal.x,y+h*normal.y+tilt*normal.x,z+d*normal.z);
                this.point(g,p,normal,j/n,i/m,col);
                if(i*j!==0){
                    const k=start+i*(n+1)+j;
                    g.idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
                }
            }
        }
    }
    build(getMaterial,group=new T.Group(),shadow=true){
        for(const [type,g] of this.m) {
            if(!g.idx.length)continue;
            const geo=new T.BufferGeometry();
            for(const [key,data,size] of [['position',g.p,3],['normal',g.n,3],['uv',g.u,2],['shade',g.c,3],['flex',g.k,1]]){
                geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
            }
            geo.setIndex(g.idx);geo.computeBoundingSphere();
            const mesh=new T.Mesh(geo,getMaterial(type));
            mesh.userData.type=type;mesh.name=type;
            mesh.castShadow=shadow&&!(this.compact&&['metal','carving','rope','rosette','petal','twig'].includes(type));
            group.add(mesh);
        }
        this.m.clear();return group;
    }
}
