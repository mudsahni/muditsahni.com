import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, test } from 'vitest'

const window = {}
for (const script of ['drive', 'pass']) {
  runInNewContext(readFileSync('edition/static/midnight/' + script + '.js', 'utf8'), {window})
}
const {midnightPass, MidnightDrive} = window

test('lateral offsets are metres perpendicular to the road, independent of the camera', () => {
  const pass = midnightPass(393, 852)
  const desktop = midnightPass(1920, 1080)
  for (const s of [0, 88, 262, 653, 927, 1680, 2400, 15000]) {
    const start = pass.world(s)
    const before = pass.world(s - .01), after = pass.world(s + .01)
    for (const offset of [-4.1, 2.65]) {
      const p = pass.world(s, offset)
      const dx = p.x - start.x, dz = p.z - start.z
      expect(Math.hypot(dx, dz)).toBeCloseTo(Math.abs(offset), 6)
      expect(Math.sign(dx)).toBe(Math.sign(offset))
      expect(dx * (after.x - before.x) + dz * (after.z - before.z)).toBeCloseTo(0, 7)
      desktop.follow({meters:s - 50, x:-offset})
      expect(desktop.world(s, offset)).toEqual(p)
    }
  }
})

test('a fixed ghost approaches smoothly while the player steers through pickups', () => {
  const run = new MidnightDrive(() => {}, () => .5)
  const pass = midnightPass(393, 852)
  const ghost = run.objects.find(o => o.kind === 'ghost')
  const position = pass.world(ghost.s, ghost.x)
  pass.follow(run)
  let prev = pass.project(ghost.s, ghost.x)
  // Compare consecutive observations at 60 Hz up to the nose of the car.
  for (let frame = 0; frame < 600 && !ghost.result; frame++) {
    run.tick(1 / 60, Math.sin(frame / 20) * .14)
    pass.follow(run)
    const point = pass.project(ghost.s, ghost.x)
    expect(point.z).toBeLessThan(prev.z)
    expect(point.y).toBeGreaterThan(prev.y)
    expect(point.k).toBeGreaterThan(prev.k)
    expect(point.k / prev.k).toBeLessThan(1.06)
    expect(Math.abs(point.x - prev.x)).toBeLessThan(393 * .04)
    prev = point
  }
  expect(ghost.result).toBeTruthy()
  expect(run.lights).toBeGreaterThan(0)
  expect(pass.world(ghost.s, ghost.x)).toEqual(position)
  expect(prev.y).toBeLessThan(pass.axle)
})

test.each([[393, 852], [852, 393], [1440, 900]])(
  'steering shifts the view without moving a bend or changing the lens at %i × %i', (width, height) => {
    const pass = midnightPass(width, height)
    const meters = 620
    pass.follow({meters, x:0})
    const center = pass.project(meters)
    expect(center.x).toBeCloseTo(width / 2)
    expect(center.y).toBeCloseTo(pass.axle)
    const heading = pass.heading
    for (const x of [-4.1, 4.1]) {
      pass.follow({meters, x})
      const road = pass.project(meters), car = pass.project(meters, x)
      expect(pass.heading).toBeCloseTo(heading)
      // The driver and centre stripe shift to opposite sides of the frame.
      expect((car.x - width / 2) * x).toBeGreaterThan(0)
      expect((road.x - width / 2) * x).toBeLessThan(0)
      expect(Math.abs(car.k / center.k - 1)).toBeLessThan(.02)
      const ahead = pass.project(meters + 35, x)
      pass.follow({meters, x, v:44, boost:2, t:90, steer:-1})
      expect(pass.project(meters + 35, x)).toEqual(ahead)
    }
  }
)

test.each([[393, 852], [852, 393]])('changing render resolution preserves the same shot at %i × %i', (w, h) => {
  const a = midnightPass(w, h), b = midnightPass(2*w, 2*h)
  const run = {meters:350, x:-2.35}
  a.follow(run)
  b.follow(run)
  for (const [s,x] of [[350, run.x], [358, 1], [409, -3], [490, 4.1]]) {
    const p = a.project(s, x), q = b.project(s, x)
    expect(q.x / 2).toBeCloseTo(p.x, 5)
    // The axle and horizon each snap to whole screen pixels.
    expect(Math.abs(q.y / 2 - p.y)).toBeLessThan(1)
    expect(q.k / 2).toBeCloseTo(p.k, 5)
  }
})

test.each([[393, 852], [1920, 1080]])(
  'ground scanlines agree with projected centreline and shoulders around bends at %i × %i', (w, h) => {
    const pass = midnightPass(w, h)
    for (const meters of [0, 320, 927, 1333, 1680, 2160]) {
      for (const x of [-4.1, 0, 4.1]) {
        pass.follow({meters, x})
        for (const ahead of [0, 1.5, 16, 70, 100, 220]) {
          const s = meters + ahead
          const centre = pass.project(s)
          const row = pass.row(centre.y, {})
          expect(row.s).toBeCloseTo(s, 2)
          expect(row.k).toBeCloseTo(centre.k, 5)
          expect(row.x).toBeCloseTo(centre.x, 2)
          for (const offset of [-5.5, 5.5]) {
            // Each edge has a different depth on a curve. Compare at its own y.
            const p = pass.project(s, offset), edge = pass.row(p.y, {})
            const error = edge.x + offset * edge.unit - p.x
            expect(Math.abs(error)).toBeLessThan(1)
          }
        }
      }
    }
  }
)
