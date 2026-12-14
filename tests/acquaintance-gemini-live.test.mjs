import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFile} from 'node:fs/promises'
import {MIRA_RU_LIVE_DELIVERY,approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {authoredAcquaintanceOpening, privateAcquaintanceGeminiConfig, decodeAcquaintancePcm, acquaintanceGeminiLiveTurn} from '../lib/coaching/acquaintance-gemini-live.mjs'

const env = {
  HH_COACH_ACQUAINTANCE_ENABLED: 'true',
  HH_MY_COACH_GEMINI_LIVE_ENABLED: 'true',
  HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED: 'true',
  HH_MY_COACH_GEMINI_SPEND_APPROVED: 'true',
  HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED: 'true',
  HH_GEMINI_API_KEY: 'AIza' + 'synthetic'.repeat(4),
}
const options = {messages:[{role:'system',content:'Synthetic directions'}, {role:'user',content:'Synthetic text'}], personaId:'max', locale:'en'}
function connection(handler){
  const socket = new EventEmitter()
  let stopped = false
  socket.terminate = () => { stopped = true }
  socket.send = value => {
    const frame = JSON.parse(value)
    const receive = message => { if(!stopped) socket.emit('message', Buffer.from(JSON.stringify(message))) }
    if(frame.setup) queueMicrotask(() => receive({setupComplete:{}}))
    handler(frame, receive)
  }
  queueMicrotask(() => socket.emit('open'))
  return socket
}

test('private Gemini requires the existing approvals and rejects the unpaid key',()=>{
  assert.equal(privateAcquaintanceGeminiConfig(env).provider,'gemini_live')
  for(const key of Object.keys(env)) assert.equal(privateAcquaintanceGeminiConfig({...env,[key]:''}),null)
  assert.equal(privateAcquaintanceGeminiConfig({...env,HH_GEMINI_FREE_API_KEY:env.HH_GEMINI_API_KEY}),null)
})

test('voice input admits only canonical bounded PCM',()=>{
  const mimeType='audio/pcm;rate=16000'
  assert.equal(decodeAcquaintancePcm({mimeType,data:'AQA='}).length,2)
  for(const data of ['AA==','AQB=','abc!','',Buffer.alloc(640002).toString('base64')])
    assert.throws(()=>decodeAcquaintancePcm({mimeType,data}))
  assert.throws(()=>decodeAcquaintancePcm({mimeType,data:'AQA=',text:'browser transcript'}))
})

test('Gemini interim or background output cannot finalize a voice turn; a committed provider transcript may arrive after idle',async()=>{
  const frames=[]
  const config=privateAcquaintanceGeminiConfig(env)
  const result=await acquaintanceGeminiLiveTurn(config,{...options,audio:Buffer.alloc(8000),signal:AbortSignal.timeout(2000),
    connectGemini:(url,metadata)=>{
      assert.equal(url.startsWith('wss://generativelanguage.googleapis.com/'),true)
      assert.equal(metadata.headers['x-goog-api-key'],env.HH_GEMINI_API_KEY)
      assert.equal(url.includes(env.HH_GEMINI_API_KEY),false)
      return connection((frame,receive)=>{
        frames.push(frame)
        if(frame.realtimeInput?.activityEnd)queueMicrotask(()=>{
          receive({serverContent:{interimInputTranscription:{text:'wrong'},outputTranscription:{text:'First.'},turnComplete:true,interactionStatus:'IN_PROGRESS'}})
          receive({serverContent:{outputTranscription:{text:'Second.'},turnComplete:true,interactionStatus:'IDLE'}})
          receive({serverContent:{inputTranscription:{text:'Synthetic final voice'}}})
        })
      })
    }})
  assert.equal(result.inputText,'Synthetic final voice')
  assert.equal(result.outputText,'First. Second.')
  assert.equal(frames[0].setup.historyConfig.initialHistoryInClientContent,true)
  assert.equal(frames[1].clientContent.turnComplete,true)
  assert.match(frames[1].clientContent.turns.at(-1).parts[0].text,/NOT HUMAN SPEECH/)
})

test('a profile check can take a reaction before its receipt without confirming a fact',async()=>{
 const frames=[]
 const result=await acquaintanceGeminiLiveTurn(privateAcquaintanceGeminiConfig(env),{...options,
  checkpoint:{id:'focus',field:'focus'},signal:AbortSignal.timeout(2000),
  connectGemini:()=>connection((frame,receive)=>{
   frames.push(frame)
   if(frame.realtimeInput?.text)queueMicrotask(()=>{
    receive({serverContent:{outputTranscription:{text:'You want to make room for both projects.'}}})
    receive({toolCall:{functionCalls:[{id:'check1',name:'check_acquaintance_answer',args:{status:'partial'}}]}})
    receive({serverContent:{turnComplete:true}})
   })
  })})
 const text=frames[0].setup.systemInstruction.parts[0].text
 assert.doesNotMatch(text,/Wait for the tool response before speaking/)
 assert.match(text,/reflect one concrete detail/)
 assert.equal(result.outputText,'You want to make room for both projects.')
 assert.equal(JSON.parse(result.text).answerCheck.status,'partial')
 assert.deepEqual(frames.at(-1).toolResponse.functionResponses[0].response,{received:true,clientConfirmed:false})
})

test('consent revoked while handshaking prevents sending any history, audio or user input',async()=>{
  const frames=[]
  await assert.rejects(acquaintanceGeminiLiveTurn(privateAcquaintanceGeminiConfig(env),{...options,
    authorizeTransport:async()=>{throw Error('CONSENT_REVOKED')},signal:AbortSignal.timeout(2000),
    connectGemini:()=>connection(frame=>frames.push(frame))}))
  assert.equal(frames.length,1)
  assert.ok(frames[0].setup)
})

test('Next loads the native Node websocket transport for private Gemini sessions',async()=>{
  const nextConfig=await readFile(new URL('../next.config.ts',import.meta.url),'utf8')
  const packages=nextConfig.match(/serverExternalPackages:\s*\[([^\]]+)\]/)?.[1] || ''
  assert.match(packages,/["']ws["']/)
})

function syntheticVoiceData(){
 const pcm=Buffer.alloc(9600)
 for(let i=0;i<pcm.length/2;i++)pcm.writeInt16LE(Math.round(120*Math.sin(i*Math.PI/60)),2*i)
 return pcm.toString('base64')
}
test('native opening sends one authorized application cue, no user evidence, and returns verified coach PCM', async () => {
 const line='Как к вам обращаться?',opening={text:line,continuing:false}
 const voice=(text,data=syntheticVoiceData())=>({modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data}}]},outputTranscription:{text},turnComplete:true})
 for(const continuing of [false,true]){
  const frames=[]
  let authorized=0
  const result=await acquaintanceGeminiLiveTurn(privateAcquaintanceGeminiConfig(env),{opening:{...opening,continuing},personaId:'merlin',locale:'ru',signal:AbortSignal.timeout(2000),
   authorizeTransport:async()=>{authorized++},
   connectGemini:()=>connection((frame,receive)=>{
    frames.push(frame)
    if(frame.clientContent){assert.equal(authorized,1);queueMicrotask(()=>receive({serverContent:voice('Как к вам обращаться?')}))}
   })})
  assert.deepEqual(Object.keys(result).sort(),['audio','provider'])
  assert.equal(result.audio.mimeType,'audio/pcm;rate=24000')
  assert.equal(Buffer.from(result.audio.data,'base64').length,9600)
  assert.equal(frames.length,2)
  assert.deepEqual(frames[0].setup.tools,[])
  assert.equal(frames[0].setup.historyConfig,undefined)
  assert.ok(!JSON.stringify(frames[0]).includes(line))
  assert.equal(frames[1].clientContent.turnComplete,true)
  assert.match(frames[1].clientContent.turns[0].parts[0].text,continuing?/APPLICATION CONTINUATION EVENT/:/APPLICATION START EVENT/)
  assert.ok(frames[1].clientContent.turns[0].parts[1].text.includes(line))
 }
 for(const response of [voice('Другое высказывание.'),voice(line,'AQI='),voice(line,Buffer.alloc(9600).toString('base64')),{outputTranscription:{text:line},turnComplete:true}]){
  await assert.rejects(acquaintanceGeminiLiveTurn(privateAcquaintanceGeminiConfig(env),{opening,personaId:'merlin',locale:'ru',signal:AbortSignal.timeout(2000),
   authorizeTransport:async()=>{},connectGemini:()=>connection((frame,receive)=>{
    if(frame.clientContent)queueMicrotask(()=>receive({serverContent:response}))
   })}),/GEMINI_LIVE_UNAVAILABLE/)
 }
})

