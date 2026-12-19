import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { test, expect } from 'vitest'

const window = {}
runInNewContext(readFileSync('edition/static/midnight/drive.js', 'utf8'), {window})

function run() {
  const cues = []
  const drive = new window.MidnightDrive(name => cues.push(name), () => .4)
  return {drive, cues}
}

// Approach in a neighbouring lane using only the public driving controls.
function lineUp(drive) {
  if (drive.enemy.lane === drive.lane) drive.move(drive.lane === 1 ? -1 : 1)
  else if (Math.abs(drive.enemy.lane - drive.lane) === 2) drive.move(-drive.lane)
}

function pass(drive) {
  lineUp(drive)
  drive.tick(drive.enemy.eta - .3)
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

test.each([[-1, 25], [0, 20], [1, 20]])('passing without a hit in lane %s costs %s XP once', (lane, cost) => {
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
  drive.tick(drive.cut.length)
  pass(drive)
  expect(drive.chain).toBe(1)
  expect(drive.hit).toBe(3)
  expect(drive.xp).toBe(remaining + 5)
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

test('continuous play survives changing weather and frame rates with equivalent encounters', () => {
  const trials = [24, 60, 120].map(fps => {
    const {drive, cues} = run()
    for (let frame = 0; frame < fps * 70; frame++) {
      lineUp(drive)
      if (drive.ready && drive.enemy.eta < .24) drive.strike()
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
    // Timing can only be sampled to the nearest rendered frame.
    expect(Math.abs(trial.meters - trials[0].meters)).toBeLessThan(trials[0].meters * .01)
  }
})
