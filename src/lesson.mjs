import {
  START, PROBES, RULE_IDS, WAYS, LIFTS, assess, nextProbe, startBuild, counterexample,
  balancePlace, validSetup, truth, auditRule, liftBeam, RULES, nearestBreak
} from './engine.mjs'

export function newLesson(index = 0) {
  return {
    index, stage: 'predict', beam: [...START], revealed: false,
    history: [], trials: [], hint: 0, maxHint: 0, guided: false, showTiles: false, viewedFits:false,
    patches: [], placements: [], reasons: [], place: null, patch: null
  }
}

export function solvedTrial(trial) {
  return Boolean(trial && (trial.novelBreak || trial.rehearsed) && trial.pick === trial.actual)
}

// Once a result has been revealed, a correct guess on a replay is no longer
// independent evidence. In the extreme case where all counterexamples have
// been tried, support guided practice and mark it as such on the ticket.
export function nextExample(s) {
  const fresh = nearestBreak(s.beam,s.rule,[...s.history,...s.trials])
  return fresh || nearestBreak(s.beam,s.rule,s.history)
}

// Every transition checks its prerequisites. No screen can award a result
// by replaying Next, reusing a diagnostic setup or requesting a hint.
export function lessonStep(s, type, value) {
  const lift = LIFTS[s.index]
  const { stage, revealed } = s
  if (type==='evidence' && (stage==='predict'||stage==='build') && !solvedTrial(s.trials.at(-1))) {
    return { ...s, viewedFits:true }
  }
  if (stage === 'predict') {
    if (type === 'choose' && WAYS.includes(value) && !revealed) {
      const record = { beam: [...s.beam], pick: value, actual: truth(s.beam) }
      return { ...s, revealed: true, history: [...s.history, record] }
    }
    if (type === 'next' && revealed) {
      if (s.history.length < PROBES) return { ...s, beam: nextProbe(s.history), revealed: false }
      const rule = assess(s.history).rival.id
      return { ...s, stage: 'build', rule, beam: startBuild(rule, s.history), revealed: false }
    }
  }
  if (stage === 'build') {
    const solved = solvedTrial(s.trials.at(-1))
    if (type === 'tiles') return { ...s, showTiles: !s.showTiles, guided: s.guided || !solved }
    if (solved) {
      if (type === 'next') return { ...s, stage:'teach', revealed: false }
      return s
    }
    if (type === 'hint') {
      const hint = (s.hint + 1) % 3
      return { ...s, hint, maxHint: Math.max(s.maxHint, hint) }
    }
    if (type === 'edit' && validSetup(value)) {
      if (s.beam.join() === value.join()) return s
      return { ...s, beam: [...value], revealed:false, hint:0 }
    }
    if (type === 'choose' && WAYS.includes(value) && !revealed) {
      const seen = [...s.history,...s.trials]
      const info = counterexample(s.beam, s.rule, seen)
      const rehearsed = info.repeated && counterexample(s.beam,s.rule,s.history).novelBreak &&
        !nearestBreak(s.beam,s.rule,seen)
      const trial = { ...info, rehearsed, beam:[...s.beam], pick:value, hint:s.maxHint, tiles:s.guided }
      return { ...s, revealed:true, trials:[...s.trials, trial], hint:0 }
    }
    if (type === 'retry' && revealed) return { ...s, revealed:false }
  }
  if (stage === 'teach') {
    if (type === 'rule' && RULE_IDS.includes(value) && !revealed) return { ...s, patch:value }
    if (type === 'test' && s.patch && !revealed) {
      return { ...s, revealed:true, patches:[...s.patches, { id:s.patch, passed:auditRule(s.patch).passed }] }
    }
    if (type === 'retry' && revealed && s.patch !== 'turn') return { ...s, revealed:false, patch:null }
    if (type === 'next' && revealed && s.patch === 'turn') return { ...s, stage:'lift', revealed:false }
  }
  if (stage === 'lift') {
    if (type === 'place' && !revealed && lift.choices.includes(value)) return { ...s, place:value }
    if (type === 'release' && !revealed && s.place !== null) {
      return { ...s, revealed:true, placements:[...s.placements, s.place] }
    }
    if (type === 'retry' && revealed && s.place !== balancePlace(lift)) {
      return { ...s, revealed:false, place:null }
    }
    if (type === 'next' && revealed && s.place === balancePlace(lift)) {
      return { ...s, stage:'reason', revealed:false }
    }
  }
  if (stage === 'reason') {
    if (type === 'reason' && ['same','half','double'].includes(value) && !revealed) {
      return { ...s, revealed:true, reasons:[...s.reasons, value] }
    }
    if (type === 'retry' && revealed && s.reasons.at(-1) !== 'half') return { ...s, revealed:false }
    if (type === 'next' && revealed && s.reasons.at(-1) === 'half') return { ...s, stage:'done', revealed:false }
  }
  return s
}

export function receipt(s) {
  const { correct, rival, exact } = assess(s.history)
  const lift = LIFTS[s.index]
  return {
    lesson: 'Proof by Tilt', version: 1, complete: s.stage === 'done',
    setupOrder: ['leftWeights','leftDistance','rightWeights','rightDistance'],
    probes: s.history, correct, exactMatches: exact.map(r => r.id),
    note: 'Matches describe choices only. They do not establish the learner’s reasoning.',
    challengedRule: { id:rival.id, words:RULES[rival.id].says, agreements:rival.hits },
    buildAttempts: s.trials,
    newCounterexample: Boolean(s.trials.at(-1)?.novelBreak && solvedTrial(s.trials.at(-1))),
    helpUsed: { hintLevel:s.maxHint, tilesBeforeSuccess:s.guided, viewedRulesBeforeSuccess:s.viewedFits },
    ruleTests:s.patches,
    crane: {
      ...lift, expected:balancePlace(lift),
      attempts:s.placements.map(place => ({ place, result:truth(liftBeam(lift, place)) })),
      followUp: 'The blue load moves halfway in. What change restores balance?',
      expectedChange:'half', responses:s.reasons
    }
  }
}
