import test from 'node:test'
import assert from 'node:assert/strict'
import {journalWrite,journalDelete,journalPage,localJournalDay} from '../lib/app/daybook-journal-contract.mjs'
import {normalizeNativeDraft,renderNativeDraft,nativeDraftExtends,isNativeDraftSource} from '../lib/coaching/native-draft-contract.mjs'
const id='550e8400-e29b-41d4-a716-446655440000'
const write={id,operationId:id,revision:0,text:'A private thought',tags:['work'],kind:'note',locale:'en',timezone:'America/Toronto',localDay:'2026-11-22',goalId:null}
test('entry round trips explicit client fields without manufacturing values',()=>{
 assert.deepEqual(journalWrite(write),write)
 assert.deepEqual(journalWrite({...write,tags:['work','work',' calm ']}).tags,['work','calm'])
 for(const kind of ['note','morning','evening']) assert.equal(journalWrite({...write,kind}).kind,kind)
 for(const locale of ['en','ru','es']) assert.equal(journalWrite({...write,locale}).locale,locale)
})
test('rejects invalid identity, optimistic revision, private payload and unknown fields',()=>{
 for(const delta of [{id:'x'},{operationId:'x'},{revision:-1},{revision:0.5},{text:''},{text:'x'.repeat(20001)},{text:'bad\u0000text'},{tags:Array(13).fill('x')},{tags:[12]},{kind:'diagnosis'},{locale:'de'},{timezone:'Mars/Olympus'},{localDay:'2026-02-30'},{localDay:'2026-1-01'},{goalId:'x'},{accountId:id},{saved:true}])
  assert.throws(()=>journalWrite({...write,...delta}))
 assert.throws(()=>journalWrite(null))
 assert.throws(()=>journalWrite({...write,tags:undefined}))
})
test('delete requires an existing revision and explicit retry identity',()=>{
 const value={id,revision:2,operationId:id}
 assert.deepEqual(journalDelete(value),value)
 for(const delta of [{revision:0},{revision:-1},{revision:'2'},{operationId:null},{accountId:id}]) assert.throws(()=>journalDelete({...value,...delta}))
})
test('local day respects UTC boundary and both Toronto DST transitions',()=>{
 assert.equal(localJournalDay('2026-11-22T02:00:00Z','America/Toronto'),'2026-11-21')
 for(const time of ['2026-11-01T05:30:00Z','2026-11-01T06:30:00Z']) assert.equal(localJournalDay(time,'America/Toronto'),'2026-11-01')
 for(const time of ['2026-03-08T06:59:00Z','2026-03-08T07:01:00Z']) assert.equal(localJournalDay(time,'America/Toronto'),'2026-03-08')
 assert.throws(()=>localJournalDay('invalid','America/Toronto'))
})
test('pagination is bounded with explicit UUID cursor, never interpolated SQL',()=>{
 assert.deepEqual(journalPage({}),{limit:30,before:null})
 assert.deepEqual(journalPage({limit:50,before:id}),{limit:50,before:id})
 for(const value of [{limit:0},{limit:51},{limit:1.2},{before:'x'},{accountId:id},{search:'private'}]) assert.throws(()=>journalPage(value))
})
test('an optional private material reference identifies one existing file without a URL or provider payload',()=>{
 const valid=[{kind:'video',id},{kind:'avatar',id},{kind:'photo',id:'portrait'},{kind:'photo',id:'a'.repeat(64)}]
 for(const material of valid)assert.deepEqual(journalWrite({...write,material}).material,material)
 for(const material of [null,{kind:'photo',id:'../portrait'},{kind:'avatar',id:'portrait'},{kind:'audio',id},{kind:'video',id,url:'https://example.test/file'}])
  assert.throws(()=>journalWrite({...write,material}))
})

const rawDraft=(locale='en')=>({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:'anti-stress',courseSessionId:'anti_stress_mini',
 coachId:'merlin',locale,version:'hh-express-relax-v4-merlin',releaseId:'express-antistress-20261207-trust-first',chunkIndex:0,
 events:[{sequence:1,atMs:Date.parse('2026-12-09T14:00:00.000Z'),client:'  Literal words\nwith a second line  ',coach:'A response.',coachInterrupted:true}]})
