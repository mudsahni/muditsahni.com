import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test, expect } from 'vitest'

const window = {}
runInNewContext(readFileSync('edition/static/midnight/drive.js', 'utf8'), {window})

function run(cruise = false) {
  const cues = []
  const drive = new window.MidnightDrive(name => cues.push(name), () => .4, cruise)
  return {drive, cues}
}

// Approach in a neighbouring lane using only the public driving controls.
function lineUp(drive) {
  if (drive.enemy.lane === drive.lane) drive.move(drive.lane === 1 ? -1 : 1)
  else if (Math.abs(drive.enemy.lane - drive.lane) === 2) drive.move(-drive.lane)
}

function pass(drive, eta = .3) {
  lineUp(drive)
  drive.tick(drive.enemy.eta - eta)
  expect(drive.ready).toBe(true)
  drive.strike()
  drive.tick(.14)
  expect(drive.cut.type).toBe('hit')
  drive.tick(drive.cut.length)
}

test('steering moves smoothly between three lanes and never leaves the road', () => {
  const {drive} = run()
  drive.move(1)
  drive.move(1)
  drive.tick(.06)
  expect(drive.lane).toBe(1)
  expect(drive.x).toBeGreaterThan(0)
  expect(drive.x).toBeLessThan(1)
  for (let i = 0; i < 4; i++) drive.move(-1)
  drive.tick(1)
  expect(drive.lane).toBe(-1)
  expect(drive.x).toBeCloseTo(-1, 4)
})

test.each([.53, 0, -.21])('a visible strike prompt is actionable at ETA %s seconds', eta => {
  const {drive, cues} = run()
  drive.tick(drive.enemy.eta - eta)
  expect(drive.ready).toBe(true)
  drive.strike()
  drive.strike()
  drive.tick(.16)
  expect(drive.cut?.type).toBe('hit')
  expect(drive.hit).toBe(1)
  expect(drive.xp).toBe(100)
  expect(cues).toEqual(['swing', 'hit'])
  drive.move(1)
  drive.strike()
  expect(drive.lane).toBe(0)
  expect(cues).toHaveLength(2)
})

test('a premature swing can recover before the ghost passes', () => {
  const {drive, cues} = run()
  drive.strike()
  drive.tick(.5)
  expect(cues).toEqual(['swing', 'miss'])
  expect(drive.swing).toBeNull()
  expect(drive.xp).toBe(100)
  expect(drive.misses).toBe(0)
  pass(drive)
  expect(drive.hit).toBe(1)
})

test('a slightly early double tap buffers a single swing until the ghost is within reach', () => {
  const {drive, cues} = run()
  drive.tick(drive.enemy.eta - .68)
  drive.strike()
  drive.strike()
  drive.tick(.1)
  expect(cues).toEqual([])
  drive.tick(.18)
  expect(cues).toEqual(['swing','hit'])
  expect(drive.cut).toMatchObject({type:'hit', perfect:false, auto:false, points:100})
  expect(drive.charge).toBe(1)
})

test('a buffered strike still requires an adjacent lane', () => {
  const {drive, cues} = run()
  drive.move(-1)
  drive.tick(drive.enemy.eta - .66)
  drive.strike()
  drive.tick(.3)
  expect(cues).toEqual(['swing','miss'])
  expect(drive.hit).toBe(0)
  expect(drive.charge).toBe(0)
})

test('steering and striking together waits for the car to reach the adjacent lane', () => {
  const {drive, cues} = run()
  drive.move(-1)
  drive.tick(drive.enemy.eta - .3)
  drive.move(1)
  drive.strike()
  drive.tick(.08)
  expect(drive.adjacent).toBe(false)
  expect(cues).toEqual([])
  drive.tick(.17)
  expect(cues).toEqual(['swing','hit'])
  expect(drive.adjacent).toBe(true)
})

test('a confirmed strike stays beside the ghost until contact and preserves steering intent', () => {
  const {drive} = run()
  drive.tick(drive.enemy.eta - .2)
  drive.move(-1)
  drive.strike()
  drive.tick(.15)
  expect(drive.cut.type).toBe('hit')
  expect(drive.adjacent).toBe(true)
  drive.tick(drive.cut.length + .6)
  expect(drive.x).toBeCloseTo(-1, 2)
})

