/** Small, inhabited edges of the roofs around the courtyard.
 * The city instancer handles the masonry. Only the nearest ropes and plants
 * use the same detailed meshes and wind as the house. Units are metres. */
import {V,PI} from './astronomy.js';
import {seeded} from './common.js';
import {leaf} from './peepal.js';

const dark=[39,37,31],iron=[66,63,55],reed=[105,74,42],stone=[191,174,143];
const tone=(c,f)=>c.map(t=>Math.min(240,t*f));

export function veranda(add,town,x,z,w,d,angle,h,col,k){
    const r=Math.hypot(x,z);
    if(r>58)return;
    const C=Math.cos(angle),S=Math.sin(angle);
    const relative=(a,b)=>[x+a*C+b*S,z-a*S+b*C];
    function side(axis,sign){
        const length=axis?d:w,depth=axis?w:d;
        const point=(u,v)=>axis?relative((depth*.5+v)*sign,u):relative(u,(depth*.5+v)*sign);
        const [cx,cz]=point(0,0);
        if(Math.hypot(cx,cz)>r+.1&&r>24)return;
        const rng=seeded((cx*4099+cz*1277+sign*16384)|0);
        const fine=Math.hypot(cx,cz)<21;
        const closest=fine&&Math.hypot(cx,cz)<16.65;
        const box=(u,y,v,width,height,thick,c,kind=3)=>add(...point(u,v),
            axis?thick:width,axis?width:thick,angle,height,...c,kind,y);
        const plaster=tone(col,rng(1.01,1.24));
        const tik=rng();
        const p=tik<.29?[92,137,132]:tik<.37?[163,108,83]:tone(plaster,.94);
        const height=k===0?.683:.221;
        // Coping, a projecting string course and the washed edge below it.
        box(0,h+height,-.075,length+.065,.065,.262,plaster);
        box(0,h-.095,.047,length+.08,.119,.227,p);
        box(0,h-.157,.068,length+.04,.064,.094,tone(p,.78));
        if(k===1)return;
        if(!fine&&r>32)return;
        const bays=Math.max(1,Math.floor(length/2.62+.5));
        const floors=Math.max(1,Math.floor(h/3.05+.5));
        const bay=length/bays,story=h/floors;
        const sill=h-story*.726;
        const cap=h-story*.271;
        const trim=rng()<.73?stone:tone(col,.73);
        const paint=tik<.58?[31,78,81]:[117,60,42];
        const jali=(tick,n)=>Math.abs(tick-(n-1)*.5)<n*.29;
        // Each facing household treats its roof edge a little differently.
        if(closest||rng()<.28){
            const die=closest&&rng()<.81;
            const rise=die?rng(.175,.31):.164;
            for(let b=0;b<=bays;b++){
                const u=(b-bays*.5)*bay;
                box(u,h+.03,-.096,.241,.655+rise,.255,p);
                box(u,h+.685+rise,-.096,.307,.052,.32,plaster);
                if(die&&b<bays){
                    const count=Math.floor(bay/.235);
                    for(let i=1;i<count;i++)box(u+i*bay/count,h+.743,-.07,.054,rise,.052,p);
                }
            }
            if(die)box(0,h+.703+rise,-.068,length,.089,.127,p);
            else{
                box(0,h+.773,-.052,length,.025,.026,iron);
                box(0,h+.847,-.052,length,.031,.028,iron);
            }
        }
        if(fine){
            const drain=(rng()<.5?1:-1)*(length*.5-.227);
            box(drain,.1,.095,.091,h+.129,.082,tone(plaster,.79));
            box(drain,h+.102,.161,.107,.127,.273,tone(plaster,.87));
            for(let j=h-.086;j>0;j-=1.43)box(drain,j,.093,.127,.055,.132,iron);
        }
        const shade=!fine||rng()<.54;
        const high=shade?cap+.056:cap;
        const balcony=fine&&length>5.9&&rng()<.48;
        if(balcony){
            const width=bay*Math.max(1,bays-2);
            box(0,sill-.075,.397,width+.2,.109,.82,plaster);
            box(0,sill+.629,.741,width,.053,.053,iron);
            box(0,sill+.132,.741,width,.036,.04,iron);
            for(let a=-width/2;a<width/2+.02;a+=width/Math.ceil(width/.163)){
                box(a,sill+.012,.741,.024,.63,.024,iron);
            }
            for(const s of [-1,1]){
                box(s*width/2,sill+.629,.381,.047,.053,.75,iron);
                box(s*width/2,sill-.015,.741,.061,.671,.063,iron);
                box(s*width/2,sill-.296,.226,.112,.238,.474,tone(trim,.78));
            }
        }
        for(let j=0;j<bays;j++){
            const u=(j+.5-bays*.5)*bay;
            const ww=.392*bay;
            if(fine||shade){
                box(u,high,.141,ww+.367,.084,.387,trim);
                box(u,high+.083,.073,ww+.223,.053,.223,tone(trim,.88));
                box(u,sill-.055,.059,ww+.217,.092,.16,trim);
                if(fine){
                    for(const s of [-1,1]){
                        box(u+s*ww*.428,high-.132,.133,.074,.137,.215,tone(trim,.68));
                        box(u+s*ww*.51,sill+.019,.019,.075,high-sill-.02,.061,tone(trim,.93));
                    }
                    if(rng()<.397){
                        const s=rng()<.5?-1:1;
                        // One panel folded back against the wall.
                        const shift=s*ww*.779;
                        box(u+shift,sill+.026,.058,ww*.471,cap-sill-.076,.063,paint);
                        box(u+shift,sill+.113,.098,ww*.38,cap-sill-.244,.018,tone(paint,.679));
                        for(const j of [.105,.479,.868])box(u+shift,sill+j*(cap-sill),.127,ww*.39,.047,.04,paint);
                    }else if(rng()<.33&&!jali(j,bays)){
                        // Timber, bamboo and the cooler grille under the chajja.
                        const top=cap-.135,bottom=top-.48;
                        box(u,bottom,.19,.743,.48,.41,[171,164,142]);
                        box(u,bottom+.048,.4,.652,.397,.034,[60,69,66]);
                        for(let e=0;e<6;e++)box(u,bottom+.068+.063*e,.43,.627,.024,.026,[139,149,137]);
                        for(const s of [-1,1])box(u+s*.274,bottom-.068,.215,.039,.068,.47,iron);
                    }
                }
            }
        }
        if(closest&&tik>.26){
            const off=(rng()<.5?1:-1)*length*.29;
            const len=Math.min(2.17,bay*.897);
            const top=h+1.81+rng(.07,.46);
            const col=tik<.57?[148,93,60]:tik<.76?[179,154,96]:[73,129,130];
            for(const s of [-1,1]){
                box(off+s*(len*.5-.042),h,-1.15,.053,top-h,.054,reed);
                box(off+s*(len*.5-.042),h+.679,-.094,.045,top-h-.68,.048,reed);
            }
            box(off,top,-.61,len+.25,.052,1.43,col);
            box(off,top-.057,.088,len+.25,.062,.047,tone(col,.75));
            for(let a=0;a<=8;a++)box(off+(a/8-.5)*len,top+.051,-.616,.037,.029,1.38,reed);
        }
        if(closest&&rng()<.89){
            const count=Math.floor(rng(2.41,5.17));
            const start=rng(-.394,.104)*length;
            for(let j=0;j<count;j++){
                const u=start+.43*j;
                const [a,b]=point(u,-.136);
                garden(town,a,h+.684,b,rng,u,axis,sign,j===0);
            }
        }
    }
    for(const dir of [-1,1]){
        side(false,dir);side(true,dir);
    }
}


