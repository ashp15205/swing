import test from 'node:test'
import assert from 'node:assert/strict'
import { projectBounds, cityMap } from '../src/game/routes/citymap.js'

globalThis.__SITE__ = { origin: 'https://example.com', title: 'swing city' }
const { createRoutes } = await import('../src/game/routes.js')

function mockHost() {
  const calls = []
  const ctx2d = {
    clearRect: () => calls.push('clearRect'),
    fillRect: () => calls.push('fillRect'),
    save: () => {},
    restore: () => {},
    setTransform: () => {},
    drawImage: () => {},
    beginPath: () => {},
    arc: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    fill: () => {},
    stroke: () => {},
    translate: () => {},
    rotate: () => {}
  }
  const canvas = {
    width: 0,
    height: 0,
    clientWidth: 300,
    getContext: () => ctx2d
  }
  let focused = false
  const backBtn = {
    onclick: null,
    click() { this.onclick?.() },
    focus() { focused = true }
  }
  const raceDot = { hidden: true }
  const host = {
    hidden: true,
    innerHTML: '',
    querySelector(q) {
      if (q === 'canvas') return canvas
      if (q === '.back') return backBtn
      if (q === '.race-dot') return raceDot
      return null
    }
  }
  return { host, canvas, backBtn, raceDot, calls, isFocused: () => focused }
}

test('projectBounds places north (+Z) up and east (-X) right within padding', () => {
  const blocks = new Float32Array([
    -100, 200, 10, 10, 0, 50,
    100, -200, 10, 10, 0, 20
  ])
  const { sx, sy } = projectBounds(blocks, 200, 200, 20)
  // East (-X) is further right on the canvas than West (+X).
  assert.ok(sx(-100) > sx(100))
  // North (+Z) is higher up (smaller Y) on the canvas than South (-Z).
  assert.ok(sy(200) < sy(-200))
  // Bounds stay inside [20, 180].
  assert.ok(sx(100) >= 20 && sx(-100) <= 180)
  assert.ok(sy(200) >= 20 && sy(-200) <= 180)
})

test('cityMap opens, draws player and race state, and returns to origin', () => {
  const { host, backBtn, raceDot, calls, isFocused } = mockHost()
  const blocks = new Float32Array([0, 0, 20, 20, 0, 80])
  let activeView = 'menu'
  const view = name => {
    activeView = name
    host.hidden = name !== 'map'
  }
  let state = 'idle'
  const map = cityMap({
    host,
    blocks,
    water: () => false,
    view,
    read: () => ({ x: 10, z: 20, fx: 0, fz: 1, state, mark: 0, course: [{ x: 0, z: 50 }] })
  })

  map.open('menu')
  assert.equal(activeView, 'map')
  assert.equal(map.showing, true)
  assert.equal(isFocused(), true)
  assert.equal(raceDot.hidden, true)
  assert.ok(calls.includes('fillRect'))

  state = 'run'
  map.draw()
  assert.equal(raceDot.hidden, false)

  backBtn.click()
  assert.equal(activeView, 'menu')
  assert.equal(map.showing, false)
})

test('createRoutes exposes blocks, water, and course for the city map', () => {
  const waterAt = () => false
  const routes = createRoutes({
    shapes: [{ x: 10, y: 20, z: 30, w: 20, d: 20, h: 40 }],
    waterAt
  })
  assert.equal(routes.water, waterAt)
  assert.equal(routes.blocks.length, 6)
  assert.ok(Array.isArray(routes.course) && routes.course.length > 0)
})
