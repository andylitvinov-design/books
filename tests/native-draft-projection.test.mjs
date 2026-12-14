import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'
import * as React from 'react'
import * as jsx from 'react/jsx-runtime'
import {renderToStaticMarkup} from 'react-dom/server'
import * as protocol from '../lib/coaching/native-rehearsal-protocol.mjs'
import * as review from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import * as relaxation from '../lib/coaching/express-relax-completion.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {expressRelaxCatalogIds} from '../lib/coaching/express-relax-catalog.mjs'
import * as voiceChoice from '../lib/coaching/native-resume-voice-choice.mjs'
import * as continuity from '../lib/coaching/native-session-continuity.mjs'
import * as journal from '../lib/app/daybook-journal-contract.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {nativeDraftPresentation,recheckNativeDraftHistory} from '../lib/coaching/native-draft-journal.mjs'

const id='00000000-0000-4000-8000-000000000001'
const partId='00000000-0000-4000-8000-000000000002'
const spec={program:'clarity',courseSessionId:'clarity_day_1',locale:'en',version:'draft-projection-test-v1',resumeCoachId:'mira',stages:[{id:'situation',label:'Situation'}],
 fields:[{id:'goal',label:'Goal',question:'What general outcome could be useful?',kind:'text',stage:'situation'}]}
const snapshot=actual=>protocol.createNativeRehearsalCapture(id,actual).snapshot()
function history(events,actual=spec){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:actual.program,courseSessionId:actual.courseSessionId,
  coachId:actual.coachId??actual.resumeCoachId,locale:actual.locale,version:actual.version,releaseId:actual.releaseId??null,chunkIndex:0,
  events:events.map((event,index)=>({sequence:index+1,atMs:1000+index,...event}))})
 return [{id:partId,revision:1,kind:'note',goalId:null,locale:actual.locale,timezone:'UTC',localDay:'2026-12-09',tags:['native-draft-v1',id],nativeDraft:meta,text:renderNativeDraft(meta)}]
}