test.each([[-1, 25], [0, 12], [1, 12]])('passing without a hit in lane %s costs %s XP once', (lane, cost) => {
  const {drive, cues} = run()
  if (lane) drive.move(lane)
  drive.tick(drive.enemy.eta)
  if (lane) {
    // Neither a head-on collision nor a two-lane gap permits a hit.
    expect(drive.ready).toBe(false)
    drive.strike()
  }
  drive.tick(.3)
  expect(drive.cut).toMatchObject({type:'haunt', delta:-cost, collision:lane === -1})
  expect(drive.xp).toBe(100 - cost)
  drive.tick(drive.cut.length)
  expect(drive.count).toBe(2)
  expect(drive.enemy.eta).toBeGreaterThan(2)
  expect(cues.filter(c => c === 'haunt' || c === 'hurt')).toEqual(['haunt', 'hurt'])
})

test('a miss resets the active streak, keeps the best streak and makes room for recovery', () => {
  const {drive} = run()
  pass(drive)
  pass(drive)
  drive.tick(drive.enemy.eta + .3)
  const remaining = drive.xp
  expect(drive.chain).toBe(0)
  expect(drive.longest).toBe(2)
  expect(drive.charge).toBe(2)
  expect(drive.score).toBe(210)
  drive.tick(drive.cut.length)
  pass(drive)
  expect(drive.chain).toBe(1)
  expect(drive.hit).toBe(3)
  expect(drive.xp).toBe(remaining + 5)
  expect(drive.charge).toBe(3)
  expect(drive.score).toBe(310)
})

test.each([[.25, false], [.21, true], [0, true], [-.07, true], [-.1, false]])(
  'the sweet spot and Perfect bonus both use input time at ETA %s', (eta, perfect) => {
    const {drive} = run()
    drive.tick(drive.enemy.eta + .3)
    drive.tick(drive.cut.length)
    lineUp(drive)
    drive.tick(drive.enemy.eta - eta)
    expect(drive.sweet).toBe(perfect)
    drive.strike()
    drive.tick(.14)
    expect(drive.cut).toMatchObject({type:'hit', perfect, delta:perfect ? 10 : 5})
    expect(drive.perfects).toBe(+perfect)
    expect(drive.charge).toBe(perfect ? 2 : 1)
    expect(drive.score).toBe(perfect ? 200 : 100)
  }
)

test('two Perfect hits start Rush and consume all charge, including in Cruise', () => {
  for (const cruise of [true, false]) {
    const {drive,cues} = run(cruise)
    pass(drive,.1)
    lineUp(drive)
    drive.tick(drive.enemy.eta)
    drive.strike()
    drive.tick(.14)
    expect(drive.cut).toMatchObject({type:'hit', perfect:true, direct:false, startsRush:true, points:210})
    expect(cues.slice(-2)).toEqual(['hit','rush'])
    expect(drive.charge).toBe(0)
    expect(drive.rush).toBe(3)
    expect(drive.score).toBe(410)
  }
})

test('steering through Rush ghosts doubles points including the chain bonus', () => {
  const {drive,cues} = run()
  pass(drive,.1)
  pass(drive,.1)
  for (const points of [340,360,380]) {
    drive.move(drive.enemy.lane - drive.lane)
    drive.tick(drive.enemy.eta)
    expect(drive.cut).toMatchObject({type:'hit',auto:true,direct:true,points})
    drive.tick(drive.cut.length)
  }
  expect(drive.score).toBe(1490)
  expect(cues.filter(c => c === 'hit')).toHaveLength(5)
  expect(drive.perfects).toBe(2)
})

test('Rush checks actual car position at contact, even after a late steering input', () => {
  const {drive} = run()
  pass(drive,.1)
  pass(drive,.1)
  drive.tick(drive.enemy.eta - .17)
  drive.move(-1)
  drive.tick(.1)
  expect(drive.lane).not.toBe(drive.enemy.lane)
  expect(drive.cut).toMatchObject({auto:true,direct:true,points:340})
})

