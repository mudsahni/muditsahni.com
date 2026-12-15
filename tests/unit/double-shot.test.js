import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

// Exercise the shipped fixed-step simulation without the DOM or sound system.
const src = readFileSync('edition/static/double.js', 'utf8')
const { game, step, move, advance } = runInNewContext(src.split('// Stage')[0]+
  'return {game,step,move,advance}})();doubleShotGame')
function until(g, phase) {
  for (let i = 0; i < 550; i++) {
    if (g.phase===phase) return
    advance(g,step)
  }
  assert.fail('Expected '+phase+', got '+g.phase+' at round '+g.round)
}
function clear(g, late=true) {
  until(g,late?'fly':'warn')
  move(g,g.safe)
  until(g,'impact')
}
test('all 24 volleys leave a reachable lane and lock before Tony moves',()=>{
  for(const n of [.1,.8]){
    const g=game(()=>n)
    for(let i=0;i<24;i++){
      until(g,'warn')
      assert.equal(g.act,Math.floor(i/8))
      assert.ok(g.targets.includes(g.lane))
      assert.ok(!g.targets.includes(g.safe))
      assert.ok(!g.targets.includes(g.bonus))
      const marked=g.targets.slice()
      clear(g)
      assert.deepEqual(g.targets,marked)
      assert.equal(g.round,i+1)
      assert.equal(g.lives,3)
    }
    const score=g.score
    until(g,'won')
    assert.equal(g.score,score+1500)
    assert.equal(g.tips,8)
    assert.equal(g.perfects,24)
    assert.equal(g.beans,3)
    for(let i=0;i<400;i++)advance(g,step)
    assert.equal(g.score,score+1500)
  }
})
test('three beans protect one missed dodge and disappear on use',()=>{
  const g=game()
  for(let i=0;i<3;i++)clear(g,false)
  assert.equal(g.beans,3)
  assert.equal(g.result,'charged')
  assert.equal(g.perfects,0)
  until(g,'warn')
  until(g,'impact')
  assert.equal(g.result,'duck')
  assert.equal(g.beans,0)
  assert.equal(g.lives,3)
  assert.equal(g.streak,0)
  until(g,'fly')
  until(g,'impact')
  assert.equal(g.lives,2)
  assert.equal(g.result,'spill')
})
test('last instant input counts once even while the drawing is still moving',()=>{
  const g=game(()=>.9)
  until(g,'fly')
  while(g.age+step<g.flight)advance(g,step)
  for(const lane of [0,1,0,2,2])move(g,lane)
  advance(g,step)
  assert.equal(g.phase,'impact')
  assert.equal(g.score,300)
  assert.equal(g.perfects,1)
  assert.equal(g.lane,2)
  move(g,0)
  assert.equal(g.lane,2)
  until(g,'warn')
  assert.equal(g.x,2)
})
test('the cash bonus needs three consecutive close shaves and resets after an early move',()=>{
  const g=game()
  for(let i=0;i<2;i++)clear(g)
  clear(g,false)
  clear(g)
  assert.equal(g.run,1)
  assert.equal(g.tips,0)
  clear(g)
  clear(g)
  assert.equal(g.tips,1)
  assert.equal(g.result,'tip')
  assert.equal(g.gain,100+125+150+500)
})
test('ignoring danger ends the game once and replay starts clean',()=>{
  const g=game()
  for(let i=0;i<2000;i++)advance(g,step)
  assert.equal(g.lives,0)
  assert.equal(g.phase,'lost')
  assert.equal(g.round,3)
  assert.equal(g.events.filter(e=>e==='lost').length,1)
  const fresh=game()
  assert.equal(fresh.score,0)
  assert.equal(fresh.lane,1)
  assert.equal(fresh.lives,3)
  assert.equal(fresh.beans,0)
})
