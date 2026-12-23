/** Roof survey in metres. The plan covers a 384 m square about the haveli.
 * R holds cosine-weighted exposure to the sky, G the height above the lane.
 * Both derive from the meshes, after placement of tanks, parapets and trees.
 */
import * as T from './three.module.min.js';
import {fullscreen,seeded} from './common.js';
import {leaf} from './peepal.js';
import {V,TAU} from './astronomy.js';

const survey=`
varying vec2 uv0;
uniform sampler2D uRoof;
uniform float uPitch;
void main(){
    vec2 uv=uv0;
    float y=texture2D(uRoof,uv).r*32.;
    float exposure=0.;
    // For each slice of sky, integrate cos(theta) from the zenith to the
    // highest obstruction. Its visible fraction is cos(elevation)^2.
    for(int i=0;i<BEARINGS;i++){
        float a=(float(i)+.273)*6.2831853/float(BEARINGS);
        vec2 heading=vec2(cos(a),sin(a))/384.;
        float horizon=0.;
        float reach=uPitch;
        for(int j=0;j<STEPS;j++){
            float rise=32.*texture2D(uRoof,uv+heading*reach).r-y-.085;
            horizon=max(horizon,rise/reach);
            reach*=1.89;
        }
        exposure+=1./(1.+horizon*horizon);
    }
    gl_FragColor=vec4(exposure/float(BEARINGS),y/32.,0.,1.);
}`;

export function measureRoofs(world,scene,vertexShader,camera,uniforms){
    const {gl,quality}=world,size=[768,1536,2048][quality];
    const top=new T.WebGLRenderTarget(size,size,{
        minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RedFormat
    });
    const map=new T.WebGLRenderTarget(size,size,{
        minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGFormat,depthBuffer:false
    });
    const project=new T.ShaderMaterial({uniforms,vertexShader,defines:{TOWN_SHADOW:1},
        fragmentShader:'varying vec3 p; void main(){gl_FragColor=vec4(max(0.,p.y/32.),0.,0.,1.);}'});
    const pass=fullscreen({uRoof:{value:top.texture},uPitch:{value:384/size}},survey,
        {BEARINGS:quality?14:8,STEPS:quality?8:6});
    const keep=gl.getRenderTarget(),color=gl.getClearColor(new T.Color()),alpha=gl.getClearAlpha();
    gl.setClearColor(0,1);gl.setRenderTarget(top);gl.clear();
    scene.overrideMaterial=project;
    gl.render(scene,camera);
    scene.overrideMaterial=null;
    gl.setRenderTarget(map);
    gl.render(pass,camera);
    gl.setRenderTarget(keep);gl.setClearColor(color,alpha);
    project.dispose();top.dispose();pass.geometry.dispose();pass.material.dispose();
    map.texture.name='sky above the roofs';
    uniforms.uSurvey.value=map.texture;
    return map;
}

