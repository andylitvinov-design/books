import test from 'node:test'
import assert from 'node:assert/strict'
import {PERSONALITY_ASSESSMENT_TITLE,PERSONALITY_ASSESSMENT_V8,PERSONALITY_MODULES,personalitySession} from '../lib/app/personality-assessment-v8.mjs'
import {personalityPassport,personalityPlanDays,personalityPlanDraft,personalityPlanLatest,personalityPlanValid,personalityPlanWithDay,PERSONALITY_PASSPORT_TOPICS} from '../lib/app/personality-assessment-v8-passport.mjs'
import {v4Steps,v4Initial,v4Valid,v4Move,v4Draft,v4Decode,v4Latest,v4Applicable,v4Eligible,v4Result} from '../lib/app/self-discovery-v4-progress.mjs'
import {SELF_DISCOVERY_V4,discoveryV4FullSession} from '../lib/app/self-discovery-v4.mjs'
import {discoveryV4Href,discoveryV4SourceQuery} from '../lib/app/self-discovery-v4-catalog.mjs'
import {discoveryNavigation} from '../lib/app/self-discovery-themes.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {coachCourseTitle,coachCourseDefinition} from '../lib/coaching/course-catalog.mjs'
import {publicCoachOffers} from '../lib/coaching/public-coach-offers.mjs'
import {readFileSync} from 'node:fs'
const id=n=>'9b825a31-39a8-469f-a990-'+String(n).padStart(12,'0')
const day='2026-12-04'
function completed(row,locale='ru',kind=0){
 let state=v4Initial(row,locale)
 for(const [index,step] of v4Steps(row).entries()){
  if(step.kind==='test'){state={...state,cursor:index+1};continue}
  const value=v4Applicable(step.question,state.answers)?step.question.options?(step.id==='2.source'?[kind]:[0]):'Example supplied by the person':null
  state=v4Move(row,state,step,value,index+1)
  assert.ok(v4Valid(row,state),row.id+' '+step.id)
 }
 state={...state,finished:true,insight:{observation:'My observation',action:'My chosen action'}}
 assert.ok(v4Valid(row,state))
 return {state,entry:{...v4Draft({row,state,id:id(row.number),timezone:'UTC',localDay:day}),revision:1}}
}
test('V8 has four independent modules, 16 localized lessons, 48 activities and 24 distinct structural topics',()=>{
 assert.equal(PERSONALITY_MODULES.length,4);assert.equal(PERSONALITY_ASSESSMENT_V8.length,16)
 assert.equal(new Set(PERSONALITY_ASSESSMENT_V8.map(x=>x.id)).size,16)
 assert.equal(new Set(PERSONALITY_MODULES.flatMap(m=>m.aspects.map(a=>a.id))).size,24)
 assert.equal(PERSONALITY_ASSESSMENT_V8.filter(x=>x.primary).length,12)
 for(const locale of ['ru','en','es']){
  assert.equal(coachCourseTitle('self-discovery',locale),PERSONALITY_ASSESSMENT_TITLE[locale])
  assert.equal(coachCourseDefinition('self-discovery').sessionCount,16)
  for(const row of PERSONALITY_ASSESSMENT_V8){
   assert.equal(row.curriculumVersion,8);assert.equal(row.stages.length,3);assert.ok(row.intro[locale]);assert.ok(row.insight[locale])
   assert.ok(row.stages.every(s=>s.title[locale]&&s.questions.length>0))
   assert.ok(v4Steps(row).filter(s=>s.kind==='question').every(s=>s.question.prompt[locale]&&(!s.question.options||s.question.options.every(o=>o[locale]))))
   const {entry,state}=completed(row,locale)
   assert.deepEqual(v4Decode(entry,row),state)
   assert.equal(discoveryV4FullSession(row.id),personalitySession(row.id))
   assert.equal(discoveryNavigation(new URLSearchParams(discoveryV4SourceQuery(row.id,locale)),locale==='es'?'en':locale).practiceHref,discoveryV4Href(locale,row.id))
  }
  for(const moduleDef of PERSONALITY_MODULES){assert.ok(moduleDef.axisFocus[locale]);assert.equal(moduleDef.aspects.length,6);assert.equal(moduleDef.practices.length,4);assert.equal(PERSONALITY_ASSESSMENT_V8.filter(r=>r.module===moduleDef.id).length,4)
   for(const a of moduleDef.aspects)for(const [n,field] of a.sources){const row=PERSONALITY_ASSESSMENT_V8[n-1];assert.equal(row.module,moduleDef.id);assert.ok(row.stages[1].questions.some(q=>q.id===field))}
  }
 }
})
test('passport does not treat imagined examples, skipped answers or V6 records as real evidence',()=>{
 const entries=PERSONALITY_ASSESSMENT_V8.map(row=>completed(row).entry)
 for(const m of PERSONALITY_MODULES){
  const report=personalityPassport(m.id,entries)
  assert.equal(report.finished,4);assert.ok(report.complete);assert.ok(report.aspects.every(a=>a.sources.length>0))
  const imagined=personalityPassport(m.id,PERSONALITY_ASSESSMENT_V8.filter(r=>r.module===m.id).map(r=>completed(r,'ru',1).entry))
  assert.ok(imagined.complete);assert.ok(imagined.aspects.every(a=>a.sources.length===0))
  assert.equal(personalityPassport(m.id,[]).finished,0)
 }
 const legacy=SELF_DISCOVERY_V4[0],old=completed(legacy).entry,newRow=PERSONALITY_ASSESSMENT_V8[0]
 assert.equal(v4Latest([old],newRow).state,null)
 assert.equal(v4Decode(completed(newRow).entry,legacy),null)
 assert.ok(v4Decode(old,legacy))
 const partial=personalityPassport(1,[entries[0]]);assert.equal(partial.finished,1);assert.equal(partial.complete,false)
})
test('the original free instrument retains its version, item count and exact saved result identity',()=>{
 for(const locale of ['ru','en','es']){
  const entries=buildExplorerEntries({locale,audience:'account'})
  for(const row of PERSONALITY_ASSESSMENT_V8){
   if(!row.primary){assert.deepEqual(v4Eligible(row,entries,locale),[]);continue}
   assert.ok(entries.some(e=>e.key===row.primary.key),row.primary.key+' '+locale)
   for(const e of v4Eligible(row,entries,locale)){assert.equal(e.definition.version,row.primary.version);assert.equal(e.definition.questions.length,row.primary.count);assert.equal(e.free,true);assert.equal(e.rightsStatus,'cleared')}
  }
 }
 const row=PERSONALITY_ASSESSMENT_V8[0],state={...v4Initial(row,'en'),test:{key:row.primary.key,definitionVersion:row.primary.version,definitionId:'definition',runId:id(91),instrumentLocale:'en'}}
 const result={id:id(92),runId:id(91),definitionId:'definition',definitionKey:row.primary.key,definitionVersion:row.primary.version,instrumentLocale:'en'}
 assert.equal(v4Result(state,[result],()=>false),null);assert.equal(v4Result(state,[{...result,runId:id(93)}],()=>true),null);assert.deepEqual(v4Result(state,[result],()=>true),result)
})
test('seven-day plans are privately versioned per module and retain dates across year boundaries',()=>{
 for(const moduleDef of PERSONALITY_MODULES){
  const plan={version:8,moduleId:moduleDef.id,locale:'ru',practiceId:'p1',backupId:'p2',startDay:'2026-12-29'}
  assert.ok(personalityPlanValid(plan,moduleDef.id));assert.equal(personalityPlanValid({...plan,backupId:'p1'},moduleDef.id),false)
  const days=personalityPlanDays(plan);assert.equal(days.length,7);assert.equal(days[6].date,'2027-01-04');assert.equal(days[5].practice,moduleDef.practices[1].title.ru)
  const draft=personalityPlanDraft({plan,id:id(100+moduleDef.id),timezone:'UTC',localDay:day})
  const entry={...draft,revision:1};assert.deepEqual(personalityPlanLatest([entry],moduleDef.id).plan,plan);assert.equal(personalityPlanLatest([entry],moduleDef.id===4?1:moduleDef.id+1).plan,null)
 }
})

