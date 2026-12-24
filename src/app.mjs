import { RULES, RULE_IDS, WAY_LABEL, LIFTS, BEAMS, BEAM_IDS, VALUES, describe, reversed, auditRule, encodeSetup, decodeSetup } from './engine.mjs'
import { checkForm, formStart, checkView, checkHeader, checkMenu, checkStep, checkResult } from './check.mjs'
import { newLesson, lessonStep, receipt } from './lesson.mjs'
import { releaseArm, CENTER, GAP } from './beam.mjs'
import { header, lessonView, ruleMap, nextButton, smallButton } from './views.mjs'
import { icon } from './icons.mjs'
import { sandboxView, teacherView, guideContent, beamGuide, review, matchTable, rubric, worksheet } from './extras.mjs'

const byId = id => document.getElementById(id)
const main = byId('main'), topbar = byId('header'), modal=byId('dialog')
const initialBeam=decodeSetup(location.hash)
let fresh=formStart(checkForm(location.hash))
let tab=checkForm(location.hash)?'check':initialBeam?'sandbox':location.hash==='#teachers'?'teacher':'lesson', lesson=newLesson()
let sandbox={beam:initialBeam || [4,1,2,3], pick:null, rule:'add', math:false, quiz:!!initialBeam}
let cohort='weight', cell=0, dialogRule=null, notification, drag=null
let lastLauncher=null

function say(msg) {
  byId('announce').textContent=msg
}

function toast(msg) {
  clearTimeout(notification)
  const t=byId('toast')
  t.textContent=msg
  t.hidden=false
  notification=setTimeout(()=>{t.hidden=true},3500)
}

function focusKey(el) {
  if (!el?.dataset?.act) return null
  return { action:el.dataset.act, value:el.dataset.value }
}
function findKey(key) {
  return key && Array.from(document.querySelectorAll('[data-act]')).find(b=>b.dataset.act===key.action && b.dataset.value===key.value)
}

function render(mode='keep', animate=false) {
  const key=focusKey(document.activeElement)
  const old=window.scrollY
  topbar.innerHTML=tab==='check' ? checkHeader(fresh) : header(tab,lesson.history.length>0)
  main.className='wrap view-'+tab+(tab==='lesson'?' stage-'+lesson.stage:'')
  main.innerHTML=tab==='lesson' ? lessonView(lesson, cell) : tab==='teacher' ? teacherView(cohort) :
    tab==='check' ? checkView(fresh) : sandboxView(sandbox)
  if (animate) releaseArm(main.querySelector('.released .beam-arm'),tab==='lesson'?lesson.beam:sandbox.beam)
  let target
  if (mode==='top') {
    window.scrollTo(0,0)
    target=byId('heading')
  } else if (mode==='next') {
    target=main.querySelector('.feedback .primary') || main.querySelector('.feedback button') || byId('heading')
  } else if (mode==='keep') {
    target=findKey(key)
    if (old!==window.scrollY) window.scrollTo(0,old)
  }
  if (target) {
    target.focus({ preventScroll:true })
    if ((mode==='next'||mode==='keep') && target.getBoundingClientRect().bottom>innerHeight-10) target.scrollIntoView({ block:'nearest' })
  }
  if (mode==='next') say(main.querySelector('.feedback')?.innerText || '')
  if (mode==='top' && tab==='lesson' && ['predict','build'].includes(lesson.stage)) {
    say(describe(lesson.beam)+(lesson.stage==='build'?' Pip predicts '+WAY_LABEL[RULES[lesson.rule].predict(lesson.beam)]+'.':''))
  }
}

function show(title, body, options={}) {
  if (!modal.open) lastLauncher=focusKey(document.activeElement)
  modal.className=options.className || ''
  modal.innerHTML=`<div class="modal-head"><h2 id="dialog-title" tabindex="-1">${title}</h2><button data-act="dismiss" aria-label="Close" class="round-btn">${icon('close')}</button></div>
    <div class="modal-body">${body}</div>
    ${options.footer ? `<div class="modal-actions">${options.footer}</div>` : ''}`
  if (!modal.open) modal.showModal()
  byId('dialog-title').focus({preventScroll:true})
  modal.scrollTop=0
}
function closeDialog() {
  if (modal.open) {
    modal.close()
    const opener=findKey(lastLauncher)
    if (opener) opener.focus({preventScroll:true})
    modal.innerHTML=''
    dialogRule=null
  }
}
modal.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
modal.addEventListener('click',e=>{
  if (e.target!==modal) return
  const box=modal.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) closeDialog()
})