// Keep a local register of roof space already taken by a taller room,
// drying line, tank, or balcony. Check both local frames with separating axes.
const key=(i,j)=>i+j*128;
export function terraces(add,plots,fixtures,compact){
    const bins=new Map();
    function occupy(x,z,w,d,a,y){
        const k=key(Math.floor(x/10),Math.floor(z/10));
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push({x,z,w:.5*w,d:.5*d,c:Math.cos(a),s:Math.sin(a),y});
    }
    for(const group of fixtures){
        for(let i=0;i<group.length;i+=3){
            const [x,z,w,d]=group[i];
            if(x*x+z*z>191*191)continue;
            const [a,h,tag]=group[i+2],y=group[i+1][3];
            if(tag===0||tag===7||h+y<2.51||Math.min(w,d)<.25&&h<.89)continue;
            occupy(x,z,w,d,a,y+h);
        }
    }
    function fits(x,z,w,d,c,s,y){
        const u=Math.floor(x/10),v=Math.floor(z/10);
        w=w*.5+.16;d=d*.5+.16;
        for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
            const bucket=bins.get(key(i,j));
            if(bucket)for(const b of bucket){
                if(b.y<=y+.125)continue;
                const dx=x-b.x,dz=z-b.z;
                if(Math.max(Math.abs(dx),Math.abs(dz))>14)continue;
                const X=Math.abs(c*b.c+s*b.s),Z=Math.abs(s*b.c-c*b.s);
                if(Math.abs(dx*c-dz*s)>w+X*b.w+Z*b.d||Math.abs(dx*s+dz*c)>d+X*b.d+Z*b.w)continue;
                if(Math.abs(dx*b.c-dz*b.s)>b.w+X*w+Z*d||Math.abs(dx*b.s+dz*b.c)>b.d+X*d+Z*w)continue;
                return false;
            }
        }
        return true;
    }
    const metal=[68,63,57],teak=[102,67,49],mortar=[163,142,119];
    const coat=[[206,204,184],[141,160,150],[110,144,155],[148,103,91],[175,160,121],[96,126,129],[168,179,183],[172,168,147]];
    const zinc=[[114,119,119],[137,79,55],[171,150,117],[154,166,161],[53,141,173],[83,119,152]];
    const cloth=[[60,112,144],[149,48,34],[216,174,120],[158,87,93],[175,170,134],[219,188,159]];
    const tint=(col,x)=>col.map(v=>v*x);
    for(let i=0;i<plots.length;i+=3){
        const [x,z,w,d]=plots[i];
        const [angle,y,kind]=plots[i+2];
        const radial=Math.hypot(x,z);
        if(radial>124)break;
        if(Math.min(w,d)<2.48)continue;
        const rng=seeded((x*3767+z*12117)|0);
        if(radial>99&&rng()>(compact?.31:.67))continue;
        const choose=list=>list[Math.floor(rng()*list.length)];
        const s=Math.sin(angle),c=Math.cos(angle);
        const pick=(a,b)=>[x+c*a+s*b,z-s*a+c*b];
        const place=(a,b,h,W,D,H,col,tag=8,t=0)=>
            add(...pick(a,b),W,D,angle+t,H,...col,tag,y+h);
        const front=radial<45;
        const fine=radial<69&&!compact;
        const near=radial<101;
        // Each building has a different history of repairs. At this
        // distance a few taller additions matter more than small clutter.
        const max=kind===1?1:front?4:near?2:1;
        for(let item=0;item<max;item++){
            const k=rng(),water=k<.31||kind===1,shade=!water&&k<.62;
            const large=shade&&Math.min(w,d)>5.82;
            let W=water?rng(.87,1.347):large?rng(2.8,4.69):rng(1.19,2.2);
            let D=water?W:large?rng(2.33,3.94):rng(.94,1.71);
            if(Math.min(w-W,d-D)<1.13)continue;
            let fx,fz,ok=false;
            const margin=kind===1?.33:.57;
            for(let j=0;j<8;j++){
                const sx=rng()>.5?-1:1,sz=rng()>.5?-1:1;
                fx=sx*(.5*(w-W)-margin)*(j<3?.966:rng(.04,.94));
                fz=sz*(.5*(d-D)-margin)*(j<3?.956:rng(.04,.94));
                if(fits(...pick(fx,fz),W,D,c,s,y)){
                    occupy(...pick(fx,fz),W,D,angle,y+2.4);
                    ok=true;break;
                }
            }
            if(!ok)continue;
            const put=(a,b,...args)=>place(fx+a,fz+b,...args);
            const lime=choose(coat);
            if(water){
                const body=choose([[38,40,36],[33,36,41],[31,45,51],[111,130,129],[175,177,159],[44,54,59]]);
                const dy=rng(.17,.69),h=W*rng(.97,1.38);
                put(0,0,0,W+.138,D+.138,dy,lime);
                put(0,0,dy,W,D,h,body,4);
                if(near){
                    put(0,0,h+dy,W*.51,D*.51,.095,tint(body,.92),4);
                    put(-W*.53,0,0,.056,.066,h+dy*.86,mortar);
                    put(-W*.47,0,h+dy*.86-.025,.211,.057,.054,mortar);
                }
                if(fine)for(let j=1;j<4;j++)put(0,0,dy+h*.208*j,W+.013,D+.013,.071,tint(body,.78),4);
            }else if(large){
                const H=rng(1.76,2.67),tin=choose(zinc);
                if(rng()<.48){
                    put(0,0,0,W-.112,D-.155,H,lime);
                    if(near){
                        put(-W*.236,D*.5-.059,.09,W*.332,.049,H*.777,teak);
                        if(fine)put(W*.218,D*.5-.063,H*.32,.776,.046,H*.37,metal);
                    }
                }else{
                    put(0,-D*.43,0,W-.072,.12,H,mortar);
                    for(const sign of [-1,1])put(W*.438*sign,D*.43,0,.097,.083,H,metal);
                    put(-W*.16,-D*.18,0,W*.49,D*.3,.795,teak);
                }
                put(0,0,H,W+.142,D+.061,.092,tin,9);
                if(fine){
                    for(let m=-1;m<=1;m+=2)put(W*.39*m,.027,H+.091,.034,D+.13,.059,metal);
                    for(let m=0;m<4;m++)put(rng(-.41,.42)*W,rng(-.43,.39)*D,H+.089,.252,.123,.092,teak,8,rng(-1.,1.));
                }
            }else if(k<.78){
                // Worn bedding aired over a rope cot.
                const textile=choose(cloth);
                const H=rng(.258,.459);
                put(0,0,0,W-.11,D-.15,H,teak);
                put(.022,0,H,W,D,.129,textile,10,rng(-.082,.08));
                if(front)put(-W*.357,.044,H+.121,.293,D*.63,.123,lime,8,-.09);
            }else{
                // Tiles, timber offcuts and a folded sheet. Stand the long
                // pieces on bearers so they cast a shadow above the concrete.
                const top=choose(zinc),stack=rng(.142,.718);
                put(0,0,0,W*.885,D*.936,stack,mortar);
                put(0,0,stack,W,D,.106,top,9,.12);
                if(near){
                    for(let k=0;k<3;k++)put(.04,D*(k-1)*.234,stack+.093,W*rng(.56,1.12),.111,.081,teak,8,rng(-.071,.142));
                }
            }
        }
    }
}

