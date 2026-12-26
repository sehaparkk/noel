import test from 'node:test'
import assert from 'node:assert/strict'
import { tree, glyphs } from '../src/art.js'
import { village } from '../src/city.js'
import { scenery } from '../src/night.js'

function validPoint(p) {
  return (
    [p.x, p.y, p.z, p.size, p.r, p.g, p.b].every(Number.isFinite) &&
    p.size > 0 &&
    Number.isInteger(p.id) &&
    p.id >= 0 &&
    p.id < 8 + glyphs.length
  )
}
test('tree seeds reproduce the opening and vary in the next ornament', () => {
  const original = tree(25)
  assert.deepEqual(tree(25).slice(-100), original.slice(-100))
  assert.notDeepEqual(tree(42).slice(-100), original.slice(-100))
  for (const points of [original, tree(42)]) {
    assert.ok(points.every(validPoint))
    assert.ok(points.some((p) => p.id >= 8))
  }
})
test('the town has a color per vertex, whole triangles and valid light targets', () => {
  const { colors, vertices, lights } = village()
  assert.equal(vertices.length % 9, 0)
  assert.equal(colors.length, vertices.length)
  assert.ok(vertices.every(Number.isFinite))
  assert.ok(lights.length && lights.every(validPoint))
})
test('snow and ground particles fit both viewport geometries', () => {
  for (const w of [655, 1600]) {
    const { field, snow, shore } = scenery(w, 1000, -283)
    for (const layer of [field, snow, shore]) assert.ok(layer.length && layer.every(validPoint))
    assert.ok(snow.every((p) => Math.abs(p.x) <= w / 2))
  }
})