// Render the actual production JSX with React. Only CSS and first-party
// network factories are substituted; no persistence or provider is invoked.
const source=readFileSync(new URL('../components/native-rehearsal-protocol.jsx',import.meta.url),'utf8')
const compiled=ts.transpileModule(source,{fileName:'native-rehearsal-protocol.jsx',reportDiagnostics:true,
 compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
assert.deepEqual(compiled.diagnostics,[])
const exports={}
const noNetwork=()=>{throw Error('render must not start persistence or provider work')}
const dependencies={react:React,'react/jsx-runtime':jsx,
 '@/lib/app/client-fetch':{appFetch:noNetwork},
 '@/lib/coaching/native-journal-outbox.mjs':{createNativeJournalSaver:noNetwork},
 '@/lib/app/daybook-journal-contract.mjs':journal,
 '@/lib/coaching/native-rehearsal-reviewed-save.mjs':review,
 '@/lib/coaching/express-relax-completion.mjs':relaxation,
 '@/lib/coaching/native-resume-voice-choice.mjs':voiceChoice,
 '@/lib/coaching/native-rehearsal-protocol.mjs':protocol,
 '@/lib/coaching/native-session-continuity.mjs':continuity,
 './native-rehearsal-protocol.module.css':{__esModule:true,default:{}}}
runInNewContext(compiled.outputText,{exports,require:name=>{assert.ok(Object.hasOwn(dependencies,name),name);return dependencies[name]}},{timeout:2000})
const render=(actual,shot,{full=true,...props}={})=>renderToStaticMarkup(React.createElement(full?exports.default:exports.NativeDraftProtocolHistory,
 {spec:actual,snapshot:shot,accountId:'synthetic-draft-owner',running:true,...props}))

test('unbound and uncertain original replies remain visible without creating clean answers',()=>{
 const raw=history([{coach:'Please describe a completely unrelated fictional scene.'},{client:'An unmatched original reply'},
  {coach:spec.fields[0].question},{client:'An uncertain original reply',inputFinal:true},{inputRejected:true}])
 const original=structuredClone(raw),checked=recheckNativeDraftHistory(id,spec,raw)
 assert.deepEqual(checked.rows,[])
 const shown=nativeDraftPresentation(snapshot(spec),checked)
 assert.deepEqual(shown.rows,[])
 assert.equal(shown.draftAttempts.length,2)
 assert.equal(shown.draftAttempts[0].fieldId,null)
 assert.equal(shown.draftAttempts[1].state,'recognition_uncertain')
 const html=render(spec,shown)
 assert.match(html,/<section[^>]*data-native-draft-protocol="true"/)
 assert.doesNotMatch(html,/<details|<summary/,'the host owns the single protocol accordion')
 assert.match(html,/An unmatched original reply/)
 assert.match(html,/An uncertain original reply/)
 assert.match(html,/Topic needs clarification/)
 assert.match(html,/Recognition not verified/)
 assert.match(html,/data-native-field-status="pending"/)
 assert.doesNotMatch(html,/data-native-field-status="(?:saved|reviewed|candidate)"/)
 assert.doesNotMatch(html,/data-native-confirm-all/)
 assert.deepEqual(raw,original)
})

test('later corrections retain every raw version while the current candidate and saved value stay distinct',()=>{
 const raw=history([{coach:spec.fields[0].question},{client:'An earlier outcome'},
  {coach:spec.fields[0].question},{client:'A revised outcome'}])
 const checked=recheckNativeDraftHistory(id,spec,raw),shown=nativeDraftPresentation(snapshot(spec),checked)
 assert.deepEqual(shown.rows.map(row=>row.value),['A revised outcome'])
 assert.deepEqual(shown.draftAttempts.map(attempt=>attempt.text),['An earlier outcome','A revised outcome'])
 const saved=[{fieldId:'goal',label:'Goal',status:'candidate',value:'A previously approved outcome'}]
 const presented=review.nativeReviewedPresentation(shown,saved)
 assert.deepEqual(presented.rows.map(row=>row.value),['A revised outcome'])
 assert.deepEqual(presented.draftAttempts,shown.draftAttempts)
 assert.deepEqual(saved.map(row=>row.value),['A previously approved outcome'])
 const html=render(spec,presented)
 assert.ok(html.indexOf('An earlier outcome')<html.indexOf('A revised outcome'))
 assert.equal((html.match(/data-native-draft-answer=/g)||[]).length,2)
 assert.match(html,/data-native-field-status="candidate"/)
 assert.doesNotMatch(html,/data-native-field-status="(?:saved|reviewed)"/)
})

test('a later known wording variant replaces the exact draft while preserving every original answer and approval',()=>{
 for(const [locale,question,first,later] of [
  ['ru','Какую часть этой темы можно рассмотреть подробнее?','Пример обычного распорядка','Обычное распределение времени'],
  ['en','What part of this topic could we explore in more detail?','An ordinary routine example','Everyday time management']]){
  const actual=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const field=actual.fields.find(item=>item.id==='situation')
  const checked=recheckNativeDraftHistory(id,actual,history([{coach:field.question},{client:first},{coach:question},{client:later}],actual))
  const shown=nativeDraftPresentation(snapshot(actual),checked)
  assert.deepEqual(shown.rows.map(row=>row.value),[later],'the current answer follows transcript order, not question wording priority')
  assert.equal(checked.fieldEvidence[field.id].binding,'wording_variant')
  assert.equal(checked.fieldEvidence[field.id].sequence,4)
  assert.deepEqual(shown.draftAttempts.map(attempt=>attempt.text),[first,later])
  const approved=[{fieldId:field.id,label:field.label,status:'candidate',value:first}]
  const presented=review.nativeReviewedPresentation(shown,approved)
  assert.deepEqual(presented.rows.map(row=>row.value),[later])
  assert.deepEqual(approved.map(row=>row.value),[first],'displaying a correction cannot rewrite a prior approval')
  const html=render(actual,presented)
  assert.ok(html.includes(first));assert.ok(html.includes(later))
  assert.equal((html.match(/data-native-draft-answer=/g)||[]).length,2)
  assert.doesNotMatch(html,/data-native-field-status="(?:saved|reviewed)"/)
 }
})

test('draft projection cannot alter a clean journal or grant approval and it copies source attempts',()=>{
 const checked=recheckNativeDraftHistory(id,spec,history([{client:'Raw reply without a question'}]))
 const base={...snapshot(spec),resumeCursor:'intro'},shown=nativeDraftPresentation(base,checked)
 const context={timezone:'UTC',localDay:'2026-12-09'}
 assert.deepEqual(protocol.nativeRehearsalJournalDraft(shown,context),protocol.nativeRehearsalJournalDraft(base,context))
 assert.notEqual(shown.draftAttempts,checked.attempts)
 assert.notEqual(shown.draftAttempts[0],checked.attempts[0])
 shown.draftAttempts[0].text='Presentation only'
 assert.equal(checked.attempts[0].text,'Raw reply without a question')
 const controller=review.createNativeReviewedAutosave({sessionId:id,accountId:'synthetic-draft-owner',spec,
  ...context,save:noNetwork,schedule:()=>0,cancel:()=>{}})
 assert.equal(controller.approveMany(shown,[{fieldId:'goal',status:'candidate',value:'Presentation only'}]),false)
 assert.deepEqual(controller.status().reviewed,[])
 controller.close()
})

test('live history renders in the existing compact Relax protocol as well as the generic protocol',()=>{
 for(const locale of ['ru','en']){
  const actual=protocol.nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,compactExpress:true,personaId:'mira'})
  const text=locale==='ru'?'Ответ пока без определённого вопроса':'A reply without an identified question'
  const checked=recheckNativeDraftHistory(id,actual,history([{client:text}],actual))
  const html=render(actual,nativeDraftPresentation(snapshot(actual),checked))
  assert.match(html,/data-native-draft-protocol/)
  assert.ok(html.includes(text))
  assert.match(html,/data-native-field-status="pending"/)
  assert.doesNotMatch(html,/data-native-field-status="(?:saved|reviewed|candidate)"/)
 }
})

