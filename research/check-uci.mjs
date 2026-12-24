// Reproducible reference check, separate from the human response analysis.
// R. Siegler (1976), Balance Scale, UCI Machine Learning Repository.
// https://doi.org/10.24432/C5488X · CC BY 4.0. No training or fitting.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { BEAMS, truth, validSetup, RULE_IDS, RULES, auditRule } from '../src/engine.mjs'

const url='https://archive.ics.uci.edu/ml/machine-learning-databases/balance-scale/balance-scale.data'
const expected='5611187ef7345d807aa8ae22615945ade52a190537c0b1434bd44c3e877c5bb4'
async function fromSource() {
  const response=await fetch(url,{ signal:AbortSignal.timeout(30000) })
  if(!response.ok) throw Error('UCI returned HTTP '+response.status)
  return Buffer.from(await response.arrayBuffer())
}

const input=process.argv[2] ? await readFile(process.argv[2]) : await fromSource()
assert.equal(createHash('sha256').update(input).digest('hex'),expected,'Unexpected reference file')
const labels={L:'left',B:'level',R:'right'}
const count={left:0,level:0,right:0}
const scores=Object.fromEntries(RULE_IDS.map(id=>[id,0]))
const keys=new Set()
for (const line of input.toString('ascii').trim().split(/\r?\n/)) {
  const [label,...fields]=line.split(',')
  const beam=fields.map(Number)
  const key=beam.join('')
  assert.ok(validSetup(beam) && Object.hasOwn(labels,label))
  assert.ok(!keys.has(key))
  keys.add(key)
  assert.equal(truth(beam),labels[label],key)
  count[labels[label]]++
  for (const id of RULE_IDS) scores[id]+=Number(RULES[id].predict(beam)===labels[label])
}
assert.deepEqual(keys,new Set(BEAMS.map(b=>b.join(''))))
assert.deepEqual(count,{left:288,level:49,right:288})
for (const id of RULE_IDS) assert.equal(scores[id],auditRule(id).passed)
console.log('All 625 predictions match the UCI reference. These are model labels, not human responses.')
console.log({count,scores})
