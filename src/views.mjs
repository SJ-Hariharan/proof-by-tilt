import {
  WAY_LABEL, WAYS, PROBES, RULES, RULE_IDS, BEAMS, LIFTS, balancePlace, liftBeam, validSetup,
  assess, nearestBreak, describe, truth, editsToText, auditRule, counterexample
} from './engine.mjs'
import { solvedTrial, receipt, nextExample } from './lesson.mjs'
import { icon, logo, tiltIcon } from './icons.mjs'
import { beamArt } from './beam.mjs'
import { pip } from './pip.mjs'
import { craneArt } from './crane.mjs'

const labels = { predict:'Predict', build:'Break a rule', teach:'Teach Pip', lift:'Crane test' }
const STEPS = Object.keys(labels)
const flat = (items, render) => items.map(render).join('')
const plural = (n, noun) => `${n} ${noun}${n===1?'':'s'}`
const lower = way => WAY_LABEL[way].toLowerCase()
const result = way => way === 'level' ? 'It stays level' : `The ${way} side tips`
const measure = x => Number.isInteger(x) ? String(x) : x.toFixed(1)
const pres = (id) => `<span class="sr-label">${id}</span>`

export function header(tab, active) {
  return `<div class="wrap navbar">
    <button data-act="tab" data-value="lesson" class="brand" aria-label="Proof by Tilt, lesson">${logo()}<span>Proof by Tilt</span></button>
    <nav aria-label="Main">
      ${flat([['lesson','lab','Lesson'],['sandbox','tools','Sandbox'],['teacher','teacher','For teachers']], ([id,i,name]) =>
        `<button data-act="tab" data-value="${id}" ${tab===id ? 'aria-current="page"' : ''}>${icon(i,19)}${name}</button>`)}
    </nav>
    <div class="head-actions">
      ${active ? `<button class="round-btn" title="Restart lesson" aria-label="Restart lesson" data-act="restart">${icon('reset')}</button>` : ''}
      <button class="guide" data-act="guide" aria-label="How to play">${icon('help',20)}<span>How to play</span></button>
    </div>
  </div>`
}

function progress(stage) {
  const n = stage==='done' ? 4 : stage==='reason' ? 3 : STEPS.indexOf(stage)
  return `<ol class="steps" aria-label="Lesson progress">${flat(STEPS, (key,i) =>
    `<li ${i===n?'aria-current="step"':''} class="${i<n?'complete':''}"><span>${i<n?icon('check',15):i+1}</span><b>${labels[key]}</b></li>`)}</ol>`
}

export function heading(title, extra = '', stage = '') {
  return `<div class="page-head"><div><h1 id="heading" tabindex="-1">${title}</h1>${extra ? `<p>${extra}</p>` : ''}</div>${stage ? progress(stage) : ''}</div>`
}

export function nextButton(text, action='next', extra='') {
  return `<button class="button primary" data-act="${action}" ${extra}>${text} ${icon('right',21)}</button>`
}
export function smallButton(label, symbol, action, extra = '') {
  return `<button class="button ghost" data-act="${action}" ${extra}>${icon(symbol,18)} ${label}</button>`
}

export function choices(action='choose') {
  return `<div class="predictions" role="group" aria-label="Make a prediction">${flat(WAYS,(way,i) =>
    `<button type="button" class="choice ${way}" data-act="${action}" data-value="${way}" aria-keyshortcuts="${i+1}">
      ${tiltIcon(way)}<span>${WAY_LABEL[way]}</span><kbd aria-hidden="true">${i+1}</kbd>
    </button>`)}</div>`
}

function cornerMarks() {
  return '<i class="cross tl"></i><i class="cross tr"></i><i class="cross bl"></i><i class="cross br"></i>'
}

