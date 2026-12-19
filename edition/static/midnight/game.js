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
 let best=Math.max(0,Number(read('best','0'))||0)
 let run,road,frame=0,last=0,mode='title',notice='',until=0,returnTo,loading=false
 let swipe=null,light=false,slowFrames=0
 const art={},sources=['pan','pan8','car','car8','haunt','haunt8','trees','cover','cover8','back','back8']
 const source=id=>id==='cover'?'../art/midnight-run.webp':'img/'+id+'.webp'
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
  $('veil').scrollTop=0;swipe=null
  if(!driving){cancelAnimationFrame(frame);frame=0}
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
 }
 function title(){
  if(run){best=Math.max(best,Math.floor(run.meters));keep('best',best)}
  sound.enable(false);run=null;layout('title')
  $('record').hidden=!best;label('record','Best '+best+' m')
 }
 function leave(){
  if(framed)sound.destroy()
  else sound.enable(false)
  if(framed)send('exit')
  else location.assign('../#games')
 }
 async function start(){
  if(loading)return
  loading=true
  const button=mode==='over'?$('again'):$('go')
  button.disabled=true
  const old=button.innerHTML
  button.textContent='Starting…'
  sound.enable(audio);sound.pause(false)
  const ok=await ready
  loading=false;button.disabled=false;button.innerHTML=old
  if(!ok){ready=fetchArt();button.textContent='Retry loading';return}
  if(mode!=='title'&&mode!=='over')return
  if(!road)road=midnightRoad($('screen'),art,reduced)
  run=new MidnightDrive(effect)
  notice='';until=0
  layout('play');resize();effect('start');update();loop()
 }
 function flash(text,seconds){notice=text;until=run.t+seconds}
 function effect(name){
  sound.cue(name)
  if(name==='thunder')road.lightning()
  if(name==='milestone')flash((run.nextMile-500)+' metres',1.35)
  if(name==='miss')flash(!run.adjacent?'Get one lane beside it':'Too early',.77)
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
  const meters=Math.floor(run.meters),newRecord=meters>best
  if(newRecord){best=meters;keep('best',best)}
  layout(done?'over':'pause')
  label('eyebrow',done?(newRecord?'New distance record':'Out of XP'):'Midnight Run')
  label('sheetTitle',done?'End of the road':'Paused')
  $('summary').innerHTML='<span>Distance<b>'+meters+' m</b></span><span>Banished<b>'+run.hit+'</b></span><span>Best chain<b>×'+run.longest+'</b></span>'
  $('again').innerHTML='<span>'+(done?'Drive again':'Resume')+'</span><svg><use href="#arrow"/></svg>'
  $('again').focus({preventScroll:true})
 }
 function resume(){
  if(mode==='over')return start()
  if(mode!=='pause')return
  sound.pause(false);layout('play');last=0;loop()
 }
 function guideCue(){
  if(run.cut||run.swing?.locked)return ''
  if(run.ready)return 'Strike now'
  if(run.swing)return ''
  const e=run.enemy
  if(e.lane===run.lane)return run.lane===0?'← Change lanes →':run.lane<0?'Move right →':'← Move left'
  if(Math.abs(e.lane-run.lane)===2)return run.lane<0?'Move right →':'← Move left'
  if(run.count<=3)return e.eta>.9?'Hold this lane':'Get ready'
  return e.eta<1?'Get ready':''
 }
 function update(){
  label('xp',run.xp)
  const bar=document.querySelector('#tank span')
  if(bar.style.width!==run.xp+'%')bar.style.width=run.xp+'%'
  $('xpState').classList.toggle('low',run.xp<=30)
  label('hits',run.hit);label('meters',Math.floor(run.meters))
  label('kmh',Math.floor(run.v*3.6))
  label('combo',run.chain>=2?'×'+run.chain+' chain':'')
  const cut=run.cut,bad=cut?.type==='haunt'
  $('hud').classList.toggle('hot',run.ready)
  $('hud').classList.toggle('cutting',!!cut)
  label('cue',guideCue());label('caption',run.t<until&&!cut&&!run.ready?notice:'')
  $('result').classList.toggle('bad',bad)
  label('result',!cut?'':bad?(cut.collision?'Collision':'Back seat')+'  −'+(-cut.delta)+' XP':'Banished'+(cut.delta?'  +'+cut.delta+' XP':run.chain>1?'  ×'+run.chain:''))
 }
 function loop(now=0){
  if(mode!=='play')return
  // Keep input timing on the game clock and reduce fill rate after sustained
  // frame drops. Never adjust the strike window or the ghost's lane.
  const elapsed=last&&now?now-last:0
  if(!light&&elapsed>0){
   slowFrames=Math.max(0,slowFrames+(elapsed>32?1:-1))
   if(slowFrames>=12){light=true;road.size(pixel,true)}
  }
  const dt=Math.min(.115,elapsed*.001)
  last=now
  run.tick(dt)
  road.render(run);update()
  if(run.finished){showSheet(true);return}
  sound.tick({speed:run.v/48,steer:run.steer,rain:run.rain,danger:run.danger})
  frame=requestAnimationFrame(loop)
 }
 function operate(id){
  if(mode!=='play')return
  if(id==='attack')run.strike()
  else run.move(id==='goLeft'?-1:1)
 }
 for(const id of ['goLeft','goRight','attack']){
  const b=$(id)
  b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();operate(id);b.setPointerCapture(e.pointerId);b.classList.add('held')}
  b.onlostpointercapture=()=>b.classList.remove('held')
  b.onclick=e=>{if(e.detail===0)operate(id)}
 }
 $('game').addEventListener('pointerdown',e=>{
  if(mode==='play'&&!e.target.closest('button'))swipe=[e.clientX,e.clientY,e.pointerId]
 })
 window.addEventListener('pointerup',e=>{
  if(!swipe||e.pointerId!==swipe[2])return
  const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1]
  if(Math.abs(dx)>Math.max(26,Math.abs(dy)*1.2))operate(dx<0?'goLeft':'goRight')
  swipe=null
 })
 window.addEventListener('pointercancel',()=>{swipe=null})
 $('leave').onclick=leave;$('sound').onclick=soundChange
 $('noir').onclick=()=>choose(false);$('pixel').onclick=()=>choose(true)
 $('toggleLook').onclick=$('switch').onclick=()=>choose(!pixel)
 $('go').onclick=start;$('pause').onclick=()=>showSheet(false)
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
   const op={KeyA:'goLeft',ArrowLeft:'goLeft',KeyD:'goRight',ArrowRight:'goRight',Space:'attack'}[key]
   if(op){e.preventDefault();operate(op)}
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
