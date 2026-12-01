import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ACQUAINTANCE_STAGES} from '../lib/coaching/coach-acquaintance.mjs'
import {supportsPrivateGeminiLiveModel} from '../lib/coaching/gemini-live-provider.mjs'
import {coachingAllowancePresentation} from '../lib/coaching/coaching-allowance-presentation.mjs'

const source=readFileSync(new URL('../components/app/my-coach-acquaintance-free-pilot.jsx',import.meta.url),'utf8')
function section(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a)
 assert.ok(a>=0&&b>a,'extract a whole production callback')
 return source.slice(a,b)
}
const helpers=Function('ACQUAINTANCE_STAGES','supportsPrivateGeminiLiveModel','coachingAllowancePresentation',
 section('function readPilotReceipt(',['export','default function AcquaintanceFreePilot'].join(' '))+
 'return {readPilotReceipt,readPilotAllowance,presentPilotAllowance}')(
 ACQUAINTANCE_STAGES,supportsPrivateGeminiLiveModel,coachingAllowancePresentation)
const commands=section('  async function start() {','  return <section data-acquaintance-free-pilot>')
const effect=section('  useEffect(() => {\n    const attempt = active.current','  }, [accountId])')
 .slice('  useEffect(() => {'.length)
const snapshot=(extra={})=>({accountId:'owner-a',available:true,remainingSeconds:2700,
 resetAt:'2026-12-02T05:00:00.000Z',timezone:'America/Toronto',busy:true,active:false,...extra})
const pcm='A'.repeat(6400)
function successfulEvents(dailyAllowance){
 const events=[]
 for(const row of ACQUAINTANCE_STAGES){
  events.push({type:'stage',stageId:row.id})
  if(row.id==='support')events.push({type:'interrupted',stageId:row.id})
  events.push({type:'audio',stageId:row.id,audio:{mimeType:'audio/pcm;rate=24000',data:pcm}},
   {type:'turn',stageId:row.id,inputTranscript:'Synthetic question',outputTranscript:'Synthetic answer'})
 }
 events.push({type:'complete',...(dailyAllowance?{dailyAllowance}:{}),receipt:{
  model:'gemini-3.8-live',resumed:true,stages:ACQUAINTANCE_STAGES.map(row=>({
   stageId:row.id,outputBytes:4800,interrupted:row.id==='support',latencyMs:100}))}})
 return events.map(event=>({event}))
}
function mounted(entries,{accountId='owner-a',locale='en'}={}){
 const sim={accountId,now:0,allowance:null,allowanceNow:0,status:'idle',captions:null,receipt:null,
  active:{current:null},accountRef:{current:accountId},previews:[],requests:[],ticks:new Set(),audioContexts:0,stops:0}
 const state={
  setAllowance:value=>{sim.allowance=value},setAllowanceNow:value=>{sim.allowanceNow=value},
  setCaptions:value=>{sim.captions=value},setReceipt:value=>{sim.receipt=value},setStatus:value=>{sim.status=value}}
 class Audio {constructor(){sim.audioContexts++}async resume(){}async close(){}}
 class Player {playing=false;setMuted(){}append(){return true}stop(){sim.stops++}}
 let index=0
 const reader={async read(){
  const item=entries[index++]
  if(!item)return {done:true}
  if(item.at!==undefined)sim.now=item.at
  await item.before?.(sim)
  return item.event?{done:false,value:new TextEncoder().encode(JSON.stringify(item.event)+'\n')}:{done:true}
 },async cancel(){}}
 const bindings={...state,...helpers,ACQUAINTANCE_STAGES,active:sim.active,accountRef:sim.accountRef,accountId,locale,personaId:'mira',
  mutedRef:{current:false},onPreview:value=>sim.previews.push(value),performance:{now:()=>sim.now},
  window:{AudioContext:Audio},GeminiLivePcmPlayer:Player,
  fetch:async(url,init)=>{sim.requests.push({url,init});return {ok:true,status:200,body:{getReader:()=>reader}}},
  TextDecoder,AbortController,
  setInterval:fn=>{sim.ticks.add(fn);return fn},clearInterval:fn=>sim.ticks.delete(fn),
  setTimeout:()=>{throw Error('unexpected drain wait')},clearTimeout:()=>{}}
 const api=Function(...Object.keys(bindings),commands+'return {start,stop}')(...Object.values(bindings))
 sim.start=api.start;sim.stop=api.stop
 // Construct a callable copy of the exact React account-change effect, not a substitute cleanup.
 sim.resetAccount=()=>Function(...Object.keys(bindings),effect)(...Object.values(bindings))
 sim.resetAccount()
 sim.view=(now=sim.allowanceNow,owner=sim.accountRef.current)=>
  helpers.presentPilotAllowance(sim.allowance,owner,locale,now)
 sim.tick=at=>{sim.now=at;for(const fn of sim.ticks)fn()}
 return sim
}

