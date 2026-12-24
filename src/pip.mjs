// Pip is drawn in layers so expression, articulated arms and aerial can change
// without swapping an image. ID prefixes keep multiple instances independent.
export function pip(mood = 'hello', id = 'pal') {
  const good = ['happy', 'win'].includes(mood)
  const oops = ['oops', 'think'].includes(mood)
  const wave = mood === 'hello' || good
  const yellow = `url(#${id}y)`, white = `url(#${id}w)`, dark = `url(#${id}d)`
  const eye = (x, offset) => good
    ? `<path d="M${x-8} 83q8-19 16 0" fill="none" stroke="#a6fff0" stroke-linecap="round" stroke-width="6"/>`
    : `<rect x="${x-5.6}" y="${68+offset}" width="11.2" height="${oops ? 16 : 20}" rx="5.6" fill="#9dfff0"/>
       <ellipse cx="${x-1}" cy="${73+offset}" rx="2.6" ry="3.8" fill="white" opacity=".9"/>`
  return `<svg class="pip ${mood}" viewBox="0 0 220 200" aria-hidden="true">
    <defs>
      <linearGradient id="${id}y" x1="0.15" x2=".6" y2="1">
        <stop stop-color="#fff19a"/><stop offset=".29" stop-color="#ffdf57"/><stop offset=".8" stop-color="#ffb422"/><stop offset="1" stop-color="#ef8720"/>
      </linearGradient>
      <linearGradient id="${id}w" x1="0" x2=".4" y2="1"><stop stop-color="#fff"/>
        <stop offset=".65" stop-color="#fffcee"/><stop offset="1" stop-color="#c0d0ce"/></linearGradient>
      <linearGradient id="${id}d" x2=".3" y2="1"><stop stop-color="#536978"/>
        <stop offset=".5" stop-color="#1c3247"/><stop offset="1" stop-color="#0f2438"/></linearGradient>
      <radialGradient id="${id}s"><stop stop-color="#834918" stop-opacity=".26"/><stop offset="1" stop-color="#834918" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="107" cy="184" rx="76" ry="11" fill="url(#${id}s)"/>
    <g stroke="#172f43" stroke-width="3.6" stroke-linejoin="round">
      <path d="M86 157v16m41-16v16" stroke-width="12" stroke-linecap="round"/>
      <path d="M69 175q2-9 15-9t14 11q0 6-5 6H73q-8 0-4-8Z" fill="${dark}"/>
      <path d="M117 177q2-11 13-11 12 0 15 10 2 7-6 7h-17q-6 0-5-6Z" fill="${dark}"/>
      <path d="M73 174q5-5 12-4m38 3 4-2" fill="none" stroke="#81939b" stroke-width="2.8" stroke-linecap="round"/>
      <g class="pip-arm">
        <path d="M80 125q-25 2-28 19" stroke-width="12" stroke-linecap="round" fill="none"/>
        <path d="M61 146q-1-9-11-9c-11 2-13 16-4 22q6 4 7-3l-2-6 4 2q7 2 6-6Z" fill="${white}"/>
      </g>
      <g class="${wave ? 'waving' : ''}">
        ${wave ? `<path d="M136 125q33 16 44-19" stroke-width="12" fill="none" stroke-linecap="round"/>
          <path d="M173 111q-13-13-4-19 3-2 6 4l3-11q2-7 7-3l1 7q6-9 10-3l-2 8q7-3 7 4-1 14-14 18Z" fill="${white}"/>
          <path d="m186 89-1 7m9-2-3 5" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M177 71l-2-7m16 7 3-8m10 15 6-4" stroke="#e86b31" stroke-width="4" stroke-linecap="round"/>` :
          `<path d="M136 125q24 2 26 21" stroke-width="12" fill="none" stroke-linecap="round"/>
           <path d="M150 146q1-9 11-9c11 2 13 16 4 22q-6 4-7-3l2-6-4 2q-7 2-6-6Z" fill="${white}"/>`}
      </g>
      <path d="M74 125q1-17 15-17h34q15 0 16 17l3 20q1 18-16 19H86q-17-1-15-19Z" fill="${white}"/>
      <path d="M74 126q25 9 64-1l-2-11H77Z" stroke="none" fill="#8a9c9e" opacity=".52"/>
      <rect x="89" y="132" width="34" height="22" rx="8" fill="${yellow}" stroke-width="2.8"/>
      <path d="m97 143 18-4m-12 9 4-6 4 6Z" fill="#16354a" stroke-width="2.8" stroke-linecap="round"/>
      <g transform="rotate(${oops ? 7 : good ? -8 : -4} 106 85)">
        <g class="aerial">
          <path d="M106 41l-8-21" stroke-width="5" stroke-linecap="round"/>
          <circle cx="97" cy="16" r="9" fill="#fb7141"/><circle cx="94" cy="13" r="3" fill="#ffe8b7" stroke="none"/>
        </g>
        <rect x="29" y="63" width="22" height="34" rx="10" fill="${dark}"/>
        <rect x="159" y="63" width="22" height="34" rx="10" fill="${dark}"/>
        <rect x="38" y="34" width="134" height="87" rx="34" fill="${yellow}"/>
        <path d="M47 64Q52 42 77 41h43" stroke="#fffaaf" stroke-width="5.8" stroke-linecap="round" fill="none"/>
        <rect x="51" y="50" width="107" height="59" rx="24" fill="${dark}" stroke-width="3.2"/>
        <path d="M58 73q2-16 21-17h28q-18 31-50 31Z" stroke="none" fill="#fff" opacity=".07"/>
        <g stroke="none">
          <g class="eyes">${eye(80, oops ? 3 : 0)}${eye(128, oops ? -2 : 0)}</g>
          <rect x="63" y="88" width="12" height="4.7" rx="2.4" fill="#fc956e"/>
          <rect x="134" y="88" width="12" height="4.7" rx="2.4" fill="#fc956e"/>
          ${oops ? '<ellipse cx="104" cy="92" rx="5.6" ry="5.8" fill="#a7f9ed"/>' :
            `<path d="M96 89q8 ${good ? 13 : 9} 16 0" fill="none" stroke="#acffef" stroke-width="3.6" stroke-linecap="round"/>`}
        </g>
      </g>
    </g>
    ${good ? '<path d="M23 37v20m-10-10h20m129-39v18m-9-9h18" stroke="#ed602c" stroke-width="4" stroke-linecap="round"/>' : ''}
    ${oops ? '<text x="176" y="48" font-size="38" font-weight="900" fill="#183550" transform="rotate(14 176 48)">?</text>' : ''}
  </svg>`
}
