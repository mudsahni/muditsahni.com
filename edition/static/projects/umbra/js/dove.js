/** Rock doves. Morphology is in millimetres, +Z toward the beak.
 * The surfaces of the breast, hackles, throat, jaw and crown are continuous.
 * Each bird has a single pose for the head, the neck and its shadow. */
import * as T from './three.module.min.js';
import {Batch,tint} from './mason.js';
import {V,clamp,smooth,mix,PI,TAU} from './astronomy.js';
import {seeded} from './common.js';

const {sin,cos,sqrt,abs}=Math;
const mm=(x,y,z)=>V(.001*x,.001*y,.001*z);
const bodyPlan=[
 // Y, half width, rear and front, base pigment
 [51, .6,-25,-24,0x68646b],[55,18,-47,5,0x737582],[62,31,-67,27,0x81848d],
 [71,43,-87,42,0x878c98],[79,49,-99,56,0x818592],[93,54,-104,68,0x767c87],
 [105,56,-87,78,0x707584],[117,55,-69,82,0x686e7f],[129,52,-51,82,0x62667a],
 [141,46,-34,81,0x545b68],[151,41,-14,80,0x4e5766],[161,35,6,79,0x485160],
 [175,29,22,78,0x444d5c],[186,25,29,77,0x414d5c],[198,22,33,77,0x475465],
 [206,23,34,81,0x4f5c67],[211,25,35,91,0x535e67],[215,25.4,36,98,0x505d6b],
 [220,25,37,96,0x484f60],[227,24.6,39,95,0x444f60],[233,23.1,41,93,0x455368],
 [239,19.8,44.7,89,0x495467],[244,14.5,50,84,0x49556a],[247,9,56,78,0x4f5c6e],
 [248.4,3,64,71,0x4c5564],[248.6,.07,67,67.14,0x4c5564]
];
// Z, lateral centre, centre height, lateral and vertical half axes
const mantle=[
 [-143,30,77,.1,.2],[-127,34,87,4,9],[-109,36,95,8,17],
 [-86,38,106,12,25],[-56,40,116,16.5,33],[-34,42,125,18.6,37],
 [-12,45,130,18,39],[8,45,135,17,37],[24,43,138,15.8,33],
 [37,41,139,12,26],[48,39,138,9,18],[57,37,137,4,9],[60,36,135,.1,.3]
];
function loft(table,z){
    const last=table.length-1;
    z=clamp(z,table[0][0],table[last][0]);
    let i=0;while(i<last-1&&table[i+1][0]<z)i++;
    const p=table[Math.max(0,i-1)],a=table[i],b=table[i+1],q=table[Math.min(i+2,last)];
    const h=b[0]-a[0],t=(z-a[0])/h,s=t*t*(3-2*t);
    const sample=k=>mix(a[k],b[k],s)+t*(1-t)*h*((1-t)*(b[k]-p[k])/(b[0]-p[0])-t*(q[k]-a[k])/(q[0]-a[0]));
    return {sample,i,s};
}
function torso(y,phi){
    const j=loft(bodyPlan,y),w=j.sample(1),a=j.sample(2),b=j.sample(3);
    const z=.5+.5*cos(phi);
    return mm(sin(phi)*w*(1.+.18*(z-.5)*smooth(212,112,y)),y,mix(a,b,z));
}
function colourAt(y,c){
    const {i,s}=loft(bodyPlan,y);
    const a=tint(bodyPlan[i][4]),b=tint(bodyPlan[i+1][4]);
    return a.map((v,k)=>c*mix(v,b[k],s));
}
function wing(z,phi,k){
    const {sample:f}=loft(mantle,z);
    const dorsal=smooth(-.1,1.2,sin(phi));
    const slant=f(1)-22*dorsal-9.83*smooth(-11,-114,z);
    return mm(k*(slant+f(3)*cos(phi)),f(2)+f(4)*sin(phi)-dorsal*4.3,z);
}
function surface(b,g,fn,colour,kind,table,section,step,normalSign){
    const count=(table.length-1)*step,span=section+1;
    for(let row=0;row<=count;row++){
        const k=Math.min(table.length-2,Math.floor(row/step));
        const v=mix(table[k][0],table[k+1][0],row/step-k);
        const rgb=colour(v);
        for(let i=0;i<=section;i++){
            const u=TAU*i/section;
            const p=fn(v,u);
            const n=fn(v,u+.003).sub(fn(v,u-.003)).cross(fn(v+.035,u).sub(fn(v-.035,u))).normalize().multiplyScalar(normalSign);
            const j=b.point(g,p,n,i/section,v*.001,rgb,kind);
            if(i&&row)g.idx.push(j-span-1,j-span,j,j-span-1,j,j-1);
        }
    }
}
// A sequence of overlapping, cupped contour feathers whose rachises bend
// along the underlying skin. Position the tips above the next course.
function tile(b,g,fn,kind,ink,sign,nu=4,nv=4){
    const stride=nu+1;
    for(let row=0;row<=nv;row++){
        const t=[0,.42,.74,.938,.991][row]??1;
        const a=nv===4?t:row/nv;
        for(let i=0;i<=nu;i++){
            const s=(2*i/nu)-1;
            const p=fn(a,s),d=fn(a+.002,s).sub(p),side=fn(a,s+.002).sub(p);
            const n=side.cross(d).normalize().multiplyScalar(sign);
            const colour=ink(a,s);
            const j=b.point(g,p,n,s,a,colour,kind);
            if(i&&row)g.idx.push(j-stride-1,j-stride,j,j-stride-1,j,j-1);
        }
    }
}
function trunk(b,shade,id,fine,random){
    const g=b.use('plume'),base=8+id*4;
    surface(b,g,torso,y=>colourAt(y,shade),base,bodyPlan,fine?32:18,fine?2:1,1);
    if(!fine)return;
    // Slip the narrow neck feathers under one another. The stagger and
    // the lifted rims break the silhouette against a bright background.
    for(let row=0;row<15;row++){
        const Y=208-row*7.85;
        const count=Math.round(13+15*smooth(185,106,Y));
        for(let i=0;i<count;i++){
            const phi=TAU*(i+.46*(row%2)+random(-.13,.13))/count;
            if(Y<146&&cos(phi)<.33)continue;
            const width=PI/count*random(1.07,1.39);
            const lean=random(-.125,.125)-.108*sin(phi);
            const tip=Y+random(-2.1,2.1),length=random(12.4,17.7);
            const lift=random(.61,1.52)+(cos(phi)<-.5?random(0,1.41):0);
            const pigment=colourAt(Y+2,shade*random(.84,1.18));
            const fn=(a,k)=>{
                const u=phi+lean*(1-a)+k*width*(1.-.31*(1-a));
                let h=tip+(1.-a)*length;
                h+=k*k*(2.7+2*a*a);
                const p=torso(h,u);
                const offset=.001*(-1.1+(lift+1.1)*a-.58*k*k-.26*k);
                p.x+=sin(u)*offset;p.z+=cos(u)*offset;
                return p;
            };
            tile(b,g,fn,base+1,(a,k)=>tint(pigment,.82+.185*a+.058*k),-1,3,3);
        }
    }
}


