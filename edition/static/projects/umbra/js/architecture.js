import {Batch,tint} from './mason.js';
import {seeded} from './common.js';
import {V,PI,TAU,DEG,clamp,mix} from './astronomy.js';

const {sin,cos,pow,abs}=Math;
export const X=5.9, Z=6.65, deck=4.13, roof=7.89;
export const treeBase=V(-2.32,.19,-.70),pool=V(1.81,0,-.54),waterLevel=.353;
const pale=[1.13,1.09,1], red=[.86,.65,.56], red2=[.63,.43,.36];
const pearl=[1.19,1.64,2.03],gold=0xb68a4c, brass=0xb98d44,bronze=0x765032;
const teak=0xb7a58e,sepia=0xb48a65,black=0x30241a;
const frameTone=0x674631;
function mould(b,x,y,z,w,material,profile,color){
    for(const [height,level,depth,mul=1] of profile){
        b.box(material,x,y+level,z,w,height,depth,tint(color,mul));
    }
}
function profileStrip(b,material,x,y,z,rise,rad,low,high,depth,tint,sides=11,approx=6){
    // Cusped arch extruded along the inner facade normal. Construct the
    // archivolt from *offset* copies of the same local circular lobes.
    const count=sides*approx;
    function path(i,expand,d){
        const t=i/count,u=PI*t;
        const indent=rad*(.056*Math.pow(Math.max(0,sin((i%approx)/approx*PI)),.64));
        const x1=-cos(u)*(rad+expand+indent);
        const y1=sin(u)*(rise+expand+indent)*(1.-.13*abs(cos(u)));
        return V(x+x1,y+y1,z+d);
    }
    for(let i=0;i<count;i++){
        const p=path(i,low,depth/2),q=path(i+1,low,depth/2);
        const a=high===null?V(p.x,y+rise+.27,p.z):path(i,high,depth/2);
        const c=high===null?V(q.x,y+rise+.27,q.z):path(i+1,high,depth/2);
        const s=.58;
        b.quad(material,p,q,c,a,tint,[p.x*s,p.y*s,q.x*s,q.y*s,c.x*s,c.y*s,a.x*s,a.y*s],V(0,0,1));
        if(depth>0){
            const P=p.clone();P.z-=depth;
            const Q=q.clone();Q.z-=depth;
            b.quad(material,q,p,P,Q,tint);
            if(high===null){
                const A=a.clone();A.z-=depth;
                const C=c.clone();C.z-=depth;
                b.quad(material,Q,P,A,C,tint,[Q.x*s,Q.y*s,P.x*s,P.y*s,A.x*s,A.y*s,C.x*s,C.y*s],V(0,0,-1));
            }else{
                const A=a.clone();A.z-=depth;const C=c.clone();C.z-=depth;
                b.quad(material,a,c,C,A,tint);
            }
        }
    }
}
function scallop(b,x,y,z,w,rise,m,wall,trim,side=9){
    const r=w*.5;
    profileStrip(b,m,x,y,z,rise,r,0,null,.40,wall,side);
    profileStrip(b,'stone',x,y,z+.211,rise,r,-.04,.106,.065,trim,side);
    profileStrip(b,'stone',x,y,z+.247,rise,r,-.063,-.014,.045,pearl,side);
    profileStrip(b,'stone',x,y,z+.252,rise,r,.060,.093,.045,pearl,side);
    profileStrip(b,'stone',x,y,z+.263,rise,r,.007,.042,.025,tint(trim,.81),side);
}
function pillar(b,x,y,z,h,upper=false){
    const stone=upper?'timber':'stone';
    const tint1=upper?0xe5cebd:[1.02,.96,.91];
    const r=upper?.128:.165;
    const profile=[[r*1.38,.135],[r*1.4,.23],[r*1.55,.245],[r*1.39,.267],
        [r*1.29,.30],[r*1.22,.319],[r*1.32,.332],[r*1.25,.37],[r,.46],
        [r*1.12,.49],[r*1.12,.526],[r,.55],[r*.92,h-.56],[r*1.04,h-.53],
        [r*1.07,h-.5],[r,h-.48],[r*1.29,h-.40],[r*1.32,h-.36],
        [r*1.09,h-.33],[r*1.45,h-.262],[r*1.5,h-.24]];
    b.lathe(stone,x,y,z,profile,8,tint1,PI/8);
    for(const [ht,w,l,c] of [[.16,r*2.9,.08,tint1],[.048,r*3.05,.166,upper?teak:pearl],
        [.067,r*3.06,h-.218,tint1],[.11,r*3.56,h-.138,tint1],[.108,r*3.95,h-.045,tint1]]){
        b.box(stone,x,y+l,z,w,ht,w,c);
    }
    for(let i=0;i<8;i++){
        const a=i*PI/4;
        b.orb(stone,x+r*1.07*sin(a),y+h-.379,z+r*1.07*cos(a),r*.26,.071,r*.28,upper?teak:pearl,5,3);
    }
    if(!upper){
        for(let i=0;i<8;i++){
            const a=i*PI/4;
            b.tube(stone,[V(x+sin(a)*r*.92,y+.54,z+cos(a)*r*.92),V(x+sin(a)*r*.849,y+h-.51,z+cos(a)*r*.849)],[.026,.024],5,tint1);
        }
    }
}
function door(b,x,y,z,w,h,id,rng){
    const upper=y>3.9;
    const family=(id*13+(upper?5:0))%7;
    const main=id===2&&!upper;
    const blue=id%4===2||id===17&&!upper;
    const mat=blue?'indigo':'timber',tone=blue?0xffe3b9:0xd1b995;
    const patina=rng(.87,1.33);
    const shade=tint(blue?[1.03,1.16,1.1]:[1.47,1.32,1.07],patina);
    const open=upper?id===4||id===15:id===3||id===13||id===16;
    const screen=!open&&!main&&[0,4].includes(family);
    const simple=family===3||family===1;
    const ringSize=main?1.11:family===0?.73:rng(.76,1.06);
    const ht=h-.18;
    const jamb=main?pearl:family%3===1?[.75,.46,.33]:red;
    const pad=family===4||family===1;
    // A white stone threshold backed by the room plane. Each leaf is
    // hung from its outer edge and may swing a different distance.
    b.box('stone',x,y+.04,z+.061,w+.38,.078,.52,pearl);
    if(open)b.face('room',x,y+h/2,z+.036,w+.018,h,id===13?0x71a499:0xe0aa5a);
    else b.box('solid',x,y+h/2,z+.012,w+.12,h,.045,0x1d1615);
    for(const sign of [-1,1]){
        const xx=x+sign*(w/2+.063);
        b.box('stone',xx,y+h*.5,z+.069,.202,h,.205,jamb);
        b.box('stone',xx+sign*.102,y+h*.5,z+.093,.042,h,.229,main?red2:pearl);
        b.box(mat,xx-sign*.096,y+h*.5,z+.124,.088,h,.19,tone);
        b.box('stone',xx,y+.236,z+.079,.264,.34,.248,red2);
        b.box('stone',xx,y+h-.095,z+.07,.27,.19,.25,red2);
        if(main||family===4){
            b.face('carving',xx+sign*.017,y+h*.545,z+.178,.108,h-.648,pale,.81,11);
            for(const k of [-1,1])b.box('stone',xx+sign*.017+.052*k,y+h*.545,z+.177,.017,h-.64,.038,red2);
        }
        const dw=w*.49,hinge=x+sign*dw;
        const tilt=sign<0?(id===3?.97:.63):(id===13?.96:.316);
        b.sub(hinge,y+.085,z+.045,open?sign*tilt:0,()=>{
            const c=-sign*dw*.50;
            b.box(mat,c,ht/2,0,dw,ht,.075,shade);
            const count=simple?2:family===6&&upper?4:3;
            for(let i=0;i<count;i++){
                const ch=ht*.895/count,cy=(i+.5)*ht/count;
                const wd=dw-.162;
                b.box(mat,c,cy,.046,dw-.10,ch,.051,tint(shade,.6));
                b.box(mat,c,cy,.086,wd,ch-.067,.050,tint(shade,1.14));
                if(screen&&i===count-1){
                    b.face('solid',c,cy,.113,wd-.032,ch-.089,0x281b11);
                    b.face('jalli',c,cy,.12,wd-.038,ch-.1,0xc88749,2,2);
                    for(let j=-1;j<=1;j+=2)b.box(mat,c+wd*.446*j,cy,.116,.038,ch-.04,.027,tone);
                }else if(simple||family===6&&!main){
                    for(const sign of [-1,1]){
                        b.box(mat,c,cy+(ch*.5-.089)*sign,.119,wd-.049,.03,.024,tone);
                        b.box(mat,c+(wd*.5-.051)*sign,cy,.115,.023,ch-.15,.028,tone);
                    }
                    b.box(mat,c,cy,.118,wd-.178,ch-.261,.025,tint(shade,.78));
                    if(i===count-1&&family===1)b.face('carving',c,cy,.133,wd-.194,wd-.194,tone);
                }else{
                    const side=main&&i!==1?wd-.06:Math.min(ch-.102,wd-.012);
                    b.face('rosette',c,cy,.115,side,side,tint(tone,main?1.66:1.16));
                    if(main){
                        for(const s of [-1,1]){
                            b.box(mat,c,cy+s*(ch/2-.067),.116,wd-.016,.025,.02,tone);
                            b.box(mat,c+s*(wd/2-.021),cy,.116,.021,ch-.14,.019,tone);
                            b.face('carving',c,cy+s*.241,.13,.292,.064,0xc27b47,3,1);
                        }
                    }
                }
                b.box(mat,c,cy-ch*.5,.063,dw,.035,.072,tone);
                if(!upper||main)for(const s of [-1,1]){
                    b.orb('metal',c+s*(dw*.5-.049),cy,.065,.022,.022,.02,brass,6,3);
                }
            }
            b.box(mat,-sign*(dw-.026),ht/2,.07,.048,ht,.08,tone);
            const cx=c-sign*dw*(pad?.288:.19),yh=ht*.49;
            const r=ringSize;
            if(pad){
                // A less formal handle on the shuttered rooms.
                for(const k of [-1,1]){
                    b.box('metal',cx,yh+k*.121,.124,.081,.071,.011,bronze);
                    b.tube('metal',[V(cx,yh+k*.121,.114),V(cx,yh+k*.121,.182)],.016,6,gold);
                }
                b.tube('metal',[V(cx,yh-.151,.182),V(cx,yh+.151,.182)],.018,7,brass);
            }else{
                const detail=main&&!b.compact;
                b.orb('metal',cx,yh,.122,.063*r,.063*r,.012,brass,detail?18:9,detail?6:4);
                b.orb('metal',cx,yh,.146,.029*r,.029*r,.039,gold,detail?14:8,detail?9:4);
                if(detail)for(let j=0;j<8;j++){
                    b.orb('metal',cx+sin(j*PI/4)*.049*r,yh+cos(j*PI/4)*.049*r,.133,.006,.006,.005,gold,6,4);
                }
                const ring=[],segments=detail?34:upper?14:20;
                for(let i=0;i<=segments;i++){
                    const a=i*TAU/segments;
                    ring.push(V(cx+sin(a)*.063*r,yh-.064*r+cos(a)*.077*r,.166+.006*cos(a)));
                }
                b.tube('metal',ring,.010*r,detail?9:6,brass);
            }
        });
    }
    if(!upper&&!open&&(id===4||id===11||id===15)){
        b.box('metal',x,y+1.077,z+.229,.367,.044,.026,bronze);
        for(const u of [-.159,-.042,.047,.139])b.box('metal',x+u,y+1.077,z+.216,.021,.09,.062,brass);
        b.tube('metal',[V(x-.068,y+1.1,z+.245),V(x-.068,y+1.014,z+.245)],.01,5,gold);
    }
    b.box('stone',x,y+h+.11,z+.074,w+.51,.214,.235,jamb);
    b.box('stone',x,y+h+.246,z+.102,w+.59,.075,.32,pearl);
    b.face('carving',x,y+h+.106,z+.197,w+.42,.161,pale,Math.round(w*2.2),.5);
    b.face('jalli',x,y+h+.49,z+.061,w,.41,tint(pearl,.79),3,1);
    b.face('solid',x,y+h+.49,z+.017,w,.41,black);
    b.box('timber',x,y+h+.696,z+.077,w+.1,.055,.117,teak);
    if(main||family===6){
        b.box('stone',x,y+h+.74,z+.139,w+.582,.063,.392,red2);
        for(const side of [-1,1]){
            b.box('stone',x+side*(w*.5+.053),y+h+.482,z+.108,.108,.398,.194,jamb);
            b.box('stone',x+side*(w*.5+.115),y+h+.564,z+.134,.063,.252,.18,pearl);
        }
    }
}

