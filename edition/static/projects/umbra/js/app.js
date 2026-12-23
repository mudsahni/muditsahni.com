import {World} from './world.js';
import {drawBudget} from './capacity.js';
import {refine} from './common.js';
import {openingMaps,releaseOpening} from './arrival.js';
import {V,initial,solve,dialOf,mix,clamp,smooth} from './astronomy.js';
import {Navigation} from './navigation.js';
import {Interface,$} from './interface.js';
import {climb,climbDuration,approachTime} from './stairs.js';
import {Soundscape} from './sound.js';
import {station} from './director.js';
import {inFlight} from './life.js';
import {loadPassages} from './passages.js';
import {enterMoment,readFrame} from './moment.js';
import {readSky} from './alignment.js';
import {film,duration} from './film.js';

class Umbra{
    constructor(){
        this.nav=new Navigation();this.film=null;this.climb=null;
        this.canvas=$('world');
        const mobile=matchMedia('(pointer:coarse)').matches;
        const constrained=navigator.deviceMemory&&navigator.deviceMemory<=4;
        this.low=mobile||!!constrained||!!navigator.connection?.saveData||new URLSearchParams(location.search).has('lite');
        this.ui=new Interface(this);
        this.sound=new Soundscape(this.low,(...v)=>this.ui.say(...v));
        this.sim=solve(this.ui.time);this.world=new World();
        this.scale=1;this.average=16.67;
        this.seconds=0;this.flockClock=0;this.lastDraw=0;this.frames=0;
        this.times=[];this.lastAdapt=0;
    }
    async load(){
        const bar=document.querySelector('.progress i');
        const progress=p=>bar.style.width=(.065+.82*p)*100+'%';
        progress(0);
        const canvas=this.canvas;
        canvas.addEventListener('webglcontextlost',e=>{
            e.preventDefault();
            this.lost=true;this.sound.visibility(true);
            if(!this.ready){this.fail('Graphics were interrupted during startup. Try again.');return}
            this.world.retired=true;
            cancelAnimationFrame(this.nextFrame);
            this.nav.keys.clear();this.nav.pad.set(0,0,0);this.ui.input.clear();
            this.losses=(this.losses||0)+1;
            progress(0);
            $('loadStatus').textContent='Waiting for graphics to return…';
            $('retry').hidden=true;
            document.body.classList.add('loading');
            clearTimeout(this.reloadTimer);
            this.reloadTimer=setTimeout(()=>{
                if(this.lost)this.fail('Graphics are still unavailable. You can restart UMBRA.');
            },10000);
        });
        canvas.addEventListener('webglcontextrestored',()=>{
            if(!this.ready||!this.lost)return;
            clearTimeout(this.reloadTimer);
            const ticket=this.losses;
            // The driver can restore a second time during the texture reads.
            // Only the latest restore may take over the draw loop.
            this.recovery=(this.recovery||Promise.resolve()).then(()=>this.restore(ticket,progress)).catch(e=>{
                if(ticket===this.losses)this.fail('Could not restore the view. Try again.',e);
            });
        });
        const mode=new URLSearchParams(location.search);
        if(!this.low&&!mode.has('high')){
            this.msaaCost=drawBudget(this.world.context(canvas));
            if(this.msaaCost>22){
                this.low=true;
                this.sound.low=true;
            }
        }
        const start=await openingMaps(this.low,p=>progress(.65*p));
        const stream=!this.low&&!globalThis.UMBRA_FILES&&!start;
        const options={progress:p=>progress(start ? .65+.35*p : p),quality:this.low?0:1,stream,progressive:!!start?.size};
        try{await Promise.all([loadPassages(),this.world.setup(canvas,options)])}
        finally{releaseOpening()}
        if(this.lost)return;
        addEventListener('resize',()=>{if(!this.lost)this.resize()});
        document.addEventListener('visibilitychange',()=>{
            this.sound.visibility(document.hidden||this.lost);
            if(document.hidden&&this.film&&!this.film.paused){
                this.film.suspendedLoop=this.film.loop;
                this.pause();
            }else if(!document.hidden&&this.film?.suspendedLoop){
                this.film.suspendedLoop=false;
                if(this.film.paused){
                    if(this.lost)this.film.paused=false;
                    else this.pause();
                }
            }
            this.lastDraw=0;this.times.length=0;
        });
        bar.style.width='94%';
        // Warm the offscreen city and far-space lens before the first flight.
        await new Promise(requestAnimationFrame);
        const frame=readFrame(mode.get('frame'));
        const shared=readSky(location.hash);
        if(frame!==null&&!mode.has('experiment')&&!mode.has('exhibit')){
            const cut=this.entry=enterMoment(this.nav,frame,innerWidth/innerHeight,!!$('stillFrame'));
            if(cut.gate){
                const acted=()=>cut.gate.release();
                for(const event of ['pointerdown','wheel','keydown'])addEventListener(event,acted,{once:true,passive:true});
            }
            this.sim=cut.sim;this.ui.seek(cut.sim.t);
            this.seconds=cut.t;this.flockClock=cut.birds;
            document.body.classList.add('fromFilm');
            addEventListener('pointermove',()=>document.body.classList.remove('fromFilm'),{once:true});
            const link=$('resumeFilm');
            if(link){
                link.href='./#film='+frame;
                link.textContent='Back to the film at '+Math.floor(cut.t/60)+':'+String(Math.floor(cut.t)%60).padStart(2,'0');
                link.removeAttribute('target');
            }
            this.ui.invite=this.nav.solar?'sun':this.nav.now.trace?'leaf':this.nav.now.leaves?'sky':this.nav.level===-1||this.nav.level>=7?this.nav.level:null;
        }else if(shared&&!mode.has('experiment')&&!mode.has('exhibit')){
            const n=this.nav;
            this.ui.adjust(shared.model);
            this.ui.seek(shared.t);
            this.sim=solve(shared.t,shared.model);
            n.solar=true;n.level=n.goal=1;
            n.now.gaze=n.want.gaze=1;
            this.ui.pin(true);
            this.ui.invite='shared';
        }
        const s=this.sim;
        this.world.size(320,180);
        this.world.render(s,station(s,9,{rise:1}),0);
        this.world.render(s,station(s,2),0);
        this.resize();
        this.world.render(s,this.nav.update(0,s,this.aspect),0);
        bar.style.width='100%';
        this.run=this.run.bind(this);
        this.run(performance.now());
        if(this.lost)return;
        document.body.classList.remove('loading');
        const still=$('stillFrame');
        if(still)setTimeout(()=>{still.remove();$('curtain').classList.remove('held')},1080);
        // Start the idle clock on the first usable view, even on a long download.
        this.ui.wake();
        setTimeout(()=>{if(!this.entry&&!this.ui.panel&&!this.film&&!this.nav.level&&!this.nav.want.trace&&!this.ui.playing&&!this.ui.experiment&&!this.nav.solar)this.ui.intro()},1080);
        this.ready=true;
        if(stream||start?.size)this.detailed=refine(this.world,start);
        if(mode.has('exhibit'))this.begin(true,true);
        else if(mode.get('experiment')==='leaf'){
            this.ui.pin(true);this.ui.traceLight();
        }
        else if(mode.get('experiment')==='stone')this.ui.compareAtPeak(150);
        else if(mode.get('experiment')==='valleys')this.ui.compareAtPeak(110);
    }
    async restore(ticket,progress){
        // Three recreates the driver state in its own context listener.
        // Uploaded images have been released, so rebuild *all* GPU objects
        // around that renderer. Leave the clock, orbit and camera untouched.
        await new Promise(requestAnimationFrame);
        if(ticket!==this.losses)return;
        $('retry').hidden=true;
        $('loadStatus').textContent='Restoring your view…';
        const next=new World(),gl=this.world.gl;
        gl.resetState();
        next.gl=gl;
        if(ticket>1){this.low=true;this.sound.low=true}
        const start=await openingMaps(this.low,p=>progress(.65*p));
        const stream=!this.low&&!globalThis.UMBRA_FILES&&!start;
        try{
            if(ticket!==this.losses)return;
            await next.setup(this.canvas,{quality:this.low?0:1,stream,progressive:!!start?.size,progress:p=>progress(start ? .65+.35*p : p)});
        }finally{releaseOpening()}
        if(ticket!==this.losses||gl.getContext().isContextLost())return;
        this.world=next;this.resize();
        next.render(this.sim,this.pose,this.clock);
        if(ticket!==this.losses)return;
        this.lastDraw=0;this.times.length=0;this.lastAdapt=performance.now();
        progress(1);
        this.lost=false;
        this.sound.visibility(document.hidden);
        if(!document.hidden&&this.film&&!this.film.paused)this.sound.pause(false);
        this.nextFrame=requestAnimationFrame(this.run);
        $('loadStatus').textContent='';
        document.body.classList.remove('loading');
        this.ui.wake();
        if(stream||start?.size)this.detailed=refine(next,start);
    }
    resize(){
        const w=innerWidth,h=innerHeight;
        this.aspect=w/Math.max(h,1);
        if(!this.world.camera)return;
        const budget=this.low?1120000:3150000;
        const res=Math.min(devicePixelRatio||1,this.low?1.72:2,Math.sqrt(budget/(w*h)))*this.scale;
        const width=Math.max(2,Math.round(res*w)),height=Math.max(2,Math.round(res*h));
        if(this.world.w!==width||this.world.h!==height)this.world.size(width,height);
    }
    adapt(ms,ts){
        if(ms<=0||document.hidden||this.capture)return;
        const times=this.times;
        times.push(Math.min(ms,320));if(times.length>72)times.shift();
        // React to a sustained slow device within its first few frames, but
        // ignore isolated long intervals from loading or a screenshot.
        if(times.length>=8&&ts-this.lastAdapt>1260&&this.scale>.52){
            const slow=times.slice(-8).filter(d=>d>51).length;
            if(slow>=7){
                this.average=times.slice(-8).reduce((a,b)=>a+b,0)/8;
                this.scale=Math.max(.52,this.scale*.747);
                this.resize();this.lastAdapt=ts;times.length=0;return;
            }
        }
        if(ts-this.lastAdapt<2300||times.length<45)return;
        this.lastAdapt=ts;
        const sample=times.slice().sort((a,b)=>a-b).slice(2,-4);
        const average=sample.reduce((a,b)=>a+b)/sample.length;
        this.average=average;
        const old=this.scale;
        if(average>26.5)this.scale=Math.max(.52,this.scale*(average>38?.76:.88));
        else if(average<18.6&&this.scale<1)this.scale=Math.min(this.scale+.07,1);
        if(old!==this.scale){this.resize();times.length=0}
    }
    begin(loop=false,silent=false){
        if(this.film)return;
        this.film={time:0,paused:false,loop};
        document.body.classList.remove('hidden','asleep');document.body.classList.add('watching');
        $('cinema').hidden=false;$('hud').inert=true;
        this.ui.wake();this.sound.screening(loop,silent);
    }
    pause(){
        if(!this.film)return;
        this.film.paused=!this.film.paused;this.sound.pause(this.film.paused);
        this.ui.wake();
    }
    goFilm(t){
        this.film.time=clamp(t,0,duration-.013);
        this.sound.player.currentTime=this.film.time;
        this.ui.wake();
    }
    leave(){
        if(!this.film)return;
        this.film=null;this.sound.leave();
        $('cinema').hidden=true;$('hud').inert=false;
        document.body.classList.remove('watching','hidden');this.ui.wake();
    }
    stairs(){
        const n=this.nav;
        n.fly(0);this.climb={t:-approachTime(n.walk),queued:true};
        this.ui.hint('Walk up to the terrace  ·  Drag to leave the path',3500);
    }
    stopClimb(nearest=true){
        if(this.climb){
            const n=this.nav;
            if(!this.climb.queued){
                if(!nearest||this.climb.t>=climbDuration){
                    n.roofwalk=null;n.level=n.goal=this.climb.t>=11?1:0;
                }else{
                    const p=this.pose.pos;
                    const y=new (this.world.camera.rotation.constructor)().setFromQuaternion(this.pose.q,'YXZ');
                    const w={x:p.x,y:p.y,z:p.z,yaw:y.y*180/Math.PI,pitch:y.x*180/Math.PI,fov:61,feet:Math.max(.164,p.y-1.45)};
                    n.level=n.goal=this.climb.t>=11?1:0;
                    if(n.level===1)n.roofwalk=w;else n.walk=w;
                    n.feet=w.feet;
                }
            }
            this.climb=null;
        }
    }
    frame(dt,elapsed){
        const n=this.nav;
        if(this.film){
            const f=this.film;
            if(!f.paused){
                const p=this.sound.player;
                f.time=p.currentTime;
                if(!f.loop&&f.time>=duration-.008){
                    this.leave();return this.frame(0,0);
                }
            }
            const scene=film(f.time,this.aspect);
            this.sim=scene.sim;this.pose=scene.pose;this.clock=f.time;
        }else{
            this.seconds+=dt;
            const s=this.sim=this.ui.update(dt);
            this.pose=n.update(dt,s,this.aspect,this.seconds);
            if(this.entry){
                this.pose=this.entry.follow(this.pose,s,dt);
            }
            if(this.climb&&n.idle&&n.level===0){
                this.climb.queued=false;
                this.climb.t+=dt;
                this.pose=climb(this.climb.t,s,n.walk,this.aspect);
                if(this.climb.t>=climbDuration)this.stopClimb();
            }
            this.clock=this.seconds;
            const moving=s.light>.17||inFlight(this.flockClock);
            if(moving)this.flockClock+=dt;
            this.pose.birdTime=this.flockClock;
            this.sound.update(s,this.pose,this.seconds,moving);
        }
        const gate=this.entry?.gate;
        if(gate?.live&&!this.film){
            this.canvas.style.clipPath='inset('+(50.-50.*gate.y)+'% '+(50.-50.*gate.x)+'%)';
        }else if(this.canvas.style.clipPath)this.canvas.style.clipPath='';
        this.ui.groundView();
        this.world.render(this.sim,this.pose,this.clock);
        this.ui.paint(this.sim);
    }
    run(now){
        if(this.lost)return;
        const elapsed=this.lastDraw?Math.max(0,now-this.lastDraw):0;
        this.lastDraw=now;
        try{
            this.adapt(elapsed,now);
            this.frame(Math.min(.077,elapsed/1000),elapsed/1000);
            this.frames++;
        }catch(error){this.fail('A rendering error interrupted the journey.',error);return}
        this.nextFrame=requestAnimationFrame(this.run);
    }
    still(){
        if(this.lost||!this.pose||this.capture)return;
        this.capture=true;
        const world=this.world;
        const size=Math.min(this.low?2200:3840,(this.low?1800:2160)*this.aspect);
        try{
            world.size(size,size/this.aspect);
            world.render(this.sim,this.pose,this.clock);
            const at=this.film?'film-'+Math.round(this.film.time*1000)+'ms':this.sim.phase;
            this.canvas.toBlob(blob=>{
                if(!blob){this.ui.say('Image export is unavailable here.');return}
                const el=document.createElement('a');
                el.href=URL.createObjectURL(blob);el.download='UMBRA-'+at+'-'+Date.now()+'.jpg';
                document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(el.href),8000);
            },'image/jpeg',.977);
        }finally{this.capture=false;this.resize()}
    }
    fail(message,error){
        if(error)console.error(error);
        $('loadStatus').textContent=message;
        $('retry').hidden=false;$('retry').onclick=()=>location.reload();
        document.body.classList.add('loading');
    }
}
const app=new Umbra();
window.umbra=app;
app.load().catch(e=>app.fail('UMBRA needs WebGL 2 and access to its image files. Try a current browser with graphics acceleration enabled.',e));
