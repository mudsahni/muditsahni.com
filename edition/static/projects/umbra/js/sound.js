import {V,smooth,clamp,mix} from './astronomy.js';
import {pathFor} from './common.js';
import {duration} from './film.js';
import {pool,treeBase,X,Z} from './architecture.js';

const ambience=['water','leaves','city','birds'];
const treeVoice=treeBase.clone().add(V(0,4.9,0)),gate=V(-1.1,1.7,9.7);
const music=['strings','shadow','orbit'];
const lengths={water:29,leaves:43,city:61,birds:53,strings:96,shadow:96,orbit:96};
const url=n=>pathFor('sound/'+n+'.mp3');
/** One sample clock for the score, independent clocks for the courtyard.
 * No network or audio resources are used until the listener opts in. */
export class Soundscape{
    constructor(low,onError){
        this.low=low;this.active=false;this.entered=false;this.onError=onError;
        this.stems={};this.state={};this.playTime=0;this.birdTime=0;this.flying=false;
        this.direction={};
    }
    create(){
        if(this.ctx)return;
        const AC=window.AudioContext||window.webkitAudioContext;
        try{this.ctx=new AC({sampleRate:this.low?32000:48000,latencyHint:'playback'});}
        catch{this.ctx=new AC();}
        const ctx=this.ctx;
        this.output=ctx.createGain();this.output.gain.value=0;
        this.output.connect(ctx.destination);
        // Reflected ambience has its own baked room response. In the shade
        // of a gallery the near architecture hides some of the direct treble.
        this.air=ctx.createBiquadFilter();
        this.air.type='lowpass';this.air.Q.value=-.25;
        this.air.frequency.value=Math.min(17600,ctx.sampleRate*.47);
        this.air.connect(this.output);
        for(const name of ambience){
            const node=ctx.createStereoPanner();
            node.connect(this.air);this.direction[name]=node;
        }
    }
    async stem(name){
        const response=await fetch(url(name));
        if(!response.ok)throw new Error(name);
        const ctx=this.ctx;
        const audio=await ctx.decodeAudioData(await response.arrayBuffer());
        const src=ctx.createBufferSource(),vol=ctx.createGain();
        src.buffer=audio;src.loop=true;src.connect(vol);
        // WebKit WPE can expose raw MPEG frame padding. Measured against
        // the encoded PCM takes, the decoder delay is 1,105 at 48 kHz.
        const pad=audio.duration-lengths[name];
        const trim=pad>=.023&&pad<.043?1105/48000:0;
        src.loopStart=trim;src.loopEnd=Math.min(audio.duration,trim+lengths[name]);
        vol.gain.value=0;
        vol.connect(this.direction[name]??this.output);
        return {src,vol};
    }
    async start(){
        const play=async names=>{
            const list=await Promise.all(names.map(n=>this.stem(n)));
            const now=this.ctx.currentTime+.03;
            names.forEach((name,i)=>{
                this.stems[name]=list[i];
                // Match the visible bird cycle even after a late tap on the speaker.
                const phase=name==='birds'?this.birdTime:this.playTime;
                const offset=list[i].src.loopStart+(music.includes(name)?0:(phase+.03)%lengths[name]);
                if(name==='birds'&&!this.flying)list[i].src.playbackRate.value=0;
                list[i].src.start(now,offset);
            });
        };
        try{
            await Promise.all([play(['water','leaves']),play(['birds','city'])]);
            await play(music);
        }catch(e){this.onError('Some sounds could not be loaded.');console.warn('Sound',e.message)}
    }
    async set(on){
        this.active=on;this.entered=true;
        try{
            if(on){
                this.create();
                await this.ctx.resume();
                this.task??=this.start();
            }
            this.fade();
        }catch(e){this.active=false;this.onError('Tap the sound icon to enable audio.')}
        return this.active;
    }
    fade(){
        if(!this.ctx)return;
        const audible=this.active&&!this.film;
        this.output.gain.setTargetAtTime(audible?.89:0,this.ctx.currentTime,audible?.21:.046);
    }
    update(sim,pose,clock=0,moving=true){
        this.playTime=clock;
        this.birdTime=pose.birdTime??clock;this.flying=moving;
        const ctx=this.ctx;
        if(!this.active||!ctx||this.film)return;
        // In the far hemisphere the camera can have a *negative* local Y.
        // Silence follows the separation from Delhi, including behind Earth.
        const p=pose.pos;
        const h=Math.max(0,p.y,p.length()*.85-8.),day=sim.sky,light=sim.light;
        const range=pool.distanceTo(p);
        const right=V(1,0,0).applyQuaternion(pose.q);
        const bearing=v=>v.clone().sub(p).normalize().dot(right);
        const roofed=(1.-smooth(7.35,8.26,p.y))*smooth(-.55,.95,Math.max(Math.abs(p.x)-X,Math.abs(p.z)-Z));
        const air=smooth(9,170,h),gone=smooth(95,3500,h);
        const cosmos=smooth(900,350000,h);
        const shadow=smooth(.74,.08,day);
        const field={
            water:clamp(5.7/(2.8+range),.12,1.03)*(.31+.68*day)*(1-air),
            leaves:(.186+.77*light)*(1-air)*mix(1,.69,smooth(6,17,h)),
            birds:smooth(.19,.79,light)*(1-smooth(19,300,h))*.89,
            city:(.17+.81*day)*(1-gone)*mix(.71,1.1,smooth(3,14,h)),
            strings:.82*(1-shadow)*(1-gone),
            shadow:.81*shadow*(1-cosmos),
            orbit:.88*cosmos
        };
        const now=ctx.currentTime;
        const target=(key,param,v,threshold=.002,ramp=.061)=>{
            const previous=this.state[key];
            if(previous===v||v!==0&&Math.abs((previous??-1000)-v)<=threshold)return;
            param.setTargetAtTime(v,now,ramp);this.state[key]=v;
        };
        if(h<3600){
            const w=this.direction;
            const nearTree=bearing(treeVoice),nearPool=bearing(pool);
            target('jet',w.water.pan,.81*nearPool);
            target('canopy',w.leaves.pan,.41*nearTree);
            target('street',w.city.pan,.27*bearing(gate)*(1.-air));
            const z=this.birdTime%53;
            const nearBird=smooth(13,16,z)-smooth(23,28,z)+smooth(42,47,z)-smooth(51,53,z);
            target('coo',w.birds.pan,.31*mix(nearPool,nearTree,nearBird));
            const maximum=Math.min(17600,ctx.sampleRate*.47);
            target('treble',this.air.frequency,mix(maximum,4470,roofed),17,.105);
        }
        const birds=this.stems.birds;
        if(birds&&birds.playing!==moving){
            birds.playing=moving;
            birds.src.playbackRate.setValueAtTime(+moving,now);
        }
        for(const [key,v] of Object.entries(field)){
            if(!this.stems[key])continue;
            target(key,this.stems[key].vol.gain,v,.0004,music.includes(key)?.67:.092);
        }
    }
    screening(loop=false,silent=false){
        this.film=true;this.fade();
        const muted=silent||(this.entered&&!this.active);
        this.player=new ScoreClock(this,loop,muted);
        this.player.play();
    }
    get videoMuted(){return !!this.player?.muted}
    get filmAudio(){return !!this.player?.source}
    hush(){this.player?.hush()}
    leave(){
        this.player?.pause();this.player=null;this.film=false;
        // The shorter, user-initiated performance is not a permanent
        // part of the seven-stem memory budget.
        this.track=null;
        // The independent screening has its own clock. Rejoin the exact
        // wing and bell cycle that the visitor left before the cut.
        if(this.ctx){
            const now=this.ctx.currentTime+.013;
            for(const name of ambience){
                const b=this.stems[name];if(!b)continue;
                const old=b.src,src=this.ctx.createBufferSource();
                src.buffer=old.buffer;src.loop=true;src.loopStart=old.loopStart;src.loopEnd=old.loopEnd;
                src.connect(b.vol);
                const at=name==='birds'?this.birdTime:this.playTime;
                if(name==='birds'&&!this.flying)src.playbackRate.value=0;
                old.stop(now);src.start(now,src.loopStart+at%lengths[name]);b.src=src;
            }
        }
        this.fade();
    }
    pause(on){
        if(on)this.player?.pause();else this.player?.play();
    }
    visibility(hidden){
        if(hidden){this.ctx?.suspend();this.player?.pause()}
        else if(this.active)this.ctx?.resume();
    }
}

