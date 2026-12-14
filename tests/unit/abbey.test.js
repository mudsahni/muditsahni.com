import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

// Run the same timeline, collision checks and handlers as the canvas game.
// Stub only rendering, audio and browser services.
const source = readFileSync('edition/static/abbey.js', 'utf8')
function tour() {
  const localStorage = {}
  const els = {}
  const document = {
    addEventListener() {},
    getElementById(id) {
      return els[id] ??= {
        focus() {}, getContext() {}, classList: { add() {}, remove() {} }
      }
    }
  }
  const api = runInNewContext(source.replace('return {launch,destroy}', `
    resize=paint=wake=()=>{}
    launch(false)
    go()
    return {go,pause,move,destroy,score,tick,
      state:()=>({run,mode,points,lives,cleared,streak}),
      turn:()=>{portrait=!portrait}}
  `) + '\nabbeyRoadkill', {
    document,localStorage,window:{addEventListener(){}},setLabel(){},
    performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
    ResizeObserver:class {observe(){}}
  })
  function until(time) {
    while(api.state().mode==='play' && api.state().run<time) api.tick(1/120)
  }
  function dodge(i,early=.47) {
    const {due,key}=api.score[i]
    until(due-early)
    api.move(key==='D')
  }
  return { ...api, until, dodge, localStorage }
}

test('a perfect tour clears all four tracks across orientation changes', () => {
  const g=tour()
  for(let i=0;i<24;i++){g.dodge(i);g.turn()}
  g.until(50)
  assert.equal(g.state().mode,'won')
  assert.equal(g.state().cleared,24)
  assert.equal(g.state().points,5400)
  assert.equal(g.localStorage.empAbbeyBest,'5400')
})

test('early taps on consecutive cues are accepted while the drummer is airborne', () => {
  const g=tour()
  for(let i=0;i<24;i++)g.dodge(i,i%2?1.05:.32)
  g.until(50)
  assert.equal(g.state().lives,3)
  assert.equal(g.state().cleared,24)
})

test('one stone costs one life and four dodges restore it', () => {
  const g=tour()
  g.until(4)
  assert.equal(g.state().lives,2)
  for(let i=1;i<=4;i++)g.dodge(i)
  g.until(g.score[4].due+.9)
  assert.equal(g.state().lives,3)
  assert.equal(g.state().streak,4)
})

test('pause freezes play, a loss allows a clean reunion and exit stops play', () => {
  const g=tour()
  g.dodge(0)
  g.pause()
  const before=g.state()
  g.move(true)
  g.tick(1/120)
  assert.deepEqual(g.state(),before)
  g.pause()
  g.until(12)
  assert.equal(g.state().mode,'lost')
  g.go()
  assert.equal(g.state().lives,3)
  assert.equal(g.state().points,0)
  assert.equal(g.state().run,0)
  g.destroy()
  g.go()
  assert.equal(g.state().mode,'off')
})