// Break up the silhouette of the little terrace gardens. At arm's length
// each frond uses the leaf mesh, including the shared wind field.
export function shrubs(town,trees){
    for(let i=0;i<trees.length;i+=3){
        const [x,z,w,d]=trees[i],y=trees[i+1][3],h=trees[i+2][1];
        if(w>1.9||h>2.65||x*x+z*z>54**2||y<1.2)continue;
        const r=seeded((x*6559+z*7351)|0);
        const springs=town.compact?3:5;
        const petal=r()<.37;
        for(let j=0;j<springs;j++){
            const a=(j+r(-.32,.32))*TAU/springs;
            const arm=V(x+w*.38*Math.cos(a),y+h*r(.61,1.16),z+d*.38*Math.sin(a));
            const origin=V(x,y-.05,z);
            town.tube('solid',[origin,arm],.012,3,0x66452a);
            for(let k=0;k<8;k++){
                const t=k*.081+.441;
                const point=origin.clone().lerp(arm,t);
                const dir=a+2.39996*k;
                const C=Math.cos(dir),S=Math.sin(dir);
                leaf(town,point,V(C,r(-.65,.66),S).multiplyScalar(r(.149,.315)),V(-S,.19,C),r(.116,.209),[r(.65,1.59),r(.73,1.21),.555],t*.54);
            }
            if(petal&&j%2===0)town.orb('petal',...arm.toArray(),.073,.051,.063,r()<.5?0xe6646a:0xb13044,4,2);
        }
    }
}


