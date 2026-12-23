/** A second, small camera visits the tracked patch of light while a
 * fingertip moves the Moon. It shares the geometry, material maps, and
 * lighting solution. Only its last colour image lives on after release. */
import {target} from './common.js';
import {Lens} from './lens.js';
import {nearPose} from './director.js';
export class Stone {
    constructor(world,canvas){
        const n=this.n=world.quality?300:196;
        canvas.width=canvas.height=n;
        this.context=canvas.getContext('2d',{alpha:false});
        this.lens=new Lens(world.gl,world.u,world.quality);
        this.lens.collector=target(n,n,false);
        this.pixels=new Uint8Array(n*n*4);
        this.frame=new ImageData(new Uint8ClampedArray(this.pixels.buffer),n,n);
        this.last=-Infinity;
    }
    refresh(world,sim,clock){
        const now=performance.now();
        if(now-this.last<1000/26)return;
        // Stationary views can reuse this small plate. Wind still moves it.
        if(this.sim&&this.sim.t===sim.t&&this.sim.M.distanceToSquared(sim.M)<1.e-6&&now-this.last<147)return;
        this.last=now;this.sim=sim;
        const {w,h,camera,lens,gl}=world,n=this.n;
        const cameraAspect=camera.aspect;
        const p=nearPose(sim,-1);
        p.fov=25.2;
        try{
            world.w=world.h=n;camera.aspect=1;
            world.u.uPixels.value.set(n,n);world.lens=this.lens;
            world.render(sim,p,clock);
            gl.readRenderTargetPixels(this.lens.collector,0,0,n,n,this.pixels);
            this.context.putImageData(this.frame,0,0);
        }finally{
            gl.setRenderTarget(null);
            world.w=w;world.h=h;camera.aspect=cameraAspect;
            world.u.uPixels.value.set(w,h);world.lens=lens;
        }
    }
}