function garden(b,x,y,z,rng,u,axis,sign,trailing){
    const c=rng()<.28?0x9b4a28:0xc16a3c;
    const a=rng(.11,.157),h=a*1.8;
    b.lathe('clay',x,y,z,[[a*.63,0],[a*.97,h*.81],[a*1.07,h*.82],[a*1.07,h],[a*.896,h],[a*.856,h*.935]],10,c);
    b.cylinder('solid',x,y+h*.884,z,a*.87,.018,0x422820,10);
    const flowers=rng()<.418;
    const stems=trailing?7:4;
    const bracts=[0xe25e79,0xbb194a,0xbb2948,0xe28b98];
    for(let i=0;i<stems;i++){
        const dir=rng(0,6.28),hang=trailing&&i>2;
        const length=rng(.19,.54)+(hang?.66:0.);
        const steps=hang?11:6;
        const path=[];
        for(let j=0;j<=steps;j++){
            const t=j/steps;
            const f=.16*t+.11*t*t;
            const back=sign*(.316*Math.min(1.,t*2.)+.061*Math.sin(t*6.));
            const px=hang&&axis?back:f*Math.cos(dir)+.039*Math.sin(t*11.);
            const pz=hang&&!axis?back:f*Math.sin(dir)+.03*Math.sin(t*9.);
            const py=hang?length*(t*.61-1.43*t*t):length*t-.13*t*t;
            const p=V(x+px,y+h*.925+py,z+pz);
            path.push(p);if(!j)continue;
            const a0=dir+j*2.49;
            for(let m=0;m<3;m++){
                const ang=a0+m*2.04;
                const d=V(Math.cos(ang),rng(-.77,.5),Math.sin(ang));
                const r=V(Math.sin(ang),rng(-.56,.54),-Math.cos(ang));
                leaf(b,p,d.multiplyScalar(rng(.113,.218)),r,rng(.083,.144),[rng(.78,1.5),rng(.68,1.58),.79],t*.56);
            }
            if(flowers&&j>steps*.72){
                for(let e=0;e<4;e++){
                    const o=p.clone().add(V(rng(-.053,.052),rng(.027,.093),rng(-.051,.047)));
                    b.orb('petal',...o.toArray(),.028,.026,.025,bracts[e],4,2);
                }
            }
        }
        b.tube('solid',path,.007,3,0x625226);
    }
}