test('all history labels are localized and literal markup is escaped by real React rendering',()=>{
 const text='<script>alert("raw")</script> & <img src=x onerror=alert(1)>\nSecond line'
 for(const [locale,title,unassigned] of [
  ['ru','Черновой протокол · история ответов','Тема требует уточнения'],
  ['en','Draft protocol · answer history','Topic needs clarification'],
  ['es','Protocolo borrador · historial de respuestas','Tema por aclarar']]){
  const actual={...spec,locale},shown={draftAttempts:[{fieldId:null,sequence:2,text,state:'unresolved',settled:false}]}
  const html=render(actual,shown,{full:false})
  assert.ok(html.includes(title));assert.ok(html.includes(unassigned))
  assert.match(html,/&lt;script&gt;alert\(&quot;raw&quot;\)&lt;\/script&gt;/)
  assert.doesNotMatch(html,/<(?:script|img)\b/)
  assert.match(html,/white-space:pre-wrap;overflow-wrap:anywhere/)
  assert.ok(html.includes('\nSecond line'))
  assert.doesNotMatch(html,/<button|<input|data-native-save-check/)
 }
})

test('an absent history stays absent and a fresh empty review cannot show an older attempt',()=>{
 const base=snapshot(spec)
 assert.equal(render(spec,base,{full:false}),'')
 const previous=nativeDraftPresentation(base,{events:1,rows:[],attempts:[{fieldId:null,sequence:1,text:'Previous',state:'unresolved',settled:true}]})
 assert.equal(nativeDraftPresentation(previous,null).draftAttempts[0].text,'Previous')
 const cleared=nativeDraftPresentation(previous,{events:0,rows:[],attempts:[]})
 assert.deepEqual(cleared.draftAttempts,[])
 assert.equal(render(spec,cleared,{full:false}),'')
})

