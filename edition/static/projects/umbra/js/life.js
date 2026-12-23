/** Courtyard fauna and the visible air. World units are metres. */
import * as T from './three.module.min.js';
import {tint} from './mason.js';
import {dove,gesture} from './dove.js';
import {seeded,shared} from './common.js';
import {V,PI,TAU,clamp,smooth,mix,DEG} from './astronomy.js';

const {sin,cos}=Math;
function feather(b,p,dir,len,side,col,mark=1,arch=.0029){
    const g=b.use('plume');
    const axis=dir.clone().normalize(),slant=side.clone().normalize();
    const up=V().crossVectors(axis,slant).normalize();if(up.y<0)up.negate();
    const rows=[0,.224,.44,.67,Math.max(.695,Math.min(.884,mark)-.021),
        Math.min(.91,mark+.02),.936,.973,.99,1];
    const spoke=side.length();
    for(let j=0;j<rows.length;j++){
        const t=rows[j];
        const width=(.71+.29*smooth(0,.46,t))*(.04+.96*Math.sqrt(Math.max(0,1.-smooth(.807,1.,t))));
        const value=(mark<.99?(1.-.625*smooth(mark-.02,mark+.02,t)):1.)*(.66+.34*smooth(0,.39,t))+.17*smooth(.964,.985,t);
        for(let i=0;i<=4;i++){
            const k=i*.5-1.;
            const w=k*width;
            const bend=arch*(1.-k*k*.48)*sin(PI*t)-.00147*w;
            const place=p.clone().addScaledVector(axis,t*len).addScaledVector(side,w+.12*t*t).addScaledVector(up,bend);
            const n=up.clone().addScaledVector(slant,(w*arch+.00147)*.68/spoke).addScaledVector(axis,-arch*PI*cos(PI*t)/len).normalize();
            const m=b.point(g,place,n,k,t,tint(col,value*(.9+.12*k+.13*(1.-k*k))),3);
            if(i&&j)g.idx.push(m-6,m-5,m,m-6,m,m-1);
        }
    }
}
// The dark bars are the exposed tips of the greater and median coverts.
// The airfoil is layered on both faces. Inner feathers follow the ulna,
// the primary fan follows the wrist, so the tip lags on every downstroke.
function remiges(b,k,primary){
    if(!primary){
        b.orb('plume',k*.056,.001,-.009,.086,.012,.035,0x727d8b,18,10);
        for(let j=0;j<11;j++){
            const t=j/10;
            feather(b,V(k*(-.012+.145*t),.0017-.0014*t,-.027),V(k*(-.205+.19*t),-.073,-1),
                .096+.029*t,V(.0107*k,.0,.0018),tint(0x828b9a,1-.145*sin(j*3.84)),.78,.0054);
        }
        for(const s of [-1,1]){
            for(let j=0;j<3;j++){
                for(let i=0;i<12;i++){
                    const t=(i+j*.14)/11;
                    const y=s*(.0061+.0043*(j+sin(t*PI)));
                    const colour=tint(j===2?0x7e8b9b:0x9da4ae,(1-.128*sin(i*13.91+j*3.85))*(s<0?.814:1.));
                    feather(b,V((-.009+t*.143)*k,y,.014+.003*j),V(k*(-.15+.184*t),-s*.072,-1),
                        (.111-.0277*j)*(.87+.22*t),V(k*.0121,0,.001),colour,j===2?1:.808,s*.0022);
                }
            }
        }
    }else{
        // Ten tapering primaries overlap all the way out to the fingers.
        for(let j=0;j<11;j++){
            const theta=-.33+j*.156;
            const len=.178+.026*cos((j-2.)*.36)-.024*smooth(6,10,j);
            feather(b,V(k*.003,.001-j*.00032,-.039-.012*smooth(5,10,j)),
                V(k*cos(theta),-.097,-sin(theta)),len,
                V(k*.016*sin(theta),.00028,.016*cos(theta)),tint(0x5c6878,1.+.118*cos(2.5*j)),.877,.0065);
        }
        for(const s of [-1,1]){
            for(let j=0;j<3;j++){
                for(let i=0;i<12;i++){
                    const a=-.26+i*.158;
                    const p=V(.002*k,s*(.0058+.0026*j),-.018+.007*j);
                    const col=tint(j===0?0x848e9b:0x939ea8,(.88+.13*cos(i*3.55+j*2.05))*(s<0?.74:1));
                    feather(b,p,V(k*cos(a),-.074,-sin(a)),(.121-.028*j)*(1.-.13*sin(a*2.73)),V(k*.012*sin(a),0,.012*cos(a)),col,j===0?.82:1,s*.003);
                }
            }
        }
    }
}
const routes=[
    [[3.131,.485,-.773],[2.66,1.15,-.412],[1.427,3.31,2.64],[.11,5.78,5.31],[-.642,5.005,6.494]],
    [[-2.364,.326,.344],[-1.62,1.12,.857],[1.35,3.44,1.66],[4.53,5.79,2.347],[5.723,5.005,2.76]],
    [[-2.025,8.582,-6.652],[-2.62,9.59,-7.93],[-5.46,10.7,-10.16],[-9.42,11.31,-7.63],[-8.31,8.661,-3.14]],
    [[-5.946,8.582,1.07],[-6.63,9.58,2.34],[-7.51,10.75,5.19],[-5.85,10.48,7.85],[-2.93,8.582,6.64]]
];
const paths=routes.map(r=>new T.CatmullRomCurve3(r.map(p=>V(...p))));
const cues=[[6.95,36.77,2.04,-1.09,3.403],[18.18,50.98,1.92,1.26,4.6],[7.29,34.12,2.88,.16,-1.3],[19.11,48.46,2.56,1.31,-2.31]];
// When the day goes quiet, allow every bird already in the air to
// complete its trip. The same cycle runs the wings in the sound score.
export function inFlight(t){
    const time=t%53.;
    return cues.some(([out,back,d])=>time>out-.23&&time<out+d+.23||time>back-.23&&time<back+d+.23);
}
export class Flock{
    constructor(world){
        this.poses=world.u.uPose.value;
        // Only the pose of an open wing differs between birds. The two pairs
        // of feather buffers can live on the GPU once for the whole flock.
        const open=new Map();
        this.birds=paths.map((_,i)=>dove(world.light.material,[.97,.83,1.14,.81][i],i,world.quality,remiges,open));
        this.birds.forEach(({f},i)=>{f.scale.setScalar([1.04,1.13,1.03,.96][i]);world.court.add(f);if(i<2)world.u.uPerch.value[i]=f.position});
    }
    update(s,t){
        const time=t%53.;
        this.birds.forEach((bird,i)=>{
            const {f}=bird;
            const [start,back,period,yaw,turned]=cues[i],route=paths[i];
            const forth=time<back;
            const stage=clamp((time-(forth?start:back))/period);
            const power=smooth(0,.069,stage)*(1.-smooth(.927,1.,stage));
            // A pigeon flares before touching down. Stop horizontal travel
            // gradually during the last 140 ms, circling into the perch.
            const brake=.14/period,last=clamp((1.-stage)/brake);
            const progress=last===1?stage:1.-brake*last*last*(2.-last);
            const q=forth?progress:1-progress;
            const p=route.getPoint(q);
            const d=route.getTangent(q).multiplyScalar(forth?1:-1);
            const nominal=q<.5?yaw:turned;
            let heading=Math.atan2(d.x,d.z);
            heading-=Math.round((heading-nominal)/TAU)*TAU;
            const yawTime=.342/period;
            const facing=smooth(0,yawTime,stage)*(1.-smooth(1.-.37/period,1.,stage));
            const phase=(time-(forth?start:back))*TAU*(5.91+i*.19);
            const active=smooth(.07,.77,s.light);
            const lift=Math.sin(phase);
            const lean=clamp(.61*Math.asin(d.y),-.39,.53);
            f.position.copy(p);f.position.y+=power*(.046-.024*lift);
            f.rotation.set(-power*lean,mix(nominal,heading,facing),power*.22*(i%2?1:-1)*Math.sin(q*TAU+.8),'YXZ');
            const peck=smooth(.62,.97,sin(2.16*t+i*3.8-.643)*.52+.48*sin(1.78*t+2.3))*active*(1-power);
            const x=time-(forth?start:back);
            const prep=smooth(-.204,-.044,x)*(1-smooth(-.041,.099,x));
            const land=smooth(period-.117,period+.021,x)*(1-smooth(period+.024,period+.215,x));
            const flight=smooth(-.052,.079,x)*(1.-smooth(period-.126,period+.092,x));
            gesture(bird,i,this.poses[i],t,phase,power,flight,peck,prep,land);
        });
    }
}

