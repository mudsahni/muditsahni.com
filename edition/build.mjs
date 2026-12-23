// Bind the illustrated edition to Astro's published output. The complete RSS
// list is the index, so the home page limit never drops an older article.
import assert from 'node:assert/strict'
import {cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {parse} from 'node-html-parser'

const out=process.argv[2]
assert(['dist','dist-test'].includes(out))
const read=path=>readFileSync(path,'utf8')
const html=path=>parse(read(out+'/'+path+'index.html'))
const write=(path,s)=>writeFileSync(out+'/'+path,s)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const rss=parse(read(out+'/rss.xml'))
const origin=new URL(html('').querySelector('link[rel=canonical]').getAttribute('href')).origin
const byId=new Map(html('notes/').querySelectorAll('article[id]').map(n=>[n.id,n]))
const lineup=JSON.parse(read('edition/lineup.json'))
const dated=[]
for(const item of rss.querySelectorAll('item')){
  const url=new URL(item.querySelector('guid').text)
  assert.equal(url.origin,origin)
  const note=url.pathname==='/notes/'
  const id=note?url.hash.slice(1):url.pathname.split('/')[2]
  assert(/^[a-z0-9_-]+$/i.test(id),'Invalid archive slug '+id)
  const article=note?byId.get(id):html('essays/'+id+'/').querySelector('article.essay')
  assert(article,'Missing entry '+id)
  const topic=article.querySelector('.topic').text.trim()
  const iso=article.querySelector('time').getAttribute('datetime')
  const [y,m,d]=iso.split('-')
  const date=Number(d)+' '+'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(m)-1]+' '+y
  const entry={id,topic,date,kind:note?'Note':'Essay'}
  const prose=article.querySelector(note?'.note-body':'.prose')
  // The reader uses the endnotes and the original fragment IDs.
  for(const aside of prose.querySelectorAll('aside.sidenote'))aside.remove()
  if(note){
    const paragraphs=prose.querySelectorAll('p').map(p=>p.text.trim()).filter(Boolean)
    const first=paragraphs.shift()||prose.text.trim()||'Photo · '+date
    const title=first.split(/(?<=[.!?])\s+/)[0]
    entry.title=title.length>140?title.slice(0,137).trimEnd()+'…':title
    entry.subtitle=first.slice(title.length).trim()||paragraphs.shift()||''
    if(entry.subtitle.length>190)entry.subtitle=entry.subtitle.slice(0,187).trimEnd()+'…'
    entry.extra=paragraphs.join(' ')
    entry.quote=true
    // Keep rich Markdown, links and images intact in the full reader.
    if(prose.querySelector('a, img, em, strong, code, ul, ol, br, blockquote, pre, table')||
       title.length>140||entry.subtitle.endsWith('…')||paragraphs.length>1||!prose.querySelector('p')){
      entry.body=prose.innerHTML
    }
  }else{
    for(const field of ['book','author','project']){
      const value=article.getAttribute('data-'+field)
      if(value)entry[field]=value
    }
    entry.title=article.querySelector('h1').text.trim()
    entry.subtitle=article.querySelector('.standfirst').text.trim()
    entry.minutes=parseInt(article.querySelector('.side span').text,10)
    entry.body=prose.innerHTML
  }
  dated.push(entry)
}

// New posts lead the issue. A deleted or unpublished post must never be
// resurrected by the art direction in lineup.json.
const posts=new Map(dated.map(e=>[e.id,e]))
const pinned=new Set(lineup.map(e=>e.id))
const entries=dated.filter(e=>!pinned.has(e.id))
for(const card of lineup){
  if(card.kind==='Project')entries.push(card)
  else if(posts.has(card.id)){
    const e={...posts.get(card.id),...card}
    if(e.art!=null)delete e.quote
    if(!posts.has(e.related))delete e.related
    entries.push(e)
  }
}
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length,'Duplicate post or project slug')
const routes=read('edition/routes.js')
const archive='const entries = '+JSON.stringify(entries)+';\n'+routes
const {locations,hrefFor,pageAt,topics,descriptions,groups,groupOf,inSection,collectionLabels,labelFor,detailFor}=
  runInNewContext(archive+'\n;({locations,hrefFor,pageAt,topics,descriptions,groups,groupOf,inSection,collectionLabels,labelFor,detailFor})')