test('a fresh full replay updates rows and history together while a stale replay changes neither',()=>{
 const first=[{coach:spec.fields[0].question},{client:'An earlier outcome'}]
 const corrected=[...first,{coach:spec.fields[0].question},{client:'A revised outcome',inputFinal:true},{client:'A revised outcome'}]
 const oldReview=recheckNativeDraftHistory(id,spec,history(first))
 const currentReview=recheckNativeDraftHistory(id,spec,history(corrected))
 const previous=nativeDraftPresentation(snapshot(spec),oldReview)
 const current=nativeDraftPresentation(previous,currentReview,{eventCount:corrected.length})
 assert.deepEqual(current.rows.map(row=>row.value),['A revised outcome'])
 assert.deepEqual(current.draftAttempts.map(attempt=>attempt.text),['An earlier outcome','A revised outcome'])
 assert.notEqual(current.draftAttempts,currentReview.attempts)
 assert.notEqual(current.draftAttempts[1],currentReview.attempts[1])
 assert.equal(nativeDraftPresentation(current,oldReview,{eventCount:corrected.length}),current)
 assert.equal(nativeDraftPresentation(current,{...oldReview,rows:[],invalidatedFieldIds:['goal']},{eventCount:corrected.length}),current,
  'late invalidation cannot erase a newer candidate or its original history')
 assert.equal(nativeDraftPresentation(current,{rows:[],attempts:[]},{eventCount:corrected.length}),current,
  'a synthetic full replay without its event count cannot claim freshness')
 const rejectedEvents=[...corrected,{inputRejected:true}]
 const rejectedReview=recheckNativeDraftHistory(id,spec,history(rejectedEvents))
 const rejected=nativeDraftPresentation(current,rejectedReview,{eventCount:rejectedEvents.length})
 assert.deepEqual(rejected.rows,[])
 assert.deepEqual(rejected.invalidatedFieldIds,['goal'])
 assert.deepEqual(rejected.draftAttempts.map(attempt=>attempt.text),['An earlier outcome','A revised outcome'])
 assert.equal(rejected.draftAttempts[1].state,'recognition_uncertain')
 assert.deepEqual(previous.draftAttempts.map(attempt=>attempt.text),['An earlier outcome'])
 assert.deepEqual(current.rows.map(row=>row.value),['A revised outcome'])
})

test('an attempts-only closed review preserves canonical rows and renders unbound and uncertain history',()=>{
 for(const locale of ['ru','en']){
  const actual=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const rows=protocol.nativeRequiredProtocolFields(actual).map(field=>({fieldId:field.id,label:field.label,status:'skipped',value:''}))
  const entry={...protocol.nativeRehearsalJournalDraft({...snapshot(actual),rows,resumeCursor:'complete'},
   {timezone:'UTC',localDay:'2026-12-09'}),revision:3}
  const original=structuredClone(entry),checkpoint=review.readNativeCheckpoint(entry,actual)
  assert.ok(checkpoint)
  assert.equal(review.nativeCheckpointClosed(entry,actual),true)
  const closed={kind:'closed',reviewOnly:true,remaining:0,entry,cursor:checkpoint.cursor,elapsed:checkpoint.elapsed}
  const raw=history([{client:'An unbound original reply'},
   {coach:actual.fields[0].question},{client:'An uncertain later reply',inputFinal:true},{inputRejected:true}],actual)
  const result=review.nativeClosedDraftReview(closed,actual,raw)
  assert.equal(result.reviewOnly,true)
  assert.equal(result.remaining,0)
  assert.equal(result.unresolvedRaw,true)
  assert.deepEqual(result.changedRows,[])
  assert.deepEqual(result.snapshot.rows,checkpoint.rows,'history alone cannot alter independently reviewed closed rows')
  assert.deepEqual(result.snapshot.draftAttempts.map(attempt=>attempt.text),['An unbound original reply','An uncertain later reply'])
  assert.equal(result.snapshot.draftAttempts[0].fieldId,null)
  assert.equal(result.snapshot.draftAttempts[1].state,'recognition_uncertain')
  assert.notEqual(result.snapshot.draftAttempts,result.recheck.attempts)
  assert.notEqual(result.snapshot.draftAttempts[0],result.recheck.attempts[0])
  const html=render(actual,result.snapshot,{full:false})
  assert.match(html,/An unbound original reply/)
  assert.match(html,/An uncertain later reply/)
  assert.doesNotMatch(html,/<button|<input|data-native-save-check/)
  assert.deepEqual(entry,original)
 }
})