// The trailing part of each folded wing is a stack of vanes. Each has its
// own convex upper face, pale margin and darker shaft through the centre.
function quill(b,root,tip,side,bend,tone,bar=.73){
    const d=tip.clone().sub(root),n=side.clone().cross(d).normalize();
    const flip=n.y<0?-1:1;n.multiplyScalar(flip);
    const g=b.use('plume');
    tile(b,g,(t,k)=>{
        const arc=sin(t*PI);
        return root.clone().addScaledVector(d,t-.055*k*k*t*t)
            .addScaledVector(side,(1-.50*t*t*t)*k+.13*arc)
            .addScaledVector(n,bend*arc+.00068*(1-k*k-.36*k));
    },3,(t,k)=>tint(tone,(.56+.44*t)*(1.-.70*smooth(bar-.09,bar+.03,t))
        *(.86+.18*(1.-k*k))+.24*smooth(.966,.982,t)+.088*k*k),flip,4,9);
}
function tail(b,shade){
    for(let j=-5;j<=5;j++){
        const k=j/5;
        quill(b,mm(k*9,94,-56),mm(k*25,27+7*k*k,-189+10*k*k),
            mm(8,-1,0),.0041,tint(0x647080,shade*(1.+.15*cos(j*5.67))),.806);
    }
}
function mantleWing(b,k,shade,fine,rng){
    const g=b.use('plume');
    const fn=(z,u)=>wing(z,u,k);
    surface(b,g,fn,z=>tint(0x868f9b,shade*(.26+.69*smooth(-112.,-22.,z))),2,mantle,
        fine?24:14,fine?2:1,k);
    for(let j=0;j<10;j++){
        const a=j/9.;
        const tip=mm(k*(12+13*a),42+34*a,-179+48*a);
        const root=mm(k*(37+14*a),103+15*a,-28);
        const side=mm(k*(-6+1*a),8.7,2);
        quill(b,root,tip,side,.0057,tint(0x414955,shade*rng(.79,1.11)),1.24);
    }
    // The two bars are the black tips of successive rows of coverts. Let
    // the ends of these feathers, rather than a stripe in a map, form them.
    const courses=[[-114,65,7],[-92,47,8],[-65,44,9],[-39,34,10],[-20,29,12],[-4,24,13],[11,21,13],[22,17,12],[32,15,11],[41,10,9]];
    for(let row=0;row<courses.length;row++){
        const [base,length,count]=courses[row];
        for(let j=0;j<count;j++){
            const arc=1.4;
            const theta=-1.22+2*arc*(j+.36+.22*(row%2)+rng(-.245,.245))/count;
            const bend=.44*sin(theta-.15);
            const radius=arc/count*rng(1.16,1.36);
            const root=base+length+rng(-.74,1.71);
            const end=base+length*.093+length*.31*bend+rng(-2.77,3.04);
            const dark=row===1||row===2;
            const light=rng(.80,1.082)*shade*(.79+.24*smooth(0,5,row));
            const grey=tint(row>4?0x97a3ae:row>0?0x8895a4:0x4e5b6c,light);
            const burn=rng(.57,.71);
            const layer=rng(1.54,2.21);
            const rake=.106+rng(-.129,.169);
            const at=(t,s)=>{
                const phi=theta+s*radius*(1.-.18*(1.-t))+rake*(1.-t);
                const z=mix(root,end,t)+(t*t*s*s*(.166-.04*t)+t*t*s*.023)*(root-end);
                const p=fn(z,phi);
                const puff=.001*(-.98+layer*1.56*t-.70*s*s+.003*base-.31*s);
                return p.addScaledVector(V(k*cos(phi),sin(phi),-.19),puff);
            };
            tile(b,g,at,4,(t,s)=>{
                const coal=dark?mix(1.,.117,smooth(burn-.094,burn+.042,t-.026*s)):1.;
                return tint(grey,(.8+.225*t+.078*s)*coal+.041*smooth(.963,1.,t));
            },-k,fine?4:3,fine?5:4);
        }
    }
}

