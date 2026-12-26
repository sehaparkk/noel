import { TAU, random, dot, spark, haze, glyph, glint } from './art.js'

// Faceted opaque architecture below the same luminous points used by the tree.
// Project local facades onto any side of a building via a tangent and a normal.
export function village() {
  const rng = random(42),
    lights = [],
    vertices = [],
    colors = []
  const snow = [0.67, 0.86, 0.98],
    brass = [1, 0.55, 0.16],
    light = [1, 0.84, 0.47]
  function at(p, id, size, c, a = 1) {
    lights.push({ x: p[0], y: p[1], z: p[2], id, size, r: c[0] * a, g: c[1] * a, b: c[2] * a })
  }
  function face(c, a, b, d, e) {
    for (const p of e ? [a, b, d, d, e, a] : [a, b, d]) {
      vertices.push(...p)
      colors.push(...c)
    }
  }
  function string(a, b, color, density = 1) {
    const n = Math.ceil(Math.hypot(...b.map((x, i) => x - a[i])) * density)
    for (let j = 0; j < n; j++) {
      const p = a.map((x, i) => x + ((b[i] - x) * j) / n)
      at(p, rng() > 0.87 ? glyph(rng, '*+') : dot, 1 + rng() * 3, color, 0.45 + rng() * 0.7)
    }
  }
  function house(x, z, base, w, h, rise, kind = 'house') {
    const y = base + h,
      tower = kind === 'clock'
    const tone = 0.4 + rng() * 0.58
    for (let k = 0; k < 4; k++) {
      const a = (k * TAU) / 4,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const p = (u, v, d = w / 2) => [x + u * dx + d * dz, v, z - u * dz + d * dx]
      const shade = tone * (k % 2 ? 0.64 : 1)
      const wall = [0.08 * shade, 0.185 * shade, 0.26 * shade]
      face(wall, p(-w / 2, base), p(w / 2, base), p(w / 2, y), p(-w / 2, y))
      if (rise) {
        const col = k % 2 ? [0.12, 0.22, 0.3] : [0.29, 0.44, 0.54]
        const peak = p(0, y + rise, 0)
        face(col, p(-w * 0.56, y, w * 0.56), p(w * 0.56, y, w * 0.56), peak)
        string(p(-w * 0.56, y, w * 0.56), peak, snow, 0.76)
        string(p(-w * 0.56, y, w * 0.56), p(w * 0.56, y, w * 0.56), light, 1)
        if (k === 0) at(peak, glint, 14, light)
      }
      if (tower) {
        const cy = y - w * 0.53
        for (let i = 0; i < 135; i++) {
          const a = (TAU * i) / 135
          at(p(w * 0.33 * Math.sin(a), cy + w * 0.33 * Math.cos(a), w * 0.5 + 1), dot, 2.4, light)
        }
        for (let i = 0; i < 12; i++) {
          const a = (TAU * i) / 12
          string(
            p(w * 0.28 * Math.sin(a), cy + w * 0.28 * Math.cos(a), w * 0.5 + 1),
            p(w * 0.245 * Math.sin(a), cy + w * 0.245 * Math.cos(a), w * 0.5 + 1),
            light,
            2,
          )
        }
        for (const a of [-0.76, 0.42])
          string(
            p(0, cy, w * 0.5 + 1),
            p(14 * Math.sin(a), cy + 14 * Math.cos(a), w * 0.5 + 1),
            light,
            3,
          )
        string(p(-w * 0.5, y - w), p(w * 0.5, y - w), brass)
      }
      if (kind !== 'base') {
        const cols = Math.floor(w / 15)
        const gap = w / cols
        for (let v = y - (tower ? w + 18 : 14); v > base + 8; v -= 21) {
          for (let i = 0; i < cols; i++) {
            const u = -w * 0.5 + (i + 0.5) * gap
            if (rng() < 0.28) continue
            const color = rng() < 0.15 ? snow : rng() < 0.5 ? brass : light
            const d = w * 0.5 + 0.5
            for (const t of [-1, 1]) {
              const q = u + 2 * t
              face(
                color,
                p(q - 1.3, v - 5, d),
                p(q + 1.3, v - 5, d),
                p(q + 1.3, v + 5, d),
                p(q - 1.3, v + 5, d),
              )
            }
            at(p(u, v, d + 1), haze, 30, color, 0.78)
            at(p(u, v, d + 1), spark, 9, color)
          }
        }
      }
      string(p(-w * 0.5, base), p(-w * 0.5, y), snow, 0.25)
    }
  }
  house(0, 0, -262, 86, 480, 130, 'clock')
  for (let i = 0; i < 4; i++) {
    const r = 108 + i * 80,
      count = 8 + 6 * i
    for (let j = 0; j < count; j++) {
      const a = (TAU * (j + 0.5 * (i % 2))) / count,
        w = 42 + rng() * 23
      const base = -260 - i * 2
      const h = 73 + (3 - i) * 50 + rng() ** 2 * 110
      house(Math.sin(a) * r, Math.cos(a) * r, base, w, h, 22 + rng() ** 2 * 63)
    }
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * TAU) / 120,
      b = ((i + 1) * TAU) / 120
    const p = (t, y, r = 401) => [Math.sin(t) * r, y, Math.cos(t) * r]
    face([0.035, 0.09, 0.135], p(a, -274), p(b, -274), [0, -274, 0])
    face([0.13, 0.2, 0.27], p(a, -212), p(a, -222), p(b, -222), p(b, -212))
    string(p(a, -211), p(b, -211), light)
    if (i % 3 === 0) {
      house(Math.sin(a) * 397, Math.cos(a) * 397, -276, 9, 56, 0, 'base')
      at(p(a, -215, 405), haze, 38, brass)
    }
    for (let j = 0; j < 38; j++) {
      const t = a + rng() * 0.055,
        r = 380 + rng() * 45
      at(p(t, -273 + rng() * 5, r), dot, 1 + rng() * 3, snow, rng())
    }
  }
  return { vertices, colors, lights }
}
