import { BEAMS, PROBES, RULE_IDS, RULES, WAYS, assess, nextProbe, truth, auditRule } from '../src/engine.mjs'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'

// Uniformly choose k distinct ordered setups, without replacement.
export function sameChance(successes, total, k = PROBES) {
  if (successes < k) return 0
  let p = 1
  for (let i = 0; i < k; i++) p *= (successes - i) / (total - i)
  return p
}

// Probability a uniform k-item quiz uniquely distinguishes a given rule
// from every other rule on noiseless responses. Inclusion-exclusion over
// all non-empty subsets of rivals handles correlated predictions exactly.
export function uniqueChance(id) {
  const competitors = RULE_IDS.filter(k => k !== id)
  let unique = 1
  for (let group = 1; group < 2 ** competitors.length; group++) {
    const others = competitors.filter((_, i) => (group >> i) & 1)
    const agree = BEAMS.filter(b => others.every(key => RULES[key].predict(b) === RULES[id].predict(b)))
    unique += (-1) ** others.length * sameChance(agree.length, BEAMS.length)
  }
  return unique
}

export function paths(history = []) {
  if (history.length === PROBES) return [history]
  const beam = nextProbe(history)
  return WAYS.flatMap(pick => paths([...history, { beam, pick }]))
}

export function results() {
  const histories = paths()
  const ruleResults = RULE_IDS.map(id => {
    const { passed, total } = auditRule(id)
    const clean = histories.find(h => h.every(({ beam, pick }) => RULES[id].predict(beam) === pick))
    // Enumerate every possible response path for every fixed strategy.
    // At each step a slip has a 10% probability, divided equally between
    // the two other outcomes. There is no sampling or random seed.
    const noise = { exactOwn: 0, exactOther: 0, noExact: 0 }
    for (const h of histories) {
      const p = h.reduce((p, r) => p * (RULES[id].predict(r.beam) === r.pick ? 0.9 : 0.05), 1)
      const { exact } = assess(h)
      const outcome = exact.length !== 1 ? 'noExact' : exact[0].id === id ? 'exactOwn' : 'exactOther'
      noise[outcome] += p
    }
    return {
      id, passed,
      randomPerfect: sameChance(passed, total),
      randomUnique: uniqueChance(id),
      routedScore: clean.filter(r => truth(r.beam) === r.pick).length,
      routedUnique: assess(clean).exact.length === 1,
      route: clean.map(r => r.beam.join('') + '/' + r.pick),
      noise
    }
  })
  const ambiguous = histories.filter(h => assess(h).exact.length > 1)
  return { setups: BEAMS.length, sequences: histories.length, ambiguous: ambiguous.length, ruleResults }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const summary = results()
  const pct = x => (100 * x).toFixed(2) + '%'
  console.log('SIMULATION. All ordered setups and all 4-response paths. No learner data.')
  console.table(summary.ruleResults.map(r => ({
    rule: r.id, pass: r.passed + '/625', randomPerfect: pct(r.randomPerfect),
    randomUnique: pct(r.randomUnique), routed: r.routedScore + '/4', separated: r.routedUnique,
    slipMismatch: pct(r.noise.exactOther), slipNoMatch: pct(r.noise.noExact)
  })))
  if (process.argv.includes('--write')) {
    writeFileSync('research/benchmark.json', JSON.stringify(summary, (_, x) =>
      typeof x === 'number' ? +x.toFixed(9) : x, 2) + '\n')
  }
}