const urls=Array.from(rss.querySelectorAll('item guid'),n=>n.text)
assert.deepEqual(dated.map(e=>origin+hrefFor(e.id)),urls,'RSS permalinks must resolve')
cpSync('edition/static',out,{recursive:true})
// The original film travels in parts so it fits the repository uploader.
// Only the joined, byte-checked MP4 is served by Pages.
const film=Buffer.concat(readdirSync('edition/film').filter(p=>p.startsWith('Last-Light.part')).sort().map(f=>readFileSync('edition/film/'+f)))
assert.equal(createHash('sha256').update(film).digest('hex'),'919c30cfbd01482f1380b5e9a9579ae650c30bb2d0018a989bd5508cf6ceab9d','Incomplete Last Light source')
write('films/Last-Light.mp4',film)
write('archive.js',archive)
const version=createHash('sha256').update(archive).digest('hex').slice(0,12)
const link=(id,title)=>'<a href="'+hrefFor(id)+'">'+esc(title)+'</a>'
const sectionLink=id=>link(id,collectionLabels[id])
const navigation=Object.entries(groups).map(([id,children])=>
  '<div class="nav-group">'+sectionLink(id)+'<div class="subnav">'+children.map(sectionLink).join('')+'</div></div>'
).join('')
const shell=read('edition/shell.html')
  .replace('<!-- Collections -->',navigation)
  // If the last history post is unpublished, keep the Colosseum useful.
  .replace('href="/topics/history/" aria-label="Colosseum, explore history" data-label="History"',
    match=>topics.includes('History')?match:'href="/topics/" aria-label="Colosseum, browse topics" data-label="All topics"')
  .replace(/archive\.js\?v=\w+/,'archive.js?v='+version)
const links='<div class="links"><a href="/">Home</a><a href="/read/">Read</a><a href="/experience/">Experience</a><a href="/learn/">Learn</a><a href="/topics/">Topics</a><a href="/about/">About</a></div>'
const paragraph=s=>s?'<p>'+esc(s)+'</p>':''
const card=e=>'<article id="'+e.id+'"><div class="meta"><b>'+labelFor(e)+'</b><span>'+esc(e.topic)+'</span>'+(e.date||'')+'</div>'+paragraph(detailFor(e))+
  (e.kind==='Note'&&e.body?link(e.id,e.date)+'<div class="prose">'+e.body+'</div>':
  '<h2>'+link(e.id,e.title)+'</h2>'+paragraph(e.subtitle)+paragraph(e.extra))+'</article>'
const collectionDescriptions={
  read:'Browse articles, short thoughts and book reviews by Mudit Sahni.',
  essays:'Longer pieces about history, science, technology, films and life.',
  notes:'Short thoughts, observations and passing questions.',
  'book-reviews':'Books I’ve read and what stayed with me.',
  experience:'Play the games, watch the films and explore what I’m building.',
  'arcade-list':'Choose a game from the Eat My Puke arcade.',
  videos:'Short films and experiments in animation.',
  projects:'Things I’m making, from work in progress to finished experiments.'
}
function layout(id){
  const e=posts.get(id)
  if(e)return [e.title,'<p class="eyebrow">'+labelFor(e)+' / '+esc(e.topic)+' / '+e.date+'</p>'+paragraph(detailFor(e))+paragraph(e.subtitle)+'<div class="prose">'+e.body+'</div>',e.subtitle]
  if(id==='about')return ['About',html('about/').querySelector('main').innerHTML]
  if(id==='topics')return ['Topics','<div class="topiclinks">'+topics.map(t=>link('topic-'+t.toLowerCase(),t)).join('')+'</div>']
  const topic=topics.find(t=>id==='topic-'+t.toLowerCase())
  const list=id==='home'?entries:entries.filter(e=>topic?e.topic===topic:inSection(e,id))
  const title=topic||collectionLabels[id]||'Eat My Puke'
  const group=groupOf(id)
  const subnav=group?'<div class="links">'+groups[group].map(sectionLink).join('')+'</div>':''
  return [title,subnav+list.map(card).join('\n'),descriptions[topic]||collectionDescriptions[id]]
}
const paths=[]
const standalone=entries.filter(e=>e.standalone).map(e=>e.standalone)
for(const [id,path] of locations){
  assert.equal(pageAt(new URL(path,origin)),id)
  if(path.includes('#'))continue
  assert(/^\/(?:[a-z0-9_-]+\/)*$/i.test(path))
  paths.push(path)
  if(standalone.includes(path)){
    assert(existsSync(out+path+'index.html'),'Missing standalone project '+path)
    continue
  }
  const [title,body,description]=layout(id)
  const name=esc(title)+(id==='home'?'':' · Eat My Puke')
  const canonical=origin+path
  const head='<title>'+name+'</title>\n<link rel="canonical" href="'+canonical+'">\n'+
    '<meta property="og:url" content="'+canonical+'"><meta property="og:title" content="'+name+'">'
  const fallback='<noscript><section class="print-reader"><h1>'+esc(title)+'</h1>'+links+body+'</section></noscript>'
  let page=shell.replace('<title>Eat My Puke</title>',()=>head).replace('<!-- Reading copy -->',()=>fallback)
  if(description)page=page.replace(/<meta name="description".*?>/,()=>'<meta name="description" content="'+esc(description)+'">')
  mkdirSync(out+path,{recursive:true})
  write(path.slice(1)+'index.html',page)
}
// Learn pages are built by Astro, then dressed in the same stylesheets, header and footer.
const lessons=existsSync(out+'/learn')?readdirSync(out+'/learn',{recursive:true}).filter(f=>f.endsWith('index.html')).sort()
  .map(f=>('/learn/'+f).replaceAll('\\','/').replace(/index\.html$/,'')):[]