function firstCell(rule, b) {
  const example=auditRule(rule).misses[0] || b
  return BEAM_IDS.get(example.join('')) ?? 0
}
function showMap(rule) {
  dialogRule=rule
  cell=firstCell(rule,sandbox.beam)
  show(RULES[rule].short,ruleMap(rule,cell,'dialog-map'),{
    className:'map-modal',footer:nextButton('Open this setup','use-cell')
  })
}
function inspect(index, focus=true) {
  const root=modal.open?modal:main
  const map=root.querySelector('.map'), rule=modal.open ? dialogRule : lesson.patch
  if (!map || !RULE_IDS.includes(rule) || !Number.isInteger(index)) return
  cell=(index+625)%625
  const prev=window.scrollY, dialogTop=modal.scrollTop
  map.outerHTML=ruleMap(rule,cell,modal.open?'dialog-map':'audit',modal.open?null:lesson.rule)
  const newMap=root.querySelector('.matrix')
  if (focus) newMap.focus({preventScroll:true})
  if (modal.open) modal.scrollTop=dialogTop
  if (window.scrollY!==prev) window.scrollTo(0,prev)
  say(newMap.getAttribute('aria-valuetext'))
}
function openTab(value) {
  if (!['lesson','sandbox','teacher','check'].includes(value)) return
  closeDialog()
  tab=value
  if (tab==='lesson' && lesson.stage==='teach' && lesson.revealed) cell=firstCell(lesson.patch, lesson.beam)
  render('top')
}
function editBeam(next) {
  if (!next.every(k=>VALUES.includes(k))) return
  let speech=describe(next)
  if (tab==='check') {
    fresh=checkStep(fresh,'edit',next)
  } else if (tab==='sandbox') {
    sandbox={...sandbox,beam:[...next],pick:null,quiz:false}
    speech+=' Pip predicts '+WAY_LABEL[RULES[sandbox.rule].predict(next)]+'.'
  } else if (tab==='lesson' && lesson.stage==='build') {
    lesson=lessonStep(lesson,'edit',next)
    speech+=' Pip predicts '+WAY_LABEL[RULES[lesson.rule].predict(lesson.beam)]+'.'
  } else return
  render('keep')
  say(speech)
}

async function copy(text) {
  const field=byId('share-field')
  try {
    await navigator.clipboard.writeText(text)
    byId('share-status').textContent='Copied.'
  } catch {
    field.select()
    byId('share-status').textContent='Text selected. Use your device’s Copy command.'
  }
}
function shareBeam() {
  const local=location.protocol==='file:'
  const shareHash=encodeSetup(sandbox.beam)
  show('Share a challenge',`<p>${local?'This copy runs offline. Send the app file with this four-digit setup code. Your partner can enter the code in Sandbox.':'This link opens the setup as a prediction challenge. It includes only the four numbers, with no answers or activity history.'}</p>
    <label for="share-field">${local?'Setup code':'Challenge link'}</label>
    <div class="input-row"><input id="share-field" readonly><button class="button primary" data-act="copy">Copy</button></div><p id="share-status" role="status"></p>
    <label for="join-field">Open a setup code</label>
    <div class="input-row"><input id="join-field" maxlength="4" inputmode="numeric" placeholder="Example 4123">
      <button class="button ghost" data-act="join-code">Open</button></div><p id="join-status" role="status"></p>`)
  byId('share-field').value=local ? sandbox.beam.join('') : location.origin+location.pathname+shareHash
}
function openCode() {
  const b=decodeSetup('#beam-'+byId('join-field').value.trim())
  if (!b) {byId('join-status').textContent='Use four digits, each from 1 to 5.';return}
  sandbox={...sandbox,beam:b,pick:null,quiz:true,math:false}
  openTab('sandbox')
}
function saveReceipt(record, file) {
  const data=JSON.stringify(record,null,2)+'\n'
  const href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=href
  link.download=file
  link.click()
  setTimeout(()=>URL.revokeObjectURL(href),30000)
  toast('Results prepared as a JSON file.')
}

