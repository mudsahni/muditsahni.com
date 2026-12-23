'use strict';
const get=id=>document.getElementById(id);
const quiet=matchMedia('(prefers-reduced-motion:reduce)');
const canonical=document.querySelector('[rel=canonical]').href;
let shareLink=canonical;
// A shared experiment still opens on the same title page. The screening
// stays available and the live camera carries the visitor's alignment.
const lead=document.querySelector('.lead'),initialLead=lead.textContent;
async function receive(){
    let fragment='';
    if(location.hash.startsWith('#sky=')){
        try{
            const {readSky}=await import('../js/alignment.js');
            if(readSky(location.hash))fragment=location.hash;
        }catch{}
    }
    shareLink=canonical+fragment;
    lead.textContent=fragment?'An eclipse shared with you. See it in the sky over Delhi and on the stone below.':initialLead;
    for(const link of document.querySelectorAll('.enter'))link.href='./courtyard.html'+fragment;
}
addEventListener('hashchange',receive);
receive();
let lastStatus=0;
function say(t){
    clearTimeout(lastStatus);
    get('status').textContent=t;
    lastStatus=setTimeout(()=>get('status').textContent='',3200);
}
get('share').onclick=async()=>{
    if(navigator.share&&matchMedia('(pointer: coarse)').matches){
        try{return await navigator.share({title:document.title,url:shareLink})}
        catch(e){if(e.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(shareLink);say('Link copied')}
    catch{get('link').value=shareLink;get('copy').showModal();get('link').select()}
};
for(const b of document.querySelectorAll('dialog .close'))b.onclick=()=>b.closest('dialog').close();
for(const id of ['info','copy']){
    const d=get(id);
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
}
get('aboutOpen').onclick=()=>{
    get('paper').src='./screen/08.webp';
    get('info').showModal();get('info').querySelector('section').scrollTop=0;
};

// Five actual observations from one lens straddle second contact.
// Only fetch the additional exposures when a visitor reaches for the Sun.
const disc=get('sun'),sky=get('sky');
const plates=[sky.querySelector('img')];
let arrival,requested=0,position=0,raf=0;
function prepare(){
    if(arrival)return arrival;
    arrival=Promise.all([1,2,3,4].map(i=>{
        const f=document.createElement('img');
        f.alt='';f.src='./screen/sun'+i+'.webp';
        plates[i]=f;
        sky.insertBefore(f,disc);
        return f.decode();
    })).catch(()=>{
        for(const f of plates.splice(1))f.remove();
        arrival=null;
    });
    return arrival;
}
disc.addEventListener('pointerenter',prepare);
disc.addEventListener('focus',prepare);
disc.onclick=async()=>{
    requested=4-requested;
    disc.setAttribute('aria-pressed',requested>0);
    await prepare();
    if(!arrival){say('Unable to load the corona. Tap again to retry.');requested=0;disc.setAttribute('aria-pressed','false');return}
    cancelAnimationFrame(raf);
    const from=position,begin=performance.now(),end=requested;
    const length=quiet.matches?0:Math.abs(end-from)*(end?840:590);
    function update(now){
        const p=length?Math.min(1,Math.max(0,(now-begin)/length)):1;
        position=from+(end-from)*(.5-.5*Math.cos(Math.PI*p));
        for(let i=1;i<=4;i++)plates[i].style.opacity=Math.min(1,Math.max(0,position-i+1));
        if(p<1)raf=requestAnimationFrame(update);
    }
    raf=requestAnimationFrame(update);
};

const lab=get('photos'),frame=get('frame'),photo=get('print');
let listing=[],index=0,sequence=0;
async function move(step){
    if(!listing.length||!lab.open)return;
    rest();
    const ticket=++sequence;
    index=(index+step+listing.length)%listing.length;
    const ref=listing[index],url='./screen/'+ref.key+'.webp';
    const next=new Image();
    next.src=url;
    try{await next.decode()}catch{if(ticket===sequence)get('caption').textContent='Unable to load this photograph';return}
    if(ticket!==sequence||!lab.open)return;
    rest();photo.src=url;photo.alt=ref.alt;photo.dataset.key=ref.key;
    get('caption').textContent=ref.title;
    get('number').textContent=String(index+1).padStart(2,'0')+'   /   '+listing.length;
    if(!quiet.matches)photo.animate([{opacity:.26},{opacity:1}],{duration:340,easing:'ease-out'});
    if(!navigator.connection?.saveData){
        const ahead=new Image();
        ahead.src='./screen/'+listing[(index+(step<0?-1:1)+listing.length)%listing.length].key+'.webp';
    }
}
get('photosOpen').onclick=async()=>{
    lab.showModal();
    if(!listing.length){
        try{
            const r=await fetch('./screen/plates.json');
            if(!r.ok)throw Error('Missing index');
            listing=await r.json();
        }catch{lab.close();say('Unable to open photographs. Please retry.');return}
    }
    move(0);
};
// On a fast swipe followed by a tap, a touchend may arrive without a
// click. Activate a stationary touch on release and cancel its emulated
// click. Leave keyboard, assistive technology and mouse clicks native.
function printCommand(button,invoke){
    let contact;
    button.onclick=invoke;
    button.addEventListener('touchstart',e=>{
        contact=e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    button.addEventListener('touchcancel',()=>{contact=null});
    button.addEventListener('touchend',e=>{
        const from=contact,to=e.changedTouches[0];
        contact=null;
        if(!from||!to||from.identifier!==to.identifier||!e.cancelable)return;
        e.preventDefault();
        if(Math.hypot(from.clientX-to.clientX,from.clientY-to.clientY)<13)invoke();
    },{passive:false});
}
printCommand(get('prev'),()=>move(-1));
printCommand(get('next'),()=>move(1));
printCommand(lab.querySelector('.close'),()=>lab.close());
// A viewer can inspect the original 3840 × 2160 print. Nothing from the
// detail folder loads on the title page or while browsing the smaller set.
const glass=get('enlarge'),fingers=new Map();
let zoom=1,panX=0,panY=0,grip=null,detail=null,failedKey=null;
function sharpen(){
    const key=photo.dataset.key,ticket=sequence;
    if(!key||key===failedKey||detail||photo.naturalWidth===3840)return;
    const still=new Image();
    detail=still;
    still.src='./screen/detail/'+key+'.webp';
    still.decode().then(()=>{
        if(detail===still&&lab.open&&zoom>1&&ticket===sequence&&key===photo.dataset.key)
            photo.src=still.src;
    }).catch(()=>{
        // Stay on the preview during an outage. A fresh zoom can retry.
        if(detail===still&&zoom>1)failedKey=key;
    }).finally(()=>{if(detail===still)detail=null});
}
function fit(){
    const r=frame.getBoundingClientRect();
    const w=Math.min(r.width,r.height*16/9),h=w*9/16;
    const fill=Math.max(2.14,r.width/w,r.height/h);
    const max=Math.min(14,Math.max(fill*1.52,3840/(w*Math.min(devicePixelRatio||1,2))));
    return {w,h,fill,max,r};
}
function adjust(view,k,x,y,glide=false){
    const bound=(a,b)=>Math.min(Math.max(a,-b),b);
    zoom=Math.max(1,Math.min(k,view.max));
    if(zoom<1.013)zoom=1;
    panX=bound(x,Math.max(0,(zoom*view.w-view.r.width)/2));
    panY=bound(y,Math.max(0,(zoom*view.h-view.r.height)/2));
    frame.classList.toggle('glide',glide&&!quiet.matches);
    frame.classList.toggle('inspecting',zoom>1);
    photo.style.transform=zoom===1?'none':'translate3d('+panX+'px,'+panY+'px,0) scale('+zoom+')';
    glass.setAttribute('aria-pressed',String(zoom>1));
    glass.title=zoom>1?'Fit photograph':'Enlarge photograph';
    if(zoom>1)sharpen();else failedKey=null;
}
function rest(){
    fingers.clear();grip=detail=null;
    if(lab.open)adjust(fit(),1,0,0);
}
function toggleGlass(x=0,y=0){
    if(!photo.dataset.key)return;
    const view=fit(),k=zoom>1?1:view.fill;
    adjust(view,k,-x*k,-y*k,true);
}
printCommand(glass,()=>toggleGlass());
lab.addEventListener('cancel',e=>{
    if(zoom>1){e.preventDefault();toggleGlass()}
});
lab.addEventListener('close',()=>{
    sequence++;rest();photo.removeAttribute('src');delete photo.dataset.key;
});
function gripAt(view){
    const [a,b=a]=fingers.values();
    return {x:(a.x+b.x-view.r.width)/2-view.r.x,y:(a.y+b.y-view.r.height)/2-view.r.y,
        span:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),zoom,panX,panY};
}
function reframe(view,from,at,k){
    k=Math.max(1,Math.min(k,view.max));
    const ratio=k/from.zoom;
    adjust(view,k,at.x-ratio*(from.x-from.panX),at.y-ratio*(from.y-from.panY));
}
frame.onpointerdown=e=>{
    if(e.button!==0||!photo.dataset.key||fingers.size>1)return;
    frame.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    grip=gripAt(fit());
    grip.multi=fingers.size>1;
};
frame.onpointermove=e=>{
    if(!grip||!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===1&&grip.zoom===1)return;
    const view=fit(),at=gripAt(view);
    reframe(view,grip,at,grip.zoom*at.span/grip.span);
};
function release(e){
    if(!grip||!fingers.delete(e.pointerId))return;
    const view=fit();
    if(fingers.size){
        grip=gripAt(view);grip.multi=true;return;
    }
    const start=grip;grip=null;
    if(e.type!=='pointerup'||start.multi)return;
    const x=e.clientX-view.r.x-view.r.width/2,y=e.clientY-view.r.y-view.r.height/2;
    const dx=x-start.x,dy=y-start.y;
    if(Math.hypot(dx,dy)<9)toggleGlass(x,y);
    else if(zoom===1&&Math.abs(dx)>Math.max(33,Math.abs(dy)*1.2))move(dx>0?-1:1);
}
frame.onpointercancel=frame.onpointerup=frame.onlostpointercapture=release;
frame.addEventListener('wheel',e=>{
    if(!photo.dataset.key)return;
    e.preventDefault();
    const view=fit(),x=e.clientX-view.r.x-view.r.width/2,y=e.clientY-view.r.y-view.r.height/2;
    const delta=e.deltaY*(e.deltaMode===0?1:e.deltaMode===1?16:220);
    reframe(view,{x,y,zoom,panX,panY},{x,y},zoom*Math.exp(-delta*(e.ctrlKey ? .011 : .003)));
},{passive:false});
lab.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!photo.dataset.key)return;
    const key=e.key;
    if(key==='+'||key==='-'||key==='='||key==='0'){
        e.preventDefault();
        reframe(fit(),{x:0,y:0,zoom,panX,panY},{x:0,y:0},key==='0'?1:zoom*(key==='-' ? .73 : 1.37));return;
    }
    const shift={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[key];
    if(!shift)return;
    e.preventDefault();
    const [x,y]=shift;
    if(zoom>1)adjust(fit(),zoom,panX+117*x,panY+117*y);
    else if(x)move(-x);
});
addEventListener('resize',()=>{if(lab.open)rest()});
const movie=get('film'),cinema=get('cinema'),theatre=movie.parentElement;
const finish=theatre.querySelector('.finish'),failure=theatre.querySelector('.failure');
let timer;
function wake(){
    clearTimeout(timer);
    theatre.classList.remove('quiet');
    if(cinema.open&&!movie.paused)timer=setTimeout(()=>{
        if(!movie.paused)theatre.classList.add('quiet');
    },2450);
}
let projector=null,delayed;
const waiting=theatre.querySelector('.waiting'),gesture=theatre.querySelector('.gesture');
function feedback(state){
    clearTimeout(delayed);
    gesture.hidden=state!=='gesture';
    failure.hidden=state!=='failed';
    waiting.hidden=true;
    if(state==='copy')definition.hidden=true;
    if(state==='waiting'||state==='copy'){
        delayed=setTimeout(()=>{
            if(!cinema.open||!finish.hidden)return;
            waiting.querySelector('span').textContent=state==='copy'?'Loading the 720p copy':'Loading film';
            waiting.hidden=false;
        },550);
    }
}
const definition=get('definition'),notice=get('qualityNotice');
let clearNotice;
function select(high,at=0,hold=false){
    clearTimeout(clearNotice);notice.textContent='';
    projector?.close();
    movie.preload=hold?'auto':'metadata';
    movie.focus({preventScroll:true});
    wake();
    if(!finish.hidden){at=0;hold=false;finish.hidden=true;movie.controls=true}
    definition.hidden=!Projection.canProject4k(movie);
    get('uhd').setAttribute('aria-pressed',String(high));
    get('hd').setAttribute('aria-pressed',String(!high));
    projector=new Projection(movie,get('watch').href,feedback,{
        high,at:Math.min(at,83.980),hold,
        lower(t,paused){
            if(!cinema.open)return;
            select(false,t,paused);
            notice.textContent='4K unavailable. Returned to HD.';
            clearNotice=setTimeout(()=>notice.textContent='',4200);
        }
    });
    projector.start();
}
function switchTo(high){
    if(!projector||projector.high===high)return;
    select(high,movie.currentTime,movie.paused&&!movie.ended);
}
get('uhd').onclick=()=>switchTo(true);
get('hd').onclick=()=>switchTo(false);
function openMovie(at=0,hold=false){
    cinema.showModal();
    finish.hidden=true;movie.controls=true;
    movie.focus({preventScroll:true});
    if(!projector)select(false,at,hold);else projector.play();
}
gesture.onclick=()=>{feedback('waiting');projector?.play()};
get('watch').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||typeof cinema.showModal!=='function')return;
    e.preventDefault();openMovie();
};
get('replay').onclick=()=>{finish.hidden=true;movie.controls=true;movie.currentTime=0;projector?.play()};
movie.onplaying=()=>{feedback('ok');finish.hidden=true;movie.controls=true;wake()};
movie.onwaiting=()=>{if(!movie.paused&&gesture.hidden&&failure.hidden)feedback('waiting')};
movie.onseeked=()=>{if(movie.readyState>=2&&gesture.hidden)feedback('ok')};
movie.onended=()=>{
    feedback('ok');wake();movie.controls=false;finish.hidden=false;
    finish.querySelector('a').focus({preventScroll:true});
};
movie.onpause=wake;
// The link follows the paused frame. The free camera opens at that
// picture's simulated time. Store the playhead in this history entry,
// so Back also works when the browser has evicted the film from memory.
const stepIn=get('stepIn');
function bookmark(){
    const stopped=cinema.open&&!projector?.priming&&movie.paused&&!movie.ended&&!movie.seeking&&movie.readyState>=2
        &&finish.hidden&&failure.hidden&&gesture.hidden;
    get('filmTitle').hidden=stopped;
    stepIn.hidden=!stopped;
    if(stopped){
        const frame=Math.min(2015,Math.max(0,Math.floor(movie.currentTime*24+1e-5)));
        stepIn.dataset.frame=String(frame);
        stepIn.href='./courtyard.html?frame='+frame;
    }
}
for(const ev of ['playing','play','pause','loadeddata','canplay','seeked','seeking','emptied','ended','error'])
    movie.addEventListener(ev,bookmark);