test('daily display is account-bound, bounded and localized, while setup never consumes it',()=>{
 for(const [locale,label] of [['en','Gemini Live Free today'],['ru','Gemini Live Free сегодня'],['es','Gemini Live Free hoy']]){
  const receipt=helpers.readPilotAllowance(snapshot(), 'owner-a',1000)
  const value=helpers.presentPilotAllowance(receipt,'owner-a',locale,60000)
  assert.equal(value.label,label)
  assert.equal(value.remaining,'45:00')
  assert.equal(value.resetAt,snapshot().resetAt)
  assert.ok(value.resetLabel)
  assert.equal(helpers.presentPilotAllowance(receipt,'owner-b',locale,1000),null)
 }
 for(const malformed of [undefined,null,snapshot({accountId:'other'}),snapshot({available:false}),
  snapshot({remainingSeconds:-1}),snapshot({remainingSeconds:2701}),snapshot({remainingSeconds:1.5}),
  snapshot({resetAt:'invalid'}),snapshot({timezone:'invalid-zone'}),snapshot({active:undefined}),
  snapshot({active:true,busy:false}),snapshot({active:false,busy:false})]){
  assert.equal(helpers.readPilotAllowance(malformed,'owner-a',0),null)
 }
})

test('active receipts only reduce a display estimate and later server snapshots replace that estimate',()=>{
 const active=helpers.readPilotAllowance(snapshot({active:true,remainingSeconds:120}), 'owner-a',1000)
 assert.equal(helpers.presentPilotAllowance(active,'owner-a','en',6000).remaining,'1:55')
 assert.equal(helpers.presentPilotAllowance(active,'owner-a','en',999).remaining,'2:00')
 assert.equal(helpers.presentPilotAllowance(active,'owner-a','en',999999).remaining,'0:00')
 const settled=helpers.readPilotAllowance(snapshot({busy:false,active:false,remainingSeconds:117}),'owner-a',7000,true)
 assert.equal(helpers.presentPilotAllowance(settled,'owner-a','en',999999).remaining,'1:57')
 assert.equal(helpers.readPilotAllowance(snapshot({active:true}),'owner-a',7000,true),null)
 assert.equal(helpers.readPilotAllowance(snapshot(),'owner-a',7000,true),null)
})

test('actual started, clock and complete callbacks keep setup, 180-second preview and settled daily balance independent',async()=>{
 const sim=mounted([
  {event:{type:'started',remainingMs:180000,dailyAllowance:snapshot()}},
  {at:5000,before:s=>{s.tick(5000);assert.equal(s.view().remaining,'45:00')},
   event:{type:'clock',remainingMs:180000,dailyAllowance:snapshot({active:true})}},
  {at:6500,before:s=>{s.tick(6500);assert.equal(s.view().remaining,'44:59');assert.equal(s.previews.at(-1).remaining,179)},
   event:{type:'clock',remainingMs:178500,dailyAllowance:snapshot({active:true,remainingSeconds:2698})}},
  ...successfulEvents(snapshot({busy:false,active:false,remainingSeconds:2697}))
 ])
 await sim.start()
 assert.equal(sim.status,'done')
 assert.equal(sim.view(90000).remaining,'44:57')
 assert.equal(sim.view().level,'normal')
 assert.equal(sim.receipt.resumed,true)
 assert.equal(sim.requests.length,1)
 assert.equal(sim.requests[0].init.headers['X-HH-Account-ID'],'owner-a')
 assert.equal(JSON.parse(sim.requests[0].init.body).syntheticAudioConsent,true)
 assert.equal(sim.previews.at(-1).busy,false)
 assert.equal(sim.ticks.size,0)
})