test('four regular strikes trigger exactly three automatic hits across all lanes, then a breather', () => {
  const {drive,cues} = run()
  // Lose enough XP to see each automatic heal before hitting the cap.
  for (let i = 0; i < 2; i++) {
    drive.move(drive.enemy.lane - drive.lane)
    drive.tick(drive.enemy.eta + .3)
    drive.tick(drive.cut.length)
  }
  for (let i = 0; i < 4; i++) pass(drive)
  expect(drive.xp).toBe(70)
  expect(drive.score).toBe(460)
  const lanes = new Set()
  for (let i = 0; i < 3; i++) {
    expect(drive.rush).toBe(3 - i)
    expect(drive.enemy.eta).toBeLessThan(1.2)
    lanes.add(drive.enemy.lane)
    lineUp(drive)
    drive.tick(drive.enemy.eta - .3)
    expect(drive.ready).toBe(false)
    drive.strike()
    expect(drive.swing).toBeNull()
    drive.tick(.3)
    expect(drive.cut).toMatchObject({type:'hit', auto:true, direct:false, perfect:false, delta:8, points:190 + 10*i})
    drive.tick(drive.cut.length)
  }
  expect(lanes).toEqual(new Set([-1,0,1]))
  expect(drive.rush).toBe(0)
  expect(drive.charge).toBe(0)
  expect(drive.xp).toBe(94)
  expect(drive.score).toBe(1060)
  expect(drive.chain).toBe(7)
  expect(drive.enemy.eta).toBeGreaterThan(3)
  expect(cues.filter(c => c === 'rush')).toHaveLength(1)
  expect(cues.filter(c => c === 'swing')).toHaveLength(4)
  pass(drive)
  expect(drive.hit).toBe(8)
  expect(drive.charge).toBe(1)
})

test('Cruise allows uninterrupted driving with no penalties or scares', () => {
  const {drive,cues} = run(true)
  pass(drive)
  drive.tick(drive.enemy.eta + .3)
  expect(drive.cut).toMatchObject({type:'pass',delta:0})
  expect(drive.chain).toBe(0)
  expect(drive.charge).toBe(1)
  drive.tick(180)
  expect(drive.misses).toBeGreaterThan(30)
  expect(drive.meters).toBeGreaterThan(5000)
  expect(drive.finished).toBe(false)
  expect(drive.xp).toBe(100)
  expect(drive.score).toBe(100)
  expect(drive.danger).toBe(0)
  expect(cues).not.toContain('haunt')
  expect(cues).not.toContain('hurt')
  expect(cues).not.toContain('over')
})

test('backseat closeups are reserved for occasional attacks', () => {
  const {drive} = run()
  for (const scare of [true,false,false,true]) {
    drive.tick(drive.enemy.eta + .3)
    expect(drive.cut).toMatchObject({type:'haunt', scare})
    drive.tick(drive.cut.length)
  }
})

test('an unattended run drains XP to zero and stops after the final attack', () => {
  const {drive, cues} = run()
  drive.tick(60)
  expect(drive.finished).toBe(true)
  expect(drive.xp).toBe(0)
  expect(cues.filter(c => c === 'hurt')).toHaveLength(drive.misses)
  expect(cues.at(-1)).toBe('over')
  const state = JSON.stringify([drive, cues])
  drive.move(1)
  drive.strike()
  drive.tick(10)
  expect(JSON.stringify([drive, cues])).toBe(state)
})

test.each([.32,.16])('equivalent encounters across frame rates when striking at ETA %s', eta => {
  // Sample inside each scoring window so frame rounding cannot change tiers.
  const trials = [12, 24, 60, 120].map(fps => {
    const {drive, cues} = run()
    for (let frame = 0; frame < fps * 70; frame++) {
      lineUp(drive)
      if (drive.ready && drive.enemy.eta < eta) drive.strike()
      drive.tick(1 / fps)
    }
    expect(drive.hit).toBeGreaterThan(15)
    expect(drive.xp).toBe(100)
    expect(drive.misses).toBe(0)
    expect(drive.v).toBeGreaterThan(30)
    expect(cues).toContain('thunder')
    expect(cues.filter(c => c === 'milestone')).toHaveLength(Math.floor(drive.meters / 500))
    return drive
  })
  for (const trial of trials) {
    expect(trial.hit).toBe(trials[0].hit)
    expect(trial.perfects).toBe(trials[0].perfects)
    expect(trial.score).toBe(trials[0].score)
    // Timing can only be sampled to the nearest rendered frame.
    expect(Math.abs(trial.meters - trials[0].meters)).toBeLessThan(trials[0].meters * .01)
  }
})