function legs(b,detail){
    for(const k of [-1,1]){
        const lead=k===1?-10:14,x=19*k;
        const haunch=mm(x,84,-11+lead*.38),joint=mm(22*k,31,-16+lead*.72);
        b.tube('plume',[haunch,mm(x,57,-16+lead*.54),mm(22*k,39,-17+lead*.70),joint],
            [.021,.014,.0071,.0041],12,0x71727b);
        if(detail)for(let m=0;m<16;m++){
            const a=m*.3927;
            const begin=mm(x+13.2*sin(a),61,-16+lead*.53+13.2*cos(a));
            const mid=mm(21*k+10.17*sin(a),47,-16+lead*.626+10.17*cos(a));
            const end=mm(22*k+4.64*sin(a),33.5+4.6*cos(m*4.35),-17+lead*.70+4.64*cos(a));
            b.tube('plume',[begin,mid,end],[.0039,.00268,.00024],6,tint(0x858695,.92+.21*cos(m*2.704)));
        }
        const toe=mm(23*k,5,9+lead);
        b.tube('solid',[mm(22*k,39,-17+lead*.68),joint,mm(22*k,21,-9+lead*.86),toe],
            [.00365,.00435,.00316,.00355],10,0xa94c48);
        if(detail)for(let i=1;i<11;i++){
            const pt=joint.clone().lerp(toe,i/12);
            b.orb('solid',pt.x,pt.y,pt.z,.00358,.00239,.00323,0xbe6862,8,4);
        }
        b.orb('solid',toe.x,toe.y,toe.z,.0058,.0038,.0068,0xb55859,9,6);
        for(let j=-1;j<=2;j++){
            const d=j===2?mm(-4*k,0,-26):mm(j*17+k*3,0,34-13*abs(j));
            const nail=toe.clone().add(d);nail.y=.0027;
            const pad=toe.clone().lerp(nail,.43);pad.y=.0031;
            const last=toe.clone().lerp(nail,.82);last.y=.0039;
            b.tube('solid',[toe,pad,last,nail],[.0024,.0021,.0019,.0014],8,0xc5625d);
            for(const p of [pad,last])b.orb('solid',p.x,p.y,p.z,.00226,.00226,.0024,0xc8756d,7,4);
            const a=nail.clone().addScaledVector(d,.176);a.y=.0036;
            const end=nail.clone().addScaledVector(d,.284);end.y=.00017;
            b.tube('solid',[nail,a,end],[.00126,.00107,.0001],7,0x3c2e2d);
        }
    }
}


