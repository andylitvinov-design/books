import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {applyReviewedAcquaintance,projectAcquaintanceProfile} from '../lib/coaching/coach-acquaintance.mjs'
import {isAcquaintanceTopicStale} from '../lib/coaching/acquaintance-v5-coverage.mjs'
const service=readFileSync(new URL('../lib/app/my-coach-acquaintance.js',import.meta.url),'utf8')
const helpers=service.slice(service.indexOf('function currentAcquaintanceFacts('),service.indexOf('function contextForTurn('))
const greeting=service.slice(service.indexOf('async function appendAcquaintanceGreeting('),service.indexOf('export async function authorizeMyCoachAcquaintanceSession('))
const append=runInNewContext(helpers+'\n'+greeting+'\nappendAcquaintanceGreeting',{
 projectAcquaintanceProfile,isAcquaintanceTopicStale,textTransport:'first_party_text',
 pick:(locale,en,ru,es)=>({en,ru,es})[locale],localCoachText:(copy,locale)=>copy[locale],
 // Question selection is independent of the recalled wording under test.
 nextQuestion:()=>null,finishGuidedQuestions:()=>'',randomUUID:()=>'greeting-turn'
})
const recordedAt='2026-12-07T12:00:00Z',now=Date.parse(recordedAt)
const reviewed=(value,field='support_preferences')=>applyReviewedAcquaintance(null,{
 expectedRevision:0,protocolId:'reviewed-profile',recordedAt,shareApproved:true,
 changes:[{field,value,quote:value,status:'confirmed',turnId:'reviewed-turn'}]
})
async function response(profile,{locale='en',reuseProfile=true,at=now,transport='first_party_text'}={}){
 const e={locale,reuseProfile,transport,turns:[],asked:[],protocol:{}}
 await append(e,profile,{memory_enabled:true},async()=>null,{name:{en:'Mira',ru:'Мира',es:'Mira'}},at)
 return e.turns[0].content
}

test('first-party greeting preserves a reviewed trailing exception in RU/EN/ES',async()=>{
 for(const [locale,lead,exception,prefix] of [
  ['ru','Мне помогает спокойный разговор. ','Но прошу без советов и вопросов о семье.',' Вы ранее рассказали: '],
  ['en','A calm conversation helps me. ','But please do not give advice or ask about family.',' You previously shared: '],
  ['es','Me ayuda una conversación tranquila. ','Pero sin consejos ni preguntas sobre la familia.',' Antes compartiste: ']
 ]){
  const value=lead.repeat(Math.ceil(250/lead.length))+exception
  assert.ok(value.length>240&&value.length<=400)
  const actual=await response(reviewed(value),{locale})
  assert.ok(actual.includes(prefix+value+'.'))
  assert.ok(actual.includes(exception))
  const legacy=await response(reviewed(value),{locale,transport:null})
  assert.ok(legacy.includes(prefix+value.slice(0,240)+'.'))
  assert.equal(legacy.includes(exception),false)
 }
})
test('first-party greeting still omits disabled, unconfirmed, cleared and stale references',async()=>{
 const secret='PRIVATE_REVIEWED_SUPPORT'
 const record=reviewed(secret)
 assert.doesNotMatch(await response(record,{reuseProfile:false}),/PRIVATE_REVIEWED_SUPPORT|You previously shared/)
 for(const entry of [{...record.fields.support_preferences,status:'candidate'},
  {...record.fields.support_preferences,status:'cleared',value:null},
  {...record.fields.support_preferences,source:{...record.fields.support_preferences.source,quote:'different source'}}]){
  assert.doesNotMatch(await response({...record,fields:{support_preferences:entry}}),/PRIVATE_REVIEWED_SUPPORT|You previously shared/)
 }
 assert.doesNotMatch(await response(reviewed(secret,'priorities'),{at:now+86400000}),/PRIVATE_REVIEWED_SUPPORT|You previously shared/)
 assert.doesNotMatch(await response(null),/You previously shared/)
})
test('an older v1 archive response remains visible without inventing the new boundary count',()=>{
 const source=readFileSync(new URL('../components/app/coach-archive-quality.jsx',import.meta.url),'utf8')
 const start=source.indexOf('function DialogueObservations('),end=source.indexOf(' return <section',start)
 assert.ok(start>=0&&end>start)
 // Execute the actual presentation eligibility checks, stopping before JSX.
 const observe=runInNewContext(source.slice(start,end)+'return entries\n}\nDialogueObservations',{dialogueCopy:{en:{}}})
 const old={version:'hh-archive-dialogue-observations-v1',status:'observed_only',eligiblePairs:2,
  possibleMultipleQuestions:0,possibleRepeatedQuestions:0,questionOnlyStreaks:0,genericAcknowledgments:1}
 const previous=observe({value:old,locale:'en'})
 assert.equal(previous.length,5)
 assert.equal(previous.some(([key])=>key==='possibleIgnoredBoundaries'),false)
 const current=observe({value:{...old,possibleIgnoredBoundaries:1},locale:'en'})
 assert.equal(current.length,6)
 assert.equal(current.at(-1)[0],'possibleIgnoredBoundaries')
 for(const count of [null,-1,201,'1'])assert.equal(observe({value:{...old,possibleIgnoredBoundaries:count},locale:'en'}),null)
})
