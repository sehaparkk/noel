import './style.css'
import { clamp, mix } from './art.js'
import { renderer } from './render.js'
import { wishes } from './wishes.js'

const el = (id) => document.getElementById(id)
const canvas = el('world'),
  tabs = [...document.querySelectorAll('[data-scene]')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const state = {
  time: 0,
  city: 0,
  hole: 0,
  beat: 0,
  turn: 0.18,
  incline: 0.14,
  zoom: 1,
  drift: 0,
  mx: 0,
  my: 0,
  mousePower: 0,
  px: 0,
  py: 0,
  focus: 0,
}
state.arrival = reduced ? 0 : 0.48
let toast
function notify(s) {
  clearTimeout(toast)
  el('notice').textContent = s
  el('notice').classList.add('show')
  toast = setTimeout(() => el('notice').classList.remove('show'), 3200)
}

const context = canvas.getContext('webgl2', { alpha: false, antialias: false })
const stage = context ? renderer(canvas, context) : (await import('./simple.js')).simple(canvas)
const resize = () => stage.resize(innerWidth, innerHeight)
resize()
let resizeTimer
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(resize, 130)
})
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  notify('Graphics paused. Restoring the sky…')
})
canvas.addEventListener('webglcontextrestored', () => location.reload())

wishes(reduced, notify)
document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    const b = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      dialog.close()
  }
})
el('help').onclick = () => el('guide').showModal()

let index = 0,
  targetCity = 0,
  targetHole = 0,
  rotation = 0.18,
  tilt = 0.14,
  zoom = 1,
  power = 0
let depth = 0,
  portalStart = null,
  entered = false
function reflectScene(i) {
  index = i
  tabs.forEach((tab, j) => tab.setAttribute('aria-pressed', j === i))
  el('hint').lastElementChild.textContent = ['Drag to explore', 'Drag to rotate', 'Move to bend light'][
    i
  ]
  canvas.setAttribute(
    'aria-label',
    [
      'A Christmas tree of glowing letters. Drag to reveal the city.',
      'A snowy clock tower and a moving train. Drag to orbit.',
      'A black hole. Move the pointer to bend its stars.',
    ][i],
  )
}
function select(i) {
  if (portalStart !== null) return
  state.arrival = 0
  reflectScene(i)
  targetHole = i === 2 ? 1 : 0
  if (i !== 2) targetCity = i
  tilt = 0.14
  zoom = 1
  if (i === 0) rotation = 0.18
}
tabs.forEach((b, i) => (b.onclick = () => select(i)))
el('home').onclick = () => {
  if (portalStart !== null) return
  const replay = index === 0 && !reduced
  if (depth) {
    stage.plant(25)
    depth = 0
  }
  select(0)
  if (replay) state.arrival = 1
}
function journey(x, y) {
  if (index === 2 || portalStart !== null) return
  if (reduced) {
    stage.plant(25 + ++depth * 17)
    select(0)
    return
  }
  state.px = (x - innerWidth * 0.5) / state.zoom
  state.py = (innerHeight * 0.5 - y) / state.zoom
  portalStart = performance.now()
  entered = false
}
function portal(now) {
  const t = clamp((now - portalStart) / 2100)
  if (t >= 0.5 && !entered) {
    stage.plant(25 + ++depth * 17)
    targetCity = state.city = 0
    rotation = state.turn = 0.18
    zoom = 1
    state.px = state.py = 0
    reflectScene(0)
    entered = true
  }
  state.focus = Math.sin(t * Math.PI) ** 3
  state.zoom = mix(zoom, 6, state.focus)
  if (t === 1) portalStart = null
}

let ac,
  analyser,
  track,
  volume,
  enabled = false
const bins = new Uint8Array(64)
el('sound').onclick = async () => {
  try {
    if (!ac) {
      ac = new AudioContext()
      volume = ac.createGain()
      volume.gain.value = 0
      analyser = ac.createAnalyser()
      analyser.fftSize = 128
      analyser.minDecibels = -94
      analyser.maxDecibels = -26
      analyser.connect(volume).connect(ac.destination)
    }
    await ac.resume()
    if (!track) {
      el('sound').disabled = true
      const resp = await fetch('./nocturne.mp3')
      if (!resp.ok) throw Error('Audio unavailable')
      const source = ac.createBufferSource()
      source.buffer = await ac.decodeAudioData(await resp.arrayBuffer())
      source.loop = true
      source.connect(analyser)
      source.start()
      track = source
    }
    enabled = !enabled
    volume.gain.setTargetAtTime(enabled ? 2.4 : 0, ac.currentTime, 0.18)
    el('soundText').textContent = enabled ? 'Sound on' : 'Sound off'
    el('sound').setAttribute('aria-pressed', enabled)
  } catch {
    notify('The music couldn’t load. Tap Sound to retry.')
  } finally {
    el('sound').disabled = false
  }
}

