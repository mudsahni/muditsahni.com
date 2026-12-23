import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { parse } from 'node-html-parser'
import { test, expect } from 'vitest'

const routes = readFileSync('edition/routes.js', 'utf8')
const reader = readFileSync('edition/static/reading.js', 'utf8')
const projects = JSON.parse(readFileSync('edition/lineup.json', 'utf8')).filter(e => e.kind)
const post = (id, title, body = '') => ({id, title, body, kind:'Essay', topic:'History', date:'2 Dec 2026'})
function issue(posts, store = new Map()) {
  const scope = {
    entries: [...posts,...projects], history:{}, icon:()=>'', media:()=>'', esc:s=>s,
    document: {
      querySelectorAll: () => [],
      createElement: () => ({ set innerHTML(value){this.content = parse(value)} })
    },
    localStorage:{getItem: key => store.get(key)},
    save: (key,value) => store.set('emp'+key, value)
  }
  return runInNewContext(routes+'\n'+reader+'\n;({reading,hrefFor,pageAt})',scope)
}

test('AI ranks its title first and avoids incidental substring matches',()=>{
  const {reading} = issue([post('empire','Britain'),post('ai','The printing press and AI')])
  expect(reading.search('AI').map(e=>e.id)).toEqual(['ai'])
  expect(reading.search('!!!')).toHaveLength(0)
})
test('arcade aliases and individual TV channel links resolve',()=>{
  const {reading,hrefFor,pageAt} = issue([])
  for(const [query,id] of Object.entries({Beatles:'abbey-roadkill', dinosaur:'meteor-dash',
     Scarface:'double-shot', Elvis:'riff-mortis','midnight fm':'midnight-fm',atom:'atomic-time'})){
    expect(reading.search(query)[0]?.id).toBe(id)
    expect(pageAt(new URL(hrefFor(id),'https://eatmypuke.com'))).toBe(id)
  }
  for(const id of ['quick-reads','fresh','saved','new-posts','last-light-tv','event-horizon','cover']){
    expect(pageAt(new URL(hrefFor(id),'https://eatmypuke.com'))).toBe(id)
  }
})
test('Midnight Run leads the arcade and search distinguishes the game from Midnight FM',()=>{
  const {reading,hrefFor,pageAt}=issue([])
  const games=projects.filter(e=>e.topic==='Arcade')
  const shelf=parse(readFileSync('edition/shell.html','utf8')).querySelector('#games .shelf')
  expect(shelf.querySelectorAll('a').map(a=>a.getAttribute('href'))).toEqual(games.map(e=>hrefFor(e.id)))
  expect(shelf.querySelector('a[autofocus]').getAttribute('href')).toBe('/#midnight-run')
  expect(reading.fresh()).toContain('aria-label="Play Midnight Run" href="/#midnight-run"')
  for(const query of ['Midnight Run','Baby','1967 Impala','driving','ghost car']){
    expect(reading.search(query)[0]?.id).toBe('midnight-run')
  }
  expect(reading.search('Midnight FM')[0]?.id).toBe('midnight-fm')
  expect(pageAt(new URL('https://eatmypuke.com/#midnight-run'))).toBe('midnight-run')
})
test('the stream counts the actual prose and published follow-ups win',()=>{
  const brief=post('every-map','Maps','<p>'+('word '.repeat(100))+'</p>')
  const lead=post('why-empires','Why empires','<p>'+('word '.repeat(101))+'</p>')
  const {reading}=issue([lead,brief])
  expect(reading.isShort(brief)).toBe(true)
  expect(reading.isShort(lead)).toBe(false)
  expect(reading.next(lead)).toContain('/essays/every-map/')
  expect(issue([lead]).reading.next(lead)).not.toContain('/essays/every-map/')
})
test('two tabs save to the same shelf, unpublished posts stay gone',()=>{
  const entries=[post('first','First'),post('second','Second')]
  const store=new Map()
  const a=issue(entries,store),b=issue(entries,store)
  a.reading.toggle('first')
  b.reading.toggle('second')
  expect([...b.reading.saved]).toEqual(['first','second'])
  expect([...issue(entries.slice(1),store).reading.saved]).toEqual(['second'])
})
test('an unpinned note includes more than its first sentence and the lead is fresh',()=>{
  const note={...post('today','First sentence.'),kind:'Note',subtitle:'Second sentence.'}
  const lead=post('cinema','New feature')
  const {reading}=issue([note,lead])
  const spread=reading.fresh()
  expect(spread).toContain('First sentence. Second sentence.')
  expect(spread).toContain('New feature')
  expect(spread).not.toContain('three-hour-films')
})

test('search finds book titles and authors, and lists each film only once',()=>{
  const review={...post('review','A second reading'),book:'Middlemarch',author:'George Eliot'}
  const {reading}=issue([review])
  for(const query of ['middlemarch','george eliot','book reviews']){
    expect(reading.search(query).map(e=>e.id)).toEqual(['review'])
  }
  expect(reading.search('event horizon').map(e=>e.id)).toEqual(['event-horizon'])
  expect(reading.search('project').map(e=>e.id)).toEqual(['umbra','emp-tv'])
  expect(reading.search('solar eclipse').map(e=>e.id)).toEqual(['umbra'])
  expect(reading.next(review)).toContain('/book-reviews/')
})
