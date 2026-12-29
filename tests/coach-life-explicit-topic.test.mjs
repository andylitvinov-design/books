import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {classifyWisdomRequest,wisdomTopicQuestion,selectWisdomRow,formatWisdomTurn} from '../lib/coaching/wisdom-retrieval.mjs'
import {classifyCoachLifeContext,rankCoachLifeWisdom,selectCoachLifeBundle,coachLifeBundleGuidance} from '../lib/coaching/coach-life-registry.mjs'
const raw=readFileSync(new URL('../lib/app/coach-life-registry.js',import.meta.url),'utf8')
const source=raw.slice(raw.indexOf('// Schema availability')).replaceAll('export async function','async function')
const nodes=[
 {id:115,active:true,label_en:'Work',label_ru:'Работа',label_es:'Trabajo',synonyms:{ru:['работу','работе']}},
 {id:112,active:true,label_en:'Relationships',label_ru:'Отношения',label_es:'Relaciones',synonyms:{}},
 {id:309,active:true,label_en:'Freedom',label_ru:'Свобода',label_es:'Libertad',synonyms:{}}
]
const row=(n,topic,registry_id,weight)=>({entry_id:'mira.wisdom.000'+n,topic,content_type:'aphorism',origin:'holistic_editorial',attribution:'modern_editorial',tags:['character_wisdom','persona:mira','friend','therapy','coaching'],coach_enabled:true,review_status:'curated',avoid_when:['acute_distress'],text_en:'Synthetic editorial thought for '+topic+' and personal reflection.',text_ru:'Учебная мысль для '+topic+' и личного размышления.',text_es:'Reflexión sintética para '+topic+' y bienestar.',coach_question_en:'What is your view?',coach_question_ru:'Что вы думаете об этом?',coach_question_es:'¿Qué piensas de esto?',registry_links:[{registry_id,weight,review_status:'curated'}]})
const work=row(1,'work',115,1),relationships=row(2,'relationships',112,3),freedom=row(3,'freedom',309,3)
const cfg={},actor={id:'synthetic-owner'}
function fixture(entries){
 const queries=[]
 const api=runInNewContext(source+'\n({readCoachLifeWisdom,readCoachLifeBundle,withCoachLifeCheckpoint})',{
   WeakMap,Date,getCoachPersona:id=>id==='mira'?{id}:null,
   transaction:async(config,user,fn)=>{assert.equal(config,cfg);assert.equal(user.id,actor.id);return fn({query:async(sql,args)=>{queries.push(args);if(sql.startsWith('SET LOCAL'))return{};assert.deepEqual(Array.from(args),['mira','mira']);return {rows:[{nodes,edges:[],entries,reactions:[]}]}}})},
   coachingBrainSafety:()=>false,coachingBrainBoundary:()=>false,coachDialoguePolicy:()=>({conversationAct:'substantive_reply'}),
   classifyWisdomRequest,classifyCoachLifeContext,rankCoachLifeWisdom,selectCoachLifeBundle,coachLifeBundleGuidance
 })
 return{api,queries}
}
const cases=[
 ['en','Give me a quote about work','Relationships were hard.'],
 ['ru','Подбери афоризм про работу','Отношения были трудными.'],
 ['es','Dame un aforismo sobre trabajo','Las relaciones fueron difíciles.']
]
for(const [locale,message,history] of cases)test(locale+': explicit work topic overrides higher-weight old relationship context in text and Live',async()=>{
 const {api}=fixture([relationships,work])
 const input={personaKey:'mira',personaId:'mira',locale,message,turns:[{role:'user',content:history}]}
 assert.equal(classifyWisdomRequest(input)?.topic,'work')
 const text=await api.readCoachLifeWisdom(cfg,actor,input)
 assert.equal(text?.entry_id,work.entry_id)
 const bundle=await api.readCoachLifeBundle(cfg,actor,'mira',input)
 assert.equal(bundle?.wisdomId,work.entry_id)
 const checkpoint={guidance:'Preserve required consent.',openingProgress:{completed:true}}
 const next=await api.withCoachLifeCheckpoint(cfg,actor,checkpoint,input)
 assert.equal(next.openingProgress,checkpoint.openingProgress)
 assert.match(next.guidance,/work/)
 assert.doesNotMatch(next.guidance,/relationships/)
})
test('no reviewed candidate for the requested topic cannot substitute an unrelated prior topic',async()=>{
 const {api}=fixture([relationships])
 const input={personaKey:'mira',personaId:'mira',locale:'en',message:'Give me a quote about work',turns:[{role:'user',content:'Relationships were hard.'}]}
 assert.equal(await api.readCoachLifeWisdom(cfg,actor,input),null)
 assert.equal(await api.readCoachLifeBundle(cfg,actor,'mira',input),null)
})
test('registry-only explicit subjects remain available when the legacy classifier has no fixed topic',async()=>{
 const {api}=fixture([freedom])
 const input={personaKey:'mira',personaId:'mira',locale:'en',message:'Give me a quote about freedom',turns:[]}
 assert.equal(classifyWisdomRequest(input)?.topic,null)
 assert.equal((await api.readCoachLifeWisdom(cfg,actor,input))?.entry_id,freedom.entry_id)
})

test('malformed optional catalogue remains fail-closed without an unrelated fallback',async()=>{
 const {api}=fixture(null)
 const input={personaKey:'mira',personaId:'mira',locale:'en',message:'Give me a quote about work',turns:[]}
 assert.equal(await api.readCoachLifeWisdom(cfg,actor,input),null)
 assert.equal(await api.readCoachLifeBundle(cfg,actor,'mira',input),null)
})

test('real text resolver falls back to the exact requested catalogue topic when the Life registry has no relevant entry',async()=>{
 const {api}=fixture([relationships])
 const raw=readFileSync(new URL('../lib/app/coaching-wisdom.js',import.meta.url),'utf8')
 const source=raw.slice(raw.indexOf('const unavailable=')).replace('export async function','async function')
 const resolve=runInNewContext(source+'\nresolveWisdomRequest',{
   classifyWisdomRequest,wisdomTopicQuestion,selectWisdomRow,formatWisdomTurn,getCoachPersona:()=>({id:'mira'}),
   readCoachLifeWisdom:api.readCoachLifeWisdom,
   transaction:async(config,user,fn)=>{assert.equal(user.id,actor.id);return fn({query:async(_sql,args)=>{assert.deepEqual(Array.from(args),['work','mira']);return{rows:[work]}}})}
 })
 const result=await resolve(cfg,actor,{locale:'en',message:'Give me a quote about work',turns:[{role:'user',content:'Relationships were hard.'}]},{personaId:'mira'})
 assert.equal(result.wisdomEntryId,work.entry_id)
 assert.match(result.reflection,/work/)
 assert.doesNotMatch(result.reflection,/relationships/)
})
