import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

const read = n => readFileSync('edition/static/'+n+'.js','utf8')
const api = runInNewContext(read('kickers-art')+'\n'+read('kickers').split('// Runtime')[0]+
  'return {bout,request,step,cast,loadProgress,duelCode,parseDuel}})();grassKickers')
const {bout,request,step,cast,loadProgress,duelCode,parseDuel}=api
function stage(id=0) {
  const f=bout(id,(id+1)%10,0,7)
  f.hero.x=-87
  f.cpu.x=87
  f.cpu.think=500
  f.cpu.plan='rest'
  return f
}
function run(f,frames,guard=false) {
  for(let j=0;j<frames;j++)step(f,{x:0,guard})
}
test('all ten fighters need a full meter and can spend it once',()=>{
  assert.equal(cast.length,10)
  assert.equal(new Set(cast.map(d=>d[6])).size,10)
  for(let id=0;id<10;id++){
    const f=stage(id)
    request(f.hero,'super')
    run(f,4)
    assert.equal(f.hero.action,null)
    f.hero.power=100
    request(f.hero,'super')
    run(f,65)
    assert.ok(f.cpu.health<100)
    assert.ok(f.hero.power<100)
    assert.equal(f.events.filter(e=>e.type==='super').length,1)
  }
})
test('early guard blocks, precise guard parries and sustained guard loses to a heavy',()=>{
  for(const [move,time,event] of [['jab',20,'block'],['jab',0,'parry'],['heavy',20,'break']]){
    const f=stage()
    run(f,time,true)
    request(f.cpu,move)
    run(f,28,true)
    assert.ok(f.events.some(e=>e.type===event))
    assert.equal(f.hero.health===100,event!=='break')
  }
})
test('three buffered jabs chain into a kick and one KO stays final',()=>{
  const f=stage()
  for(let i=0;i<3;i++){
    request(f.hero,'jab')
    run(f,15)
  }
  assert.ok(f.hero.action.kick)
  assert.equal(f.record,3)
  f.cpu.health=1
  f.hero.power=100
  run(f,23)
  request(f.hero,'super')
  run(f,130)
  assert.equal(f.finish,true)
  assert.equal(f.cpu.health,0)
  assert.equal(f.events.filter(e=>e.type==='ko').length,1)
})
test('duel links reproduce the same inputs across all unique pairings',()=>{
  for(let id=0;id<10;id++)for(let rival=0;rival<10;rival++){
    if(id===rival)continue
    const first=bout(id,rival,rival,id*71+rival)
    function fight(f){
      for(let t=0;t<3600&&!f.finish;t++){
        if(t%15===0)request(f.hero,f.hero.power===100?'super':t%45?'jab':'heavy')
        step(f,{x:0})
        assert.ok(f.hero.x>=-418&&f.cpu.x<=418&&f.cpu.x-f.hero.x>=119.99)
      }
      assert.ok(f.finish)
      return [f.hero.health,f.cpu.health,f.ticks]
    }
    const result=fight(first)
    const d=parseDuel(duelCode(first))
    assert.equal(d.ticks,first.ticks)
    assert.deepEqual(result,fight(bout(d.id,d.rival,d.rank,d.seed)))
  }
  for(const text of ['','110-30-10','011-0-0','007?-5-1','bad'])assert.equal(parseDuel(text),null)
})
test('malformed saves cannot create nonexistent fighters',()=>{
  assert.equal(loadProgress({team:[0,1,99],active:1}).team.length,0)
  assert.equal(loadProgress({team:[1],active:3}).team.length,0)
  assert.equal(loadProgress({team:[0,5,5],active:5}).team.length,2)
})