test('public personality offer uses the same free V8 lesson IDs and titles as the private runner',()=>{
 for(const locale of ['ru','en','es']){
  const offer=publicCoachOffers(locale).find(x=>x.id==='personality-assessment')
  assert.equal(offer.available,true);assert.equal(offer.amount,0);assert.equal(offer.count,16)
  assert.deepEqual(offer.rows.map(r=>r.id),PERSONALITY_ASSESSMENT_V8.map(r=>r.id))
  assert.deepEqual(offer.rows.map(r=>r.title),PERSONALITY_ASSESSMENT_V8.map(r=>r.title[locale]))
 }
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 assert.ok(page.includes("if(program==='personality-assessment')return <SelfDiscoveryCourse"))
})
test('seven development themes and eleven ego functions have traceable sources or an explicit specialist-only status',()=>{
 const topics=Object.values(PERSONALITY_PASSPORT_TOPICS).flat()
 assert.equal(topics.filter(x=>x.kind==='development').length,7)
 assert.equal(topics.filter(x=>x.kind==='ego').length,11)
 assert.equal(new Set(topics.map(t=>t.id)).size,topics.length)
 assert.ok(['C1','C2','C3','C4','C5','C6','C7'].every(id=>topics.some(t=>t.id===id)))
 const entries=PERSONALITY_ASSESSMENT_V8.map(row=>completed(row).entry)
 for(const moduleDef of PERSONALITY_MODULES){
  const report=personalityPassport(moduleDef.id,entries)
  for(const topic of PERSONALITY_PASSPORT_TOPICS[moduleDef.id]){
   const view=report.topics.find(t=>t.id===topic.id)
   assert.ok(view)
   for(const [n,field,kind] of topic.sources){
    const row=PERSONALITY_ASSESSMENT_V8[n-1]
    assert.equal(row.module,moduleDef.id)
    assert.ok(row.stages[1].questions.some(q=>q.id===field),topic.id+' '+field)
    assert.ok(kind===undefined||['practice','intention'].includes(kind))
   }
   if(topic.specialist){assert.equal(view.status,'specialist-only');assert.equal(view.sources.length,0)}
   else assert.ok(view.sources.length>0,topic.id)
  }
  const draftRows=PERSONALITY_ASSESSMENT_V8.filter(r=>r.module===moduleDef.id).map(row=>{
   const {state}=completed(row)
   return {...v4Draft({row,state:{...state,finished:false},id:id(row.number),timezone:'UTC',localDay:day}),revision:1}
  })
  const partial=personalityPassport(moduleDef.id,draftRows)
  assert.equal(partial.finished,0)
  assert.ok([...partial.aspects,...partial.topics].every(t=>t.sources.length===0))
 }
})
test('daily notes and criterion survive roundtrip; tried and skipped remain different',()=>{
 const initial={version:8,moduleId:1,locale:'ru',practiceId:'p1',backupId:null,startDay:'2026-12-04',criterion:'My own criterion',dayEntries:{}}
 const plan=personalityPlanWithDay(personalityPlanWithDay(initial,1,'tried','Tried for a minute'),2,'skipped','Not today')
 assert.equal(personalityPlanDays(plan)[0].status,'tried')
 assert.equal(personalityPlanDays(plan)[1].status,'skipped')
 assert.equal(personalityPlanDays(plan)[2].status,'not-recorded')
 assert.equal(personalityPlanDays(plan)[0].note,'Tried for a minute')
 assert.equal(personalityPlanValid({...plan,dayEntries:{8:{status:'tried',note:''}}},1),false)
 assert.equal(personalityPlanValid({...plan,dayEntries:{1:{status:'completed',note:''}}},1),false)
 assert.throws(()=>personalityPlanWithDay(plan,8,'tried',''))
 const cleared=personalityPlanWithDay(plan,1,'not-recorded','')
 assert.equal(personalityPlanDays(cleared)[0].status,'not-recorded')
 assert.equal(personalityPlanDays(plan)[0].status,'tried')
 const draft=personalityPlanDraft({plan,id:id(111),timezone:'UTC',localDay:day})
 const restored=personalityPlanLatest([{...draft,revision:1}],1).plan
 assert.deepEqual(restored,plan)
 assert.ok(draft.text.includes('My own criterion')&&draft.text.includes('Tried for a minute'))
})
