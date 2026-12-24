import test from 'node:test'
import assert from 'node:assert/strict'
import { lessonStep, newLesson, receipt, solvedTrial, nextExample } from '../src/lesson.mjs'
import { WAYS, RULE_IDS, RULES, nearestBreak, truth, reversed, LIFTS, BEAMS, balancePlace, assess } from '../src/engine.mjs'
import { releaseFrames } from '../src/beam.mjs'
import { checkForm, checkResult, checkStep, checkView, formStart, FORMS } from '../src/check.mjs'
import { paths } from '../research/benchmark.mjs'

function assertStays(s, action='next', value) {
  assert.strictEqual(lessonStep(s,action,value),s)
}

function play(h, index=0) {
  let s=newLesson(index)
  for (const r of h) {
    assertStays(s)
    assert.deepEqual(s.beam,r.beam)
    s=lessonStep(s,'choose',r.pick)
    assertStays(s,'choose',r.pick)
    s=lessonStep(s,'next')
  }
  return s
}

test('all 81 answer sequences lead to a solvable lesson, preserving first attempts', () => {
  for (const [i, h] of paths().entries()) {
    let s=play(h, i%LIFTS.length)
    const step=(act,val)=>{s=lessonStep(s,act,val)}
    assert.equal(s.stage,'build')
    assertStays(s,'edit',[0,1,2,3])
    assertStays(s,'choose','top')
    assertStays(s)
    step('choose',truth(s.beam))
    assertStays(s)
    step('retry')
    const b=nearestBreak(s.beam,s.rule,s.history)
    step('edit',b)
    step('choose',WAYS.find(w=>w!==truth(b)))
    assertStays(s)
    step('retry')
    step('choose',truth(b))
    assert.equal(s.trials.at(-1).repeated,true)
    assert(!solvedTrial(s.trials.at(-1)))
    assertStays(s)
    step('retry')
    step('edit',reversed(b))
    step('choose',truth(s.beam))
    assert(!solvedTrial(s.trials.at(-1)))
    step('retry')
    step('edit',nextExample(s))
    step('choose',truth(s.beam))
    assert(solvedTrial(s.trials.at(-1)))
    assertStays(s,'edit',[1,1,1,1])
    assertStays(s,'retry')
    step('next')
    assert.equal(s.stage,'teach')
    assertStays(s)
    assertStays(s,'rule','constructor')
    step('rule',s.rule)
    step('test')
    assertStays(s)
    assertStays(s,'rule','turn')
    step('retry')
    step('rule','turn')
    assertStays(s)
    step('test')
    step('next')
    assert.equal(s.stage,'lift')
    assertStays(s,'release')
    assertStays(s,'place',-1)
    step('place',6)
    step('release')
    assertStays(s)
    step('retry')
    step('place',balancePlace(LIFTS[s.index]))
    step('release')
    step('next')
    assert.equal(s.stage,'reason')
    step('reason','double')
    assertStays(s)
    step('retry')
    step('reason','half')
    step('next')
    const saved=receipt(s)
    assert.equal(saved.complete,true)
    assert.equal(saved.newCounterexample,true)
    assert.equal(saved.buildAttempts.length,5)
    assert.equal(saved.ruleTests[0].id,s.rule)
    assert.equal(saved.ruleTests[1].passed,625)
    assert.deepEqual(saved.crane.responses,['double','half'])
    assert.notEqual(saved.crane.attempts[0].result,'level')
    assert.equal(saved.crane.attempts[1].result,'level')
    assert.deepEqual(saved.exactMatches,assess(h).exact.map(r=>r.id))
  }
})

