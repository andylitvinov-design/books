import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const source = read('components/app/messenger-test-journey.jsx')
const styles = read('components/app/messenger-test-journey.module.css')
const chat = read('components/holistic-agent-chat.tsx')

test('Every eligible catalogue row has photo, real question count, description and action', () => {
  assert.match(source, /data-hh-test-card=/)
  assert.match(source, /<img src=\{testPortrait\(item, focus\)\}/)
  assert.match(source, /Number\.isFinite\(item\?\.questionCount\)/)
  assert.match(source, /<p className=\{css\.testDescription\}>\{description \|\| t\.genericDescription\}<\/p>/)
  assert.match(source, /className=\{css\.testAction\}/)
  assert.match(styles, /grid-template-columns:78px minmax\(0,1fr\)/)
  assert.match(styles, /\.testAction\{[^}]*min-height:44px/)
  assert.doesNotMatch(styles, /max-height:210px;overflow-y:auto/)
  for (const path of ['support-mock-portrait.webp','reiki-approved-sunrise-v3.webp','report-lighthouse-coast.webp','course-start-heron.webp'])
    assert.ok(source.includes(path),path)
})

test('Catalogue is immediately visible, with genuine kind facets, search and bounded pagination', () => {
  assert.match(source, /data-hh-test-kind-filters/)
  assert.match(source, /TEST_KINDS\.map\(kind => kind\.key\)/)
  assert.match(source, /testKindFor\(\{/)
  assert.match(source, /HOBBY_TEST_KEYS\.filter/)
  assert.match(source, /aria-pressed=\{testFilter===kind\}/)
  assert.match(source, /\{filtered\.slice\(0,visibleCount\)\.map/)
  assert.match(source, /const \[visibleCount, setVisibleCount\] = useState\(3\)/)
  assert.match(source, /setVisibleCount\(count=>count\+4\)/)
  assert.match(source, /data-hh-test-catalog/)
  assert.match(source, /input type="search"/)
  assert.match(source, /setTestFilter\('all'\);setSearch\(''\)/)
  assert.doesNotMatch(source, /setExpanded\(|!expanded|aria-expanded=\{expanded\}/)
  assert.match(source, /href=\{'\/' \+ locale \+ '\/tests'\}/)
  for (const word of ['Анкеты','Типологии','Check-ins','Cuestionarios','Pro'])
    assert.ok(source.includes(word),word)
})

test('Topic selection reduces only the rendered transcript to the latest two turns', () => {
  assert.match(chat, /const testReply=locale==="ru"/)
  assert.match(chat, /\{role:"assistant" as const,text:testReply\}/)
  assert.match(chat, /messages\.map\(\(m,index\)=>testChatOpen&&messengerView&&index<Math\.max\(0,messages\.length-2\)\?null:/)
  assert.match(chat, /data-hh-voice-turn=\{index\}/)
  assert.match(source, /ChatFullReportEntry/)
  assert.match(chat, /firstTurn=thread\.querySelector/)
  assert.match(chat, /thread\.scrollTop=target/)
  assert.match(chat, /followTail\.current=false/)
  assert.match(chat, /!testChatOpen&&<a className=\{styles\.testLink\}/)
  assert.match(chat, /onAdvance=\{\(\)=>\{followTail\.current=true/)
  assert.match(chat, /setTestChatOpen\(false\)/)
  // Keep canonical private history and protected completion, not a parallel chat.
  assert.match(chat, /usePrivateChatHistory/)
  assert.match(chat, /<MessengerTestJourney/)
})

test('Existing consent, source language, recovery, safety and scoring remain in the real flow', () => {
  for (const marker of [
    "guest/bootstrap", "guest/session", "guest/runs", "guest/runs/' + run.id + '/save",
    "guest/runs/' + run.id + '/submit", "guest/runs/' + run.id + '/discard",
    "hasTraumaAdministration(definition)", "safetySignal(definition, run.answers || {})",
    "checked={adult}", "disabled={!adult || busy}", "definition.instrumentLocale !== locale",
    "definition.instructions", "incomingTurn", 'role="progressbar"',
  ]) assert.ok(source.includes(marker),marker)
  for (const localized of ['Незавершённый тест','Your unfinished test','Test pendiente',
    'Пройти тест','Take test','Hacer test','Вся библиотека','Full library','Biblioteca completa'])
    assert.ok(source.includes(localized),localized)
})


test('Full catalogue stays scrollable rather than nesting a clipped panel',()=>{
  assert.match(styles,/\.tests\{max-height:none;overflow:visible\}/)
  assert.match(source,/item\.startable === true && item\.rightsStatus === 'cleared' && item\.guestEligible === true/)
  assert.match(source,/restorableEntry\?\.item\.key === entry\.item\.key/)
})

function resumeFixture(status){
 const code=source.slice(source.indexOf('  async function resumeSaved()'),source.indexOf('  async function discardDraft()'))
 const calls=[]
 const def={id:'def-1'}
 const restorable={id:'run-1',definitionId:'def-1'}
 const set=name=>value=>calls.push([name,value])
 const args={restorable,busy:false,request:async()=>({...restorable,status,definitionKey:'fixture'}),
  ALL_TESTS:[{item:{key:'fixture'},definitions:[def]}],hasTraumaAdministration:()=>false,
  setBusy:set('busy'),setError:set('error'),setRun:set('run'),setSelectedKey:set('key'),
  setResult:set('result'),setPaused:set('paused'),setCancelPending:set('cancel'),
  setPendingAnswer:set('answer'),setRestorable:set('restorable'),notify:()=>{},t:{sessionError:'refresh'}}
 const run=new Function(...Object.keys(args),code+';return resumeSaved;')(...Object.values(args))
 return {run,calls}
}
test('Saved card never resumes a run completed or discarded in another tab',async()=>{
 for(const status of ['completed','discarded','submitted']){
  const f=resumeFixture(status);await f.run()
  assert.ok(!f.calls.some(([name])=>name==='run'),status)
  assert.ok(f.calls.some(([name,value])=>name==='restorable'&&value===null),status)
 }
})
test('Authorized unfinished run still opens normally',async()=>{
 for(const status of ['draft','in_progress']){
  const f=resumeFixture(status);await f.run()
  assert.equal(f.calls.find(([name])=>name==='run')[1].status,status)
 }
})

function reconcileFixture({status='completed',networkFailure=false,wrongId=false}={}){
 const code=source.slice(source.indexOf('  async function reconcileSaveError('),source.indexOf('  async function retrySave()'))
 const calls=[]
 const set=name=>value=>calls.push([name,value])
 const operation={current:'prior-operation'},completion={current:'prior-completion'}
 const args={run:{id:'run-1'},request:async()=>{
   if(networkFailure)throw Error('NETWORK')
   return {id:wrongId?'other':'run-1',status,revision:2}
  },operation,completion,setError:set('error'),setRun:set('run'),setPendingAnswer:set('answer'),
  setSelectedKey:set('key'),setResult:set('result'),setRestorable:set('restorable'),
  setCancelPending:set('cancel'),setPaused:set('paused'),notify:()=>{},extra:{conflict:'refresh'},t:{error:'retry',sessionError:'unavailable'}}
 const run=new Function(...Object.keys(args),code+';return reconcileSaveError;')(...Object.values(args))
 return {run,calls,operation}
}
test('A second tab completing or discarding a test dismisses stale save-409 controls',async()=>{
 for(const status of ['completed','submitted','discarded']){
  const f=reconcileFixture({status});await f.run({status:409})
  assert.equal(f.calls.find(([name])=>name==='run')[1],null)
  assert.ok(f.calls.some(([name,value])=>name==='key'&&value===''))
  assert.equal(f.operation.current,null)
 }
})
test('Save-409 reconciliation keeps a resumable revision and does not mislabel network failures as terminal',async()=>{
 const f=reconcileFixture({status:'in_progress'});await f.run({status:409})
 assert.equal(f.calls.find(([name])=>name==='run')[1].revision,2)
 for(const options of [{networkFailure:true},{wrongId:true}]){
  const g=reconcileFixture(options);await g.run({status:409})
  assert.ok(!g.calls.some(([name])=>name==='run'||name==='key'))
  assert.equal(g.operation.current,'prior-operation')
 }
})
