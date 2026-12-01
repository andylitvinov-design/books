import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8')
test('S00 uses the existing portrait and a scoped private admission surface, not a discovery list',async()=>{
 const [source,css,actions]=await Promise.all([read('components/my-coach-live-dialogue.jsx'),read('components/my-coach-live-dialogue.module.css'),read('components/coach-recovery-actions.jsx')])
 const expression=source.split('const entryRecoveryVisible=')[1].split('\n  const entryRecoveryPanel=')[0]
 const visible=new Function('greetingAccepted','expressOpen','protocolOwnerReady','protocolOwnerRef','freshRecovery','draftRecovery','return '+expression)
 for(const [admitted,express,ready,owner,fresh,draft,expected] of [
 [false,false,true,'a',{owner:'a'},null,true],[false,false,true,'a',null,{owner:'a'},true],[false,false,true,'a',{owner:'b'},null,false],[false,false,true,null,null,null,false],[true,false,true,'a',{owner:'a'},null,false],[false,true,true,'a',{owner:'a'},null,false],[false,false,false,'a',{owner:'a'},null,false],[false,false,true,'a',null,null,false]
 ])assert.equal(visible(admitted,express,ready,{current:owner},fresh,draft),expected)
 const discovery=source.slice(source.indexOf('resumeControl={protocolOwnerReady'),source.indexOf('/* Keep Live mounted'))
 assert.doesNotMatch(discovery,/data-coach-fresh-s00|data-coach-draft-s00/)
 assert.match(source,/data-coach-entry-preview=\{entryRecoveryVisible/)
 assert.match(source,/inert=\{!greetingAccepted\}/)
 assert.match(source,/!entryRecoveryVisible&&!acquaintanceResult/)
 assert.match(source,/\{entryRecoveryPanel\}[\s\S]*?<section className=\{\x60\$\{styles.voiceWorkspace\}/)
 assert.match(css,/data-coach-entry-recovery="true"\] > \[data-my-coach-greeting-gate\]\{display:none!important\}/)
 assert.match(css,/data-coach-entry-recovery="true"\] > \.entryRecoveryPanel\{display:grid!important/)
 assert.match(actions,/compact&&<details/)
})