test('reviewed and draft protocols are separate accessible tab panels, with draft initially selected',()=>{
 for(const locale of ['ru','en']){
  const actual=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_1',locale,{personaId:'mira'})
  const original=locale==='ru'?'Неопределённая исходная реплика':'An unbound original reply'
  const shot=nativeDraftPresentation(snapshot(actual),recheckNativeDraftHistory(id,actual,history([{client:original}],actual)))
  const html=render(actual,shot)
  assert.match(html,/<button[^>]*role="tab"[^>]*aria-selected="true"[^>]*data-native-protocol-tab="draft"/)
  assert.match(html,/<button[^>]*role="tab"[^>]*aria-selected="false"[^>]*data-native-protocol-tab="final"/)
  assert.match(html,/<div[^>]*role="tabpanel"[^>]*hidden=""[^>]*data-native-protocol-tab-panel="final"/)
  const activeDraft=html.match(/<div[^>]*role="tabpanel"[^>]*data-native-protocol-tab-panel="draft"[^>]*>/)?.[0]
  assert.ok(activeDraft);assert.doesNotMatch(activeDraft,/\bhidden=/)
  const draftIndex=html.indexOf('data-native-protocol-tab-panel="draft"'),finalIndex=html.indexOf('data-native-protocol-tab-panel="final"')
  assert.ok(html.indexOf(original)>draftIndex&&html.indexOf(original)<finalIndex)
  assert.ok(html.indexOf('data-native-protocol-field=')>finalIndex)
  assert.match(render(actual,snapshot(actual)),/data-native-protocol-tab="draft"/,'draft tab remains available before first answer')
 }
})

test('a previous session snapshot cannot render its history under another protocol',()=>{
 const actual=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'})
 const other=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_3','en',{personaId:'mira'})
 const shot=nativeDraftPresentation(snapshot(actual),recheckNativeDraftHistory(id,actual,history([{client:'Earlier unrelated sample reply'}],actual)))
 assert.match(render(actual,shot),/Earlier unrelated sample reply/)
 const html=render(other,shot)
 assert.doesNotMatch(html,/Earlier unrelated sample reply/)
 assert.match(html,/data-native-protocol-tab="final"/)
 assert.match(html,/data-native-field-status="pending"/)
})


test('all three protocol tabs stay available during recovery; old answers cannot fill the current panels',()=>{
 const actual=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_1','ru',{personaId:'mira'})
 const old='Synthetic previous protocol value',live='Synthetic current draft value'
 const preview={fields:[{id:actual.fields[0].id,label:actual.fields[0].label}],rows:[{fieldId:actual.fields[0].id,status:'candidate',value:old}],elapsed:419,remaining:781}
 const shot=nativeDraftPresentation(snapshot(actual),recheckNativeDraftHistory(id,actual,history([{client:live}],actual)))
 const pending=render(actual,shot,{previousProtocol:preview,awaitingChoice:true})
 for(const tab of ['final','draft','previous'])assert.match(pending,new RegExp('data-native-protocol-tab="'+tab+'"'))
 assert.doesNotMatch(pending,new RegExp(live))
 assert.doesNotMatch(pending,/data-native-protocol-field=/)
 assert.ok(pending.indexOf(old)>pending.indexOf('data-native-protocol-tab-panel="previous"'))
 assert.match(pending,/6:59/)
 assert.match(pending,/13:01/)
 const active=render(actual,shot,{previousProtocol:preview})
 assert.ok(active.indexOf(live)>active.indexOf('data-native-protocol-tab-panel="draft"'))
 assert.ok(active.indexOf(live)<active.indexOf('data-native-protocol-tab-panel="final"'))
 assert.ok(active.indexOf(old)>active.indexOf('data-native-protocol-tab-panel="previous"'))
 assert.equal(active.split(old).length,2)
 assert.match(render(actual,snapshot(actual)),/Нет загруженного предыдущего протокола/)
})

test('native call keeps the shared three-tab component present instead of replacing it during recovery',()=>{
 const host=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(host,/previousProtocol=\{previousPreview\} awaitingChoice=\{Boolean\(choice\)\}/)
 assert.doesNotMatch(host,/recoveryPreview\?<section data-native-recovery-protocol-preview/)
 assert.match(host,/previousProtocol\?\.accountId===accountId&&previousProtocol\.personaId===personaId&&previousProtocol\.locale===locale&&previousProtocol\.program===program&&previousProtocol\.courseSessionId===topic/)
})