export function board(beam, opts = {}) {
  const { editable = false, released = false, id = 'rig', badge = '', help = true } = opts
  return `<div class="board ${editable?'editable':''} ${released?'dropped':''}" data-board>
    ${cornerMarks()}
    <div class="board-top">${badge ? `<span class="tag">${badge}</span>` : '<span></span>'}
      ${help ? `<button data-act="read-beam" class="mini-link" aria-label="How to read the beam">${icon('info',17)}<span>Read the beam</span></button>` : ''}
    </div>
    <div class="drawing">${beamArt(beam, { editable, released, id })}</div>
    ${editable ? `<div class="drag-tip">${icon('move',18)}Drag a stack or use the controls</div>` : ''}
    ${released ? `<div class="outcome">${tiltIcon(truth(beam),33)}${result(truth(beam))}</div>` : ''}
  </div>`
}

function labPartner(title, line, mood='hello', kid='pal') {
  return `<div class="partner ${mood}"><div class="pip-portrait">${pip(mood, kid)}</div>
    <div class="dialogue"><h2>${title}</h2><p>${line}</p></div></div>`
}

function logbook(s) {
  return `<section class="logbook" aria-label="Prediction log">
    <div class="log-heading">${icon('log',19)}<h2>Lab notes</h2><span>${s.history.length} / 4</span></div>
    <ol>${flat([0,1,2,3], i => {
      const r = s.history[i]
      const active = !r && i===s.history.length && !s.revealed
      if (!r) return `<li class="${active?'current':'later'}"><span class="num">${i+1}</span>
        <span>${active?'Your prediction':'Waiting'}</span><span class="dots"></span></li>`
      return `<li><button class="record" data-act="review" data-value="${i}" aria-label="Review prediction ${i+1}, ${WAY_LABEL[r.pick]}, ${r.actual===r.pick?'correct':'different outcome'}">
        <span class="num">${i+1}</span>${tiltIcon(r.pick,31)}<span>${WAY_LABEL[r.pick]}</span>
        <span class="answer-mark ${r.actual===r.pick?'ok':'diff'}">${r.actual===r.pick?icon('check',15):icon('reset',14)}</span>${icon('next',14)}</button></li>`
    })}</ol>
  </section>`
}

function predictionNote(s, analysis) {
  const n = s.history.length, last = s.history.at(-1)
  if (!s.revealed) {
    if (!n) return ['Hi, I’m Pip!', 'One of my shortcuts gets 92% right. Make four predictions, then try to prove me wrong.', 'hello']
    const edits = editsToText(last.beam, s.beam)
    const copy = edits.startsWith('Move') && !edits.includes(' and ') ?
      `I moved the ${edits.includes('left') ? 'left' : 'right'} stack. Will the beam still do the same thing?` :
      'Look at the stacks and the space numbers. What changed since the last round?'
    return ['What changed?', copy, 'think']
  }
  if (n===1) return last.actual===last.pick
    ? ['Five rules agree!', 'Even counting weights alone works here. Let’s find a setup where the rules disagree.', 'happy']
    : ['Let’s look closer.', 'The stacks are equally far from the center. For this setup, the side with more weights tips.', 'think']
  if (n===PROBES) {
    if (analysis.correct===4) return ['All four right!', 'You caught every twist. Now build a setup that fools my best shortcut.', 'win']
    if (analysis.mixed) return ['A mix of ideas', 'No single rule matched all four picks. Let’s take one close match and see where it fails.', 'think']
    return ['I matched you!', 'One of my shortcuts made the same four picks. Could you build a new setup where it fails?', 'happy']
  }
  const same = analysis.exact.length
  if (!same) return ['Let’s keep testing.', 'Your picks don’t follow one of my five rules exactly. Changing your mind is part of the experiment.', 'think']
  return [same === 1 ? 'One rule still fits.' : `${same} rules still fit.`,
    `That’s how many of my five rules made the same picks as you. Let’s see what happens next.`, 'happy']
}

function statusLine(title, detail, button, correct=true) {
  return `<div class="feedback ${correct?'positive':'retry'}" tabindex="-1" id="feedback">
    <span class="mark">${icon(correct?'check':'bulb',21)}</span>
    <div><h2>${title}</h2><p>${detail}</p></div>${button}</div>`
}

