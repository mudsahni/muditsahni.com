'use strict';
// Use the same published entries as the archive. A withdrawn essay disappears
// from the front page, search, bookmarks and all cross-links on the next build.
const reading=(()=>{
 const byId=new Map(entries.map(e=>[e.id,e]));
 const posts=entries.filter(e=>e.kind!=='Project');
 const games=entries.filter(e=>e.topic==='Arcade');
 const channelNames={'event-horizon':'Event Horizon','atomic-time':'Atomic Time','midnight-fm':'Midnight FM','last-light-tv':'Last Light'};
 const channels=Object.entries(channelNames).filter(([id])=>id!=='last-light-tv'&&!byId.has(id)).map(([id,title])=>({id,title,kind:'EMP TV',topic:'Channel'}));
 const tags={
  'midnight-run':'baby chevrolet impala 1967 car drive driving ghost ghosts rain mountain noir pixel iron rod',
  'meteor-dash':'dino dinosaur dinosaurs t rex trex puking puke flight asteroid space',
  'abbey-roadkill':'the beatles fab four rolling stones music',
  'double-shot':'scarface tony montana coffee espresso slow motion',
  'riff-mortis':'rock and roll elvis guitar music skeleton zombies',
  'grass-kickers':'creatures monster monsters catch fighting grass beat em up',
  'wurst-words':'deutsch german english words language sausage',
  'atomic-time':'clock delhi ist atom physics science',
  'event-horizon':'space black hole astronomy physics',
  'midnight-fm':'radio music record vinyl synth',
  'last-light':'film movie short paper emp tv'
 };
 const parseSet=key=>{
  try{const values=JSON.parse(localStorage.getItem('emp'+key));if(Array.isArray(values))return new Set(values.filter(id=>byId.has(id)))}catch{}
  return new Set()
 };
 const saved=parseSet('Saved'),seen=parseSet('Seen'),previous=parseSet('Issue');
 const recent=previous.size?entries.filter(e=>!previous.has(e.id)):[];
 // Keep a just-opened digest intact on reload, even after marking this issue seen.
 if(!recent.length&&Array.isArray(history.state?.digest)){
  for(const id of history.state.digest)if(byId.has(id))recent.push(byId.get(id))
 }
 function syncSaved(){
  try{
   if(!localStorage)return;
   const ids=parseSet('Saved');
   saved.clear();for(const id of ids)saved.add(id)
  }catch{}
 }
 const text=new Map();
 function proseText(e){
  if(text.has(e.id))return text.get(e.id);
  const tmp=document.createElement('template');
  tmp.innerHTML=e.body||'';
  const str=(e.body?tmp.content.textContent:[e.title,e.subtitle,e.extra].join(' ')).replace(/\s+/g,' ').trim();
  text.set(e.id,str);
  return str
 }
 function isShort(e){return e.kind!=='Project'&&proseText(e).split(/\s+/).length<=100}
 function count(){document.querySelectorAll('[data-saved-count]').forEach(el=>el.textContent=saved.size?'('+saved.size+')':'')}
 function mark(e){
  if(e&&e.kind!=='Project'&&!seen.has(e.id)){seen.add(e.id);save('Seen',JSON.stringify([...seen]))}
 }
 function random(){
  let choices=posts.filter(e=>!seen.has(e.id));
  if(!choices.length){
   const last=[...seen].pop();seen.clear();
   choices=posts.filter(e=>e.id!==last||posts.length===1)
  }
  return choices[Math.floor(Math.random()*choices.length)]?.id||'projects'
 }
 function buttonState(btn,id){
  const active=saved.has(id),label=active?'Remove from saved':'Save for later';
  btn.setAttribute('aria-pressed',String(active));btn.title=label;btn.setAttribute('aria-label',label);
  if(btn.lastElementChild?.tagName==='SPAN')btn.lastElementChild.textContent=active?'Saved':'Save'
 }
 function paintBookmarks(){
  count();
  for(const btn of document.querySelectorAll('[data-keep]'))buttonState(btn,btn.dataset.keep)
 }
 function toggle(id){
  if(!byId.has(id))return;
  syncSaved();
  if(saved.has(id))saved.delete(id);else saved.add(id);
  save('Saved',JSON.stringify([...saved]));paintBookmarks()
 }
 function extract(id){
  const item=byId.get(id);
  const quote='Decline is mostly experienced as admin.';
  if(id==='why-empires'&&proseText(item).includes(quote))return '“'+quote+'”';
  return item.subtitle||item.date
 }
 function art(e){return media(e,e.kind!=='Essay')||''}
 const featured=new Set();
 function rest(all){return [...all.filter(e=>!featured.has(e.id)),...all.filter(e=>featured.has(e.id))]}
 function fresh(){
  const lead=posts.find(e=>e.kind==='Essay'),note=posts.find(e=>e.kind==='Note');
  const game=games[0],long=byId.get('three-hour-films'),short=byId.get('last-light');
  for(const e of [lead,note,game,...(long&&short?[long,short]:[])])if(e)featured.add(e.id);
  const arrow=icon('ar'),burst=icon('star');
  const leadHtml=lead?'<article class="lead"><div class="kicker"><b>'+esc(lead.topic)+'</b>'+burst+(isShort(lead)?'30-sec read':(lead.minutes||1)+' min read')+burst+'By Mudit</div>'+
    '<a class="headline" href="'+hrefFor(lead.id)+'"><h3>'+esc(lead.title)+'</h3>'+art(lead)+'</a>'+
    '<div class="end"><blockquote>'+esc(extract(lead.id))+'</blockquote><a class="redlink" href="'+hrefFor(lead.id)+'">'+(lead.project?'View project':lead.book?'Read review':'Read article')+' '+arrow+'</a></div></article>':'';
  let side='';
  if(note){
   const pigeon=note.id==='2026-11-21',to=byId.get(note.related)||note;
   const label=pigeon&&to!==note?'My official statement':to!==note?'The follow-up':'Read thought';
   const full=proseText(note);
   const quote=full.length<=190?full:full.slice(0,186).replace(/\s+\S*$/,'')+'…';
   side='<article class="quick-note"><a class="bird" href="'+hrefFor(note.id)+'"><span class="flag">A quick thought</span>'+art(note)+'</a>'+
    '<div class="words"><blockquote>'+esc(quote).replace(/owes you money\.$/,'<em>owes you money.</em>')+'</blockquote><a class="follow" href="'+hrefFor(to.id)+'">'+label+' '+arrow+'</a></div></article>'
  }
  if(game)side+='<section class="pick"><div class="ticker"><h3>In the arcade</h3><a href="/#games">All '+games.length+' games '+arrow+'</a></div>'+
   '<a class="play-pick" aria-label="Play '+esc(game.title)+'" href="'+hrefFor(game.id)+'">'+art(game)+'</a></section>';
  let html='<div class="spread">'+leadHtml+(side?'<aside>'+side+'</aside>':'')+'</div>';
  if(long&&short)html+='<div class="ticketname">'+burst+'<h3>Double feature</h3><div class="rule"></div></div>'+
   '<div class="pass"><a href="'+hrefFor(long.id)+'">'+art(long)+'<div><span>Read the article</span><h4>'+esc(long.title)+'</h4></div></a>'+
   '<div class="split"></div><a href="'+hrefFor(short.id)+'">'+art(short)+'<div><span>Only got 45 seconds?</span><h4>Watch '+esc(short.title)+' '+icon('up')+'</h4></div></a></div>';
  return html
 }
 // Short pieces flow down one page, without repeating article titles as text.
 function stream(){
  const items=posts.filter(isShort).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  return '<h2 id="panelTitle">30-sec reads</h2><p class="stream-intro">One thought at a time. Keep scrolling.</p>'+
   items.map(e=>{
    const body=e.body||[e.title,e.subtitle,e.extra].filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');
    // The permanent reader owns any document-scoped anchors and footnotes.
    const html=body.replace(/\bid="([^"]+)"/g,'id="quick-'+e.id+'-$1"').replace(/href="#([^"]+)"/g,'href="'+hrefFor(e.id).split('#')[0]+'#$1"');
    return '<article class="brief" data-brief="'+e.id+'"><div class="eyebrow">'+topicLink(e.topic)+'<span>'+e.date+'</span></div>'+
      (e.kind==='Essay'?'<h3><a href="'+hrefFor(e.id)+'">'+esc(e.title)+'</a></h3>':'')+
      '<div class="prose">'+html+'</div><div class="brief-end"><a href="'+hrefFor(e.id)+'">Open '+labelFor(e).toLowerCase()+' '+icon('up')+'</a>'+
      '<button data-keep="'+e.id+'">'+icon('bookmark')+'<span>Save</span></button></div></article>'
   }).join('')+'<div class="next"><a href="/#archive">Browse the archive '+icon('ar')+'</a></div>'
 }
 function list(id){
  const collection=id==='saved'?[...saved].reverse().map(key=>byId.get(key)).filter(Boolean):recent;
  const title=id==='saved'?'Saved':'New since your last visit';
  const intro=id==='saved'?(collection.length?'Saved on this device.':'Tap the bookmark in a piece to keep it on this device.'):collection.length?'':'You’re all caught up.';
  return '<h2 id="panelTitle">'+title+'</h2><p class="stream-intro">'+intro+'</p>'+collection.map(e=>
   '<div class="saved-row"><a href="'+hrefFor(e.id)+'"><small>'+labelFor(e)+' / '+esc(detailFor(e)||e.topic)+'</small>'+esc(e.title)+'</a>'+
   (id==='saved'?'<button class="iconbtn" data-keep="'+e.id+'">'+icon('bookmark')+'</button>':'')+'</div>').join('')+
   '<div class="links"><a href="/#quick-reads">30-sec reads</a><a href="/#archive">Full archive</a></div>'
 }
 function next(e){
  const pairs={'why-empires':'every-map','every-map':'why-empires','three-hour-films':'last-light','last-light':'three-hour-films','dark-sky':'event-horizon','stoics-notifications':'printing-press-ai','printing-press-ai':'stoics-notifications','middlemarch':'2026-09-05','2026-09-05':'middlemarch'};
  const other=posts.filter(p=>p.id!==e.id);
  const section=sectionOf(e);
  const browse='<a href="'+hrefFor(section)+'">'+collectionLabels[section]+'</a>';
  const match=byId.get(e.related)||byId.get(pairs[e.id])||channels.find(c=>c.id===pairs[e.id])||other.find(p=>p.topic===e.topic)||other.find(p=>p.kind===e.kind)||other[0];
  const label=match?.id==='last-light'?'Only got 45 seconds?':match?.id==='event-horizon'?'Switch on EMP TV':e.related?(e.id.endsWith('-2')?'First thought':'Follow-up'):'Read next';
  return '<div class="next">'+(match?'<span>'+label+'</span><a href="'+hrefFor(match.id)+'">'+esc(match.title)+' '+icon('ar')+'</a>':'')+
    '<div class="links">'+browse+'<a href="/#quick-reads">30-sec reads</a><a href="/#saved">Saved</a><a href="/#archive">Archive</a></div></div>'
 }
 const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 let index;
 function search(raw){
  if(!index)index=entries.concat(channels).map(e=>({
   e,title:norm(e.title),tags:norm(tags[e.id]||''),meta:norm([e.topic,e.kind==='Project'?'':e.kind,labelFor(e),
     e.kind==='EMP TV'?'':collectionLabels[sectionOf(e)],detailFor(e)].join(' ')),
   body:norm((e.subtitle||'')+' '+proseText(e))
  }));
  const q=norm(raw),terms=q.split(' ');
  if(!q)return raw.trim()?[]:entries;
  function match(str,term,score){
   if(!str)return 0;
   if((' '+str+' ').includes(' '+term+' '))return score;
   return term.length>=3&&(' '+str).includes(' '+term)?score*.55:0
  }
  return index.map(({e,title,tags,meta,body})=>{
   let score=title===q?500:0;
   for(const term of terms){
    const n=Math.max(match(title,term,100),match(tags,term,80),match(meta,term,45),match(body,term,20));
    if(!n)return null;
    score+=n
   }
   return {e,score}
  }).filter(Boolean).sort((a,b)=>b.score-a.score).map(hit=>hit.e)
 }
 return {syncSaved,rest,isShort,saved,recent,channelNames,fresh,stream,list,next,mark,random,search,paintBookmarks,toggle}
})();
