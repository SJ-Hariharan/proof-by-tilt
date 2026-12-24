import { truth, liftBeam } from './engine.mjs'

// A new representation for transfer. Loads hang vertically under the hooks
// even when the arm reaches its mechanical stop.
export function craneArt(lift, place, reveal, half = false, solved = false) {
  const { counter, load, reach } = lift
  const step = 350 / reach
  const fraction = solved ? 0.5 : 1
  const x = 450 - (place || 0) * step * fraction, other = 450 + reach * step * fraction
  const theta = reveal ? ({ left:-4, right:4, level:0 })[truth(liftBeam(lift, place))] : 0
  const distance = place === null ? '?' : place*fraction
  const braces = Array.from({length:18},(_,i)=>`<path d="M${54+i*44} 165l22-29 22 29" />`).join('')
  const boxes = (pos, n, left, label) => {
    const color = left ? '#f86c37' : '#2d85e7'
    const face = left ? '#ff9258' : '#77bdf9'
    const dark = left ? '#ae3e1c' : '#104d9a'
    const y = 166
    const scale = left && pos>345 ? Math.max(.59,(450-pos-34)/72) : 1
    return `<g transform="translate(${pos} ${y}) rotate(${-theta})">
      <g transform="translate(0 ${103*(1-scale)}) scale(${scale})">
      <path d="M0 0v${-103*(1-scale)/scale}" stroke="#263f55" stroke-width="5"/>
      <path d="M0-2v74m-46 40L0 69l46 43" fill="none" stroke="#263f55" stroke-width="5"/>
      <rect x="-15" y="-16" width="30" height="26" rx="5" fill="#203c54"/>
      <circle r="6" cy="-3" fill="#faf9ec"/>
      <rect x="-60" width="120" y="103" height="72" rx="8" fill="${color}" stroke="${dark}" stroke-width="4"/>
      <path d="M-49 110h96" stroke="${face}" stroke-width="7" stroke-linecap="round"/>
      <path d="M-43 103v72m86-72v72" stroke="${dark}" stroke-width="5"/>
      <rect x="-31" y="116" width="62" height="48" rx="8" fill="#fffaf0" stroke="${dark}" stroke-width="2"/>
      <text x="0" y="151" text-anchor="middle" font-size="32" font-weight="850" fill="#193247">${n}</text>
      </g><text x="${pos>315&&left?-40:0}" y="210" text-anchor="middle" font-size="23" font-weight="800" fill="#173850">${pos>315&&left?'Orange':label}</text></g>`
  }
  const arms = Array.from({length:5},(_,i)=>`<path d="M414 ${193+i*47}l71 47m0-47-71 47" stroke="#b37a32" stroke-width="5"/>`).join('')
  const measure = (a,b,text) => `<g stroke="#26485f" stroke-width="2" stroke-linecap="round"><path d="M${a} 96H${b}M${a} 87v18m0 4v15M${b} 87v18" fill="none"/>
    <rect x="${(a+b)/2-42}" y="74" width="84" height="44" rx="12" fill="#fefcf4"/>
    <text x="${(a+b)/2}" y="104" text-anchor="middle" fill="#163448" stroke="none" font-size="25" font-weight="800">${text} m</text></g>`
  return `<svg class="crane" role="img" aria-label="An ideal model crane with ${counter} units on the orange side, ${place ? distance+' metres' : 'distance unknown'}, and ${load} units on the blue side ${reach*fraction} metres out.${half && !solved ? ' Imagine moving blue halfway to the center.' : ''}" viewBox="0 0 900 456">
    <g fill="#fff" opacity=".73"><path d="M52 59q0-20 24-20 12-39 50-14 22-6 34 16 24 0 24 18Z"/>
      <path d="M660 54q8-19 24-16 20-45 58-10 19-2 25 12 22-1 24 14Z"/></g>
    <path d="M0 438V334h54v80h60v-20h64v29h95v-55h63v37h40v-23h105v27h114v-34h45v38h49v-64h54v68h107v-74h54v95Z" fill="#c1dbe4" opacity=".6"/>
    <g stroke="#20394d" stroke-linejoin="round">
      ${arms}
      <path d="M404 444l10-288h72l10 288h-17l-9-271h-40l-9 271Z" stroke-width="4" fill="#ffbd3b"/>
      <path d="M379 449v-24h142v24Z" stroke-width="4" fill="#45677e"/>
      <path d="M326 449h248" stroke-width="5" stroke-linecap="round"/>
      <path d="M450 133V50M52 144 450 48l398 96" stroke="#365772" stroke-width="5" fill="none"/>
      <path d="M424 159l22-121h8l22 121" stroke-width="3.5" fill="#ffd35a"/>
    </g>
    <g style="transform-origin:450px 150px;transform:rotate(${theta}deg)">
      <g stroke="#a56424" stroke-width="5" stroke-linejoin="round" fill="none">${braces}</g>
      <g fill="#ffbe3e" stroke="#213c50" stroke-width="3.7"><rect x="40" y="126" rx="5" width="820" height="13"/>
        <rect x="40" y="160" rx="5" width="820" height="14"/><circle cx="450" cy="150" r="26" fill="#2e5066"/>
        <circle cx="450" cy="150" r="13" fill="#fff6cb"/></g>
      ${place===null ? '' : measure(x,433,distance)}${measure(other,467,reach*fraction)}
      ${place===null ? `<g text-anchor="middle" fill="#173850">
        ${lift.choices.map(d=>`<g data-hook="${d}"><path d="M${450-d*step} 174v30" stroke="#415e74" stroke-width="2.8"/>
          <circle cx="${450-d*step}" cy="211" r="15" fill="#fffaf0" stroke="#284b64" stroke-width="2"/>
          <text x="${450-d*step}" y="219" font-size="21" font-weight="780">${d}</text>
          <rect x="${450-(d+.5)*step}" y="165" width="${step}" height="80" fill="transparent"/></g>`).join('')}
        <rect x="90" y="270" width="275" height="67" rx="12" fill="#ffe5cb" stroke="#b33f1c" stroke-width="3" stroke-dasharray="9 5"/>
        <text x="227" y="313" font-size="26" font-weight="800" fill="#8e351a">Place ${counter} units</text>
      </g>` : boxes(x,counter,true,'Counterweight')}
      ${boxes(other,load,false,'Load')}
    </g>
    ${half&&!solved?`<g stroke="#114c98" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M789 222H${450+reach*step/2}" stroke-dasharray="8 10"/><path d="M644 207l-18 15 18 15"/></g>
        <text x="687" y="207" text-anchor="middle" fill="#19456d" font-size="23" font-weight="800">Halfway in</text>`:''}
  </svg>`
}
