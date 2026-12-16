import test from 'node:test'
import assert from 'node:assert/strict'
import { workerCount } from '../src/world/canvas.js'

test('workerCount scales with cores on desktop and caps on low-memory devices', () => {
  assert.equal(workerCount(8, undefined, 10), 4)
  assert.equal(workerCount(8, 8, 10), 4)
  assert.equal(workerCount(2, 8, 10), 1)
  assert.equal(workerCount(8, 8, 2), 2)

  assert.equal(workerCount(8, 2, 10), 1)
  assert.equal(workerCount(8, 1, 10), 1)
  assert.equal(workerCount(8, 4, 10), 2)
})
