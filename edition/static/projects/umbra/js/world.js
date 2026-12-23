import * as T from './three.module.min.js';
import {V,solve,initial,R,clamp,smooth,DEG} from './astronomy.js';
import {uniformSet,maps,settle,straightAlpha} from './common.js';
import {cosmos,setSky} from './cosmos.js';
import {Firmament,skyData} from './firmament.js';
import {Lens} from './lens.js';
import {structure} from './architecture.js';
import {pinholes} from './pinhole.js';
import {tree} from './peepal.js';
import {Partition} from './partition.js';
import {Fountain} from './fountain.js';
import {neighbourhood} from './city.js';
import {objects} from './household.js';
import {Flock,Specks} from './life.js';
import {Light} from './light.js';
import {Highlands} from './highlands.js';
export function quat(pos,at,up=V(0,1,0)){
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(pos,at,up));
}
export function look(p,at,fov,options={}){
    const pos=p.isVector3?p:V(...p);
    return {pos,q:quat(pos,at.isVector3?at:V(...at)),fov,...options};
}
export const eyeFromEci=(s,p)=>p.clone().sub(s.earth.origin).applyQuaternion(s.earth.inverse).multiplyScalar(1000);
export function skyPose(s,fov=1.95,optic=1){
    const pos=V(2,10,3);
    return look(pos,pos.clone().add(s.dir),fov,{optic,mag:1});
}
export function orbitPose(s,eye,at,up,fov,scale=1){
    const p=eyeFromEci(s,eye);
    return {pos:p,q:quat(p,eyeFromEci(s,at),up.clone().applyQuaternion(s.earth.inverse)),fov,scale};
}
export class World{
    context(canvas,keep=false){
        if(!this.gl){
            this.gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',
                preserveDrawingBuffer:keep,stencil:false});
            this.gl.autoClear=false;
        }
        return this.gl;
    }
    async setup(canvas,{quality=1,progress,all=true,keep=false,stream=false,progressive=false}={}){
        const gl=this.context(canvas,keep);
        this.quality=quality;
        const [tex,chart,exact]=await Promise.all([maps(quality===0,progress,all,stream),skyData(),
            progressive&&quality===1&&straightAlpha(this)]);
        this.straightAlpha=exact;
        this.tex=tex;
        const u=this.u=uniformSet(tex);
        this.lens=null;
        this.camera=new T.PerspectiveCamera(52,1,.04,3000);
        this.sky=cosmos(u,quality);
        this.fast=quality<2;
        this.stars=new Firmament(u,chart);
        // Alpha on the foremost 3D surface stores the neighbourhood's
        // coverage. Composite the spherical renderer behind it in one draw.
        // This also blends per MSAA sample without a second full-size FBO.
        Object.assign(this.sky.material,{blendSrc:T.OneMinusDstAlphaFactor,
            blendDst:T.DstAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor});
        this.highlands=new Highlands(u,quality);
        this.scene=new T.Scene();
        this.scene.add(this.sky);
        this.all=all;
        if(all){
            this.light=new Light(this);
            this.court=new T.Scene();
            this.court.add(structure(this.light.material,quality===0),objects(this.light.material,quality===0));
            this.tree=tree(this.light.material,quality);this.court.add(this.tree);
            this.flock=new Flock(this);this.air=new Specks(this);
            this.prints=pinholes(this);this.court.add(this.prints.object);

        }
        this.lens=new Lens(gl,u,quality);
        if(all){this.pool=new Fountain(this);this.city=await neighbourhood(this);}
        if(all&&quality<2){
            this.mask=new T.Scene();
            this.depthOnly=new T.ShaderMaterial({
                vertexShader:'void main(){vec3 world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
                fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
                side:T.DoubleSide,colorWrite:false
            });
            this.occluders=[];
            for(const node of this.court.children.slice(0,3))for(const mesh of node.children){
                const d=mesh.material.defines;
                if(mesh.name==='room'||d.CUT||d.BOTANY||d.PETAL||d.PLUME||d.CLOTH||d.APERTURE)continue;
                const proxy=new T.Mesh(mesh.geometry,this.depthOnly);
                this.occluders.push([mesh,proxy]);this.mask.add(proxy);
            }
            this.inside=new Partition(this.court.children.slice(0,3));
            this.outside=new Partition([this.city.scene]);
        }
        this.size(canvas.width,canvas.height);
        return this;
    }
    size(w,h){
        this.w=w=Math.round(w);this.h=h=Math.round(h);
        this.gl.setSize(w,h,false);
        this.camera.aspect=w/h;
        this.u.uPixels.value.set(w,h);
    }
    render(s,pose,seconds=0){
        const {camera:cam,gl,u}=this;
        const h=pose.pos.y;
        const near=pose.pos.length()<1800;
        cam.near=near?Math.max(clamp(h*.002,.014,.32),.44*(h-68)):.35;
        cam.far=near?3500:1e5;
        cam.position.copy(pose.pos);cam.quaternion.copy(pose.q);
        cam.fov=pose.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
        if(pose.gate){
            // Off-axis film gate. Rays from different points on the lens
            // meet at the same point on the plane of sharp focus.
            const m=cam.projectionMatrix.elements;
            m[8]-=pose.gate.x*m[0];m[9]-=pose.gate.y*m[5];
            cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        }
        u.uDay.value=s.sky;u.uLight.value=s.light;u.uFlux.value=s.irradiance;
        u.uObserver.value.copy(pose.pos);u.uLightDir.value.copy(s.dir);
        u.uTime.value=seconds;u.uSeconds.value=s.t;
        u.uFlight.value=pose.flight??0;
        setSky(u,cam,s,pose);
        settle(this);
        const drawMoon=this.highlands.update(cam);
        const drawCourt=this.all&&pose.pos.length()<540;
        const drawCity=this.all&&pose.pos.length()<1820&&(h>4.9||Math.abs(pose.pos.x)>8.8||Math.abs(pose.pos.z)>9.1);
        if(drawCity)this.city.shadow(s,h);
        if(drawCourt){this.flock.update(s,pose.birdTime??seconds);this.prints.update(s);this.light.draw(this.court,s,seconds);}
        const drawPool=drawCourt&&this.pool.reflect(s,pose,seconds);
        if(drawCity)gl.setClearColor(0,0);
        this.lens.start(this.w,this.h);
        const fast=this.fast,lastSky=fast&&drawCourt&&!drawCity;
        if(fast&&drawCity){
            this.city.update(h);
            this.outside.use(cam);
            if(h<200)this.city.screen(cam);
        }
        if(!drawCity&&!lastSky)gl.render(this.scene,cam);
        if(drawMoon)gl.render(this.highlands.scene,this.highlands.camera);
        if(drawCourt){
            if(fast)this.inside.use(cam);
            if(fast&&this.mask&&h<15){
                for(const [source,target] of this.occluders){
                    // A reflection probe can be inside a hidden metal vessel.
                    target.visible=source.visible&&source.parent.visible&&this.court.visible;
                    target.geometry=source.geometry;
                }
                gl.render(this.mask,cam);
            }
            gl.render(this.court,cam);
            if(fast)this.inside.reset();
            if(lastSky){
                this.sky.material.depthTest=true;
                gl.render(this.scene,cam);
                this.sky.material.depthTest=false;
            }
        }
        if(drawCity){
            if(!fast)this.city.update(h);
            gl.render(this.city.scene,cam);
            if(fast)this.outside.reset();
        }
        if(drawCity){
            this.sky.material.blending=T.CustomBlending;
            gl.render(this.scene,cam);
            this.sky.material.blending=T.NoBlending;
            gl.setClearColor(0,1);
        }
        if(this.stars.visible())gl.render(this.stars.points,cam);
        if(drawPool)gl.render(this.pool.scene,cam);
        if(drawCourt&&h<17&&h>.39&&s.light>.036&&pose.fov>8)gl.render(this.air.scene,cam);
        this.lens.finish(cam,pose,near);
    }
}