function predictions(s) {
  const n = s.history.length, last = s.history.at(-1), final = n===PROBES
  const analysis=assess(s.history)
  const note = predictionNote(s,analysis)
  const no = s.revealed?n:n+1
  const badge = `Prediction ${no} of 4 <span class="pips" aria-hidden="true">${flat([1,2,3,4],i=>`<i class="${i===no?'now':i<no?'past':''}"></i>`)}</span>`
  let response = choices()
  if (s.revealed) {
    const right = last.pick===last.actual
    const [w,d,v,e] = last.beam
    let detail = `You picked “${WAY_LABEL[last.pick]}”.`
    if (d===e) detail = `Both stacks are ${plural(d,'space')} out. The heavier one tips.`
    else if (w===v) detail = `Equal weights. The stack farther from the center tips.`
    else if (last.actual==='level') detail = 'Different weights can balance at different distances.'
    else if (truth(last.beam) !== RULES.count.predict(last.beam)) detail = 'The lighter stack is far enough out to win.'
    else detail = 'The longer reach isn’t enough to make the lighter stack win.'
    response = statusLine(right ? 'You called it!' : `You picked “${WAY_LABEL[last.pick]}”`, detail,
      nextButton(final ? 'Challenge Pip' : 'Next setup'), right)
  }
  return `${heading('Which way will it tip?', '', 'predict')}
    <div class="lab-layout prediction-layout"><section aria-label="Balance experiment" class="experiment">
      ${board(s.beam, { badge, released:s.revealed })}
      ${response}
    </section>
    <aside class="lab-rail">${labPartner(...note)}${logbook(s)}</aside></div>
    <div class="lab-footer">${icon('bulb',18)}<span>All weights are identical. Count spaces from the center.</span>
    ${s.history.length ? '<button class="text-link" data-act="evidence">See which rules fit</button>' :
      /^https?:$/.test(globalThis.location?.protocol || '') ? `<a class="text-link" href="demo/" target="_blank" rel="noopener noreferrer">${icon('play',17)} Watch the demo · 1:38</a>` : ''}</div>`
}

export function controls(b, mode = 'lesson') {
  return `<div class="editors" data-mode="${mode}">${flat([0,2], i => {
    const side = i===0 ? 'Left' : 'Right'
    return `<section class="editor ${side.toLowerCase()}" aria-label="${side} stack">
      <h3><span class="color-dot"></span>${side} stack</h3>
      ${flat([i,i+1],k => {
        const field = k===i?'Weights':'Spaces'
        const label = side+' '+field.toLowerCase()
        return `<div class="control"><span>${field}</span><div class="stepper">
          <button data-act="adjust" data-value="${k}:-1" aria-label="Decrease ${label}" aria-disabled="${b[k]===1}">${icon('minus',16)}</button>
          <output aria-label="${label}" data-quantity="${k}">${b[k]}</output>
          <button data-act="adjust" data-value="${k}:1" aria-label="Increase ${label}" aria-disabled="${b[k]===5}">${icon('plus',16)}</button></div></div>`
      })}
    </section>`
  })}</div>`
}

export function turnTiles(b) {
  return `<div class="tiles" aria-label="Turning effect in equal units">${flat([0,2],i => {
    const side = i===0?'Left':'Right', w=b[i], d=b[i+1]
    return `<div class="tile-arm ${side.toLowerCase()}"><span>${side}</span>
      <div class="tile-array" aria-hidden="true" style="--cols:${d}">${Array.from({length:w*d},(_,j)=>`<i style="--i:${j}"></i>`).join('')}</div>
      <strong>${w} × ${d} = ${w*d}</strong></div>`
  })}</div>`
}

