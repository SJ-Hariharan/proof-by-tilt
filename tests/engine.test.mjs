import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as e from '../src/engine.mjs'
import { results, paths, sameChance, uniqueChance } from '../research/benchmark.mjs'

test('all 625 distinct beams agree with signed moments calculated one disc at a time', () => {
  assert.equal(new Set(e.BEAMS.map(b => b.join(''))).size, 625)
  const totals = { left: 0, level: 0, right: 0 }
  for (const b of e.BEAMS) {
    const [w, d, v, f] = b
    assert(e.validSetup(b))
    const sum = [...Array(w).fill(-d), ...Array(v).fill(f)].reduce((n, x) => n + x)
    const answer = ['left', 'level', 'right'][Math.sign(sum) + 1]
    assert.equal(e.truth(b), answer)
    assert.deepEqual(e.decodeSetup(e.encodeSetup(b)), b)
    assert.equal(e.setupKey(b), e.setupKey(e.reversed(b)))
    totals[answer]++
    for (const rule of Object.values(e.RULES)) {
      const expected = { left: 'right', right: 'left', level: 'level' }[rule.predict(b)]
      assert.equal(rule.predict(e.reversed(b)), expected)
    }
  }
  assert.equal(totals.left, totals.right)
  assert(totals.level > 25)
})

test('input boundaries reject bad locations, URL tails and sparse arrays', () => {
  for (const b of [[], [1, 2, 3, 6], [-2, 2, 2, 3], [2, 0, 1, 1], Array(4), [1, 2, 2, '1'], {}, null]) {
    assert.equal(e.validSetup(b), false)
    assert.throws(() => e.encodeSetup(b))
  }
  for (const hash of ['#beam-0202', '#beam-6666', '#beam-12345', '#beam-1234?a', '#beam-<svg', '#beam-1234%20']) {
    assert.equal(e.decodeSetup(hash), null)
  }
  assert.throws(() => e.counterexample([1, 2, 3, 4], 'toString'))
})

test('the four probes separate five consistent rules, including the 92% shortcut', () => {
  const histories = paths()
  assert.equal(histories.length, 81)
  const seen = []
  for (const h of histories) {
    assert.equal(e.nextProbe(h), null)
    assert.equal(new Set(h.map(r => e.setupKey(r.beam))).size, 4)
    const { exact, rival, mixed } = e.assess(h)
    assert(exact.length <= 1)
    assert.equal(mixed, !exact.length)
    if (exact.length) seen.push(exact[0].id)
    assert.notEqual(rival.id, 'turn')
    const start = e.startBuild(rival.id, h)
    assert(!e.counterexample(start, rival.id, h).repeated)
    assert.equal(e.truth(start), e.RULES[rival.id].predict(start))
    const target = e.nearestBreak(start, rival.id, h)
    assert.equal(e.changes(start, target).fields, 1)
    assert(e.counterexample(target, rival.id, h).novelBreak)
    assert(!e.counterexample(e.reversed(h[0].beam), rival.id, h).novelBreak)
  }
  assert.deepEqual(seen.sort(), [...e.RULE_IDS].sort())
  assert.deepEqual(e.RULE_IDS.map(r => e.auditRule(r).passed), [413, 513, 513, 573, 625])
})

test('a counterexample can always be found from the whole editable domain', () => {
  for (const id of e.RULE_IDS) {
    for (const b of e.BEAMS) {
      const nearest = e.nearestBreak(b, id)
      if (id === 'turn') {
        assert.equal(nearest, null)
      } else {
        assert(e.counterexample(nearest, id).novelBreak)
        if (e.counterexample(b, id).novelBreak) assert.deepEqual(nearest, b)
      }
    }
  }
})

test('each transfer item has exactly one solution, beyond the lesson domain', () => {
  for (const lift of e.LIFTS) {
    assert(lift.reach > 5)
    assert.deepEqual(lift.choices.filter(x => e.truth(e.liftBeam(lift, x)) === 'level'), [e.balancePlace(lift)])
    assert.notEqual(lift.load + lift.reach, lift.counter + e.balancePlace(lift))
  }
})

test('reported exact enumeration and simulated slip probabilities reproduce', () => {
  const stats = results()
  const snapshot = JSON.parse(readFileSync('research/benchmark.json'))
  assert.deepEqual(JSON.parse(JSON.stringify(stats, (_, n) => typeof n === 'number' ? +n.toFixed(9) : n)), snapshot)
  for (const r of stats.ruleResults) {
    assert(Math.abs(Object.values(r.noise).reduce((a,b) => a+b) - 1) < 1e-10)
    assert(Math.abs(r.noise.exactOwn - 0.9 ** 4) < 1e-10)
    assert.equal(r.routedUnique, true)
    assert(r.randomUnique > 0 && r.randomUnique < 1)
  }
  assert.equal(sameChance(3, 10), 0)
  assert.equal(sameChance(10, 10), 1)
  assert(Math.abs(uniqueChance('reach') - 0.5283) < 0.0001)
})
