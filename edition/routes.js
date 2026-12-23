// Public formats are independent of Markdown storage, topics and permalinks.
const groups={read:['essays','notes','book-reviews'],experience:['arcade-list','videos','projects']}
const collectionLabels={
 read:'Read',essays:'Articles',notes:'Thoughts','book-reviews':'Book reviews',
 experience:'Experience','arcade-list':'Games',videos:'Videos',projects:'Projects'
}
const itemLabels={essays:'Article',notes:'Thought','book-reviews':'Book review','arcade-list':'Game',videos:'Video',projects:'Project'}
function sectionOf(e){
 if(e.book)return 'book-reviews'
 if(e.project)return 'projects'
 if(e.kind==='Note')return 'notes'
 if(e.kind==='Essay')return 'essays'
 if(e.topic==='Arcade')return 'arcade-list'
 return e.film?'videos':'projects'
}
function labelFor(e){return e.kind==='EMP TV'?e.kind:itemLabels[sectionOf(e)]}
function groupOf(id){return Object.keys(groups).find(key=>key===id||groups[key].includes(id))}
function inSection(e,id){const section=sectionOf(e);return section===id||groupOf(section)===id}
function detailFor(e){return e.book?e.book+' by '+e.author:e.project||''}
const sections=[...Object.keys(collectionLabels),'about','topics']
const topics=Array.from(new Set(entries.map(e=>e.topic))).sort()
const locations=new Map([['home','/'],['archive','/#archive'],['games','/#games']])
const tvRoutes=['emp-tv','event-horizon','atomic-time','last-light-tv','midnight-fm']
for(const id of ['search','quick-reads','saved','fresh','cover','new-posts',...tvRoutes])locations.set(id,'/#'+id)
// The existing #games shortcut still opens the arcade overlay.
for(const section of sections)locations.set(section,section==='arcade-list'?'/games/':'/'+section+'/')
for(const topic of topics)locations.set('topic-'+topic.toLowerCase(),'/topics/'+topic.toLowerCase()+'/')
for(const e of entries)locations.set(e.id,e.standalone||(e.kind==='Essay'?'/essays/'+e.id+'/':e.kind==='Note'?'/notes/#'+e.id:'/#'+e.id))
function hrefFor(id){return locations.get(id)||'/#'+id}
function pageAt(url){
 const hash=url.hash.slice(1)
 if(hash==='main')return 'archive'
 if(hash&&(locations.has(hash)||hash==='search'))return hash
 const path=url.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/')
 for(const [name,addr] of locations)if(addr===path)return name
 return 'home'
}
const descriptions={
 History:'Empires, maps and the long view',World:'News and global events, slightly after the fact',
 Ideas:'Philosophy, mostly amateur',Science:'Things that are true whether or not we like it',
 Technology:'Machines and what they do to us',Cinema:'Films, defended and attacked',
 Books:'Reviews and thoughts on books',Nonsense:'Stupid things, taken seriously'
}
