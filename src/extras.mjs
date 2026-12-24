import { describe, RULES, RULE_IDS, truth, WAY_LABEL, assess, LIFTS, BEAMS, auditRule, nearestBreak } from './engine.mjs'
import { icon, tiltIcon } from './icons.mjs'
import { heading, board, controls, choices, turnTiles, ruleMap, smallButton, nextButton } from './views.mjs'
import { beamArt } from './beam.mjs'
import { pip } from './pip.mjs'

// Derived by research/audit.R. No row-level records go into the app.
const STATS = /* STATS */ null
const join = (arr, fn) => arr.map(fn).join('')
const ruleButtons=(rule) => `<div class="switches" role="group" aria-label="Pip’s rule">${join(RULE_IDS,r =>
  `<button aria-pressed="${rule===r}" data-act="sandbox-rule" data-value="${r}">${RULES[r].short}</button>`)}</div>`

export function sandboxView(s) {
  const b=s.beam, rule=RULES[s.rule], real=truth(b), guess=rule.predict(b), open=s.pick!==null
  if (s.quiz && !open) {
    return `${heading('A beam to test.', 'Make a prediction before you see how the two sides compare.')}
      <div class="lab-layout"><section class="experiment">
        ${board(b,{badge:'Shared challenge'})}${choices('sandbox-pick')}
      </section>
      <aside class="lab-rail"><div class="rule-card"><header>${pip('hello','buddy')}<h2>What’s your rule?</h2></header>
        <p>Give a reason for your choice. After you test it, change one thing that would make a different answer right.</p>
        <button class="text-link" data-act="sandbox-open">Skip to sandbox</button></div></aside></div>`
  }
  return `${heading('Sandbox', 'Build a balance, test a rule or set a challenge for a friend.')}
    <div class="lab-layout sandbox">
      <section class="experiment">
        ${board(b, { badge:open?'Released':'Free build', editable:!open, released:open })}
        ${open ? `<div class="feedback ${s.pick===real?'positive':'retry'}"><span class="mark">${icon(s.pick===real?'check':'bulb')}</span>
          <div><h2>${s.pick===real?'You called it!':'A different result'}</h2><p>You picked “${WAY_LABEL[s.pick]}”. The beam says “${WAY_LABEL[real]}”.</p></div>${nextButton('Edit setup','sandbox-open')}</div>` :
          `${controls(b, 'sandbox')}${choices('sandbox-pick')}`}
        <div class="actions">${smallButton('Shuffle','random','shuffle')}${smallButton('Swap sides','move','mirror')}
          ${smallButton('Share challenge','share','share')}</div>
      </section>
      <aside class="lab-rail">
        <section class="rule-card box">
          <span class="eyebrow">Choose Pip’s rule</span>
          ${ruleButtons(s.rule)}<p>${rule.says}</p>
          <div class="guess">${tiltIcon(guess,42)}<b>Pip picks “${WAY_LABEL[guess]}”</b></div>
          ${open ? `<p class="result-copy">${guess===real?'This rule got it right here.':'You found a counterexample!'}</p>` : ''}
          <button class="text-link" data-act="map-open">Check every setup ${icon('right',16)}</button>
        </section>
        <section class="current-rule math-toggle">
          <button class="text-link" aria-expanded="${open||s.math}" data-act="sandbox-math" ${open?'disabled':''}>${icon('grid',19)} ${open?'Turning effect':s.math?'Hide math':'Show math'}</button>
          ${s.math||open?`${turnTiles(b)}<p>More squares give more turning effect. Equal areas balance.</p>`:''}
        </section>
      </aside>
    </div>`
}

const dataCohorts = {
  all:['All records','Across the complete set'],
  weight:['5/5 on weight','Among those perfect on weight alone'],
  both:['10/10 on both','Among those perfect on weight and distance separately']
}
const sources = [
  ['https://rdrr.io/cran/mokken/man/balance.html','Source data, mokken 3.1.2'],
  ['https://pure.uva.nl/ws/files/3776046/48157_UBA002000357_06.pdf#page=15','Item types and rule models'],
  ['https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2020.01621/full','Inquiry and conceptual change'],
  ['https://openstax.org/books/college-physics/pages/9-2-the-second-condition-for-equilibrium','Physics of torque'],
  ['https://archive.ics.uci.edu/dataset/12/balance+scale','Reference check, UCI Balance Scale']
]