const cut=(pattern,name)=>{const found=shell.match(pattern);assert(found,'The shell has no '+name);return found[0]}
const parts={
  styles:['style','fresh','sections'].map(name=>cut(new RegExp('<link rel="stylesheet" href="/'+name+'\\.css[^>]*>'),name+'.css')).join('\n'),
  header:cut(/<svg [^>]*class="sprite"[\s\S]*?<\/svg>/,'icons')+'\n'+
    cut(/<header id="top">[\s\S]*?<\/header>/,'header').replace('href="/learn/"','href="/learn/" aria-current="page"'),
  // The drawn planet and the motion switch belong to the full edition's scripts.
  footer:cut(/<footer>[\s\S]*?<\/footer>/,'footer').replace(/<canvas[\s\S]*?<\/canvas>/,'').replace(/<button id="motion">.*?<\/button>/,'')
    .replace(/<button class="seconds"[^>]*>/,'<button class="seconds" aria-label="Seconds? Open another problem" title="Another problem">')
}
for(const path of lessons){
  const file=path.slice(1)+'index.html'
  let page=read(out+'/'+file)
  for(const [name,part] of Object.entries(parts)){
    const slot='<!-- Site '+name+' -->'
    assert(page.includes(slot),file+' has no place for the site '+name)
    page=page.replace(slot,()=>part)
  }
  write(file,page)
}
assert(lessons.includes('/learn/coding/')&&lessons.includes('/learn/system-design/'),'Missing Learn section')
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  [...paths,...lessons].map(p=>'<url><loc>'+origin+p+'</loc></url>').join('\n')+'\n</urlset>\n')

// Check the deployable output, including pages reached by a direct request.
assert(existsSync(out+'/midnight/index.html'),'Missing Midnight Run')
assert(existsSync(out+'/art/midnight-run.webp'),'Missing Midnight Run poster')
for(const file of readdirSync(out,{recursive:true}).filter(f=>f.endsWith('.html'))){
  const page=read(out+'/'+file)
  if(file==='midnight/index.html'||standalone.some(path=>('/'+file.replaceAll('\\','/')).startsWith(path))){
    // Standalone experiences load their own styles and scripts relative to the document.
    for(const node of parse(page).querySelectorAll('script[src], link[href], img[src]')){
      const ref=new URL(node.getAttribute('src')||node.getAttribute('href'),origin+'/'+file)
      if(ref.origin===origin)assert(existsSync(out+decodeURI(ref.pathname)),file+' points to missing '+ref.pathname)
    }
  }else if(file.replaceAll('\\','/').startsWith('learn/')){
    assert(page.includes('aria-label="Main navigation"'),file)
  }else assert(file==='404.html'?page.includes('href="/#archive"'):page.includes('/archive.js?v='+version)&&page.includes('class="print-reader"'),file)
  assert(!page.includes('class="masthead"'),file)
  for(const [,ref] of page.matchAll(/(?:src|href)="(\/[^"?#]*)/g)){
    if(!ref.startsWith('//'))assert(existsSync(out+decodeURI(ref)),file+' points to missing '+ref)
  }
}
if(out==='dist-test'){
  assert.equal(dated.length,14)
  const review=read(out+'/book-reviews/index.html')
  assert(review.includes('Middlemarch by George Eliot'))
  assert(review.includes('href="/essays/middlemarch/"'))
  assert(!read(out+'/essays/index.html').includes('href="/essays/middlemarch/"'))
  assert(read(out+'/projects/index.html').includes('In progress'))
  assert(read(out+'/projects/index.html').includes('href="/projects/umbra/"'))
  assert(read(out+'/projects/umbra/index.html').includes('href="./courtyard.html"'))
  assert(read(out+'/experience/index.html').includes('href="/essays/printing-press-ai/"'))
  assert(!read(out+'/read/index.html').includes('href="/essays/printing-press-ai/"'))
  assert(!archive.includes('An unfinished draft'))
  assert(posts.get('why-empires').body.includes('silver wash'))
  assert(posts.get('why-empires').body.includes('A red square'))
  assert.equal(posts.get('2026-11-12-0915').date,'12 Nov 2026')
}
console.log('Space Age edition · '+(paths.length+lessons.length)+' pages · '+dated.length+' published posts · '+(entries.length-dated.length)+' games, videos and interactive projects')