test('actual independent synthetic receipt can omit allowance without fabricating a daily balance',async()=>{
 const sim=mounted([{event:{type:'started',remainingMs:180000}},...successfulEvents()])
 await sim.start()
 assert.equal(sim.status,'done')
 assert.equal(sim.view(),null)
 assert.equal(sim.receipt.stages.length,6)
 assert.equal(sim.ticks.size,0)
})

test('actual error and incomplete closure clear balance rather than claiming a refund',async()=>{
 for(const ending of [[{event:{type:'error',code:'COACHING_FREE_DAILY_LIMIT'}}],[]]){
  const sim=mounted([{event:{type:'started',remainingMs:180000,dailyAllowance:snapshot({active:true,remainingSeconds:90})}},...ending])
  await sim.start()
  assert.equal(sim.view(),null)
  assert.equal(sim.receipt,null)
  assert.ok(['quota','error'].includes(sim.status))
  assert.equal(sim.ticks.size,0)
 }
})

test('actual stop aborts a running attempt and discards late snapshots',async()=>{
 const sim=mounted([{event:{type:'started',remainingMs:180000,dailyAllowance:snapshot({active:true})}},
  {before:s=>s.stop(),event:{type:'clock',remainingMs:179000,dailyAllowance:snapshot({active:true,remainingSeconds:2699})}}])
 await sim.start()
 assert.equal(sim.status,'cancelled')
 assert.equal(sim.view(),null)
 assert.equal(sim.receipt,null)
 assert.equal(sim.requests[0].init.signal.aborted,true)
 assert.equal(sim.ticks.size,0)
})

test('actual account-change cleanup cancels the old attempt and cannot publish old-owner allowance',async()=>{
 const sim=mounted([{event:{type:'started',remainingMs:180000,dailyAllowance:snapshot({active:true})}},
  {before:s=>{
   s.accountRef.current='owner-b'
   assert.equal(s.view(),null,'hide old account even before React effect')
   s.resetAccount()
  },event:{type:'clock',remainingMs:179000,dailyAllowance:snapshot({active:true,remainingSeconds:2699})}}])
 await sim.start()
 assert.equal(sim.status,'idle')
 assert.equal(sim.view(),null)
 assert.equal(sim.active.current,null)
 assert.equal(sim.requests[0].init.signal.aborted,true)
 assert.equal(sim.captions,null)
 assert.equal(sim.receipt,null)
 assert.equal(sim.ticks.size,0)
 const requests=sim.requests.length
 await sim.start()
 assert.equal(sim.requests.length,requests,'stale prior-account click cannot start another request')
})

test('settled display is only published after a complete real receipt and uses the existing three-language presenter',async()=>{
 const sim=mounted([{event:{type:'started',remainingMs:180000,dailyAllowance:snapshot()}},
  {event:{type:'complete',receipt:{model:'gemini-3.8-live',resumed:true,stages:[]},
   dailyAllowance:snapshot({busy:false,active:false,remainingSeconds:2700})}}])
 await sim.start()
 assert.equal(sim.status,'error')
 assert.equal(sim.view(),null)
 assert.equal(sim.receipt,null)
 assert.equal((source.match(/data-acquaintance-free-allowance/g)||[]).length,1)
 assert.match(source,/allowanceView && <p data-acquaintance-free-allowance>/)
 assert.match(source,/<time dateTime=\{allowanceView\.resetAt\}>\{allowanceView\.resetLabel\}<\/time>/)
 assert.match(source,/presentPilotAllowance\(allowance, accountId, locale, allowanceNow\)/)
 assert.doesNotMatch(source,/reserveTrusted|settleTrusted|readCoachingFree/)
})
