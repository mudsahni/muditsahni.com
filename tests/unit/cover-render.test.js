import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

// Run the production cover, including layout, raster checks, scheduling,
// lifecycle listeners and retries. Model a silent image-copy failure:
// lineCap and isContextLost() are unchanged but no ink reaches the stage.
const script = readFileSync('edition/static/cover.js','utf8')
function cover() {
  const elements = {}, frames = new Map(), timers = new Map()
  let green=0, pasta=0, longest=0, token=0, now=1, printed=false, checks=0, clears=0, art, size=393, resize
  const faults={blank:false,lost:false,denied:false}
  class Events {
    events={}
    addEventListener(name,call){this.events[name]=call}
    emit(name,event={}){this.events[name]?.(event)}
  }
  class Image extends Events {
    constructor(){super();art=this}
    naturalWidth=1792
    complete=true
  }
  class Path2D {
    xs=[]
    ys=[]
    moveTo(x,y){this.xs.push(x);this.ys.push(y)}
    lineTo(x,y){this.moveTo(x,y)}
    bezierCurveTo(a,b,c,d,x,y){this.moveTo(x,y)} closePath(){} arc(){} ellipse(){}
  }
  const pen={
    beginPath(){}, save(){}, restore(){}, scale(){}, translate(){}, rotate(){},
    transform(){}, setTransform(){}, clip(){}, fill(){}, stroke(){}, arc(){},
    fillText(){}, strokeText(){}, clearRect(){}, ellipse(){}, createPattern(){},
    createLinearGradient(){return {addColorStop(){}}}
  }
  const ctx={
    ...pen,
    stroke(p){
      // One golden undercoat per distinct pasta stroke.
      if(this.strokeStyle!=='#d5570a')return
      pasta++
      const range=values=>Math.max(...values)-Math.min(...values)
      const span=Math.max(range(p.xs),range(p.ys))
      assert(Number.isFinite(span))
      longest=Math.max(longest,span)
    },
    clearRect(x,y,w,h){
      assert.deepEqual([x,y,w,h],[0,0,stage.width,stage.height])
      printed=false;green=pasta=longest=0;clears++
    },
    isContextLost(){return faults.lost},
    drawImage(source,sx,sy,w,h){
      assert.equal(source,art,'the frame must not depend on copying detached canvases')
      if(sy===560&&w===448)green++
      assert(!(sy===1082&&w===427),'the old pasta bundle must not be stamped over the lettering')
      if(sx===0 && sy===0 && w===1668 && h===560 && !faults.blank) printed=true
    },
    getImageData(){
      checks++
      if(faults.denied)throw Object.assign(new Error(),{name:'SecurityError'})
      return {data:[0,0,0,printed?255:0]}
    }
  }
  function el(id) {
    const classes=new Set()
    return elements[id]??=Object.assign(new Events(),{
      style:{}, classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),
        contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)},
      querySelector:()=>el('icon-'+id),closest:()=>el('toolbar'),setAttribute(){},
      getContext:()=>id==='cosmos'?ctx:pen,
      getBoundingClientRect:()=>({top:id==='universe'?0:732,left:0,
        width:id==='universe'?size:44,height:id==='universe'?size*(size<=716?1030/720:685/1440):44})
    })
  }
  const stage=el('cosmos'), sky=el('coverSky'), window=new Events()
  stage.parentElement=el('universe')
  Object.assign(sky,{naturalWidth:1224,naturalHeight:1751,complete:true})
  const document=Object.assign(new Events(),{documentElement:el('html'),getElementById:el,
    createElement:()=>({getContext:()=>pen})})
  class Observer{observe(){}}
  function pop(queue){
    assert.equal(queue.size,1)
    const [key,call]=queue.entries().next().value
    queue.delete(key)
    call(now+=100)
  }
  runInNewContext(script,{
    get innerWidth(){return size},devicePixelRatio:3,document,window,Image,Path2D,console,
    matchMedia:()=>({matches:size<=716}), getComputedStyle:()=>({getPropertyValue:()=>'#fff1d2'}),
    MutationObserver:Observer, IntersectionObserver:Observer,
    ResizeObserver:class extends Observer{constructor(fn){super();resize=fn}},
    requestAnimationFrame(fn){assert.equal(frames.size,0);frames.set(++token,fn);return token},
    cancelAnimationFrame:n=>frames.delete(n),
    setTimeout(fn){timers.set(++token,fn);return token},clearTimeout:n=>timers.delete(n)
  })
  art.emit('load')
  const live=()=>stage.classList.contains('live')
  function advance(n){for(let i=0;i<n;i++)pop(frames)}
  return {el,stage,sky,window,document,live,frames,timers,faults,advance,retry:()=>pop(timers),
    stats:()=>({checks,clears,green,pasta,longest}),resize(w){size=w;resize([{contentRect:{width:size}}])}}
}