export function cables(town){
    // Loop and branch once, then take up the slack to the service heads
    // attached to the neighbouring roofs. Never cross the flight path.
    const wire=(a,b,drop,r,phase,color)=>{
        const pts=[];
        for(let i=0;i<=18;i++){
            const u=i/18;
            const p=V(...a).lerp(V(...b),u);
            p.y-=4*u*(1-u)*drop;
            p.x+=.061*Math.sin(2*PI*u)*phase;
            pts.push(p);
        }
        town.tube('solid',pts,r,4,color);
    };
    const points=[[-12.64,10.53,6.54],[-10.7,10.01,13.86],[1.39,10.46,13.67],[11.16,11.22,13.73],[12.63,12.23,3.32],[12.74,11.24,-8.61],[10.06,11.56,-13.79]];
    for(const [i,[x,y,z]] of points.entries()){
        town.cylinder('solid',x,7.85,z,.034,y-7.66,iron.map(n=>n*n/65025),7);
        for(let j=0;j<2;j++)town.cylinder('solid',x,y-.165*j-.042,z,.064,.113,0xe4d8be,7);
        if(i===0)continue;
        const [a,h,b]=points[i-1];
        for(let j=0;j<2;j++)wire([a,h-.165*j,b],[x,y-.165*j,z],.162*i+.112*j,.0127,1.-j*.74,0x271c18);
        if(i===2||i===4||i===6){
            wire([a,h-.33,b],[x,y-.155,z],1.37,.0086,-1,0x2a201d);
            wire([x,y-.155,z],[x+.24,y-2.38,z-.04],.56,.013,-1,0x483a2c);
        }
    }
}


