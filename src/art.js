// Sizes are in world units. The camera sees 1,000 units vertically on desktop.
export const TAU = 2 * Math.PI
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
export const mix = (a, b, t) => a + (b - a) * t
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export const dot = 0,
  haze = 1,
  glint = 2,
  star = 3,
  bulb = 4,
  flake = 5,
  spark = 6,
  smear = 7
export const glyphs = '*+x.#<>/\\:;-=01@&%{}[]^$∗❄✦·'
export const glyph = (rand, choices = glyphs) =>
  8 + glyphs.indexOf(choices[Math.floor(rand() * choices.length)])

export function surface(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
function radial(ctx, x, y, r, stops) {
  const color = ctx.createRadialGradient(x, y, 0, x, y, r)
  for (const [p, c] of stops) color.addColorStop(p, c)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}

// One texture for every character, glass ornament and lens flare. White sprites
// are tinted by the point shader. The topper has its own gold facets.
export function sprites() {
  const ctx = surface(1024)
  for (let id = 0; id < 8 + glyphs.length; id++) {
    ctx.save()
    ctx.translate((id % 8) * 128 + 64, Math.floor(id / 8) * 128 + 64)
    if (id === dot)
      radial(ctx, 0, 0, 62, [
        [0, '#fff'],
        [0.48, '#fff'],
        [0.7, '#ffffffb0'],
        [1, '#fff0'],
      ])
    if (id === haze)
      radial(ctx, 0, 0, 63, [
        [0, '#fff'],
        [0.1, '#ffffff9a'],
        [0.27, '#ffffff47'],
        [0.6, '#ffffff11'],
        [1, '#fff0'],
      ])
    if (id === spark)
      radial(ctx, 0, 0, 63, [
        [0, '#fff'],
        [0.1, '#fff'],
        [0.26, '#ffffff7a'],
        [0.48, '#ffffff1b'],
        [1, '#fff0'],
      ])
    if (id === smear) {
      ctx.scale(1, 0.08)
      radial(ctx, 0, 0, 62, [
        [0, '#fff'],
        [0.65, '#ffffff73'],
        [1, '#fff0'],
      ])
    }
    if (id === bulb) {
      radial(ctx, 0, 0, 57, [
        [0, '#fff'],
        [0.3, '#ffffffc5'],
        [0.7, '#ffffff82'],
        [0.87, '#ffffffcf'],
        [0.98, '#fff'],
        [1, '#fff0'],
      ])
      radial(ctx, -19, -24, 18, [
        [0, '#fff'],
        [0.4, '#fff'],
        [1, '#fff0'],
      ])
    }
    if (id === glint || id === star) {
      const big = id === star
      radial(ctx, 0, 0, 61, [
        [0, '#fff'],
        [0.12, '#ffffffb5'],
        [0.45, '#ffffff1c'],
        [1, '#fff0'],
      ])
      for (let i = 0; i < (big ? 8 : 4); i++) {
        const w = big ? (i % 2 ? 4 : 7) : 4
        const r = big ? (i % 2 ? 31 : i % 4 ? 47 : 61) : 60
        for (const dir of [1, -1]) {
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(0, -r)
          ctx.lineTo(w * dir, -w)
          ctx.lineTo(w * dir, 0)
          ctx.fillStyle = big && dir === 1 ? '#ffb139' : '#fffce3'
          ctx.fill()
        }
        ctx.rotate(big ? TAU / 8 : TAU / 4)
      }
      radial(ctx, 0, 0, 18, [
        [0, '#fff'],
        [0.52, '#fff'],
        [1, '#fff0'],
      ])
    }
    if (id === flake) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      for (let i = 0; i < 6; i++) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -59)
        for (const h of [28, 40]) {
          ctx.moveTo(-13, -h - 10)
          ctx.lineTo(0, -h)
          ctx.lineTo(13, -h - 10)
        }
        ctx.moveTo(0, -19)
        ctx.lineTo(16, -10)
        ctx.stroke()
        ctx.rotate(TAU / 6)
      }
    }
    if (id >= 8) {
      ctx.font = 'bold 112px Menlo, "Courier New", monospace'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff'
      ctx.fillText(glyphs[id - 8], 0, 5, 118)
    }
    ctx.restore()
  }
  return ctx.canvas
}

