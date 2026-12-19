import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test, expect } from 'vitest'

const window = {}
runInNewContext(readFileSync('edition/static/midnight/drive.js', 'utf8'), {window})

function run(stage = 1, cruise = false, random = () => .5) {
  const cues = []
  const drive = new window.MidnightDrive((name, object) => cues.push({name, object}), random, cruise, stage)
  return {drive, cues}
}

function until(drive, condition) {
  for (let i = 0; i < 1200 && !condition(); i++) drive.tick(1/120)
  expect(!!condition()).toBe(true)
}

// Follow the visible flames using the same controls as the player. No access
// to the course generator, future ghosts, timers or collision calculations.
function follow(stage, fps, flare = false, buttons = false, random) {
  const {drive, cues} = run(stage, false, random)
  const seen = new Set()
  while (!drive.finished && drive.t < 120) {
    for (const o of drive.objects) seen.add(o)
    const flame = drive.objects.find(o => !o.result && o.kind === 'light')
    const offset = flame ? flame.x - drive.x - .48 * drive.steer : 0
    // Skip a button tap if it would overshoot by more than the current error.
    const halfTap = 7.6 / fps / 2
    const axis = buttons ? (Math.abs(offset) < halfTap ? 0 : Math.sign(offset)) : 1.5 * offset
    if (flare && drive.charge === 7) drive.flare()
    drive.tick(1/fps, axis)
  }
  return {drive, cues, seen:[...seen]}
}

test.each([-1,1])('continuous steering reaches shoulder %s in about 650 ms', side => {
  const {drive} = run()
  drive.tick(.1, side)
  expect(drive.x * side).toBeGreaterThan(.15)
  expect(drive.x * side).toBeLessThan(.4)
  drive.tick(.5, side)
  expect(drive.x * side).toBeLessThan(4.1)
  drive.tick(.06, side)
  expect(drive.x).toBe(side * 4.1)
  drive.tick(1, side)
  expect(drive.x).toBe(side * 4.1)
  drive.tick(.4, -side)
  expect(drive.x * side).toBeLessThan(3)
})

test('release coasts briefly and holds the chosen offset without snapping back', () => {
  const {drive} = run()
  drive.tick(.25, .5)
  const start = drive.x
  drive.tick(.35)
  const settled = drive.x
  expect(settled).toBeGreaterThan(start)
  expect(settled).toBeLessThan(1)
  drive.tick(1)
  expect(drive.x).toBeCloseTo(settled, 2)
  expect(drive.steer).toBeCloseTo(0, 5)
})

test('low analogue input makes fine corrections and prolonged shoulder driving loses speed', () => {
  const road = run().drive
  const shoulder = run().drive
  road.tick(1, .08)
  expect(road.x).toBeGreaterThan(.25)
  expect(road.x).toBeLessThan(.55)
  road.tick(2)
  shoulder.tick(3, 1)
  expect(shoulder.v).toBeLessThan(road.v * .85)
  expect(shoulder.meters).toBeLessThan(road.meters)
})

test('the opening trail rewards staying centered and a graze resolves exactly once', () => {
  const {drive, cues} = run()
  const first = drive.objects.find(o => o.kind === 'ghost')
  until(drive, () => first.result)
  expect(drive.lights).toBe(5)
  expect(drive.charge).toBe(5)
  expect(drive.score).toBe(5*25 + 150)
  expect(drive.hit).toBe(1)
  expect(drive.chain).toBe(1)
  expect(first).toMatchObject({result:'graze',points:150,side:-1,age:0})
  expect(first.s - drive.meters).toBeGreaterThan(1.2)
  expect(first.s - drive.meters).toBeLessThanOrEqual(1.5)
  drive.tick(.25, 1)
  expect(drive.x).toBeGreaterThan(1)
  expect(drive.meters).toBeGreaterThan(first.s)
  expect(drive.objects).toContain(first)
  expect(first.age).toBeCloseTo(.25)
  drive.tick(.5)
  expect(drive.objects).not.toContain(first)
  expect(cues.filter(c => c.name === 'graze')).toEqual([{name:'graze',object:first}])
})

test('a wide pass and uncollected lights cost nothing', () => {
  const {drive, cues} = run()
  const first = drive.objects.find(o => o.kind === 'ghost')
  drive.tick(.35, 1)
  until(drive, () => first.result)
  expect(first).toMatchObject({result:'pass', points:0, delta:0})
  expect(drive.xp).toBe(100)
  expect(drive.lights).toBe(0)
  expect(drive.score).toBe(0)
  expect(cues.every(c => c.name === 'thunder')).toBe(true)
})

test('a collision takes XP and speed without locking steering, and the next graze heals', () => {
  const {drive, cues} = run()
  const [first, second] = drive.objects.filter(o => o.kind === 'ghost')
  drive.tick(.35, -1)
  until(drive, () => drive.meters >= first.s - 3)
  const speed = drive.v
  until(drive, () => first.result)
  expect(first).toMatchObject({result:'crash',delta:-22})
  expect(drive.v).toBeLessThan(speed)
  expect(drive.xp).toBe(78)
  const x = drive.x
  drive.tick(.05, 1)
  expect(drive.x).toBeGreaterThan(x)
  until(drive, () => second.result)
  expect(second).toMatchObject({result:'graze',side:1,delta:5})
  expect(drive.xp).toBe(83)
  expect(cues.filter(c => c.name === 'crash')).toHaveLength(1)
})

