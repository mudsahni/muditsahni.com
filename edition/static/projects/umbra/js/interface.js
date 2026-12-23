import {V,initial,limit,presets,clamp,solve,ease,mix,contacts,clockText,dialOf,timeOf,DEG} from './astronomy.js';
import {labels} from './director.js';
import {alignment} from './alignment.js';
import {Stone} from './stone.js';
import {hit,project,skyAt,delhi,address as coordinates} from './observer.js';
import {moonHit,grabMoon} from './navigation.js';

export const $=id=>document.getElementById(id);
const body=document.body;
const every=sel=>Array.from(document.querySelectorAll(sel));
const set=(element,value)=>{if(element.textContent!==value)element.textContent=value};
const attr=(el,name,v)=>el.getAttribute(name)!==String(v)&&el.setAttribute(name,v);
const click=(id,f)=>$(id).addEventListener('click',f);
const textIcon=(id,icon)=>attr($(id).querySelector('use'),'href','#'+icon);
const names={total:'Totality',partial:'Partial eclipse',annular:'Annular eclipse',clear:'Full sunlight'};
const places=['Old Delhi, India','Old Delhi, India','Old Delhi, India','Shahjahanabad','Delhi, India','Above India','Earth','Planet Earth','Lunar shadow','Cislunar space','Near the Moon','Solar geometry'];
const units=['16 cm','1.4 m','9.5 m','53 m','11.7 km','65 km','690 km','17,600 km','306,000 km','46,000 km','Lunar orbit','System'];
const landmarks=['First contact','Last light','Sunlight returns','Fourth contact'];
const format=n=>Math.round(n).toLocaleString('en-US');
const percent=s=>s.phase==='total'?'100%':s.phase==='clear'?'0%':(s.obscured>.9999?'>99.99%':(s.obscured*100).toFixed(s.obscured>.99?2:1)+'%');
const titleOf=s=>s.phase==='partial'&&s.r>1&&s.gap<.004?'Baily’s beads':s.phase==='partial'&&s.r>1&&s.gap<.018?'Diamond ring':names[s.phase];
const lightText=f=>!f?'0%':f<1e-7?'under 0.1 ppm':f<.0001?(1e6*f).toFixed(1)+' ppm':(100*f).toFixed(2)+'%';
const timer=n=>Math.floor(n/60)+':'+String(Math.floor(n)%60).padStart(2,'0');
const current=(buttons,value)=>buttons.forEach((button,i)=>{
    if(i===value)attr(button,'aria-current','true');else button.removeAttribute('aria-current');
});
function dot(id,x,y,r){
    const c=$(id);
    attr(c,'cx',x.toFixed(3));attr(c,'cy',y.toFixed(3));attr(c,'r',r.toFixed(3));
}
const dials=['dx','dy','distance','tilt'];
const address={index:'place',guide:'notes',moonPanel:'tune'};
export class Interface{
    constructor(app){
        this.a=app;this.n=app.nav;this.panel=null;
        this.inspectUntil=0;this.pinStone=false;
        this.touch=matchMedia('(pointer:coarse)').matches;
        this.model={...initial};this.dial=dialOf(-1660);this.time=-1660;
        this.playing=false;this.input=new Map();
        this.setup();this.bind();this.recompute();this.wake();
    }
    get manual(){return body.classList.contains('hidden')}
    get film(){return this.a.film}
    say(message,ms=3000){
        clearTimeout(this.alert);set($('message'),message);
        $('message').classList.add('show');
        this.alert=setTimeout(()=>$('message').classList.remove('show'),ms);
    }
    wake(){
        clearTimeout(this.nap);
        body.classList.remove('asleep');
        this.nap=setTimeout(()=>{
            if(this.panel||this.input.size||this.a.climb||(this.film&&this.film.paused))return this.wake();
            if(!this.manual)body.classList.add('asleep');
        },this.film?2400:15500);
    }
    hint(t,n=4300){
        clearTimeout(this.fade);
        $('hint').classList.toggle('show',!!t);
        if(t){
            set($('hint').firstElementChild,t);
            this.fade=setTimeout(()=>this.hint(),n);
        }
    }
    intro(){
        this.hint(this.touch?'Drag to look  ·  Pinch to travel':'Drag to look  ·  Scroll to travel  ·  WASD to walk',5900);
    }
    toggle(id){
        if(id==='moonPanel')this.transition?.finish();
        if(this.panel){
            $(this.panel).hidden=true;
            attr($(address[this.panel]),'aria-expanded',false);
            if(id===this.panel)id=null;
        }
        this.panel=id;
        body.classList.toggle('sheetOpen',!!id);
        this.hint();this.wake();
        if(id){
            $(id).hidden=false;$(id).scrollTop=0;
            attr($(address[id]),'aria-expanded',true);
        }
    }
    // A precise, reversible comparison is particularly useful on touch:
    // 150 km is less than half a fingertip on the full displacement dial.
    compareAtPeak(offset){
        const valley=offset===109||offset===110;
        if(this.experiment&&this.experiment.valley!==valley)this.endComparison();
        const first=!this.experiment;
        if(first){
            this.a.entry?.release();
            this.setPlaying(false);
            this.observe(null);
            if(!this.n.solar)this.solar();
            else this.toggle(null);
            this.experiment={pinned:this.pinStone,valley};
            this.n.want.valley=valley?1:0;this.n.want.focal=1;
            this.pin(!valley);this.invite=null;
            $('experiment').hidden=false;
        }
        const previous=this.model.dy;
        const state={...initial,dy:offset};
        const c=contacts(state);
        const clock=offset?c.peak:0;
        for(const [id,dy] of [['centred',0],['sliver',150],['closed',109],['openValley',110]]){
            $(id).hidden=(dy===109||dy===110)!==valley;
            attr($(id),'aria-pressed',offset===dy);
        }
        const value=lightText(solve(clock,state).irradiance);
        const message=valley?(c.c2!==null?'Totality for '+(c.c3-c.c2).toFixed(1)+' seconds':'No totality  ·  '+value+' direct light'):
            'At maximum  ·  '+value+' direct light';
        const finish=()=>{
            this.transition=null;
            this.model=state;this.recompute();
            this.time=clock;this.dial=dialOf(clock);
            set($('directLight'),message);
        };
        if(first||!this.n.motion||Math.abs(previous-offset)<.001){finish();return}
        set($('directLight'),'');
        this.transition={previous,offset,t:0,from:this.time,clock,finish};
    }
    endComparison(){
        if(!this.experiment)return;
        this.transition?.finish();
        this.pin(this.experiment.pinned);this.n.want.valley=0;
        this.experiment=null;
        $('experiment').hidden=true;
    }
    setPlaying(value){
        if(value)this.endComparison();
        if(value&&this.dial>=1)this.seek(-limit);
        this.playing=value;
        textIcon('play',value?'pause':'start');
        attr($('play'),'aria-label',value?'Pause time':'Play time');
        this.hint();
    }
    seek(seconds,stop=true){
        this.endComparison();
        if(stop&&this.playing)this.setPlaying(false);
        if(stop)this.hint();
        this.time=clamp(seconds,-limit,limit);this.dial=dialOf(this.time);
    }
    jump(n,o){
        this.a.stopClimb();
        this.toggle(null);this.n.fly(n,o);
        if(n===10||n===7||n===9||n===-1)this.invite=n;else this.invite=null;
    }
    canopy(){
        this.endComparison();this.jump(0,{leaves:1});
        this.invite='sky';
    }
    traceLight(){
        this.lastTraceTap=performance.now();
        const returning=!!this.n.want.trace;
        this.jump(-1,{trace:returning?0:1});
        this.invite=returning?-1:'leaf';
    }
    solar(){
        this.a.stopClimb();
        this.toggle(null);this.n.toggleSun();this.invite=this.n.solar?'sun':null;
    }
    measure(s){
        const c=this.contact,b=c.best;
        const hidden=percent(s);
        const kind=b.phase==='total'?'total':b.phase==='clear'?'clear':b.phase;
        const message=kind==='clear'?'No eclipse in Delhi during this interval.':
            'Maximum at '+clockText(c.peak)+' · '+names[kind]+(c.c3&&c.c2?' for '+timer(Math.max(.1,c.c3-c.c2)):'');
        const cone=s.cone;
        const centre=cone.onEarth?(cone.innerRadius<0?'Antumbra':'Umbra')+' · '+format(2*Math.abs(cone.innerRadius))+' km wide':'Central shadow misses Earth';
        return {hidden,message,centre};
    }
    recompute(){
        const fallback=$('skyAddress');if(fallback)fallback.hidden=true;
        this.contact=contacts(this.model);
        const c=this.contact;
        $('contacts').replaceChildren();
        let last=-5;
        [c.c1,c.c2,c.c3,c.c4].forEach((v,i)=>{
            if(v===null)return;
            const p=dialOf(v)*100;
            const btn=document.createElement('button');
            const text=(c.best.phase==='annular'&&(i===1||i===2)?(i===1?'Ring begins':'Ring ends'):landmarks[i])+' · '+clockText(v);
            attr(btn,'aria-label',text);btn.title=text;
            btn.style.left=p+'%';
            if(p-last<4.7)btn.style.top='9px';
            btn.onclick=()=>{this.seek(v+(this.contact.best.phase==='total'?(i===1?-2.12:i===2?1.95:0):0));this.say(text,2400)};
            $('contacts').append(btn);last=p;
        });
        for(const key of dials){
            const el=$(key),v=this.model[key];
            el.value=v;
            el.style.setProperty('--val',100*((v-el.min)/(el.max-el.min))+'%');
            const sign=v>0&&key!=='distance'?'+':'';
            el.previousElementSibling.textContent=sign+(key==='tilt'?v.toFixed(2)+'°':format(v)+' km');
        }
        for(const b of every('[data-model]')){
            const equal=Object.entries(presets[b.dataset.model]).every(([k,v])=>this.model[k]===v);
            attr(b,'aria-pressed',equal);
        }
    }
    star(x,y){
        const {world}=this.a;
        const mark=world.stars.pick(x,y,innerWidth,innerHeight,this.touch?19:12,world.lens);
        if(!mark)return;
        if(this.playing)this.setPlaying(false);
        this.hint();
        const {name,distance}=mark.source;
        const minutes=Math.round(-distance*8.31675);
        const span=distance>0?format(Math.round(distance))+' years':
            minutes>90?Math.floor(minutes/60)+' h '+minutes%60+' min':minutes+' minutes';
        const note=$('starNote'),ring=$('beacon');
        set(note.firstElementChild,name);
        set(note.lastElementChild,distance?'Light travel time  ·  ≈ '+span:'Bright star');
        note.hidden=ring.hidden=false;
        ring.style.left=mark.x+'px';ring.style.top=mark.y+'px';
        const w=note.offsetWidth,h=note.offsetHeight;
        let left=mark.x+22;if(left+w>innerWidth-25)left=mark.x-w-22;
        let top=mark.y-.5*h;
        const avoidsSun=this.n.now.leaves>.99&&
            Math.abs(left+.5*w-.5*innerWidth)<w*.5+.112*innerHeight&&
            Math.abs(top+.5*h-.5*innerHeight)<h*.5+.129*innerHeight;
        if(left<9||avoidsSun){
            left=mark.x-w*.5;
            const above=avoidsSun?mark.y<innerHeight*.5:mark.y>innerHeight*.45;
            top=above?mark.y-h-25:mark.y+25;
        }
        note.style.left=clamp(left,9,innerWidth-w-9)+'px';
        note.style.top=clamp(top,49,innerHeight-h-65)+'px';
        this.starTime=this.time;
        clearTimeout(this.starTimer);
        this.starTimer=setTimeout(()=>this.hideStar(),5100);
        return true;
    }
    hideStar(){
        if(this.starTime===undefined)return;
        this.starTime=undefined;$('starNote').hidden=$('beacon').hidden=true;
    }
    observe(site){
        this.site=site;
        if(site)set($('where'),site===delhi?'OLD DELHI, INDIA':coordinates(site));
        this.hint();
    }
    sighting(){
        const {nav:n,sim,pose,aspect}=this.a;
        const pin=$('pin'),tag=$('sight');
        const orbit=n.level>=6.4&&n.level<=8.02;
        if(!orbit&&n.idle&&this.site&&!this.film)this.site=null;
        const site=this.site;
        const xy=site&&orbit&&!this.film&&!this.panel&&!this.manual&&project(sim,pose,aspect,site);
        const on=xy&&xy.u>=.011&&xy.u<=.989&&xy.v>.025&&xy.v<.976;
        tag.hidden=pin.hidden=!on;
        if(!on)return;
        const sky=skyAt(sim,site),night=sky.elevation<=0;
        const compact=innerWidth<=600||innerHeight<=535;
        const w=compact?181:202,h=compact?56:66;
        const x=xy.u*innerWidth,y=xy.v*innerHeight;
        pin.style.left=x+'px';pin.style.top=y+'px';
        let px=x+17,py=y-h*.5;
        if(px+w>innerWidth-40){
            if(x>w+32)px=x-w-17;
            else{px=x-w*.5;py=y>innerHeight*.5?y-h-17:y+17}
        }
        tag.style.left=clamp(px,10,innerWidth-w-10)+'px';
        tag.style.top=clamp(py,innerHeight<480?46:73,innerHeight-h-(innerHeight<480?55:100))+'px';
        tag.classList.toggle('night',night);
        const seen=night?'Below horizon':sky.phase==='clear'?'Full sunlight':sky.phase==='total'?'Totality':
            (sky.phase==='annular'?'Ring':'Partial')+' · '+percent(sky);
        set($('seen'),seen);
        dot('siteMoon',28+17*sky.x,28-17*sky.y,17*sky.r);
        attr($('siteGlow'),'opacity',!night&&sky.phase==='total'?1:0);
        attr(tag,'aria-label',$('where').textContent+', '+seen+'. Dismiss observation.');
    }
    pin(value=!this.pinStone){
        this.pinStone=value;this.inspectUntil=0;
        attr($('holdStone'),'aria-pressed',value);
        set($('holdStone'),value?'Hide the stone':'Keep the stone in view');
    }
    groundView(){
        const canvas=$('stone');
        const n=this.n;
        const active=this.pinStone||this.moonMove||performance.now()<this.inspectUntil;
        const canSee=!this.film&&!this.manual&&(n.level>6.91||n.solar&&n.now.gaze>.92||n.now.trace>.94);
        const free=!this.panel||this.panel==='moonPanel'&&innerWidth>820;
        const visible=!!(active&&canSee&&free);
        n.want.reserve=active&&n.solar&&innerWidth<=730&&innerHeight>=511&&innerHeight<=746?1:0;
        if(visible!==this.shownStone){
            canvas.classList.toggle('show',visible);
            canvas.tabIndex=visible?0:-1;attr(canvas,'aria-hidden',!visible);this.shownStone=visible;
        }
        if(visible){
            const {world,sim,clock}=this.a;
            this.plate??=new Stone(world,canvas.firstElementChild);
            this.plate.refresh(world,sim,clock);
        }
    }
    adjust(change,peak=false){
        this.endComparison();
        if(this.n.level>=7||this.n.solar)this.inspectUntil=performance.now()+4830;
        this.setPlaying(false);
        Object.assign(this.model,change);
        this.recompute();
        if(peak)this.seek(Math.abs(this.contact.peak)<.001?0:this.contact.peak);
    }
    async shareSky(){
        // Freeze the clock the visitor clicked, not the time after an
        // operating system share sheet has been dismissed.
        this.setPlaying(false);
        this.transition?.finish();
        const address=$('skyAddress'),label=$('sent');
        const status=text=>{
            clearTimeout(this.sent);
            set(label,text);
            this.sent=setTimeout(()=>set(label,'Share eclipse'),3400);
        };
        address.hidden=true;
        const url=new URL('./',location.href);
        url.hash=alignment(this.model,this.time);
        const title='UMBRA · Old Delhi at '+clockText(this.time);
        if(this.touch&&navigator.share){
            try{return await navigator.share({title,url:url.href})}
            catch(e){if(e.name==='AbortError')return}
        }
        try{
            await navigator.clipboard.writeText(url.href);
            status('Link copied ✓');
        }catch{
            address.value=url.href;address.dataset.time=String(this.time);
            address.hidden=false;
            address.focus();address.select();
            status('Copy link ↓');
        }
    }
    setup(){
        const n=this.n;
        if($('send'))click('send',()=>this.shareSky());
        labels.forEach(([level,label],i)=>{
            const button=document.createElement('button');
            button.innerHTML=label+'<span>'+units[i]+'</span>';
            button.dataset.level=level;
            $('views').append(button);
            const mark=document.createElement('button');
            mark.dataset.level=level;
            attr(mark,'aria-label',label);
            $('tracks').append(mark);
        });
        this.views=every('#views button');this.marks=every('#tracks button');
        const clearing=document.createElement('button');clearing.id='leaves';
        clearing.innerHTML='Through the leaves<span>Sky</span>';
        this.views[1].after(clearing);
        every('[data-level]').forEach(b=>b.onclick=()=>{
            if(b.closest('#guide')&&b.dataset.level==='10')n.want.rays=1;
            this.jump(+b.dataset.level);
        });
        for(const key of dials)$(key).oninput=e=>this.adjust({[key]:+e.target.value});
        for(const b of every('[data-model]'))b.onclick=()=>this.adjust(presets[b.dataset.model],true);
        click('restore',()=>{this.adjust(initial);this.say('Original orbit restored')});
        for(const id of ['actual','rays']){
            click(id,()=>{
                n.want[id]=+!n.want[id];
                if(n.want[id]&&n.goal<9.7)n.fly(10);
                this.wake();
            });
        }
        for(const id of ['compareLight','shiftOrbit'])click(id,()=>this.compareAtPeak(150));
        for(const id of ['compareValley','lastValley'])click(id,()=>this.compareAtPeak(110));
        click('closed',()=>this.compareAtPeak(109));
        click('openValley',()=>this.compareAtPeak(110));
        click('centred',()=>this.compareAtPeak(0));
        click('sliver',()=>this.compareAtPeak(150));
        click('closeExperiment',()=>this.endComparison());
        click('stone',()=>{this.inspectUntil=0;this.jump(-1)});
        click('holdStone',()=>{
            this.pin();
            if(this.pinStone&&n.level<7&&!n.solar&&!n.want.trace)this.jump(10);
            else this.toggle(null);
        });
        click('maximum',()=>this.seek(this.contact.peak));
        click('peak',()=>{
            this.seek(this.contact.peak);
            if(n.now.leaves===1&&this.contact.best.phase==='total')
                this.hint(this.touch?'Tap a point of light in the sky':'Click a point of light in the sky');
        });
        click('tree',()=>this.jump(-.62));click('system',()=>this.jump(10));
        click('follow',()=>{this.observe(null);this.jump(7,{follow:1})});
        click('sight',()=>this.observe(null));
        click('observer',()=>{this.jump(7);this.observe(delhi)});
        click('leaves',()=>this.canopy());
        click('traceLight',()=>this.traceLight());
        click('seeSky',()=>{this.seek(this.contact.peak);this.canopy()});
        click('night',()=>this.jump(7,{az:192-this.a.sim.earth.h/DEG,el:44}));
        click('earthrise',()=>this.jump(9,{rise:1}));
        click('sunward',()=>this.jump(10,{az:68.4,el:19}));
        click('brand',()=>this.jump(0));click('viewSun',()=>this.solar());
        click('staircase',()=>{this.toggle(null);this.a.stairs()});
        every('.exit').forEach(b=>b.onclick=()=>{const old=this.panel;this.toggle(null);if(old)$(address[old]).focus({preventScroll:true})});
        for(const [id,key] of Object.entries(address))click(key,()=>this.toggle(id));
        click('play',()=>this.setPlaying(!this.playing));
        $('timebar').oninput=e=>{this.seek(timeOf(e.target.value/1e6));this.hint()};
        click('sound',()=>this.sound());click('full',()=>this.fullscreen());
        click('photograph',()=>{this.toggle(null);this.a.still()});
        click('restart',()=>{this.endComparison();this.toggle(null);this.a.stopClimb();this.a.entry=null;n.reset();this.observe(null);this.pin(false);this.adjust(initial);this.seek(-1660);this.intro()});
        if(!document.fullscreenEnabled&&!document.documentElement.webkitRequestFullscreen)$('full').hidden=true;
        document.addEventListener('fullscreenchange',()=>textIcon('full',document.fullscreenElement?'reduce':'expand'));
        click('tour',()=>{this.toggle(null);this.a.begin()});
        click('exhibit',()=>{this.toggle(null);this.a.begin(true)});
        click('filmPhoto',()=>this.a.still());
        click('leave',()=>this.a.leave());click('filmPlay',()=>this.a.pause());
        click('filmSound',()=>this.a.sound.hush());
        $('reel').oninput=e=>this.a.goFilm(+e.target.value);
    }
    async sound(){
        const s=this.a.sound;
        await s.set(!s.active);
        attr($('sound'),'aria-pressed',s.active);attr($('sound'),'aria-label',s.active?'Mute sound':'Enable sound');
        textIcon('sound',s.active?'loud':'quiet');
    }
    async fullscreen(){
        try{
            if(document.fullscreenElement)await document.exitFullscreen();
            else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
            else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
            else document.documentElement.webkitRequestFullscreen();
        }catch(e){this.say('Full screen is unavailable in this window.')}
    }
    update(dt){
        if(this.transition){
            const a=this.transition;
            a.t=clamp(a.t+dt/.82);
            const k=ease(a.t);
            this.model.dy=mix(a.previous,a.offset,k);
            this.time=mix(a.from,a.clock,k);this.dial=dialOf(this.time);
            if(a.t>=1)a.finish();
        }
        if(this.playing){
            this.seek(timeOf(Math.min(1,this.dial+dt/78)),false);
            if(this.dial>=1)this.setPlaying(false);
        }
        return solve(this.time,this.model);
    }
    paint(s){
        this.sighting();
        if(this.starTime!==undefined&&(this.time!==this.starTime||this.film||this.manual||this.panel||!this.n.idle))this.hideStar();
        if(this.film){
            $('filmPhoto').hidden=!this.film.paused;
            set($('runtime'),timer(this.film.time));
            const reel=$('reel');reel.value=this.film.time;
            reel.style.setProperty('--val',reel.value/84*100+'%');
            textIcon('filmPlay',this.film.paused?'start':'pause');
            attr($('filmPlay'),'aria-label',this.film.paused?'Continue journey':'Pause journey');
            textIcon('filmSound',this.a.sound.videoMuted?'quiet':'loud');
            attr($('filmSound'),'aria-label',this.a.sound.videoMuted?'Unmute journey':'Mute journey');return;
        }
        const n=this.n,here=n.here,i=labels.indexOf(here);
        // A long flight can last nearly as long as the idle timer. Leave
        // time at the destination to find the controls again.
        if(this.travelling&&n.idle)this.wake();
        this.travelling=!n.idle;
        if(this.invite!==null&&this.invite!==undefined&&n.idle){
            if(this.invite===-1&&n.level===-1)
                this.hint(this.touch?'Tap the stone to trace the light':'Click the stone to trace the light  ·  R');
            else if(this.invite==='leaf'&&n.now.trace===1)
                this.hint(this.touch?'Tap the leaf to return':'Click to return  ·  B to compare with the stone');
            else if(this.invite===n.level)this.hint(n.want.rise?'Drag to look over the lunar horizon':n.level===10?'Drag the Moon  ·  Drag space to orbit':n.level===7?(this.touch?'Tap Earth to see the Sun there':'Click Earth to see the Sun there'):(this.touch?'Drag to orbit  ·  Pinch to travel':'Drag to orbit  ·  Scroll to travel'));
            if(this.invite==='shared'&&n.solar)
                this.hint(this.touch?'Shared eclipse  ·  Tap the stone to descend':'Shared eclipse  ·  Click the stone to descend',5500);
            if(this.invite==='sun'&&n.solar)this.hint(this.touch?'Pinch to zoom  ·  Drag the Moon':'Scroll to zoom  ·  Drag the Moon',3500);
            if(this.invite==='sky'&&n.now.leaves===1)
                this.hint(s.phase==='total'?(this.touch?'Tap a point of light in the sky':'Click a point of light in the sky'):'Select the eclipse phase to find maximum');
            this.invite=null;
        }
        const rise=n.now.rise>.69;
        const leaves=n.now.leaves>.6;
        const tracing=n.now.trace>.57;
        if(this.previous!==i||tracing!==this.tracing||this.through!==leaves||this.solarState!==n.solar||this.rise!==rise||this.inClimb!==!!this.a.climb){
            this.rise=rise;this.through=leaves;this.tracing=tracing;
            set($('traceLight'),tracing?'Return to the stone':'Trace the light');
            if(leaves)attr($('leaves'),'aria-current','true');else $('leaves').removeAttribute('aria-current');
            this.previous=i;this.solarState=n.solar;this.inClimb=!!this.a.climb;
            set($('placename'),this.a.climb?'The stairway':tracing?'A pinhole in a leaf':n.solar?'The Sun':leaves?'The canopy':rise?'Earthrise':here[1]);
            set($('location'),tracing?'Virtual solar filter':n.solar||leaves?'Sky over Delhi':rise?'Mare Orientale':places[i]);
            set($('viewSun').querySelector('span'),n.solar?'Go back':'View Sun');
            textIcon('viewSun',n.solar?'return':'sun');
            attr($('viewSun'),'aria-pressed',n.solar);
            current(this.views,n.solar||leaves?-1:i);current(this.marks,n.solar?-1:i);
        }
        $('stick').hidden=!this.touch||!n.walking||!!this.a.climb;
        if(this.lastSim!==s.t||this.lastContact!==this.contact||this.opened!==this.panel){
            this.lastSim=s.t;this.lastContact=this.contact;this.opened=this.panel;
            const fallback=$('skyAddress');
            if(fallback&&!fallback.hidden&&(this.panel!=='moonPanel'||fallback.dataset.time!==String(s.t)))fallback.hidden=true;
            const title=titleOf(s),v=percent(s),stamp=clockText(s.t);
            set($('phase'),title);set($('percent'),s.phase==='clear'?'':v);set($('time'),stamp);
            $('timebar').value=Math.round(this.dial*1e6);
            attr($('timebar'),'aria-valuetext',stamp+' · '+title+' · '+v+' obscured');
            $('timeLine').style.setProperty('--p',this.dial*100+'%');
            dot('occluder',20+s.x*14,20-s.y*14,s.r*14);
            if(this.panel==='moonPanel'){
                set($('present'),title);set($('coverage'),v+' covered in Delhi');
                dot('occulting',48+s.x*29,48-s.y*29,s.r*29);
                dot('lunarRim',48+s.x*29,48-s.y*29,s.r*29);
                const {message,centre}=this.measure(s);
                $('geometry').replaceChildren(message,document.createElement('br'),centre);
            }
            if(this.panel==='guide'){
                const degrees=x=>(2*x/DEG).toFixed(3)+'°';
                set($('measurements'),'In Delhi the Sun spans '+degrees(s.rs)+' and the Moon spans '+degrees(s.rm)+'. '+v+' of the Sun is hidden. '+lightText(s.irradiance)+' of direct visible light remains.');
            }
        }
        for(const id of ['actual','rays'])attr($(id),'aria-checked',!!n.want[id]);
    }
    hitMoon(x,y){
        const a=this.a;
        if(!this.n.movable||!a.pose||!a.sim||this.film||this.a.climb)return false;
        const hit=moonHit(a.sim,a.pose,a.world.camera,innerWidth,innerHeight);
        return !!hit&&Math.hypot(x-hit.x,y-hit.y)<Math.max(this.touch?29:16,hit.r+7);
    }
    bind(){
        const canvas=$('world'),n=this.n,points=this.input;
        const pauseFlight=()=>{
            this.hint();this.invite=null;
            clearTimeout(this.dock);
            if(this.a.climb)this.a.stopClimb(true);
        };
        const dock=()=>{
            clearTimeout(this.dock);
            this.dock=setTimeout(()=>{
                const match=labels.find(([s])=>Math.abs(n.goal-s)<(s<1.1?.14:.089));
                if(match&&!n.leg&&!n.solar)n.goal=match[0];
            },180);
        };
        for(const action of ['pointermove','pointerdown','keydown','wheel','focusin'])window.addEventListener(action,()=>this.wake(),{passive:true});
        window.addEventListener('resize',()=>{if(this.touch&&!this.film)this.wake()},{passive:true});
        for(const key of ['pointerdown','keydown','wheel','resize'])window.addEventListener(key,()=>this.hideStar(),{passive:true});
        canvas.addEventListener('wheel',e=>{
            e.preventDefault();if(this.film)return;
            if(this.panel==='index')this.toggle(null);
            pauseFlight();
            if(e.deltaY===0)return;
            n.wheel(e.deltaY*(e.deltaMode===1?26:e.deltaMode===2?220:1),e.shiftKey||e.altKey);
            dock();
        },{passive:false});
        const span=()=>{
            const [a,b]=points.values();return Math.max(3,Math.hypot(a.x-b.x,a.y-b.y));
        };
        canvas.addEventListener('pointerdown',e=>{
            if(e.button!==0)return;
            e.preventDefault();
            if(this.manual){body.classList.remove('hidden');return}
            if(this.film)return;
            if(this.panel){
                const planet=this.panel==='moonPanel'&&this.hitMoon(e.clientX,e.clientY);
                if(!planet||innerWidth<=820)this.toggle(null);
                if(!planet)return;
            }
            const sleeping=body.classList.contains('asleep');
            pauseFlight();canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
            const x=e.clientX,y=e.clientY;
            points.set(e.pointerId,{x,y,begin:performance.now(),distance:0,sleeping});
            if(points.size===1){
                this.moonMove=null;this.pinch=0;
                if(this.hitMoon(x,y)){
                    const set=grabMoon(this.a.sim,this.a.pose,this.model,innerHeight,n.solar);
                    this.moonMove=(u,v)=>this.adjust(set(u-x,v-y));
                    this.setPlaying(false);
                }
            }else{
                this.moonMove=null;this.pinch=span();
                for(const p of points.values())p.distance=999;
            }
        });
        canvas.addEventListener('pointermove',e=>{
            if(this.film)return;
            const x=e.clientX,y=e.clientY;
            const p=points.get(e.pointerId);
            if(!p){
                if(!this.touch)canvas.dataset.over=this.hitMoon(x,y);return;
            }
            const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
            p.distance+=Math.hypot(dx,dy);
            if(points.size>1){
                const a=span();
                n.wheel(2640*Math.log(this.pinch/a));this.pinch=a;dock();
            }else if(this.moonMove)this.moonMove(x,y);
            else if(!this.pinch){
                n.stop();
                n.rotate(dx,dy,Math.min(innerHeight,innerWidth*1.28));
            }
        });
        const release=e=>{
            const p=points.get(e.pointerId);if(!p)return;
            points.delete(e.pointerId);
            const now=performance.now();
            if(e.type==='pointerup'&&!p.sleeping&&p.distance<9&&now-p.begin<350){
                if(n.level===-1&&!n.solar&&n.idle){
                    this.tap=null;this.traceLight();
                }else if(n.level===-1&&n.now.trace>0&&!n.solar&&now-(this.lastTraceTap??0)>480){
                    this.tap=null;this.traceLight();
                }else if(this.tap&&now-this.tap.at<340&&Math.hypot(p.x-this.tap.x,p.y-this.tap.y)<35){
                    this.tap=null;
                    if(n.solar||n.level<2&&p.y<innerHeight*.52)this.solar();
                    else this.jump(n.level<=-.5||n.level>=7?0:n.level<2?-.86:7);
                }else{
                    this.tap={x:p.x,y:p.y,at:now};
                    if(n.idle&&!n.solar&&!this.moonMove){
                        const globe=n.level>=6.4&&n.level<=8.02;
                        const site=globe&&hit(this.a.sim,this.a.pose,this.a.aspect,p.x/innerWidth,p.y/innerHeight);
                        if(globe)this.observe(site);
                        if(!site&&(n.level<2||n.level>=6.4))this.star(p.x,p.y);
                    }
                }
            }
            this.moonMove=null;
        };
        for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,release);
        const stick=$('stick'),handle=stick.firstElementChild;
        const move=e=>{
            if(this.padId!==e.pointerId)return;
            const b=stick.getBoundingClientRect();
            n.pad.set((e.clientX-b.x-b.width*.5)/24,0,(e.clientY-b.y-b.height*.5)/24).clampLength(0,1);
            handle.style.transform='translate('+n.pad.x*22+'px,'+n.pad.z*22+'px)';
        };
        stick.onpointerdown=e=>{
            stick.setPointerCapture(this.padId=e.pointerId);this.hint();move(e);
        };
        stick.onpointermove=move;
        stick.onlostpointercapture=()=>{this.padId=null;n.pad.set(0,0,0);handle.style.transform=''};
        window.addEventListener('blur',()=>{n.keys.clear();n.pad.set(0,0,0);points.clear()});
        window.addEventListener('keyup',e=>n.keys.delete(e.code));
        window.addEventListener('keydown',e=>{
            if(this.a.lost||e.altKey||e.metaKey||e.ctrlKey)return;
            const k=e.code;
            if(k==='Escape'){
                if(this.film)this.a.leave();
                else if(this.panel)this.toggle(null);
                else if(this.manual)body.classList.remove('hidden');
                else if(this.experiment)this.endComparison();
                else if(this.site)this.observe(null);
                else if(n.solar)this.solar();
                else if(this.a.climb)this.a.stopClimb(true);
                else this.jump(0);
                return;
            }
            if(e.target===$('timebar')&&(k==='ArrowLeft'||k==='ArrowRight')){
                e.preventDefault();
                this.seek(timeOf(clamp(this.dial+(k==='ArrowRight'?1:-1)*(e.shiftKey?.00036:.0045))));
                return;
            }
            if(e.target.matches('input')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(k))return;
            if(k==='Space'&&e.target.matches('button,summary')&&e.target.matches(':focus-visible'))return;
            if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
            if(k==='KeyF'&&!e.repeat){this.fullscreen();return}
            if(this.film){
                if(!e.repeat&&k==='KeyH')body.classList.toggle('hidden');
                if(!e.repeat&&k==='KeyP')this.a.still();
                if(k==='Space'&&!e.repeat)this.a.pause();
                if(k==='KeyM'&&!e.repeat)this.a.sound.hush();
                if(k==='ArrowLeft'||k==='ArrowRight')this.a.goFilm(this.film.time+(k==='ArrowRight'?3:-3));
                return;
            }
            if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(k)){
                if(!k.startsWith('Shift')){
                    pauseFlight();
                    if(!n.walking&&!e.repeat)this.jump(n.level>.5&&n.level<1.55?1:0);
                }
                n.keys.add(k);return;
            }
            if(k==='ArrowLeft'||k==='ArrowRight'){
                this.seek(timeOf(clamp(this.dial+(k==='ArrowRight'?1:-1)*(e.shiftKey?.00036:.0045))));
                return;
            }
            if(e.repeat)return;
            if(k==='ArrowUp'||k==='ArrowDown'){
                const batch=(k==='ArrowUp'?labels:labels.slice().reverse()).find(([s])=>k==='ArrowUp'?s>n.goal+.015:s<n.goal-.015);
                if(batch)this.jump(batch[0]);
            }else if(k==='Space')this.setPlaying(!this.playing);
            else if(k==='KeyM')this.sound();
            else if(k==='KeyI')this.toggle('guide');
            else if(k==='KeyR')this.traceLight();
            else if(k==='KeyY')n.want.leaves?this.jump(0):this.canopy();
            else if(k==='KeyN')this.compareAtPeak(this.experiment&&this.model.dy===150?0:150);
            else if(k==='KeyG')this.compareAtPeak(this.experiment&&this.model.dy===110?109:110);
            else if(k==='KeyB'){
                this.pin();
                if(this.pinStone&&n.level<7&&!n.solar&&!n.want.trace)this.jump(10);
            }
            else if(k==='KeyL')this.toggle('moonPanel');
            else if(k==='KeyH'){this.toggle(null);body.classList.toggle('hidden')}
            else if(k==='KeyP')this.a.still();
            else if(k==='KeyV')this.solar();
            else if(k==='Home')this.jump(0);
        });
    }
}