function hideControls(hide) {
  if (hide && document.activeElement instanceof HTMLElement) document.activeElement.blur()
  document.body.classList.toggle('hidden', hide)
  el('reveal').hidden = !hide
}
function fullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen()
    return
  }
  hideControls(true)
  if (document.documentElement.requestFullscreen)
    document.documentElement.requestFullscreen().catch(() => {})
}
el('fullscreen').onclick = fullscreen
el('reveal').onclick = () => {
  hideControls(false)
  if (document.fullscreenElement) document.exitFullscreen()
}
document.addEventListener('fullscreenchange', () => hideControls(!!document.fullscreenElement))
window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
  if (e.key === 'Escape') {
    hideControls(false)
    return
  }
  if (e.key === ' ' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return
  switch (e.key.toLowerCase()) {
    case 'arrowleft':
      select((index + 2) % 3)
      break
    case 'arrowright':
      select((index + 1) % 3)
      break
    case ' ':
      select(index === 2 ? 0 : 2)
      break
    case 'h':
      hideControls(!document.body.classList.contains('hidden'))
      break
    case 'm':
      el('sound').click()
      break
    case 'f':
      fullscreen()
      break
    case 'w':
      hideControls(false)
      el('wish').click()
      break
    case '?':
      el('help').click()
      break
    case '+':
    case '=':
      zoom = clamp(zoom * 1.2, 0.68, 3.2)
      break
    case '-':
      zoom = clamp(zoom / 1.2, 0.68, 3.2)
      break
    default:
      return
  }
  e.preventDefault()
})

const touch = new Map()
let drag,
  pinch = 0,
  previousTap
function distance() {
  const [a, b] = touch.values()
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
function point(e) {
  state.mx = e.clientX - innerWidth * 0.5
  state.my = innerHeight * 0.5 - e.clientY
  power = 1
}
canvas.onpointerdown = (e) => {
  if (portalStart !== null) return
  canvas.setPointerCapture(e.pointerId)
  touch.set(e.pointerId, e)
  point(e)
  if (touch.size === 1)
    drag = { x: e.clientX, y: e.clientY, r: rotation, t: tilt, tree: index === 0, swipe: 0 }
  else {
    pinch = distance()
    drag = null
    previousTap = null
  }
}
canvas.onpointermove = (e) => {
  point(e)
  if (!touch.has(e.pointerId)) return
  touch.set(e.pointerId, e)
  if (touch.size > 1) {
    const next = distance()
    if (pinch > 0) zoom = clamp((zoom * next) / pinch, 0.68, 3.2)
    pinch = next
  } else if (drag) {
    const dx = (e.clientX - drag.x) / Math.min(850, innerWidth)
    rotation = drag.r + dx * 4.2
    if (drag.tree) {
      drag.swipe = clamp(Math.abs(dx) * 3.45)
      targetCity = drag.swipe
      if (targetCity > 0.47 !== (index === 1)) reflectScene(targetCity > 0.47 ? 1 : 0)
    }
    tilt = clamp(drag.t - (e.clientY - drag.y) * 0.0014, -0.08, 0.42)
  }
}
function up(e) {
  if (!touch.has(e.pointerId)) return
  touch.delete(e.pointerId)
  if (drag?.tree) {
    targetCity = drag.swipe > 0.32 ? 1 : 0
    reflectScene(targetCity)
    if (!targetCity) rotation = 0.18
  }
  if (drag && e.type === 'pointerup' && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) {
    if (
      previousTap &&
      e.timeStamp - previousTap.timeStamp < 360 &&
      Math.hypot(e.clientX - previousTap.clientX, e.clientY - previousTap.clientY) < 32
    ) {
      journey(e.clientX, e.clientY)
      previousTap = null
    } else previousTap = e
  }
  if (e.pointerType !== 'mouse') power = 0
  drag = null
}
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = up
canvas.onpointerleave = () => (power = 0)
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    zoom = clamp(
      zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1) * 0.001, -0.32, 0.32)),
      0.68,
      3.2,
    )
  },
  { passive: false },
)

let last = performance.now(),
  slow = 0
function animate(now) {
  const delta = Math.max(0, (now - last) * 0.001)
  const dt = Math.min(0.08, delta)
  last = now
  if (!reduced) {
    state.arrival = Math.max(0, state.arrival - dt * 0.72)
    state.time += dt
    state.drift = 0.075 * Math.sin(state.time * 0.28)
    if (index === 1 && !drag) rotation += dt * 0.035
  }
  if (delta > 0.032 && delta < 0.2) slow++
  else slow = Math.max(slow - 1, 0)
  if (slow > 28) {
    stage.reduce()
    slow = 0
  }
  const smooth = (rate) => (reduced ? 1 : 1 - Math.exp(-rate * dt))
  const shift = (v, t, rate) => (Math.abs(v - t) < 0.0005 ? t : mix(v, t, smooth(rate)))
  state.turn = shift(state.turn, rotation, 8)
  state.incline = shift(state.incline, tilt, 7)
  state.mousePower = shift(state.mousePower, power, 5)
  state.city = shift(state.city, targetCity, drag ? 7 : 3.2)
  state.hole = reduced ? targetHole : state.hole + clamp(targetHole - state.hole, -dt * 0.46, dt * 0.46)
  if (portalStart !== null) portal(now)
  else state.zoom = shift(state.zoom, zoom, 8)
  if (enabled && !reduced) {
    analyser.getByteFrequencyData(bins)
    state.beat = shift(state.beat, (bins[0] + bins[1] + bins[2]) / 765, 4)
  } else state.beat = shift(state.beat, 0, 4)
  stage.render(state)
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