function hint(s) {
  const target = nextExample(s)
  const first = s.rule === 'reach' ? 'Try giving the lighter stack a little more distance. Can the heavier stack still win?' :
    s.rule === 'add' ? 'Try to make the sums match, but put very different numbers of weights on the two sides.' :
    'Move the heavier stack close to the center. What can a lighter stack do farther out?'
  const line = s.hint === 2 ? editsToText(s.beam,target) + ' Now make your own prediction.' : first
  return `<div class="hint"><p>${line}</p><button class="text-link" data-act="hint">${s.hint===2?'Hide hint':'Show a possible move'}</button></div>`
}

function building(s) {
  const r = s.trials.at(-1), won = solvedTrial(r)
  const stats = assess(s.history), rule=RULES[s.rule], pred=rule.predict(s.beam)
  const missed = BEAMS.length-auditRule(s.rule).passed
  const tryAgain = nextButton('Try again', 'retry')
  let feedback = choices(), line = 'Change the setup, then predict what the real beam will do. Make us disagree!'
  if (s.revealed) {
    if (won) {
      const [w,d,v,e] = s.beam
      const compare=s.rule==='add' ? `Pip adds ${w} + ${d} = ${w+d} and ${v} + ${e} = ${v+e}. The beam compares ${w*d} with ${v*e}.` :
        `You predicted the real outcome. Pip said “${WAY_LABEL[pred]}”.`
      feedback=statusLine(r.rehearsed?'You revised your prediction.':'You proved Pip wrong!', compare, nextButton('Teach Pip'))
      line='You found a counterexample. One setup is enough to break a rule that claims to work every time.'
    } else if (r.repeated) {
      feedback=statusLine('We’ve seen this one.', 'Change a weight or distance to make a new test. Swapping sides still counts as a repeat.', tryAgain, false)
    } else if (r.actual===r.predicted) {
      feedback=statusLine('Pip got this one right.', 'Try a setup where Pip’s prediction and the real beam disagree.', tryAgain, false)
    } else {
      const exhausted=!nearestBreak(s.beam,s.rule,[...s.history,...s.trials])
      feedback=statusLine('Pip was wrong. You’re close!', exhausted ?
        'You’ve tried every new counterexample. Revise this one as a worked example.' :
        'Find a different setup that fools Pip. Predict the outcome before you see it this time.', tryAgain, false)
    }
  }
  const matchLabel = stats.mixed ? 'No exact match' : stats.correct===4 ? 'Closest shortcut' : 'Matching shortcut'
  return `${heading(won?'One example breaks a rule.':'Can you fool Pip?', '', 'build')}
    <div class="lab-layout build-layout"><section class="experiment" aria-label="Counterexample builder">
      ${board(s.beam,{ badge:won?'Your counterexample':'Build a new setup', editable:!s.revealed, released:s.revealed })}
      ${s.revealed?'':controls(s.beam)}
      <div class="pip-guess"><strong>Pip says “${WAY_LABEL[pred]}”.</strong> ${s.revealed?'':'What will really happen?'}</div>
      ${feedback}
      ${s.showTiles && !won ? turnTiles(s.beam) : ''}
    </section>
    <aside class="lab-rail">
      <article class="rule-card"><header><div>${pip(won?'oops':'think')}</div>
        <div><span class="eyebrow">Pip’s rule</span><h2>${rule.name}</h2></div></header>
        <p class="quote">“${rule.says}”</p>
        <div class="rule-stat"><b>${625-missed} / 625</b> setups right</div>
        <p>${line}</p>
        <button class="text-link" data-act="evidence">${matchLabel} · ${stats.rival.hits} / 4 picks ${icon('next',15)}</button>
      </article>
      ${won ? `<section class="explanation"><h2>The turning effect</h2>${turnTiles(s.beam)}<p>Each row is one weight. Each column is one space. More squares mean a bigger turn.</p></section>` :
        `<div class="assist">${smallButton(s.hint?'Next hint':'Hint','bulb','hint')}
          ${smallButton(s.showTiles?'Hide math':'Show math',s.showTiles?'hide':'grid','tiles',`aria-pressed="${s.showTiles}"`)}</div>
          ${s.hint ? hint(s) : ''}${s.showTiles?'<p class="aside-copy">Each weight contributes one square per space. The side with more squares tips down.</p>':''}`}
    </aside></div>`
}

