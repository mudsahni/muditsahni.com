'use strict';
const television=(()=>{
 const by=id=>document.getElementById(id);
 const tv=by('tv'),movie=by('movie'),scope=by('scope'),g=scope.getContext('2d'),screen=by('screen');
 const dial=by('dial'),vol=by('volume'),power=by('power'),soundBtn=by('tvSound'),play=by('tvPlay');
 const programs=[
  {id:'last-light-tv',name:'Last Light',film:'Last-Light',info:'A paper history of Earth · 45 sec'},
  {id:'event-horizon',name:'Event Horizon',film:'Horizon',info:'A study of light around a black hole'},
  {id:'atomic-time',name:'Atomic Time',draw:clockFace,info:'Local time in New Delhi'},
  {id:'midnight-fm',name:'Midnight FM',draw:record,info:'An original nocturne for synthesizer'}
 ];
 const homeChannel=programs.findIndex(program=>program.film==='Horizon');
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
 let request=0,ch=homeChannel,tick=0,anim,last=0,paused=false,muted=true,audio=null,bus=null,timer,step=0,quiet=false;
 let grain=by('static'),noise=grain.getContext('2d');
 const picture=noise.createImageData(200,130);
 for(let i=0;i<picture.data.length;i+=4){
   let n=Math.random()*255;picture.data[i]=picture.data[i+1]=picture.data[i+2]=n;picture.data[i+3]=255
 }
 noise.putImageData(picture,0,0);
 // Dispose just this channel’s mixer. Scheduled tones must never reappear
 // after a rapid mute, channel change or close/reopen.
 function silence(){
  clearTimeout(timer);
  audio?.removeEventListener('statechange',bar);
  if(bus){
   const previous=bus;bus=null;
   previous.gain.setTargetAtTime(0,audio.currentTime,.004);
   setTimeout(()=>previous.disconnect(),45)
  }
 }
 function audioStart(){
  if(programs[ch].film==='Last-Light'||muted||paused||document.hidden)return;
  try{
   audio=window.empAudio.context();
   bus=audio.createGain();bus.gain.value=.52;bus.connect(audio.destination);
   bar()
  }catch{silence();muted=true}
 }
 function note(m,dur,level,delay=0,type='sine'){
  if(!audio||muted||paused)return;
  let a=audio.createOscillator(),v=audio.createGain(),when=audio.currentTime+delay;
  a.type=type;a.frequency.value=440*2**((m-69)/12);
  v.gain.setValueAtTime(.00001,when);v.gain.exponentialRampToValueAtTime(level,when+Math.min(dur*.22,.09));v.gain.exponentialRampToValueAtTime(.00001,when+dur);
  a.connect(v).connect(bus);a.start(when);a.stop(when+dur+.015)
 }
 function bar(){
  if(!tv.open||!bus||muted||paused||document.hidden)return;
  // A suspended WebKit context has a stationary clock. Do not stack
  // delayed voices while waiting for the user's next gesture.
  if(audio.state!=='running'){audio.addEventListener('statechange',bar,{once:true});return}
  if(programs[ch].draw===record){
   let chords=[[48,55,62,63,67],[44,51,55,60,63],[41,48,55,56,60],[43,50,55,59,65],[48,55,60,63,67],[46,53,56,62,65],[44,51,55,60,67],[43,50,55,59,62]];
   let chord=chords[Math.floor(step/12)%8],beat=step%12;
   if(!beat){note(chord[0]-12,3.2,.26);chord.slice(1).forEach((m,i)=>note(m,3.8,.072,.052*i,'triangle'))}
   if([0,3,5,7,10].includes(beat)){let m=chord[[4,1,2,4,3][[0,3,5,7,10].indexOf(beat)]]+12;note(m,1.34,.088);note(m+12,.55,.023,.023);note(m,1.5,.033,.42)}
   step++;timer=setTimeout(bar,232)
  }else if(programs[ch].film==='Horizon'){note(33,6.5,.22);note(40,5.4,.09);note(57,4.8,.044,.42);timer=setTimeout(bar,3100)}
  else if(programs[ch].draw===clockFace){note(82,.055,.064);timer=setTimeout(bar,1000)}
 }
 function controls(){
  silence();audioStart();
  movie.muted=muted;
  soundBtn.textContent=muted?'Sound off':'Sound on';
  soundBtn.setAttribute('aria-pressed',String(!muted));
  vol.title=vol.ariaLabel=muted?'Turn on sound':'Mute sound';
  vol.classList.toggle('on',!muted);
  play.textContent=paused?'Play':'Pause';
  screen.classList.toggle('paused',paused)
 }
 function stop(){
  request++;cancelAnimationFrame(anim);silence();
  movie.pause();movie.removeAttribute('src');movie.load()
 }
 function setPause(value){
  const token=++request;
  paused=value;controls();
  cancelAnimationFrame(anim);
  if(programs[ch].film){
   if(paused)movie.pause();
   else movie.play().catch(()=>{
    // A pending play() is also rejected by a later channel switch.
    if(token===request&&tv.open&&movie.paused){paused=true;controls()}
   })
  }else if(!paused){
   last=performance.now();anim=requestAnimationFrame(draw)
  }
 }
 window.empAudio?.subscribe(on=>{
  if(!tv.open)return;
  muted=!on;controls()
 });
 function toggleSound(){window.empAudio.set(muted)}
 function station(id){
  const channel=programs.findIndex(program=>program.id===id);
  return channel<0?homeChannel:channel
 }
 function tune(n,manual=false){
  stop();ch=(n+programs.length)%programs.length;tick=step=0;last=performance.now();
  const program=programs[ch];
  dial.style.setProperty('--rotation',(ch*90-135)+'deg');
  dial.title=dial.ariaLabel='Channel '+(ch+1)+'. Tune to '+programs[(ch+1)%programs.length].name;
  by('station').textContent='CH 0'+(ch+1);
  by('program').textContent=program.name;by('programInfo').textContent=program.info;
  [...by('stations').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(ch===i)));
  if(!quiet)grain.animate([{opacity:.85,transform:'scale(1.35)'},{opacity:.46,transform:'scale(1.1) translateY(2%)'},{opacity:0}],{duration:240});
  movie.hidden=!program.film;scope.hidden=!!program.film;
  if(program.film){
    movie.poster='/art/'+program.film+'.webp';movie.src='/films/'+program.film+'.mp4';movie.loop=true;
  }else{
    program.draw()
  }
  // A deep link cannot automatically start an audible track on iOS.
  const needsGesture=!manual&&!muted&&!window.empAudio?.active&&!navigator.userActivation?.hasBeenActive;
  setPause(quiet||needsGesture||document.hidden);
  tv.dispatchEvent(new CustomEvent('emp:channel',{detail:{id:program.id,film:program.film,name:program.name}}));
  if(manual)window.onStationChange?.(program.id)
 }
 function clockFace(){
   g.fillStyle='#041b17';g.fillRect(0,0,900,592);
   for(let x=0;x<900;x+=37){g.fillStyle='#0b382c';g.fillRect(x,0,1,592);g.fillRect(0,x,900,1)}
   g.save();g.translate(450,238);g.shadowColor='#32ffad';g.shadowBlur=13;
   g.fillStyle='#9ffff0';g.strokeStyle='#44e2a1';g.lineWidth=2.4;
   for(let j=0;j<3;j++){
    g.save();g.rotate(j*Math.PI/3+tick*.087);g.beginPath();g.ellipse(0,0,203,67,0,0,Math.PI*2);g.stroke();
    let phase=2*tick+j*1.731;
    for(let n=0;n<14;n++){g.globalAlpha=1-n/14;g.beginPath();g.arc(Math.cos(phase-n*.03)*203,Math.sin(phase-n*.03)*67,8-n*.48,0,Math.PI*2);g.fill()}
    g.restore()
   }
   g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.fill();g.textAlign='center';g.font='72px Mono,monospace';g.fillText(clock.format(new Date()),0,260);
   g.font='22px Mono,monospace';g.fillText('N E W   D E L H I    /    I S T',0,305);g.restore();
 }
 function record(){
   const grad=g.createLinearGradient(0,0,860,600);grad.addColorStop(0,'#e25326');grad.addColorStop(1,'#651615');g.fillStyle=grad;g.fillRect(0,0,900,592);
   g.save();g.translate(411,296);g.shadowColor='#270912';g.shadowBlur=19;g.shadowOffsetY=14;
   function disc(r,c){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()}
   disc(267,'#120f10');g.shadowBlur=0;g.shadowOffsetY=0;
   const vinyl=g.createConicGradient(.38+.06*Math.sin(tick*3.5),0,0);
   for(const [i,c] of [[0,'#121316'],[.12,'#17181d'],[.19,'#6f7276'],[.25,'#141315'],[.42,'#040607'],[.58,'#17191b'],[.69,'#767575'],[.76,'#111112'],[1,'#121316']])vinyl.addColorStop(i,c);
   disc(262,vinyl);
   for(let j=98;j<258;j+=1.65){g.strokeStyle='rgba(0,0,0,'+(.29+Math.sin(j*.2)*.16)+')';g.lineWidth=.92;g.beginPath();g.arc(0,0,j,0,Math.PI*2);g.stroke()}
   g.rotate(tick*3.49);disc(92,'#e34e23');disc(83,'#fcc764');disc(81,'#e34e23');disc(14,'#d33821');disc(7,'#191919');
   g.fillStyle='#171313';g.textAlign='center';g.font='700 32px DM,sans-serif';g.fillText('EMP',0,-31);g.font='16px Mono,monospace';g.fillText('NOCTURNE',0,42);g.restore();
   g.save();g.translate(735,107);g.shadowBlur=15;g.shadowColor='#151515';disc(46,'#181a1d');disc(36,'#ac9e81');disc(29,'#413b32');
   for(let i=0;i<3;i++){
    g.strokeStyle=['#120d09','#a9a697','#fff1da'][i];g.lineWidth=[22,16,5][i];g.beginPath();g.moveTo(-3*i,0);g.lineTo(-65-i*3,235);g.lineTo(-139-i*3,308);g.stroke()
   }
   g.translate(-148,316);g.rotate(.73);g.fillStyle='#181818';g.fillRect(-21,-46,42,92);g.fillStyle='#c5b47a';g.fillRect(-17,-32,34,59);g.restore()
 }
 function draw(now){
  if(paused||!tv.open||!programs[ch].draw)return;
  if(now-last>=32){
    tick+=Math.min(.1,(now-last)*.001);
    last=now;programs[ch].draw()
  }
  anim=requestAnimationFrame(draw)
 }
 dial.onclick=()=>tune(ch+1,true);vol.onclick=soundBtn.onclick=toggleSound;
 power.onclick=()=>dismiss();
 movie.onclick=scope.onclick=play.onclick=()=>setPause(!paused);
 programs.forEach(({name},i)=>{
  const btn=document.createElement('button');btn.textContent=name;btn.onclick=()=>tune(i,true);by('stations').append(btn)
 });
 tv.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();tune(ch+(e.key==='ArrowRight'?1:-1),true)}
  if(!e.repeat&&(e.key==='m'||e.key==='M'))toggleSound()
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&tv.open)setPause(true)});
 return {
  launch(r,id){muted=!window.empAudio?.enabled;quiet=r;tune(station(id))},
  tune(id){const next=station(id);if(next!==ch&&tv.open)tune(next)},
  play(on){if(tv.open&&paused===on)setPause(!on)},
  destroy:stop
 }
})();