export function tree(seed) {
  const rng = random(seed)
  const scatter = () => rng() + rng() + rng() - 1.5
  const points = []
  function put(x, y, z, id, size, r, g, b, opacity = 1) {
    points.push({ x, y, z, id, size, r: r * opacity, g: g * opacity, b: b * opacity })
  }
  const gold = [1, 0.61, 0.17],
    cream = [1, 0.88, 0.57],
    jade = [0.13, 0.85, 0.54],
    ice = [0.62, 1, 0.88],
    red = [1, 0.025, 0.075]
  const pick = (a) => a[Math.floor(rng() * a.length)]
  // Boughs are sprays of type on curved spines. Stagger adjacent whorls
  // so the gaps cast a scalloped silhouette instead of stacked cones.
  for (let row = 0; row < 13; row++) {
    const v = row / 12,
      count = 10 + Math.floor(v * 21)
    const R = 25 + 239 * Math.pow(v, 0.96)
    const bottom = 291 - v * 537
    for (let k = 0; k < count; k++) {
      const angle = ((k + rng() * 0.35) * TAU) / count + row * 2.4
      const rad = R * (0.91 + rng() * 0.15),
        dy = scatter() * (11 + 15 * v)
      const sweep = scatter() * 0.29
      const lit = 0.48 + rng() * 0.56
      for (let j = 0; j < 54 + v * 113; j++) {
        const u = Math.pow(rng(), 0.6)
        const s = rad * (0.37 + 0.63 * u)
        const spread = (0.96 - u * 0.75) * (13 + v * 24)
        const side = scatter() * spread
        const a = angle + (1 - u) * sweep
        const x = Math.sin(a) * s + Math.cos(a) * side
        const y =
          bottom +
          dy +
          (1 - u) * (46 + v * 48) -
          Math.sin(u * 3.4) * (12 + v * 16) +
          scatter() * spread +
          Math.abs(side) * 0.36
        const z = Math.cos(a) * s - Math.sin(a) * side
        const tip = u > 0.81
        const c = rng()
        const tint = c < 0.08 ? cream : c < 0.28 ? ice : c < 0.56 ? jade : [0.035, 0.53, 0.36]
        const alpha = lit * (0.24 + rng() * 0.97) * (tip ? 1.2 : 0.8)
        const type = rng()
        if (type < 0.036) put(x, y, z, haze, 23 + rng() * 51, ...jade, 0.1 * lit)
        else if (type < 0.58)
          put(
            x,
            y,
            z,
            rng() < 0.16 ? spark : dot,
            (1.1 + rng() ** 3 * 4.3) * (tip ? 1.1 : 1),
            ...tint,
            alpha,
          )
        else put(x, y, z, glyph(rng, '*++xx.::#/<>01{}=^'), 5.4 + rng() ** 1.6 * 9, ...tint, alpha)
      }
    }
  }
  // Strings wrap around the same centre line used for the train in the city.
  for (let i = 0; i < 6200; i++) {
    const t = rng(),
      a = t * TAU * 4.65 + 1.8
    const r = 16 + t * 263
    const s = rng()
    const offset =
      s < 0.55 ? scatter() * 1.65 : s < 0.69 ? 12 + 5 * Math.sin(a) : scatter() * (10 + t * 17)
    const x = (r + scatter() * 7) * Math.sin(a),
      z = (r + scatter() * 7) * Math.cos(a)
    const y = 318 - 549 * t - 23 * Math.cos(a) + offset
    if (s < 0.55) put(x, y, z, dot, 1.35 + rng() * 2.25, ...gold, 0.8)
    else if (s < 0.69) put(x, y, z, dot, 1.7, ...cream, 0.68)
    else if (s < 0.77) put(x, y, z, haze, 20 + rng() * 38, ...gold, 0.23)
    else
      put(
        x,
        y,
        z,
        rng() < 0.38 ? glyph(rng, '+*.:') : spark,
        4 + rng() * 10,
        ...pick([cream, gold]),
        0.46 + rng() * 0.68,
      )
  }
  for (let i = 0; i < 216; i++) {
    const t = (i + 0.5) / 216,
      a = TAU * 4.65 * t + 1.8
    const x = Math.sin(a) * (19 + 265 * t),
      y = 318 - 549 * t - 23 * Math.cos(a),
      z = Math.cos(a) * (19 + 265 * t)
    put(x, y, z, haze, 40, ...gold, 0.6)
    put(x, y, z, dot, 4 + rng() * 3, ...cream)
    if (i % 6 === 1) put(x, y, z, glint, 17 + rng() * 18, ...cream)
  }
  for (let i = 0; i < 415; i++) {
    const t = rng() ** 0.65,
      a = i * 2.39996,
      r = 17 + t * 250
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = 315 - 556 * t
    const c = pick([cream, gold, red, ice, red])
    put(x, y, z, haze, 24 + rng() * 28, ...c, 0.44)
    put(x, y, z, dot, 2 + rng() * 4, ...c, 1.35)
    if (i % 6 === 0) put(x, y, z, glint, 10 + rng() * 22, ...c)
  }
  // Larger baubles, with a tiny reflection toward the top left.
  for (let i = 0; i < 92; i++) {
    const t = Math.sqrt((i + 2) / 94),
      a = i * 2.39996 + seed * 0.31,
      r = 16 + 259 * t
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = 319 - 556 * t + scatter() * 12
    const size = (8 + rng() * 11) * (0.65 + 0.45 * t)
    const frost = i % 6 === 2
    const c = frost ? cream : i % 3 === 0 ? gold : red
    put(x, y, z, haze, size * 4.9, ...c, 0.64)
    put(x, y, z, frost ? flake : bulb, size * (frost ? 1.6 : 1), ...c, 1.15)
    if (!frost) put(x - size * 0.13, y + size * 0.16, z + 1, spark, size * 0.63, ...cream, 0.95)
  }
  for (let i = 0; i < 620; i++) {
    const a = rng() * TAU,
      r = rng() * 18
    put(
      r * Math.cos(a),
      -284 + rng() * 66,
      r * Math.sin(a),
      rng() < 0.6 ? dot : glyph(rng, '1.:'),
      1 + rng() * 6,
      ...gold,
      0.24 + rng() * 0.42,
    )
  }
  for (let i = 0; i < 750; i++) {
    const t = rng(),
      a = rng() * TAU,
      r = (28 + t * 254) * (1 + rng() * 0.36)
    put(
      Math.sin(a) * r,
      328 - t * 578,
      Math.cos(a) * r,
      rng() < 0.46 ? glyph(rng) : spark,
      4 + rng() * 12,
      ...pick([jade, ice, cream, gold]),
      0.18 + rng() * 0.67,
    )
  }
  return points
}
