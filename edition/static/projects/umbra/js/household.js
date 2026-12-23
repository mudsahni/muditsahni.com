/** Small traces of occupation. Every prop is procedural, in world units. */
import * as T from './three.module.min.js';
import {Batch,tint} from './mason.js';
import {V,PI,TAU,mix,clamp,smooth,DEG} from './astronomy.js';
import {seeded} from './common.js';
import {leaf} from './peepal.js';
import {traceZ} from './sunpath.js';
import {X,Z,deck,roof,pool,treeBase,waterLevel} from './architecture.js';
const {sin,cos}=Math;
const terracotta=[0xe59968,0xc75e2d,0xdf824c,0xe5ab7b];
const cerulean=0x438884;
const brass=0xb08747,ochre=0xe8b15a,iron=0x3b2f21,dark=0x524339,tea=0x9f6a34;
const down=V(0,-1,0);

// A turned profile with continuous normals across the shoulder and lip.
// The vertical UV follows arc length, as on a potter's wheel.
function wheel(b,mat,x,y,z,r,knots,sides,c){
    const g=b.use(mat),steps=knots.length*3,curve=new T.CatmullRomCurve3(knots.map(([a,h])=>V(a,h,0)));
    let length=0,last;
    for(let j=0;j<=steps;j++){
        const rad=curve.getPoint(j/steps),tangent=curve.getTangent(j/steps);
        if(last)length+=r*last.distanceTo(rad);
        last=rad;
        const tone=tint(c,(.34+.66*smooth(.01,.15,rad.y))*(1.-.6*smooth(.76,.98,j/steps)));
        for(let k=0;k<=sides;k++){
            const a=k/sides*TAU;
            const radius=rad.x*r*(1+.0025*sin(5*a+j*.11));
            const n=V(sin(a)*tangent.y,-tangent.x,cos(a)*tangent.y).normalize();
            const m=b.point(g,V(x+sin(a)*radius,y+r*rad.y,z+cos(a)*radius),n,r*a,length,tone);
            if(k&&j)g.idx.push(m-sides-2,m-sides-1,m,m-sides-2,m,m-1);
        }
    }
}
function urn(b,x,y,z,r,c=0xd47a55,mat='clay'){
    const p=[[.37,0],[.55,.014],[.59,.052],[.57,.076],[.74,.206],[.958,.536],[1,.813],[.96,1.084],[.834,1.27],[.556,1.443],[.462,1.584],[.502,1.69],[.582,1.744],[.599,1.8],[.586,1.817],[.481,1.808],[.404,1.673],[.402,1.53],[.62,1.249],[0,1.18]];
    wheel(b,mat,x,y,z,r,p,48,c);
    // Hand-finished bands, a few millimetres wide.
    for(const [a,h,s] of [[1.009,.83,.024],[1.002,.9,.013],[.998,.932,.007],[.496,1.677,.021],[.599,1.808,.012]]){
        const prof=[];
        for(let j=0;j<=8;j++)prof.push([(a+s*.52*cos(j*PI/4))*r,(h+s*sin(j*PI/4))*r]);
        b.lathe(mat,x,y,z,prof,48,tint(c,h>.95?1.42:.59));
    }
}
function garland(b,a,c,sag,count,rng,small=false){
    const pts=[];
    for(let i=0;i<=count;i++){
        const p=a.clone().lerp(c,i/count);
        p.y-=sag*sin(PI*i/count);
        pts.push(p);
        const r=(small?.032:.057)*rng(.79,1.21);
        const key=[0xf3aa13,0xff6f09,0xffae1b,0xf7930c,0xde4e09,0xe7920c];
        const col=i%11===0?0x9e3323:key[Math.floor(rng(0,key.length))];
        b.orb('solid',p.x,p.y,p.z,r,r*.93,r,col,5,4);
    }
}
function silk(b,a,c,h,mat,tone,freq,phase,clip=0,line=false){
    // Share the strip vertices. In particular there must be only one wind
    // weight at a seam, or a dark line opens up when the fabric moves.
    const m=line?(b.compact?19:29):15,n=line?(b.compact?14:24):10;
    const mesh=b.use(mat);
    const start=mesh.p.length/3;
    const hang=(t,s)=>{
        const p=a.clone().lerp(c,t);
        const taut=line?smooth(0,.22,s):1;
        const ripple=sin(t*freq+phase+.62*s);
        const pinch=sin(34*t+2*s+phase);
        p.y-=s*h+taut*(.021*sin(t*8.72+phase)-.016*cos(t*16.));
        p.z+=taut*((.021+.047*s)*ripple+.014*pinch);
        p.x+=smooth(0,1,s)*.099*sin(2*t+phase);
        if(line){
            const u=t-.5;
            p.y-=.022*sin(t*PI)*(1-s);
            p.z+=s*s*.099*sin(2.85*t+phase);
            if(clip===1){
                p.x+=Math.tanh(42*u)*.036*smooth(.44,1.,s);
                p.y+=u*s*.046;
            }
            if(clip===2){
                const sleeve=smooth(.25,.49,Math.abs(u));
                p.y+=.087*sleeve*smooth(.0,.39,s);
                p.x+=.087*u*sin(PI*s*1.654);
                p.y-=.028*(1-s)*smooth(.31,.49,Math.abs(u));
            }
        }
        return p;
    };
    const points=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++)points.push(hang(i/m,j/n));
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
        const k=j*(m+1)+i,t=i/m,s=j/n;
        const side=points[k+(i<m?1:0)].clone().sub(points[k-(i?1:0)]);
        const up=points[k-(j?m+1:0)].clone().sub(points[k+(j<n?m+1:0)]);
        const wind=line?s*(.229+.251*s)*h:clamp(h*.31*s,.019,1.);
        const edge=!line&&mat!=='fabric'&&(i===0||i===m||j===n);
        // The negative V bands identify hanging hems in the linen shader.
        const v=line&&mat==='cloth'?s*2.-(clip+1)*4:s*2.;
        b.point(mesh,points[k],side.cross(up).normalize(),t*(line?2.:1.5),v,edge?tint(tone,.68):tone,wind);
        if(!i||!j)continue;
        if(clip===1&&i===(m+1)/2&&s>.432)continue;
        const centre=Math.abs((i-.5)/m-.5);
        if(clip===2&&(centre>.305&&s>.408||centre<.135&&s<=.112))continue;
        const at=k+start;
        mesh.idx.push(at-1,at,at-m-1,at-1,at-m-1,at-m-2);
    }
}
function clothes(b,level,row){
    const p=[];
    const y=x=>level+2.04-[.31,.263,.353][row]*cos(x*PI/8.11);
    for(let i=0;i<=38;i++){
        const x=(i/38-.5)*8.1;p.push(V(x,y(x),0));
    }
    b.tube('rope',p,.008,5,0xd6c6a8);
    for(let s of [-1,1])b.cylinder('metal',s*4.05,level,0,.035,2.24,iron,9);
    // Two terraces and an inner gallery. A shirt and trousers, narrow
    // lengths of cotton with woven borders, one rug and a patched wrap.
    const sizes=[
        [[-3.81,.82,.924,0xfdf5da,2],[-2.8,.77,1.12,0x606f84,1],[-1.39,1.237,1.49,0xc77421,4],[.146,1.117,1.43,0xeed9bb,0],[1.525,.84,.97,0x89a7ae,2],[2.53,1.26,1.52,0xf7cba0,3]],
        [[-3.71,1.467,1.543,0x316d6e,4],[-2.03,.71,.923,0xe7ac6e,2],[-1.031,1.972,1.24,0xf2e6c8,5],[1.205,.718,1.11,0x273346,1],[2.82,.91,1.27,0x9a3530,4]],
        [[-3.76,.86,1.28,0xe7e3d3,0],[-2.51,1.74,1.48,0xc78747,5],[-.52,.884,.966,0xa5b6b2,2],[.55,.73,.942,0x763b36,2],[2.27,1.375,1.42,0xf4dbba,4]]
    ][row];
    for(const [x,w,h,t,clip] of sizes){
        silk(b,V(x,y(x),0),V(x+w,y(x+w),0),h,clip===3?'fabric':'cloth',t,12.73*w+.38*row,x*31.7,clip,true);
        for(const u of [x+.077,x+w-.069]){
            b.box('timber',u,y(u),.006,.023,.117,.047,0xeacfac);
            b.box('solid',u,y(u)+.014,.009,.029,.016,.052,0x554c38);
        }
    }
}
function bench(b,x,z,ang,w){
    b.sub(x,0,z,ang,()=>{
        const r=.039;
        for(const a of [-1,1]){
            for(const c of [-1,1]){
                b.lathe('timber',a*(w*.5-.058),0,c*.38,[[r,0],[r*.8,.06],[r*1.5,.11],[r*.67,.211],[r,.326],[r*1.5,.441],[r,.54],[.01,.568]],8,0xd3a574);
            }
        }
        b.box('timber',0,.429,0,w,.071,.795,0xbf9664);
        b.box('solid',0,.487,.011,w-.18,.066,.72,0xc4a880);
        b.floor('kilim',-.07,.523,.03,w-.29,.67,0xdcb077,2,1);
        for(let i=0;i<40;i++){
            const k=(i/39-.5)*(w-.264);
            b.tube('solid',[V(k,.518,.33),V(k,.46,.419),V(k,.42,.417)],.007,4,i%2===0?0xebdebf:0xb99569);
        }
        b.orb('cloth',-.442,.557,-.09,.274,.105,.241,cerulean,12,7,.058);
        b.orb('cloth',-.667,.618,-.14,.214,.16,.241,0xdc884f,12,7,.061);
        silk(b,V(-.23,.521,.426),V(.44,.542,.401),.331,'fabric',0xefce97,18,0);
    });
}
function plant(b,x,y,z,r,rng,kind=0){
    const pot=terracotta[Math.floor(rng(0,terracotta.length))];
    const ht=r*1.44;
    const terr=tint(pot,.95);
    b.lathe('clay',x,y,z,[[.61*r,0],[.67*r,.12*r],[.698*r,.18*r],[.93*r,1.18*r],
        [r,1.19*r],[r,ht-.03*r],[.98*r,ht],[.865*r,ht],[.79*r,ht*.79],[0,ht*.79]],23,terr);
    b.lathe('stone',x,y,z,[[.825*r,.714*r],[.865*r,.79*r]],23,[1.2,1.5,1.74]);
    b.cylinder('bark',x,y+ht*.81,z,r*.824,.037,[.29,.25,.24]);
    for(let i=0;i<13;i++){
        const a=i*2.398;
        const j=rng(.78,1.33)*r;
        const len=(kind===0?1.47:2.41)*j;
        const t=V(x+cos(a)*.22*r,y+ht*.82,z+sin(a)*.22*r);
        const q=V(x+cos(a)*j*.67,y+ht*.92+.68*len,z+sin(a)*j*.67);
        const end=V(x+cos(a)*j*1.31,y+ht+len*.72,z+sin(a)*j*1.31);
        b.tube('twig',[t,q,end],[r*.038,r*.019,r*.01],4,[.32,.49,.18]);
        for(let n=0;n<(kind===0?4:6);n++){
            const dir=V(cos(a+2*n)*.83,rng(-.46,.721),sin(a+2*n)*.78);
            const o=q.clone().lerp(n===3?t:end,n===3?.58:n*.23);
            leaf(b,o,dir.multiplyScalar(j*(kind===0?1.31:.91)),V(sin(a),0,-cos(a)),j*.51,
                [rng(.48,1.),rng(.59,.87),rng(.46,1.)],rng(.13,.35));
        }
        if(kind===2){
            b.orb('solid',end.x,end.y,end.z,.037,.031,.043,i%3===0?0xcf3920:0xe27914,6,4);
        }
    }
}
function creeper(b,x,y,z,rng,length){
    for(let i=0;i<8;i++){
        const l=length*rng(.32,1.1);
        const k=x+rng(-.5,.5);
        const path=[];
        for(let j=0;j<15;j++){
            const t=j/14;
            const p=V(k+.15*sin(t*6+i*4),y-t*l,z+.045*cos(t*8.2+i));
            path.push(p);
            const s=j%2===0?1:-1;
            leaf(b,p,V(s*.097,-.135,.037),V(-s,.49,.04),.114,[.7,1,.78],.41);
            if(rng()>.7)b.orb('solid',p.x,p.y,p.z+.054,.056,.054,.049,0xc4495e,6,4);
        }
        b.tube('twig',path,.008,4,[.42,.43,.24]);
    }
}
function hanging(b,x,y,z,drop){
    b.tube('metal',[V(x,y,z),V(x,y-drop,z)],.0065,5,iron);
    y-=drop;
    b.lathe('metal',x,y,z,[[.012,-.48],[.042,-.426],[.018,-.399],[.128,-.35],[.133,-.317],[.05,-.278],[.05,-.128],[.164,-.097],[.074,-.024],[.026,.022]],8,brass);
    b.lathe('lamp',x,y,z,[[.091,-.328],[.125,-.138],[.111,-.108]],8,0xffb861);
    for(let i=0;i<6;i++){
        const a=i*TAU/6;
        b.tube('metal',[V(x+.095*sin(a),y-.329,z+.095*cos(a)),V(x+.14*sin(a),y-.106,z+.14*cos(a))],.009,5,iron);
    }
}
function petals(b,rng){
    for(let i=0;i<380;i++){
        let x=rng(-5.37,5.37),z=rng(-6.12,6.12);
        if(i<167){
            const a=rng(0,TAU),r=1.174+rng()**2*1.44;
            x=treeBase.x+r*cos(a);z=treeBase.z+r*sin(a);
        }
        const pos=V(x,.005,z);
        if(pos.distanceTo(pool)<1.57||pos.distanceTo(treeBase)<1.12||pos.distanceTo(V(-.39,0,2.37))<.09)continue;
        // Keep the path of the image through the hero aperture legible.
        const line=x<1.42||x>5.16?Infinity:traceZ(x);
        if(Math.abs(z-line)<.218){
            const off=z<line?-.237:.237;
            pos.z=z=line+off;
        }
        const a=rng(0,TAU),sz=rng(.03,.17);
        const key=rng(0,1);
        if(key<.44){
            const c=key>.22?[2.14,.86,.22]:[2.36,.48,.28];
            leaf(b,pos,V(cos(a)*sz,rng(.001,.019),sin(a)*sz),V(-sin(a),.028,cos(a)),sz*.685,c,0,'fallen');
        }else{
            const bend=rng(.0,.006);
            if(Math.abs(z-line)>.185)
                b.orb('solid',x,.004,z,.029*sz*4,.004,.013,key>.6?0xdba841:0xbd5620,9,5,bend);
        }
    }
    for(let j=0;j<29;j++){
        const a=rng(0,TAU),r=rng(.61,1.164);
        const x=pool.x+r*sin(a),z=pool.z+r*cos(a);
        const l=rng(.009,.026);
        // A few marigold and rose petals curl around the meniscus. The
        // three local attributes encode the same flow for every point of
        // a petal. The root stays in the water as its two lobes turn up.
        const g=b.use('petal'),rot=a*3.18,seed=j*.611;
        const colour=j>9?(j%2===0?0xff961a:0xfdb732):0xe33b39;
        const at=(t,f)=>{
            const width=(.29+.71*Math.sqrt(Math.max(0,sin(PI*t))))*(j>9?.46:.78);
            const u=1.98*(t-.5)*l,v=f*width*l;
            const tip=t*t*(.12+.078*f*f);
            return V(x+cos(rot)*u-sin(rot)*v,waterLevel+.0011+l*(tip+.186*f*f+.07*f),z+sin(rot)*u+cos(rot)*v);
        };
        for(let line=0;line<=9;line++){
            const t=line/9;
            for(let k=0;k<=6;k++){
                const f=k/3-1;
                const n=V().crossVectors(at(t,f+.019).sub(at(t,f-.019)),at(Math.min(1,t+.016),f).sub(at(Math.max(0,t-.016),f))).normalize();
                const weight=(1.+.32*t-.21*f*f+.21*cos(f*11.4))*(.78+.22*sin(seed+.39));
                const m=b.point(g,at(t,f),n,t,.5*f+.5,tint(colour,weight),seed);
                if(line&&k)g.idx.push(m-8,m-7,m,m-8,m,m-1);
            }
        }
    }
}
export const terracePots=[[-4.91,-4.92,.336,2],[-4.81,-3.38,.242,1],[-4.63,-3.02,.169,0],
        [4.43,-5.62,.278,2],[3.32,-5.29,.385,1],[3.66,-4.99,.166,2],[-2.15,-5.37,.235,1],
        [1.39,-5.52,.218,2],[4.97,.68,.309,0],[4.88,1.25,.235,1],[4.61,1.21,.192,2],
        [4.54,4.32,.236,0],[-4.96,4.73,.367,1],[-4.68,4.18,.244,2],[-3.86,4.85,.197,0]];
