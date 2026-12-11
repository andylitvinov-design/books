import './coach-module-media-readiness.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {summarizeCoachModuleReadiness,runCoachModuleReadiness} from '../scripts/check-coach-module-readiness.mjs'

const scores=Object.freeze({})
const voiceProfiles=[{locale:'ru',voiceName:'Despina',presentationVersion:'v17'}]
const all=[{id:'legacy',kind:'established',voiceProfiles,skillScores:scores},{id:'held',kind:'new',voiceProfiles,skillScores:scores},{id:'ready',kind:'new',voiceProfiles,skillScores:scores}]
const packages={all,get:id=>all.find(p=>p.id===id)}
const entries={held:{admitted:false,gates:{acousticReviewed:false},blockedBy:['acousticReviewed']},ready:{admitted:true,gates:{acousticReviewed:true},blockedBy:[]}}
const registry={get:id=>Object.hasOwn(entries,id)?entries[id]:null,voiceAllowed:(id,locale,voice)=>id==='ready'&&locale==='ru'&&voice==='Despina'}
const runtime=Object.fromEntries(all.map(p=>[p.id,{skillScores:scores}]))
const context={packages,registry,runtime}

test('source-ready does not mean admitted: report distinguishes legacy, held and admitted packages and exact locales',()=>{
 const rows=summarizeCoachModuleReadiness(context)
 assert.deepEqual(rows.map(m=>m.admission),['established','held','admitted'])
 assert.ok(rows.every(m=>m.sourceReady===true))
 assert.equal(rows[0].gates,null)
 assert.deepEqual(rows[1].blockedBy,['acousticReviewed'])
 assert.equal(rows[1].locales.ru.admission,'editorial-only')
 assert.equal(rows[2].locales.ru.admission,'approved-live')
 assert.equal(rows[2].locales.es.admission,'not-configured')
 assert.equal(rows[2].locales.es.voice,null)
 assert.deepEqual(summarizeCoachModuleReadiness(context,'held'),[rows[1]])
 assert.throws(()=>summarizeCoachModuleReadiness(context,'missing'),/COACH_MODULE_UNKNOWN/)
 assert.throws(()=>summarizeCoachModuleReadiness({...context,runtime:{}},'held'),/COACH_MODULE_READINESS_INCONSISTENT/)
 assert.equal(entries.held.admitted,false)
})

test('readiness command reports held packages normally and fails closed only when required or structurally invalid',async()=>{
 const out=[],err=[]
 const io={inspect:async id=>summarizeCoachModuleReadiness(context,id),write:v=>out.push(v),error:v=>err.push(v)}
 assert.equal(await runCoachModuleReadiness([],io),0)
 assert.equal(JSON.parse(out.at(-1)).scope,'source-only')
 assert.equal(await runCoachModuleReadiness(['--coach=held','--require-admitted'],io),1)
 assert.equal(JSON.parse(out.at(-1)).modules[0].id,'held')
 assert.equal(await runCoachModuleReadiness(['--coach=ready','--require-admitted'],io),0)
 assert.equal(await runCoachModuleReadiness(['--coach=legacy','--require-admitted'],io),0)
 for(const args of [['--require-admitted'],['--coach=../bad'],['--coach=held','--coach=ready'],['--coach=missing'],['--unknown']])assert.equal(await runCoachModuleReadiness(args,io),2)
 assert.equal(await runCoachModuleReadiness([], {...io,inspect:async()=>{throw Error('COACH_MODULE_INDEX_STALE')}}),2)
 assert.match(err.at(-1),/INDEX_STALE/)
 assert.equal(await runCoachModuleReadiness(['--help'],io),0)
})

test('locale-specific admission refuses missing or editorial voices even on a structurally ready package',async()=>{
 const out=[],err=[]
 const io={inspect:async id=>summarizeCoachModuleReadiness(context,id),write:v=>out.push(v),error:v=>err.push(v)}
 const args=id=>['--coach='+id,'--require-admitted']
 assert.equal(await runCoachModuleReadiness([...args('ready'),'--locale=ru'],io),0)
 assert.equal(JSON.parse(out.at(-1)).requiredLocale,'ru')
 for(const locale of ['en','es'])assert.equal(await runCoachModuleReadiness([...args('ready'),'--locale='+locale],io),1)
 assert.equal(await runCoachModuleReadiness([...args('held'),'--locale=ru'],io),1)
 assert.equal(await runCoachModuleReadiness([...args('legacy'),'--locale=ru'],io),0)
 assert.equal(await runCoachModuleReadiness([...args('legacy'),'--locale=es'],io),1)
 for(const invalid of [['--locale=ru'],['--coach=ready','--locale=ru'],[...args('ready'),'--locale=de'],[...args('ready'),'--locale=ru','--locale=en']])assert.equal(await runCoachModuleReadiness(invalid,io),2)
})