// Fit the street shoulders against nearby walls. Preserve a clear centre
// where the mapped grid meets the four invented lanes around the house.
export function streets(add,segments,plots,fixtures,compact){
    const occupied=[];
    for(const list of [plots,...fixtures]){
        for(let i=0;i<list.length;i+=3){
            const [x,z,w,d]=list[i],[angle,h,k]=list[i+2],y=list[i+1][3];
            const r=x*x+z*z;
            if(r>181*181||r<31*31||k===1||k===7||y>4||w*d<.29)continue;
            occupied.push([x,z,w*.5,d*.5,Math.cos(angle),Math.sin(angle)]);
        }
    }
    function free(x,z,r){
        if(Math.max(Math.abs(x),Math.abs(z))<37.32+r)return false;
        for(let i=0;i<occupied.length;i++){
            const q=occupied[i],u=x-q[0],v=z-q[1];
            if(Math.abs(u)>15||Math.abs(v)>15)continue;
            if(Math.abs(u*q[4]-v*q[5])<q[2]+r&&Math.abs(v*q[4]+u*q[5])<q[3]+r)return false;
        }
        occupied.push([x,z,r,r,1,0]);return true;
    }
    const cloth=[[132,53,34],[158,141,107],[194,158,81],[66,121,143],[182,181,168],[183,94,51],[52,115,100]];
    const trees=[[66,88,39],[72,98,61],[77,108,66],[83,105,51]];
    const dark=[38,38,35],ashes=[104,96,87],body=[73,97,100],gold=[243,168,46];
    for(let j=0;j<segments.length;j+=5){
        const [a,b,u,v,span]=segments.subarray(j,j+5);
        const x=(a+u)*.5,z=(b+v)*.5,L=Math.hypot(u-a,v-b),theta=Math.atan2(b-v,u-a);
        const s=Math.sin(theta),c=Math.cos(theta);
        const r=seeded((x*38772-z*7711)|0);
        const choose=list=>list[Math.floor(r()*list.length)];
        const radius=Math.hypot(x,z);
        if(radius<145)add(x,z,L+1.1,span*.91,theta,.082,...ashes,11,.011+r(0,.011));
        for(const sign of [-1,1]){
            if(r()>.64||L<1.74)continue;
            const t=r(-.26,.26)*L,side=sign*span*r(.51,.94);
            const cx=x+t*c+side*s,cz=z-t*s+side*c;
            const pick=r();
            const put=(i,k,h,w,d,H,col,tag=8,tilt=0)=>
                add(cx+i*c+k*s,cz-i*s+k*c,w,d,theta+tilt,H,...col,tag,h);
            if(pick<.31&&free(cx,cz,1.11)){
                const H=r(5.4,12.8),size=r(3.38,6.1),green=choose(trees);
                put(0,0,0,.31,.27,H*.87,[77,61,53]);
                put(0,0,H*.44,size,size,H*.52,green,2);
                const n=compact?5:9;
                for(let i=0;i<n;i++){
                    const dir=i*TAU/n,b=size*r(.24,.451),w=size*r(.41,.82);
                    const light=r(.8,1.41);
                    put(b*Math.cos(dir),b*Math.sin(dir),H*r(.397,.728),w,w*.89,H*r(.288,.441),green.map(x=>x*light),2,dir);
                }
            }else if(pick<.648&&free(cx,cz,.83)){
                const paint=choose(cloth),top=r(1.82,2.64),w=r(1.59,2.36);
                put(0,0,.091,w,1.08,.74,[96,74,49]);
                put(0,0,.844,w,.96,.281,choose(cloth));
                for(const side of [-1,1])put(side*w*.461,.037,0,.068,.064,top,dark);
                put(0,0,top,w+.2,1.53,.111,paint);
                if(!compact)for(const e of [-1,0,1])put(w*.31*e,0,top+.104,.076,1.58,.04,[211,191,146]);
            }else if(free(cx,cz,1.33)){
                const tone=choose([[177,177,166],body,dark,[186,166,127],[203,213,201]]);
                const tiny=r()>.41;
                put(0,0,.163,2.53,1.23,.71,tiny?[51,115,72]:tone);
                put(-.112,0,.878,1.89,1.252,.516,dark);
                put(-.17,0,1.395,tiny?2.08:1.343,1.245,.16,tiny?gold:tone);
                if(!compact)for(const e of [-1,1])put(e*1.01,.0,.062,.42,1.28,.316,dark);
            }
        }
    }
}