export function historical(cohort) {
  const data=STATS[cohort], [zero]=data.CD
  return `<div class="cohort"><h2>When the lighter side wins</h2>
    <p>Pick a group to see its scores on five problems where the lighter stack sits far enough out to tip down.</p>
    <div class="switches" role="group" aria-label="Historical group">${join(Object.keys(dataCohorts), id =>
      `<button data-act="cohort" data-value="${id}" aria-pressed="${id===cohort}">${dataCohorts[id][0]}</button>`)}</div>
    <div class="historical-chart" role="img" aria-label="Number of respondents by correct answers, zero through five, ${data.CD.join(', ')}.">
      ${join(data.CD,(v,i) => `<div class="bar-group"><strong>${v}</strong><div class="bar live-${i}" style="height:${v/Math.max(...data.CD)*108}px"></div><b>${i} / 5</b></div>`)}
    </div>
    <p class="chart-caption">Correct answers out of five · ${data.n} respondents</p>
    <div class="chart-result" aria-live="polite"><strong>${zero} of ${data.n}</strong> missed all five. ${data.CD[5]} solved all five.</div>
    <p class="chart-caption">Weight items keep distance equal. Distance items keep weight equal. The 10/10 group got both sets right.</p></div>`
}

export function teacherView(cohort) {
  return `${heading('What a perfect score can hide.')}
    <div class="research-grid">
      <section class="history"><span class="eyebrow">Historical evidence · 484 records</span>
        <h2>395 got 5 out of 5.<br><em>191 also got 0 out of 5.</em></h2>
        <p>In a public balance study, 395 respondents solved every question with both stacks the same distance from the center. Of those, 191 missed every question where the lighter stack tipped down.</p>
        <p>Even among the 209 who also got all five equal-weight problems right, 67 missed all five lighter-side wins.</p>
        <p class="caveat">These are scores from the same historical test, collected by Leo van Maanen. They motivate this lesson. They do not measure its impact or tell us what any learner thought.</p>
        <div class="actions no-print">${nextButton('Run a fresh check','fresh-menu')}${smallButton('Print activity','print','worksheet')}</div>
      </section>
      <section class="paper chart-card">${historical(cohort)}</section>
    </div>
    ${hostedDownloads()}
    <section class="teaching">
      <div class="teaching-intro"><span class="eyebrow">Grades 5–8 · 10-minute activity</span>
      <h2>Ask for an example that breaks the rule.</h2>
      <p>Students should already be able to multiply small numbers. Start in pairs, with one builder and one skeptic. After the first test, trade roles.</p></div>
      <ol class="teach-list">
        <li><h3>Predict · 2 min</h3><p>Ask which side tips. If two students agree, ask if they could be using different rules. Record their predictions before explaining.</p></li>
        <li><h3>Break a rule · 3 min</h3><p>Ask for a new setup that would make Pip wrong. Let the learner explain the prediction before releasing the beam. If stuck, change one distance.</p></li>
        <li><h3>Teach Pip · 2 min</h3><p>Read the squares as rows of equal weights. Ask why sliding four weights one space adds four squares. Inspect a failed setup together.</p></li>
        <li><h3>Transfer · 3 min</h3><p>Try the crane without coaching. Save the exit ticket. A week later, ask for a different example and a spoken reason before showing any formula.</p></li>
      </ol>
    </section>
    <section class="paper research-rules">
      <div><span class="eyebrow">Simulation · 625 arrangements</span><h2>A shortcut can pass 92% of tests.</h2>
        <p>Adding the two numbers per side works 573 times. Four distinct setups sampled uniformly would give that shortcut a perfect score about 70.6% of the time.</p>
        <p>The lesson starts where five simple rules agree. Each later setup favors disagreements between rules that still fit the picks. In a simulation, four checks separated all five consistent rules. Real students may switch ideas or make slips.</p>
        <button data-act="inspect-add" class="button primary">Inspect all 625 ${icon('right')}</button>
      </div>
      <div><span class="eyebrow">Classroom evaluation · proposed</span><h2>What would count as learning?</h2>
        <p>Compare this activity with equal practice time using worked examples. A week later, give both groups an unfamiliar balance, with no hints.</p>
        <p>Score the correct prediction, a new counterexample and a reason that connects both variables. Keep first tries and retries separate. A rule match alone never earns an explanation point.</p>
        <button class="text-link" data-act="rubric">Open scoring guide ${icon('right',17)}</button>
      </div>
    </section>
    <div class="sources"><h2>Sources</h2>${join(sources,([url,name])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${name} ${icon('external',14)}</a>`)}
      <p>Original artwork and lesson for ConstructEd 2026. All simulation and scoring run locally. No sign-in, telemetry or runtime AI.</p>
    </div>`
}

function hostedDownloads() {
  if (!/^https?:$/.test(location.protocol)) return ''
  return `<div class="download-links no-print">
    <a href="demo/" target="_blank" rel="noopener noreferrer">${icon('play',18)} Watch the demo · 1:38</a>
    <a href="index.html" download="Proof-by-Tilt.html">${icon('save',19)} Save offline lesson</a>
    <a href="output/pdf/Proof-by-Tilt-Classroom.pdf" target="_blank" rel="noopener noreferrer">${icon('print',19)} Classroom packet · 4 pages</a>
    <a href="https://github.com/SJ-Hariharan/proof-by-tilt/tree/main/research" target="_blank" rel="noopener noreferrer">${icon('external',17)} Check the evidence</a>
    </div>`
}

export function guideContent() {
  return `<div class="guide-intro">${pip('hello','help')}<p>Pip can get the right answer with a rule that sometimes fails. Try to find the setup that proves it.</p></div>
    <ol class="help-list">
      <li><strong>Predict four tilts.</strong> The colored disks all weigh the same. Read each stack’s distance from the center. Pick the side that goes down, or choose “Stays level”.</li>
      <li><strong>Break Pip’s rule.</strong> Make a new setup. Pip tells you its guess. Predict the real outcome to show why the shortcut fails.</li>
      <li><strong>Teach a better rule.</strong> Watch it run on all 625 setups. Inspect any square to see a test.</li>
      <li><strong>Try a crane.</strong> Find the missing distance, explain a change and save your lab notes.</li>
    </ol>
    <p class="caveat">Use the 1, 2 and 3 keys to predict, or Tab and Enter to choose a control. The + and − buttons work without dragging. Motion follows your device’s reduced motion setting.</p>
    <p>All activity stays in this tab. Restarting, reloading or closing it clears your progress.</p>${hostedDownloads()}`
}

export function beamGuide() {
  return `<div class="guide-beam">${beamArt([2,4,3,2],{id:'guide'})}</div>
    <p>Every colored disk weighs one unit. Count each stack’s disks. Then read the space number directly below it on the beam.</p>
    <p>Measure from the center, marked by the silver bolt. The illustration above has <b>2 weights at space 4</b> on the left and <b>3 at space 2</b> on the right.</p>
    <p>The empty beam balances. When released, a small stop limits its movement. We predict the initial direction only. The final angle does not measure force.</p>`
}

export function review(s, i) {
  const r=s.history[i]
  if (!r) return ''
  const [w,d,v,e]=r.beam
  return `<div class="guide-beam">${beamArt(r.beam,{id:'review',released:true})}</div>
    <p>${describe(r.beam)}</p><p>You picked <b>${WAY_LABEL[r.pick]}</b>. The beam showed <b>${WAY_LABEL[r.actual]}</b>.</p>
    ${s.stage==='predict'?'':`${turnTiles(r.beam)}<p>Left gives ${w*d} turn units. Right gives ${v*e}.</p>`}`
}

export function matchTable(s) {
  const { fits, exact } = assess(s.history)
  return `<p>Compare your picks with the predictions of five simple rules. Matching picks don’t prove a person used a particular rule.</p>
    <div class="match-list">
    ${join(fits,r => `<div><strong>${RULES[r.id].short}</strong>
      <span aria-label="${r.hits} of ${s.history.length} match">${join(r.matches,(ok,i)=>`<i class="${ok?'ok':'diff'}" title="Prediction ${i+1} ${ok?'matched':'differed'}">${icon(ok?'check':'close',16)}</i>`)}</span></div>`)}
    </div>
    <p>${!exact.length?'No rule matches every pick. People experiment, change their minds and make slips.':exact.length===1?'One rule matches all your picks so far.':`${exact.length} rules agree with your picks so far.`}</p>
    <p class="caveat">The next beam favors setups that separate the best-fitting rules. Agreement measures a match to your picks, even when a pick differs from the real beam.</p>
    <div class="actions">${join(s.history,(_,i)=>`<button class="text-link" data-act="review" data-value="${i}">View ${i+1}</button>`)}</div>`
}

export function rubric() {
  return `<p>Use an unfamiliar setup. Record first attempts before feedback. Award one point for each observation, up to three.</p>
    <ol class="help-list"><li><b>Prediction.</b> The learner correctly predicts the direction or balance before moving the beam.</li>
      <li><b>Construction.</b> The learner uses exactly five weights, makes the lighter stack tip down and correctly predicts which side wins.</li>
      <li><b>Explanation.</b> The learner connects force and distance using equal groups, an area drawing or products on both sides, and explains how changing a distance changes the turn.</li>
    </ol>
    <p>Write down the help given and record any later success separately. Ask for the explanation aloud or on paper. The app does not grade that explanation.</p>
    <p><b>Example follow-up.</b> Four loads hang two spaces out. Two hang five spaces out on the opposite side. The pair wins, 10 to 8. Ask how to make them balance without changing either stack.</p>`
}

export function worksheet() {
  return `<div class="sheet"><div class="sheet-title"><span>Proof by Tilt</span><span>Pair investigation · 10 min</span></div>
    <h2>Find the shortcut that fails.</h2>
    <p>All disks weigh one unit. A stack’s space number is its distance from the center. Take turns predicting. Say why before you test.</p>
    <div class="worksheet-beams">${join([[3,3,2,3],[3,2,2,3]],(b,i)=>`<div>${beamArt(b,{id:'sheet'+i})}
    <p>${i+1}. Circle one &nbsp; Left &nbsp; Level &nbsp; Right</p></div>`)}</div>
    <h3>3. Prove Pip wrong</h3>
    <p>Pip adds the number of disks and the space number on each side. Invent a different setup where this fails. Sketch it on the beam.</p>
    <div class="blank-rig"><svg viewBox="0 0 600 129" width="100%" aria-label="Beam with five equally spaced pegs on each side">
      <path d="M23 87h554" stroke="#143049" stroke-width="5" stroke-linecap="round"/><path d="M300 89l-15 25h30Z" fill="#143049"/>
      ${join([-5,-4,-3,-2,-1,1,2,3,4,5],i=>`<path d="M${300+i*50} 79v10" stroke="#143049" stroke-width="3"/><text x="${300+i*50}" y="111" font-weight="700" font-size="19" text-anchor="middle" fill="#143049">${Math.abs(i)}</text>`)}
    </svg></div>
    <p>Pip predicts ____________________ &nbsp;&nbsp;&nbsp; We predict ____________________</p>
    <h3>4. A new situation</h3>
    <p>A model crane has 2 loads at 6 metres on the right. Where should 3 identical loads hang on the left to keep it level? Explain with a drawing or calculation.</p>
    <div class="writing-lines"></div>
    <h3>5. One change</h3>
    <p>The two right loads move halfway in. What must happen on the left? Why?</p>
    <div class="writing-lines"></div>
  </div>`
}
