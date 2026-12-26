import * as THREE from 'three'
import { tree, sprites, star, haze, spark, glint, dot, random } from './art.js'
import { village } from './city.js'
import { skyMap, scenery } from './night.js'
import * as shaders from './shaders.js'

const attr = (data, n) => new THREE.Float32BufferAttribute(data, n)
const vector = () => new THREE.Vector2()
function put(buffer, key, points, fields) {
  const data = new Float32Array(points.length * fields.length)
  let i = 0
  for (const p of points) for (const name of fields) data[i++] = p[name]
  buffer.setAttribute(key, new THREE.BufferAttribute(data, fields.length))
}

function mapCloud(buffer, points, city = false) {
  const keys = city ? ['street', 'lamps', 'lightStyle'] : ['position', 'tint', 'style']
  put(buffer, keys[0], points, ['x', 'y', 'z'])
  put(buffer, keys[1], points, ['r', 'g', 'b'])
  put(buffer, keys[2], points, ['id', 'size'])
}

export function renderer(canvas, context) {
  const gpu = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  const world = new THREE.Scene()
  const screen = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000)
  camera.position.z = 1800
  const layer = new THREE.WebGLRenderTarget(1, 1)
  const atlas = new THREE.CanvasTexture(sprites())
  const uniforms = {}
  for (const name of [
    'city',
    'hole',
    'time',
    'turn',
    'beat',
    'sizeScale',
    'mousePower',
    'zoom',
    'waterline',
    'incline',
    'drift',
    'focus',
    'arrival',
    'cityFit',
  ]) {
    uniforms[name] = { value: 0 }
  }
  for (const name of ['centre', 'span', 'mouse', 'portal']) uniforms[name] = { value: vector() }
  uniforms.atlas = { value: atlas }
  uniforms.sceneMap = { value: layer.texture }
  uniforms.sky = { value: null }
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: shaders.compositeVertex,
      fragmentShader: shaders.composite,
      depthTest: false,
    }),
  )
  plane.frustumCulled = false
  screen.add(plane)

  function cloud(points, kind, order = 3) {
    const geo = new THREE.BufferGeometry()
    mapCloud(geo, points)
    geo.setAttribute('seed', attr(Float32Array.from({ length: points.length }, random(1912)), 1))
    const group = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: shaders.pointVertex,
        fragmentShader: shaders.pointFragment,
        defines: { [kind]: 1 },
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    group.frustumCulled = false
    group.renderOrder = order
    world.add(group)
    return group
  }
  const crown = cloud(
    [
      [haze, 184, 1, 0.49, 0.08],
      [haze, 93, 1, 0.55, 0.12],
      [star, 96, 1, 1, 1],
      [spark, 41, 1, 0.9, 0.48],
    ].map(([id, size, r, g, b]) => ({ x: 0, y: 350, z: 20, id, size, r, g, b })),
    'CROWN',
    5,
  )

  const town = village()
  const walls = new THREE.BufferGeometry()
  walls.setAttribute('position', attr(town.vertices, 3))
  walls.setAttribute('shade', attr(town.colors, 3))
  const buildings = new THREE.Mesh(
    walls,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: shaders.wallVertex,
      fragmentShader: shaders.wallFragment,
      side: THREE.DoubleSide,
      transparent: true,
    }),
  )
  buildings.frustumCulled = false
  buildings.renderOrder = 1
  buildings.material.forceSinglePass = true
  world.add(buildings)

  let points
  function plant(seed) {
    if (points) remove(points)
    const pine = tree(seed).sort((a, b) => a.y - b.y)
    points = cloud(pine, 'MORPH')
    const lights = town.lights.sort((a, b) => a.y - b.y)
    const targets = pine.map((_, i) => lights[Math.floor((i * lights.length) / pine.length)])
    mapCloud(points.geometry, targets, true)
  }
  plant(25)
  const train = []
  const lamp = (i, y, id, size, r, g, b) => train.push({ x: 0, y, z: 0, id, size, r, g, b, i })
  for (let i = 0; i < 116; i++) {
    if (i % 30 > 26) continue
    lamp(i, -204, dot, 6, 1, 0.09, 0.045)
    lamp(i, -195, dot, 4, 0.94, 0.65, 0.23)
    if (i % 6 < 4) {
      lamp(i, -199, dot, 5, 1, 0.73, 0.35)
      lamp(i, -199, haze, 18, 0.98, 0.42, 0.09)
    }
  }
  lamp(0, -200, haze, 55, 1, 0.58, 0.3)
  lamp(0, -200, glint, 34, 1, 0.91, 0.62)
  const express = cloud(train, 'SCENE', 4)
  function remove(group) {
    group.geometry.dispose()
    group.material.dispose()
    world.remove(group)
  }
  let sceneryLayers = [],
    pixelRatio = 1,
    scale = 1,
    innerW,
    innerH
  function resolution() {
    gpu.setPixelRatio(pixelRatio)
    gpu.setSize(innerW, innerH, false)
    layer.setSize(canvas.width, canvas.height)
    uniforms.sizeScale.value = scale * pixelRatio
  }
  function resize(w, h) {
    innerW = w
    innerH = h
    const narrow = w <= 720 && h > 540
    const aspect = w / h
    const height = Math.max(h <= 540 ? 1120 : 1000, (narrow ? 655 : 890) / aspect)
    const width = height * aspect
    const y = narrow ? Math.min(94, height * 0.052) : 0
    scale = h / height
    const ground = -283 + y
    camera.left = -width * 0.5
    camera.right = width * 0.5
    camera.top = height * 0.5
    camera.bottom = -height * 0.5
    camera.updateProjectionMatrix()
    uniforms.waterline.value = ground
    uniforms.cityFit.value = Math.min(1, width / 890)
    uniforms.centre.value.set(0, y)
    uniforms.span.value.set(width, height)
    pixelRatio = Math.max(0.85, Math.min(devicePixelRatio, 2, Math.sqrt(3700000 / (w * h))))
    resolution()
    const sky = uniforms.sky
    sky.value?.dispose()
    sky.value = new THREE.CanvasTexture(skyMap(aspect, 0.5 - ground / height))
    sceneryLayers.forEach(remove)
    const { field, shore, snow } = scenery(width, height, ground)
    sceneryLayers = [cloud(field, 'SKY', 0), cloud(shore, 'BANK', 0), cloud(snow, 'SNOW', 6)]
  }
  function render(state) {
    for (const key of [
      'time',
      'city',
      'hole',
      'beat',
      'turn',
      'incline',
      'drift',
      'zoom',
      'focus',
      'mousePower',
      'arrival',
    ])
      uniforms[key].value = state[key]
    uniforms.mouse.value.set(state.mx / scale, state.my / scale)
    uniforms.portal.value.set(state.px / scale, state.py / scale)
    buildings.visible = state.city > 0.715 && state.hole < 0.14
    express.visible = state.city > 0.97 && state.hole < 0.085
    crown.visible = state.hole < 0.42
    if (express.visible) {
      const positions = express.geometry.attributes.position
      for (let i = 0; i < train.length; i++) {
        const a = state.time * 0.36 - train[i].i * 0.0043
        positions.setXYZ(i, Math.sin(a) * 403, train[i].y, Math.cos(a) * 403)
      }
      positions.needsUpdate = true
    }
    gpu.setRenderTarget(layer)
    gpu.render(world, camera)
    gpu.setRenderTarget(null)
    gpu.render(screen, camera)
  }
  return {
    render,
    resize,
    plant,
    reduce() {
      if (pixelRatio > 1.12) {
        pixelRatio = Math.max(1, pixelRatio * 0.8)
        resolution()
      }
    },
  }
}
