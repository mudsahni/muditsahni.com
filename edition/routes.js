const sections=['essays','notes','projects','about','topics']
const topics=Array.from(new Set(entries.map(e=>e.topic))).sort()
const locations=new Map([['home','/'],['archive','/#archive'],['games','/#games']])
const tvRoutes=['emp-tv','event-horizon','atomic-time','last-light-tv','midnight-fm']
for(const id of ['search','quick-reads','saved','fresh','cover','new-posts',...tvRoutes])locations.set(id,'/#'+id)
for(const section of sections)locations.set(section,'/'+section+'/')
for(const topic of topics)locations.set('topic-'+topic.toLowerCase(),'/topics/'+topic.toLowerCase()+'/')
for(const e of entries)locations.set(e.id,e.kind==='Essay'?'/essays/'+e.id+'/':e.kind==='Note'?'/notes/#'+e.id:'/#'+e.id)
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
 Books:'Literature and other long reads',Nonsense:'Stupid things, taken seriously'
}