// Work in shallow layers behind the mapped neighbourhood. These silhouettes
// are an impression of the city through dust, not a survey of the skyline.
export function skyline(town,plots){
    const r=seeded(92119),{cos,sin}=Math;
    const iron=0x483d37,light=0xc5bda9,red=0x904031;
    function lattice(x,y,z,h,n){
        const point=(u,v)=>V(x+cos(v*TAU/3)*(1.017-.527*u/n),y+h*u/n,z+sin(v*TAU/3)*(1.017-.527*u/n));
        for(let i=0;i<n;i++){
            const col=i%4<2?red:light;
            for(let f=0;f<3;f++){
                const a=point(i,f);
                town.tube('solid',[a,point(i+1,f)],.055,4,col);
                town.tube('solid',[a,point(i,f+1)],.035,3,col);
                town.tube('solid',[a,point(i+1,f+1)],.044,3,iron);
            }
        }
        for(let j=0;j<3;j++){
            const p=point(n,j);
            town.box('solid',p.x,p.y-.75,p.z,.318,2.97,.226,light);
        }
        town.cylinder('solid',x,y+h-.97,z,.055,2.94,iron,4);
    }
    // One high mast above a cluster of existing houses in each sector.
    for(const a of [-.95,.19,1.776,3.046,4.019]){
        let best=0,base;
        for(let i=0;i<plots.length;i+=3){
            const [x,z,w,d]=plots[i],[,h,kind]=plots[i+2],l=Math.hypot(x,z);
            if(l>155)break;
            if(kind||l<79||Math.min(w,d)<6.19||h<9)continue;
            const score=(-z*cos(a)+x*sin(a))/l+.003*h;
            if(score>best){base=[x,h,z];best=score}
        }
        if(base)lattice(...base,r(10.15,16.31),7);
    }
    // Catenaries between the little service poles. Only connect rooftops
    // close in height. No wire spans the camera's departure over the house.
    let previous;
    for(let i=0;i<plots.length;i+=3){
        const [x,z,w,d]=plots[i],[a,h,kind]=plots[i+2],l=Math.hypot(x,z);
        if(l>112)break;
        if(kind||l<31||h<7.9||r()>.53)continue;
        const p=V(x+w*.233,h+r(2.3,4.29),z+d*.119);
        town.cylinder('solid',p.x,h,p.z,.052,p.y-h+.071,iron,4);
        if(r()<.58){
            const u=r(.48,1.58);
            town.box('solid',p.x,p.y-.25,p.z,2*u,.043,.052,iron);
            for(let k of [-1,0,1])town.box('solid',p.x+k*u*.86,p.y-.186,p.z,.074,.19,.089,light);
        }
        // Link to the nearest suitable neighbour.
        previous=null;let distance=21.4;
        for(let j=0;j<i;j+=3){
            const [X,Z,W,D]=plots[j],[,H,K]=plots[j+2];
            if(K||H<h-1.7||H>h+1.3||X*X+Z*Z<28*28)continue;
            const span=Math.hypot(X-x,Z-z);
            if(span<distance&&span>6.72){
                previous=V(X+W*.21,H+2.81,Z+D*.139);
                distance=span;
            }
        }
        if(!previous)continue;
        const end=previous;
        town.cylinder('solid',end.x,end.y-2.81,end.z,.046,2.9,iron,4);
        for(let j=0;j<(town.compact?1:2);j++){
            const chain=[],sag=distance*r(.061,.093);
            for(let k=0;k<9;k++){
                const u=k/8,P=p.clone().lerp(end,u);
                P.y-=.13*j+4*u*(1-u)*sag;
                chain.push(P);
            }
            town.tube('solid',chain,.021,3,0x312a27);
        }
    }
    const crest=seeded(6871);
    for(let i=0;i<293;i++){
        const a=i*TAU/293+r(-.024,.024),l=r(513,1273);
        const district=Math.pow(.5+.5*cos(6.*a-.6),10.);
        const x=l*sin(a),z=-l*cos(a),b=r(18,51),d=r(18,42);
        const y=r(14,34)+district*r(7,36);
        const c=r()<.3?0x8e7969:0x9c9484;
        town.box('horizon',x,y*.5,z,b,y,d,c);
        if(i%4===1)town.box('horizon',x-b*.17,y+r(1,3.56),z,b*.49,7.27,d*.51,c);
        if(crest()<.67)town.box('horizon',x+.21*b,y+2.,z+.262*d,b*.18,crest(4.2,8.6),d*.28,c);
        if(crest()<.146)town.box('horizon',x,y+6.,z+.276*d,.73,16.14,.88,iron);
    }
}


// A bow of bamboo, two colours of tissue, a small triangular stabiliser.
// UV carries offsets from the line attachment for the patang wind shader.
export function patang(town,x,y,z,id,colour){
    const mesh=town.use('patang'),r=seeded(1014+id);
    const scale=r(.63,.942),bank=r(-.42,.47),left=Math.cos(bank),lift=Math.sin(bank);
    const side=r(-.53,.38),c=Math.cos(side),s=Math.sin(side);
    const point=(i,j,d,col=colour)=>{
        const a=(i*left+j*lift)*scale,b=(j*left-i*lift)*scale;
        const p=V(x+c*a+s*d,y+b,z+c*d-s*a);
        return town.point(mesh,p,V(s,-.31,c).normalize(),a,b,col,id);
    };
    const apex=point(0,.591,.066),tail=point(0,-.536,-.108);
    for(const sign of [-1,1]){
        const mid=point(.215*sign,.061,.081);
        const tip=point(.562*sign,.032,-.059,id%4===1?0xeee8ca:colour);
        mesh.idx.push(tail,mid,apex,mid,tip,apex,tail,tip,mid);
    }
    const edge=id%4===1?0xe9b849:colour;
    mesh.idx.push(tail,point(-.144,-.744,-.151,edge),point(.144,-.744,-.151,edge));
    if(id%3===1){
        let a=point(-.021,-.727,-.143),b=point(.018,-.727,-.143);
        for(let i=1;i<9;i++){
            const dx=.139*Math.sin(i*.53),dy=-.727-i*.12,d=-.148-i*.052;
            const u=point(dx-.015,dy,d,edge),v=point(dx+.015,dy,d,edge);
            mesh.idx.push(a,b,u,b,v,u);a=u;b=v;
        }
    }
}

