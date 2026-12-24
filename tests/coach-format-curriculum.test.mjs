import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COACH_PHASES,coachFormatCurriculum,coachFormatTimeline,coachFormatScenario,coachFormatAssessmentScenario,coachFormatLandingRows,COACH_FORMAT_PROTOCOL_FIELDS,COACH_FORMAT_PROTOCOL_IDENTITY,PERSONALITY_MODULES} from '../lib/coaching/coach-format-curriculum.mjs'
import {publicCoachOffers} from '../lib/coaching/public-coach-offers.mjs'

const ids=COACH_PHASES.map(p=>p.id)
test('all 10 dialogue phases have contiguous time budgets and sufficient integration reserve',()=>{
 assert.deepEqual(ids,['intro','perspective','reaction','state','empathy','focus','baseline','consent','practice','integration'])
 for(const [seconds,practice,closing] of [[180,40,25],[1200,480,180],[1800,810,240]])for(const lang of ['en','ru','es']){
  const phases=coachFormatTimeline(seconds,lang)
  assert.deepEqual(phases.map(p=>p.id),ids)
  assert.equal(phases[0].from,0);assert.equal(phases.at(-1).to,seconds)
  phases.forEach((p,i)=>{assert.ok(p.title&&p.to>p.from);if(i)assert.equal(phases[i-1].to,p.from)})
  const exercise=phases.find(p=>p.id==='practice')
  assert.equal(exercise.to-exercise.from,practice)
  assert.equal(seconds-phases.at(-1).from,closing)
 }
 assert.equal(coachFormatTimeline(900),null)
})
test('new product session IDs are independent, with one selected coach, localized scripts and explicit protocol fields',()=>{
 const cases=[['basic-coaching','standard',1,1200],['dreams-coaching','standard',6,1200],['advanced-anti-stress','standard',8,1200],['advanced-anti-stress','relaxed-style',8,1800]]
 const distinct=new Set()
 for(const [id,variant,count,seconds] of cases)for(const lang of ['en','ru','es']){
  const c=coachFormatCurriculum(id,lang,variant)
  assert.equal(c.count,count);assert.equal(c.totalSeconds,count*seconds);assert.equal(c.mode,'single-coach')
  assert.equal(c.lessons.length,count);assert.equal(new Set(c.lessons.map(s=>s.id)).size,count)
  if(lang==='en'&&variant==='standard')for(const s of c.lessons){assert.ok(!distinct.has(s.id));distinct.add(s.id)}
  for(const lesson of c.lessons){
   const s=coachFormatScenario(id,lesson.id,lang,variant)
   assert.equal(s.durationSeconds,seconds);assert.equal(s.locale,lang)
   assert.deepEqual(s.script.map(p=>p.id),ids)
   assert.ok(s.script.every(p=>typeof p.instruction==='string'&&p.instruction.trim()))
   assert.equal(s.script.find(p=>p.id==='focus').instruction,lesson.question)
   assert.equal(s.script.find(p=>p.id==='practice').instruction,lesson.practice)
   assert.ok(s.requiresSeparateConsent);assert.equal(s.coachContinuity,'fixed-within-run')
   assert.equal(s.resumePolicy,'verified-phase-only')
   assert.deepEqual(s.identity,COACH_FORMAT_PROTOCOL_IDENTITY)
   assert.ok(COACH_FORMAT_PROTOCOL_FIELDS.every(f=>s.fields.includes(f)))
   assert.equal(new Set(s.fields).size,s.fields.length)
  }
 }
 assert.equal(distinct.size,15)
 assert.equal(coachFormatCurriculum('dreams-coaching','en','relaxed-style'),null)
 assert.equal(coachFormatScenario('basic-coaching','clarity_day_1'),null)
 assert.equal(coachFormatScenario('advanced-anti-stress','anti_stress_ground'),null)
})
test('personality program contains four modules and eight distinct editorial functions, no diagnostic score',()=>{
 assert.equal(PERSONALITY_MODULES.length,4)
 assert.equal(new Set(PERSONALITY_MODULES.flatMap(m=>m.functions)).size,8)
 assert.deepEqual(PERSONALITY_MODULES[0].functions,['internal_communication','self_regulation'])
 for(const lang of ['en','ru','es']){
  const c=coachFormatCurriculum('personality-assessment',lang)
  assert.equal(c.count,16);assert.equal(c.mode,'self-paced');assert.equal(c.durationSeconds,null)
  assert.equal(coachFormatLandingRows(c.id,lang).length,16)
  for(const m of c.modules){
   assert.equal(m.lessons.length,4)
   for(const lesson of m.lessons){
    const s=coachFormatAssessmentScenario(lesson.id,lang)
    assert.equal(s.moduleId,m.id);assert.equal(s.clinicalDiagnosis,false)
    assert.equal(s.steps.length,3);assert.equal(s.steps.reduce((n,p)=>n+p.suggestedSeconds,0),600)
    assert.ok(s.steps.every(p=>p.instruction.trim()))
   }
  }
 }
 assert.equal(coachFormatAssessmentScenario('unknown'),null)
})
test('landing, catalog counts and preview prices are consistent without granting runtime or payment access',()=>{
 for(const lang of ['en','ru','es']){
  const programs=publicCoachOffers(lang)
  assert.deepEqual(programs.map(p=>p.count),[lang==='es'?7:8,1,6,4,8,16,8])
  for(const p of programs.slice(1).filter(p=>p.id!=='erotic-fantasies')){
   const c=coachFormatCurriculum(p.id,lang)
   assert.equal(p.count,c.count);assert.equal(p.rows.length,c.count)
   assert.equal(p.durationMinutes,c.durationSeconds?c.durationSeconds/60:null)
  }
  for(const p of programs.filter(p=>p.amount>0))assert.equal(p.available,false)
 }
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 assert.ok(page.includes('<PublicCoachProgramLanding'))
 const landing=readFileSync(new URL('../components/public-coach-program-landing.jsx',import.meta.url),'utf8')
 assert.ok(landing.includes('rows={rows}'));assert.ok(landing.includes('legacyNote'))
 assert.ok(landing.includes("coachFormatCurriculum(course.id,lang,selectedVariant?.id||'standard')"))
 assert.ok(landing.includes('groupByModule={isAssessment}'))
 assert.ok(landing.includes('data-course-pace-options'))
})


