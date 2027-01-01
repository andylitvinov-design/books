import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SEX_COACHING_TRACKS,SEX_COACHING_RESOURCE_OUTLINES} from '../lib/coaching/sex-coaching-curriculum.mjs'
import {coachingSchemeRequiresAdultConsent} from '../lib/coaching/coaching-topic-groups.js'
import {SEX_GUIDED_IDS,sexGuidedHref,sexGuidedSchemeKey,sexGuidedEntry} from '../lib/coaching/sex-coaching-guided-catalog.mjs'
import {sexGuidedRequested,sexGuidedChoiceAllowed,sexGuidedMayVisit,sexGuidedRecord,sexGuidedNext,sexGuidedPairedMeasures} from '../lib/coaching/sex-coaching-guided-flow.mjs'
test('every authored session and resource has one direct-only localized adult guest entry',()=>{
 const authored=SEX_COACHING_TRACKS.flatMap(t=>t.sessions.map(s=>s.id)).concat(SEX_COACHING_RESOURCE_OUTLINES.map(r=>r.id))
 assert.deepEqual(SEX_GUIDED_IDS,authored)
 assert.equal(new Set(authored).size,43)
 for(const id of authored){
  const key=sexGuidedSchemeKey(id),entry=sexGuidedEntry({start:key}),s=entry.scheme
  assert.equal(entry.catalog.schemes.length,1)
  assert.equal(s.scenarioId,id)
  assert.ok(coachingSchemeRequiresAdultConsent(s))
  assert.equal(new Set(s.questions.map(q=>q.id)).size,s.questions.length)
  assert.ok(s.questions.every(q=>q.required===false))
  for(const l of ['en','ru','es']){
   assert.equal(sexGuidedHref(l,id),'/'+l+'/coaching/sessions?start='+key)
   assert.ok(s.questions.every(q=>q.prompt[l]&&q.stageTitle[l]&&(!q.guidedPractice||q.guidedPractice[l])))
  }
 }
 assert.equal(sexGuidedEntry({start:'hh_sex_guided_unknown_v1'}),null)
 assert.equal(sexGuidedHref('xx',authored[0]),null)
 const key=sexGuidedSchemeKey(authored[0])
 for(const query of [{start:[key]},{start:key,coach:'mira'},{start:key,courseRunId:'x'},{start:key,question:'x'}]){
  assert.equal(sexGuidedRequested(query),true)
  assert.equal(sexGuidedEntry(query),null)
 }
 assert.equal(sexGuidedRequested({start:'tantric_intimacy_reflective_v1'}),false)
})
test('practice requires explicit permission and stale dependent answers are discarded',()=>{
 for(const id of SEX_GUIDED_IDS){
  const q=sexGuidedEntry({start:sexGuidedSchemeKey(id)}).scheme.questions
  const i=q.findIndex(x=>x.guidedKind==='consent'),p=q[i+1]
  assert.equal(p.requiresConsent,q[i].id)
  assert.equal(sexGuidedMayVisit(p,{}),false)
  assert.equal(sexGuidedRecord(q,i+1,{},'choice:comfortable'),null)
  for(const value of ['', 'choice:decline']){
   const a=sexGuidedRecord(q,i,{},value)
   assert.equal(sexGuidedNext(q,i,a),i+2)
   assert.equal(sexGuidedNext(q,i+2,a,-1),i)
  }
  const a=sexGuidedRecord(q,i,{},'choice:allow')
  assert.equal(sexGuidedNext(q,i,a),i+1)
  const b=sexGuidedRecord(q,i+1,a,'choice:comfortable')
  assert.equal(sexGuidedRecord(q,i,b,'choice:decline')[p.id],undefined)
  assert.equal(sexGuidedRecord(q,i,{},'arbitrary private text'),null)
 }
})
test('same-target comparisons are optional, keep zero, and never fill missing ratings',()=>{
 const q=sexGuidedEntry({start:sexGuidedSchemeKey('sex_express_01')}).scheme.questions
 const b=q.filter(x=>x.metric?.phase==='before'),a=q.filter(x=>x.metric?.phase==='after')
 assert.equal(b.length,8);assert.equal(a.length,8)
 assert.ok(b.every((x,i)=>x.metric.id===a[i].metric.id&&JSON.stringify(x.prompt)===JSON.stringify(a[i].prompt)))
 const p=sexGuidedPairedMeasures(q,{[b[0].id]:'choice:0',[a[0].id]:'choice:4',[b[1].id]:'choice:9',[a[1].id]:'choice:6',[b[2].id]:'choice:7',[b[3].id]:'choice:11',[a[3].id]:'choice:5'})
 assert.deepEqual(p.map(x=>[x.id,x.before,x.after,x.delta]),[[b[0].metric.id,0,4,4],[b[1].metric.id,9,6,-3]])
 assert.equal(sexGuidedChoiceAllowed(b[0],'choice:01'),false)
 assert.equal(sexGuidedChoiceAllowed(b[0],'choice:11'),false)
})
test('existing runner receives only the strict guest scope and does not mount the personal composer in it',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const page=read('app/[locale]/coaching/sessions/page.jsx'),ui=read('components/public-coaching-discovery.jsx'),card=read('components/my-coach-sex-coaching-card.jsx')
 assert.match(page,/if\(sexGuidedRequested\(query\)\)/)
 assert.match(page,/if\(!entry\)notFound\(\)/)
 assert.match(page,/guidedEntry=\{entry.scheme\}/)
 assert.match(ui,/guidedOnly\?null:getCoachPersona/)
 assert.match(ui,/const \[entryStep,setEntryStep\]=useState\('intro'\)/)
 assert.match(ui,/onClick=\{\(\)=>guidedOnly\?setEntryStep\('questions'\):setEntryStep\('topic'\)\}/)
 assert.match(ui,/entryStep==='questions'&&!guidedOnly&&<div className=\{styles.messengerReply\}/)
 assert.match(ui,/if\(!adultAcknowledged\|\|!current\)return/)
 assert.match(ui,/current.guidedPractice&&sexGuidedMayVisit\(current,answers\)/)
 assert.match(card,/data-sex-guided-launch=\{scenario.id\}/)
 assert.match(card,/data-sex-guided-launch=\{r.id\}/)
})

