// A setup is [left weights, left distance, right weights, right distance].
// Each stack acts at its numbered peg. Both sides use the same units.
export const VALUES = Object.freeze([1, 2, 3, 4, 5])
export const WAYS = Object.freeze(['left', 'level', 'right'])
export const WAY_LABEL = Object.freeze({ left: 'Left tips', level: 'Stays level', right: 'Right tips' })
export const PROBES = 4
export const START = Object.freeze([3, 3, 2, 3])

export function validSetup(beam) {
  return Array.isArray(beam) && beam.length === 4 && [0, 1, 2, 3].every(i => VALUES.includes(beam[i]))
}

export function direction(left, right) {
  return left > right ? 'left' : right > left ? 'right' : 'level'
}

export function truth([w, d, v, e]) {
  return direction(w * d, v * e)
}

export const RULES = Object.freeze({
  count: {
    name: 'Count weights',
    short: 'Weight only',
    says: 'More weights wins. Equal weights mean a tie.',
    predict: ([w, , v]) => direction(w, v)
  },
  heavy: {
    name: 'Weight first',
    short: 'Weight first',
    says: 'More weights wins. I use distance only if the weights tie.',
    predict: ([w, d, v, e]) => w === v ? direction(d, e) : direction(w, v)
  },
  reach: {
    name: 'Distance first',
    short: 'Distance first',
    says: 'Farther out wins. I count weights only if the distances tie.',
    predict: ([w, d, v, e]) => d === e ? direction(w, v) : direction(d, e)
  },
  add: {
    name: 'Add them up',
    short: 'Weight + distance',
    says: 'I add the weights and spaces on each side. The bigger sum wins.',
    predict: ([w, d, v, e]) => direction(w + d, v + e)
  },
  turn: {
    name: 'Compare turns',
    short: 'Weight × distance',
    says: 'I multiply weights by spaces. The bigger product tips down.',
    predict: truth
  }
})
export const RULE_IDS = Object.freeze(Object.keys(RULES))
export const BEAMS = Object.freeze(VALUES.flatMap(w =>
  VALUES.flatMap(d => VALUES.flatMap(v => VALUES.map(e => Object.freeze([w, d, v, e]))))))
export const BEAM_IDS = new Map(BEAMS.map((b, i) => [b.join(''), i]))
export const REPLIES = Object.freeze(BEAMS.map(b => Object.freeze(RULE_IDS.map(k => RULES[k].predict(b)))))

export function reversed([w, d, v, e]) {
  return [v, e, w, d]
}

export function setupKey(b) {
  return Math.min(Number(b.join('')), Number(reversed(b).join('')))
}

export function describe([w, d, v, e]) {
  const stack = (n, dist) => `${n} weight${n === 1 ? '' : 's'} at space ${dist}`
  return `Left, ${stack(w, d)}. Right, ${stack(v, e)}.`
}

export function ruleFits(history) {
  return RULE_IDS.map(id => {
    const matches = history.map(({ beam, pick }) => RULES[id].predict(beam) === pick)
    return { id, matches, hits: matches.filter(Boolean).length }
  })
}

// Prefer separating rules that still agree with the responses. A mismatch
// discounts a rule by 6, but does not erase it. This is a design weight,
// not a calibrated probability about a learner.
export function splits(history) {
  const fits = ruleFits(history)
  const best = Math.max(...fits.map(r => r.hits))
  const votes = fits.map(r => 6 ** r.hits)
  const top = fits.map(r => Number(r.hits === best))
  const seen = new Set(history.map(r => setupKey(r.beam)))
  const prev = history.at(-1)?.beam || START
  const previousWay = truth(prev)
  const out = []
  for (let n = 0; n < BEAMS.length; n++) {
    const beam = BEAMS[n]
    if (seen.has(setupKey(beam))) continue
    const answers = REPLIES[n]
    let score = 0, strongest = 0
    for (let i = 0; i < answers.length; i++) {
      for (let j = 0; j < i; j++) {
        if (answers[i] !== answers[j]) {
          score += votes[i] * votes[j]
          strongest += top[i] * top[j]
        }
      }
    }
    if (!score) continue
    const edits = changes(beam, prev)
    // Cost only breaks ties in separation. A one-peg change is easy to see.
    const cost = edits.fields * 30 + edits.units * 3 +
      (truth(beam) === previousWay ? 4 : 0) +
      (prev[0] !== beam[0] ? 1 : 0) + (prev[2] !== beam[2] ? 1 : 0)
    out.push({ beam, strongest, score, cost })
  }
  return out.sort((a, b) => b.strongest - a.strongest || b.score - a.score || a.cost - b.cost)
}