stepIn.onclick=e=>{
    if(e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||!stepIn.dataset.frame)return;
    history.replaceState(history.state,'','#film='+stepIn.dataset.frame);
    // Keep the undisturbed film image in view while the renderer warms.
    // The same tab consumes and deletes this one local poster immediately.
    try{
        const c=document.createElement('canvas');
        c.width=Math.min(1920,movie.videoWidth);c.height=Math.round(c.width*9/16);
        const ctx=c.getContext('2d',{alpha:false});
        ctx.drawImage(movie,0,0,c.width,c.height);
        sessionStorage.setItem('umbra:frame',JSON.stringify({frame:stepIn.dataset.frame,at:Date.now(),image:c.toDataURL('image/jpeg',.94)}));
    }catch{ /* Private browsers may decline storage or decoded video access. */ }
};
for(const type of ['pointermove','pointerdown','keydown','focusin'])cinema.addEventListener(type,wake);
cinema.addEventListener('close',()=>{
    clearTimeout(timer);
    projector?.close();projector=null;feedback('ok');
    finish.hidden=failure.hidden=true;theatre.classList.remove('quiet');
    if(/^#film(?:=\d{1,4})?$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
});
if(location.hash==='#film')openMovie();
else if(/^#film=\d{1,4}$/.test(location.hash)){
    const frame=Number(location.hash.slice(6));
    if(frame<2016)openMovie((frame+.5)/24,true);
}
if(location.hash==='#photographs')get('photosOpen').click();