export function alley(add){
    const r=seeded(849620);
    const muted=[118,108,94],marble=[179,171,152],cane=[132,95,62];
    const frame=(x,z,a)=>{
        const c=Math.cos(a),s=Math.sin(a);
        return (u,v,y,w,d,h,tone,kind=8)=>{
            add(x+u*c+v*s,z-u*s+v*c,w,d,a,h,...tone,kind,y);
        };
    };
    const lot=frame(0,0,0);
    lot(0,0,-.135,288.,288.,.168,muted,7);
    // Shoulders and water channels below the high walls.
    for(const sign of [1,-1]){
        lot(9.146*sign,0,.006,.842,19.75,.107,marble,7);
        lot(0,9.876*sign,.007,19.09,.816,.104,marble,7);
        lot(12.09*sign,0,.011,.694,65.2,.143,muted,7);
        lot(0,13.33*sign,.012,23.5,.8,.149,muted,7);
        lot(9.572*sign,0,.043,.053,19.68,.069,muted,7);
        lot(0,10.26*sign,.052,18.92,.047,.064,muted,7);
    }
    function auto(x,z,a){
        const b=frame(x,z,a);
        const green=[39,112,68],gold=[223,165,49],rubber=[32,27,24],glass=[77,105,119];
        b(0,-.21,.201,1.19,2.02,.43,green);
        b(0,.92,.284,.91,.37,.47,green);
        b(0,-.84,.57,1.21,.39,.84,dark);
        b(0,.92,.734,.941,.091,.57,glass);
        b(0,.954,1.241,.986,.103,.159,gold);
        b(0,-.066,1.424,1.272,2.012,.153,gold);
        b(0,-.134,1.557,1.136,1.744,.066,tone(gold,1.03));
        for(const sign of [-1,1]){
            b(sign*.55,-.81,.263,.181,.556,.148,rubber);
            b(sign*.516,-.97,.71,.078,.063,.732,gold);
            b(sign*.58,.382,.657,.069,.059,.786,iron);
            b(sign*.485,.966,.648,.053,.085,.768,gold);
            b(sign*.3,1.118,.477,.114,.052,.127,marble);
        }
        b(0,1.06,.052,.142,.439,.396,rubber);
        b(0,-1.079,.608,.51,.022,.117,marble);
    }
    auto(10.22,5.05,PI-.039);
    auto(-10.71,-5.57,.024);
    auto(-5.4,11.058,PI*.5+.036);
    function market(x,z,a){
        const b=frame(x,z,a);
        const tones=[[190,93,44],[205,151,59],[207,183,137],[54,110,121],[139,53,46],[157,156,124]];
        let u=-3.38;
        for(let t=0;t<3;t++){
            const w=r(1.45,2.42),c=tones[Math.floor(r(0,tones.length))],y=r(2.33,2.64);
            b(u,0,.041,w,1.274,.45,cane);
            b(u,0,.486,w,1.187,.412,tone(cane,.81));
            b(u,-.162,y,w+.078,1.504,.066,c);
            b(u,-.818,y-.187,w+.073,.034,.218,tone(c,.855));
            for(let i=0;i<5;i++){
                b(u+(i-2)*w/5,-.164,y+.065,.066,1.482,.015,tone(c,1.21));
                b(u+(i-2)*w/5,-.55,.861,w/5.6,.39,.129,tones[Math.floor(r(0,tones.length))]);
            }
            for(const sign of [-1,1])b(u+sign*w*.48,-.602,.078,.045,.047,y,cane);
            u+=w+.397;
        }
    }
    market(3.57,12.661,.005);
    market(3.36,-12.694,PI);
    market(-11.81,6.168,-PI/2);
    market(11.902,-3.222,PI/2);
    // A small stack of delivery crates against a wall.
    for(let i=0;i<7;i++){
        const b=frame(-10.77+i*.36,11.998+r(-.023,.023),r(-.08,.08));
        for(let j=0;j<1+i%3;j++){
            b(0,0,.062+.262*j,.331,.481,.244,j===0?cane:muted);
            b(0,0,.266+.262*j,.347,.493,.034,stone);
        }
    }
}


/** Set awnings, wooden handcarts and small trees in clear pockets along
 * the frontages. Query distance to oriented rectangles in metres. This
 * keeps the lane continuous across the change in direction of the blocks.
 * No survey of the actual property or shop positions is implied.
 */
