import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {firstCoachEarlySentence,approveCoachEarlySentence} from '../lib/coaching/coach-early-speech.mjs'
import {coachRequestSignal,readCoachTurnStream} from '../lib/coaching/coach-stream-client.mjs'
const src=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('early Groq voice requires a complete short sentence',()=>{
  assert.equal(firstCoachEarlySentence('Мне понятно ваше желание'),'')
  assert.equal(firstCoachEarlySentence('Я слышу, насколько это важно для вас. Что вы уже пробовали?'),
    'Я слышу, насколько это важно для вас.')
  assert.equal(firstCoachEarlySentence('Слишком коротко.'),'')
  assert.equal(firstCoachEarlySentence('Это плохая\nстрока для голоса. Следом'),'')
  assert.equal(firstCoachEarlySentence('Промпт с \x60кодом\x60 не озвучиваем. Следом'),'')
})
test('Director can approve, rewrite or veto an early phrase without another model call',()=>{
  let parsed=0,guarded=0
  const args={
    draft:'Я слышу, насколько это важно для вас. Что вы уже пробовали?',
    input:{message:'Это важно для меня.'},directive:{methodId:'grow',stage:'reality'},
    parseReply:raw=>{parsed++;return {mode:'ai',message:JSON.parse(raw).message}},
    enforceDirective:value=>{guarded++;return value}
  }
  assert.equal(approveCoachEarlySentence(args),'Я слышу, насколько это важно для вас.')
  assert.equal(parsed,1);assert.equal(guarded,1)
  assert.equal(approveCoachEarlySentence({...args,enforceDirective:()=>({mode:'ai',message:'Другая фраза.'})}),'')
  assert.equal(approveCoachEarlySentence({...args,parseReply:()=>{throw Error('unsafe')}}),'')
})
const sse=blocks=>new Response(new TextEncoder().encode(blocks.map(x=>'data: '+JSON.stringify(x)+'\n\n').join('')),{
  headers:{'Content-Type':'text/event-stream; charset=utf-8'}
})
test('browser receives approved phrase before final reviewed result',async()=>{
  const approved='Я слышу, насколько это важно для вас.'
  const preview=[];const phrases=[]
  const response=sse([
    {type:'delta',value:approved+' '},
    {type:'approved_phrase',value:approved},
    {type:'delta',value:'Что вы уже пробовали?'},
    {type:'result',result:{mode:'ai',message:approved+' Что вы уже пробовали?',approvedSpokenPrefix:approved}}
  ])
  const result=await readCoachTurnStream(response,{
    onPreview:value=>preview.push(value),onApprovedPhrase:value=>phrases.push(value)
  })
  assert.deepEqual(phrases,[approved])
  assert.equal(result.approvedSpokenPrefix,approved)
  assert.equal(preview.at(-1),'')
})
test('a reviewed reply does not wait on a stalled stream close',async()=>{
  let cancelled=0
  const result={mode:'ai',message:'I hear you.'}
  const response=new Response(new ReadableStream({
    start(controller){controller.enqueue(new TextEncoder().encode('data: '+JSON.stringify({type:'result',result})+'\n\n'))},
    cancel(){cancelled++;return new Promise(()=>{})}
  }),{headers:{'Content-Type':'text/event-stream'}})
  const reply=await Promise.race([readCoachTurnStream(response),new Promise(resolve=>setImmediate(()=>resolve(null)))])
  assert.deepEqual(reply,result)
  assert.equal(cancelled,1)
  assert.equal(response.body.locked,false)
})
test('a deadline cancels a pending stream read and never promotes preview to an answer',async()=>{
  const controller=new AbortController(),seen=[]
  let cancelled=0
  const response=new Response(new ReadableStream({
    start(c){c.enqueue(new TextEncoder().encode('data: {"type":"delta","value":"preview"}\n\n'))},
    cancel(){cancelled++;return new Promise(()=>{})}
  }),{headers:{'Content-Type':'text/event-stream'}})
  const reply=readCoachTurnStream(response,{signal:coachRequestSignal(22000,controller.signal),onPreview:x=>seen.push(x)})
  await new Promise(resolve=>setImmediate(resolve))
  controller.abort()
  await assert.rejects(reply,/COACH_STREAM_ABORTED/)
  assert.deepEqual(seen,['preview',''])
  assert.equal(cancelled,1)
  assert.equal(response.body.locked,false)
})
test('a slow model recheck releases the current turn once, then enables only future turns',async()=>{
  const ui=src('components/my-coach-live-dialogue.jsx')
  const body=ui.slice(ui.indexOf('  async function retryCoachModelAfterOutage()'),ui.indexOf('  // The first-party archive and provider consent'))
  const modelProbeRef={current:{controller:null,lastAttempt:0}},calls=[],states=[]
  let release,finish
  const env={
    prepareTextModel:true,authRequired:false,modelProbeRef,coachModelProbeRetryAllowed:()=>true,readiness:{status:'unavailable'},
    setTimeout(fn,delay){assert.equal(delay,2000);release=fn},clearTimeout(){},coachRequestSignal,
    fetch:(url,options)=>new Promise(resolve=>{calls.push([url,options.body]);finish=resolve}),
    setReadiness:s=>states.push(s.status),setStreamingReady:s=>states.push(s)
  }
  const retry=new Function(...Object.keys(env),body+';return retryCoachModelAfterOutage')(...Object.values(env))
  const turn=retry()
  release()
  assert.equal(await turn,false)
  assert.equal(await retry(),false,'the same pending probe cannot run twice')
  assert.deepEqual(states,[])
  finish(Response.json({schema:'HH_COACHING_BRAIN_PROBE_V1',status:'verified',privacyRouting:'account_zdr_owner_confirmed'}))
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(states,['verified',true])
  assert.equal(modelProbeRef.current.controller,null)
  assert.deepEqual(calls,[['/api/app/my-coach/probe','{}']])
})
test('malformed or duplicate early events cannot start speech',async()=>{
  const phrase='Я слышу, насколько это важно для вас.'
  for(const frames of [
    [{type:'approved_phrase',value:phrase},{type:'result',result:{mode:'ai'}}],
    [{type:'delta',value:phrase+' '},{type:'approved_phrase',value:phrase},{type:'approved_phrase',value:phrase}],
    [{type:'delta',value:phrase+' '},{type:'approved_phrase',value:phrase},
      {type:'result',result:{mode:'ai',approvedSpokenPrefix:'другая'}}]
  ])await assert.rejects(readCoachTurnStream(sse(frames)),{message:'COACH_STREAM_INVALID'})
})
test('early text remains Director-gated and cannot attach the legacy speech fallback to My Coach',()=>{
  const brain=src('lib/app/coaching-brain.js')
  const voice=src('components/my-coach-speech-loop.jsx')
  const ui=src('components/my-coach-live-dialogue.jsx')
  assert.match(brain,/approveCoachEarlySentence/)
  assert.match(brain,/enforceDirective:enforceCoachSessionDirective/)
  assert.match(brain,/approvedSpokenPrefix:trustedPrefix/)
  assert.match(voice,/earlySpeechRef\.current=null/)
  assert.match(voice,/onApprovedPhrase:\(phrase,locale\)=>offerEarlyPhrase/)
  assert.match(voice,/cancelRef\.current\?\.\(\)/)
  assert.match(voice,/gemini_tts_free/)
  assert.doesNotMatch(ui,/onApprovedPhrase:spoken\?\.onApprovedPhrase|<MyCoachSpeechLoop\b/)
  assert.match(ui,/onPreview:preview=>\{\s*if\(!controller.signal.aborted&&turnRequestRef.current===requestId\)setStreamingPreview\(preview\)/)
  const approval=ui.match(/onApprovedPhrase:phrase=>\{([\s\S]*?)\n\s*\},\n\s*onPreview:/)
  assert.ok(approval)
  const waiting={requestId:7},calls=[]
  new Function('voiceTurn','onApprovedPhrase','controller','turnRequestRef','requestId','inFlightClientRef','responseLocale','personaId','phrase',approval[1])(
    false,(...args)=>calls.push(args),{signal:{aborted:false}},{current:7},7,{current:waiting},'ru','mira','Я слышу, насколько это важно для вас.')
  assert.deepEqual(calls,[],'a text preview never starts legacy speech')
  assert.equal(waiting.approvedReply,undefined,'an unspoken preview is not recorded as a spoken answer')
  assert.match(ui,/result\.approvedSpokenPrefix/)
})