test('spoken AI disclosure variants apply only to the fixed welcome, never to the client wording',async()=>{
 const config=privateAcquaintanceGeminiConfig(env)
 async function speak(expected,actual,locale,coachName){
  return acquaintanceGeminiLiveTurn(config,{opening:{text:expected,continuing:false,coachName},personaId:'merlin',locale,signal:AbortSignal.timeout(2000),
   authorizeTransport:async()=>{},connectGemini:()=>connection((frame,receive)=>{
    if(frame.clientContent)queueMicrotask(()=>receive({serverContent:{outputTranscription:{text:actual},turnComplete:true,
     modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:syntheticVoiceData()}}]}}}))
   })})
 }
 const expected='Hello! I am Merlin, an AI coach. Is AI your preferred name?'
 const accepted="Hello! I'm Merlin, an A.I. coach. Is AI your preferred name?"
 assert.ok((await speak(expected,accepted,'en','Merlin')).audio)
 await assert.rejects(speak(expected,accepted.replace('Is AI','Is A.I.'),'en','Merlin'))
 await assert.rejects(speak(expected,accepted.replace('Merlin','Max'),'en','Merlin'))
 const legacy='Здравствуйте! Я Мерлин, AI-коуч. Как к вам обращаться?'
 assert.ok((await speak(legacy,legacy.replace('AI','эй-ай'),'ru','Мерлин')).audio)
 await assert.rejects(speak(legacy,legacy.replace('вам','ним'),'ru','Мерлин'))
})

