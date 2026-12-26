import test from 'node:test'
import assert from 'node:assert/strict'
import {classifyCoachLifeContext,rankCoachLifeWisdom,selectCoachLifeBundle,coachLifeBundleGuidance} from '../lib/coaching/coach-life-registry.mjs'

const nodes=[
  {id:115,active:true,label_en:'Work',label_ru:'Работа',label_es:'Trabajo',synonyms:{en:['job'],ru:['работе']}},
  {id:112,active:true,label_en:'Relationships',label_ru:'Отношения',label_es:'Relaciones',synonyms:{}},
  {id:309,active:true,label_en:'Freedom',label_ru:'Свобода',label_es:'Libertad',synonyms:{}},
]
const base={
  entry_id:'mira.wisdom.0001',topic:'boundaries',content_type:'aphorism',origin:'holistic_editorial',
  tags:['character_wisdom','persona:mira','friend','therapy','coaching'],coach_enabled:true,review_status:'curated',
  text_en:'A synthetic thought about choosing your own pace.',
  text_ru:'Учебная мысль о том, как выбрать собственный темп.',
  text_es:'Una reflexión sintética para elegir tu propio ritmo.',
  coach_question_en:'Which pace suits you?',
  coach_question_ru:'Какой темп подходит вам?',
  coach_question_es:'¿Qué ritmo te viene bien?',
  attribution:'modern_editorial',avoid_when:['crisis','acute_distress','client_declines_metaphors'],
  registry_links:[{registry_id:115,weight:1,review_status:'curated'}]
}
const options={locale:'en',personaKey:'mira',mode:'all',safeToOffer:true}
const rank=(rows,hints=[{id:115,confidence:.75}],overrides={})=>rankCoachLifeWisdom(rows,hints,{...options,...overrides})

test('RU/EN/ES mentions, normalization and approved synonyms use stable numeric IDs',()=>{
  for(const [locale,message] of [['en','I want to discuss WORK.'],['ru','О работе.'],['es','Hablemos del trabajo.']]) {
    assert.deepEqual(classifyCoachLifeContext(nodes,{locale,message}),[{id:115,evidence:'mentioned',confidence:.75}])
  }
})
test('stated and inferred evidence remain distinct and output has no client text',()=>{
  const result=classifyCoachLifeContext(nodes,{locale:'en',message:'unique-private-input',confirmedIds:[115,99999],contextIds:[112]})
  assert.deepEqual(result,[{id:115,evidence:'stated',confidence:1},{id:112,evidence:'inferred',confidence:.4}])
  assert.ok(!JSON.stringify(result).includes('unique'))
})
test('ambiguous overlapping domains return both independent hints; no diagnosis',()=>{
  assert.deepEqual(classifyCoachLifeContext(nodes,{locale:'en',message:'Work and relationships.'}).map(x=>x.id),[112,115])
  assert.deepEqual(classifyCoachLifeContext(nodes,{locale:'en',message:'Yesterday the sky was purple.'}),[])
})
test('unsupported locale, excessive input, retired nodes and immediate negation yield no hint',()=>{
  for(const [locale,message] of [['en','Not work'],['es','Sin trabajo'],['ru','Без работы'],['de','Work']])assert.equal(classifyCoachLifeContext(nodes,{locale,message}).length,0)
  assert.equal(classifyCoachLifeContext(nodes,{locale:'en',message:'a'.repeat(1601)}).length,0)
  assert.equal(classifyCoachLifeContext([{...nodes[0],active:false}],{locale:'en',message:'work'}).length,0)
})
test('ranking reuses persona, review, ID, locale, duplicate and exact shared catalog constraints',()=>{
  assert.equal(rank([base])[0],base)
  for(const bad of [{...base,entry_id:'max.wisdom.0001'},{...base,tags:[...base.tags,'persona:max']},{...base,coach_enabled:false},{...base,review_status:'draft'},{...base,text_en:'tiny'}])assert.deepEqual(rank([bad]),[])
  assert.deepEqual(rank([base],undefined,{recentIds:[base.entry_id]}),[])
  assert.deepEqual(rank([base],undefined,{turns:[{role:'assistant',content:base.text_en}]}),[])
})
test('only curated links rank; inherited duplicates do not inflate weights',()=>{
  const duplicate={...base,registry_links:[...base.registry_links,...base.registry_links]}
  const stronger={...base,entry_id:'mira.wisdom.0002',registry_links:[{registry_id:115,weight:2,review_status:'curated'}]}
  assert.equal(rank([duplicate,stronger])[0],stronger)
  assert.deepEqual(rank([{...base,registry_links:[{registry_id:115,weight:3,review_status:'draft'}]}]),[])
  assert.deepEqual(rank([base],[{id:99999,confidence:1}]),[])
})
test('safety, refusal, contraindications, uncertain context and mode membership are enforced',()=>{
  for(const key of ['crisis','acute_distress','client_declines_metaphors'])assert.deepEqual(rank([base],undefined,{blockedTags:[key]}),[])
  assert.deepEqual(rank([base],undefined,{safeToOffer:false}),[])
  assert.deepEqual(rank([base],undefined,{declined:true}),[])
  assert.deepEqual(rank([base],[{id:115,confidence:.4}]),[])
  assert.deepEqual(rank([{...base,tags:['character_wisdom','persona:mira','coaching']}]),[])
  assert.equal(rank([{...base,tags:['character_wisdom','persona:mira','coaching']}],undefined,{mode:'coaching'}).length,1)
  assert.deepEqual(rank([base],undefined,{mode:'invalid'}),[])
})
test('selects at most three and makes stable ordered tie choices',()=>{
  const rows=Array.from({length:6},(_,n)=>({...base,entry_id:'mira.wisdom.'+String(n+1).padStart(4,'0')})).reverse()
  assert.deepEqual(rank(rows).map(r=>r.entry_id),['mira.wisdom.0001','mira.wisdom.0002','mira.wisdom.0003'])
})