export function ruleMap(rule, index, id='audit', previous=null) {
  const { passed, misses } = auditRule(rule)
  const selected = BEAMS[index], direction = truth(selected)
  const predicted = RULES[rule].predict(selected)
  const before=rule==='turn' && previous && previous!==rule ? RULES[previous] : null
  const old=before && before.predict(selected)
  const kept=before ? auditRule(previous).passed : passed
  const cells = flat(BEAMS,(b,i) => {
    const state=RULES[rule].predict(b)!==truth(b) ? 'miss' : before && before.predict(b)!==truth(b) ? 'fixed' : 'hit'
    return `<i data-cell="${i}" class="${state} ${i===index?'picked':''}"></i>`
  })
  const otherKey=before ? `<i class="fixed"></i>${passed-kept} fixed` : `<i class="miss"></i>${misses.length} wrong`
  return `<section class="map" aria-label="Exhaustive check">
    <header><div><span class="eyebrow">All possible setups</span><h2>${passed} <span>/ 625</span> matched</h2></div>
      <div class="test-pct">${measure(passed/625*100)}%</div></header>
    <div class="map-body">
      <div><div class="matrix" role="slider" tabindex="0" aria-label="Inspect setup. Left and right change columns, up and down change rows." aria-valuemin="1" aria-valuemax="625" aria-valuenow="${index+1}" aria-valuetext="${describe(selected)} ${before?'Old rule, '+lower(old)+'. ':''}Pip, ${lower(predicted)}. Beam, ${lower(direction)}." data-matrix="${rule}">${cells}</div>
        <div class="map-key"><span><i class="hit"></i>${kept} ${before?'kept':'right'}</span><span>${otherKey}</span></div></div>
      <div class="map-sample"><span class="eyebrow">Setup ${index+1} of 625</span>
        ${beamArt(selected,{id,simple:true,released:true})}
        <div class="sample-weights"><span>${selected[0]} at ${selected[1]}</span><span>${selected[2]} at ${selected[3]}</span></div>
        ${before?`<p><strong>Before</strong> ${WAY_LABEL[old]}</p>`:''}
        <p><strong>${before?'Now':'Pip'}</strong> ${WAY_LABEL[predicted]}</p><p><strong>Beam</strong> ${WAY_LABEL[direction]}</p>
        <button class="text-link" data-act="next-cell">${before?'Next fix':misses.length?'Next miss':'Next setup'} ${icon('right',16)}</button>
      </div>
    </div>
    <p class="map-caption">Pick a square to inspect it. Rows set the left stack, columns set the right. Each has 5 weights × 5 positions.</p>
  </section>`
}

function teach(s, index) {
  const fixed=s.patch==='turn'
  const { beam:b, patch, revealed } = s
  const scores = auditRule(s.rule)
  const rival = s.rule
  const offer = [...new Set([rival,'turn',rival==='add'?'heavy':'add'])]
  const scene = revealed ? ruleMap(patch,index,'audit',rival) : `<div class="worked">
    <div class="worked-top"><span class="tag">Your counterexample</span>
      <span>${result(truth(b))}</span></div>
    ${beamArt(b,{id:'work',simple:true,released:true})}
    ${turnTiles(b)}
    <p>Each row represents one weight. It has one square for every space from the center. Compare the two totals to find the side with more turning effect, or <strong>torque</strong>.</p>
    </div>`
  return `${heading(revealed?(fixed?'One rule. Every setup.':'One miss is enough.'):'Teach Pip a better rule.', '', 'teach')}
    <div class="lab-layout teach-layout">
      <div class="experiment">${scene}
        ${revealed ? statusLine(fixed?'All 625 setups match.':`${625-auditRule(patch).passed} setups break this rule.`,
          fixed ? `Your rule fixes all ${scores.misses.length} misses from “${RULES[rival].name}”.` : 'Pick an orange square to see how it fails.',
          fixed ? nextButton('Crane test') : nextButton('Try another', 'retry'),fixed) : ''}
      </div>
      <aside class="lab-rail">
        ${labPartner(revealed?(fixed?'Ready to lift!':'I found a miss.'):'How should I decide?',
          revealed?(fixed?'Let’s try this rule somewhere new. Can you balance a crane?':'Look at a setup where the rule fails. Try a rule that counts all the squares.'):'Pick a rule for each side. I’ll compare the two results on every possible beam.',revealed?(fixed?'win':'oops'):'think')}
        ${!revealed ? `<div class="rule-options" role="group" aria-label="Choose Pip’s rule">
          ${flat(offer,id=>`<button data-act="rule" data-value="${id}" aria-pressed="${id===patch}"><i></i>${RULES[id].short}</button>`)}
          ${patch ? `<p>${RULES[patch].says}</p>` : ''}
          ${nextButton('Test all 625', 'test', patch?'':'disabled')}</div>`
          : `<div class="current-rule"><span class="eyebrow">Tested rule</span><h2>${RULES[patch].short}</h2><p>${RULES[patch].says}</p></div>`}
      </aside>
    </div>`
}

