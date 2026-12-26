import { clamp, mix, random, surface, TAU, glint, haze, dot, spark, glyph, flake } from './art.js'

// Render the distant sky once. Layers of value noise put fine dust inside
// broad sweeping clouds. Leave the centre dark enough to read the lettering.
export function skyMap(aspect, ground) {
  const rng = random(250)
  const w = Math.round(1180 * Math.min(2.1, aspect)),
    h = 1180
  const ctx = surface(w, h),
    pixels = ctx.createImageData(w, h)
  const values = Float32Array.from({ length: 65536 }, rng)
  const ease = (x) => x * x * (3 - 2 * x)
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y)
    const u = ease(x - a),
      v = ease(y - b)
    const i = (a + b * 256) & 65535
    return mix(
      mix(values[i], values[(i + 1) & 65535], u),
      mix(values[(i + 256) & 65535], values[(i + 257) & 65535], u),
      v,
    )
  }
  const horizon = ground - 0.049
  for (let j = 0; j < h; j++) {
    const y = j / h
    for (let i = 0; i < w; i++) {
      const x = i / w - 0.5,
        u = x * aspect
      let f = 0,
        scale = 3.5,
        weight = 0.46
      for (let l = 0; l < 7; l++) {
        f += weight * noise((u + 0.3 * y) * scale, (y - 0.32 * u) * scale)
        scale *= 2.17
        weight *= 0.57
      }
      const dist = Math.abs(x)
      const cloud = Math.pow(f, 2.6)
      const band = Math.exp(
        -Math.pow((y - 0.36 - 0.45 * u - 0.14 * Math.sin(u * 5 + 2) + 0.36 * (f - 0.55)) / 0.2, 2),
      )
      const fog = Math.exp(-Math.pow((y - horizon) / 0.15, 2))
      const vignette = 1 - 0.83 * dist ** 2 - 1.1 * (y - 0.48) ** 2
      const s = (0.36 + 2.9 * cloud * band + 0.45 * f + 0.62 * fog) * vignette
      const glow = Math.exp(-Math.pow(u / 0.34, 2) - Math.pow((y - 0.52) / 0.42, 2))
      const aqua = (glow * (0.22 + f) + cloud * band) * vignette
      const gold = fog * (0.15 + cloud) * vignette
      const grain = rng() * 3 - 1.5
      const water = y < ground ? 1 : 0.12 + 0.58 * Math.exp(-(y - ground) * 17) * (0.5 + 0.8 * rng())
      const idx = (j * w + i) * 4
      pixels.data[idx] = 2 + grain + (s * 4 + 8 * aqua + gold * 29) * water
      pixels.data[idx + 1] = 5 + grain + (s * 13 + 29 * aqua + gold * 14) * water
      pixels.data[idx + 2] = 12 + grain + (s * 27 + 24 * aqua + gold * 2) * water
      pixels.data[idx + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  // Multiple jagged ridgelines and individual firs above the shore.
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < w; i++) {
      const x = i / w - 0.5,
        edge = Math.abs(x) * 2
      let height = 0.034 + Math.pow(edge, 1.38) * (0.22 - 0.045 * k)
      height *=
        0.42 +
        noise(x * 7 + k * 19, k) * 0.47 +
        noise(x * 25, k) * 0.24 +
        noise(x * 65, k) * 0.075 +
        rng() * 0.02
      const top = ground * h - height * h - (3 - k) * 12
      ctx.fillStyle = ['#0a1d30a9', '#061829c7', '#04111fdb', '#020a13ed'][k]
      ctx.fillRect(i, top, 1, ground * h - top + 1)
      if (k >= 2 && rng() < 0.24) {
        const tall = (5 + rng() ** 2 * 45) * (edge ** 2 + 0.15) * (k - 1)
        ctx.beginPath()
        ctx.moveTo(i, top - tall)
        ctx.lineTo(i - tall * 0.17, top + 3)
        ctx.lineTo(i + tall * 0.17, top + 3)
        ctx.fill()
      }
      if (rng() > 0.78) {
        ctx.fillStyle = 'rgba(116,190,238,' + (0.07 + rng() * 0.32) + ')'
        ctx.fillRect(i, top, 1.3, 1.5)
      }
    }
  }
  for (let i = 0; i < 2100; i++) {
    const x = rng() * w,
      y = (ground + rng() ** 2 * 0.165) * h
    ctx.fillStyle = 'rgba(89,151,195,' + rng() ** 3 * 0.24 * clamp(1 - (y - ground * h) / 160) + ')'
    ctx.fillRect(x, y, rng() ** 2 * 39, 1)
  }
  return ctx.canvas
}

