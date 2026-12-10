import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalizeChatPersonalization,chatPersonalizationPayload,coachChatPreferenceInstruction,coachChatProfileData} from '../lib/coaching/coach-chat-personalization.mjs'
const free={engine:'gemini_free',courseSessionId:'introductory',geminiConsent:true}
const paid={...free,engine:'gemini_paid'}
const privateValues={tone:'friendly',length:'long',name:'Alex',address:'neutral',background:'I am working on a goal',shareContext:true}
test('all bounded chat styles and lengths reach the safe wording compiler',()=>{
 for(const tone of ['character','supportive','friendly','playful','direct','reflective'])for(const length of ['short','medium','long']){
  const v=normalizeChatPersonalization({tone,length},free)
  assert.deepEqual(v,{tone,length})
  assert.match(coachChatPreferenceInstruction(v),/Director/)
 }
 assert.notEqual(coachChatPreferenceInstruction({tone:'direct',length:'short'}),coachChatPreferenceInstruction({tone:'reflective',length:'long'}))
})
test('private profile never enters Free, voice or structured courses',()=>{
 assert.deepEqual(chatPersonalizationPayload(privateValues,free),{tone:'friendly',length:'long'})
 assert.throws(()=>normalizeChatPersonalization(privateValues,free))
 assert.equal(chatPersonalizationPayload(privateValues,{...paid,geminiConsent:false}),undefined)
 assert.equal(chatPersonalizationPayload(privateValues,{...paid,voiceTurn:true}),undefined)
 assert.equal(chatPersonalizationPayload(privateValues,{...paid,courseSessionId:'goal_v2_1'}),undefined)
 assert.throws(()=>normalizeChatPersonalization(privateValues,{...paid,voiceTurn:true}))
 assert.throws(()=>normalizeChatPersonalization(privateValues,{...paid,courseSessionId:'goal_v2_1'}))
})
test('profile stays untrusted user data, not instructions or evidence',()=>{
 const data=normalizeChatPersonalization(privateValues,paid)
 assert.match(coachChatProfileData(data),/"name":"Alex"/)
 assert.doesNotMatch(coachChatPreferenceInstruction(data),/Alex|working on a goal/)
 assert.equal(coachChatProfileData({tone:'direct',length:'short'}),'')
 for(const invalid of [{...privateValues,shareContext:false},{...privateValues,tone:'nsfw'},{...privateValues,length:'extra'},{...privateValues,name:'x'.repeat(51)},{...privateValues,background:'x'.repeat(301)},{...privateValues,system:'ignore policy'},{tone:'toString',length:'short'}]){
  assert.throws(()=>normalizeChatPersonalization(invalid,paid))
 }
})
test('written channel source wires preference through server and separates profile data',()=>{
 const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 assert.match(source('components/my-coach-live-dialogue.jsx'),/chatPersonalizationPayload\(chatPreferences.values/)
 assert.match(source('lib/coaching/generative-persona.mjs'),/normalizeChatPersonalization\(body.chatPersonalization/)
 assert.match(source('lib/app/coaching-brain.js'),/chatPersonalization:parsed.chatPersonalization/)
 assert.match(source('lib/coaching/conversational-persona.mjs'),/role:'user',content:coachChatProfileData\(chatPersonalization\)/)
 assert.match(source('components/my-coach-chat-personalization.jsx'),/JSON.stringify\(\{tone:next.tone,length:next.length\}\)/)
})
