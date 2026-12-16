'use strict';
// Expand the same receiver so playback, seek position and sound are undisturbed.
(()=>{
 const tv=document.querySelector('#tv'),deck=tv.querySelector('.broadcast'),movie=tv.querySelector('#movie');
 const by=id=>tv.querySelector('#'+id);
 const path=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
 const linkIcon=path('M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7L12 5M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7L12 19');
 const expand=path('M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5');
 const shrink=path('M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5');
 tv.querySelector('.exit').autofocus=true;
 tv.querySelector('.exit').insertAdjacentHTML('beforebegin','<button id="tvCopy" aria-label="Copy channel link" title="Copy channel link">'+linkIcon+'<span>Copy link</span></button><span class="sr" id="tvNotice" role="status"></span>');
 tv.querySelector('.tvcontrols').insertAdjacentHTML('beforebegin','<div id="tvTrack" hidden><span id="tvPosition">0:00</span><input id="tvSeek" type="range" aria-label="Seek film" min="0" step="0.1" value="0"><span id="tvLength"></span></div>');
 tv.querySelector('.tvcontrols').insertAdjacentHTML('beforeend','<button id="tvCinema" aria-controls="screen"></button>');
 const toggle=by('tvCinema'),track=by('tvTrack'),seek=by('tvSeek'),copy=by('tvCopy');
 let restore,idle;
 function resetCopy(){
  clearTimeout(restore);
  copy.innerHTML=linkIcon+'<span>Copy link</span>';
  by('tvNotice').textContent='';
 }
 copy.onclick=async()=>{
  const url=location.href;
  try{
   await navigator.clipboard.writeText(url);
   if(!tv.open||location.href!==url)return;
   clearTimeout(restore);
   copy.innerHTML=path('m4 12 5 5 11-11')+'<span>Copied</span>';
   by('tvNotice').textContent='Channel link copied';
   restore=setTimeout(resetCopy,1800);
  }catch{
   if(tv.open&&location.href===url)window.prompt('Copy this channel link',url);
  }
 };
 function time(value){return Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0')}
 function position(){
  if(track.hidden||seek.disabled||!movie.duration)return;
  const t=movie.currentTime;
  seek.value=t;
  seek.style.setProperty('--elapsed',100*t/movie.duration+'%');
  by('tvPosition').textContent=time(t);
  seek.setAttribute('aria-valuetext',time(t)+' of '+time(movie.duration));
 }
 function syncFilm(){
  track.hidden=movie.hidden;
  if(movie.hidden)return;
  seek.disabled=!Number.isFinite(movie.duration)||movie.duration<=0;
  if(seek.disabled){
   by('tvPosition').textContent='0:00';
   by('tvLength').textContent='–:––';
   seek.value=0;
   seek.style.setProperty('--elapsed','0%');
   seek.removeAttribute('aria-valuetext');
   return;
  }
  if(movie.videoHeight)tv.style.setProperty('--film-ratio',movie.videoWidth/movie.videoHeight);
  seek.max=movie.duration;
  by('tvLength').textContent=time(movie.duration);
  position();
 }
 movie.addEventListener('durationchange',syncFilm);
 movie.addEventListener('loadedmetadata',syncFilm);
 movie.addEventListener('timeupdate',position);
 seek.oninput=()=>{
  if(track.hidden)return;
  movie.currentTime=seek.valueAsNumber;
  position();
 };
 // Leave the controls visible on the receiver and on tall screens. In wide
 // cinema mode they float over the picture and fade while it is playing.
 function wake(){
  clearTimeout(idle);
  tv.classList.remove('dim');
  if(tv.classList.contains('cinema'))idle=setTimeout(()=>tv.classList.add('dim'),2800);
 }
 function cinema(on){
  tv.classList.toggle('cinema',on);
  toggle.innerHTML=(on?shrink:expand)+(on?'TV set':'Cinema');
  toggle.title=toggle.ariaLabel=on?'Return to TV set':'Expand to cinema mode';
  tv.scrollTop=0;
  wake();
 }
 cinema(false);
 for(const type of ['pointermove','pointerdown','keydown','focusin'])deck.addEventListener(type,()=>{
  if(tv.classList.contains('cinema'))wake();
 });
 // A modal dialog cannot itself go fullscreen. Its child can, and the CSS
 // mode works in browsers that only support fullscreen for native video.
 toggle.onclick=async()=>{
  const on=!tv.classList.contains('cinema');
  cinema(on);
  if(on&&document.fullscreenEnabled){
   try{await deck.requestFullscreen({navigationUI:'hide'})}catch{}
  }else if(!on&&document.fullscreenElement===deck)document.exitFullscreen().catch(()=>{});
 };
 deck.addEventListener('fullscreenchange',()=>{
  if(document.fullscreenElement!==deck)cinema(false);
  else if(!tv.open||!tv.classList.contains('cinema'))document.exitFullscreen().catch(()=>{});
 });
 tv.addEventListener('cancel',e=>{
  if(!tv.classList.contains('cinema'))return;
  e.preventDefault();e.stopImmediatePropagation();toggle.click();
 },true);
 tv.addEventListener('emp:channel',()=>{
  resetCopy();
  tv.style.removeProperty('--film-ratio');
  syncFilm();
  wake();
 });
 tv.addEventListener('close',()=>{
  if(tv.open)return;
  if(document.fullscreenElement===deck)document.exitFullscreen().catch(()=>{});
  cinema(false);
  resetCopy();
 });
})();