test('unpaid course voice uses only the authored question catalog and carries no client context, history or audio',async()=>{
 const config={provider:'gemini_live_free',apiKey:'synthetic',model:'gemini-3.1-flash-live-preview'}
 const frames=[]
 const fixture={locale:'en',personaId:'mira',questionId:'Q01',country:'CA',greet:false,
  messages:[{role:'user',content:'Private household detail'}],opening:{text:'Private household detail'},audio:Buffer.from('Private household detail'),
  authorizeTransport:async()=>{},connectGemini:()=>connection((frame,receive)=>{
   frames.push(frame)
   if(frame.clientContent)receive({serverContent:{turnComplete:true,outputTranscription:{text:'What would you like me to call you?'},
    modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:syntheticVoiceData()}}]}}})
  })}
 const rendered=await authoredAcquaintanceOpening(config,fixture)
 assert.ok(rendered.audio?.data)
 assert.equal(frames.length,2)
 assert.match(JSON.stringify(frames),/What would you like me to call you/)
 assert.doesNotMatch(JSON.stringify(frames),/Private household detail|realtimeInput|historyConfig|inputAudioTranscription|functionDeclarations/)
 await assert.rejects(authoredAcquaintanceOpening(config,{...fixture,questionId:'Private household detail'}))
 for(const country of ['GB','CH','FR','RU',null])await assert.rejects(authoredAcquaintanceOpening(config,{...fixture,country}))
 assert.equal(frames.length,2)
 await assert.rejects(acquaintanceGeminiLiveTurn(config,options))
})


test('Mira Russian acquaintance live turn uses the same voice direction before any user input',async()=>{
 const frames=[]
 await assert.rejects(acquaintanceGeminiLiveTurn(privateAcquaintanceGeminiConfig(env),{...options,personaId:'mira',locale:'ru',
  authorizeTransport:async()=>{throw Error('CONSENT_REVOKED')},signal:AbortSignal.timeout(2000),
  connectGemini:()=>connection(frame=>frames.push(frame))}))
 assert.equal(frames.length,1)
 assert.equal(frames[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Erinome')
 assert.ok(frames[0].setup.systemInstruction.parts[0].text.includes(MIRA_RU_LIVE_DELIVERY))
 assert.deepEqual(frames[0].setup.inputAudioTranscription,{languageCodes:['ru-RU']})
})


test('all public RU/EN acquaintance conversations lock presentation voice and language before input',async()=>{
 for(const personaId of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en']){
  const frames=[]
  await assert.rejects(acquaintanceGeminiLiveTurn(privateAcquaintanceGeminiConfig(env),{...options,personaId,locale,
   authorizeTransport:async()=>{throw Error('CONSENT_REVOKED')},signal:AbortSignal.timeout(2000),connectGemini:()=>connection(frame=>frames.push(frame))}))
  assert.equal(frames.length,1)
  assert.equal(frames[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,approvedGeminiVoice(personaId,locale))
  assert.match(frames[0].setup.systemInstruction.parts[0].text,/PRESENTATION VOICE CONTINUITY/)
  assert.deepEqual(frames[0].setup.inputAudioTranscription,{languageCodes:[locale==='ru'?'ru-RU':'en-US']})
 }
})