test('every frame clears the entire foreground and keeps it above the caption',()=>{
  const c=cover()
  assert(c.live())
  assert.equal(c.stage.width,1080)
  assert.equal(c.stage.height,1545)
  c.advance(600)
  assert.equal(c.stats().clears,601)
  assert(c.stats().checks>20 && c.stats().checks<40)
  assert.equal(c.frames.size,1)
  assert.equal(c.timers.size,0)
})

test('the bite runs once and all four letters remain on stage until an explicit replay',()=>{
  const c=cover()
  assert.equal(c.stats().pasta,21)
  c.advance(105)
  for(let i=0;i<430;i++){
    c.advance(1)
    assert(c.live())
    assert.equal(c.stats().green,4)
    assert.equal(c.stats().pasta,0)
  }
  for(let i=0;i<5;i++){
    c.el('encore').onclick()
    assert.equal(c.stats().pasta,21)
    c.advance(102)
    assert(c.live())
    assert.equal(c.stats().green,4)
  }
})

test('the lettering unwinds into long strands before the green splash on both layouts',()=>{
  for(const width of [393,1280]){
    const c=cover()
    if(width>716){
      c.resize(width)
      Object.assign(c.sky,{naturalWidth:2016,naturalHeight:959})
      c.sky.emit('load')
    }
    assert(c.stats().longest<180)
    c.advance(34)
    const bite=c.stats()
    assert(bite.pasta>0 && bite.pasta<21)
    assert(bite.longest>300)
    assert.equal(bite.green,0)
    c.advance(12)
    assert.equal(c.stats().pasta,0)
    assert.equal(c.stats().green,0)
    c.advance(15)
    assert.equal(c.stats().green,4)
    assert(c.live())
  }
})

test('silent loss during the settled title shows the print, then restores one animation loop',()=>{
  const c=cover()
  c.advance(168)
  c.faults.blank=true
  for(let i=0;i<23 && c.live();i++)c.advance(1)
  assert(!c.live())
  assert.equal(c.frames.size,0)
  c.retry()
  assert(!c.live())
  c.faults.blank=false
  c.retry()
  assert(c.live())
  assert(c.stage.width<1080)
  c.advance(60)
  assert.equal(c.timers.size,0)
})

test('permanent loss stops retrying and a true restore respects the pause button',()=>{
  const c=cover()
  c.el('coverPause').onclick()
  c.faults.lost=true
  c.stage.emit('contextlost')
  for(let i=0;i<3;i++)c.retry()
  assert(!c.live())
  assert.equal(c.timers.size+c.frames.size,0)
  c.faults.lost=false
  c.stage.emit('contextrestored')
  assert(c.live())
  assert.equal(c.frames.size,0)
  c.el('coverPause').onclick()
  c.advance(1)
})

test('visibility and page cache restore reset the travelling star and preserve one clock',()=>{
  const c=cover()
  c.advance(39)
  const marker=c.el('icon-lucky')
  assert(marker.style.transform)
  c.document.hidden=true;c.document.emit('visibilitychange')
  c.window.emit('pagehide')
  assert.equal(marker.style.transform,'')
  assert(!c.live())
  assert.equal(c.frames.size,0)
  c.document.hidden=false;c.document.emit('visibilitychange')
  c.window.emit('pageshow',{persisted:true})
  c.advance(31)
  assert(c.live())
  assert.equal(marker.style.transform,'')
})

test('orientation change waits for the matching sky and tolerates blocked pixel reads',()=>{
  const c=cover()
  c.resize(1024)
  assert(!c.live())
  Object.assign(c.sky,{naturalWidth:2016,naturalHeight:959})
  c.faults.denied=true
  c.sky.emit('load')
  assert(c.live())
  assert(c.stage.width>c.stage.height)
  c.advance(25)
})