export function scenery(width, height, ground) {
  const rng = random(960),
    field = [],
    snow = [],
    shore = []
  function mark(list, x, y, z, id, size, c, alpha = 1) {
    list.push({ x, y, z, id, size, r: c[0] * alpha, g: c[1] * alpha, b: c[2] * alpha })
  }
  const amber = [1, 0.62, 0.25],
    pearl = [1, 0.87, 0.64],
    cold = [0.59, 0.82, 1],
    mint = [0.24, 0.98, 0.83]
  const tint = () => (rng() < 0.66 ? cold : rng() < 0.7 ? pearl : amber)
  const area = (height * width) / 1500000
  for (let i = 0; i < 4600 * area; i++) {
    const x = (rng() - 0.5) * width,
      y = mix(ground, height * 0.6, rng()),
      z = -270 - rng() * 440
    const c = tint(),
      l = rng()
    mark(field, x, y, z, dot, 0.72 + rng() ** 2 * 2.4, c, 0.15 + rng() ** 2 * 0.92)
    if (l < 0.1) mark(field, x, y, z, haze, 8 + rng() * 18, c, 0.38)
    if (l < 0.017) mark(field, x, y, z, glint, 7 + rng() ** 2 * 21, c, 0.92)
  }
  // Shallow waves of luminous points on both banks.
  for (let i = 0; i < 19500 * area; i++) {
    const t = rng() - 0.5,
      d = Math.abs(t) * 2,
      a = t * 14
    const layer = rng() < 0.5 ? 1 : 0
    const y =
      ground +
      (19 + d ** 1.5 * (56 + 31 * Math.sin(a + layer * 3) + 15 * Math.cos(a * 1.9 + 2))) +
      layer * 13 +
      (rng() + rng() - 1) * (rng() ** 2 * 130 + 10)
    const c = layer ? (rng() < 0.4 ? mint : cold) : rng() < 0.75 ? amber : pearl
    const strength = (0.18 + rng() ** 2) * (0.15 + d) * 0.85
    mark(shore, t * width, y, -460, dot, 0.65 + rng() ** 3 * 2.6, c, strength)
    if (i % 33 === 0) mark(shore, t * width, y, -461, haze, 32, c, strength * 0.4)
    if (i % 11 === 0)
      mark(shore, t * width, ground - (y - ground) * 0.46, -460, 7, 3 + rng() * 16, c, 0.33 * strength)
  }
  // A pair of broad broken ellipses with a finer incandescent edge.
  for (let i = 0; i < 7200; i++) {
    const a = rng() * TAU,
      s = rng()
    const r =
      s < 0.32 ? 271 + rng() * 4 : s < 0.48 ? 316 + rng() * 1.5 : 260 + (rng() - 0.4) * rng() ** 2 * 282
    const y = ground + Math.sin(a) * r * 0.103 + (rng() - 0.5) * (s < 0.48 ? 2 : 14)
    const x = Math.cos(a) * r
    const c = rng() < 0.72 ? amber : pearl
    mark(
      shore,
      x,
      y,
      -450,
      s > 0.94 ? haze : dot,
      s > 0.94 ? 17 + rng() * 29 : 0.8 + rng() ** 3 * 3,
      c,
      s > 0.94 ? 0.2 : 0.16 + rng() * 0.68,
    )
    if (i % 64 === 0) mark(shore, x, y, -450, spark, 7 + rng() * 13, pearl)
  }
  for (let i = 0; i < 570 * area; i++) {
    const id = i % 16 === 0 ? flake : i % 5 === 0 ? glyph(rng, '*+01/.+{}') : rng() < 0.5 ? spark : dot
    const size =
      id >= 5 && id !== spark ? 8 + rng() * 13 : id === dot ? 1 + rng() ** 2 * 5 : 5 + rng() ** 2 * 20
    mark(
      snow,
      (rng() - 0.5) * width,
      (rng() - 0.5) * height,
      rng() * 380 + 300,
      id,
      size,
      tint(),
      0.25 + rng() * 0.71,
    )
  }
  return { field, shore, snow }
}