// A low saddle of scapulars over the roots of both wings. Its vaulted
// surface continues the curve of the neck down to the base of the tail.
function saddle(b,shade,detail,rng){
    const g=b.use('plume');
    const rows=[[-158,57,.8,1.4],[-136,79,14,9],[-105,112,28,20],
        [-76,132,34,33],[-42,148,41,39],[-15,160,43,33],[8,166,41,28],
        [31,161,36,22],[48,145,23,20],[54,139,.1,.1]];
    function ridge(z,u){
        const {sample:f}=loft(rows,z);
        return mm(sin(u)*f(2),f(1)-f(3)*(1.-cos(u)),z);
    }
    surface(b,g,ridge,z=>tint(0x79818f,shade*(.40+.48*smooth(-136,-35,z))),2,rows,18,2,-1);
    for(let j=0;j<7;j++){
        const count=detail?11:7;
        for(let i=0;i<count;i++){
            const phi=2.12*((i+.34+.23*(j%2)+rng(-.15,.15))/count-.5);
            const end=-137+j*21+rng(-4.2,4.2)+13*Math.abs(phi);
            const start=end+38;
            const hue=tint(0x84909f,shade*rng(.87,1.12)*(.52+.57*smooth(-130,-8,end)));
            const blade=(t,u)=>{
                const a=phi+u*1.37/count+.12*phi*t;
                const p=ridge(mix(start,end,t-.109*u*u*t*t),a);
                const height=(-1.45+4.78*t-.68*u*u-.24*u)*.001;
                return p.addScaledVector(V(sin(a),cos(a),-.31),height);
            };
            tile(b,g,blade,4,(t,k)=>tint(hue,.76+.3*t+.071*k),1,detail?4:3,detail?4:3);
        }
    }
}