const motes=shared+`
uniform sampler2D uDepthSun;
uniform mat4 uShadowMatrix;
uniform float uWind;
attribute vec3 params;
varying float vPower;
void main(){
    vec3 p=position;
    float t=uTime*params.y;
    p.x+=uWind*(1.6*sin(.22*t+p.y)+.19*cos(1.2*t+p.z));
    p.y+=.89*sin(.4*t+p.x)+.096*sin(t*1.27);
    p.z+=.69*cos(.69*t+p.x)*uWind;
    vec3 sc=(uShadowMatrix*vec4(p,1.)).xyz*.5+.5;
    vec2 z=texture2D(uDepthSun,sc.xy).rg;
    float visible=smoothstep(-.0007,.0007,z.x+z.y/255.-sc.z);
    vec4 v=viewMatrix*vec4(p,1.);
    float d=max(-v.z,.049);
    float glow=pow(max(0.,dot(uLightDir,normalize(p-uObserver))),4.);
    float width=uPixels.y*projectionMatrix[1][1]*params.x/d;
    float coc=.0023*uPixels.y*(1.-smoothstep(.13,.61,d));
    float size=min(42.,max(width,1.75)+coc);
    gl_PointSize=size;
    float glint=.65+.34*cos(3.77*t+p.z*32.);
    vPower=(.03+visible*.71)*uLight*params.z*(.67+glow)*glint;
    vPower*=min(1.,3.*sq(width/size))*smoothstep(.18,.42,d)*(1.-smoothstep(9.,19.,d));
    gl_Position=projectionMatrix*v;
}`;
const inAir=shared+`
varying float vPower;
void main(){
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p)*4.;
    float visible=exp(-2.6*r)*(1.-smoothstep(.61,1.,r));
    gl_FragColor=vec4(vec3(1.,.819,.57)*vPower*visible,1.);
}`;
export class Specks{
    constructor(world){
        const rng=seeded(664),pos=[],params=[];
        const count=world.quality?4700:1950;
        for(let i=0;i<count;i++){
            pos.push(rng(-5.31,5.29),rng(.18,7.9),rng(-6.15,6.28));
            params.push(rng(.00061,.00187),rng(.136,.443),rng(.23,.91));
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('params',new T.Float32BufferAttribute(params,3));
        const particles=new T.Points(g,new T.ShaderMaterial({uniforms:world.u,
            vertexShader:motes,fragmentShader:inAir,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
        this.scene=new T.Scene();this.scene.add(particles);
    }
}
