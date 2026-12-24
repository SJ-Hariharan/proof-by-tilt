import { VALUES, describe, truth } from './engine.mjs'

const INK = '#152e45'
export const CENTER = 450
export const AXIS = 254
export const GAP = 75
const slot = (dir, n) => CENTER + dir * GAP * n
const join = (arr, fn) => arr.map(fn).join('')
const xy = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`

function paint(p) {
  const gradient = (id, colors, vertical = false) =>
    `<linearGradient id="${p}${id}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${join(colors, (c,i) =>
      `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`)}</linearGradient>`
  return `<defs>
    ${gradient('bar', ['#476788','#2d4d66','#28435c','#172e4b'],true)}
    ${gradient('plate', ['#718fa2','#f3f7ee','#e8f2f2','#9db8c4','#7590a3'])}
    ${gradient('pin', ['#fffdeb','#d4e2e4','#98adbc'],true)}
    ${gradient('stand', ['#ffed89','#ffd355','#ffbf38','#ed9327'],true)}
    ${gradient('coral', ['#e74722','#ff7436','#ff844a','#ff6735','#f85520','#db3b20'])}
    ${gradient('azure', ['#1453bf','#388df7','#53aaff','#268afa','#2370e7','#1553c6'])}
    <radialGradient id="${p}shadow"><stop stop-color="#183c55" stop-opacity=".25"/><stop offset="1" stop-color="#16334b" stop-opacity="0"/></radialGradient>
    <pattern id="${p}lines" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="2.2" height="7" fill="#9b5b1a" opacity=".28"/>
    </pattern>
  </defs>`
}

function yardstick(p) {
  const tick = (i) => {
    const x = CENTER + i * GAP / 5, major = !(i % 5)
    return `<path d="M${x} 233v${major ? 11 : 6}" stroke="${major ? '#fff3d8' : '#b7cbd5'}" stroke-width="${major ? 3 : 1.6}"/>`
  }
  return `<g stroke="${INK}" stroke-linejoin="round">
    <rect x="31" y="224" width="838" height="65" rx="15" fill="#132f49" stroke-width="3"/>
    <rect x="30" y="222" width="840" height="60" rx="13" fill="url(#${p}bar)" stroke-width="3"/>
    <path d="M38 235q0-6 10-6h804q10 0 10 6" stroke="#94afbf" stroke-width="3" fill="none"/>
    <path d="M44 279h812" stroke="#5e8095" stroke-width="2"/>
    ${join(Array.from({length:55},(_,i)=>i-27),tick)}
    ${join([45,855],x=>`<circle cx="${x}" cy="254" r="7" fill="url(#${p}pin)" stroke-width="2.5"/>
      <path d="M${x-3} 257l6-6" stroke-width="2"/>`)}
    <g fill="#fffcef" stroke="none" text-anchor="middle" font-size="29" font-weight="750">
      ${join([-1,1],dir => join(VALUES,n=>`<text x="${slot(dir,n)}" y="272">${n}</text>`))}
    </g>
  </g>`
}

function stack(p, dir, count, dist, editable) {
  const name = dir === -1 ? 'coral' : 'azure'
  const shade = dir === -1 ? '#fe9c68' : '#73c2ff'
  const deep = dir === -1 ? '#a6321d' : '#143d85'
  const x = slot(dir,dist), cap = 212 - 24 * count
  const rings = Array.from({length:count},(_,i)=>`<g transform="translate(0 ${218-i*24})">
    <path d="M-37-23V-4C-37 7 37 7 37-4v-19z" fill="url(#${p}${name})" stroke="${deep}" stroke-width="2.8"/>
    <ellipse cy="-23" rx="37" ry="6" fill="${shade}" stroke="${deep}" stroke-width="2.7"/>
    <ellipse cy="-23" rx="11" ry="2.8" fill="${deep}"/>
    <path d="M-29-15v6m6-5v6" stroke="#fff7da" stroke-width="3.7" stroke-linecap="round" opacity=".6"/>
    <path d="M31-17v9" stroke="${deep}" stroke-width="3.4" stroke-linecap="round" opacity=".32"/>
  </g>`).join('')
  return `<g transform="translate(${x} 0)" ${editable ? `data-stack="${dir === -1 ? 1 : 3}" class="handle"` : ''}>
    <path d="M-38 221h76l4 3h-84Z" fill="#101f34" opacity=".45"/>${rings}
    <rect x="-9" y="${cap-12}" width="18" height="18" rx="4" fill="url(#${p}plate)" stroke="${INK}" stroke-width="2.3"/>
    <ellipse cy="${cap-11}" rx="8.5" ry="2.6" fill="#e1ebef" stroke="${INK}" stroke-width="2"/>
    ${editable ? `<rect x="-40" y="${cap-20}" height="${269-cap}" width="80" fill="transparent"/>` : ''}
  </g>`
}

// Labels are separate from the moving arm. Their leaders point to the peg in
// its starting position, then withdraw during the release.
function labels(dir, count, dist, editable) {
  const x = slot(dir,dist)
  const cx = Math.max(102, Math.min(798,x + dir * 20))
  const bottom = 212 - 24 * count - 20
  const y = Math.max(33, bottom - 65)
  const hue = dir === -1 ? '#ae341c' : '#104eac'
  const fill = dir === -1 ? '#fff0df' : '#e4f4ff'
  const side = dir === -1 ? 'left' : 'right'
  const bracketX = dist === 1 ? x + dir * 30 : (x+CENTER)/2 + dir*16
  return `<g class="annotation ${side}">
    <path d="M${cx} ${y+21} Q${cx + dir*3} ${bottom-12} ${x} ${bottom}" fill="none" stroke="${hue}" stroke-width="2" stroke-dasharray="5 5" stroke-linecap="round"/>
    <rect x="${cx-83}" y="${y-21}" width="166" height="44" rx="22" fill="${fill}" stroke="${hue}" stroke-width="1.7"/>
    <text x="${cx}" y="${y+9}" text-anchor="middle" font-size="24" font-weight="800" fill="${hue}">${count} weight${count===1?'':'s'}</text>
    <g fill="none" stroke="#446779" stroke-width="2" stroke-linecap="round">
      <path d="M${x} 295v33" stroke-dasharray="4 5"/>
      <path d="M${x} 320H${CENTER+dir*34}"/>
      <path d="M${x-dir*7} 315l${dir*7} 5 ${-dir*7} 5M${CENTER+dir*41} 315l${-dir*7} 5 ${dir*7} 5"/>
    </g>
    <text x="${bracketX}" y="352" text-anchor="middle" font-size="23" font-weight="700" fill="#334f62">${dist} space${dist===1?'':'s'}</text>
    ${editable ? `<g transform="translate(${x} 308)" stroke="${INK}" stroke-width="2.5" fill="#fff">
      <rect x="-27" y="-14" width="54" height="28" rx="14"/><path d="M-13 0h26m-8-7 8 7-8 7M-5-7l-8 7 8 7" fill="none" stroke-linecap="round"/></g>` : ''}
  </g>`
}

function base(p) {
  return `<g stroke="${INK}" stroke-width="3.3" stroke-linejoin="round">
    <path d="M387 390l44-144q18-26 38 0l45 144Z" fill="#a45b22"/>
    <path d="M389 385l41-136q20-22 40 0l39 136Z" fill="url(#${p}stand)"/>
    <path d="M399 376l34-109" stroke="#fff3ac" stroke-width="5" stroke-linecap="round"/>
    <path d="M443 384l31-113 34 113Z" fill="url(#${p}lines)" stroke="none"/>
    <path d="M428 359l20-55q2-5 4 0l20 55q1 4-4 4h-36q-5 0-4-4Z" fill="#d8e7e8"/>
    <path d="M432 361h35l-17-52-3 6 11 38h-23Z" stroke="none" fill="#537184"/>
    <path d="M378 383h144q6 0 7 9l2 10H369l2-10q1-9 7-9Z" fill="url(#${p}bar)"/>
    <rect x="362" y="397" width="176" height="15" rx="7.5" fill="#20394d"/>
    <path d="M382 389h135" stroke="#c2d6de" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="450" cy="254" r="32" fill="#ffcb42"/>
    <circle cx="450" cy="254" r="22" fill="url(#${p}pin)"/>
    <circle cx="450" cy="254" r="12" fill="url(#${p}bar)" stroke-width="2.6"/>
    <path d="M445 258l10-9" stroke="#99b2c0" stroke-width="3.5" stroke-linecap="round"/>
  </g>`
}

function dial() {
  return `<g fill="none" stroke="#548aa3" opacity=".26">
    <path d="M238 254a212 212 0 0 1 424 0" stroke-dasharray="4 6" stroke-width="1.4"/>
    ${join(Array.from({length:61},(_,i)=>Math.PI*(i/60)),(a,i)=>{
      const at = r=>xy(CENTER+Math.cos(a)*r,AXIS-Math.sin(a)*r)
      return `<path d="M${at(i%5?201:194)}L${at(209)}" stroke-width="${i%5?1.2:2}"/>`
    })}
    <path d="M450 34v197" stroke-dasharray="4 6" stroke-width="1.4"/>
  </g>`
}

export function beamArt(beam, { id = 'b', editable = false, released = false, simple = false } = {}) {
  const [w,d,v,e] = beam
  const outcome = truth(beam)
  const angle = released ? ({ left:-8, level:0, right:8 })[outcome] : 0
  return `<svg role="img" aria-label="${describe(beam)}${released ? ' Result, '+(outcome === 'level' ? 'stays level.' : outcome+' tips.') : ''}" viewBox="0 0 900 448" class="beam-art ${released ? 'released' : ''}" data-angle="${angle}">
    ${paint(id)}
    ${!simple ? dial() : ''}
    <ellipse cx="450" cy="411" rx="350" ry="23" fill="url(#${id}shadow)"/>
    <g opacity=".32" stroke="#54778a" stroke-linecap="round" stroke-width="2">
      <path d="M116 412h656m-705 0h31m698 0h49m-68 9h-89m-453 0h76"/>
    </g>
    <g class="beam-arm" style="transform:rotate(${angle}deg)">${yardstick(id)}${stack(id,-1,w,d,editable)}${stack(id,1,v,e,editable)}</g>
    ${base(id)}
    ${simple ? '' : `<g class="dimensions">${labels(-1,w,d,editable)}${labels(1,v,e,editable)}</g>`}
  </svg>`
}

// Integrate the ideal point-load angular equation at 120 Hz. A rubber stop
// limits travel to eight degrees. Peg spacing and gravity are in display units.
// The travel time is scaled for readability and is not a physical measurement.
export function releaseFrames([w, d, v, e]) {
  const torque = v * e - w * d
  if (!torque) return [0]
  const inertia = 10 + w * d * d + v * e * e
  const stop = 8 * Math.PI / 180, dt = 1/120
  let theta = 0, velocity = 0
  const out = [0]
  for (let i = 0; i < 240; i++) {
    const acc = 85 * Math.abs(torque) * Math.cos(theta) / inertia - 1.3 * velocity
    velocity += acc * dt
    theta += velocity * dt
    if (theta >= stop) {
      theta = stop
      velocity *= -0.24
      if (Math.abs(velocity) < 0.067) break
    }
    out.push(Math.sign(torque) * theta * 180 / Math.PI)
  }
  out.push(Math.sign(torque) * 8)
  return out
}

export function releaseArm(node, beam) {
  if (!node || !node.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const frames = releaseFrames(beam)
  if (frames.length === 1) {
    node.animate([{ transform:'translateY(0px)' },{ transform:'translateY(2px)' },{ transform:'translateY(0px)' }], { duration:300 })
  } else {
    node.animate(frames.map(a => ({ transform:`rotate(${a}deg)` })), { duration: Math.min(940, Math.max(480, frames.length * 10)), easing: 'linear' })
  }
}
