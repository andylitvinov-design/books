import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8')
test('S00 uses the existing portrait and a scoped private admission surface, not a discovery list',async()=>{
 const [source,css,actions]=await Promise.all([read('components/my-coach-live-dialogue.jsx'),read('components/my-coach-live-dialogue.module.css'),read('components/coach-recovery-actions.jsx')])
 const expression=source.split('const entryRecoveryVisible=')[1].split('\n  const entryRecoveryPanel=')[0]
 const visible=new Function('greetingAccepted','expressOpen','protocolOwnerReady','protocolOwnerRef','freshRecovery','draftRecovery','miniRecoveryVisible','return '+expression)
 for(const [admitted,express,ready,owner,fresh,draft,expected] of [
 [false,false,true,'a',{owner:'a'},null,true],[false,false,true,'a',null,{owner:'a'},true],[false,false,true,'a',{owner:'b'},null,false],[false,false,true,null,null,null,false],[true,false,true,'a',{owner:'a'},null,false],[false,true,true,'a',{owner:'a'},null,false],[false,false,false,'a',{owner:'a'},null,false],[false,false,true,'a',null,null,false]
 ])assert.equal(visible(admitted,express,ready,{current:owner},fresh,draft,false),expected)
 const discovery=source.slice(source.indexOf('resumeControl={protocolOwnerReady'),source.indexOf('/* Keep Live mounted'))
 assert.doesNotMatch(discovery,/data-coach-fresh-s00|data-coach-draft-s00/)
 assert.match(source,/data-coach-entry-preview=\{entryRecoveryVisible/)
 assert.match(source,/inert=\{!greetingAccepted\}/)
 assert.match(source,/!entryRecoveryVisible&&!acquaintanceResult/)
 assert.match(source,/\{!writtenChatEntry&&entryRecoveryPanel\}[\s\S]*?<section className=\{\x60\$\{styles.voiceWorkspace\}/)
 assert.match(source,/\{writtenChatEntry&&entryRecoveryPanel\}/)
 const portraitStyle=source.match(/style=\{(writtenChatEntry\|\|!greetingAccepted&&!entryRecoveryVisible\?\{display:'none'\}:undefined)\}/)?.[1]
 assert.ok(portraitStyle,'the voice portrait retains recovery visibility and never overlays written chat')
 const style=new Function('writtenChatEntry','greetingAccepted','entryRecoveryVisible','return '+portraitStyle)
 for(const accepted of [false,true])for(const recovery of [false,true]){
  assert.deepEqual(style(false,accepted,recovery),!accepted&&!recovery?{display:'none'}:undefined)
  assert.deepEqual(style(true,accepted,recovery),{display:'none'})
 }
 assert.match(css,/data-coach-entry-recovery="true"\] > \[data-my-coach-greeting-gate\]\{display:none!important\}/)
 assert.match(css,/data-coach-entry-recovery="true"\] > \.entryRecoveryPanel\{display:grid!important/)
 assert.match(actions,/compact&&<details/)
})

test('Mini uses the same portrait admission surface only for its exact owner, persona and locale',async()=>{
 const source=await read('components/my-coach-live-dialogue.jsx')
 const miniExpression=source.split('const miniRecoveryVisible=')[1].split('\n  const entryRecoveryVisible=')[0]
 const miniVisible=new Function('miniEntry','protocolOwnerRef','personaId','conversationLang','channelEntry','return '+miniExpression)
 const entry={initialRecovery:{proof:'server-bound'},accountId:'a',personaId:'mira',locale:'ru'}
 assert.equal(miniVisible(entry,{current:'a'},'mira','ru',null),true)
 for(const kind of ['written-chat','call'])assert.equal(miniVisible(entry,{current:'a'},'mira','ru',{kind}),false)
 for(const changed of [null,{...entry,initialRecovery:null},{...entry,accountId:'b'},{...entry,personaId:'max'},{...entry,locale:'en'}])
  assert.equal(miniVisible(changed,{current:'a'},'mira','ru',null),false)
 const expression=source.split('const entryRecoveryVisible=')[1].split('\n  const entryRecoveryPanel=')[0]
 const visible=new Function('greetingAccepted','expressOpen','protocolOwnerReady','protocolOwnerRef','freshRecovery','draftRecovery','miniRecoveryVisible','return '+expression)
 assert.equal(visible(false,false,true,{current:'a'},null,null,true),true)
 assert.equal(visible(false,false,false,{current:'a'},null,null,true),false)
 assert.equal(visible(true,false,true,{current:'a'},null,null,true),false)
 const panel=source.slice(source.indexOf('const entryRecoveryPanel='),source.indexOf('return <section ref={sessionRootRef}'))
 assert.equal((source.match(/<AntiStressMiniLive\b/g)||[]).length,1)
 assert.match(panel,/<AntiStressMiniLive/)
 assert.doesNotMatch(source.slice(source.indexOf('resumeControl={protocolOwnerReady'),source.indexOf('/* Keep Live mounted')),/<AntiStressMiniLive/)
})