function rail(b,x,y,z,w,id){
    const mat=id%2===1?'timber':'stone';
    const c=mat==='stone'?red2:teak;
    b.box(mat,x,y+.064,z,w,.128,.146,c);
    b.box(mat,x,y+.76,z,w,.11,.142,c);
    b.box(mat,x,y+.841,z,w+.04,.066,.191,tint(c,1.22));
    b.box(mat,x,y+.676,z,w,.048,.134,tint(c,.78));
    if(id%3!==0){
        b.face('jalli',x,y+.396,z+.019,w,.568,mat==='timber'?0x8d6347:0xc58963,4,1);
        for(let i=-1;i<=1;i++)b.box(mat,x+i*w*.25,y+.396,z,.053,.557,.127,c);
    }else{
        for(let i=0;i<12;i++){
            const u=x+w*((i+.5)/12-.5);
            b.lathe(mat,u,y+.096,z,[[.051,0],[.036,.1],[.06,.163],[.021,.34],[.04,.4],[.024,.46],[.052,.6]],6,c);
        }
    }
}
function brackets(b,x,y,z,tone){
    b.box('timber',x,y-.083,z+.17,.17,.17,.84,tone);
    b.box('timber',x,y-.21,z+.17,.137,.102,.54,teak);
    b.box('timber',x,y-.34,z+.074,.133,.192,.34,tone);
    b.tube('timber',[V(x,y-.54,z+.05),V(x,y-.318,z+.18),V(x,y-.244,z+.332),V(x,y-.138,z+.501)],[.046,.061,.071,.045],6,teak);
    b.orb('timber',x,y-.206,z+.53,.054,.079,.053,tone,8,5);
}
// An upstairs landing. A pair of picture hooks, cotton cord, a walnut
// moulding, aged brass slips and a single, glazed folio on paper.
function evening(b){
    const w=.515,h=w*1.375,a=w*.5,c=h*.5;
    b.sub(-3.459,5.61,-2.37,0,()=>{
        b.box('timber',0,0,.019,w+.061,h+.061,.037,0x8a6b53);
        b.face('folio',0,0,.038,w,h,[1.82,1.97,2.16]);
        for(const i of [-1,1]){
            b.tube('solid',[V(i*.209,c+.008,.016),V(.018,c+.158,.014)],.0025,6,0x82664a);
            for(const [m,offset,d,t,k] of [
                ['metal',.002,.042,.005,gold],['timber',.013,.045,.021,0xad9371],
                ['metal',.022,.048,.0031,brass],['timber',.0275,.041,.008,0x998269]
            ]){
                b.box(m,i*(a+offset),0,d,t,h+offset*2+t,.015,k);
                b.box(m,0,i*(c+offset),d,w+offset*2-t,t,.015,k);
            }
            for(const j of [-1,1]){
                b.orb('metal',i*(a+.012),j*(c+.012),.054,.0057,.0057,.0037,brass,8,6);
            }
        }
        b.orb('metal',.018,c+.154,.015,.0094,.0094,.006,bronze,11,8);
    });
}
function elevation(b,side,rng){
    const isBack=side%2===0,L=isBack?X:Z,step=L*2/5;
    const z=0;
    const wall=side===0||side===1?'lime':'ochre';
    const wc=side===0?[1.04,.99,.94]:side===1?[.95,.89,.81]:side===2?[.91,.87,.879]:[1.05,1.1,1.06];
    const under=side%2===0?red:red2;
    const green=side===1||side===2;
    // Shaded gallery behind the open, cusped arcade.
    b.box('paving2',0,.049,-1.40,2*L+5.1,.23,3.03,pale);
    b.box('stone',0,.068,.19,2*L+.32,.135,.32,[1,.91,.73]);
    b.box('stone',0,.052,.385,2*L-.16,.095,.24,pearl);
    b.box(wall,0,4.07,-2.59,2*L+5.1,8.12,.43,wc);
    if(side===1){
        evening(b);
        const l=L+2.55;
        for(const [low,hi] of [[-l,-2.61],[3.67,l]]){
            b.box('timber',(low+hi)*.5,deck-.16,-1.019,hi-low,.25,3.04,0x9d8372);
            b.box('paving2',(low+hi)*.5,deck-.037,-1.02,hi-low,.074,3.17,pale);
            b.box('stone',(low+hi)*.5,roof-.14,-1.048,hi-low,.28,2.99,wc);
        }
        b.box('timber',.53,deck-.082,.12,6.28,.164,.724,teak);
        b.box('stone',.53,roof-.14,-.408,6.28,.28,1.588,wc);
    }else{
        b.box('timber',0,deck-.16,-1.019,2*L+5.1,.25,3.04,0x9d8372);
        b.box('paving2',0,deck-.037,-1.02,2*L+5.1,.074,3.17,pale);
        b.box('stone',0,roof-.14,-1.048,2*L+5.1,.28,2.99,tint(wc,.9));
    }
    const start=2.34,rad=step*.5-.202;
    for(let i=0;i<=5;i++){
        const x=-L+step*i;
        if(i!==5){
            pillar(b,x,.152,0,start-.152);
            pillar(b,x,deck,.126,1.981,true);
        }
        b.box(wall,x,3.12,z,.41,1.57,.4,wc);
        b.box(wall,x,6.89,.126,.39,1.56,.35,wc);
        b.box('stone',x,3.19,.211,.052,1.48,.047,tint(under,.84));
        brackets(b,x,deck-.024,.135,0xbb9d7b);
        brackets(b,x,roof-.086,.066,teak);
        if(i===5)break;
        const xx=x+step/2;
        const id=side*5+i;
        const bay=i===2 && side!==3;
        if(side!==1||Math.abs(xx)>3.68){
            door(b,xx,.193,-2.358,1.29+(.15*(i%2)),2.422,id,rng);
            door(b,xx,deck,-2.375,1.281,2.206,id+1,rng);
        }else{
            // Three arched niches follow the upper flight, another three
            // admit lamplight from the small rooms beneath the stair.
            for(const v of [0,1]){
                const u=v?Math.max(-1.55,Math.min(2.04,xx*.68)):xx;
                const y=v?deck+.88+(.94+u*.59):1.08;
                const z=-2.369;
                b.box('stone',u,y+.31,z,.672,.899,.065,pearl);
                b.face('timber',u,y+.25,z+.043,.573,.673,0x735438);
                b.face('jalli',u,y+.28,z+.054,.516,.67,0xbb844e,2,2);
                profileStrip(b,'stone',u,y+.382,z+.042,.28,.262,-.01,null,.074,pearl,7);
                profileStrip(b,'stone',u,y+.382,z+.10,.28,.262,-.025,.039,.055,red2,7);
                for(const s of [-1,1]){
                    b.box('stone',u+s*.268,y+.151,z+.101,.061,.48,.047,red);
                }
                mould(b,u,y-.085,z+.061,.694,'stone',[[.081,0,.17],[.046,-.062,.11]],red);
            }
        }
        // Saturated stone ribs against limewash and a thin tile frieze.
        scallop(b,xx,start,z,rad*2,1.127,wall,wc,under,9);
        scallop(b,xx,deck+1.98,.126,(rad+.011)*2,1.,wall,tint(wc,1.07),red2,9);
        if(!bay||side!==0)rail(b,xx,deck,.175,step-.14,side);
        for(let j=-1;j<=1;j+=2){
            const u=xx+j*rad*.839;
            b.face('carving',u,3.412,.214,.22,.22,tint(pale,.8));
            b.face('carving',u,7.09,.349,.193,.193,tint(pale,.77));
        }
        for(let j=0;j<3;j++){
            const u=x+step*(j+.5)/3;
            brackets(b,u,deck-.07,.024,0xc1a78e);
            if(side!==1||u< -2.8||u>3.7)b.box('timber',u,roof-.29,-.935,.14,.142,3.2,teak);
        }
        // Some upper rooms close with full-height pierced shutters.
        if(id===1||id===3||id===7||id===18||id===12){
            b.face('jalli',xx,deck+1.53,-.127,step-.27,2.84,0xbf9d81,4,5);
            for(let j=-1;j<=1;j++)b.box('timber',xx+j*.28*step,deck+1.55,-.085,.06,2.93,.088,teak);
        }
    }
    for(const [y,ht,d,za,c] of [[3.841,.28,.46,0,wc],[7.54,.303,.46,.09,wc]]){
        b.box(wall,0,y,za,L*2+.39,ht,d,c);
        b.face('carving',0,y+.03,za+d*.5+.006,L*2,.175,tint(pale,.84),Math.round(L*3.1),.48);
    }
    for(const h of [deck,roof]){
        mould(b,0,h,h===deck?.15:.087,2*L+.40,'stone',[
            [.063,-.487,.45,.84],[.082,-.421,.52,1.23],[.056,-.35,.52,.86],
            [.145,-.168,.78,.96],[.057,-.074,.85,1.22],[.050,-.027,.94,.86]],red);
        b.box('stone',0,h-.158,.554,L*2+.35,.056,.037,pearl);
        b.box('stone',0,h-.307,.333,L*2+.33,.055,.043,red2);
    }
    // Low roof parapet with crenellated coping. The west opening is a stair.
    for(let i=0;i<5;i++){
        const xx=-L+step*(i+.5);
        b.box('stone',xx,roof+.09,.0,step,.18,.231,red);
        if(i!==2||side%2!==0){
            b.face('jalli',xx,roof+.372,0,step,.435,0xdaae8a,5,1);
            b.box('stone',xx,roof+.632,0,step,.12,.292,pearl);
        }
        b.box('stone',xx-step*.5,roof+.371,0,.218,.744,.218,red);
        b.orb('stone',xx-step*.5,roof+.814,0,.128,.161,.128,pearl,8,6);
    }
    b.box('stone',0,roof+.35,-2.435,L*2+4.9,.7,.248,red);
    b.box('stone',0,roof+.725,-2.43,L*2+5,.092,.325,pearl);
}
function window(b){
    // A central jharokha with a projecting carved wooden canopy and shutters.
    const y=deck,w=2.49;
    b.box('timber',0,y+.04,.67,w,.152,1.17,0xcba684);
    mould(b,0,y,.76,w+.07,'timber',[[.085,.182,1.071],[.099,.262,1.094],[.112,.831,1.1],[.075,.923,1.129]],0xc1a682);
    for(let i=-2;i<=2;i++){
        b.box('timber',i*.48,y+1.46,1.132,.105,2.39,.12,0xe0b682);
        b.box('timber',i*.48,y+2.674,1.132,.201,.175,.21,0xc69c6a);
        b.face('rosette',i*.48,y+.56,1.216,.43,.455,[1.1,1.21,1.09]);
        if(i!==2){
            b.face('jalli',i*.48+.24,y+1.76,1.079,.465,1.65,0x8a6a46,1,4);
            b.face('carving',i*.48+.24,y+2.66,1.252,.359,.212,0xdfb06e);
        }
        b.tube('timber',[V(i*.493,y-.823,.179),V(i*.493,y-.415,.46),V(i*.493,y-.231,.908),V(i*.493,y+.05,1.146)],.075,7,0xb8a58b);
    }
    for(const s of [-1,1]){
        b.box('indigo',s*1.14,y+1.47,.631,.154,2.69,1.04,0xe8dbc5);
        b.box('timber',s*1.23,y+1.478,.68,.045,2.68,1.15,teak);
    }
    b.box('timber',0,y+2.803,.641,2.89,.186,1.58,0xcba17c);
    b.box('indigo',0,y+2.924,.641,2.98,.086,1.64,0xbbdaba);
    b.face('carving',0,y+2.78,1.452,2.85,.124,0xe3c38b,7, .5);
    b.box('stone',0,y+3.02,.676,3.1,.105,1.65,red);
    for(let i=-5;i<=5;i++)b.orb('timber',i*.251,y+2.61,1.427,.056,.125,.056,sepia,6,5);
}
function chhatri(b,x,z){
    const r=.88,y=roof;
    b.lathe('stone',x,y,z,[[1.26,0],[1.24,.166],[1.186,.19],[0,.19]],8,red,PI/8);
    for(let i=0;i<8;i++){
        const dx=x+Math.cos(i*PI/4)*r,dz=z+Math.sin(i*PI/4)*r;
        b.lathe('stone',dx,y+.19,dz,[[.123,0],[.121,.144],[.07,.254],[.061,1.74],[.103,1.88],[.128,1.94]],8,pearl);
    }
    b.lathe('stone',x,y+2.1,z,[[0,0],[1.126,0],[1.17,.16],[1.337,.201],[1.34,.25],[.899,.379]],8,red,PI/8);
    b.lathe('lime',x,y+2.4,z,[[.92,0],[.781,.254],[.812,.435],[.773,.60],[.673,.813],[.513,.989],[.206,1.143],[.097,1.301],[0,1.408]],20,pale);
    b.lathe('metal',x,y+3.66,z,[[.121,0],[.158,.135],[.06,.238],[.061,.321],[.12,.366],[.025,.429],[.01,.721]],10,brass);
}
function fountain(b){
    const {x,z}=pool;
    let ring=(p,c,mat='stone')=>b.lathe(mat,x,0,z,p,8,c,PI/8);
    ring([[0,0],[1.62,.003],[1.62,.088],[1.591,.114],[1.54,.117],[1.54,.15],[1.475,.166],[1.458,.25],[1.421,.284],[1.42,.363]],red);
    ring([[1.421,.245],[1.449,.277],[1.493,.331],[1.492,.382],[1.545,.392],[1.544,.455],[1.494,.485],[1.308,.485],[1.28,.456],[1.278,.408],[1.30,.395],[1.31,.343],[1.292,.177],[0,.164]],pearl);
    ring([[1.489,.487],[1.444,.487]],red2);
    ring([[1.354,.487],[1.334,.487]],red);
    ring([[1.531,.388],[1.507,.405],[1.546,.421]],red);
    b.lathe('stone',x,0,z,[[0,.3],[.30,.313],[.33,.386],[.245,.407],[.193,.445],[.19,.548],[.22,.57],[.174,.61],[.12,.645],[.092,.78],[.115,.859],[.18,.913],[.31,.962],[.325,1.01],[.29,1.034],[.1,.969],[0,.953]],20,pearl);
    b.lathe('metal',x,0,z,[[.09,.96],[.09,1.043],[.044,1.116],[.049,1.158],[.027,1.182],[0,1.182]],12,bronze);
    b.lathe('metal',x,0,z,[[.18,.58],[.21,.63],[.14,.665]],18,gold);
}
export function structure(ground,compact=false){
    const rng=seeded(9911);
    const b=new Batch(compact);
    b.floor('paving',0,0,0,X*2+1.05,Z*2+1,0xffffff,(X*2+1.05)/2.31,(Z*2+1)/2.31);
    for(let j=0;j<4;j++){
        const L=j%2===0?X:Z;
        const a=-j*PI/2;
        b.frame([0,X,0,-X][j],0,[-Z,0,Z,0][j],a);
        elevation(b,j,rng);outer(b,j);
        if(j===0)window(b);
        for(let k=0;k<4;k++){
            const zz=[.575,.639,.727,.798][k];
            b.floor(k===2?'carving':'stone',0,.002+k*.0003,zz,L*2-zz*2+.13,k===2?.13:.035,k===2?0xd4c7b4:k===3?red2:pearl,Math.round(L*5),.5);
        }
    }
    b.frame();
    for(const x of [-X-1.1,X+1.1])for(const z of [-Z-1.08,Z+1.08]){
        if(x*z>0)chhatri(b,x,z);
    }
    fountain(b);stairs(b);
    const {x,z}=treeBase;
    b.lathe('stone',x,0,z,[[1.209,.003],[1.208,.094],[1.13,.164],[1.12,.202],[1.194,.226],[1.187,.29],[1.11,.327],[.963,.322],[.93,.306],[.942,.274],[.97,.259],[.96,.024]],28,red);
    b.cylinder('bark',x,.017,z,.958,.179,[.44,.28,.212],24);
    return b.build(ground);
}