const reaction={id:1001,persona_id:'mira',kind:'emotional',source_ref:'mira:support:0',
  source_version:'hh-coach-signature-speech-v2-20261126',modes:['friend','therapy','coaching'],review_status:'curated',
  contraindications:['acute_distress'],registry_links:[{registry_id:115,weight:2}]}
const bundleOptions={locale:'en',personaId:'mira',mode:'all',safeToOffer:true}
const bundle=(reactions=[reaction],options={})=>selectCoachLifeBundle({reactions,entries:[base]},[{id:115,confidence:1}],{...bundleOptions,...options})

test('reaction bundle resolves the existing localized source and preserves Director permissions',()=>{
  for(const locale of ['ru','en','es']) {
    const result=bundle(undefined,{locale})
    assert.equal(result.reactionIds[0],1001)
    assert.ok(result.empathy.length>10)
    assert.equal(result.wisdom,null)
    assert.equal(result.question,null)
    assert.ok(coachLifeBundleGuidance(result).length<=240)
    assert.equal(coachLifeBundleGuidance(result,10),'')
  }
  assert.equal(bundle([{...reaction,kind:'question'}]),null)
  assert.equal(bundle([{...reaction,kind:'practical'}]),null)
  assert.equal(bundle([{...reaction,kind:'humor'}]),null)
})
test('reaction identity, source versions, role filters, refusal, recent history and holds fail closed',()=>{
  for(const changes of [{persona_id:'max'},{source_ref:'max:support:0'},{source_version:'wrong'},{review_status:'draft'},{modes:['coaching']}])assert.equal(bundle([{...reaction,...changes}]),null)
  assert.equal(bundle(undefined,{safeToOffer:false}),null)
  assert.equal(bundle(undefined,{declined:true}),null)
  assert.equal(bundle(undefined,{blockedTags:['acute_distress']}),null)
  assert.equal(bundle(undefined,{recentReactionIds:[1001]}),null)
  const first=bundle()
  assert.equal(bundle(undefined,{turns:[{role:'assistant',content:first.empathy}]}),null)
  const quoted=bundle(undefined,{allowWisdom:true})
  assert.equal(quoted.wisdomId,base.entry_id)
})
test('client emotion evidence uses the existing explicit self-report policy and related hints stay inferred',()=>{
  const registry=[{id:602,stable_code:'emotion:fear',active:true,label_en:'Fear',synonyms:{}},nodes[0]]
  const result=classifyCoachLifeContext(registry,{locale:'en',message:'I am afraid.',edges:[{source_id:602,target_id:115}]})
  assert.deepEqual(result,[{id:602,evidence:'stated',confidence:1},{id:115,evidence:'inferred',confidence:.6}])
  assert.deepEqual(classifyCoachLifeContext(registry,{locale:'en',message:'I am not afraid.'}),[])
})


test('all life hint consumers reject invalid numeric IDs, nonnumeric scores and extra evidence fields',()=>{
 const invalid=[{id:115,confidence:Infinity},{id:115,confidence:2},{id:115,confidence:'1'},{id:115,confidence:-1},{id:-115,confidence:1},{id:115,confidence:1,evidence:'invented'}]
 for(const hint of invalid){assert.deepEqual(rank([base],[hint]),[]);assert.equal(selectCoachLifeBundle({reactions:[reaction],entries:[base]},[hint],{...bundleOptions,allowWisdom:true}),null)}
 const hints=[{id:115,confidence:.05,evidence:'inferred'},{id:115,confidence:.75,evidence:'mentioned',raw:'synthetic must not be returned'},{id:115,confidence:.01,evidence:'inferred'}]
 assert.equal(rank([base],hints)[0],base)
 const result=selectCoachLifeBundle({reactions:[reaction],entries:[base]},hints,{...bundleOptions,allowWisdom:true})
 assert.equal(result.reactionIds[0],1001);assert.equal(result.wisdomId,base.entry_id)
 assert.deepEqual(result.matches,[{id:115,confidence:.75,evidence:'mentioned'}])
 assert.doesNotMatch(JSON.stringify(result),/synthetic must not be returned/)
 assert.equal(selectCoachLifeBundle({reactions:[null,{...reaction,id:-1},{...reaction,kind:'constructor'}],entries:[]},hints,bundleOptions),null)
 for(const bad of [{blockedTags:null},{turns:null},{recentReactionIds:null},{safeToOffer:'true'}])assert.equal(selectCoachLifeBundle({reactions:[reaction]},hints,{...bundleOptions,...bad}),null)
})

test('malformed registry nodes and edges cannot synthesize a noncanonical linked ID',()=>{
 const registry=[...nodes,{id:-1,active:true,label_en:'Invalid'},{id:'777',active:true,label_en:'Invalid'}]
 assert.deepEqual(classifyCoachLifeContext(registry,{locale:'en',message:'work',edges:[null,{source_id:115,target_id:-1},{source_id:115,target_id:'777'},{source_id:115,target_id:112}]}),[{id:115,confidence:.75,evidence:'mentioned'},{id:112,confidence:.75*.65,evidence:'inferred'}])
})
