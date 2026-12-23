/**
 * A native HLS playlist for Apple devices, the same short fMP4 sequence for
 * MediaSource, and a fast-start file for direct download or local playback.
 * Only the selected path uses the network. No cookies or player SDK required.
 */
class Projection {
    static codec(high){
        return 'video/mp4; codecs="avc1.'+(high?'640033':'640029')+',mp4a.40.2"';
    }
    static native(video,codec){
        return !!video.canPlayType('application/vnd.apple.mpegurl')&&
            (!window.MediaSource?.isTypeSupported?.(codec)||!!window.ManagedMediaSource||navigator.vendor?.includes('Apple'));
    }
    static canProject4k(v){
        const type=Projection.codec(true);
        return !!(window.MediaSource?.isTypeSupported?.(type)||Projection.native(v,type)&&v.canPlayType(type));
    }
    constructor(video,progressive,feedback,{high=false,at=0,hold=false,lower}={}){
        this.video=video;
        this.progressive=progressive;
        this.feedback=feedback;
        this.high=high;this.lower=lower;
        this.codec=Projection.codec(high);
        this.list=new URL(high?'./large/film.m3u8':'./motion/film.m3u8',progressive).href;
        this.signal=new AbortController();
        this.closed=false;this.mode='';this.address='';
        this.failures=0;this.elapsed=at;this.hold=hold;
        this.first=at;this.priming=false;
        video.addEventListener('loadedmetadata',()=>{
            if(this.first>0&&Math.abs(video.currentTime-this.first)>(hold ? .012 : .12))video.currentTime=this.first;
        },{once:true,signal:this.signal.signal});
        video.addEventListener('play',()=>{this.hold=false},{signal:this.signal.signal});
        video.addEventListener('pause',()=>{
            if(!video.ended&&!video.error&&video.readyState>=2)this.hold=true;
        },{signal:this.signal.signal});
        if(hold)video.addEventListener('loadeddata',()=>this.feedback('ok'),{once:true,signal:this.signal.signal});
        video.addEventListener('error',()=>this.retry(),{signal:this.signal.signal});
        video.addEventListener('seeking',()=>{
            if(this.mode==='copy')this.elapsed=video.currentTime;
        },{signal:this.signal.signal});
        video.addEventListener('timeupdate',()=>{
            if(!this.priming&&!video.seeking&&!video.ended&&video.readyState>=2)this.elapsed=video.currentTime;
        },{signal:this.signal.signal});
    }
    async get(url,signal=this.signal.signal){
        let error;
        for(let attempt=0;attempt<2;attempt++){
            try{
                const r=await fetch(url,{signal,cache:attempt?'reload':'default'});
                if(!r.ok)throw new Error('Media response '+r.status);
                return await r.arrayBuffer();
            }catch(e){
                if(this.closed||signal.aborted)throw e;
                error=e;
            }
        }
        throw error;
    }
    async play(){
        if(this.closed)return;
        const v=this.video;
        try{await v.play()}
        catch(e){
            if(e.name==='AbortError'||this.closed)return;
            if(e.name==='NotAllowedError')this.feedback('gesture');
            else this.retry();
        }
    }
    start(){
        const v=this.video;
        this.feedback('waiting');
        const canStream=window.MediaSource?.isTypeSupported?.(this.codec);
        const canHLS=Projection.native(v,this.codec);
        // On iOS the native media stack also handles AirPlay and power management.
        if(canHLS){
            this.mode='hls';
            v.src=this.list;
        }else if(canStream){
            this.mode='segments';
            // Do not open a MediaSource straight into its end-of-stream
            // flush. Some decoders cannot seek back out of that first frame.
            if(this.elapsed>83.82){
                const requested=this.elapsed;
                this.priming=true;this.first=83.5;
                v.addEventListener('seeked',()=>{
                    if(!this.priming||this.closed)return;
                    this.priming=false;
                    if(Math.abs(v.currentTime-this.first)<.10)v.currentTime=requested;
                },{once:true,signal:this.signal.signal});
            }
            this.source=new MediaSource();
            this.source.addEventListener('sourceopen',()=>{
                this.stream().catch(()=>{if(this.mode==='segments')this.retry()});
            },{once:true});
            this.address=URL.createObjectURL(this.source);
            v.src=this.address;
        }else{
            if(this.high)this.retry();else this.backup();
            return;
        }
        if(this.first>0)v.currentTime=this.first;
        if(!this.hold)this.play();
    }
    async stream(){
        const v=this.video,m=this.source;
        const segments=[];
        const waiting=this.get(new URL('init.mp4',this.list));
        const [manifest,head]=await Promise.all([this.get(this.list),waiting]);
        let total=0,next=0;
        for(const line of new TextDecoder().decode(manifest).split(/\r?\n/)){
            if(line.startsWith('#EXTINF:'))next=parseFloat(line.slice(8));
            else if(/^frame\d+\.m4s$/.test(line)){
                segments.push({url:new URL(line,this.list),time:total,duration:next});
                total+=next;
            }
        }
        if(!segments.length||Math.abs(total-84)>.005)throw Error('Incomplete edit');
        if(this.closed||this.mode!=='segments')return;
        const pipe=m.addSourceBuffer(this.codec);
        m.duration=84;
        const update=fn=>new Promise((resolve,reject)=>{
            pipe.onupdateend=resolve;pipe.onerror=reject;pipe.onabort=reject;
            fn();
        });
        await update(()=>pipe.appendBuffer(head));
        if(this.closed||this.mode!=='segments')return;
        // A received segment can go missing again. Browsers reclaim old
        // media under pressure. Recheck the actual playable ranges at every
        // seek, including after endOfStream and while holding a shared frame.
        const stored=s=>{
            // Muxed AAC packet and video group boundaries can differ by
            // two video frames. Check the body of the independent group.
            const ranges=pipe.buffered;
            for(let i=0;i<ranges.length;i++)
                if(ranges.start(i)<=s.time+.16&&ranges.end(i)>=s.time+s.duration-.16)return true;
            return false;
        };
        const queue=new Map(),events=new AbortController();
        let wake=()=>{},light=false;
        const windowAtHead=()=>{
            // Include the preceding independent frame group right on a cut.
            const t=Math.max(0,v.currentTime-.10);
            const i=segments.findIndex(s=>s.time+s.duration>t);
            const n=v.paused||this.hold?2:light?3:this.high?4:6;
            return segments.slice(i<0?segments.length-1:i,i<0?segments.length:i+n);
        };
        const cancelOutside=list=>{
            for(const [s,job] of queue)if(!list.includes(s)){
                queue.delete(s);
                job.abort.abort();
            }
        };
        const read=s=>{
            if(!queue.has(s)){
                const abort=new AbortController();
                const data=this.get(s.url,abort.signal).catch(()=>null);
                queue.set(s,{data,abort});
            }
            return queue.get(s);
        };
        const move=e=>{
            if(e.type==='seeking'){
                if(!this.priming)this.elapsed=v.currentTime;
                cancelOutside(windowAtHead());
            }
            wake();
        };
        this.stopQueue=()=>{
            events.abort();
            cancelOutside([]);
            wake();
        };
        for(const type of ['seeking','seeked','canplay','play','timeupdate','waiting','pause','ended'])
            v.addEventListener(type,move,{signal:events.signal});
        // Keep recent frames for short rewinds. Trim only on whole GOPs
        // and only between append operations, never during decoding at the
        // playhead. HD is small enough to keep unless we hit a quota.
        let previousTrim='';
        const trim=async list=>{
            if(!this.high&&!light)return false;
            const ranges=pipe.buffered,n=ranges.length;
            if(!n)return false;
            const start=list[0].time-(light?3:6);
            const end=list.at(-1).time+(light?6:9);
            const a=ranges.start(0),b=ranges.end(n-1);
            // Some decoders keep a partial AAC packet beyond the video
            // duration. Remove through the actual end and never let a
            // non-removable sliver monopolise the seek queue.
            const key=[start,end,n,a,b].join('/');
            if(key===previousTrim)return false;
            if(start>0&&a<start-.18){
                previousTrim=key;
                await update(()=>pipe.remove(0,start-.05));return true;
            }
            if(end<total&&b>end+.18){
                previousTrim=key;
                await update(()=>pipe.remove(end,Math.max(total,b)+.25));return true;
            }
            return false;
        };
        let last=null,attempts=0;
        try{
            while(!this.closed&&this.mode==='segments'){
                const list=windowAtHead();
                cancelOutside(list);
                // On a scrub, let the decoder see its new frame before
                // releasing the old one. Under quota pressure trim first.
                if((light||(!v.seeking&&v.readyState>=2))&&await trim(list))continue;
                if(this.closed||this.mode!=='segments')break;
                const need=list.filter(s=>!stored(s));
                if(!need.length){
                    attempts=0;
                    // At the very last frame a paused seek still needs the
                    // decoder to flush. A subsequent append reopens the source.
                    const flush=!this.priming&&(!v.paused||v.currentTime>total-.18);
                    if(flush&&list.at(-1)===segments.at(-1)&&m.readyState==='open'&&!pipe.updating)m.endOfStream();
                    await new Promise(ok=>{wake=ok});
                    continue;
                }
                for(const s of need.slice(0,2))read(s);
                const part=need[0],job=read(part),bytes=await job.data;
                if(!queue.has(part)||job.abort.signal.aborted)continue;
                if(!bytes?.byteLength)throw Error('A film fragment could not be read');
                if(!windowAtHead().includes(part))continue;
                attempts=last===part?attempts+1:1;last=part;
                if(attempts>3)throw Error('Unable to retain a film fragment');
                try{
                    await update(()=>pipe.appendBuffer(bytes));
                    previousTrim='';
                    queue.delete(part);
                }catch(e){
                    if(e.name!=='QuotaExceededError'||light)throw e;
                    light=true;
                }
            }
        }finally{this.stopQueue()}
    }
    retry(){
        if(this.closed||this.mode==='fetching')return;
        if(this.high){
            this.lower(this.elapsed,this.hold&&this.video.paused);return;
        }
        if(this.mode==='copy'||this.failures>0){
            this.feedback('failed');return;
        }
        this.failures++;
        this.backup();
    }
    async backup(){
        this.mode='fetching';this.priming=false;this.stopQueue?.();
        const v=this.video,at=this.elapsed;
        const paused=this.hold;
        v.pause();this.feedback('copy');
        try{
            const bytes=await this.get(this.progressive);
            if(this.closed)return;
            if(this.address)URL.revokeObjectURL(this.address);
            const file=new Blob([bytes],{type:'video/mp4'});
            const source=await this.inline(file);
            if(this.closed)return;
            this.address='';
            this.mode='copy';v.src=source;
            // The first three frames have valid bookmarks, too.
            if(at>0)v.currentTime=at;
            if(paused)this.feedback('ok');else await this.play();
        }catch{if(!this.closed)this.feedback('failed')}
    }
    // Once a complete download is in memory, make it a seekable local
    // stream. Some media decoders lose their byte range on a Blob seek.
    inline(file){
        return new Promise((resolve,reject)=>{
            const reader=new FileReader();
            const cancel=()=>reader.abort();
            this.signal.signal.addEventListener('abort',cancel,{once:true});
            reader.onloadend=()=>{
                this.signal.signal.removeEventListener('abort',cancel);
                if(reader.result)resolve(reader.result);else reject(reader.error);
            };
            reader.readAsDataURL(file);
        });
    }
    close(){
        this.closed=true;this.signal.abort();this.stopQueue?.();
        const v=this.video;
        v.pause();v.removeAttribute('src');v.load();
        if(this.address)URL.revokeObjectURL(this.address);
        this.address='';
    }
}

