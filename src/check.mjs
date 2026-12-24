import { describe, truth, WAYS, WAY_LABEL, validSetup } from './engine.mjs'
import { controls, board, choices, smallButton, heading, nextButton, turnTiles } from './views.mjs'
import { icon, logo } from './icons.mjs'

// Parallel in structure, not assumed to be equal in difficulty. Products,
// orientation and artwork differ. Both sums tie on purpose. Each has a
// dimension outside the practice grid, so no probe can be replayed verbatim.
export const FORMS = Object.freeze({
  A: Object.freeze([3,4,6,1]),
  B: Object.freeze([6,2,4,4])
})
export const checkForm = hash => /^#check-[AB]$/.test(hash) ? hash.at(-1) : null
export const formStart = form => ({
  form: Object.hasOwn(FORMS,form) ? form : 'A', stage:'mobile', forward:null,
  beam:[2,2,3,2], pick:null, explanation:'', changed:false
})

export function escapeNote(text) {
  const codes={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
  return text.replace(/[&<>"']/g, ch => codes[ch])
}

// Keep both decisions invisible to the scoring logic until the learner
// commits the last page. Feedback cannot leak from one item into the other.
export function checkStep(s, action, v) {
  if (s.stage==='mobile' && action==='commit-prediction' && WAYS.includes(v)) {
    return {...s,forward:v,stage:'invent'}
  }
  if (s.stage==='invent') {
    if (action==='edit' && validSetup(v)) return {...s,beam:[...v],changed:true}
    if (action==='commit-build' && WAYS.includes(v) && s.changed) return {...s,pick:v,stage:'explain'}
  }
  if (s.stage==='explain' && action==='finish-check' && typeof v==='string') {
    return {...s,explanation:v.trim().slice(0,600),stage:'result'}
  }
  return s
}

export function checkResult(s) {
  if (s.stage!=='result' || !Object.hasOwn(FORMS,s.form)) return null
  const [w,,v]=s.beam
  const mobile=FORMS[s.form]
  const real=truth(s.beam)
  const predicts=s.forward===truth(mobile)
  const invents=validSetup(s.beam) && w+v===5 && w!==v && real===s.pick && real===(w<v?'left':'right')
  return {
    assessment:'Proof by Tilt · fresh check',version:1,form:s.form,
    mobile:{setup:mobile,pick:s.forward,outcome:truth(mobile),correct:predicts},
    build:{setup:s.beam,pick:s.pick,outcome:real,correct:invents},
    explanation:s.explanation,
    explanationScore:null,
    note:'Teacher scores reasoning separately, 0 or 1. A completed response is not a validated measure of mastery.'
  }
}

function mobileDrawing(form) {
  const b=FORMS[form], [w,d,v,e]=b
  const x1=365-d*70,x2=365+e*70
  const orange='#ee6938',blue='#2c82e1',ink='#193651'
  const load=(x,qty,c,str)=>`<g transform="translate(${x} 107)">
    <path d="M0 0v58l-44 51h88L0 58" fill="none" stroke="${ink}" stroke-width="3"/>
    <rect x="-50" y="92" width="100" height="59" rx="12" fill="${c}" stroke="${ink}" stroke-width="3"/>
    <path d="M-36 101h68" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="3" />
    <text y="135" font-size="27" font-weight="850" fill="#fff" style="paint-order:stroke;stroke:${ink};stroke-width:3">${qty} kg</text>
    <text y="184" font-size="23" font-weight="800" fill="${ink}">${str}</text></g>`
  const dim=(x,n)=>{
    const t=(365+x)/2
    return `<path d="M365 72H${x}v24" stroke="${ink}" stroke-width="2" fill="none"/>
      <text x="${t}" y="59" font-size="24" font-weight="780" fill="${ink}">${n} m</text>`
  }
  return `<svg class="mobile-art" viewBox="0 0 730 325" role="img" aria-label="Hanging sculpture. Left, ${w} kilograms at ${d} metres. Right, ${v} kilograms at ${e} metres.">
    <g text-anchor="middle">
      <path d="M365 0v115" stroke="${ink}" stroke-width="4"/>
      <rect x="35" y="97" width="660" height="20" rx="10" fill="#ffcc52" stroke="${ink}" stroke-width="3"/>
      <circle cx="365" cy="107" r="15" fill="#fff" stroke="${ink}" stroke-width="5"/>
      ${dim(x1,d)}${dim(x2,e)}
      ${load(x1,w,orange,'Left')}${load(x2,v,blue,'Right')}
    </g></svg>`
}

export function checkHeader(state) {
  return `<div class="wrap check-nav"><div class="brand">${logo()}Proof by Tilt</div>
    <span>Fresh check · Form ${state.form}</span>
    <button data-act="leave-check" class="guide">${icon('close',19)} Exit</button></div>`
}

export function checkView(s) {
  if (s.stage==='mobile') return `<section class="check-view"><span class="eyebrow">1 of 3 · Work on your own</span>
    ${heading('What happens when you let go?')}
    <p class="lead">An artist hangs two shapes on a rod. The empty rod balances at its center. Predict where it tips. You’ll see your results at the end.</p>
    <div class="board">${mobileDrawing(s.form)}</div>
    ${choices('commit-prediction')}<p class="caveat">Take your time. Your choice moves you to the next question.</p></section>`
  if (s.stage==='invent') return `<section class="check-view"><span class="eyebrow">2 of 3 · Build your own test</span>
    ${heading('Make the lighter stack win.')}
    <p class="lead">Use exactly <b>five weights in total</b>. Change the setup, then choose which side you predict will tip. Ties don’t count.</p>
    ${board(s.beam,{id:'fresh',editable:true,help:false,badge:'Your setup'})}
    ${controls(s.beam,'fresh')}
    ${s.changed ? choices('commit-build') : '<p class="caveat">Change a weight or position to unlock your prediction.</p>'}</section>`
  if (s.stage==='explain') return `<section class="check-view"><span class="eyebrow">3 of 3 · Give a reason</span>
    ${heading('Why should your setup work?')}
    <p class="lead">${describe(s.beam)} You chose “${WAY_LABEL[s.pick]}”.</p>
    ${board(s.beam,{id:'write',help:false})}
    <label for="why"><strong>Explain your prediction aloud or write it here.</strong> What would change if you moved one stack a space?</label>
    <textarea id="why" maxlength="600" rows="4" placeholder="I think this because…"></textarea>
    <p class="privacy">Leave out names and personal details. This text stays in this tab and is included if you save or print.</p>
    ${nextButton('See results','finish-check')}</section>`
  const r=checkResult(s)
  const [a,d,b,e] = r.mobile.setup
  return `<section class="check-view check-result"><span class="eyebrow">Fresh check · Form ${s.form}</span>
    ${heading('Your independent check')}
    <div class="check-paper paper"><h2>${r.mobile.correct?'Prediction matched':'Revisit your prediction'}</h2>
    <p>You chose “${WAY_LABEL[s.forward]}”. The sculpture says “${WAY_LABEL[r.mobile.outcome]}”. Compare ${a} × ${d} = ${a*d} on the left with ${b} × ${e} = ${b*e} on the right.</p>
    <h2>${r.build.correct?'You made a lighter stack win.':'Revisit your example'}</h2>
    <p>${describe(s.beam)} You chose “${WAY_LABEL[s.pick]}”. The beam says “${WAY_LABEL[r.build.outcome]}”.</p>
    ${turnTiles(s.beam)}
    ${r.build.correct ? '' : '<p>The task requires five weights in total, a lighter stack that tips down, and the matching prediction.</p>'}
    <h2>Your explanation</h2><p class="why-answer">${s.explanation ? escapeNote(s.explanation) : 'No written answer. Ask for a spoken explanation.'}</p>
    <p class="caveat">Teacher review needed. Give one point for connecting both weights and distances and explaining the effect of moving a stack. Score this separately from the two actions above.</p></div>
    <div class="actions no-print">${smallButton('Print results','print','print')}${smallButton('Save results','save','export-check')}${nextButton('Finish','leave-check')}</div></section>`
}

export function checkMenu() {
  return `<p>Try form A before the lesson and B a week later, or swap the order. The forms have similar tasks and may differ in difficulty. There is no feedback until both decisions and the explanation are complete.</p>
    <p>Choose a form to start on this device. To use a direct link on a hosted copy, append <b>#check-A</b> or <b>#check-B</b> to its address. No account or student identifier is needed.</p>
    <div class="actions">${nextButton('Start form A','start-check','data-value="A"')}${nextButton('Start form B','start-check','data-value="B"')}</div>
    <p class="caveat">Save the results before closing the tab. Keep any matching codes on a separate class sheet. The app does not upload responses.</p>`
}