test('Pro Relax eight resource imagery scenarios are localized, versioned and preserve timing and consent',()=>{
 const names=[["Protected place","Защищённое место","Lugar protegido"],["Warm spring","Тёплый источник","Manantial cálido"],["Flowering meadow","Цветущий луг","Pradera florida"],["Mountain and solid earth","Гора и прочная земля","Montaña y tierra firme"],["Protected garden","Защищённый сад","Jardín protegido"],["Tree of life","Дерево жизни","Árbol de la vida"],["Kind presence","Доброжелательное присутствие","Presencia amable"],["Inner sanctuary","Внутреннее святилище","Refugio interior"]]
 for(const [li,l] of ['en','ru','es'].entries())for(const [variant,duration] of [['standard',1200],['relaxed-style',1800]]){
  const c=coachFormatCurriculum('advanced-anti-stress',l,variant)
  assert.equal(c.version,'hh-pro-relax-resource-v3')
  assert.equal(c.phases.find(p=>p.id==='practice').to-c.phases.find(p=>p.id==='practice').from,variant==='standard'?720:1080)
  assert.equal(c.lessons.length,8)
  for(const [i,lesson] of c.lessons.entries()){
   const s=coachFormatScenario(c.id,lesson.id,l,variant)
   assert.equal(s.durationSeconds,duration)
   assert.equal(lesson.motif,names[i][li])
   assert.ok(s.practice.startsWith(lesson.motif))
   assert.match(s.practice,/15–30/)
   assert.match(s.practice,/45–90/)
   assert.ok(["resource_image","resource_detail","resource_feeling","resource_quality","resource_recall_cue"].every(f=>s.fields.includes(f)))
   assert.ok(!['tension_cue','concern_category','early_cue','demand'].some(f=>s.fields.includes(f)))
   assert.ok(s.requiresSeparateConsent)
   assert.ok(s.script.find(p=>p.id==='integration').instruction.includes(['ready to finish','Готовы ли вы завершить практику','lista para terminar'][li]))
  }
 }
})