function advance(action, value) {
  const prev=lesson
  const next=lessonStep(lesson,action,action==='place'?Number(value):value)
  if (next===prev) return
  lesson=next
  const change=prev.stage!==lesson.stage
  const justTipped=action==='choose'
  if (action==='test') cell=firstCell(lesson.patch,lesson.beam)
  const mode=change || action==='next' || action==='retry' || action==='test' ? 'top' :
    (!prev.revealed && lesson.revealed ? 'next' : 'keep')
  render(mode,justTipped)
  if (action==='place') say('Counterweight at '+lesson.place+' metres.')
  if (action==='hint') say(main.querySelector('.hint p')?.innerText||'Hint closed.')
  if (action==='test') say(lesson.patches.at(-1).passed+' of 625 matched.')
}

document.addEventListener('click',event=>{
  const hook=event.target.closest('[data-hook]')
  if (hook && tab==='lesson') { advance('place',hook.dataset.hook);return }
  const square=event.target.closest('[data-cell]')
  if (square) { inspect(+square.dataset.cell);return }
  const button=event.target.closest('button[data-act]')
  if (!button || button.disabled || button.getAttribute('aria-disabled')==='true') return
  const { act, value }=button.dataset
  switch (act) {
    case 'tab':openTab(value);return
    case 'dismiss':closeDialog();return
    case 'guide':show('How to play',guideContent(),{footer:nextButton('Got it','dismiss')});return
    case 'read-beam':show('Read the beam',beamGuide(),{footer:nextButton('Got it','dismiss')});return
    case 'evidence':
      lesson=lessonStep(lesson,'evidence')
      show('Which rules fit?',matchTable(lesson));return
    case 'review':show('Prediction '+(+value+1),review(lesson,+value),{footer:smallButton('All picks','log','evidence')});return
    case 'rubric':show('Scoring guide',rubric());return
    case 'worksheet':show('Print activity',worksheet(),{className:'worksheet-dialog',footer:smallButton('Print activity','print','print')});return
    case 'print':window.print();return
    case 'export':saveReceipt(receipt(lesson),'proof-by-tilt-results.json');return
    case 'export-check':saveReceipt(checkResult(fresh),'fresh-check-'+fresh.form+'.json');return
    case 'fresh-menu':show('Run an independent check',checkMenu());return
    case 'start-check':fresh=formStart(value);openTab('check');return
    case 'leave-check':show('Close this check?','<p>This clears the independent check on this device. A file you already saved stays on your device.</p>',{
      footer:smallButton('Go back','prev','dismiss')+nextButton('Close check','end-check')});return
    case 'end-check':fresh=formStart('A');openTab('teacher');return
    case 'commit-prediction':
    case 'commit-build':
    case 'finish-check':
      fresh=checkStep(fresh,act,act==='finish-check'?byId('why').value:value)
      render('top');return
    case 'restart':show('Start a new lesson?', '<p>This clears the current predictions and lab notes in this tab. Any results already saved to your device will stay there.</p>',{
      footer: smallButton('Keep working','prev','dismiss')+nextButton('Restart','confirm-restart')});return
    case 'confirm-restart':
      lesson=newLesson(lesson.stage==='done'?(lesson.index+1)%LIFTS.length:lesson.index)
      openTab('lesson');return
    case 'take-proof':
      sandbox={beam:[...lesson.beam],math:true,pick:null,quiz:false,rule:lesson.rule}
      openTab('sandbox');return
    case 'adjust':{
      const [index,delta]=value.split(':').map(Number)
      const beam=[...(tab==='check'?fresh.beam:tab==='lesson'?lesson.beam:sandbox.beam)]
      beam[index]+=delta
      editBeam(beam);return
    }
    case 'shuffle':{
      let i=Math.floor(Math.random()*624)
      if (i>=BEAM_IDS.get(sandbox.beam.join(''))) i++
      editBeam(BEAMS[i]);return
    }
    case 'mirror':editBeam(reversed(sandbox.beam));return
    case 'sandbox-rule':sandbox.rule=value;render();say(RULES[value].says);return
    case 'sandbox-pick':sandbox.pick=value;sandbox.quiz=false;render('next',true);return
    case 'sandbox-open':sandbox.pick=null;sandbox.quiz=false;render('top');return
    case 'sandbox-math':sandbox.math=!sandbox.math;render();return
    case 'share':shareBeam();return
    case 'copy':copy(byId('share-field').value);return
    case 'join-code':openCode();return
    case 'cohort':cohort=value;render();say(main.querySelector('.chart-result').textContent);return
    case 'map-open':showMap(sandbox.rule);return
    case 'inspect-add':showMap('add');return
    case 'use-cell':
      sandbox={beam:[...BEAMS[cell]],rule:dialogRule,math:true,quiz:false,pick:null}
      openTab('sandbox');return
    case 'next-cell':{
      const rule=dialogRule||(lesson.patch==='turn'?lesson.rule:lesson.patch)
      const misses=auditRule(rule).misses.map(b=>BEAM_IDS.get(b.join('')))
      inspect(misses.length?misses.find(n=>n>cell)??misses[0]:cell+1,false)
      ;(modal.open?modal:main).querySelector('[data-act="next-cell"]').focus({preventScroll:true})
      return
    }
    default: if (tab==='lesson') advance(act,value)
  }
})

