import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { strict as assert } from 'node:assert'
import { test } from 'vitest'

// Exercise the shipped event handlers with a controllable media element.
// Replace only the drawing and layout work, keeping the real frame scheduler.
const source = readFileSync('edition/static/cover.js', 'utf8')
function playback(decoded=false,enabled=false,seen=false) {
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
  const starts = []
  let stops = 0
  class AudioContext {
    state = 'running'
    get currentTime() { return now/1000 }
    createBufferSource() {
      return {
        connect(node) { return node },
        start(time, offset) { starts.push(offset) },
        stop() { stops++ }
      }
    }
    createGain() {
      return { connect() {}, gain: {
        cancelScheduledValues() {}, setTargetAtTime() {},
        setValueAtTime() {}, linearRampToValueAtTime() {}
      } }
    }
  }
  const empAudio={
    enabled,
    subscribe(fn){this.listener=fn},
    set(value){this.enabled=value;this.listener(value)}
  }
  const api = runInNewContext(`
    let ready=true, journey=0, clock=0, phase=0, last=0, frameId=0
    let aimX=0, aimY=0, lookX=0, lookY=0, plates=[], ctx={lineCap:'round'}
    let highlightSpot=-1, touchedAt=-10, spots=null
    function scene() {}
    function resetBookmark() {}
    ${source.slice(source.indexOf('const meal='),source.indexOf('function dock('))}
    ${source.slice(source.indexOf('function resetSurface('),source.indexOf("window.addEventListener('pointermove'"))}
    if(decoded){audio=new window.AudioContext();buffer={};loading=true}
    schedule()
    ;({get phase(){return phase},get clock(){return clock},get heist(){return heist},get active(){return manual},
       get enabled(){return audible}, get paused(){return paused},get stops(){return countStops()}})
  `, {
    decoded, window:{AudioContext:decoded?AudioContext:undefined,empAudio}, countStops:()=>stops,
    cancelAnimationFrame() { next=null },
    at, min: Math.min, max: Math.max,
    document: { documentElement: { dataset:{seen:seen?'yes':''}, classList: { contains: () => false } } },
    requestAnimationFrame(fn) { assert.ok(!next, 'duplicate frame loop'); next=fn; return 1 }
  })
  function frames(n, ms=20) {
    for (let i=0; i<n; i++) {
      const fn=next
      next=null
      now+=ms
      fn?.(now)
    }
  }
  return { api, audio, failures, frames, starts, empAudio, pause: at('coverPause').onclick,
    replay: at('encore').onclick, sound: at('bite').onclick }
}

test('replay stays silent by default and follows the shared sound preference', () => {
  const {api, replay, frames, starts, empAudio, sound}=playback(true)
  replay()
  frames(20)
  assert.equal(api.enabled,false)
  assert.equal(starts.length,0)
  sound()
  assert.equal(empAudio.enabled,true)
  frames(20)
  assert.equal(starts.length,1)
  empAudio.set(false)
  assert.equal(api.stops,1)
  replay()
  frames(20)
  assert.equal(starts.length,1)
})

test('replay interrupts slurp, burp, pause and rapid repeats immediately', () => {
  const { api, replay, frames, pause } = playback(true)
  for (const ticks of [80, 200, 285]) {
    replay()
    frames(ticks)
    assert.ok(api.phase > 2.5)
    replay()
    assert.equal(api.phase, 1.12)
    assert.ok(api.active)
  }
  pause()
  for (let i=0; i<40; i++) replay()
  assert.equal(api.paused, false)
  frames(430)
  assert.ok(api.active)
  frames(14)
  assert.equal(api.active, false)
})

test('a slow paint catches up without restarting the soundtrack', () => {
  const { api, replay, frames, starts } = playback(true,true)
  replay()
  frames(1)
  frames(1, 1100)
  assert.ok(Math.abs(api.phase-2.24)<.001)
  assert.equal(starts.length, 1)
  frames(300)
  assert.equal(api.stops, 1)
})

test('a stalled frame can finish the recording without skipping the visual punchline', () => {
  const {api, replay, frames, starts}=playback(true,true)
  replay()
  frames(1)
  frames(1,18000)
  assert.equal(api.phase,7.8)
  assert.equal(api.stops,1)
  assert.ok(api.active)
  frames(1,600)
  assert.ok(api.phase>7.8&&api.phase<8)
  frames(140)
  assert.ok(!api.active)
  assert.equal(starts.length,1)
})

test('mute survives replay and changing sound while paused does not move the frame', () => {
  const { api, replay, sound, pause, frames, starts } = playback(true,true)
  replay()
  frames(100)
  sound()
  assert.equal(api.stops, 1)
  replay()
  frames(70)
  assert.equal(api.enabled, false)
  pause()
  const held=api.phase
  sound()
  frames(20)
  assert.equal(api.phase, held)
  assert.equal(starts.length, 1)
  pause()
  assert.equal(starts[1], held+1.5)
  frames(20)
  const before=api.phase
  sound()
  frames(10)
  sound()
  assert.ok(api.phase>before)
  assert.equal(starts[2], api.phase+1.5)
})

test('the finished cover stays readable through idle, sound and a same-tab reload', () => {
  const { api, frames, sound, starts } = playback(true)
  frames(900)
  const pose=api.phase, clock=api.clock
  assert.ok(pose>9.8)
  sound()
  assert.equal(api.phase,pose)
  assert.ok(api.enabled)
  frames(6000)
  assert.equal(api.phase,pose)
  assert.equal(starts.length,0)
  assert.ok(api.clock>clock+110,'the sky keeps moving')
  const tab=playback(true,true,true)
  assert.equal(tab.api.phase,pose)
  tab.frames(500)
  assert.equal(tab.starts.length,0)
  tab.replay()
  tab.frames(2)
  assert.ok(tab.api.phase<2)
  assert.equal(tab.starts.length,1)
})

test('the fifth replay swaps endings and never steals the next performance', () => {
  const {api,frames,replay,pause,starts}=playback(true,true)
  for(let i=1;i<=6;i++){
    replay()
    frames(300)
    assert.equal(api.heist,i===5)
    assert.ok(api.active)
    const held=api.phase
    pause();frames(20)
    assert.equal(api.phase,held)
    pause()
    frames(180)
    assert(!api.active)
    assert.ok(api.phase>9.8)
  }
  assert.equal(starts.length,12)
})

test('late fallback failures cannot silence a newer play', () => {
  const { audio, frames, replay, failures } = playback(false,true)
  replay()
  frames(50)
  replay()
  failures[0]()
  audio.onended()
  assert.equal(audio.paused, false)
})

test('blocked media leaves the visual performance running', () => {
  const { frames, replay, audio, api, failures } = playback(false,true)
  audio.readyState=0
  replay()
  failures[0]()
  assert.equal(audio.paused, true)
  frames(100)
  assert.ok(api.phase>2 && api.phase<4)
})
