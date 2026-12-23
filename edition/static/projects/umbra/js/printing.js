/**
 * Offline shutter. Average subpixel and motion samples in display-linear
 * light in a floating-point target. Never sample across an editorial cut.
 * This module is loaded only by the optical bench, not by the main page.
 */
import * as T from './three.module.min.js';
import {clamp,DEG} from './astronomy.js';
import {fullscreen,target,U} from './common.js';
import {facing} from './director.js';
import {film,cuts,shotAt} from './film.js';

const resolve=`
    uniform sampler2D uNegative;
    varying vec2 uv0;
    void main(){
        vec3 negative=texture2D(uNegative,uv0).rgb;
        gl_FragColor=vec4(pow(max(vec3(0.),negative),vec3(1./2.2)),1.);
    }
`;
function radical(i,b){
    let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r;
}
// Opposite pupil positions share adjacent shutter times. Scramble the
// order of the rings so that early samples are not all near the centre.
// Reserve a small part of the blur for a local gather, filling in the
// gaps between aperture samples on very distant high-contrast lights.
function pupil(p,i,n){
    if(!p.focus||!p.stop||p.stop<.001||n<8||n%2)return p;
    const count=n/2;
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    let step=Math.round(count*.381966);
    while(gcd(count,step)!==1)step++;
    const j=(step*Math.floor(i/2))%count;
    const t=Math.PI*(j*.618033989+.037);
    const residual=clamp(1.79/Math.sqrt(n),.294,.61)*(1.-(p.rack||0));
    const width=2.*Math.tan(.5*p.fov*DEG);
    const slope=width*p.stop*Math.sqrt((1.-residual**2)*(j+.5)/count)*(i%2?-1.:1.);
    const gate=new T.Vector3(Math.cos(t)*slope,Math.sin(t)*slope,0.);
    const pos=p.pos.clone().addScaledVector(gate.clone().applyQuaternion(p.q),p.focus);
    if(p.conjugate)gate.multiplyScalar(p.focus/p.conjugate);
    return {...p,gate,pos,stop:p.stop*residual};
}
export class Shutter{
    constructor(world){
        const {w,h,gl,lens}=world;
        this.world=world;
        if(!lens.hdr)throw new Error('Film capture requires floating-point colour buffers');
        this.negative=target(w,h,true);
        // The full shutter can make 64 additions. FP16 rounding in the
        // sum can put steps in a gentle dawn gradient even after grain.
        // Fetch the exact output pixel, irrespective of filter support.
        const ctx=gl.getContext();
        const full=ctx.getExtension('EXT_color_buffer_float')&&ctx.getExtension('EXT_float_blend');
        const colour=this.negative.texture;
        if(full)colour.type=T.FloatType;
        colour.minFilter=colour.magFilter=T.NearestFilter;
        this.precision=full?'fp32':'fp16';
        this.positive=fullscreen(U({uNegative:this.negative.texture}),resolve);
        this.camera=new T.Camera();
        for(const {material:m} of [lens.ground,lens.final]){
            m.transparent=true;m.blending=T.AdditiveBlending;m.needsUpdate=true;
        }
        lens.collector=this.negative;
        this.data=new Uint8Array(w*h*4);
    }
    open(n){
        const {gl,lens}=this.world;
        gl.setRenderTarget(this.negative);
        gl.setClearColor(0x000000,0);gl.clear();
        gl.setRenderTarget(null);gl.setClearColor(0x000000,1);
        lens.u.uCollect.value=1/n;
    }
    expose(sim,pose,t,i,n){
        const {lens,h}=this.world;
        if(n>1){
            // Symmetric R2 offsets integrate coverage around the pixel centre.
            const j=Math.floor(i/2)+1;
            const px=2*Math.tan(.5*pose.fov*DEG)/h/DEG;
            const c=(i%2?-1:1)*px;
            const x=((.7548776662466927*j)%1)-.5,y=((.5698402909980532*j+.25)%1)-.5;
            pose.q.multiply(facing(c*x,c*y));
        }
        lens.u.uJitter.value.set(6.283*radical(i+1,2),6.283*radical(i+1,3));
        this.world.render(sim,pupil(pose,i,n),t);
    }
    close(){
        const {gl,w,h}=this.world;
        const g=gl.getContext();
        gl.setRenderTarget(null);
        gl.render(this.positive,this.camera);
        g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,this.data);
        if(g.isContextLost())throw new Error('Graphics context lost');
        return this.data;
    }
    exposeFrame(frame,fps,samples,angle){
        const centre=(frame+.5)/fps;
        const idx=shotAt(centre);
        const n=typeof samples==='number'?samples:samples[idx];
        this.open(n);
        for(let i=0;i<n;i++){
            const time=centre+((i+.5)/n-.5)*angle/(360*fps);
            const t=clamp(time,cuts[idx]+1e-5,cuts[idx+1]-1e-5);
            const {sim,pose}=film(t,this.world.w/this.world.h);
            this.expose(sim,pose,t,i,n);
        }
        return this.close();
    }
    async send(url,frame,options){
        const start=performance.now();
        const data=this.exposeFrame(frame,options.fps,options.samples,options.angle);
        const sampled=performance.now();
        // The driver batches short-lived browser sessions to keep the
        // staging pool bounded even for a long 4K sequence.
        const response=await fetch(url+'/'+frame,{method:'POST',body:new Blob([data],{type:'application/octet-stream'})});
        await response.arrayBuffer();
        if(!response.ok)throw new Error('Frame rejected by receiver');
        return {render:sampled-start,transfer:performance.now()-sampled};
    }
}