export function roadside(add,data,compact){
    const plots=[],aside=[],r=seeded(559975);
    for(let i=0;i<data.length;i+=10){
        const [x,z,w,d,a,h,red,green,blue,k]=data.subarray(i,i+10);
        if(x*x+z*z>149**2)break;
        if(k===1)continue;
        plots.push({x,z,w:w*.5,d:d*.5,c:Math.cos(a),s:Math.sin(a),a,h,k,rgb:[red,green,blue]});
    }
    const distance=(x,z)=>{
        let margin=9;
        for(const q of plots){
            const dx=x-q.x,dz=z-q.z;
            if(dx*dx+dz*dz>1400.)continue;
            const u=Math.abs(dx*q.c-dz*q.s)-q.w,v=Math.abs(dx*q.s+dz*q.c)-q.d;
            const d=Math.max(u,v);
            if(d<=0)return 0;
            margin=Math.min(margin,d);
        }
        for(const [a,b,size] of aside)margin=Math.min(margin,Math.hypot(x-a,z-b)-size);
        return margin;
    };
    const canvas=[[185,163,121],[64,121,124],[193,143,84],[64,109,161],[143,66,38],[194,184,156],[152,135,106]];
    const pick=arr=>arr[Math.floor(r()*arr.length)];
    const next=(x,z,w,d,a,y,h,col,k=8)=>add(x,z,w,d,a,h,...col,k,y);
    function tree(x,z,diameter){
        const H=r(4.2,7.2),v=r(.82,1.08);
        const leaves=pick([[67,91,44],[61,87,52],[91,108,56],[74,99,77]]);
        next(x,z,.18,.21,r(0,PI),0,H*.77,reed);
        next(x,z,diameter*.88,diameter*.91,r(),H*.31,H*.64,tone(leaves,.76*v),2);
        for(let i=0;i<(compact?5:9);i++){
            const d=r(.34,.78)*diameter;
            const a=r()*2*PI,t=r(.181,.345)*diameter;
            next(x+t*Math.cos(a),z+t*Math.sin(a),d,d*r(.82,1.22),a,H*r(.47,.74),r(.28,.47)*H,tone(leaves,v*r(.9,1.35)),2);
        }
    }
    // The two rows around the house have real windows and roof furnishings.
    // Put canopies only in the gaps beyond the backs of those buildings.
    for(const q of plots){
        const radius=Math.hypot(q.x,q.z);
        if(q.k||radius<21||radius>123)continue;
        for(let k=0;k<4;k++){
            const along=k%2===0?q.w:q.d, depth=k%2===0?q.d:q.w;
            const a=q.a+k*PI/2,c=Math.cos(a),s=Math.sin(a);
            const u=r(-.64,.64)*along;
            const x=q.x+c*u+s*depth,z=q.z-s*u+c*depth;
            if(Math.max(Math.abs(x),Math.abs(z))<33)continue;
            const often=radius<60;
            if(r()>(often?.92:.6))continue;
            const bay=distance(x+s*2.4,z+c*2.4);
            if(bay<.5||distance(x+s*.68,z+c*.68)<.27)continue;
            const place=(px,pz,w,d,y,h,col,kind=8)=>next(x+px*c+pz*s,z-px*s+pz*c,w,d,a,y,h,col,kind);
            if(bay>1.49&&r()<(often?.195:.124)){
                const size=Math.min(r(3.8,6.9),bay*2.61);
                tree(x+s*2.4,z+c*2.4,size);
                aside.push([x+s*2.4,z+c*2.4,size*.46]);
                continue;
            }
            const half=Math.min(along-Math.abs(u)-.18,r(.95,2.12));
            const depth2=Math.min(bay+.52,r(1.27,2.11));
            if(half<.75)continue;
            let n=half;
            for(;n>.72;n-=.25){
                const z1=z+c*depth2,x1=x+s*depth2;
                if(distance(x1+c*n,z1-s*n)>.29&&distance(x1-c*n,z1+s*n)>.29)break;
            }
            if(n<=.72)continue;
            const cloth=pick(canvas),start=Math.min(q.h-.18,r(2.36,3.04));
            const parcel=r();
            if(parcel<.21&&bay>1.06){
                // Projecting shopfront, with a raised line of coping.
                const tall=Math.min(q.h-.4,r(2.74,5.5)),colour=tone(q.rgb,r(.68,1.01));
                place(0,depth2*.48,n*2,depth2,0,tall,colour);
                place(0,depth2*.48,n*2+.13,depth2+.11,tall,.116,tone(colour,1.14));
                place(0,depth2-0.09,n*2,.14,tall,.41,colour);
            }else if(parcel<.77){
                // Segmented fabric canopy, return and bamboo supports.
                const shade=tone(cloth,.82);
                place(0,.3,n*1.82,.4,.02,1.93,tone(reed,.68));
                place(0,.62,n*1.83,.87,.75,.17,reed);
                for(let j=0;j<4;j++)place(0,(j+.5)*depth2/4,n*2,depth2/4+.038,start-.082*j,.074,tone(cloth,1.07-.047*j));
                place(0,depth2,n*2,.049,start-.42,.21,shade);
                if(!compact)for(const k of [-1,1])place(k*(n-.07),depth2-.09,.054,.066,0,start-.21,reed);
            }else{
                const shade=tone(cloth,.8);
                place(0,.85,n*1.46,.84,.21,.42,dark);
                place(0,.85,n*1.65,.92,.64,.12,reed);
                for(const sign of [-1,1])place(sign*.381*n,.83,n*.68,.71,.775,r(.29,.58),sign>0?shade:cloth);
            }
            aside.push([x+s*.93,z+c*.93,n]);
        }
    }
}

/** Small lean-tos, drying cloth, pots and tanks on the surrounding terraces.
 * Keep a free spot beside the stair room. All parts use the existing
 * instances and the same sun-aligned depth cascades as the city blocks. */
