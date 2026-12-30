import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, empty, advance, capacity, route, regions, login, generate, spans } from '../src/labs/model.mjs'

test('one crashed worker reduces capacity, an outage freezes the queue and recovery drains it', () => {
  assert.equal(capacity(initial), 20)
  const crash = { ...initial, crashed: true, workers: 1 }
  const state = advance(empty, crash)
  assert.equal(state.backlog, 16)
  assert.equal(advance(state, { ...initial, redis: false }).backlog, 16)
  assert.equal(advance(state, initial).backlog, 12)
  assert.equal(advance(empty, initial).backlog, 0)
  assert.equal(advance(state, { ...initial, load: 0 }).backlog, 0)
})

test('fractional capacity carries over and the history window stays bounded', () => {
  let state = empty
  for (let i = 0; i < 60; i++) state = advance(state, { ...initial, crashed: true })
  assert.equal(Math.round(state.backlog), 160)
  assert.equal(state.history.length, 40)
})

test('zone targeting and EU write guard', () => {
  for (const region of regions) {
    assert.deepEqual(route(region, 'Read'), [region])
    assert.deepEqual(route(region, 'Read without region'), regions)
    assert.deepEqual(route(region, 'Write'), region === 'EU' ? ['EU'] : [])
  }
})

test('a failed tenant lookup or bad signature never yields a role', () => {
  assert.equal(login('Current', 'Admin'), 'admin')
  assert.equal(login('Current', 'Staff'), 'member')
  assert.equal(login('Stale key', 'Admin'), '401')
  assert.equal(login('Unavailable', 'Admin'), '500')
})

test('only the first valid response wins and double failure propagates', () => {
  assert.equal(generate('Valid', 'Timeout'), 'OpenAI')
  for (const fault of ['Timeout', '429', 'Bad JSON', 'Two answers']) {
    assert.equal(generate(fault, 'Valid'), 'Gemini')
    assert.equal(generate(fault, 'Two answers'), 'Error')
  }
})

test('nested spans always fit within their parent', () => {
  for (const duration of [10, 100, 500]) {
    const records = spans(duration)
    records.slice(1).forEach(({ start, length }, i) => {
      assert.ok(start >= records[i].start)
      assert.ok(start + length <= records[i].start + records[i].length)
    })
  }
})
