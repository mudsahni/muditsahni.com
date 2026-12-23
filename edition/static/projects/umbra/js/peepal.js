import * as T from './three.module.min.js';
import {Batch,tint} from './mason.js';
import {seeded} from './common.js';
import {V,PI,TAU,DEG,mix,cross,clamp,smooth} from './astronomy.js';
import {treeBase} from './architecture.js';
import {blades,inSunPath,crosses} from './sunpath.js';
const {sin,cos}=Math;

export const kiteCentre=V(.704,3.863,.427);
export const leafTip=V(-.248,3.06,1.48);
export const handLeaf=V(-.31,3.30,1.445);
const Y=V(0,1,0);
export function leaf(b,origin,down,right,width,col,flex=1,type='leaf',fine=false){
    const side=right.clone().normalize().multiplyScalar(width*.5);
    const end=origin.clone().add(down);
    const normal=cross(right,down.clone().negate());
    const a=origin.clone().sub(side),c=origin.clone().add(side);
    const s=end.clone().sub(side),t=end.clone().add(side);
    const weights=[flex,flex,flex*.66,flex*.66];
    if(fine==='portrait'){
        // This leaf fills the screen for over two seconds. Its edge curls
        // away from the midrib, with a slight wave on the long drip tip.
        const mesh=b.use(type),cols=b.compact?10:24,rows=b.compact?20:39;
        function at(u,v){
            const x=2*u-1;
            const fold=.075*sin(v*PI)+.041*v-.015*sin(v*7.32);
            const bend=fold-.125*Math.abs(x)*(.54+.52*sin(PI*v))-.042*x*x
                +.036*x*sin(6.6*v)+.011*Math.abs(x)*sin(25*v+4*x)
                +.024*sin(13*v)*v*v+.008*Math.cos(v*27+x*4)*x*x;
            return origin.clone().addScaledVector(side,x+.021*sin(6*v)*v)
                .addScaledVector(down,v).addScaledVector(normal,width*bend);
        }
        for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
            const u=j/cols,v=i/rows;
            const n=cross(at(u+.009,v).sub(at(u-.009,v)),at(u,v-.01).sub(at(u,v+.01)));
            const w=.31+(.57-.31)*v+.088*v*Math.abs(2*u-1);
            const k=b.point(mesh,at(u,v),n,u,1-v,tint(col,.99+.056*(1.-u)),w);
            if(i&&j)mesh.idx.push(k,k-cols-1,k-1,k-1,k-cols-1,k-cols-2);
        }
    }else if(!fine){
        b.quad(type,s,t,c,a,col,[0,0,1,0,1,1,0,1],normal,weights);
    }else{
        const p=origin.clone().addScaledVector(down,.52).addScaledVector(normal,width*.08);
        const l=p.clone().sub(side).addScaledVector(normal,-.14*width);
        const r=p.clone().add(side).addScaledVector(normal,-.18*width);
        const q=end.clone().addScaledVector(normal,width*.077);
        b.quad(type,s,q,p,l,col,[0,0,.5,0,.5,.48,0,.48],null,[flex,flex,flex*.9,flex*.9]);
        b.quad(type,q,t,r,p,col,[.5,0,1,0,1,.48,.5,.48],null,[flex,flex,flex*.9,flex*.9]);
        b.quad(type,l,p,origin,a,tint(col,1.14),[0,.48,.5,.48,.5,1,0,1],null,[flex*.9,flex*.9,flex*.66,flex*.66]);
        b.quad(type,p,r,c,origin,col,[.5,.48,1,.48,1,1,.5,1],null,[flex*.9,flex*.9,flex*.66,flex*.66]);
    }
}
function patang(b){
    const centre=kiteCentre;
    const X=V(.91,-.36,.17).normalize(),Y=V(.34,.89,-.25).normalize(),Z=cross(X,Y);
    // Tissue stretched over a flexible bow. All strips use the very same
    // bent surface and displacement, even the small folded paper corners.
    function k(x,y,z=0){
        const wrinkle=.0034*sin(17*x-11*y)*cos(27*y)+.00193*cos(44*x+52*y);
        const sag=.012*sin(Math.abs(x)*8.41)*sin(y*8.)+.009*cos(12.*x+.37)*sin(16*y);
        const h=z-.253*x*x-.038*y+.014*sin(6*y)+wrinkle+sag;
        return centre.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,h);
    }
    const red=[0xf02419,0xdf1712,0xe82116,0xd71b0e];
    function paper(p,col,z=0){
        const uv=p.flatMap(([x,y])=>[x*1.08+.5,y*1.08+.56]);
        const weights=p.map(([x,y])=>.257+Math.abs(x)*.06+.036*Math.max(0,-y));
        const end=p.map(([x,y])=>k(x,y,z));
        b.quad('paper',...end,col,uv,Z,weights);
    }
    for(const side of [-1,1]){
        for(let j=0;j<2;j++){
            const end=j===0?.54:-.59;
            const pt=(x,y)=>[side*.48*x,y*end*(1-x)];
            const border=[];
            for(let i=0;i<22;i++){
                const u=i/22,v=(i+1)/22;
                border.push(k(...pt(u,1),.0034));
                const main=red[(side<0?0:2)+j];
                for(let h=0;h<9;h++){
                    const a=h/9,d=(h+1)/9;
                    paper([pt(u,a),pt(v,a),pt(v,d),pt(u,d)],tint(main,1.164+.074*cos(i*.179)));
                }
                const strip=t=>pt(t,1);
                const fold=t=>[side*.48*t*.946,end*(1-t)*.952];
                paper([strip(u),strip(v),fold(v),fold(u)],0xffcf90,.0035);
            }
            border.push(k(...pt(1,1),.0034));
            b.tube('cloth',border,.0029,5,0x711709,0,3,border.map(p=>.27));
        }
        paper([[0,.54],[side*.055,.476],[side*.023,.418],[0,.403]],0xdb5224,.0059);
        paper([[0,-.59],[side*.071,-.498],[side*.053,-.421],[0,-.436]],0xd44717,.0059);
        // Wound paper at either end of the lath.
        const x=side*.48;
        paper([[x,.0],[x*.899,.052],[x*.856,.003],[x*.893,-.062]],0xf89343,.009);
    }
    const bow=[],spine=[];
    for(let i=0;i<=48;i++){
        const t=i/48;
        bow.push(k(.954*(t-.5),.275*(1.-(t*2-1)**2),.012));
        spine.push(k(.0,-.59+t*1.13,.011));
    }
    b.tube('cloth',bow,.0053,7,0xd7964f,.087,4,bow.map(()=>.27));
    b.tube('cloth',spine,.0058,8,0xb8753d,.082,4,spine.map(()=>.27));
    for(const y of [.275,-.213,.214,.489,-.531]){
        for(let n=0;n<3;n++){
            const ring=[];
            for(let j=0;j<=11;j++){
                const a=TAU*j/11;
                ring.push(k(.0073*cos(a),y+(n-1)*.0025,.011+.0071*sin(a)));
            }
            b.tube('cloth',ring,.00155,4,0xffd791,0,1,ring.map(()=>.27));
        }
    }
    b.quad('cloth',k(-.082,-.689),k(.091,-.689),k(.01,-.513),k(-.01,-.513),0xd12e17,undefined,Z,[.61,.61,.25,.25]);
    const knot=k(-.2,.26,.28);
    b.tube('cloth',[k(0,.21,.018),knot,V(-.33,4.17,1.02),V(-.43,4.24,1.06)],.00175,5,0xf5cb89,0,1,[.27,.13,.04,0]);
    b.tube('cloth',[k(0,-.21,.018),knot],.00175,5,0xf5cb89,0,1,[.27,.13]);
    const bind=[V(-.338,4.182,1.015),V(-.47,4.19,.766),V(-.492,4.236,.3),V(-.435,4.216,.194),V(-.416,4.061,.12),V(-.422,3.997,.275),V(-.48,4.188,.726)];
    b.tube('rope',bind,.00168,4,0xf9dba5);
    for(let j=-1;j<=1;j+=2){
        let p=k(j*.03,-.633);
        const key=j===1?0xcb130c:0xf35a20;
        for(let i=0;i<16;i++){
            const t=(i+1)/16;
            const q=k(j*.03+.096*sin(t*5+j*.31)-.044*t,-.633-t*(.48+.12*j),.084*sin(t*TAU));
            const dr=V(.021+.008*sin(t*7),.005,.021*sin(t*7+j));
            const a=clamp(.35+.78*t);
            b.quad('cloth',p.clone().sub(dr),p.clone().add(dr),q.clone().add(dr),q.clone().sub(dr),key,
                undefined,null,[a-.049,a-.049,a,a]);
            p=q;
        }
    }
}
function twistedFoot(b,rng,trunk){
    const p=treeBase;
    // Sink the growing ends of the aerial roots into the actual bole.
    // An open tube at the end of a root reads as a cut in the bark.
    function join(v,t){
        if(t<=.69)return v;
        const a=trunk.findIndex(q=>q.y>=v.y),r=trunk[a-1],s=trunk[a];
        const centre=r.clone().lerp(s,(v.y-r.y)/(s.y-r.y));
        return v.lerp(centre,smooth(.69,1,t)*.678);
    }
    for(let j=0;j<33;j++){
        const a=TAU*j/33+rng(-.075,.075);
        const k=rng(.48,.951),h=rng(.47,2.81);
        const path=[],rad=[];
        for(let i=0;i<=8;i++){
            const t=i/8,theta=a+t*.34+.098*sin(6*t+j);
            const r=.25+(k-.25)*(1-Math.pow(t,.27));
            const y=h*t;
            path.push(join(p.clone().add(V(cos(theta)*r+.145*y,y-.043,sin(theta)*r+.055*y)),t));
            rad.push(rng(.051,.138)*(.36+.95*sin(Math.pow(t,.54)*PI)));
        }
        const smoothRoot=new T.CatmullRomCurve3(path);
        const N=b.compact?10:19;
        const radii=Array.from({length:N+1},(_,i)=>{
            const u=i/N*8,j=Math.min(7,Math.floor(u));
            return mix(rad[j],rad[j+1],smooth(0,1,u-j));
        });
        b.tube('bark',smoothRoot.getPoints(N),radii,b.compact?9:14,[.83,.78,.8],.175,.97);
    }
    for(let j=0;j<15;j++){
        const path=[];
        const a=rng(0,TAU);
        for(let i=0;i<=9;i++){
            const t=i/9;
            path.push(join(p.clone().add(V(.19*t+cos(a+t*.32)*(.34+.21*(1-t)**2),1.72*t-.022,.09*t+sin(a+t*.32)*(.34+.21*(1-t)**2))),t));
        }
        b.tube('bark',path,rng(.014,.052),5,0xa99c8d);
    }
}
// A binding lies on the convex hull of each transverse section. Straight
// spans across the hollows are intentional. Sample the actual triangles
// after fluting the trunk so the cotton never passes through a buttress.
function threads(b){
    const bark=b.use('bark'),P=bark.p,F=bark.idx;
    const small=b.compact;
    const ox=treeBase.x+.083,oz=treeBase.z+.054;
    function boundary(y,dx,dz){
        // Each length of cotton is wound at its own inclination. First
        // intersect this plane, then take the hull in that same plane.
        const height=(x,z)=>y+(x-ox)*dx+(z-oz)*dz;
        const points=[];
        for(let i=0;i<F.length;i+=3){
            const x=F[i]*3,a=F[i+1]*3,z=F[i+2]*3;
            if(Math.min(P[x+1],P[a+1],P[z+1])>y+.15||Math.max(P[x+1],P[a+1],P[z+1])<y-.15)continue;
            for(let j=0;j<3;j++){
                const k=3*F[i+j],l=3*F[i+(j+1)%3];
                const u=P[k+1]-height(P[k],P[k+2]),v=P[l+1]-height(P[l],P[l+2]);
                if((u<0)===(v<0))continue;
                const t=u/(u-v);
                points.push(V(mix(P[k],P[l],t),mix(P[k+1],P[l+1],t),mix(P[k+2],P[l+2],t)));
            }
        }
        points.sort((a,b)=>a.x-b.x||a.z-b.z);
        function pass(sequence){
            const q=[];
            for(const c of sequence){
                while(q.length>=2){
                    const a=q[q.length-2],b=q[q.length-1];
                    if((b.x-a.x)*(c.z-a.z)>(b.z-a.z)*(c.x-a.x))break;
                    q.pop();
                }
                q.push(c);
            }
            q.pop();return q;
        }
        return pass(points).concat(pass(points.reverse()));
    }
    const colour=[0xf35b19,0xba2216,0x992216,0xffad20,0xb42b1c,0xffcb62,0xe14719];
    const rand=seeded(19307);
    // Three bindings made on different visits. The older red has faded.
    const windings=[
        [.700,.047,.008,1],[.708,.039,.001,2],[.715,.052,-.005,0],[.719,.048,-.006,1],
        [.737,-.032,-.017,3],[.738,-.045,-.006,5],[.732,-.031,-.013,4],[.743,-.029,.004,3],
        [.726,.021,.04,2],[.722,.006,.036,0],[.727,.013,.043,1],[.732,.003,.04,4],
        [.742,.078,-.038,0],[.745,.064,-.029,1],[.715,-.08,.026,6]
    ];
    function tie(p,angle,len,col,lean,turns){
        const normal=V(cos(angle),0,sin(angle));
        const right=V(sin(angle),0,-cos(angle));
        const at=(x,y,z)=>p.clone().addScaledVector(normal,z).addScaledVector(right,x+y*lean).addScaledVector(Y,y);
        const wrap=[];
        const n=small?16:31;
        for(let i=0;i<=n;i++){
            const v=i/n;
            const u=turns*TAU*v-.64;
            wrap.push(at(.0114*sin(u),.008-.024*v+.0032*sin(.8*u),.006+.0096*cos(u)));
        }
        b.tube('cloth',wrap,.00274,small?3:6,col,.097,5.2);
        for(let j of [-1,1]){
            const key=j===1?col:0xf88516;
            const tail=new T.CatmullRomCurve3([
                at(j*.012,.005,.004),at(.007*j,-.011,.017),
                at(-.004*j,-.019,.01),at(-.008*j,-.026,.017),
                at(.002*j,-.038,.021),at(.007*j,-.059,.026),
                at(.011*j,-len*.78,.037-.005*j),at(.018*j,-len,.045)
            ]);
            const N=small?8:22;
            const lines=tail.getPoints(N);
            b.tube('cloth',lines,lines.map((_,h)=>.0024-.00114*h/N),small?3:5,key,.08,5.9);
            if(!small)for(let i=0;i<6;i++){
                const end=lines[N];
                const l=rand(.008,.027);
                const w=rand(-.007,.007),z=rand(-.004,.005);
                b.tube('cloth',[end,end.clone().add(V(.32*w,-.36*l,.4*z)),
                    end.clone().add(V(w,-l,z)),end.clone().add(V(w*1.57,-l-.003,z*1.76))],
                    [.00077,.00055,.00038,.00014],3,i===2?0xffc365:key);
            }
        }
    }
    for(const [i,[y,dx,dz,shade]] of windings.entries()){
        const points=boundary(treeBase.y+y,dx,dz);
        const path=[];
        const loose=i%4===2;
        const gain=.0048+.00098*i;
        const rad=.00127+rand(.0,.00122);
        const slack=loose?.114:rand(.012,.046);
        for(let j=0;j<points.length;j++){
            const p=points[j],q=points[(j+1)%points.length];
            const dist=p.distanceTo(q);
            const N=Math.ceil(dist/(small?.113:.061));
            for(let h=0;h<N;h++){
                const v=h/N,f=4*v*(1-v),m=p.clone().lerp(q,v);
                const outward=V(m.x-ox,0,m.z-oz).normalize();
                m.addScaledVector(outward,gain+slack*.37*dist*dist*f);
                m.y-=slack*dist*dist*f;
                path.push(m);
            }
        }
        if(i===11||i===14||i===7){
            const angle=i===11?1.79:i===14?.636:3.64;
            const normal=V(cos(angle),0,sin(angle));
            const p=path.reduce((a,p)=>normal.dot(p)>normal.dot(a)?p:a);
            tie(p,angle,i===11?.135:i===14?.094:.16,colour[shade],rand(-.19,.19),i===14?2.8:4.41);
        }
        path.push(path[0].clone());
        b.tube('cloth',path,rad,small?3:5,colour[shade],.103,6.8);
    }
}
// Two living camera obscuras. Each leaf has a raised midrib and curved
// blade. UV (.375,.55) is a mesh vertex at the measured optical centre.
// The two small holes are resolved in the colour and projection shaders,
// below the spatial bandwidth of the ordinary solar shadow atlas.
function apertures(b){
    const g=b.use('aperture');
    blades.forEach(({p,normal,side,down,wind},index)=>{
        const cols=b.compact?16:32,rows=b.compact?20:40;
        const curve=(u,v)=>.011*sin(v*PI)-.013*Math.abs(2*u-1)*(.45+.69*sin(PI*v))
             +.002*(2*u-1)*sin(v*12.+u*3.)+.009*v*v*v;
        function at(u,v){
            return p.clone().addScaledVector(side,(u-.375)*.202)
                .addScaledVector(down,(v-.45)*.278)
                .addScaledVector(normal,curve(u,v)-curve(.375,.45));
        }
        for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
            const u=j/cols,v=i/rows;
            const n=cross(at(u+.009,v).sub(at(u-.009,v)),at(u,v-.01).sub(at(u,v+.01)));
            const k=b.point(g,at(u,v),n,u,1-v,[.91,1.01,.89],wind);
            if(i&&j)g.idx.push(k,k-cols-1,k-1,k-1,k-cols-1,k-cols-2);
        }
        const stem=at(.5,0.),end=stem.clone().addScaledVector(down,-.097);
        const path=index?[V(-1.453,4.106,-.38),V(-1.36,4.178,-.29),end,stem]:
            [V(-.119,4.56,2.53),V(.324,4.41,2.68),V(.66,4.205,2.677),
             V(.878,3.956,2.64),V(.978,3.787,2.592),end,stem];
        const n=path.length;
        b.tube('twig',path,index?[.0081,.006,.0038,.0017]:[.029,.022,.016,.012,.007,.0035,.0018],
            8,[1.07,.84,.61],.12,1,path.map((_,i)=>wind*i/(n-1)));
        const rng=seeded(2277+index);
        for(let j=0;j<(index?7:41);j++){
            const i=1+Math.floor(rng(0,n-3)),a=j*2.4+.42;
            const q=path[i].clone().lerp(path[i+1],rng(0,.93));
            const base=q.clone().add(V(sin(a)*.102,.036*cos(a*1.461),cos(a)*.107));
            const axis=V(sin(a)*rng(.065,.208),rng(-.21,-.065),cos(a)*rng(.078,.183));
            if(crosses(base,base.clone().add(axis),.128))continue;
            const across=V(-cos(a),sin(2.1*a)*.56,sin(a));
            const tint1=[rng(.78,1.17),rng(.81,1.24),rng(.54,.98)];
            b.tube('twig',[q,base],.00157,4,[1.,1.07,.65],.1,1,[.035,.139]);
            leaf(b,base,axis,across,rng(.104,.15),tint1,.21,'leaf',true);
        }
    });
}
export function tree(material,quality=1){
    const b=new Batch(quality===0),rng=seeded(348716),fol=seeded(1523);
    const branch=(pts,radii,segments=20,tilt=0)=>{
        const p=pts.map(v=>V(...v));
        const curve=new T.CatmullRomCurve3(p);
        const stations=b.compact?4:6,n=(pts.length-1)*stations;
        const path=[],rs=[];
        for(let j=0;j<=n;j++){
            const t=j/n;
            const k=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(k));
            const v=curve.getPoint(t);
            v.x+=tilt*sin(17*t)*.067;v.z+=tilt*.027*cos(27*t);
            path.push(v);
            rs.push(mix(radii[i],radii[i+1],k-i));
        }
        const sides=segments>24?(b.compact?31:52):(b.compact?16:24);
        b.tube('bark',path,rs,sides,[.987,.92,.84],.187,.83);
        return p.map((_,i)=>path[i*stations]);
    };
    const trunk=branch([[-2.32,.05,-.70],[-2.25,.88,-.62],[-2.18,1.49,-.68],[-1.98,2.18,-.62],[-1.96,2.81,-.69],[-1.76,3.42,-.97],[-1.65,4.45,-1.18],[-1.89,5.53,-1.29],[-1.72,6.78,-1.63],[-1.12,8.22,-1.71],[-.37,9.28,-1.28]],[.569,.389,.346,.285,.328,.26,.22,.155,.124,.081,.021],28);
    twistedFoot(b,rng,trunk);threads(b);
    const arms=[
        [[-2.09,1.94,-.63],[-2.46,2.68,-.48],[-3.16,3.42,-.51],[-3.91,4.37,-.66],[-4.74,5.44,-.19]],
        [[-2.04,2.41,-.65],[-1.57,3.19,-.39],[-.81,3.85,.081],[.15,4.27,.354],[1.26,4.48,.55],[2.26,5.26,.8]],
        [[-1.84,3.17,-.67],[-1.45,4.12,-.38],[-1.254,4.577,.37],[-1.04,5.01,1.73],[-1.76,6.42,3.32]],
        [[-2.41,2.691,-.67],[-2.83,3.48,-1.17],[-2.99,4.21,-1.87],[-3.86,5.12,-2.72],[-4.45,6.47,-3.36]],
        [[-1.72,3.92,-1.23],[-1.32,4.44,-2.02],[-.7,5.63,-3.16],[.14,5.73,-3.92],[.72,6.92,-4.23]],
        [[-1.83,4.72,-1.24],[-2.63,5.64,-1.48],[-2.84,6.357,-1.25],[-3.79,7.87,-.51],[-4.109,8.76,1.07]],
        [[-1.78,5.39,-1.18],[-1.13,6.53,-.46],[.12,7.02,.23],[.96,7.68,.46],[1.93,8.34,.13]],
        [[-2.77,3.14,-.434],[-2.99,3.82,.42],[-3.81,4.69,1.3],[-3.92,5.03,2.24],[-3.74,5.29,3.22]],
        [[-1.651,5.63,-1.35],[-2.084,6.76,-2.12],[-2.36,7.31,-2.92],[-2.54,7.68,-3.56],[-3.0,8.56,-4.22]],
        [[-1.912,2.72,-.681],[-1.741,3.27,-1.672],[-2.07,4.07,-2.84],[-2.39,4.42,-3.89],[-2.912,5.29,-4.82]],
        [[-1.588,3.009,-.45],[-1.23,3.211,.39],[-.774,3.86,1.23],[-.12,4.56,2.53],[.73,5.66,3.21]]
    ];
    // Keep the foliage random stream independent from the limb skeleton so
    // reduced detail never changes a branch's silhouette or the kite.
    let count=0;
    function bouquet(p,axis,radius,detail=false,endWind=.38,cut=false){
        const N=quality===0?10:18;
        const light=fol(.84,1.2);
        for(let j=0;j<18;j++){
            let length=fol(.118,.211)*(quality===0?1.17:1.);
            const theta=fol(0,TAU);
            const origin=p.clone().add(V(fol(-1,1),fol(-.4,.6),fol(-1,1)).multiplyScalar(radius));
            const down=V(sin(theta)*fol(.53,1.),-fol(.25,1.),cos(theta)*fol(.53,1.)).normalize().multiplyScalar(length);
            const right=V(cos(theta),fol(-.7,.67),-sin(theta));
            const tint1=[fol(.65,1.22)*light,fol(.58,1.12)*light,fol(.42,1.16)*light];
            const h=length*fol(.59,.83);
            const flex=fol(.52,1.14);
            if(j>=N||cut)continue;
            if(origin.distanceTo(kiteCentre)<.65||origin.y<2.96)continue;
            if(Math.abs(origin.x)>6.25||Math.abs(origin.z)>6.15)continue;
            if(crosses(p,origin,.063)||inSunPath(origin.clone().addScaledVector(down,.5),length*.72+.088))continue;
            // Small petioles close the gap between each cluster and its
            // twig. The two ends have exactly the sway of their parent.
            if(origin.y<(b.compact?4.55:6.57)){
                const across=cross(origin.clone().sub(p),down).multiplyScalar(.00112);
                b.quad('twig',p.clone().sub(across),p.clone().add(across),origin.clone().add(across),origin.clone().sub(across),
                    [1.09,1.18,.69],[0.,0.,.016,0.,.016,radius,0.,radius],null,[endWind,endWind,flex*.66,flex*.66]);
            }
            leaf(b,origin,down,right,h,tint1,flex,'leaf',detail&&j<4);
            count++;
        }
    }
    function twig(p,dir,len,r,level,cut=false){
        const d=dir.clone().normalize();
        const q=p.clone().addScaledVector(d,len*.51).add(V(rng(-.1,.1),rng(-.13,.09),rng(-.13,.13)));
        const t=p.clone().addScaledVector(d,len);
        cut=cut||crosses(p,q,r+.044)||crosses(q,t,r*.75+.077);
        if(!cut)b.tube('twig',[p,q,t],[r,Math.max(.004,r*.74),Math.max(.0022,r*.23)],level>1?7:4,[.93,.89,.8],.09,1,level>1?[0,.12,.23]:[.23,.38,.63]);
        if(level>0){
            const branches=level===1?4:3;
            for(let k=0;k<branches;k++){
                const a=k*TAU/branches+rng(-.6,.6);
                const s=k%3===0?q:t;
                const next=d.clone().multiplyScalar(.65).add(V(sin(a),rng(-.84,.77),cos(a)));
                twig(s,next,len*rng(.438,.786),r*rng(.41,.64),level-1,cut);
            }
        }else{
            bouquet(q,d,.13,p.y<4.3,.38,cut);bouquet(t,d,.154,p.y<4.3,.63,cut);
        }
    }
    arms.forEach((arr,j)=>{
        const p=branch(arr,arr.length===6?[.206,.158,.132,.083,.063,.026]:[.182,.143,.114,.071,.027],15,.73);
        for(let i=2;i<p.length;i++){
            const d=p[i].clone().sub(p[i-1]).normalize();
            const A=Math.atan2(d.x,d.z);
            for(const side of [-1,1]){
                const angle=A+side*rng(.56,1.48);
                const axis=V(sin(angle),rng(-.17,1.41),cos(angle)).normalize();
                const start=p[i].clone().lerp(p[i-1],rng(.05,.71));
                const size=rng(.64,1.51)*(p[i].y<4.1?.77:1);
                twig(start,axis,size,.044,(p[i].y<4.5)?1:2);
            }
        }
        const top=p[p.length-1];
        twig(top,top.clone().sub(p[p.length-2]),rng(1.0,1.37),.028,2);
    });
    for(let i=0;i<6;i++){
        const a=i*TAU/6;
        twig(V(-1.09,8.06+rng(-.5,.37),-1.57),V(sin(a),rng(.27,1.),cos(a)),rng(1.3,2.39),.052,2);
    }
    // Small low branch for the close botanical portrait.
    const path=[V(-1.33,3.41,.47),V(-.953,3.52,.88),V(-.68,3.368,1.19),handLeaf];
    b.tube('twig',path,[.014,.0105,.0062,.0022],7,[1,.84,.58],0,1,[0,.04,.16,.305]);
    for(let j=0;j<11;j++){
        const a=j*2.74;
        const p=j===10?handLeaf:path[1].clone().lerp(path[2],j/9);
        const end=j===10?leafTip.clone().sub(handLeaf):V(sin(a)*.157,-.122,cos(a)*.141);
        leaf(b,p,end,V(cos(a),.12,-sin(a)),.147,[1,.97,.87],.57,'leaf',j===10?'portrait':true);
    }
    apertures(b);patang(b);
    const group=b.build(material);
    group.name='Ficus religiosa';
    group.userData.leaves=count;
    return group;
}
