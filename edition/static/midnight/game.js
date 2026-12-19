'use strict';
(()=>{
 const $=id=>document.getElementById(id)
 const read=(key,fallback)=>{try{return localStorage.getItem('midnight:'+key)??fallback}catch{return fallback}}
 const keep=(key,val)=>{try{localStorage.setItem('midnight:'+key,String(val))}catch{}}
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
 const framed=window.parent!==window
 const send=message=>{if(framed&&location.origin!=='null')parent.postMessage('midnight:'+message,location.origin)}
 const sound=midnightSound()
 let audio=(new URLSearchParams(location.search).get('sound')??read('sound','0'))==='1'
 let pixel=read('look','noir')==='pixel'
 let best=Math.max(0,Number(read('passDistance','0'))||0)
 let high=Math.max(0,Number(read('passHigh','0'))||0)
 let run,road,frame=0,last=0,mode='title',notice='',until=0,returnTo,loading=false
 let light=false,slowFrames=0
 const art={},sources=['pan','pan8','car','haunt','trees','cover','cover8']
 const source=id=>id==='cover'?'../art/midnight-run.webp':'img/'+id+'.webp'+(id.startsWith('pan')?'?v=2':'')
 function fetchArt(){
  return Promise.all(sources.map(id=>new Promise((resolve,reject)=>{
   if(art[id])return resolve()
   const image=new Image()
   image.onload=()=>{art[id]=image;resolve()}
   image.onerror=reject
   image.src=source(id)
  }))).then(()=>true,()=>false)
 }
 let ready=fetchArt()
 function label(id,str){
  const el=$(id)
  if(el.textContent!==String(str))el.textContent=str
 }
 function soundIcon(){
  $('sound').setAttribute('aria-label',audio?'Mute sound':'Turn on sound')
  $('sound').setAttribute('aria-pressed',String(audio))
  $('sound').querySelector('use').setAttribute('href',audio?'#soundOn':'#soundOff')
 }
 function soundChange(){
  audio=!audio;keep('sound',+audio);send('sound:'+Number(audio));soundIcon()
  sound.enable(audio)
 }
 function choose(retro){
  const changed=retro!==pixel
  pixel=retro;keep('look',pixel?'pixel':'noir')
  $('pixel').setAttribute('aria-pressed',String(pixel));$('noir').setAttribute('aria-pressed',String(!pixel))
  $('key').src=source(pixel?'cover8':'cover')
  $('toggleLook').setAttribute('aria-label','Switch to '+(pixel?'35mm Noir':'8-bit'))
  $('toggleLook').querySelector('use').setAttribute('href',pixel?'#pixels':'#film')
  $('switch').querySelector('b').textContent=pixel?'8-bit':'35mm Noir'
  if(changed&&run){resize();flash(pixel?'8-bit':'35mm Noir',.95)}
 }
 function resize(){
  if(!road||!run)return
  road.size(pixel,light);road.render(run);last=0
 }
 function layout(screen){
  mode=screen;document.body.dataset.screen=screen
  const title=screen==='title',driving=screen==='play',guide=screen==='guide'
  $('poster').hidden=!!run
  $('screen').hidden=!run
  $('start').hidden=!title
  $('leave').hidden=!title
  for(const id of ['stats','toggleLook','pause','hud'])$(id).hidden=!driving
  $('veil').hidden=driving||title
  $('break').hidden=guide;$('info').hidden=!guide
  document.querySelector('header').inert=!(driving||title)
  $('veil').scrollTop=0;steering.reset()
  if(!driving){cancelAnimationFrame(frame);frame=0}
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
 }
 function records(){
  if(!run||run.cruise)return
  best=Math.max(best,Math.floor(run.meters));keep('passDistance',best)
  high=Math.max(high,run.score);keep('passHigh',high)
 }
 function title(){
  records();sound.enable(false);run=null;layout('title')
  $('record').hidden=!high;label('record','Best '+high+' pts')
 }
 function leave(){
  if(framed){sound.destroy();send('exit')}
  else{sound.enable(false);location.assign('../#games')}
 }
 async function start(cruise=false,stage=1){
  if(loading)return
  loading=true
  const button=mode==='over'?$('again'):cruise?$('cruise'):$('go')
  button.disabled=true
  const old=button.innerHTML
  button.textContent='Starting…'
  sound.enable(audio);sound.pause(false)
  const ok=await ready
  loading=false;button.disabled=false;button.innerHTML=old
  if(!ok){ready=fetchArt();flashLoadError();return}
  if(mode!=='title'&&mode!=='over')return
  if(!road)road=midnightRoad($('screen'),art,reduced)
  run=new MidnightDrive(effect,Math.random,cruise,stage)
  $('loadError').hidden=true
  $('calm').hidden=!cruise;$('xpState').hidden=cruise
  $('remaining').hidden=cruise
  $('progress').hidden=cruise
  notice='';until=0;sector=-1
  layout('play');resize();effect('start');update();loop()
 }
 function flashLoadError(){$('loadError').hidden=false}
 function flash(text,seconds){notice=text;until=run.t+seconds}
 function effect(name,o){
  switch(name){
   case 'thunder':road.lightning();break
   case 'graze':case 'flare':
    sound.cue('hit')
    flash((run.chain>=2?'×'+run.chain+'  ':'')+'Banished  +'+o.points,.84)
    return
   case 'crash':
    sound.cue('hurt');flash('Hit  −'+(-o.delta)+' XP',1.05);return
   case 'charged':flash('Flare ready',1.14);break
   case 'rush':flash('Flare!',.71);break
  }
  sound.cue(name)
 }
 function instructions(){
  returnTo=mode;layout('guide');$('understand').focus({preventScroll:true})
 }
 function acknowledge(){
  layout(returnTo)
  $(returnTo==='title'?'how':'guide').focus({preventScroll:true})
 }
 function showSheet(done){
  if(!done)sound.pause(true)
  const meters=Math.floor(run.meters),newRecord=run.score>high
  if(done)records()
  layout(done?'over':'pause')
  const pass=run.cruise?'Cruise':'Pass '+run.stage
  label('eyebrow',pass+(done&&newRecord?' · New high score':''))
  label('sheetTitle',done?(run.won?'You made it':'Out of XP'):'Paused')
  $('summary').innerHTML='<span>Distance<b>'+meters+' m</b></span><span>Banished<b>'+run.hit+'</b></span><span>Lights<b>'+run.lights+'</b></span>'
  label('tally',run.score+' points  ·  Best chain ×'+run.longest)
  $('personalBest').hidden=run.cruise
  label('personalBest','Best  '+Math.max(best,meters)+' m  ·  '+Math.max(high,run.score)+' pts')
  $('again').innerHTML='<span>'+(done?(run.won?'Next pass':'Try again'):'Resume')+'</span><svg><use href="#arrow"/></svg>'
  $('again').focus({preventScroll:true})
 }
 function resume(){
  if(mode==='over')return start(false,run.stage+Number(run.won))
  if(mode!=='pause')return
  sound.pause(false);layout('play');last=0;loop()
 }
 let sector=-1
 const cells=Array.from($('charge').children)
 function update(){
  const metres=Math.floor(run.meters)
  label('xp',run.xp)
  const bar=$('fuel')
  if(bar.style.width!==run.xp+'%')bar.style.width=run.xp+'%'
  $('xpState').classList.toggle('low',run.xp<=30)
  label('meters',metres);label('score',run.score);label('kmh',Math.round(run.v*3.6))
  const here=metres%2400
  const zone=here<800?0:here<1248?1:2
  if(zone!==sector){
   label('sector',['Moonrise Ridge','Blackwater Bridge','Hollow Pines'][zone]);sector=zone
  }
  if(!run.cruise)$('route').style.transform='scaleX('+run.meters/run.length+')'
  const charged=run.charge===7,active=run.boost>0
  $('hud').classList.toggle('charged',charged)
  $('hud').classList.toggle('burning',active)
  if($('attack').getAttribute('aria-disabled')!==String(!charged))$('attack').setAttribute('aria-disabled',String(!charged))
  cells.forEach((bar,i)=>bar.classList.toggle('lit',i<(active?Math.ceil(run.boost*7/4):run.charge)))
  label('count',active?run.boost.toFixed(1)+' s':charged?'Ready':run.charge+' / 7')
  let caption=''
  if(run.t<until)caption=notice
  else if(run.stage===1&&run.t<1.78)caption='Drag or use ← → to steer'
  else if(run.stage===1&&run.t<3.7)caption='Follow the gold lights'
  else if(run.stage===1&&run.t>4.8&&run.t<7.6)caption='Skim past ghosts to strike'
  else if(!run.cruise&&run.length-run.meters<100)caption='Through the lanterns'
  $('caption').classList.toggle('hurt',caption.startsWith('Hit'))
  label('caption',caption)
 }
 function loop(now=0){
  if(mode!=='play')return
  const elapsed=last&&now?now-last:0
  if(!light&&elapsed>0){
   slowFrames=Math.max(0,slowFrames+(elapsed>32?1:-1))
   if(slowFrames>=12){light=true;road.size(pixel,true)}
  }
  const dt=Math.max(0,Math.min(.1,elapsed*.001))
  last=now
  run.tick(dt,steering.axis(dt))
  road.render(run);update()
  if(run.finished){showSheet(true);return}
  const next=run.objects.find(o=>o.kind==='ghost'&&!o.result)
  sound.tick({speed:run.v/46,steer:run.steer,rain:run.rain,danger:run.danger,
   side:next?Math.max(-1,Math.min(1,(next.x-run.x)*.44)):0,rush:run.boost>0,cruise:run.cruise})
  frame=requestAnimationFrame(loop)
 }
 function flare(){
  if(mode!=='play')return
  if(!run.flare()&&!run.boost)flash('Collect '+(7-run.charge)+' more '+(run.charge===6?'light':'lights'),.98)
 }
 const steering=midnightSteering($('game'),$('stick'),$('knob'),()=>mode==='play',flare)
 $('attack').onpointerdown=e=>{if(e.button===0){e.preventDefault();flare()}}
 $('attack').onclick=e=>{if(!e.detail)flare()}
 $('leave').onclick=leave;$('sound').onclick=soundChange
 $('noir').onclick=()=>choose(false);$('pixel').onclick=()=>choose(true)
 $('toggleLook').onclick=$('switch').onclick=()=>choose(!pixel)
 // Keep Space available for Flare after a mouse or touch on the HUD.
 for(const id of ['sound','toggleLook'])$(id).addEventListener('click',e=>{
  if(e.detail&&mode==='play')e.currentTarget.blur()
 })
 $('go').onclick=()=>start();$('cruise').onclick=()=>start(true);$('pause').onclick=()=>showSheet(false)
 $('how').onclick=$('guide').onclick=instructions;$('understand').onclick=acknowledge
 $('home').onclick=title;$('again').onclick=resume
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  const key=e.code
  if(key==='Escape'){
   e.preventDefault()
   if(mode==='guide')acknowledge()
   else if(mode==='play')showSheet(false)
   else if(mode==='pause')resume()
   else if(mode==='over')title()
   else leave()
   return
  }
  if(mode==='guide')return
  if(key==='KeyV')choose(!pixel)
  if(key==='KeyM')soundChange()
  if(mode==='play'){
   if(key==='KeyP')showSheet(false)
  }else if(mode==='pause'&&key==='KeyP')resume()
  else if(mode==='title'&&['Enter','Space'].includes(key)&&!e.target.closest('button')){e.preventDefault();start()}
 })
 let pending
 const fit=()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(resize)}
 window.addEventListener('resize',fit)
 if(window.visualViewport)visualViewport.addEventListener('resize',fit)
 const suspend=()=>{if(mode==='play')showSheet(false)}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
 window.addEventListener('blur',suspend)
 window.addEventListener('pagehide',e=>{suspend();if(!e.persisted)sound.destroy()})
 choose(pixel);soundIcon();title()
})()