main.addEventListener('pointerdown',e=>{
  const target=e.target.closest('[data-stack]')
  if (!target || !e.isPrimary || e.button!==0) return
  const svg=target.ownerSVGElement
  const matrix=svg.getScreenCTM()
  if (!matrix) return
  drag={ index:+target.dataset.stack, pointer:e.pointerId, matrix:matrix.inverse() }
  main.setPointerCapture(e.pointerId)
  e.preventDefault()
})
main.addEventListener('pointermove',e=>{
  if (!drag || e.pointerId!==drag.pointer) return
  const {x}=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.matrix)
  const b=[...(tab==='check'?fresh.beam:tab==='sandbox'?sandbox.beam:lesson.beam)]
  const distance=Math.round((x-CENTER)*(drag.index===1?-1:1)/GAP)
  const n=Math.min(5,Math.max(1,distance))
  if (n===b[drag.index]) return
  b[drag.index]=n
  editBeam(b)
})
for (const name of ['pointerup','pointercancel','lostpointercapture']) {
  main.addEventListener(name,e=>{if (e.pointerId===drag?.pointer) drag=null})
}

document.addEventListener('keydown',e=>{
  if (e.metaKey||e.altKey||e.ctrlKey||e.repeat) return
  if (e.key==='Enter' && e.target.id==='join-field') {openCode();return}
  if (e.target.closest('input,textarea,select')) return
  if (e.target.closest('[data-matrix]')) {
    const offset=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-25,ArrowDown:25,Home:-cell,End:624-cell})[e.key]
    if (typeof offset==='number') {e.preventDefault();inspect(Math.max(0,Math.min(624,cell+offset)))}
    return
  }
  if (modal.open || !['1','2','3'].includes(e.key)) return
  const choice=main.querySelectorAll('.choice')[Number(e.key)-1]
  if (choice) {e.preventDefault();choice.click()}
})

window.addEventListener('hashchange',()=>{
  if (location.hash==='#teachers') {openTab('teacher');return}
  if (location.hash==='#lesson' || !location.hash) {openTab('lesson');return}
  const form=checkForm(location.hash)
  if (form) {fresh=formStart(form);openTab('check');return}
  const beam=decodeSetup(location.hash)
  if (beam) {sandbox={...sandbox,beam,pick:null,quiz:true,math:false};openTab('sandbox')}
})
render('init')