export function roofs(add,data,compact){
    const rooms=[],bases=[];
    for(let i=0;i<data.length;i+=10){
        const [x,z,w,d,a,h,red,green,blue,k]=data.subarray(i,i+10);
        if(x*x+z*z>179**2)break;
        if(k===2)continue;
        (k?rooms:bases).push({x,z,w,d,a,h,colour:[red,green,blue],c:Math.cos(a),s:Math.sin(a)});
    }
    const roll=seeded(114536);
    const pick=list=>list[Math.floor(roll()*list.length)];
    const muslin=[[147,139,99],[111,127,144],[171,116,50],[58,120,134],[158,70,52],[149,165,163],[210,196,168],[71,93,108],[204,149,107],[97,84,66]];
    for(const q of bases){
        const {x,z,a,c,s,w,d,h,colour}=q;
        const radius=Math.hypot(x,z);
        if(radius<33||radius>146||Math.min(w,d)<4.5||roll()>.67)continue;
        const seam=roll(-.08,.08),choice=roll(),col=pick(muslin);
        // Reject overlaps with the taller room on an adjoining lot.
        const u=roll()>.5?.215:-.205,v=roll()>.52?.24:-.215;
        const cx=x+w*u*c+d*v*s,cz=z-w*u*s+d*v*c;
        const W=Math.min(5.7,.37*w),D=Math.min(5.8,.343*d);
        if(rooms.some(t=>{
            if(Math.abs(t.x-cx)+Math.abs(t.z-cz)>20||t.h<=h+.02)return false;
            const xx=(cx-t.x)*t.c-(cz-t.z)*t.s,zz=(cx-t.x)*t.s+(cz-t.z)*t.c;
            return Math.abs(xx)<(W+t.w)*.5+.6&&Math.abs(zz)<(D+t.d)*.5+.6;
        }))continue;
        const stack=(i,j,y,w,d,ht,color,kind=8,angle=0)=>add(cx+i*c+j*s,cz-i*s+j*c,w,d,a+angle,ht,...color,kind,h+y);
        if(choice<.352&&W>2.2&&D>2.2){
            const paint=tone(col,roll(.84,1.21)),y=roll(1.75,2.41);
            const high=choice<.16;
            if(high)stack(0,0,0,W-.29,D-.3,y,tone(colour,.81));
            else {
                stack(0,-D*.42,0,W-.18,.13,y,tone(colour,.77));
                for(const sign of [-1,1])stack(sign*W*.424,D*.393,0,.095,.095,y+.06,iron);
                stack(0,D*.13,.44,W*.79,D*.52,.136,reed);
            }
            for(let k=0;k<3;k++)stack(0,D*(k/3-1/3),y+.12-.076*k,W,D*.344,.079,tone(paint,1.-.052*k),8,seam*.27);
            for(const sign of [-1,1])stack(W*.38*sign,-D*.28,y+.199,.34,.19,.129,[119,69,53]);
        }else if(choice<.681){
            // A raised cot or drying platform. Keep the mattress above
            // the chalky roof, so it casts its own slender shadow.
            const y=choice<.44?1.13:.41;
            stack(0,0,.025,W*.847,D*.799,y,choice<.44?tone(colour,.76):tone(colour,.68));
            stack(0,0,y+.024,W*.863,D*.819,.079,col,8,seam);
            if(!compact)for(let i=0;i<6;i++)stack(W*(i-2.5)*.132,0,y+.105,.048,D*.74,.022,tone(col,1.281));
        }else if(choice<.846){
            const tint=pick([[71,86,56],[68,103,65],[58,87,36],[82,109,51]]);
            for(let k=0;k<(compact?2:4);k++){
                const px=W*roll(-.4,.36),pz=D*roll(-.25,.19),b=roll(.38,.67),h=roll(.63,1.68);
                stack(px,pz,0,b,b,.61,[151,86,56],4);
                stack(px,pz,.51,b*2.59,b*2.45,h,tone(tint,roll(.7,1.61)),2);
            }
        }else{
            const s1=roll(.95,1.45),c1=pick([[121,127,114],[42,46,51],[154,166,163]]);
            stack(0,0,.035,s1+.28,s1+.26,.38,tone(colour,.68));
            stack(0,0,.42,s1,s1,1.39,c1,4);
            stack(0,0,1.81,s1*.55,s1*.55,.126,tone(c1,.85),4);
        }
    }
}