const reasons = { same:'Leave orange where it is', half:'Move orange halfway in', double:'Double the orange distance' }
function crane(s) {
  const lift=LIFTS[s.index], follow=s.stage==='reason'
  const { counter, load, reach } = lift
  const { place, revealed } = s
  const correct=follow ? s.reasons.at(-1)==='half' : balancePlace(lift)===place
  const title=follow ? 'What if blue moves halfway in?' : 'Can you balance the crane?'
  const action= follow ? `<div class="answers-wrap" role="group" aria-label="How should orange move?">
    ${flat(Object.keys(reasons),key=>`<button class="reason-opt" data-act="reason" data-value="${key}">${reasons[key]}</button>`)}
  </div>` : `<div class="place-wrap"><div class="places" role="group" aria-label="Orange distance in metres">${flat(lift.choices,d =>
    `<button data-act="place" data-value="${d}" aria-pressed="${place===d}">${d} m</button>`)}</div>
    ${nextButton('Check balance','release',place?'':'disabled')}</div>`
  const retry=nextButton('Try again','retry')
  let response
  if (revealed) {
    if (follow) {
      response=correct
        ? statusLine('Both turning effects halve.', `Orange moves to ${place/2} m and blue moves to ${reach/2} m. Both sides now make ${load*reach/2} turn units.`,nextButton('My lab notes'))
        : statusLine('Look at the change.', 'Blue now turns half as much. How can the orange counterweight do that too?',retry,false)
    } else {
      const dir=truth(liftBeam(lift,place))
      response=correct
        ? statusLine('The crane balances!', `${counter} × ${place} and ${load} × ${reach} both make ${load*reach} turn units.`,nextButton('One more twist'))
        : statusLine(result(dir)+'.', `Orange makes ${counter*place} turn units. Blue makes ${load*reach}. Move orange ${dir==='left'?'closer in':'farther out'}.`,retry,false)
    }
  }
  return `${heading(title, '', s.stage)}
    <div class="lab-layout crane-layout">
      <section class="experiment" aria-label="Model crane">
        <div class="board crane-board">${cornerMarks()}
          <div class="board-top"><span class="tag">Crane test · ${follow?2:1} of 2</span></div>
          ${craneArt(lift,place,revealed&&!follow,follow,follow&&revealed&&correct)}
        </div>
        <p class="crane-question">${follow?'Keep both loads. How must orange move to stay level?':`Where should the ${counter}-unit orange counterweight hang?`}</p>
        ${revealed ? response : action}
      </section>
    <aside class="lab-rail">${labPartner(follow?'Same loads, new spots.':'A new kind of beam.',
        follow&&revealed&&correct?'The beam still balances. Each load has half its reach, so each has half its turning effect.':
        follow?`Imagine moving the blue load from ${reach} m to ${reach/2} m. Think about what happens to its turning effect.`:
        `Blue weighs ${load} units and hangs ${reach} metres from the tower. Place orange on the other side so neither side tips.`,
        revealed?(correct?'win':'think'):'hello')}
        <div class="current-rule"><span class="eyebrow">Model crane</span><p>The empty arm balances at its center. Treat the hooks and cables as weightless. All distances start at the tower.</p></div>
      </aside>
    </div>`
}