export function objects(material,compact=false){
    const b=new Batch(compact),rng=seeded(28399);
    petals(b,rng);
    b.sub(0,0,-Z-1.61,.0,()=>clothes(b,roof,0));
    b.sub(-X-1.89,0,.52,PI/2,()=>clothes(b,roof,1));
    b.sub(-X-.31,0,0,PI/2,()=>clothes(b,deck,2));
    silk(b,V(-4.18,deck+.86,-Z+.34),V(-3.15,deck+.86,-Z+.34),1.43,'fabric',0xf9dabc,9,.74);
    silk(b,V(3.61,deck+.947,-Z+.27),V(4.62,deck+.947,-Z+.27),1.72,'cloth',0xc06839,18,.14);
    bench(b,-4.78,1.56,PI/2-.072,2.19);
    bench(b,4.77,-3.73,-PI/2-.053,1.99);
    b.sub(-4.17,0,-4.83,.19,()=>{
        b.cylinder('timber',0,.01,0,.28,.51,0xdaab71,12,.226);
        b.cylinder('timber',0,.52,0,.36,.069,0xe6be93,18);
        urn(b,.074,.59,0,.127,0xc29550,'metal');
        wheel(b,'metal',-.159,.59,.046,.051,[[0,0],[.66,0],[.74,.067],[.78,.188],[.97,2.18],[.98,2.47],[1.05,2.518],[1.03,2.56],[.945,2.55],[.906,2.414],[.715,.28],[.48,.24],[0,.23]],36,0xaca795);
        b.cylinder('solid',-.159,.603,.046,.04,.062,0x401914,26,.043);
        urn(b,.48,0,.489,.225);
        urn(b,.719,0,-.083,.316,0xc37944);
    });
    for(const [x,z,r,k] of terracePots){
        plant(b,x,0,z,r,rng,k);
    }
    // Monsoon pots on the balcony, a fading spray of bougainvillea.
    for(let i=0;i<4;i++){
        const L=i%2===0?X:Z;
        b.frame([0,X,0,-X][i],0,[-Z,0,Z,0][i],-i*PI/2);
        for(let j=0;j<4;j++){
            const x=rng(-L+.38,L-.38);
            b.box('timber',x,deck+.34,.454,.52,.064,.614,0xab8667);
            b.tube('metal',[V(x,deck+.051,.187),V(x,deck+.303,.623)],.021,5,0x604228);
            plant(b,x,deck+.37,.56,rng(.117,.219),rng,j%3);
        }
        if(i!==2)creeper(b,i===0?4.71:-2.16,deck+.72,.816,rng,i===1?2.29:1.41);
        for(let n=-2;n<3;n++){
            if(i===2&&n===0)continue;
            const x=n*L*.4;
            if(n%2===0&&!(i===1&&n===0))hanging(b,x,3.93,-.963,n===0?.72:.96);
            if((i*5+n)%4===0&&!(i===1&&Math.abs(n)<=1)){
                for(const s of [-1,1]){
                    silk(b,V(x+s*.86,3.04,-1.82),V(x+s*.39,3.067,-1.81),2.67,'cloth',
                        n===0?0xb8884a:0xe2d3bd,14,s*.33);
                }
                b.box('timber',x,3.102,-1.815,1.847,.088,.099,0xd4b28a);
            }
        }
        if(i===1||i===3){
            const k=i===1?-1:1;
            b.box('indigo',k*2.66,1.531,-.326,2.315,2.766,.099,0x99a594);
            b.face('jalli',k*2.66,1.74,-.261,2.025,1.833,0xbc8a5b,4,4);
            b.box('timber',k*2.66,.718,-.23,2.346,.135,.19,0xa87346);
            b.box('timber',k*2.66,2.741,-.23,2.346,.135,.19,0xa87346);
        }
        for(const s of [-1,1]){
            b.tube('metal',[V(s*(L-.22),.135,.27),V(s*(L-.22),3.68,.31),V(s*(L-.132),4.1,.58),V(s*(L-.132),7.62,.41)],.028,7,0x634431);
        }
        if(i===0){
            garland(b,V(-1.156,2.583,.304),V(-.06,2.832,.301),.269,18,rng);
            garland(b,V(-.06,2.832,.301),V(1.156,2.583,.304),.276,18,rng);
            garland(b,V(-.055,2.842,.314),V(-.025,2.51,.311),.012,6,rng,true);
        }
    }
    b.frame();
    return b.build(material);
}