// Eyes and bill share one rigid transform. Only the throat bends.
function bill(b){
    function cast(points,colour){
        const g=b.use('solid');
        const n=16;
        for(let i=0;i<points.length;i++){
            const [z,y,w,h]=points[i],a=points[Math.max(0,i-1)],c=points[Math.min(i+1,points.length-1)];
            for(let j=0;j<=n;j++){
                const p=j*TAU/n;
                const nx=sin(p)*h,ny=cos(p)*w;
                const dz=(nx*sin(p)*(c[2]-a[2])+ny*((c[1]-a[1])+cos(p)*(c[3]-a[3])))/(c[0]-a[0]);
                const k=b.point(g,mm(w*sin(p),y+h*cos(p),z),V(nx,ny,-dz).normalize(),i/(points.length-1),j/n,
                    tint(colour,1.-.6*(1-smooth(0,3,i))+.21*smooth(3,6,i)));
                if(i&&j)g.idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
            }
        }
    }
    cast([[83,216,10,9],[91,216,9,6.87],[99,215,6.5,4.4],[106,212,5.14,3.7],
        [112,209,3.69,3.15],[116,206,2.21,2.23],[119,201,.28,.56]],0x363640);
    cast([[85,212,9,4],[97,209.66,5.98,2.96],[102,208,5.38,2.58],[110,205,3.12,1.89],[116,203,.3,.28]],0x282933);
    for(const k of [-1,1]){
        b.orb('solid',.0033*k,.2192,.0964,.0044,.00398,.0056,0xc8c7bf,11,8);
        b.orb('solid',.005*k,.2186,.1007,.0024,.0016,.0036,0x969395,10,8);
        b.orb('solid',.00614*k,.21865,.1014,.0011,.00068,.0023,0x36373b,8,6);
    }
}
function eyes(b){
    for(const a of [-1,1]){
        // Dark orbital rim followed by amber iris, black pupil and the
        // point reflection of the open sky. The group closes for a blink.
        const x=.024*a;
        b.orb('solid',x,0,.074,.0026,.00598,.00608,0x352e32,17,10);
        b.orb('solid',x*1.036,0,.074,.00208,.00524,.00537,0xb68b69,17,10);
        b.orb('solid',x*1.057,0,.074,.00195,.00426,.0043,0x512d22,16,10);
        b.orb('solid',x*1.091,0,.074,.00141,.00375,.00383,0xd05e11,16,12);
        b.orb('solid',x*1.102,-.00024,.0742,.00124,.00285,.00297,0xe79729,16,12);
        b.orb('solid',x*1.15,0,.07425,.00087,.00214,.00224,0x0a1013,16,12);
        b.orb('solid',x*1.18,.00132,.075,.00032,.00046,.00051,0xfffcf5,8,5);
    }
}