const rawWrite=meta=>({...write,locale:meta.locale,tags:['native-draft-v1',meta.sessionId],text:renderNativeDraft(meta),nativeDraft:meta})
test('native raw journal keeps exact source words separately from any reviewed protocol in all locales',()=>{
 for(const locale of ['en','ru','es']){
  const meta=rawDraft(locale),normalized=normalizeNativeDraft(meta,{locale,kind:'note',goalId:null})
  assert.deepEqual(normalized,meta)
  assert.notEqual(normalized.events[0],meta.events[0])
  assert.deepEqual(journalWrite(rawWrite(meta)).nativeDraft,meta)
  assert.ok(renderNativeDraft(meta).includes(meta.events[0].client))
  assert.ok(!rawWrite(meta).tags.includes('native-practice'))
  assert.ok(isNativeDraftSource(rawWrite(meta)))
 }
})
test('raw note fields cannot diverge from the retained source or become a reviewed sample, goal or media record',()=>{
 const input=rawWrite(rawDraft())
 for(const delta of [{text:'Different transcript'},{tags:['native-practice',id]},{tags:['native-draft-v1',id,'reviewed']},
  {locale:'ru'},{kind:'morning'},{goalId:id},{material:{kind:'photo',id:'portrait'}},{nativeDraft:undefined}])
  assert.throws(()=>journalWrite({...input,...delta}))
 for(const delta of [{schema:'verified'},{sessionId:'bad'},{program:'clarity'},{courseSessionId:'unknown'},{coachId:'unknown'},
  {version:''},{releaseId:'invalid scope'},{chunkIndex:-1},{chunkIndex:64},{events:[]},{confirmed:true}])
  assert.throws(()=>normalizeNativeDraft({...input.nativeDraft,...delta}))
 assert.throws(()=>normalizeNativeDraft({...input.nativeDraft,releaseId:undefined}))
})
test('a client-only final fragment keeps trailing whitespace through canonical journal validation and readback',()=>{
 const meta={...rawDraft(),events:[{sequence:1,atMs:0,client:'  Exact final fragment\n\t  ',inputFinal:true}]}
 const input=rawWrite(meta),first=journalWrite(input),readback=journalWrite(first)
 assert.deepEqual(first,input)
 assert.deepEqual(readback,input)
 assert.ok(first.text.endsWith(meta.events[0].client))
})
test('unfinished microphone words remain literal raw evidence with an explicit incomplete status in every locale',()=>{
 for(const locale of ['ru','en','es']){
  const event={sequence:1,atMs:0,client:'  Unfinished source\nwith exact spacing  ',inputIncomplete:true}
  const meta={...rawDraft(locale),events:[event]},input=rawWrite(meta)
  assert.deepEqual(journalWrite(journalWrite(input)),input)
  assert.ok(input.text.endsWith(event.client))
  assert.ok(!Object.hasOwn(normalizeNativeDraft(meta).events[0],'inputFinal'))
  const completed={...meta,events:[...meta.events,{sequence:2,atMs:1,client:'Later complete source'}]}
  assert.equal(nativeDraftExtends(meta,completed),true)
  assert.equal(nativeDraftExtends(meta,{...meta,events:[{sequence:1,atMs:0,client:event.client,inputFinal:true}]}),false,'a later final cannot rewrite an unfinished source as settled evidence')
  for(const delta of [{inputIncomplete:false},{inputFinal:true},{inputRejected:true},{coach:'Withheld output'},{client:undefined}])
   assert.throws(()=>normalizeNativeDraft({...meta,events:[{...event,...delta}]}))
 }
})
test('native raw append preserves its exact attempt, edition and chunk without rewriting earlier words',()=>{
 const first=rawDraft(),extra={sequence:2,atMs:first.events[0].atMs-1,client:'A correction is another literal event.'}
 const next={...first,events:[...first.events,extra]}
 assert.equal(nativeDraftExtends(first,next),true)
 assert.equal(nativeDraftExtends(first,first),true)
 assert.equal(nativeDraftExtends(undefined,undefined),true)
 for(const changed of [undefined,{...next,sessionId:'550e8400-e29b-41d4-a716-446655440001'},{...next,chunkIndex:1},
  {...next,coachId:'mira'},{...next,releaseId:null},{...next,events:[extra]},
  {...next,events:[{...first.events[0],client:'Rewritten'},extra]}])assert.equal(nativeDraftExtends(first,changed),false)
 assert.equal(nativeDraftExtends(undefined,first),false)
 // Capture order uses sequence; a device clock adjustment must not lose a turn.
 assert.equal(normalizeNativeDraft(next).events[1].atMs,extra.atMs)
})
test('raw chunks bound payload size and require complete, ordered nonempty events without truncation',()=>{
 const meta=rawDraft(),event=meta.events[0]
 for(const changed of [{...event,sequence:0},{...event,atMs:NaN},{...event,atMs:-1},
  {...event,client:' '},{...event,client:'x'.repeat(8001)},{...event,coach:'bad\u0000text'},
  {sequence:1,atMs:0},{sequence:1,atMs:0,client:'Yes',coachInterrupted:true},{...event,verified:true}])
  assert.throws(()=>normalizeNativeDraft({...meta,events:[changed]}))
 for(const sequence of [1,3])assert.throws(()=>normalizeNativeDraft({...meta,events:[event,{sequence,atMs:0,client:'Later'}]}))
 const full={...meta,events:[{sequence:1,atMs:0,client:'x'.repeat(8000),coach:'y'.repeat(8000)}]}
 assert.equal(normalizeNativeDraft(full).events[0].client.length,8000)
 assert.throws(()=>normalizeNativeDraft({...full,events:[...full.events,{sequence:2,atMs:0,client:'z'.repeat(8000)}]}))
 assert.equal(normalizeNativeDraft({...meta,chunkIndex:2,events:[{sequence:400,atMs:0,client:'New chunk'}]}).events[0].sequence,400)
})
test('final input fragments are retained before the coach completes without certifying an answer',()=>{
 const meta={...rawDraft(),events:[{sequence:1,atMs:0,client:'A recognized fragment',inputFinal:true},
  {sequence:2,atMs:1,client:'A recognized fragment with the rest',inputFinal:true},
  {sequence:3,atMs:2,client:'A recognized fragment with the rest',coach:'A response'}]}
 assert.deepEqual(normalizeNativeDraft(meta).events,meta.events)
 assert.match(renderNativeDraft(meta),/recognized fragment · draft/)
 assert.equal(nativeDraftExtends({...meta,events:meta.events.slice(0,1)},meta),true)
 for(const change of [{inputFinal:false},{coach:'Not input-only'},{client:undefined}])
  assert.throws(()=>normalizeNativeDraft({...meta,events:[{...meta.events[0],...change}]}))
})
