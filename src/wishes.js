import { random } from './art.js'

const el = (id) => document.getElementById(id)
const key = 'noel.wishes.v1'
function crystal(message) {
  let hash = 7521
  for (const ch of message) hash = (31 * hash + ch.codePointAt(0)) | 0
  const rng = random(hash)
  let branch = 'M0 0V-46 M0 -8L7 -4'
  for (const level of [12, 22, 32]) {
    const y = level + Math.floor(rng() * 6),
      dx = 4 + Math.floor(rng() * 11)
    branch += 'M-' + dx + ' -' + (y + dx * 0.81) + 'L0 -' + y + ' ' + dx + ' -' + (y + dx * 0.81)
  }
  if (rng() < 0.5) branch += 'M0 -38l4 -5 -4 -5 -4 5Z'
  return (
    '<svg aria-hidden="true" viewBox="-50 -50 100 100" fill="none" stroke="#ffe0a3" stroke-width="1.7" stroke-linecap="round">' +
    Array.from(
      { length: 6 },
      (_, i) => '<path transform="rotate(' + i * 60 + ')" d="' + branch + '"/>',
    ).join('') +
    '</svg>'
  )
}
export function wishes(reduced, notify) {
  const dialog = el('wishing'),
    message = el('message'),
    form = el('composer')
  const sky = el('constellations')
  let list = [],
    openIndex = -1
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(saved)) list = saved.filter((s) => typeof s === 'string' && s.length <= 140)
  } catch {}
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(list))
    } catch {
      notify('Storage unavailable. Changes last until you reload.')
    }
  }
  function show(i = -1) {
    const writing = i < 0
    openIndex = i
    form.hidden = !writing
    el('memory').hidden = writing
    el('wishTitle').textContent = writing ? 'Make a wish' : 'Your wish'
    el('saved').textContent = writing ? '' : list[i]
    el('crystal').innerHTML = crystal(writing ? message.value : list[i])
    dialog.showModal()
    if (writing) message.focus()
  }
  function place() {
    sky.replaceChildren()
    list.forEach((s, i) => {
      const button = document.createElement('button')
      const column = i % 2 ? 1 : -1
      const dx = 25 + ((i * 7.29 + 8) % 18)
      button.className = 'wish-star'
      button.setAttribute('aria-label', 'Read wish ' + (i + 1))
      button.innerHTML = crystal(s)
      button.style.left = 50 + column * dx + '%'
      button.style.top = 18 + ((i * 19.78 + 9) % 48) + '%'
      // Small satellite stars trace a different asterism for each message.
      const rng = random(Array.from(s).reduce((n, c) => (31 * n + c.codePointAt(0)) | 0, 3751))
      const constellation = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      constellation.setAttribute('viewBox', '-90 -90 180 180')
      constellation.classList.add('asterism')
      const positions = Array.from({ length: 5 }, (_, j) => {
        const a = ((j + rng() * 0.4) * Math.PI * 2) / 5,
          r = 36 + rng() * 42
        return [Math.sin(a) * r, Math.cos(a) * r]
      })
      const path = positions.map(([x, y]) => x + ',' + y).join(' ')
      constellation.innerHTML =
        '<polyline points="0,0 ' +
        path +
        '" />' +
        positions.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="1.6" />').join('')
      constellation.style.left = button.style.left
      constellation.style.top = button.style.top
      constellation.setAttribute('aria-hidden', 'true')
      button.onclick = () => show(i)
      sky.append(constellation, button)
    })
  }
  function release(s) {
    const destination = sky.lastElementChild
    if (reduced) return
    destination.previousElementSibling.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 1500,
      duration: 1000,
      fill: 'backwards',
    })
    const box = destination.getBoundingClientRect()
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2
    destination.animate(
      [
        { opacity: 0 },
        { opacity: 0, offset: 0.67 },
        { opacity: 1, filter: 'brightness(5)' },
        { opacity: 1 },
      ],
      { duration: 2100 },
    )
    const letters = Array.from(s).filter((ch) => ch.trim())
    letters.forEach((letter, i) => {
      const element = document.createElement('span')
      element.textContent = letter
      el('flight').appendChild(element)
      const a = i * 2.39996,
        r = 38 + (i % 13) * 4
      const transform = (u, v) => 'translate(' + u + 'px,' + v + 'px)'
      const anim = element.animate(
        [
          {
            transform: transform(innerWidth * 0.5 + ((i % 18) - 9) * 10, innerHeight * 0.6),
            opacity: 0,
          },
          {
            transform: transform(
              innerWidth * 0.5 + r * Math.sin(a),
              innerHeight * 0.41 + r * Math.cos(a),
            ),
            opacity: 1,
            offset: 0.36,
          },
          { transform: transform(x - 6, y - 12), opacity: 1, offset: 0.9 },
          { transform: transform(x - 6, y - 12), opacity: 0 },
        ],
        { duration: 1500, delay: (i / letters.length) * 430, easing: 'ease-in-out', fill: 'both' },
      )
      anim.onfinish = () => element.remove()
    })
  }
  el('wish').onclick = () => show()
  message.oninput = () => {
    el('send').disabled = !message.value.trim()
    el('crystal').innerHTML = crystal(message.value)
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const value = message.value.trim()
    if (!value) return
    list.push(value)
    save()
    dialog.close()
    message.value = ''
    el('send').disabled = true
    place()
    release(value)
  }
  el('forget').onclick = () => {
    list.splice(openIndex, 1)
    dialog.close()
    save()
    place()
  }
  place()
}