function completed(s) {
  const record=receipt(s), { rival, correct }=assess(s.history)
  const t=s.trials.at(-1), lift=LIFTS[s.index]
  const firstPlace=record.crane.attempts[0].result==='level', firstWhy=s.reasons[0]==='half'
  const firstTry=firstPlace&&firstWhy
  const guidance=[t.hint===2?'Move hint':t.hint?'Concept hint':'',t.tiles?'Math shown':'',s.viewedFits?'Rules viewed':'',t.rehearsed?'Rehearsed':''].filter(Boolean).join(' + ') || 'No hints'
  const firstPatch=s.patches[0].id==='turn'
  return `${heading('You taught Pip to balance.', '', 'done')}
    <div class="finish-grid"><section class="paper exit">
      <div class="tagline">${icon('log')} Exit ticket <span>Proof by Tilt</span></div>
      <h2>A counterexample I built</h2>
      <div class="proof-row"><div>${beamArt(t.beam,{id:'proof',simple:true,released:true})}</div>
        <div><p>My prediction <b>${WAY_LABEL[t.pick]}</b></p>
        <p>${RULES[rival.id].name} <b>${WAY_LABEL[t.predicted]}</b></p>
        <p>Real beam <b>${WAY_LABEL[t.actual]}</b></p></div>
      </div>
      ${turnTiles(t.beam)}
      <dl class="scores">
        <div><dt>Predictions</dt><dd>${correct} / 4 right · ${record.exactMatches.length===1 ? 'Picks matched “'+RULES[record.exactMatches[0]].name+'”' : 'Mixed picks'}</dd></div>
        <div><dt>My example</dt><dd>${plural(s.trials.length,'attempt')} · ${guidance}</dd></div>
        <div><dt>Rule check</dt><dd>Weight × distance · 625 / 625 · ${firstPatch?'First try':s.patches.length+' tries'}</dd></div>
        <div><dt>Crane</dt><dd>${lift.counter} × ${s.place} = ${lift.load} × ${lift.reach} · ${firstPlace?'First try':'First pick '+s.placements[0]+' m, then revised'}</dd></div>
        <div><dt>Halfway test</dt><dd>${firstWhy?'First try':'Revised after feedback'} · Both distances halve</dd></div>
      </dl>
      <div class="actions no-print">${smallButton('Print ticket','print','print') }${smallButton('Save results','save','export')}<button class="text-link" data-act="evidence">Review picks</button></div>
    </section>
    <aside class="lab-rail">${labPartner('You did it!', 'A rule can be right hundreds of times and still fail. You found a setup that made the difference.', 'win')}
      <section class="current-rule"><span class="eyebrow">Explain it to a friend</span>
        <h2>${firstTry?'Can a single weight beat four?':'Why did the crane balance?'}</h2>
        <p>${firstTry?'Give a setup and explain why moving the single weight changes its turning effect.':'Draw one row per weight. Show why the two rectangles can have different shapes but the same number of squares.'}</p>
      </section>
      <div class="actions no-print">${nextButton('Sandbox','take-proof')}${smallButton('New lesson','reset','restart')}</div>
    </aside></div>
    <p class="lab-footer no-print">${icon('lock',17)}No name or account. Results stay in this tab until you close, reload or restart it. Saved files stay on your device.</p>`
}

export function lessonView(s, index) {
  switch (s.stage) {
    case 'predict': return predictions(s)
    case 'build': return building(s)
    case 'teach': return teach(s,index)
    case 'lift':
    case 'reason': return crane(s)
    case 'done': return completed(s)
  }
}
