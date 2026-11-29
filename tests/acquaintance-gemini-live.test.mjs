import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFile} from 'node:fs/promises'
import {privateAcquaintanceGeminiConfig, decodeAcquaintancePcm, acquaintanceGeminiLiveTurn} from '../lib/coaching/acquaintance-gemini-live.mjs'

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