test('exhaustion leaves a recorded practice route without awarding fresh credit', () => {
  let s=play(paths().find(h=>assess(h).correct===4))
  let count=0, target
  while ((target=nearestBreak(s.beam,s.rule,[...s.history,...s.trials]))) {
    s=lessonStep(s,'edit',target)
    s=lessonStep(s,'choose',WAYS.find(w=>w!==truth(s.beam)))
    assert(!solvedTrial(s.trials.at(-1)))
    s=lessonStep(s,'retry')
    assert(++count<625)
  }
  assert(count>15)
  s=lessonStep(s,'edit',nextExample(s))
  s=lessonStep(s,'choose',truth(s.beam))
  assert(solvedTrial(s.trials.at(-1)))
  assert.equal(receipt(s).newCounterexample,false)
  assert.equal(s.trials.at(-1).rehearsed,true)
  assert.equal(lessonStep(s,'next').stage,'teach')
})

test('visible help is recorded and mirrored probes do not earn construction credit', () => {
  const h=paths().find(h=>assess(h).correct===4)
  let s=play(h)
  s=lessonStep(s,'hint')
  s=lessonStep(s,'hint')
  s=lessonStep(s,'tiles')
  s=lessonStep(s,'tiles')
  for (const r of h) {
    s=lessonStep(s,'edit',reversed(r.beam))
    s=lessonStep(s,'choose',truth(s.beam))
    assert.equal(s.trials.at(-1).repeated,true)
    assert(!solvedTrial(s.trials.at(-1)))
    assertStays(s)
    s=lessonStep(s,'retry')
  }
  assert.equal(s.maxHint,2)
  assert.equal(s.guided,true)
  assert.equal(s.trials.at(-1).tiles,true)
  assert.equal(s.trials.at(-1).hint,2)
})

test('setup illustrations move toward the correct stop without exceeding travel', () => {
  for(const b of BEAMS){
    const samples=releaseFrames(b)
    assert.equal(samples[0],0)
    assert.equal(samples.at(-1),{left:-8,level:0,right:8}[truth(b)])
    assert(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=8.0000001))
    assert(samples.every(x=>x===0||Math.sign(x)===Math.sign(samples.at(-1))))
  }
})

test('every check form makes the addition rule fail and withholds feedback until completion', () => {
  for(const form of Object.keys(FORMS)){
    assert.equal(checkForm('#check-'+form),form)
    let s=formStart(form)
    const shape=FORMS[form]
    assert.notEqual(RULES.add.predict(shape),truth(shape))
    assert.equal(checkResult(s),null)
    assert.equal(checkStep(s,'finish-check',''),s)
    s=checkStep(s,'commit-prediction',truth(shape))
    assert.equal(checkStep(s,'commit-build','left'),s)
    assert.equal(checkResult(s),null)
    s=checkStep(s,'edit',[2,4,3,2])
    assert.equal(checkStep(s,'edit',[1,5,2,0]),s)
    s=checkStep(s,'commit-build','left')
    assert.equal(checkResult(s),null)
    assert(!checkView(s).includes('Your independent check'))
    s=checkStep(s,'finish-check','<b>2 × 4 beats 3 × 2</b>')
    const r=checkResult(s)
    assert(r.mobile.correct&&r.build.correct)
    assert.equal(r.explanationScore,null)
    assert(!checkView(s).includes('<b>2 × 4 beats'))
    assert(checkView(s).includes('&lt;b&gt;2 × 4 beats'))
    assert.strictEqual(s,checkStep(s,'finish-check','No overwrite'))
  }
  assert.equal(checkForm('#check-C'),null)
  assert.equal(checkForm('#check-A1'),null)
})

test('a fresh-check construction needs five weights, a lighter winner and the right prediction', () => {
  for(const beam of BEAMS) {
    for(const pick of WAYS){
      const r=checkResult({...formStart('B'),stage:'result',beam,pick,forward:'left'})
      const [a,d,b,e]=beam
      const meets=a+b===5&&((pick==='left'&&a<b&&a*d>b*e)||(pick==='right'&&b<a&&b*e>a*d))
      assert.equal(r.build.correct,meets)
      assert.equal(r.mobile.correct,false)
    }
  }
})
