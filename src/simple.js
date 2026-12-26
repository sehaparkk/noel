// Lightweight 2D renderer for browsers without WebGL2.
import { tree, sprites, TAU, mix, random } from './art.js'
import { skyMap, scenery } from './night.js'
import { village } from './city.js'

export function simple(canvas) {
  const ctx = canvas.getContext('2d')
  const atlas = sprites()
  const colors = ['#ffd693', '#7af5be', '#fffcee', '#ff4453', '#99d9ff']
  const textures = colors.map((c) => {
    const result = document.createElement('canvas')
    result.width = result.height = 1024
    const pen = result.getContext('2d')
    pen.drawImage(atlas, 0, 0)
    pen.globalCompositeOperation = 'source-in'
    pen.fillStyle = c
    pen.fillRect(0, 0, 1024, 1024)
    return result
  })
  const town = village().lights
  let pts, w, h, scale, bg, base, sky
  function plant(seed) {
    const rng = random(23)
    pts = tree(seed)
      .filter((p, i) => i % 3 === 0 && p.z > 0)
      .map((p) => ({ ...p, t: town[Math.floor(rng() * town.length)], seed: rng() }))
  }
  plant(25)
  function draw(p, x, y, c = p, size = p.size) {
    const id = p.id,
      r = Math.max(1, size)
    const index =
      c.r > c.g * 3 ? 3 : c.g > c.r * 1.35 ? 1 : c.b > c.r * 1.2 ? 4 : c.b < c.r * 0.75 ? 0 : 2
    ctx.globalAlpha = Math.min(1, Math.max(c.r, c.g, c.b))
    ctx.drawImage(
      textures[index],
      (id % 8) * 128,
      Math.floor(id / 8) * 128,
      128,
      128,
      x - r * 0.5,
      -y - r * 0.5,
      r,
      r,
    )
  }
  function resize(width, height) {
    w = canvas.width = width
    h = canvas.height = height
    scale = Math.min(h / 1000, w / 670)
    base = w < 720 ? 50 : 0
    bg = skyMap(w / h, 0.5 + ((283 - base) * scale) / h)
    sky = scenery(w / scale, h / scale, base - 283)
  }
  let last = 0
  function render(state) {
    if (performance.now() - last < 40) return
    last = performance.now()
    ctx.globalAlpha = 1
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(bg, 0, 0, w, h)
    ctx.setTransform(scale, 0, 0, scale, w / 2, h / 2)
    ctx.globalCompositeOperation = 'lighter'
    for (const p of sky.field) draw(p, p.x, p.y)
    for (let i = 0; i < sky.shore.length; i += 3) {
      const p = sky.shore[i]
      draw(p, p.x, p.y)
    }
    for (const p of sky.snow)
      draw(
        p,
        p.x,
        ((((p.y - state.time * 17 + (h / scale) * 1.5) % (h / scale)) + h / scale) % (h / scale)) -
          (h / scale) * 0.5,
      )
    ctx.scale(state.zoom, state.zoom)
    ctx.translate(0, -base)
    const { city, hole, time, turn } = state
    for (const p of pts) {
      const t = p.t
      const x = mix(p.x, t.x * Math.cos(turn) - t.z * Math.sin(turn), city)
      const y = mix(p.y, t.y, city)
      const a = p.seed * TAU * 500 + time * 0.44 + turn,
        r = 118 + p.seed ** 2 * 400
      const dx = Math.cos(a) * r,
        dy = Math.sin(a) * r * 0.24 + dx * 0.25
      const u = Math.abs(1 - 2 * hole)
      const position = hole < 0.5 ? [x * u, y * u] : [dx * u, dy * u]
      if (hole > 0.7 && Math.hypot(...position) < 100) continue
      const q = city > 0.55 ? t : p
      draw(q, ...position, hole > 0.5 ? { r: 1, g: 0.72, b: 0.3 } : q)
    }
    if (hole < 0.4) draw({ id: 3, r: 1, g: 1, b: 0.78, size: 95 }, 0, 350)
    else {
      ctx.globalAlpha = 1
      ctx.strokeStyle = '#ffd284'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(0, 0, 100 * Math.abs(hole * 2 - 1), 0, TAU)
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  return { render, plant, resize, reduce() {} }
}