test('archive slots retain original versions and raw details in their own localized tabs',()=>{
 const actual=protocol.nativeRehearsalProtocolSpec('clarity','clarity_day_1','en',{personaId:'mira'})
 const shot=nativeDraftPresentation(snapshot(actual),recheckNativeDraftHistory(id,actual,history([{client:'Archive original reply'}],actual)))
 const html=renderToStaticMarkup(React.createElement(exports.NativeProtocolTabs,{spec:actual,snapshot:shot,tabLocale:'es',
  previousContent:React.createElement('p',null,'Immutable baseline value'),
  draftExtra:React.createElement('p',null,'Unconfirmed archive candidate')},React.createElement('p',null,'Saved reviewed value')))
 const draft=html.indexOf('data-native-protocol-tab-panel="draft"'),final=html.indexOf('data-native-protocol-tab-panel="final"'),previous=html.indexOf('data-native-protocol-tab-panel="previous"')
 assert.ok(draft>=0&&draft<final&&final<previous)
 assert.ok(html.indexOf('Archive original reply')>draft&&html.indexOf('Archive original reply')<final)
 assert.ok(html.indexOf('Unconfirmed archive candidate')>draft&&html.indexOf('Unconfirmed archive candidate')<final)
 assert.ok(html.indexOf('Saved reviewed value')>final&&html.indexOf('Saved reviewed value')<previous)
 assert.ok(html.indexOf('Immutable baseline value')>previous)
 assert.match(html,/>Borrador<\/button>/);assert.match(html,/>Revisado<\/button>/);assert.match(html,/>Anterior<\/button>/)
})

test('every guided portrait including Caesar renders the same empty ten-field lesson before voice admission',()=>{
 for(const locale of ['ru','en']){
  const ids=expressRelaxCatalogIds(locale)
  assert.ok(ids.includes('caesar'))
  for(const coach of ids){
   const actual=protocol.nativeAttunedRelaxReviewSpec(coach,locale,FRESH_EXPRESS_SCENARIO_RELEASE)
   const html=render(actual,null,{running:false})
   assert.ok(html.includes('data-express-protocol-session="express_relax_'+coach+'"'))
   assert.ok(html.includes('data-express-protocol-version="'+actual.version+'"'))
   assert.ok(html.includes(locale==='ru'?'Протокол занятия':'Session protocol'))
   assert.ok(html.includes(locale==='ru'?'Зафиксировано: 0/10':'Captured: 0/10'))
   assert.deepEqual([...html.matchAll(/data-native-protocol-field="([^"]+)"/gu)].map(m=>m[1]),actual.fields.map(f=>f.id))
   assert.deepEqual([...html.matchAll(/data-native-protocol-stage="([^"]+)"/gu)].map(m=>m[1]),['contact','state','need','resource','baseline','integration'])
   assert.equal((html.match(/data-native-field-status="pending"/gu)||[]).length,10)
   assert.equal((html.match(/type="checkbox"/gu)||[]).length,20)
  }
 }
})

test('a raw-only attuned answer is visibly captured but never verified or saved',()=>{
 for(const locale of ['ru','en'])for(const coach of expressRelaxCatalogIds(locale)){
  const actual=protocol.nativeAttunedRelaxReviewSpec(coach,locale,FRESH_EXPRESS_SCENARIO_RELEASE);
  const field=actual.fields[0],reply=locale==='ru'?'Хорошо.':"I'm good.";
  const checked=recheckNativeDraftHistory(id,actual,history([{coach:field.question},{client:reply,inputFinal:true},{inputRejected:true}],actual));
  const shown=nativeDraftPresentation(protocol.nativeReviewCapture(id,actual).snapshot(),checked);
  const html=render(actual,shown);
  assert.equal(shown.rows.length,0);
  assert.match(html,/data-native-unverified-draft="2"/);
  assert.match(html,/data-native-capture-check="true"/);
  assert.doesNotMatch(html,/data-native-review-check="true"/);
  assert.doesNotMatch(html,/data-native-save-check="true"/);
  assert.doesNotMatch(html,/data-native-confirm-all/);
  assert.ok(html.includes(locale==='ru'?'Только в черновике':'Draft only'));
  assert.equal((html.match(/<h3>Current state<\/h3>|<h3>Самочувствие<\/h3>/gu)||[]).length,0);
 }
});
