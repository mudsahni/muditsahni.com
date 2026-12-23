// Magnitudes and B−V colour from a separate open catalogue. The stars have
// no centre of projection in the courtyard. Their fixed directions live in
// the same inertial frame as the Sun. No star texture or screen-space noise.
import * as T from './three.module.min.js';
import {V,TAU,PI} from './astronomy.js';
import {pathFor} from './common.js';

export function decodeStars(bytes){
    const start=bytes.indexOf(10)+1,head=JSON.parse(new TextDecoder().decode(bytes.subarray(0,start-1)));
    const data=new DataView(bytes.buffer,bytes.byteOffset+start,bytes.byteLength-start);
    const size=head.count;
    if(data.byteLength!==size*6)throw Error('Incomplete stellar catalogue');
    const position=new Float32Array(3*size),light=new Float32Array(2*size),names=[];
    for(let i=0;i<size;i++){
        const a=data.getUint16(6*i,true)*TAU/65536,b=(data.getUint16(6*i+2,true)/65535-.5)*PI;
        position[3*i]=Math.sin(a)*Math.cos(b);
        position[3*i+1]=Math.sin(b);
        position[3*i+2]=Math.cos(a)*Math.cos(b);
        const m=light[i*2]=data.getInt8(6*i+4)/16;
        light[i*2+1]=data.getInt8(6*i+5)/48;
        if(head.names[i]){
            const [name,distance]=head.names[i];
            names.push({name,distance,m,axis:V().fromArray(position,3*i)});
        }
    }
    return {position,light,names};
}
export async function skyData(){
    const resp=await fetch(pathFor('stars.bin'));
    if(!resp.ok)throw Error('Unable to load the star catalogue');
    return decodeStars(new Uint8Array(await resp.arrayBuffer()));
}
const vertex=`
    uniform mat3 uView,uToEci;
    uniform vec2 uPixels;
    uniform vec3 uEye,uGaze,uMoonRelative;
    uniform float uFlux,uDay,uAlt,uOptic,uMag,uSunRadius,uPupil;
    attribute vec2 light;
    varying vec3 colour;
    varying vec2 kernel;
    void main(){
        gl_Position=vec4(0.,0.,2.,1.);
        gl_PointSize=1.;
        vec3 axis=position;
        vec3 view=transpose(uView)*axis;
        if(view.z>-.00001)return;
        float h=dot(uEye,axis);
        if(h<0.){
            float limb=length(uEye-h*axis)-6371.;
            if(limb<10.)return;
        }
        float dm=dot(uMoonRelative,axis);
        if(dm>0.&&length(uMoonRelative-axis*dm)<1737.4)return;
        float e=length(axis-uGaze);
        if(e<uMag*uSunRadius*1.16)return;
        // Foreground sky extinction. The brightest planets first emerge
        // through the evaporating blue aperture above the sunset belt.
        float altitude=dot(uToEci[1],axis);
        float night=1.-exp(-pow(max(0.,uAlt)*.035,1.68));
        float m=light.x;
        float air=smoothstep(.065,.58,altitude);
        float seeing=1.-smoothstep(1.65,2.35,m+9.4*sqrt(uDay));
        float hush=smoothstep(.018,.29,e);
        float gain=air*seeing*mix(.57,1.,hush);
        float dark=mix(1.,.64,uPupil);
        gain=mix(gain,dark,night)*(1.-uOptic);
        if(gain<.002)return;
        float tint=smoothstep(-.27,1.64,light.y);
        vec3 blue=vec3(.64,.79,1.);
        vec3 amber=vec3(1.,.72,.46);
        vec3 rgb=mix(blue,vec3(1.,1.,.988),smoothstep(0.,.45,tint));
        rgb=mix(rgb,amber,smoothstep(.31,1.,tint));
        float brightness=min(1.25,.27*exp(-.71*m));
        // Gentle compression keeps Venus and Sirius distinct while the
        // faintest stars sit only just above the grain in the black sky.
        float seeingSize=clamp(sqrt(uPixels.y/930.),.87,1.64);
        float major=1.-smoothstep(-3.4,1.38,m);
        float radius=(.681+.61*major+.18*(1.-smoothstep(0.,3.,m)))*seeingSize;
        colour=rgb*gain*brightness;
        if(major>.1)colour*=1.+major*.15;
        float size=ceil(radius*(major>.04?10.:5.)+2.);
        kernel=vec2(size/radius,major*.089);
        gl_PointSize=size;
        view.xy/=vec2(dot(uView[0],uView[0]),dot(uView[1],uView[1]));
        gl_Position=vec4(view.xy,-view.z*.999999,-view.z);
    }
`;
const fragment=`
    varying vec3 colour;
    varying vec2 kernel;
    void main(){
        vec2 a=(gl_PointCoord-.5)*kernel.x;
        float d=dot(a,a);
        gl_FragColor=vec4(colour*(exp(-d)+kernel.y*exp(-.185*d)),1.);
    }
`;
export class Firmament{
    constructor(u,data){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(data.position,3));
        g.setAttribute('light',new T.BufferAttribute(data.light,2));
        this.names=data.names;
        const m=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,
            depthTest:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending});
        this.points=new T.Points(g,m);
        this.points.frustumCulled=false;
        this.u=u;
    }
    // Sky coordinates in fractions of the current frame, together with
    // the same geometric visibility tests used in the vertex shader.
    projected(w,h){
        if(!this.visible()||this.u.uOptic.value>.06)return [];
        const u=this.u,out=[],frustum=u.uView.value.clone().invert();
        const observer=u.uEye.value,up=V().fromArray(u.uToEci.value.elements,3);
        const moon=u.uMoonRelative.value;
        for(const source of this.names){
            const {axis,m}=source;
            const dir=axis.clone().applyMatrix3(frustum);
            if(dir.z>=0)continue;
            const x=.5-.5*dir.x/dir.z,y=.5+.5*dir.y/dir.z;
            if(x<0||x>1||y<0||y>1)continue;
            if(u.uAlt.value<10&&(m+9.4*Math.sqrt(u.uDay.value)>2.08||up.dot(axis)<.19))continue;
            if(axis.distanceTo(u.uGaze.value)<1.16*u.uMag.value*u.uSunRadius.value)continue;
            if(observer.dot(axis)<0&&observer.clone().cross(axis).length()<6381)continue;
            if(moon.dot(axis)>0&&moon.clone().cross(axis).length()<1737.4)continue;
            out.push({source,x:x*w,y:y*h});
        }
        return out;
    }
    pick(x,y,w,h,tolerance,lens){
        let best=tolerance,choice;
        for(const p of this.projected(w,h)){
            const offset=Math.hypot(x-p.x,y-p.y);
            if(offset>=best||!lens.clearSky(p.x/w,p.y/h))continue;
            choice=p;best=offset;
        }
        return choice;
    }
    visible(){
        const u=this.u;
        return u.uOptic.value<.999&&(u.uDay.value<.43||u.uAlt.value>2.);
    }
}
