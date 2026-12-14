import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

// Exercise the shipped event handlers with a controllable media element.
// Replace only the drawing and layout work, keeping the real frame scheduler.
const source = readFileSync('edition/static/cover.js', 'utf8')
function playback() {
  const buttons = {}
  const at = id => buttons[id] ??= {
    classList: { toggle() {} }, setAttribute() {}, querySelector() { return this }
  }
  const failures = []
  const audio = Object.assign(at('meal'), {
    readyState: 4, paused: true,
    play() { this.paused = false; return { catch(fn) { failures.push(fn) } } },
    pause() { this.paused = true }
  })
  let next, now = 0
  const api = runInNewContext(`
    let ready=true, journey=0, clock=0, phase=0, last=0, frameId=0
    let aimX=0, aimY=0, lookX=0, lookY=0, plates=[], ctx={lineCap:'round'}
    function scene() {}
    ${source.slice(source.indexOf('const meal='),source.indexOf('function dock('))}
    ${source.slice(source.indexOf('function resetSurface('),source.indexOf("window.addEventListener('pointermove'"))}
    schedule()
    ;({get phase(){return phase},get pending(){return replayPending}})
  `, {
    at, min: Math.min, max: Math.max,
    document: { documentElement: { classList: { contains: () => false } } },
    requestAnimationFrame(fn) { assert.ok(!next, 'duplicate frame loop'); next=fn; return 1 }
  })
  function frames(n) {
    for (let i=0; i<n; i++) {
      const fn=next
      next=null
      fn(now+=20)
    }
  }
  return { api, audio, failures, frames, replay: at('encore').onclick, sound: at('bite').onclick }
}

test('late audio events cannot rewind or stop a new bite', () => {
  const { audio, frames, sound, replay, api, failures } = playback()
  frames(236)
  replay()
  const before=api.phase
  audio.currentTime=0
  audio.seeking=true
  frames(20)
  assert.ok(api.phase > before)
  sound()
  sound()
  failures[0]()
  audio.onpause()
  audio.onended()
  assert.equal(audio.paused, false)
  assert.equal(api.pending, true)
})

test('rapid taps queue one replay, and muting during refill still completes it', () => {
  const { frames, replay, sound, api, audio } = playback()
  frames(238)
  for (let i=0; i<40; i++) replay()
  assert.equal(api.pending, true)
  frames(185)
  assert.ok(api.phase>16.65 && api.phase<18.25)
  assert.equal(api.pending, false)
  sound()
  assert.equal(audio.paused, true)
  frames(80)
  assert.ok(api.phase>1.26 && api.phase<2.5)
  frames(370)
  assert.ok(api.phase>8 && api.phase<11)
})

test('blocked playback and slow metadata leave the visual loop running', () => {
  const { frames, replay, audio, api, failures } = playback()
  frames(460)
  audio.readyState=0
  replay()
  failures[0]()
  assert.equal(audio.paused, true)
  frames(170)
  assert.ok(api.phase>2 && api.phase<4)
})
