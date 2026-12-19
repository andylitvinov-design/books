import assert from 'node:assert/strict'
import test from 'node:test'
import {buildChatFollowUpRecord} from '../lib/app/coach-chat-follow-up-records.mjs'
import {CHAT_FOLLOW_UP_RELEASE,chatFollowUpOpening} from '../lib/coaching/scenario-modules/chat-follow-up.mjs'
import {readVisibleCoachCheckins} from '../lib/app/coach-checkin-inbox-read.mjs'
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', other='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const now=Date.parse('2026-12-18T00:00Z'),allowedIds=['mira','caesar']
const plan={scenarioId:'chat',release:CHAT_FOLLOW_UP_RELEASE,sourceKey:'a'.repeat(64),coachId:'mira',locale:'ru',dueAt:now,text:chatFollowUpOpening('mira','ru',allowedIds)}
const base=buildChatFollowUpRecord(plan,{sourceSessionId:owner,sentAt:now,allowedIds})
const row={account_id:owner,source_key:base.sourceKey,message_key:base.key,source_session_id:owner,
 coach_id:'mira',locale:'ru',release:base.release,due_at:new Date(now),committed_at:new Date(now)}
const opts={verifiedAccountId:owner,allowedIds,coachId:'mira',now}
test('disabled or unverifiable scope never queries storage',async()=>{
 const db={query:()=>assert.fail('must not query')}
 for(const o of [{...opts},{...opts,enabled:true,verifiedAccountId:'bad'},{...opts,enabled:true,coachId:'unknown'}])
  assert.deepEqual(await readVisibleCoachCheckins(db,o),[])
})
test('canonical version, owner and coach enforced before rendering any message',async()=>{
 const db={query:(sql,params)=>{
  assert.match(sql,/c\.revoked_at IS NULL/)
  assert.match(sql,/c\.generation=r\.grant_generation/)
  assert.match(sql,/committed_at>=\$4/)
  assert.deepEqual(params,[owner,['mira'],new Date(now),new Date(now-30*24*60*60*1000)])
  return {rows:[{...row,account_id:other},{...row,release:'stale'},{...row,message_key:'b'.repeat(64)},row]}
 }}
 assert.deepEqual(await readVisibleCoachCheckins(db,{...opts,enabled:true}),[{...base,accountId:owner,state:'committed'}])
})
