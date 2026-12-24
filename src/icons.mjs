// Hand-drawn interface symbols. All decorative icons are hidden from assistive technology.
const paths = {
  lab: '<path d="M3 9l18-3M7 19h10l-5-8z"/><circle cx="6" cy="5" r="2"/><path d="M4 20h16"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-7-1-10 1zm0 0v14M6 9h2m8 0h2"/>',
  play: '<path d="m7 4 12 8-12 8z"/>',
  flask: '<path d="M8 3h8m-6 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/><circle cx="12" cy="17.5" r=".65"/>',
  tools: '<path d="M3 7h12m3 0h3M3 17h4m3 0h11"/><rect x="13" y="4" width="4" height="6" rx="1"/><rect x="7" y="14" width="4" height="6" rx="1"/>',
  teacher: '<path d="m2 9 10-5 10 5-10 5zM6 11v5q6 5 12 0v-5m4-2v7"/>',
  help: '<circle cx="12" cy="12" r="9.25"/><path d="M9 9a3 3 0 1 1 5 2.3c-1 .7-2 1-2 2.4m0 3v.2"/>',
  reset: '<path d="M4 6v5h5M4 11a8 8 0 1 1 2 7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  ring: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  spark: '<path d="M10 3c1.2 7.5 2 8.2 8 9-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-9zm9-1v6m-3-3h6m-2 11v4m-2-2h4"/>',
  bulb: '<path d="M8 16c0-3-3-3-3-7a7 7 0 1 1 14 0c0 4-3 4-3 7zM9 19h6m-5 3h4m-2-6v-5m-2-2 2 2 2-2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  hide: '<path d="m3 3 18 18M9 6q8-3 13 6l-3 4M5 8l-3 4q5 9 13 6"/>',
  print: '<path d="M7 8V3h10v5M6 17H3V8h18v9h-3M7 14h10v7H7zm10-3h1"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  share: '<path d="M9 15l6-6m-2-3 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-4 1m-2 3-2 2a4 4 0 1 1-6-6l4-4a4 4 0 0 1 4-1"/>',
  random: '<path d="M3 6h3c4 0 7 12 11 12h4m-3-3 3 3-3 3M3 18h3q1 0 3-3m5-6q2-3 3-3h4m-3-3 3 3-3 3"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18m6-18v18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
  log: '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4m-4 5h4m-4 5h4m3-9h6m-6 4h6m-6 4h3"/>',
  move: '<path d="M2 12h20m-5-5 5 5-5 5M7 7l-5 5 5 5"/>',
  external: '<path d="M14 4h6v6m0-6-9 9M9 5H4v15h15v-5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v2"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7zm0 10L3 7m9 5 9-5m-9 5v10m-5-17 9 5"/>',
  soundoff: '<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>'
}
export function icon(key, size = 20) {
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[key] || ''}</svg>`
}
export function logo() {
  return `<svg class="logomark" width="45" height="42" viewBox="0 0 46 42" aria-hidden="true">
    <path d="M22 21q1-2 3 0l8 14q1 3-2 3H16q-3 0-2-3z" fill="#192e42"/>
    <rect x="1" y="20" rx="3.3" width="44" height="6" transform="rotate(-14 1 20)" fill="#192e42"/>
    <circle cx="10" cy="10.5" r="7" fill="#f06032"/><circle cx="35" cy="6" r="5.4" fill="#1982df"/>
  </svg>`
}
export function tiltIcon(way, size = 52) {
  const rot = way === 'left' ? -15 : way === 'right' ? 15 : 0
  const color = way === 'left' ? '#f16b39' : way === 'right' ? '#257de1' : '#26917c'
  return `<svg width="${size}" height="${size * .72}" viewBox="0 0 64 46" class="tilt-icon" aria-hidden="true">
    <path d="M32 24 22 40h20Z" fill="#263b4a" stroke="#1b3449" stroke-width="2.5" stroke-linejoin="round"/>
    <g transform="rotate(${rot} 32 22)"><rect x="4" y="19" width="56" height="6" rx="3" fill="#1b3449"/>
    <circle cx="12" cy="13" r="5.5" fill="${way === 'right' ? '#a4b3bc' : color}"/>
    <circle cx="52" cy="13" r="5.5" fill="${way === 'left' ? '#a4b3bc' : color}"/></g>
    <circle cx="32" cy="23" r="3" fill="#fff5d6" stroke="#1b3449" stroke-width="2"/>
  </svg>`
}
