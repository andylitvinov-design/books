import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readBody} from '../lib/app/http.js'
import {geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {coachCharacterObservedIds} from '../lib/coaching/coach-character-signature.mjs'

const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const code=source.slice(source.indexOf('  async function checkpoint('),source.indexOf('  function preserveUnconfirmedInput('))
const client='На этой неделе я много думал о том, как лучше организовать работу в команде, какие предложения внести и что поменять. '
const coach='Вам важно принимать решения вместе с командой и не тратить всё время на бесконечные встречи. Что вы хотите изменить в первую очередь?'
const opening=['да','Анна','цель','спокойно','да']
for(const long of [false,true])test('ordinary Live checkpoint honors the 8192-byte limit without stopping the method session, long='+long,async()=>{
 const history=Array.from({length:10},(_,i)=>({role:i%2?'assistant':'user',content:i%2?coach:client.repeat(long?2:1).trim()}))
 const message=long?client.repeat(11).slice(0,1200):client.trim()
 const openingHistory=long?[...opening,...Array(15).fill(client.trim())]:opening
 const methodSession={methodId:'grow',methodSessionId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',accountId:'synthetic'}
 const state={history,openingHistory:[...openingHistory,message],methodSession,characterSeenIds:new Set(),checkpointSerial:0,abort:new AbortController()}
 const original=structuredClone({history,openingHistory:state.openingHistory})
 let sent,stopped=false,requests=0
 const post=async(url,init)=>{
  requests++
  assert.equal(url,'/api/app/my-coach/live-checkpoint')
  sent=await readBody(new Request('https://example.test'+url,init),8192)
  return Response.json({methodId:methodSession.methodId})
 }
 const checkpoint=new Function('propsRef','audioTranscription','clarityCourseDay','coachCharacterObservedIds','fetch','notify','stop','t',
  code+'; return checkpoint')({current:{personaId:'mira',locale:'ru',settings:{}}},s=>s.trim(),()=>false,coachCharacterObservedIds,post,()=>{},()=>{stopped=true},{})
 await checkpoint(state,message)
 assert.equal(stopped,false)
 assert.equal(requests,1)
 assert.equal(sent.message,message)
 assert.equal(sent.methodId,methodSession.methodId)
 assert.equal(sent.methodSessionId,methodSession.methodSessionId)
 assert.deepEqual(sent.turns,history.slice(-sent.turns.length))
 assert.deepEqual(sent.turns.slice(-2),history.slice(-2))
 assert.deepEqual(sent.openingHistory,openingHistory.slice(0,sent.openingHistory.length))
 assert.ok(sent.openingHistory.length>=opening.length)
 assert.deepEqual({history:state.history,openingHistory:state.openingHistory},original)
 if(!long)assert.deepEqual(sent.turns,history)
 const {methodId,methodSessionId,...body}=sent
 const full={...body,turns:history,openingHistory}
 assert.equal(Buffer.byteLength(JSON.stringify({...full,methodId,methodSessionId}))>8192,long)
 assert.equal(geminiFreeLiveCheckpoint(full).schema,'HH_GEMINI_LIVE_DIRECTOR_V1')
 assert.equal(geminiFreeLiveCheckpoint(body).openingProgress.completed,true)
})