/**
 * The audio clock is the film clock. One short, fully decoded performance
 * makes seeks sample-accurate even on servers without byte-range requests.
 * A silent installation uses a monotonic clock until the visitor asks for
 * sound. A slow decode joins the film at its current frame.
 */
class ScoreClock{
    constructor(parent,loop,muted){
        this.parent=parent;this.loop=loop;this.muted=muted;
        this.paused=true;this.anchor=0;this.began=0;this.serial=0;
    }
    get currentTime(){
        const now=this.source?this.parent.ctx.currentTime:performance.now()*.001;
        const t=this.paused?this.anchor:this.anchor+Math.max(0,now-this.began);
        return this.loop?t%duration:Math.min(duration,t);
    }
    get ended(){return !this.loop&&this.currentTime>=duration}
    set currentTime(v){
        const resume=!this.paused;
        this.pause();this.anchor=clamp(v,0,duration);
        if(resume)this.play();
    }
    hush(){
        const resume=!this.paused;
        this.pause();this.muted=!this.muted;
        if(resume)this.play();
    }
    pause(){
        this.anchor=this.currentTime;this.paused=true;this.serial++;
        if(this.source){
            const now=this.parent.ctx.currentTime;
            this.gain.gain.setTargetAtTime(0,now,.005);
            this.source.stop(now+.024);this.source=null;
        }
    }
    async play(){
        if(!this.paused)return;
        this.paused=false;this.began=performance.now()*.001;
        if(this.muted)return;
        const token=++this.serial,parent=this.parent;
        try{
            parent.create();
            const ctx=parent.ctx;
            const running=ctx.resume();
            parent.track??=fetch(url('journey')).then(r=>{
                if(!r.ok)throw Error('Missing soundtrack');return r.arrayBuffer();
            }).then(bytes=>ctx.decodeAudioData(bytes));
            const [audio]=await Promise.all([parent.track,running]);
            if(token!==this.serial||this.ended)return;
            const time=this.currentTime;
            const src=ctx.createBufferSource(),gain=ctx.createGain();
            const pad=audio.duration-duration,lead=pad>=.023&&pad<.043?1105/48000:0;
            src.buffer=audio;src.loop=this.loop;src.loopStart=lead;
            src.loopEnd=Math.min(lead+duration,audio.duration);
            src.connect(gain).connect(ctx.destination);
            this.anchor=time;this.began=ctx.currentTime;
            this.gain=gain;this.source=src;
            gain.gain.value=0;gain.gain.setTargetAtTime(1,this.began,.005);
            src.start(this.began,lead+time);
        }catch{
            if(token!==this.serial)return;
            parent.track=null;this.muted=true;
            parent.onError('The score is unavailable. Tap the speaker to retry.');
        }
    }
}
