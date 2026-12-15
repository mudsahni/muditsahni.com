'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const panel=$('#panel'),content=$('#content'), root=document.documentElement;
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
function get(key){try{return localStorage.getItem('emp'+key)}catch{return null}}
function save(key,v){try{localStorage.setItem('emp'+key,v)}catch{}}
function setLabel(b,name,label){
 b.innerHTML=icon(name);b.title=label;b.setAttribute('aria-label',label)
}
function edition(toggle){
 const night=(root.dataset.edition==='night')!==toggle;
 root.dataset.edition=night?'night':'day';
 for(const el of [$('#edition'),$('#readerTheme')]) setLabel(el,night?'sun':'moon','Switch to '+(night?'day':'night')+' edition');
 $('meta[name="theme-color"]').content='#070e1b';
 save('Edition',root.dataset.edition);
}
edition(false);
for(const el of [$('#edition'),$('#readerTheme')])el.onclick=()=>edition(true);
const preferLess=matchMedia('(prefers-reduced-motion: reduce)');
let reduce=preferLess.matches||get('Pause')==='yes',inView=true;
function setMotion(){
 const pause=reduce||document.hidden||!!$('dialog[open]');
 root.classList.toggle('reduced',reduce);
 root.classList.toggle('paused',pause);
 root.classList.toggle('still',pause||!inView);
 $('#punch').hidden=$('#encore').hidden=reduce;
 $('#motion').textContent=reduce?'Resume motion':'Pause motion';
}
preferLess.addEventListener('change',()=>{reduce=preferLess.matches;setMotion()});
$('#motion').onclick=()=>{reduce=!reduce;save('Pause',reduce?'yes':'no');setMotion()};
new IntersectionObserver(([item])=>{inView=item.isIntersecting;setMotion()}).observe($('.cover'));
document.addEventListener('visibilitychange',setMotion);
setMotion();
function menu(open){
 if(open===$('#nav').classList.contains('open'))return
 $('#menuToggle').setAttribute('aria-expanded',String(open));
 $('#menuToggle').innerHTML=icon(open?'close':'menu');$('#nav').classList.toggle('open',open)
}
$('#menuToggle').onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes($('#top')))menu(false)});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const findEntry=id=>entries.find(e=>e.id===id);
const kindOf=e=>e.kind.toLowerCase()+'s';

