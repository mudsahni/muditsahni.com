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
 $('#encore').hidden=reduce;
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
 $('#menuToggle').innerHTML=icon(open?'close':'menu');$('#nav').classList.toggle('open',open);
 if(open)$('#nav a').focus({preventScroll:true});
 else if($('#nav').contains(document.activeElement))$('#menuToggle').focus({preventScroll:true})
}
// A desktop pointer can remain over the old dropdown after in-page navigation.
for(const group of $$('#nav .nav-group')){
 group.addEventListener('click',event=>{
  if(event.target.closest('a'))group.classList.add('selected')
 });
 group.addEventListener('pointerleave',()=>group.classList.remove('selected'));
 group.addEventListener('focusin',()=>group.classList.remove('selected'))
}
$('#menuToggle').onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes($('#top')))menu(false)});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const findEntry=id=>entries.find(e=>e.id===id);

let filter='all',view=get('View')==='list'?'list':'grid',limit=9;
function media(e,detail=false){
 const label=e.id==='emp-tv'?'<span class="video">'+icon('tvicon')+' Tune in</span>':e.film?'<span class="video">'+icon('play')+(e.id==='last-light'?' 0:45':' Watch')+'</span>':e.topic==='Arcade'?'<span class="gameicon">'+icon('game')+' Play</span>':'';
 if(e.id==='emp-tv')return '<div class="thumb tv-print"><div class="print"></div>'+label+'</div>';
 if(e.id==='umbra')return '<div class="thumb"><div class="print" style="background-image:url(/projects/umbra/screen/10.webp)"></div><span class="video">'+icon('ar')+' Explore in 3D</span></div>';
 if(e.book&&!detail)return '<div class="thumb review-print"><div class="print sheet" style="--x:99.3%;--y:98.5%"></div><i aria-hidden="true"></i></div>';
 if(e.id==='midnight-run'){
  const action=detail?'<span class="gameicon">'+icon('game')+' Play '+esc(e.title)+'</span>':label;
  return '<div class="thumb"><div class="print midnightPrint"></div>'+action+'</div>'
 }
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
 if(e.kind==='Essay'){
  const plates={History:0,World:7,Ideas:5,Technology:4,Cinema:3,Books:8,Science:6,Nonsense:2};
  return media({...e,art:plates[e.topic]??1},true)
 }
 return '<div class="thumb noteart" aria-hidden="true"><span>“</span></div>'
}
function meta(e){
 return '<div class="meta"><b>'+labelFor(e)+'</b><span>'+esc(e.project||e.topic)+'</span>'+(e.date?'<time>'+e.date+'</time>':'')+'</div>'
}
// Interleave projects with writing without disturbing chronological filters.
const archiveOrder=[];
const writing=entries.filter(e=>e.kind!=='Project'),projects=entries.filter(e=>e.kind==='Project');
for(let i=0;i<Math.max(writing.length,projects.length);i++){
 if(writing[i])archiveOrder.push(writing[i]);
 if(projects[i])archiveOrder.push(projects[i])
}
function shelves(){
 const parent=groupOf(filter),shelf=$('#shelves');
 $('#archive-label').textContent=collectionLabels[filter]||'The archive';
 shelf.hidden=!parent;
 shelf.innerHTML=parent?groups[parent].map(id=>{
  const count=entries.filter(e=>inSection(e,id)).length;
  return '<a href="'+hrefFor(id)+'"'+(id===filter?' aria-current="page"':'')+'>'+collectionLabels[id]+' <small>'+count+'</small></a>'
 }).join(''):'';
 $$('.filters button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===(parent||filter))));
 for(const el of $$('#nav a')){
  const id=pageAt(el);
  // Links outside the archive, such as Learn, also fall back to home.
  if(id===(filter==='all'?'home':filter)&&el.pathname+el.hash===hrefFor(id))el.setAttribute('aria-current','page');
  else el.removeAttribute('aria-current');
  el.classList.toggle('within',id===parent||(filter.startsWith('topic-')&&id==='topics'))
 }
}
function archiveCard(e,feature){
 const book=e.book?'<span class="book-credit"><cite>'+esc(e.book)+'</cite> by '+esc(e.author)+'</span>':'';
 const action=e.book?'Read review':e.project?'View project':'';
 return '<a class="entry'+(e.quote?' shortnote':'')+'" href="'+hrefFor(e.id)+'">'+media(e)+meta(e)+book+
   '<h3>'+esc(e.title)+'</h3>'+(e.subtitle?'<p>'+esc(e.subtitle)+'</p>':'')+
   (feature&&action?'<span class="redlink">'+action+' '+icon('ar')+'</span>':'')+'</a>'
}
function render(){
 const topic=topics.find(t=>filter==='topic-'+t.toLowerCase());
 const data=filter==='all'?($('#fresh').hidden?archiveOrder:reading.rest(archiveOrder)):entries.filter(e=>topic?e.topic===topic:inSection(e,filter));
 if(filter!=='all')data.sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
 shelves();
 $$('.views button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.view===view)));
 $('#topicbar').hidden=!topic;
 $('#topicbar').innerHTML=topic?'<span><strong>'+topic+'</strong> · '+data.length+(data.length===1?' entry':' entries')+'</span><span><a href="/topics/">Change topic</a><a href="/#archive">Clear</a></span>':'';
 const block=$('#entries');
 const feature=data.length===1&&view==='grid'&&['book-reviews','projects'].includes(filter);
 block.className='cards '+view+(feature?' feature':'');
 block.innerHTML=data.length?data.slice(0,limit).map(e=>archiveCard(e,feature)).join(''):
   '<p class="empty">Nothing published here yet. <a href="/#archive">Browse the archive</a></p>';
 $('#more').hidden=limit>=data.length;
 $('#more').textContent='Show all '+data.length+' entries';
}
$('#more').onclick=()=>{const from=limit;limit=entries.length;render();remember({limit});$$('.entry')[from]?.focus({preventScroll:true})};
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
 const byline='<div class="eyebrow">'+topicLink(e.topic)+(e.date?'<span>'+e.date+'</span>':'')+(essay?'<span>'+(reading.isShort(e)?'30-sec read':(e.minutes||1)+' min read')+'</span>':'')+'</div>';
 const related=reading.next(e);
 const credit=detailFor(e);
 const heading='<h2 id="panelTitle">'+esc(e.title)+'</h2>'+(credit?'<p class="reader-credit">'+esc(credit)+'</p>':'');
 if(note&&e.body)return byline+'<h2 id="panelTitle" class="sr">'+esc(e.title)+'</h2>'+media(e,true)+'<div class="prose">'+e.body+'</div>'+related;
 if(e.film)return byline+heading+'<video playsinline controls preload="metadata" poster="/art/'+e.film+'.webp" src="/films/'+e.film+'.mp4"></video><p class="deck">'+esc(e.subtitle)+'</p>'+related;
 return byline+heading+(e.subtitle?'<p class="deck">'+esc(e.subtitle)+'</p>':'')+media(e,true)+'<div class="prose">'+(note?(e.extra?'<p>'+esc(e.extra)+'</p>':''):e.body)+'</div>'+related
}
function results(q){
 const hits=reading.search(q);
 $('#matches').innerHTML=hits.length?hits.map(e=>'<a href="'+hrefFor(e.id)+'"><small>'+labelFor(e)+' / '+esc(detailFor(e)||e.topic)+'</small><strong>'+esc(e.title)+'</strong>'+(e.subtitle?'<span>'+esc(e.subtitle)+'</span>':'')+'</a>').join(''):'<p>No matches. Try history, dinosaur or Midnight FM.</p>';
}
const specials=['about','topics','search','quick-reads','saved','new-posts'];
function displayPanel(id,entry,state){
 briefObserver.disconnect();
 const names={'quick-reads':'Quick reads','new-posts':'What’s new'};
 const type=entry?.kind||id;
 $('#context').innerHTML=icon('star')+'<span>Eat My Puke / </span>'+(entry?labelFor(entry):names[type]||type);
 panel.className=type.toLowerCase();
 const keep=$('#keep');
 keep.hidden=!entry;
 if(entry){
  keep.dataset.keep=id;
  reading.mark(entry);
  content.innerHTML=reader(entry);
  const film=content.querySelector('video[controls]');
  if(film){
   film.muted=!empAudio.enabled;
   film.addEventListener('volumechange',()=>{
    if(film.isConnected&&film.muted===empAudio.enabled)empAudio.set(!film.muted)
   })
  }
 }else delete keep.dataset.keep;
 if(id==='quick-reads')content.innerHTML=reading.stream();
 if(id==='saved'||id==='new-posts')content.innerHTML=reading.list(id);
 if(id==='about')content.innerHTML='<h2 id="panelTitle">About</h2><div class="prose"><p>Graves are full of people that died with a song in their heart which never reached their lips.</p><p>I’m singing mine. Badly.</p></div><section class="interests"><h3>Things I keep coming back to</h3><p>Dinosaurs, ancient India, Greece and Rome. Alexander and Ashoka. Space exploration, black holes, time, atoms and electronics.</p><p><em>Casablanca</em>, Elvis, the Beatles, Electric Light Orchestra and Scorpions.</p></section><div class="links"><a href="/read/">Read</a><a href="/experience/">Experience</a><a href="/topics/">Topics</a></div>';
 if(id==='topics')content.innerHTML='<h2 id="panelTitle">Topics</h2><div class="topiclinks">'+topics.map(topic=>'<a href="'+hrefFor('topic-'+topic.toLowerCase())+'"><span>'+topic+(descriptions[topic]?'<span class=description>'+descriptions[topic]+'</span>':'')+'</span><small>'+entries.filter(e=>e.topic===topic).length+'</small></a>').join('')+'</div>';
 if(id==='search'){
  content.innerHTML='<h2 id="panelTitle">Search the archive</h2><label class="searchbox">'+icon('search')+'<input autocomplete="off" aria-label="Search the archive" type="search" placeholder="Search by keyword"></label><div id="matches" aria-live="polite"></div>';
  const input=$('.searchbox input');
  input.value=state.query||'';results(input.value);input.oninput=()=>{
   results(input.value);remember({query:input.value,anchor:null,top:0})
  };
 }
 reading.paintBookmarks();
 if(!panel.open)panel.showModal();
 if(id==='quick-reads')for(const row of $$('.brief'))briefObserver.observe(row);
 panel.scrollTop=0;readingPosition();
 if(id==='search')$('.searchbox input').focus({preventScroll:true});else{$('#panelTitle').setAttribute('tabindex','-1');$('#panelTitle').focus({preventScroll:true})}
}
// The little black hole eats the rule under the reader header.
const briefObserver=new IntersectionObserver(rows=>{
 for(const row of rows)if(row.isIntersecting){
  reading.mark(findEntry(row.target.dataset.brief));briefObserver.unobserve(row.target)
 }
},{root:panel,rootMargin:'-60px 0px 0px',threshold:.52});
const progressTrack=$('.reading-line')
function readingPosition(){
 if(!panel.open)return
 const distance=panel.scrollHeight-panel.clientHeight
 progressTrack.hidden=distance<2||!panel.matches('.essay,.note,.quick-reads')
 if(!progressTrack.hidden)progressTrack.style.setProperty('--read',Math.max(0,Math.min(1,panel.scrollTop/distance)))
}
new ResizeObserver(readingPosition).observe(content)
panel.addEventListener('scroll',readingPosition,{passive:true})
// Keep changes to the current entry small. Store position on navigation,
// not on every scroll event (Safari rate-limits history updates).
const toolbar=$('#archive .toolbar');
function pinToolbar(){
 const y=$('#archive').getBoundingClientRect().top;
 toolbar.classList.toggle('pinned',y<1);toolbar.classList.toggle('raised',y< -3)
}
window.addEventListener('scroll',pinToolbar,{passive:true});
window.addEventListener('resize',pinToolbar);
const assets=new Map();
function loadAsset(name){
 if(assets.has(name))return assets.get(name);
 const css=name.endsWith('.css');
 const el=document.createElement(css?'link':'script');
 if(css){el.rel='stylesheet';el.href='/'+name+'?v=1'}
 else el.src='/'+name+'.js?v='+(name==='cover'?27:24);
 const task=new Promise((ok,fail)=>{
  el.onload=ok;
  el.onerror=()=>{assets.delete(name);el.remove();fail(new Error('Unable to load '+name))};
  document.head.append(el)
 });
 assets.set(name,task);return task
}
// Keep the game's renderer, input listeners and audio isolated from the cover.
// A fresh iframe per visit avoids adding blank pages to the browser's Back stack.
function midnightCabinet(){
 const frame=document.createElement('iframe');
 frame.title='Midnight Run';
 frame.allowFullscreen=true;
 function receive(event){
  if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
  if(event.data==='midnight:exit')dismiss();
  if(event.data==='midnight:sound:1')empAudio.set(true);
  if(event.data==='midnight:sound:0')empAudio.set(false)
 }
 return {
  launch(){
   frame.src='/midnight/index.html?sound='+(empAudio.enabled?'1':'0');
   window.addEventListener('message',receive);
   $('#midnightRun').append(frame);
   frame.focus({preventScroll:true})
  },
  destroy(){
   window.removeEventListener('message',receive);
   frame.remove()
  }
 }
}
const players=new Map([
 ['midnight-run',['midnightRun',[],midnightCabinet]],
 ['double-shot',['doubleShot',['double'],()=>doubleShotGame]],
 ['grass-kickers',['kickers',['kickers-art','kickers'],()=>grassKickers]],
 ['wurst-words',['wurst',['wurst'],()=>wurstWords]],
 ['abbey-roadkill',['abbey',['abbey'],()=>abbeyRoadkill]],
 ['riff-mortis',['riff',['riff'],()=>riffMortis]],
 ['meteor-dash',['arcade',['arcade'],()=>arcadeGame]],
 ...tvRoutes.map(id=>[id,['tv',['television','cinema'],()=>television]])
]);
const pending=$('#pending');
let playing=null,change=0,currentBase='',currentId='',coverStarted=false;
function closePanels(){
 if(playing){playing.destroy();playing=null}
 for(const dlg of $$('dialog[open]'))dlg.close();
 briefObserver.disconnect();content.replaceChildren();
 setMotion()
}
function activateCover(){
 if(coverStarted)return;
 coverStarted=true;
 for(const el of $$('#home [data-srcset]'))if(!el.srcset)el.srcset=el.dataset.srcset;
 for(const el of $$('#home [data-src]'))if(!el.getAttribute('src'))el.src=el.dataset.src;
 loadAsset('cover').then(()=>root.classList.add('illustrated')).catch(()=>{
  coverStarted=false;
  $('#encore').onclick=activateCover;$('#feed').onclick=activateCover
 })
}
function activateIssue(){
 if($('#issue').childElementCount)return;
 $('#issue').innerHTML=reading.fresh();
 reading.paintBookmarks();
 const box=$('#welcome');
 const total=reading.recent.length;
 box.hidden=!total;
 if(total)box.innerHTML='<a href="/#new-posts">'+total+' new since last visit '+icon('ar')+'</a>';
 save('Issue',JSON.stringify(entries.map(e=>e.id)))
}
function basePage(id,showCover){
 const front=showCover||id==='home'||id==='fresh'||id==='cover';
 const next=Object.hasOwn(collectionLabels,id)||topics.some(t=>'topic-'+t.toLowerCase()===id)?id:'all';
 const full=front&&showCover;
 root.classList.toggle('compact',!full);
 $('#fresh').hidden=!front;
 $('#showCover').hidden=!front||full;
 if(front)activateIssue();
 if(full)activateCover();
 currentBase=id;filter=next;
 render();pinToolbar()
}
function showLoading(label,failure=false){
 $('#pendingLabel').textContent=failure?'Couldn’t load '+label+'. Check your connection and try again.':'Loading '+label+'…';
 $('#retryAsset').hidden=!failure;
 if(!pending.open)pending.showModal();
 setMotion()
}
async function startPlayer(id,label,token){
 const [target,scripts,controller]=players.get(id);
 const delay=setTimeout(()=>{if(change===token)showLoading(label)},180);
 try{
  // Load the cabinet's CSS and logic together. Sprites must precede the game.
  const styles={tv:'cinema',doubleShot:'double',kickers:'kickers',wurst:'wurst',abbey:'abbey'};
  const code=async()=>{for(const name of scripts)await loadAsset(name)};
  await Promise.all([code(),styles[target]&&loadAsset(styles[target]+'.css')]);
  if(change!==token)return;
  pending.close();
  const dlg=$('#'+target);
  playing=controller();dlg.showModal();setMotion();
  playing.launch(reduce,id)
 }catch(error){
  if(change!==token)return;
  console.error(error);
  closePanels();showLoading(label,true)
 }finally{clearTimeout(delay)}
}
window.onStationChange=id=>{
 if(!$('#tv').open)return;
 currentId=id;
 history.replaceState(history.state,'',hrefFor(id));
 document.title=reading.channelNames[id]+' · EMP TV'
};
$('#retryAsset').onclick=()=>route(currentId,history.state||{});
const labels={'quick-reads':'30-sec reads','saved':'Saved','new-posts':'New since your last visit','games':'EMP Arcade','search':'Search','about':'About','topics':'Topics',...collectionLabels};
function isModal(id){return id==='games'||players.has(id)||!!findEntry(id)||specials.includes(id)}
function panelOffset(state){
 const box=$('dialog[open]');
 if(!box)return;
 const row=state.anchor&&[...box.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')===state.anchor);
 if(row)row.focus({preventScroll:true});
 box.scrollTop=state.top||0;readingPosition()
}
function route(id,state={},restore=false){
 menu(false);
 currentId=id;
 const token=++change;
 const e=findEntry(id),topic=topics.find(t=>'topic-'+t.toLowerCase()===id);
 if(e?.standalone){location.replace(e.standalone);return}
 const title=topic||e?.title||labels[id]||reading.channelNames[id];
 document.title=title?title+' · Eat My Puke':'Eat My Puke';
 if(tvRoutes.includes(id)&&$('#tv').open){television.tune(id);return}
 const modal=isModal(id);
 const samePanel=modal&&!players.has(id)&&id!=='games'&&panel.open;
 if(!samePanel)closePanels();
 const base=modal?state.base:id;
 if(!base){
  // A shared link can go straight to the requested piece, TV channel
  // or game without decoding the cover, game posters or archive first.
  currentBase='';root.classList.add('compact');$('#fresh').hidden=true;
  $('#entries').replaceChildren()
 }else if(!modal||currentBase!==base||state.limit!==limit||state.full!==!root.classList.contains('compact')){
  limit=state.limit||9;
  basePage(base,state.full)
 }
 if(restore&&Number.isFinite(state.y))window.scrollTo({top:state.y,behavior:'instant'});
 else if(!modal){
  const collection=Object.hasOwn(collectionLabels,id);
  const target=id==='cover'||id==='home'||collection?$('#top'):id==='fresh'?$('#fresh'):$('#archive');
  if(target.tabIndex===-1&&target.id!=='top')target.focus({preventScroll:true});
  if(target.id==='top'&&!restore)$(collection?'#archive':'.logo').focus({preventScroll:true});
  target.scrollIntoView({behavior:restore||reduce?'instant':'smooth',block:'start'})
 }
 if(modal){
  if(players.has(id)){setMotion();startPlayer(id,title||'EMP TV',token);return}
  if(id==='games')$('#games').showModal();
  else displayPanel(id,e,state);
  panelOffset(state)
 }else if(restore&&state.focus){
  const dest=$$('main a[href],header a[href],footer a[href]').find(a=>a.getAttribute('href')===state.focus&&a.getClientRects().length);
  dest?.focus({preventScroll:true})
 }
 setMotion();pinToolbar()
}
// Cache transient input/scroll per history entry in memory so native Back
// and Forward work without hammering Safari's history API on every scroll.
const positions=new Map();
let cursor=0;
function remember(patch){
 if(!cursor)return;
 positions.set(cursor,{...positions.get(cursor),...patch});
 if(positions.size>80)positions.delete(positions.keys().next().value)
}
function jumpKey(){return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)}
window.addEventListener('scroll',()=>{if(!isModal(currentId))remember({y:window.scrollY})},{passive:true});
for(const el of [panel,$('#games')])el.addEventListener('scroll',()=>{
 if(el.open)remember({top:el.scrollTop})
},{passive:true});
window.addEventListener('storage',event=>{
 if(event.key!==null&&event.key!=='empSaved')return;
 reading.syncSaved();reading.paintBookmarks();
 if(currentId==='saved'){
  const top=panel.scrollTop;content.innerHTML=reading.list('saved');
  reading.paintBookmarks();panel.scrollTop=top
 }
});
function snapshot(origin){
 const box=$('dialog[open]');
 const state={...history.state,...positions.get(cursor),key:cursor,y:window.scrollY,base:currentBase,limit,full:!root.classList.contains('compact')};
 if(box){
  state.top=box.scrollTop;state.anchor=origin?.getAttribute('href')||null;
  if(currentId==='search')state.query=$('.searchbox input').value
 }else state.focus=origin?.getAttribute('href')||null;
 positions.delete(cursor);history.replaceState(state,'');
 return state
}
function navigate(id,origin){
 const modal=isModal(id),href=hrefFor(id);
 if(currentId===id&&modal)return;
 if(history.state?.from===id&&isModal(currentId)&&modal){snapshot();history.back();return}
 const prev=snapshot(origin);
 const full=id==='home'||id==='cover'||(!modal&&prev.full&&!Object.hasOwn(collectionLabels,id));
 const depth=modal&&findEntry(currentId)&&findEntry(id)&&prev.modal?(prev.depth||1)+1:1;
 const state={modal,from:currentId,depth,base:modal?currentBase:id,limit:modal?limit:9,full:modal?prev.full:full,key:jumpKey()};
 if(reading.recent.length)state.digest=reading.recent.map(e=>e.id);
 cursor=state.key;
 if(location.pathname+location.hash!==href)history.pushState(state,'',href);
 else history.replaceState(state,'',href);
 route(id,state)
 if(origin===$('#showCover')&&!reduce){
  const key=cursor
  assets.get('cover')?.then(()=>{
   if(key===cursor&&!reduce)$('#encore').click()
  },()=>{})
 }
}
function dismiss(){
 if(history.state?.modal){snapshot();history.go(-(history.state.depth||1));return}
 const e=findEntry(currentId);
 const id=e?sectionOf(e):'home';
 const state={base:id,full:id==='home',key:jumpKey()};cursor=state.key;
 history.replaceState(state,'',hrefFor(id));route(id,state)
}
for(const dlg of $$('dialog')){
 dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 dlg.addEventListener('click',e=>{if(e.target===dlg){const box=dlg.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dismiss()}});
 const exit=dlg.querySelector('.exit');
 if(exit)exit.onclick=dismiss
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const bookmark=e.target.closest('[data-keep]');
 if(bookmark){
  reading.toggle(bookmark.dataset.keep);
  if(currentId==='saved'){
   const i=$$('.saved-row button').indexOf(bookmark),top=panel.scrollTop;
   displayPanel('saved',null,{});panel.scrollTop=top;
   const remaining=$$('.saved-row button');
   remaining[Math.min(i,remaining.length-1)]?.focus({preventScroll:true})
  }
  return
 }
 const el=e.target.closest('a[href],[data-post]');
 if(!el||el.target||el.hasAttribute('download'))return;
 if(el.hash&&el.getAttribute('href')?.startsWith('#')&&el.closest('.prose')&&document.getElementById(el.hash.slice(1))){e.preventDefault();focusFoot(el.hash.slice(1));return}
 if(el.dataset.foot){e.preventDefault();focusFoot(el.dataset.foot);return}
 const id=el.dataset.post||pageAt(el);
 if(findEntry(id)?.standalone)return;
 if(!el.dataset.post&&(el.origin!==location.origin||el.pathname+el.hash!==hrefFor(id)))return;
 e.preventDefault();navigate(id,el)
});
function focusFoot(key){
 const target=document.getElementById(key);
 if(!target||!content.contains(target))return;
 if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
 target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'})
}
function restorePage(){
 const id=pageAt(location);
 const stored=history.state;
 cursor=stored?.key||jumpKey();
 const state={full:id==='cover'||(id==='home'&&!reading.recent.length),...stored,...positions.get(cursor),key:cursor};
 if(reading.recent.length)state.digest=reading.recent.map(e=>e.id);
 if(!stored?.key)history.replaceState(state,'');
 route(id,state,true);
 if(findEntry(id)?.kind==='Essay'&&!state.top){
  const key=location.hash.slice(1);
  const foot=document.getElementById(key)?key:key.replace(/^user-content-fn(ref)?-/,(_,ref)=>ref?'ref-':'');
  if(foot)focusFoot(foot)
 }
}
history.scrollRestoration='manual';
window.addEventListener('popstate',restorePage);
$('#openSearch').onclick=()=>navigate('search');
$('#lucky').onclick=$('#random').onclick=$('.seconds').onclick=()=>navigate(reading.random());
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!$('dialog[open]')){e.preventDefault();navigate('search')}
 if(e.key==='Enter'&&e.target.matches('.searchbox input'))$('#matches a')?.click()
});
restorePage();