export function nextProbe(history) {
  if (history.length >= PROBES) return null
  return history.length ? splits(history)[0].beam : START
}

export function assess(history) {
  const fits = ruleFits(history)
  const exact = fits.filter(r => r.hits === history.length)
  const correct = fits.find(r => r.id === 'turn').hits
  // Pick a testable rival even when all observations match the physics.
  // Prefer addition for equal scores, since it uses both visible quantities.
  const alternatives = ['add', 'heavy', 'reach', 'count'].map(id => fits.find(r => r.id === id))
  const rival = alternatives.sort((a, b) => b.hits - a.hits)[0]
  return { fits, exact, correct, rival, mixed: exact.length === 0 }
}

export function changes(beam, before) {
  const diff = beam.map((value, i) => Math.abs(value - before[i]))
  return { fields: diff.filter(Boolean).length, units: diff.reduce((a, b) => a + b, 0) }
}

export function editsToText(beam, next) {
  const text = []
  for (const i of [0, 2]) {
    const arm = i === 0 ? 'left' : 'right'
    if (next[i] !== beam[i]) text.push(`put ${next[i]} weight${next[i] === 1 ? '' : 's'} on the ${arm}`)
    if (next[i + 1] !== beam[i + 1]) text.push(`move the ${arm} stack to space ${next[i + 1]}`)
  }
  const line = text.join(' and ')
  return line ? line.charAt(0).toUpperCase() + line.slice(1) + '.' : 'Keep this setup.'
}

export function counterexample(beam, rule, history = []) {
  if (!validSetup(beam) || !RULE_IDS.includes(rule)) throw new RangeError('Invalid test')
  const actual = truth(beam)
  const predicted = RULES[rule].predict(beam)
  const repeated = history.some(r => setupKey(r.beam) === setupKey(beam))
  return { actual, predicted, repeated, novelBreak: !repeated && actual !== predicted }
}

// Find a small edit that pits the chosen shortcut against the beam. Prioritize
// distance changes, then a true reversal over a tie. Never reuse a probe.
export function nearestBreak(beam, rule, history = []) {
  if (rule === 'turn') return null
  let closest = null, best = Infinity
  const seen = new Set(history.map(r => setupKey(r.beam)))
  for (const test of BEAMS) {
    const actual = truth(test)
    const guess = RULES[rule].predict(test)
    if (actual === guess || seen.has(setupKey(test))) continue
    const { fields, units } = changes(test, beam)
    const cost = fields * 100 + (beam[0] !== test[0] || beam[2] !== test[2] ? 30 : 0)
      + (actual === 'level' || guess === 'level' ? 12 : 0) + units
    if (cost < best) { best = cost; closest = test }
  }
  return closest
}

export function startBuild(rule, history = []) {
  const seen = new Set(history.map(r => setupKey(r.beam)))
  const candidates = [[4, 3, 2, 3], [2, 3, 4, 3], [3, 4, 2, 4], [4, 2, 3, 2], [5, 3, 2, 3]]
  return candidates.find(b => !seen.has(setupKey(b)) && changes(b, nearestBreak(b, rule, history)).fields === 1)
    ?? [4, 3, 2, 3]
}

export function auditRule(rule) {
  if (!RULE_IDS.includes(rule)) throw new RangeError('Unknown rule')
  const misses = BEAMS.filter(b => RULES[rule].predict(b) !== truth(b))
  return { passed: BEAMS.length - misses.length, misses, total: BEAMS.length }
}

// A different representation and range, with one unknown. Both loads act
// vertically. The ideal symmetric crane arm is balanced when unloaded.
export const LIFTS = Object.freeze([
  { load: 2, reach: 6, counter: 3, choices: [2, 3, 4, 5, 6] },
  { load: 2, reach: 6, counter: 4, choices: [2, 3, 4, 5, 6] },
  { load: 3, reach: 8, counter: 6, choices: [2, 3, 4, 5, 6] },
  { load: 4, reach: 10, counter: 8, choices: [2, 3, 4, 5, 6] }
])
export function liftBeam(lift, place) {
  return [lift.counter, place, lift.load, lift.reach]
}
export function balancePlace(lift) {
  return lift.load * lift.reach / lift.counter
}

export function encodeSetup(beam) {
  if (!validSetup(beam)) throw new RangeError('Invalid setup')
  return '#beam-' + beam.join('')
}
export function decodeSetup(hash) {
  return /^#beam-[1-5]{4}$/.test(hash) ? hash.slice(6).split('').map(Number) : null
}