let filter='all',view=get('View')==='list'?'list':'grid',limit=9;
function media(e,detail=false){
 const label=e.id==='emp-tv'?'<span class="video">'+icon('tvicon')+' Tune in</span>':e.film?'<span class="video">'+icon('play')+' 0:45</span>':e.topic==='Arcade'?'<span class="gameicon">'+icon('game')+' Play</span>':'';
 if(e.id==='double-shot')return '<div class="thumb"><div class="print shotPrint"></div>'+label+'</div>';
 if(e.id==='grass-kickers')return '<div class="thumb"><div class="print kickPrint"></div>'+label+'</div>';
 if(e.id==='wurst-words')return '<div class="thumb"><div class="print wurstPrint"></div>'+label+'</div>';
 if(e.id==='abbey-roadkill')return '<div class="thumb"><div class="print abbeyPrint"></div>'+label+'</div>';
 if(e.id==='riff-mortis')return '<div class="thumb"><div class="print riffPrint"></div>'+label+'</div>';
 if(e.film)return '<div class="thumb"><div class="print" style="background-image:url(/art/'+e.film+'.webp)"></div>'+label+'</div>';
 if(e.art!=null){
   const x=[.7,50,99.3][e.art%3],y=[1.5,50,98.5][Math.floor(e.art/3)];
   return '<div class="thumb"><div class="print sheet" style="--x:'+x+'%;--y:'+y+'%"></div>'+label+'</div>'
 }
 if(detail)return '';
 return '<div class="thumb noteart" aria-hidden="true"><span>“</span></div>'
}
function meta(e){
 return '<div class="meta"><b>'+e.kind+'</b><span>'+e.topic+'</span>'+(e.date?'<time>'+e.date+'</time>':'')+'</div>'
}
function render(){
 const topic=topics.find(t=>filter==='topic-'+t.toLowerCase());
 const data=filter==='all'?entries:entries.filter(e=>topic?e.topic===topic:filter===kindOf(e));
 if(filter!=='all')data.sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
 $$('.filters button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===filter)));
 $$('.views button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.view===view)));
 $('#topicbar').hidden=!topic;
 $('#topicbar').innerHTML=topic?'<span><strong>'+topic+'</strong> · '+data.length+(data.length===1?' entry':' entries')+'</span><span><a href="/topics/">Change topic</a><a href="/#archive">Clear</a></span>':'';
 const block=$('#entries');
 block.className='cards '+view;
 block.innerHTML=data.slice(0,limit).map(e=>'<a class="entry'+(e.quote?' shortnote':'')+'" href="'+hrefFor(e.id)+'">'+media(e)+meta(e)+'<h3>'+esc(e.title)+'</h3>'+(e.subtitle?'<p>'+esc(e.subtitle)+'</p>':'')+'</a>').join('');
 $('#more').hidden=limit>=data.length;
 $('#more').textContent='Show all '+data.length+' entries';
 $$('#nav a').forEach(el=>{if(pageAt(el)===(filter==='all'?'home':filter))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
}
$('#more').onclick=()=>{const from=limit;limit=entries.length;render();$$('.entry')[from]?.focus({preventScroll:true})};
$$('.views button').forEach(btn=>btn.onclick=()=>{
 if(view===btn.dataset.view)return;
 const archive=$('#archive'),bar=$('.toolbar').getBoundingClientRect();
 const pinned=archive.getBoundingClientRect().top<2;
 const first=pinned&&$$('.entry').find(el=>el.getBoundingClientRect().bottom>bar.bottom+2);
 view=btn.dataset.view;save('View',view);render();
 if(first){
  const target=$$('.entry').find(el=>el.href===first.href);
  const top=target.getBoundingClientRect().top-$('.toolbar').offsetHeight-(view==='grid'?5:0);
  window.scrollBy({top:Math.max(archive.getBoundingClientRect().top,top),behavior:'instant'});
 }
});
$$('.filters button').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.filter==='all'?'archive':btn.dataset.filter));
function topicLink(topic){return '<a href="'+hrefFor('topic-'+topic.toLowerCase())+'">'+topic+'</a>'}
function reader(e){
 const essay=e.kind==='Essay',note=e.kind==='Note';
 const byline='<div class="eyebrow">'+topicLink(e.topic)+(e.date?'<span>'+e.date+'</span>':'')+(essay?'<span>'+(e.minutes||1)+' min read</span>':'')+'</div>';
 const next=findEntry(e.related)||entries[(entries.indexOf(e)+1)%entries.length];
 const nextLabel=e.related?(e.id.endsWith('-2')?'First note':'Follow-up'):'Next up';
 const related='<div class="next"><span>'+nextLabel+'</span><a href="'+hrefFor(next.id)+'">'+esc(next.title)+'</a></div>';
 const heading='<h2 id="panelTitle">'+esc(e.title)+'</h2>';
 if(note&&e.body)return byline+'<h2 id="panelTitle" class="sr">'+esc(e.title)+'</h2>'+media(e,true)+'<div class="prose">'+e.body+'</div>'+related;
 if(e.film)return byline+heading+'<video playsinline controls preload="metadata" poster="/art/'+e.film+'.webp" src="/films/'+e.film+'.mp4"></video><p class="deck">'+esc(e.subtitle)+'</p>'+related;
 return byline+heading+(e.subtitle?'<p class="deck">'+esc(e.subtitle)+'</p>':'')+media(e,true)+'<div class="prose">'+(note?(e.extra?'<p>'+esc(e.extra)+'</p>':''):e.body)+'</div>'+related
}
function results(q){
 const terms=q.trim().toLowerCase().split(/\s+/);
 const hits=entries.filter(e=>{let str=[e.topic,e.kind,e.title,e.subtitle,e.body?.replace(/<[^>]*>/g,' '),e.extra].join(' ').toLowerCase();return terms.every(t=>str.includes(t))});
 $('#matches').innerHTML=hits.length?hits.map(e=>'<a href="'+hrefFor(e.id)+'"><small>'+e.kind+' / '+e.topic+'</small><strong>'+esc(e.title)+'</strong></a>').join(''):'<p>No matches. Try a topic like history or science.</p>';
}
const specials=['about','topics','search'];
function displayPanel(id,entry){
 const type=entry?.kind||id;
 $('#context').innerHTML=icon('star')+' Eat My Puke / '+type;
 panel.className=type.toLowerCase();
 if(entry)content.innerHTML=reader(entry);
 if(id==='about')content.innerHTML='<h2 id="panelTitle">About</h2><div class="prose"><p>Graves are full of people that died with a song in their heart which never reached their lips.</p><p>I’m singing mine. Badly.</p></div><section class="interests"><h3>Things I keep coming back to</h3><p>Dinosaurs, ancient India, Greece and Rome. Alexander and Ashoka. Space exploration, black holes, time, atoms and electronics.</p><p><em>Casablanca</em>, Elvis, the Beatles, Electric Light Orchestra and Scorpions.</p></section><div class="links"><a href="/essays/">Essays</a><a href="/notes/">Notes</a><a href="/projects/">Projects</a><a href="/topics/">Topics</a></div>';
 if(id==='topics')content.innerHTML='<h2 id="panelTitle">Topics</h2><div class="topiclinks">'+topics.map(topic=>'<a href="'+hrefFor('topic-'+topic.toLowerCase())+'"><span>'+topic+(descriptions[topic]?'<span class=description>'+descriptions[topic]+'</span>':'')+'</span><small>'+entries.filter(e=>e.topic===topic).length+'</small></a>').join('')+'</div>';
 if(id==='search'){
  content.innerHTML='<h2 id="panelTitle">Search the archive</h2><label class="searchbox">'+icon('search')+'<input autocomplete="off" aria-label="Search the archive" type="search" placeholder="Search by keyword"></label><div id="matches" aria-live="polite"></div>';
  results('');$('#matches').previousElementSibling.querySelector('input').oninput=e=>results(e.target.value);
 }
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;readingPosition();
 if(id==='search')$('.searchbox input').focus();else{$('#panelTitle').setAttribute('tabindex','-1');$('#panelTitle').focus({preventScroll:true})}
}
// The little black hole eats the rule under the reader header.
const progressTrack=$('.reading-line')
function readingPosition(){
 if(!panel.open)return
 const distance=panel.scrollHeight-panel.clientHeight
 progressTrack.hidden=distance<2||!panel.matches('.essay,.note')
 if(!progressTrack.hidden)progressTrack.style.setProperty('--read',Math.max(0,Math.min(1,panel.scrollTop/distance)))
}
new ResizeObserver(readingPosition).observe(content)
panel.addEventListener('scroll',readingPosition,{passive:true})
function closePanels(){
 if(panel.open){panel.close();content.replaceChildren()}
 if($('#games').open)$('#games').close();
 if($('#doubleShot').open){doubleShotGame.destroy();$('#doubleShot').close()}
 if($('#kickers').open){grassKickers.destroy();$('#kickers').close()}
 if($('#wurst').open){wurstWords.destroy();$('#wurst').close()}
 if($('#abbey').open){abbeyRoadkill.destroy();$('#abbey').close()}
 if($('#riff').open){riffMortis.destroy();$('#riff').close()}
 if($('#tv').open){television.destroy();$('#tv').close()}
 if($('#arcade').open){arcadeGame.destroy();$('#arcade').close()}
 setMotion();
}
function route(id,scroll=true){
 menu(false);
 const e=findEntry(id);
 const here=topics.find(t=>'topic-'+t.toLowerCase()===id);
 document.title=(here?here+' · ':e?e.title+' · ':(sections.includes(id)||id==='search')?id[0].toUpperCase()+id.slice(1)+' · ':'')+'Eat My Puke';
 if(id==='games'){
  closePanels();document.title='EMP Arcade · Eat My Puke';$('#games').showModal();setMotion();return
 }
 if(e||specials.includes(id)){
  if(id==='emp-tv'){closePanels();$('#tv').showModal();television.launch(reduce)}
  else if(id==='double-shot'){closePanels();$('#doubleShot').showModal();doubleShotGame.launch(reduce)}
  else if(id==='grass-kickers'){closePanels();$('#kickers').showModal();grassKickers.launch(reduce)}
  else if(id==='wurst-words'){closePanels();$('#wurst').showModal();wurstWords.launch(reduce)}
  else if(id==='abbey-roadkill'){closePanels();$('#abbey').showModal();abbeyRoadkill.launch(reduce)}
  else if(id==='riff-mortis'){closePanels();$('#riff').showModal();riffMortis.launch(reduce)}
  else if(id==='meteor-dash'){closePanels();$('#arcade').showModal();arcadeGame.launch(reduce)}
  else{if($('#arcade').open||$('#tv').open||$('#riff').open||$('#abbey').open||$('#wurst').open||$('#doubleShot').open||$('#kickers').open||$('#games').open)closePanels();displayPanel(id,e)}
  setMotion();return
 }
 closePanels();
 const home=!id||id==='home';
 let next=['essays','projects','notes'].includes(id)||topics.some(t=>'topic-'+t.toLowerCase()===id)?id:'all';
 if(filter!==next){filter=next;limit=9;render()}
 if(scroll)(home?$('#top'):$('#archive')).scrollIntoView({behavior:reduce?'instant':'smooth',block:'start'});
}
function navigate(id){
 const modal=id==='games'||!!findEntry(id)||specials.includes(id),onModal=!!$('dialog[open]');
 const href=hrefFor(id);
 if(location.pathname+location.hash!==href){
  if(onModal&&modal)history.replaceState(history.state,'',href);
  else history.pushState({modal},'',href);
 }
 route(id);
}
function dismiss(){
 if(history.state?.modal)history.back();
 else{
  const e=findEntry(pageAt(location));
  const id=e&&e.kind!=='Project'?kindOf(e):'home';
  history.replaceState({},'',hrefFor(id));route(id);
 }
}
for(const dlg of $$('dialog')){
 dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 dlg.addEventListener('click',e=>{if(e.target===dlg){const box=dlg.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dismiss()}});
 dlg.querySelector('.exit').onclick=dismiss;
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const el=e.target.closest('a[href],[data-post]');
 if(!el||el.target||el.hasAttribute('download'))return;
 if(el.hash&&el.getAttribute('href')?.startsWith('#')&&el.closest('.prose')&&document.getElementById(el.hash.slice(1))){e.preventDefault();focusFoot(el.hash.slice(1));return}
 if(el.dataset.foot){e.preventDefault();focusFoot(el.dataset.foot);return}
 const id=el.dataset.post||pageAt(el);
 if(!el.dataset.post&&(el.origin!==location.origin||el.pathname+el.hash!==hrefFor(id)))return;
 e.preventDefault();navigate(id);
});
function focusFoot(key){
 const target=document.getElementById(key);
 if(!target||!content.contains(target))return;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'});
}
function restorePage(initial){
 const id=pageAt(location);
 route(id,initial);
 if(findEntry(id)?.kind==='Essay'){
  const key=location.hash.slice(1);
  const foot=document.getElementById(key)?key:key.replace(/^user-content-fn(ref)?-/,(_,ref)=>ref?'ref-':'');
  if(foot)focusFoot(foot)
 }
}
window.addEventListener('popstate',()=>restorePage(false));
$('#openSearch').onclick=()=>navigate('search');
let lastRandom;
$('#lucky').onclick=$('#random').onclick=()=>{
 let options=entries.filter(e=>e.kind!=='Project');
 if(!options.length)return navigate('projects');
 if(options.length>1)options=options.filter(e=>e.id!==lastRandom);
 lastRandom=options[Math.floor(Math.random()*options.length)].id;
 navigate(lastRandom)
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!$('dialog[open]')){e.preventDefault();navigate('search')}
 if(e.key==='Enter'&&e.target.matches('.searchbox input'))$('#matches a')?.click()
});
render();if(location.hash||location.pathname!=='/')restorePage(true);
