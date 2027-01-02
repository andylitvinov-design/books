import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {geminiLivePcmMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {connectClarityBrowserRelay} from '../lib/coaching/clarity-relay-client.mjs'
import {ACQUAINTANCE_LIVE_FACT_TOOL,acquaintanceScenario} from '../lib/coaching/coach-acquaintance.mjs'
import {ACQUAINTANCE_V5_SCENARIO_VERSION} from '../lib/coaching/acquaintance-v5-scenario.mjs'

const {bindAcquaintanceLiveConnection,readAcquaintanceRelayEntry}=await import('../lib/coaching/acquaintance-live-connection.mjs')
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`
const owner=id(1),encounterId=id(2)
const entry={type:'hh_acquaintance_enter',accountId:owner,encounterId,personaId:'mira',locale:'en'}
const pcm=geminiLivePcmMessage(Uint8Array.of(1,2,3,4))
const settle=()=>new Promise(resolve=>setImmediate(resolve))

class Socket extends EventEmitter {
 constructor(){super();this.readyState=1;this.bufferedAmount=0;this.sent=[]}
 send(raw){this.sent.push(JSON.parse(raw))}
 receive(value){this.emit('message',Buffer.from(JSON.stringify(value)))}
 close(code){if(this.readyState===3)return;this.readyState=3;this.emit('close',code)}
}

test('entry is scoped to the authenticated owner, encounter, persona and locale',()=>{
 assert.deepEqual(readAcquaintanceRelayEntry(JSON.stringify(entry),owner),{encounterId,personaId:'mira',locale:'en'})
 for(const extra of [{accountId:id(3)},{deadlineAt:3000},{token:'bad'},{locale:'no'},{personaId:'invalid'}])
  assert.throws(()=>readAcquaintanceRelayEntry(JSON.stringify({...entry,...extra}),owner))
})

function fixture(history=[],options={}){
 const client=new Socket(),provider=new Socket(),turns=[],ends=[],releases=[]
 let revoked=false,at=2000
 const {selectQuestion,...overrides}=options
 const binding={encounterId,locale:'en',deadlineAt:182000,revision:0,preferredName:'Maya',continuing:history.length>0,history,setup:{setup:{type:'synthetic'}},...overrides}
 const relay=bindAcquaintanceLiveConnection({client,provider,binding,clock:()=>at,selectQuestion,
  authorize:async()=>{if(revoked)throw Error('CONSENT_REVOKED');return binding},
  recordTurn:async turn=>{turns.push(turn);return {encounter:{revision:turn.revision+1}}},
  finishEncounter:async()=>{ends.push(at)},
  releaseConnection:async receipt=>{releases.push(receipt)},
 })
 return {client,provider,turns,ends,releases,relay,revoke:()=>{revoked=true;at+=3000},advance:value=>{at=value}}
}

test('one native connection forwards PCM and streams Google audio while persisting committed transcripts',async()=>{
 const f=fixture()
 assert.deepEqual(f.provider.sent,[{setup:{type:'synthetic'}}])
 f.client.receive(pcm)
 assert.equal(f.provider.sent.length,1)
 f.provider.receive({setupComplete:{}});await settle()
 assert.equal(f.client.sent[0].type,'hh_acquaintance_active')
 assert.match(JSON.stringify(f.provider.sent[1]),/Maya/)
 f.client.receive(pcm)
 assert.deepEqual(f.provider.sent.at(-1),pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'I moved to a quieter apartment.'}}})
 const spoken={modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]},outputTranscription:{text:'What feels different there?'}}
 f.provider.receive({serverContent:spoken})
 assert.deepEqual(f.client.sent.at(-1),{serverContent:spoken})
 assert.equal(f.turns.length,0)
 f.provider.receive({serverContent:{turnComplete:true}});await settle()
 assert.equal(f.turns[0].input,'I moved to a quieter apartment.')
 assert.equal(f.turns[0].output,'What feels different there?')
 assert.deepEqual(f.client.sent.at(-1),{type:'hh_acquaintance_committed',encounterId,revision:1})
 assert.equal(Object.hasOwn(f.turns[0],'audio'),false)
 await f.relay.close()
 assert.deepEqual(f.ends,[])
})

test('native relay cannot turn a provider-only caption or silent PCM into client evidence',async t=>{
 const f=fixture()
 t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 for(const packet of [null,geminiLivePcmMessage(new Uint8Array(320)),pcm]){
  if(packet)f.client.receive(packet)
  if(packet===pcm)f.advance(10001)
  f.provider.receive({serverContent:{inputTranscription:{text:'No rush.'},interimInputTranscription:{text:'No'},
   outputTranscription:{text:'No rush.'},turnComplete:true}})
  await settle()
 }
 assert.deepEqual(f.turns.map(({input,output})=>[input,output]),Array.from({length:3},()=>['','No rush.']))
 assert.equal(f.client.sent.some(packet=>packet.serverContent?.inputTranscription||packet.serverContent?.interimInputTranscription),false)
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:true},turnComplete:true}})
 await settle()
 assert.equal(f.provider.readyState,1)
 assert.deepEqual(f.ends,[])
 f.client.receive(pcm);await settle()
 f.provider.receive({serverContent:{inputTranscription:{text:'I would like to continue.'},turnComplete:true}})
 await settle()
 assert.equal(f.turns.at(-1).input,'I would like to continue.')
 f.provider.receive({serverContent:{inputTranscription:{text:'I would like to continue.'},turnComplete:true}})
 await settle()
 assert.equal(f.turns.filter(turn=>turn.input).length,1)
})

test('revocation stops PCM and the hard deadline finalizes with no late turns',async()=>{
 const revoked=fixture()
 revoked.provider.receive({setupComplete:{}});await settle()
 revoked.revoke();revoked.client.receive(pcm);await settle()
 assert.equal(revoked.provider.readyState,3)
 assert.equal(revoked.provider.sent.some(frame=>frame.realtimeInput),false)
 assert.deepEqual(revoked.ends,[])
 const timed=fixture()
 timed.provider.receive({setupComplete:{}});await settle()
 timed.advance(182000);timed.provider.receive({serverContent:{turnComplete:true}});await settle()
 assert.equal(timed.provider.readyState,3)
 assert.deepEqual(timed.ends,[182000])
 assert.deepEqual(timed.turns,[])
})

test('a committed spoken stop closes the upstream and skips further coaching',async()=>{
 const f=fixture()
 f.provider.receive({setupComplete:{}});await settle()
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:false}}})
 assert.equal(f.provider.readyState,1)
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:true},outputTranscription:{text:'Another question?'}}})
 await settle()
 assert.equal(f.provider.readyState,3)
 assert.deepEqual(f.turns.map(({input,output})=>[input,output]),[['Please stop','']])
 assert.equal(f.client.sent.some(item=>item.serverContent?.outputTranscription),false)
 assert.equal(f.client.sent.at(-1).reason,'stopped')
})

test('native acquaintance keeps noise and wrong-language speech out of the private encounter',async t=>{
 for(const mode of ['no mic','silence','wrong language']){
  const f=fixture();t.after(()=>f.relay.close())
  f.provider.receive({setupComplete:{}});await settle()
  if(mode==='silence')f.client.receive(geminiLivePcmMessage(new Uint8Array(640)))
  if(mode==='wrong language')f.client.receive(pcm)
  f.provider.receive({serverContent:{inputTranscription:{text:'Eu não quero isso.',languageCode:'pt-BR',finished:true},turnComplete:true}})
  await settle()
  assert.deepEqual(f.turns,[])
 }
})

test('reconnect supplies authorized recent encounter text only after setup and preserves the deadline',async t=>{
 const history=[{role:'user',parts:[{text:'I have just moved.'}]},{role:'model',parts:[{text:'What changed for you?'}]}]
 const f=fixture(history)
 t.after(()=>f.relay.close())
 assert.equal(f.provider.sent.length,1)
 assert.doesNotMatch(JSON.stringify(f.provider.sent[0]),/just moved/)
 f.provider.receive({setupComplete:{}});await settle()
 assert.deepEqual(f.provider.sent[1].clientContent.turns.slice(0,2),history)
 assert.match(f.provider.sent[1].clientContent.turns.at(-1).parts[0].text,/Continue the same acquaintance/)
 assert.equal(f.client.sent[0].deadlineAt,182000)
})

test('browser reuses the same relay, only opens the mic after the bound ACK, and stops explicitly',()=>{
 const sockets=[]
 class BrowserSocket extends Socket{
  constructor(url){super();this.url=url;sockets.push(this)}
  receive(value){this.onmessage({data:JSON.stringify(value)})}
 }
 const deadlineAt=Date.now()+180000,controls=[],output=[],closed=[]
 const call=connectClarityBrowserRelay({selection:{mode:'acquaintance',accountId:owner,encounterId,personaId:'mira',locale:'en',deadlineAt},
  explicitPlay:true,isForeground:()=>true,onClock:frame=>{controls.push(frame);return true},onProvider:frame=>output.push(JSON.parse(frame)),
  onClosed:receipt=>closed.push(receipt),origin:'https://holistichouse.vercel.app',WebSocketImpl:BrowserSocket})
 const [socket]=sockets
 assert.equal(socket.url,'wss://holistichouse.vercel.app/api/app/my-coach/live-relay')
 socket.onopen();assert.deepEqual(socket.sent,[entry]);assert.equal(call.sendAudio(pcm),false)
 socket.receive({type:'hh_acquaintance_active',encounterId,deadlineAt,revision:0})
 assert.equal(call.sendAudio(pcm),true)
 socket.receive({serverContent:{outputTranscription:{text:'Hello!'}}})
 assert.deepEqual(output,[{serverContent:{outputTranscription:{text:'Hello!'}}}])
 assert.equal(call.finish(),true);assert.equal(call.sendAudio(pcm),false)
 assert.deepEqual(socket.sent.at(-1),{type:'hh_acquaintance_stop'})
 socket.receive({type:'hh_acquaintance_ended',encounterId,reason:'stopped',revision:1})
 assert.deepEqual(controls.map(frame=>frame.status),['active','stopped'])
 assert.equal(closed[0].terminalVerified,true)
})


test('the receiving coach keeps the conversation open without claiming the earlier exchange',async()=>{
 const f=fixture([],{continuing:true,coachHandoff:true,nextQuestion:{id:'Q01.1',question:'What should I call you?',pending:true}})
 try{
  f.provider.receive({setupComplete:{}});await settle()
  const opening=f.provider.sent[1].clientContent.turns.at(-1).parts[0].text
  assert.match(opening,/earlier part was with another AI coach/)
  assert.match(opening,/without repeating its opening/)
  assert.match(opening,/A question is already pending/)
 }finally{await f.relay.close()}
})

test('v5 relay accepts a sparse fact batch beyond four while the legacy limit stays in force',async()=>{
 const fields=[...new Set(acquaintanceScenario('en',ACQUAINTANCE_V5_SCENARIO_VERSION).questions.map(row=>row.field))]
 assert.equal(fields.length,22)
 const facts=fields.map(field=>({field,evidenceQuote:'synthetic',normalizedValue:'synthetic'}))
 for(const [scenarioVersion,offered,allowed] of [
  [ACQUAINTANCE_V5_SCENARIO_VERSION,facts,true],
  [ACQUAINTANCE_V5_SCENARIO_VERSION,[...facts,facts[0]],false],
  [undefined,facts.slice(0,5),false],
 ]){
  const f=fixture([],{scenarioVersion})
  try{
   f.provider.receive({setupComplete:{}});await settle()
   f.client.receive(pcm)
   f.provider.receive({serverContent:{inputTranscription:{text:'Synthetic spoken response.'}}})
   f.provider.receive({toolCall:{functionCalls:[{id:'facts',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts:offered}}]}})
   f.provider.receive({serverContent:{outputTranscription:{text:'Thank you.'},turnComplete:true}})
   await settle()
   if(allowed)assert.deepEqual(f.turns[0]?.proposals,offered)
   else assert.equal(f.turns.length,0)
  }finally{await f.relay.close()}
 }
})

test('v5 chooses the next question in the tool response after grounded input arrives',async()=>{
 const observed=[]
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION,
  selectQuestion:async turn=>{
   observed.push(turn)
   return {id:'Q03.1',question:'How do you prefer us to talk?',pending:false}
  }})
 const facts=[{field:'occupation',evidenceQuote:'I teach music',normalizedValue:'I teach music'}]
 const answer=()=>f.provider.sent.find(frame=>frame.toolResponse)?.toolResponse.functionResponses[0].response
 try{
  f.provider.receive({setupComplete:{}});await settle()
  f.client.receive(pcm)
  f.provider.receive({toolCall:{functionCalls:[{id:'next',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts}}]}})
  f.provider.receive({serverContent:{interimInputTranscription:{text:'partial speech'}}})
  await settle()
  assert.equal(answer(),undefined)
  f.provider.receive({serverContent:{inputTranscription:{text:'I teach music.'}}})
  await settle()
  assert.deepEqual(observed.map(({input,proposals,revision})=>({input,proposals,revision})),[{input:'I teach music.',proposals:facts,revision:0}])
  assert.deepEqual(answer(),{received:true,clientConfirmed:false,nextQuestion:'How do you prefer us to talk?'})
  assert.equal(f.turns.length,0)
  f.provider.receive({serverContent:{outputTranscription:{text:'How do you prefer us to talk?'},turnComplete:true}})
  await settle()
  assert.equal(f.turns.length,1)
  assert.equal(f.provider.sent.filter(frame=>frame.clientContent).length,1)
 }finally{await f.relay.close()}
})

test('v5 rechecks caption ownership before returning an asynchronous question',async t=>{
 let finish
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION,
  selectQuestion:()=>new Promise(resolve=>{finish=resolve})})
 t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'I teach music.',finished:true}}})
 f.provider.receive({toolCall:{functionCalls:[{id:'delayed',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts:[]}}]}})
 await settle()
 assert.equal(typeof finish,'function')
 f.advance(10001)
 finish({id:'Q02.1',question:'Obsolete question?',pending:false})
 await settle()
 assert.equal(f.provider.sent.at(-1).toolResponse.functionResponses[0].response.nextQuestion,null)
})

test('an interrupted v5 tool cannot authorize a question from an obsolete turn',async()=>{
 let finish,started=0
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION,
  selectQuestion:()=>{started++;return new Promise(resolve=>{finish=resolve})}})
 try{
  f.provider.receive({setupComplete:{}});await settle()
  f.client.receive(pcm)
  f.provider.receive({serverContent:{inputTranscription:{text:'Some information.'}}})
  f.provider.receive({toolCall:{functionCalls:[{id:'old',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts:[]}}]}})
  await settle()
  assert.equal(started,1)
  f.provider.receive({toolCallCancellation:{ids:['old']}})
  f.provider.receive({serverContent:{interrupted:true,turnComplete:true}})
  finish({id:'Q02.1',question:'Obsolete question?',pending:false})
  await settle()
  assert.equal(f.provider.sent.some(frame=>frame.toolResponse),false)
 }finally{await f.relay.close()}
})

test('a v5 tool with no captured transcript yields no new question and keeps the relay open',async()=>{
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION,
  selectQuestion:()=>assert.fail('missing transcript reached the selector')})
 try{
  f.provider.receive({setupComplete:{}});await settle()
  f.provider.receive({toolCall:{functionCalls:[{id:'missing',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts:[]}}]}})
  await new Promise(resolve=>setTimeout(resolve,280))
  assert.deepEqual(f.provider.sent.at(-1).toolResponse.functionResponses[0].response,{
   received:true,clientConfirmed:false,nextQuestion:null,
  })
  assert.equal(f.client.readyState,1)
 }finally{await f.relay.close()}
})

test('v5 pairs late committed speech and facts with the completed reply',async t=>{
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION})
 t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.client.receive(pcm)
 const facts=[{field:'occupation',evidenceQuote:'I teach music',normalizedValue:'I teach music'}]
 f.provider.receive({toolCall:{functionCalls:[{id:'late',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts}}]}})
 const reply={outputTranscription:{text:'Thank you for telling me.'},turnComplete:true}
 f.provider.receive({serverContent:reply})
 await settle()
 assert.deepEqual(f.client.sent.at(-1),{serverContent:reply})
 assert.equal(f.turns.length,0)
 f.provider.receive({serverContent:{interimInputTranscription:{text:'I teach'}}})
 await settle()
 assert.equal(f.turns.length,0)
 f.provider.receive({serverContent:{inputTranscription:{text:'I teach music.',finished:true}}})
 await settle()
 assert.deepEqual(f.turns.map(({input,output,proposals,revision})=>({input,output,proposals,revision})),[
  {input:'I teach music.',output:'Thank you for telling me.',proposals:facts,revision:0},
 ])
})

test('v5 keeps an untranscribed reply separate when the next voice activity starts',async t=>{
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION})
 t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.client.receive(pcm)
 f.provider.receive({voiceActivity:{type:'ACTIVITY_START'}})
 f.provider.receive({serverContent:{outputTranscription:{text:'First reply.'},turnComplete:true}})
 await settle()
 assert.equal(f.turns.length,0)
 f.client.receive(pcm)
 f.provider.receive({voiceActivity:{type:'ACTIVITY_START'}})
 f.provider.receive({serverContent:{inputTranscription:{text:'Second answer.',finished:true}}})
 f.provider.receive({serverContent:{outputTranscription:{text:'Second reply.'},turnComplete:true}})
 await settle()
 assert.deepEqual(f.turns.map(({input,output})=>[input,output]),[
  ['','First reply.'],['Second answer.','Second reply.'],
 ])
})

test('a delayed v5 stop is committed without the coach reply and ends the session',async t=>{
 const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION})
 t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.client.receive(pcm)
 f.provider.receive({serverContent:{interimInputTranscription:{text:'Please'}}})
 f.provider.receive({serverContent:{outputTranscription:{text:'Another question?'},turnComplete:true}})
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:true}}})
 await settle()
 assert.deepEqual(f.turns.map(({input,output})=>[input,output]),[['Please stop','']])
 assert.equal(f.client.sent.at(-1).reason,'stopped')
})

test('v5 saves only the coach reply when speech stays missing through the grace period or explicit Stop',async t=>{
 for(const stop of [false,true]){
  const f=fixture([],{scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION})
  t.after(()=>f.relay.close())
  f.provider.receive({setupComplete:{}});await settle()
  f.provider.receive({toolCall:{functionCalls:[{id:'no-transcript',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{
   facts:[{field:'occupation',evidenceQuote:'I teach music',normalizedValue:'I teach music'}],
  }}]}})
  f.provider.receive({serverContent:{outputTranscription:{text:'Thank you.'},turnComplete:true}})
  if(stop)f.client.receive({type:'hh_acquaintance_stop'})
  else await new Promise(resolve=>setTimeout(resolve,280))
  await settle()
  assert.deepEqual(f.turns.map(({input,output,proposals})=>[input,output,proposals]),[['','Thank you.',[]]])
  if(stop)assert.equal(f.client.sent.at(-1).reason,'stopped')
 }
})

test('account quota stops the relay at its earlier deadline without changing encounter identity',async()=>{
 const f=fixture([],{providerDeadlineAt:4000,dailyAllowanceDeadlineAtMs:4000})
 f.provider.receive({setupComplete:{}});await settle()
 assert.equal(f.client.sent[0].deadlineAt,182000)
 f.advance(4000)
 f.client.receive(pcm)
 await f.relay.close()
 assert.equal(f.provider.sent.some(frame=>frame.realtimeInput),false)
 assert.equal(f.client.sent.at(-1).reason,'time_limit')
 assert.deepEqual(f.client.sent.filter(packet=>packet.type==='hh_coaching_allowance').map(packet=>packet.level),['critical','empty'])
 assert.deepEqual(f.releases,[{elapsedMs:2000}])
})

test('an abnormal close never refunds active allowance',async()=>{
 const f=fixture([],{providerDeadlineAt:6000})
 f.provider.receive({setupComplete:{}});await settle()
 f.advance(3000)
 f.provider.close(1006)
 await f.relay.close()
 assert.deepEqual(f.releases,[null])
})

test('voice-like leakage before a delayed coach caption cannot be confirmed as client evidence',async t=>{
 const f=fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]}}})
 f.client.receive(pcm);await settle()
 f.provider.receive({serverContent:{inputTranscription:{text:'No rush.',finished:true},outputTranscription:{text:'No rush.'},turnComplete:true}})
 await settle()
 assert.deepEqual(f.turns.map(({input,output})=>[input,output]),[['','No rush.']])
 assert.equal(f.client.sent.some(p=>p.serverContent?.inputTranscription?.text==='No rush.'),false)
})
test('real distinct client barge-in during captioned coach audio remains valid',async t=>{
 const f=fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]},outputTranscription:{text:'No rush.'}}})
 f.client.receive(pcm);await settle()
 f.provider.receive({serverContent:{interrupted:true,inputTranscription:{text:'I need a moment to think.',finished:true},turnComplete:true}})
 await settle()
 assert.equal(f.turns.at(-1).input,'I need a moment to think.')
})
test('uncaptioned coach audio echo cannot fake a spoken Stop; explicit button still works',async t=>{
 const f=fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]}}})
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'Please stop',finished:true},outputTranscription:{text:'Please stop'},turnComplete:true}})
 await settle()
 assert.equal(f.provider.readyState,1)
 assert.equal(f.turns.at(-1).input,'')
 f.client.receive({type:'hh_acquaintance_stop'});await settle()
 assert.equal(f.provider.readyState,3)
 assert.equal(f.client.sent.at(-1).reason,'stopped')
})
test('unknown-overlap rejection resets for the next independent genuine client turn',async t=>{
 const f=fixture();t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]}}})
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'No rush.',finished:true},outputTranscription:{text:'No rush.'},turnComplete:true}});await settle()
 f.client.receive(pcm)
 f.provider.receive({serverContent:{inputTranscription:{text:'I want to continue.',finished:true},turnComplete:true}});await settle()
 assert.deepEqual(f.turns.map(({input})=>input),['','I want to continue.'])
 assert.ok(f.client.sent.some(p=>p.serverContent?.inputRejected===true))
})
test('adaptive grace-period speech overlap remains scoped to the following turn',async t=>{
 const f=fixture([], {scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION});t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 // Real initial mic input was never transcribed; provider audio arrived without caption.
 f.client.receive(pcm)
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]},turnComplete:true}})
 f.client.receive(pcm)
 f.provider.receive({voiceActivity:{type:'ACTIVITY_START'}})
 f.provider.receive({serverContent:{inputTranscription:{text:'No rush.',finished:true},outputTranscription:{text:'No rush.'},turnComplete:true}})
 await new Promise(resolve=>setTimeout(resolve,300));await settle()
 assert.equal(f.turns.filter(t=>t.input).length,0)
 assert.ok(f.turns.some(t=>t.output==='No rush.'))
})
test('v5 uncaptioned playback echo cannot ground a fact or advance the question',async t=>{
 let selected=0
 const f=fixture([], {scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION,selectQuestion:async()=>{selected++;return {question:'Next question?',pending:false}}});t.after(()=>f.relay.close())
 f.provider.receive({setupComplete:{}});await settle()
 f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]}}})
 f.client.receive(pcm)
 f.provider.receive({toolCall:{functionCalls:[{id:'echo',name:ACQUAINTANCE_LIVE_FACT_TOOL,args:{facts:[{field:'occupation',evidenceQuote:'I teach music',normalizedValue:'I teach music'}]}}]}})
 f.provider.receive({serverContent:{inputTranscription:{text:'I teach music.',finished:true},outputTranscription:{text:'I teach music.'}}})
 await new Promise(resolve=>setTimeout(resolve,300));await settle()
 assert.equal(selected,0)
 const receipt=f.provider.sent.find(x=>x.toolResponse)
 assert.equal(receipt.toolResponse.functionResponses[0].response.nextQuestion,null)
 f.provider.receive({serverContent:{turnComplete:true}})
 await new Promise(resolve=>setTimeout(resolve,300));await settle()
 assert.deepEqual(f.turns.map(t=>[t.input,t.proposals]),[['',[]]])
})
test('known coach caption carried across adaptive grace rejects echo but retains distinct new speech',async t=>{
 for(const next of ['No rush.','I want to continue.']){
  const f=fixture([], {scenarioVersion:ACQUAINTANCE_V5_SCENARIO_VERSION});t.after(()=>f.relay.close())
  f.provider.receive({setupComplete:{}});await settle()
  f.client.receive(pcm)
  f.provider.receive({serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AQI='}}]},outputTranscription:{text:'No rush.'},turnComplete:true}})
  f.client.receive(pcm)
  f.provider.receive({voiceActivity:{type:'ACTIVITY_START'}})
  f.provider.receive({serverContent:{inputTranscription:{text:next,finished:true},turnComplete:true}})
  await new Promise(resolve=>setTimeout(resolve,300));await settle()
  assert.deepEqual(f.turns.filter(t=>t.input).map(t=>t.input),next==='No rush.'?[]:[next])
 }
})