export function dove(material,shade,id,level,wingFlight,open){
    const fine=level===2||(id===0)||(level===1&&id===1);
    const random=seeded(189+id);
    const b=new Batch(),f=new T.Group();
    const make=fun=>{fun(b);return b.build(material)};
    const chest=make(b=>{trunk(b,shade,id,fine,random);saddle(b,shade,fine,random)});
    const fan=make(b=>tail(b,shade)),feet=make(b=>legs(b,fine)),face=make(bill),iris=make(eyes);
    const pivot=new T.Group(),rig=new T.Group();
    iris.position.y=.227;face.add(iris);rig.matrixAutoUpdate=false;
    rig.add(face);pivot.add(chest,fan,rig);f.add(pivot,feet);
    const wings=[];
    for(const k of [-1,1]){
        const layers=make(b=>mantleWing(b,k,shade,fine,random));
        const rest=new T.Group();
        const anchor=V(.038*k,.135,.027);
        rest.position.copy(anchor);layers.position.copy(anchor).negate();rest.add(layers);
        if(!open.has(k))open.set(k,[make(b=>wingFlight(b,k,false)),make(b=>wingFlight(b,k,true))]);
        const [elbow,hand]=open.get(k).map(part=>part.clone());
        elbow.position.copy(anchor);
        hand.position.set(.128*k,.002,.0);elbow.add(hand);pivot.add(elbow,rest);
        wings.push({elbow,hand,rest,k});
    }
    return {f,fan,feet,rig,iris,pivot,wings};
}
const turn=new T.Euler(),root=new T.Matrix4().makeTranslation(0,-.151,-.045);
const heel=new T.Matrix4().makeTranslation(0,-.068,0);
export function gesture(bird,id,matrix,t,phase,power,flight,peck,prep,land){
    const {fan,feet,rig,iris,pivot,wings}=bird;
    const breathe=.0019*cos(t*3.52+id*5);
    const lift=sin(phase);
    const attention=.38*sin(.95*t+id*17)*(.61+.39*sin(t*1.259+id))+.12*Math.tanh(sin(2.88*t+2.74*id)*6.);
    const nod=.042*cos(t*4.84+id*12.);
    const nodY=.0023*sin(2.13*t+id)+.0021*sin(t*8.22);
    const glance=id===0?.409*smooth(5.649,6.03,t)*(1.-smooth(6.22,6.4,t)):0;
    const liftHead=1.-smooth(.2,1.,prep+1.93*power);
    const bend=peck*liftHead;
    const bob=power*.0035*cos(phase+.93);
    turn.set(.813*bend+.573*power-.088*prep+nod,glance+attention*(1.-power)*(.96-.69*bend),.046*cos(t*2.43)*(1.-power),'YXZ');
    matrix.makeRotationFromEuler(turn);
    matrix.setPosition(0,.151-.023*bend-.021*power+breathe+nodY,.045+.014*bend+.021*power+.004*prep);
    matrix.multiply(root);
    rig.matrix.copy(matrix);rig.matrixWorldNeedsUpdate=true;
    const blink=(t+.953+id*.74)%3.79;
    iris.scale.y=1.-.974*(1.-smooth(.001,.054,Math.abs(blink-.049)));
    pivot.position.y=-.017*prep+.0032*power+bob-.013*land;
    pivot.position.z=.009*prep;
    pivot.rotation.x=.075*prep+.033*land+.212*power;
    fan.rotation.x=power*.069-.05*prep;fan.scale.x=1.+power*.62+.27*land;
    feet.matrixAutoUpdate=false;
    feet.matrix.makeRotationX(power*1.26).scale(V(1.,1.-.237*prep-.19*land,.999));
    feet.matrix.setPosition(0,.068+pivot.position.y,pivot.position.z);
    feet.matrix.multiply(heel);feet.matrixWorldNeedsUpdate=true;
    for(const {elbow,hand,rest,k} of wings){
        const stretch=flight;
        const open=smooth(.029,.92,stretch);
        rest.visible=stretch<.984;
        rest.rotation.set(-.087*power,k*(-1.064*stretch),k*(.71*stretch+.041*prep+.011*cos(t*3.52+id*5)),'YXZ');
        rest.scale.set(1.-.74*open,1.-.74*open,1.-.934*open);
        elbow.visible=stretch>.018;
        elbow.rotation.set(.173*sin(phase)*stretch,k*(1.-stretch)*1.45,k*mix(.31,.231+.973*lift,stretch),'YXZ');
        elbow.scale.x=.33+.67*stretch;
        elbow.scale.y=.42+.58*stretch;
        elbow.scale.z=.46+.54*stretch;
        hand.rotation.set(.085*cos(phase),k*mix(.2,.018+.213*(.5+.5*cos(phase)),power),k*(.38*sin(phase-.85)-.186));
        hand.scale.x=.55+.45*stretch;
    }
}
