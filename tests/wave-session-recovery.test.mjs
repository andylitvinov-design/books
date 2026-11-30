import {randomBytes,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import ts from 'typescript'
import {threeJourneyOpening} from '../lib/holistic-support/three-journeys.mjs'
import * as recovery from '../lib/holistic-support/wave-session-recovery.mjs'

const context={key:randomBytes(32),actor:{id:'owner',claims:{session_id:'browser'}},now:10000}
const scope={lane:'therapy',sessionId:randomUUID()}
const unrelated={user:'Another task',assistant:'An unrelated response.'}
const pair={user:'I chose support',assistant:threeJourneyOpening('therapy','en')}
const items=[unrelated,pair]
const consentRevision='archive-granted'

test('verified Friend turns restore the same protocol across reloads and exclude other sessions',()=>{
 const lane='friend',protocolId=randomUUID(),olderProtocolId=randomUUID(),turnId=randomUUID()
 const recoveryContext={...context,consentRevision}
 const friend={user:'I moved yesterday.',assistant:'What feels different today?'}
 const attr={lane,protocolId,mode:'start'}
 const issue=options=>recovery.issueWaveArchiveReceipt(attr,turnId,friend,options)
 const receipt=issue(recoveryContext)
 const metadata=recovery.readWaveArchiveReceipt(receipt,turnId,friend,recoveryContext)
 assert.deepEqual(metadata,{...attr,choiceAt:context.now})
 for(const attempt of [
  [randomUUID(),friend,recoveryContext],
  [turnId,{...friend,user:'Changed the message.'},recoveryContext],
  [turnId,friend,{...recoveryContext,consentRevision:'renewed'}],
  [turnId,friend,{...recoveryContext,actor:{...context.actor,id:'other'}}],
 ])assert.throws(()=>recovery.readWaveArchiveReceipt(receipt,...attempt),/WAVE_RECOVERY_REQUIRED/)
 const previous={user:'First reply',assistant:'I hear you.',wave:metadata}
 const archive={consent:true,consentRevision,items:[
  {...unrelated,wave:{...metadata,protocolId:olderProtocolId}},previous,{...friend,wave:metadata},pair,
 ]}
 const request={lane,sessionId:randomUUID()}
 const prepared=recovery.prepareWaveRecovery(request,archive,context)
 assert.deepEqual(prepared.modes,['continue','restart'])
 assert.equal(prepared.pendingQuestion,friend.assistant)
 const continued=recovery.confirmWaveRecovery(request,archive,'continue',prepared.challenge,context)
 assert.equal(recovery.requireWaveRecovery(lane,continued.proof,context).protocolId,protocolId)
 assert.deepEqual(continued.history.map(row=>row.text),[previous.user,previous.assistant,friend.user,friend.assistant])
 const restarted=recovery.confirmWaveRecovery(request,archive,'restart',prepared.challenge,context)
 assert.equal(recovery.requireWaveRecovery(lane,restarted.proof,context).protocolId,request.sessionId)
 assert.deepEqual(restarted.history,[])
})

test('Wave S00 can continue only the matching consented journey and does not expose other history',()=>{
 const archive={consent:true,consentRevision,items}
 const prepared=recovery.prepareWaveRecovery(scope,archive,context)
 assert.deepEqual(prepared.modes,['continue','restart'])
 assert.match(prepared.pendingQuestion,/\?$/)
 assert.equal(JSON.stringify(prepared).includes(unrelated.user),false)
 const continued=recovery.confirmWaveRecovery(scope,archive,'continue',prepared.challenge,context)
 assert.deepEqual(continued.history,items.slice(1).flatMap(({user,assistant})=>[{role:'user',text:user},{role:'assistant',text:assistant}]))
 const restarted=recovery.confirmWaveRecovery(scope,archive,'restart',prepared.challenge,context)
 assert.deepEqual(restarted.history,[])
 assert.equal(recovery.requireWaveRecovery(scope.lane,continued.proof,context).mode,'continue')
 assert.equal(recovery.requireWaveRecovery(scope.lane,restarted.proof,context).mode,'restart')
 assert.throws(()=>recovery.requireWaveRecovery('friend',continued.proof,context),/WAVE_RECOVERY_REQUIRED/)
 assert.throws(()=>recovery.confirmWaveRecovery(scope,{...archive,items:[...items,unrelated]},'continue',prepared.challenge,context),/WAVE_RECOVERY_REQUIRED/)
 assert.throws(()=>recovery.requireWaveRecovery('therapy',continued.proof,{...context,actor:{id:'owner',claims:{session_id:'another'}}}),/WAVE_RECOVERY_REQUIRED/)
})

test('missing provenance or denied retention allows an explicit memoryless Start only',()=>{
 for(const [lane,archive] of [['friend',{consent:true,consentRevision,items}],['therapy',{consent:false,items}]]){
  const input={lane,sessionId:scope.sessionId}
  const prepared=recovery.prepareWaveRecovery(input,archive,context)
  assert.deepEqual(prepared.modes,['start'])
  assert.equal(prepared.pendingQuestion,null)
  assert.throws(()=>recovery.confirmWaveRecovery(input,archive,'continue',prepared.challenge,context),/WAVE_RECOVERY_REQUIRED/)
  assert.throws(()=>recovery.requireWaveRecovery(lane,prepared.challenge,context),/WAVE_RECOVERY_REQUIRED/)
  assert.deepEqual(recovery.confirmWaveRecovery(input,archive,'start',prepared.challenge,context).history,[])
 }
})

test('the Wave route enforces the grant after safety and checks revoked history permission',async()=>{
 const route=readFileSync(new URL('../app/api/holistic-agent/turn/route.js',import.meta.url),'utf8')
 const safety=route.indexOf('if (recentUnsafe && safety.status')
 const verified=route.indexOf('if(safety.status==="clear"&&recoveryLane')
 assert.ok(verified>safety&&verified<route.indexOf('const scopedJourney='))
 assert.ok(verified<route.indexOf('const friendTurn='))
 assert.match(route,/if\(entryNavigation\?\.path&&entryNavigation\.path!==recoveryLane\)await assertWaveRecovery/)
 const block=route.slice(route.indexOf('const recoveryLane='),route.indexOf('// Read-only plan after authentication'))
 let token=null,revision=null
 const run=runInNewContext('(async(body,safety)=>{'+block+'})',{
  requireWaveRecovery:recovery.requireWaveRecovery,recoveryContext:context,AppError:Error,
  waveHistoryConsentStamp:recovery.waveHistoryConsentStamp,readOwnChatHistoryConsentRevision:async()=>revision,
  config:{},actor:context.actor,process:{env:{HH_AGENT_CHAT_HISTORY_ENABLED:'true'}},
  request:{headers:{get:()=>token}},
 })
 const turn={journeyPath:'therapy',mode:'rules'}
 await assert.rejects(run(turn,{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
 await run(turn,{status:'urgent'})
 const archive={consent:true,consentRevision,items}
 const challenge=recovery.prepareWaveRecovery(scope,archive,context).challenge
 token=recovery.confirmWaveRecovery(scope,archive,'continue',challenge,context).proof
 await assert.rejects(run(turn,{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
 revision='revoked-then-reenabled'
 await assert.rejects(run(turn,{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
 revision=consentRevision
 await run(turn,{status:'clear'})
 await assert.rejects(run({...turn,mode:'owned'},{status:'clear'}),/WAVE_RECOVERY_REQUIRED/)
})

test('the actual Wave client keeps first substantive output behind an explicit recovery choice',async()=>{
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 const guestBranch=source.indexOf('if((compact||waveLane)&&!authenticated&&mode==="rules")')
 assert.ok(guestBranch>0&&guestBranch<source.indexOf('const sendAgentTurn='))
 const implementation=source.slice(source.indexOf('  function openWaveRecovery('),source.indexOf('  // Restore consented account context'))
 const code=ts.transpileModule(implementation,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
 const events=[]
 const mocks={authenticated:true,crypto:{randomUUID},waveRecovery:null,
  waveRecoveryAttempt:{current:null},waveActive:{current:null},journeyPrefsRef:{current:{}},
  followTail:{current:false},setNewBelow(){},
  setWaveRecovery(value){mocks.waveRecovery=value},
  setMessages(value){events.push(['history',value.length])},
  waveRecoveryRequest:async body=>{
   events.push([body.action])
   return body.action==='prepare-recovery'?{challenge:'prepared',modes:['start']}:{proof:'verified',history:[]}
  },
 }
 for(const setter of ['setMode','setProSelected','setAxisRef','setUseSavedTests','setUseSavedHistory','setUseAgentMemory','setFormat'])mocks[setter]=()=>{}
 const client=runInNewContext(code+'\n;({openWaveRecovery,chooseWaveRecovery})',mocks)
 client.openWaveRecovery('friend',()=>events.push(['first reply']))
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(events,[['prepare-recovery']])
 await client.chooseWaveRecovery('continue')
 assert.deepEqual(events,[['prepare-recovery']])
 await client.chooseWaveRecovery('start')
 assert.deepEqual(events,[['prepare-recovery'],['confirm-recovery'],['history',0],['first reply']])
 assert.equal(mocks.waveActive.current.proof,'verified')
 mocks.authenticated=false
 client.openWaveRecovery('therapy',()=>events.push(['guest reply']))
 assert.equal(events.length,4)
 await client.chooseWaveRecovery('start')
 assert.deepEqual(events.slice(4),[['history',0],['guest reply']])
})

test('a continued Friend session keeps the same scoped transport and saves only verified pairs',()=>{
 const source=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8')
 assert.match(source,/const inFriend=supportSelection\?\.mode==="talk"\|\|waveActive\.current\?\.lane==="friend"/)
 assert.match(source,/const goalNavigation=judgmentChoice===null&&waveActive\.current\?\.lane!=="friend"/)
 assert.match(source,/companionMode:waveLane==="friend"&&mode==="rules"\?"friend":null/)
 assert.match(source,/privateTranscript\.savePair\(text,reply,\{turnId:waveTurnId,receipt:data\.waveReceipt\}\)/)
})