// West-to-east section through the stairwell. The low and high flights
// turn at the same landing. Navigation uses these exact run/rise numbers.
export const steps={start:3.67,end:-2.61,count:22,downX:6.651,upX:7.632};
export function stairElevation(x,z,y){
    const {start,end,count}=steps;
    const m=clamp((start-z)/(start-end));
    const mid=7.133;
    const floor=y<deck*.52?.164:y<deck+1.8?deck:roof;
    if(x<6.145||x>8.12||z>start+.05)return floor;
    if(z<end)return y>6.?roof:y<1.4?.164:deck;
    if(x<mid&&y<deck+.09)return .164+Math.ceil(m*count)/count*(deck-.164);
    if(x>=mid&&y>deck-.25)return deck+Math.ceil((1-m)*count)/count*(roof-deck);
    return floor;
}
function stairs(b){
    const {start,end,count,downX,upX}=steps;
    const run=(start-end)/count;
    for(const second of [false,true]){
        const x=second?upX:downX;
        const low=second?deck:.164;
        const rise=(second?roof-deck:deck-low)/count;
        for(let i=0;i<count;i++){
            const z=second?end+(i+.5)*run:start-(i+.5)*run;
            const y=low+(i+1)*rise;
            b.box('stone',x,y-.116,z,.988,.232,run+.009,tint(red,1+.12*Math.sin(i)));
            b.box('paving2',x,y-.026,z,.986,.051,run+.035,pearl);
            if(i%3===0)b.cylinder('metal',x-.444,y,z,.017,.822,bronze,5);
        }
        // Sloping stringers under the treads.
        const f=second?end:start,t=second?start:end;
        const n=low-.205,h=n+count*rise;
        b.quad('timber',V(x-.49,n,f),V(x+.49,n,f),V(x+.49,h,t),V(x-.49,h,t),teak);
        for(const s of [-1,1]){
            const a=x+s*.488;
            b.quad('stone',V(a,n-.064,f),V(a,n+.231,f),V(a,h+.231,t),V(a,h-.064,t),red2);
            b.tube('timber',[V(a,n-.046,f),V(a,h-.046,t)],.038,6,teak);
        }
        const p=V(x-.444,low+.829,second?end:start),q=V(x-.444,low+.829+count*rise,second?start:end);
        b.tube('timber',[p,q],.042,7,teak);
        b.tube('metal',[p.clone().add(V(0,-.44,0)),q.clone().add(V(0,-.44,0))],.017,6,bronze);
    }
    for(const z of [-2.51,.388,3.601]){
        b.box('timber',7.128,deck*.5,z,.103,deck,.093,teak);
    }
    b.box('timber',7.13,deck-.061,.48,.114,.142,6.12,0x94846e);
    b.face('jalli',7.15,deck+.56,3.653,.97,.946,0xc88050,2,2);
    b.box('stone',7.128,roof+.28,3.634,.11,.56,.11,pearl);
}
function outer(b,i){
    const span=(i%2===0?X:Z)+2.628;
    const base=-2.807;
    for(const h of [.44,.78,3.85,4.09,7.46,7.72,8.25]){
        b.box('stone',0,h,base,2*span,.111,.23,h>4?pearl:red2);
    }
    b.box('ochre',0,4.03,base+.031,2*span,8.04,.12,[.74,.77,.76]);
    for(let j=-3;j<=3;j++){
        const x=j*(2*span/7);
        b.box('stone',x+span/7,4.04,base-.09,.174,7.93,.22,red);
        for(const y of [1.01,4.94]){
            b.sub(x,y,base-.082,PI,()=>{
                b.box('stone',0,.96,0,1.36,2.16,.166,[.72,.72,.74]);
                b.box('timber',0,.967,.127,1.15,1.91,.067,0x5e4230);
                b.face('jalli',0,1.58,.166,1.137,.545,0xa7754d,2,1);
                for(const side of [-1,1]){
                    b.box((i+j)%3===0?'indigo':'timber',side*.262,.656,.168,.501,1.136,.084,0xf1dcbe);
                    b.box('stone',side*.593,.847,.203,.116,1.97,.124,red);
                }
                b.box('stone',0,-.051,.159,1.633,.13,.651,red);
                b.box('stone',0,2.067,.224,1.612,.158,.798,pearl);
                if(j%2===0){
                    b.box('stone',0,.236,.438,1.54,.56,.109,red2);
                    b.face('jalli',0,.617,.484,1.511,.331,0xdca870,3,1);
                    b.box('stone',0,.81,.503,1.583,.085,.13,pearl);
                }
            });
        }
    }
    if(i===2){
        b.box('timber',0,1.751,base-.329,2.137,3.521,.183,teak);
        for(const s of [-1,1])b.box('stone',s*1.135,1.602,base-.357,.221,3.203,.312,red);
    }
    // An aged, slightly off-white stone coping to ground the roofline.
    if(i!==1)b.box('paving2',0,roof+.003,-1.084,2*span,.038,3.041,pale);
}