import {EROTIC_FANTASIES_PRACTICUM_VERSION} from '../lib/coaching/erotic-fantasies-practicums.mjs'
test('Eight Love Stories lessons have three localized consent-gated exercise stages',()=>{
 const ids=SEX_GUIDED_IDS.filter(id=>id.startsWith('erotic_fantasies_'))
 assert.equal(ids.length,8)
 for(const id of SEX_GUIDED_IDS){
  const questions=sexGuidedEntry({start:sexGuidedSchemeKey(id)}).scheme.questions
  const i=questions.findIndex(q=>q.guidedKind==='consent'),p=questions[i+1]
  if(!ids.includes(id)){assert.equal(p.practicumVersion,undefined);continue}
  assert.equal(p.practicumVersion,EROTIC_FANTASIES_PRACTICUM_VERSION)
  for(const l of ['en','ru','es'])assert.equal(p.guidedPractice[l].split('\n\n').filter(Boolean).length,3)
  assert.equal(sexGuidedMayVisit(p,{}),false)
  assert.equal(sexGuidedNext(questions,i,sexGuidedRecord(questions,i,{},'choice:decline')),i+2)
  const allow=sexGuidedRecord(questions,i,{},'choice:allow')
  assert.equal(sexGuidedNext(questions,i,allow),i+1)
  const answered=sexGuidedRecord(questions,i+1,allow,'choice:comfortable')
  assert.equal(sexGuidedRecord(questions,i,answered,'choice:decline')[p.id],undefined)
 }
})

test('consent must be an explicit own answer; repeated denial removes stale dependent data',()=>{
 const consent={id:'approval',guidedKind:'consent',choices:[{id:'allow'},{id:'decline'}]}
 const child={id:'dependent',requiresConsent:'approval',choices:[{id:'continue'}]}
 const questions=[consent,child]
 const inherited=Object.create({approval:'choice:allow'})
 assert.equal(sexGuidedMayVisit(child,inherited),false)
 assert.equal(sexGuidedRecord(questions,1,inherited,'choice:continue'),null)
 assert.equal(sexGuidedNext(questions,0,inherited),-1)
 assert.equal(sexGuidedMayVisit(child,{approval:'choice:allow'}),true)
 assert.deepEqual(sexGuidedRecord(questions,0,{approval:'choice:decline',dependent:'choice:continue'},'choice:decline'),{approval:'choice:decline'})
 assert.deepEqual(sexGuidedRecord(questions,0,{approval:'choice:allow',dependent:'choice:continue'},'choice:allow'),{approval:'choice:allow',dependent:'choice:continue'})
})

test('paired optional measures require current consent and own submitted values',()=>{
 const before={id:'b',type:'scale_0_10',metric:{phase:'before',id:'m',label:'wellbeing'}}
 const after={id:'a',type:'scale_0_10',metric:{phase:'after',id:'m',label:'wellbeing'},requiresConsent:'approval'}
 const q=[before,after]
 assert.deepEqual(sexGuidedPairedMeasures(q,{b:'choice:0',a:'choice:4',approval:'choice:decline'}),[])
 const inherited=Object.create({b:'choice:0'});Object.assign(inherited,{a:'choice:4',approval:'choice:allow'})
 assert.deepEqual(sexGuidedPairedMeasures(q,inherited),[])
 assert.deepEqual(sexGuidedPairedMeasures(q,{b:'choice:0',a:'choice:4',approval:'choice:allow'}),[{id:'m',label:'wellbeing',before:0,after:4,delta:4}])
})
