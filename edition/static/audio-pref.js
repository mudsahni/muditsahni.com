'use strict';
// Sound is opt-in, including on replay. A blocked storage API still leaves
// controls functional for the life of this document.
window.empAudio=(()=>{
 const key='empSound',listeners=new Set();
 let enabled=false,audio;
 try{enabled=localStorage.getItem(key)==='on'}catch{}
 function update(on){
  enabled=on;
  for(const listener of listeners)listener(on)
 }
 window.addEventListener('storage',e=>{
  if(e.key===key||e.key===null)update(e.newValue==='on')
 });
 return {
  get enabled(){return enabled},
  get active(){return enabled&&audio?.state==='running'?audio:null},
  set(on){
   try{localStorage.setItem(key,on?'on':'off')}catch{}
   update(!!on)
  },
  subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
  // Reuse one hardware context across games and TV. Each module disconnects
  // its own mixer on exit. Only start/resume from an active audio action.
  context(){
   if(!enabled)return null;
   if(!audio||audio.state==='closed')audio=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state!=='running')audio.resume().catch(()=>{});
   return audio
  }
 }
})();