test('the seventh light arms a manual four-second flare, including last-instant saves', () => {
  const {drive,cues} = run()
  const [,second,third] = drive.objects.filter(o => o.kind === 'ghost')
  expect(drive.flare()).toBe(false)
  until(drive, () => drive.charge === 7)
  expect(drive.lights).toBe(7)
  expect(drive.boost).toBe(0)
  expect(cues.filter(c => c.name === 'charged')).toHaveLength(1)
  until(drive, () => drive.meters > second.s - 15)
  expect(second.result).toBeNull()
  const speed = drive.v
  expect(drive.flare()).toBe(true)
  expect(drive.charge).toBe(0)
  expect(drive.boost).toBe(4)
  expect(second).toMatchObject({result:'flare',points:210})
  expect(drive.flare()).toBe(false)
  drive.tick(1)
  expect(drive.v).toBeGreaterThan(speed + 7)
  expect(drive.boost).toBeCloseTo(3)
  drive.tick(3)
  expect(third.result).toBe('flare')
  expect(cues.filter(c => c.name === 'rush')).toHaveLength(1)
  expect(drive.boost).toBe(0)
  expect(drive.charge).toBe(0)
  expect(drive.xp).toBe(100)
})

test('standing still eventually loses, and a finished pass cannot restart itself', () => {
  const {drive,cues} = run()
  drive.tick(120)
  expect(drive.finished).toBe(true)
  expect(drive.won).toBe(false)
  expect(drive.xp).toBe(0)
  expect(drive.meters).toBeLessThan(2400)
  expect(cues.slice(-2).map(c => c.name)).toEqual(['crash','over'])
  const state = JSON.stringify([drive,cues])
  drive.tick(5,1)
  expect(drive.flare()).toBe(false)
  expect(JSON.stringify([drive,cues])).toBe(state)
})

test('Cruise keeps going through multiple passes and rain cycles with bounded scenery', () => {
  const {drive,cues} = run(1,true)
  drive.tick(12)
  expect(drive.rain).toBeLessThan(.1)
  drive.tick(15)
  expect(drive.rain).toBeGreaterThan(.8)
  drive.tick(240)
  expect(cues.some(c => c.name === 'thunder')).toBe(true)
  expect(cues.some(c => c.name === 'crash')).toBe(false)
  expect(drive.meters).toBeGreaterThan(6000)
  expect(drive.v).toBeLessThan(26)
  expect(drive.finished).toBe(false)
  expect(drive.xp).toBe(100)
  expect(drive.hit).toBeGreaterThan(0)
  expect(drive.objects.length).toBeLessThan(45)
})

test('short left/right taps can follow every gold trail without using a flare', () => {
  const {drive,cues,seen} = follow(1,5,false,true)
  expect(drive.finished).toBe(true)
  expect(drive.won).toBe(true)
  expect(drive.meters).toBe(2400)
  expect(drive.v).toBeCloseTo(30,1)
  expect(drive.xp).toBe(100)
  expect(drive.hit).toBeGreaterThan(25)
  expect(drive.chain).toBe(drive.hit)
  expect(drive.lights).toBeGreaterThan(100)
  expect(seen.every(o => o.result === 'graze' || o.result === 'pickup')).toBe(true)
  expect(drive.score).toBe(seen.reduce((sum,o) => sum + o.points, 0))
  expect(cues.at(-1).name).toBe('win')
  drive.tick(10)
  expect(cues.filter(c => c.name === 'win')).toHaveLength(1)
})

test('stage one keeps its timing, score and collision outcomes across display refresh rates', () => {
  const trials = [12,24,60,120].map(fps => follow(1,fps,true))
  for (const {drive,cues} of trials) {
    expect(drive.won).toBe(true)
    expect(drive.t).toBeCloseTo(trials[0].drive.t,1)
    expect(drive.score).toBe(trials[0].drive.score)
    expect(drive.hit).toBe(trials[0].drive.hit)
    expect(drive.lights).toBe(trials[0].drive.lights)
    expect(cues.some(c => c.name === 'flare')).toBe(true)
    expect(cues.some(c => c.name === 'crash')).toBe(false)
  }
})

test.each([1,2,6])('stage %s has connected safe lines and enough space between encounters', stage => {
  let seed = 3787
  const random = () => ((seed = Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296
  const {drive,seen} = follow(stage,30,false,false,random)
  expect(drive.won).toBe(true)
  expect(seen.every(o => o.result === 'graze' || o.result === 'pickup')).toBe(true)
  const gaps = []
  let prev = 0, n = 0
  for (let i = 0; i < seen.length; i++) {
    const o = seen[i]
    if (o.kind === 'light') { n++; continue }
    expect(n).toBeGreaterThanOrEqual(3)
    expect(n).toBeLessThanOrEqual(6)
    expect(Math.abs(o.x - seen[i-1].x)).toBeCloseTo(2.65)
    gaps.push(o.s-prev)
    prev = o.s
    n = 0
  }
  expect(gaps.some(g => g >= 30 && g <= 40)).toBe(stage > 1)
  expect(Math.min(...gaps)).toBeGreaterThan(30)
  expect(prev/gaps.length).toBeGreaterThan(55)
  expect(prev/gaps.length).toBeLessThan(85)
})
