import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nativeMiniFarewell} from '../lib/coaching/native-mini-farewell.mjs'

const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')

test('native hangup and natural end open the same actions dialog, independent of coach and protocol',()=>{
 assert.match(native,/onClick=\{\(\)=>\{if\(active\.current\)stop\(active\.current\);else if\(switchOpen\)endPrevious\(\)\}\}/)
 assert.match(native,/if\(r\.attemptClock\.exhausted\(performance\.now\(\)\)\)\{stop\(r\);return\}/)
 assert.match(native,/r\.timer=setTimeout\(\(\)=>finishProviderWindow\(r\)/)
 assert.match(native,/if\(!r\.attemptClock\?\.exhausted\(performance\.now\(\)\)\)interruptTransport\(r\)\s*else stop\(r\)/)
 assert.match(native,/phase:next,endActionsOpen:next==='ended'/)
 assert.match(native,/endActionsOpen:setEndActionsOpen/)
 assert.match(native,/\(phase==='ended'\|\|phase==='paused'\|\|phase==='error'\)&&endActionsOpen&&<MyCoachEarlyExit[^\n]+nativeEnd/)
 assert.match(native,/data-native-reopen-end-actions/)
})

test('parking opens a distinct pause dialog and a new attempt clears it',()=>{
 const park=native.slice(native.indexOf(' function park(r)'),native.indexOf(' async function persistEntry(r)'))
 assert.match(park,/stop\(r,'idle'\)/)
 assert.match(park,/phase:'paused'/)
 assert.match(park,/phase:'paused',endActionsOpen:true/)
 assert.match(park,/r\.pauseTimer=setTimeout\(/)
 assert.match(native,/r\.parked=false;clearTimeout\(r\.pauseTimer\)/)
 assert.match(native,/onResume=\{e=>void start\(e\.nativeEvent\.isTrusted\)\}/)
 assert.match(modal,/data-native-resume-session/)
 assert.match(modal,/data-native-finish-paused/)
 assert.match(native,/r\.presentation\.endActionsOpen=false/)
})

test('shared native modal has actionable controls and true duration',()=>{
 assert.match(modal,/el\.showModal\(\)/)
 for(const marker of ['data-native-end-results','data-native-end-switch','data-native-end-daybook','data-native-end-home'])assert.ok(modal.includes(marker),marker)
 assert.match(modal,/formatNativeTime\(spent\).*formatNativeTime\(total\)/)
 assert.match(native,/sessionSeconds=\{seconds\}/)
 assert.match(native,/setProtocolOpen\(true\)/)
 assert.match(native,/switch:'\/'\+lang\+'\/my-coach',daybook:'\/'\+lang\+'\/app\/daybook',exit:'\/'\+lang/)
 assert.ok(native.indexOf('await flushNativeReviewedScope(accountId,spec)',native.indexOf('async function chooseEndAction'))<native.indexOf('window.location.assign(href)',native.indexOf('async function chooseEndAction')))
})

// A provider lease expiring before the logical session ends is an interruption, not completion.
test('provider expiry preserves an unfinished attempt while a completed clock may end normally',()=>{
 const body=native.slice(native.indexOf('function finishProviderWindow(r)'),native.indexOf('function releaseCapture(r)'))
 const finish=new Function('nativeInterruptedAttemptId','performance','interruptTransport','stop',body+';return finishProviderWindow')
 for(const [id,exhausted,expected] of [['attempt',false,'interrupted'],['attempt',true,'ended'],[null,false,'interrupted']]){
  const events=[];const r={attemptClock:{exhausted:()=>exhausted}}
  finish(()=>id,{now:()=>1000},()=>events.push('interrupted'),()=>events.push('ended'))(r)
  assert.deepEqual(events,[expected])
 }
})


test('Mini recognizes a completed farewell but never a question, quoted example or rejected caption',()=>{
 for(const [locale,text,expected] of [["ru","Спасибо, что уделили время на этот отдых. Хорошего дня!",true],["ru","До свидания.",true],["ru","Наша практика завершена. Берегите себя!",true],["en","Thank you for taking this time. Have a good day!",true],["en","Goodbye.",true],["ru","Хорошего дня?",false],["ru","Представьте, что кто-то говорит: «Хорошего дня!»",false],["ru","Спасибо. Хотите продолжить?",false],["ru","Хорошего дня! Теперь начнем упражнение.",false],["ru","Визуализируйте солнечное утро. Хорошего дня!",false],["en","Imagine someone says \"Have a good day!\"",false],["en","Thank you. Shall we start again?",false]])assert.equal(nativeMiniFarewell([{role:'coach',text}],locale),expected,text)
 assert.equal(nativeMiniFarewell([{role:'client',text:'Хорошего дня!'}],'ru'),false)
 assert.equal(nativeMiniFarewell([{role:'coach',text:'Хорошего дня!',rejected:true}],'ru'),false)
 assert.equal(nativeMiniFarewell([],'ru'),false)
})

test('early Mini finish retires the socket once and drains queued farewell audio',()=>{
 const body=native.slice(native.indexOf(' function finishMiniFarewell(r)'),native.indexOf(' function park(r)'))
 for(const playing of [true,false]){
  const events=[]
  const r={socket:{close:()=>events.push('closed')},ready:true,closed:false,resumeHandle:'resume',interval:1,reconnectTimer:2,setupTimer:3,socketErrorTimer:4,practicePacer:{reset:()=>events.push('pacer')},player:{playing}}
  const finish=new Function('nativeWindow','clearInterval','clearTimeout','releaseCapture','publish','stop',body+';return finishMiniFarewell')(r,()=>events.push('interval'),()=>events.push('timer'),()=>events.push('mic'),()=>events.push('publish'),()=>events.push('ended'))
  finish(r);finish(r)
  assert.equal(r.earlyCompleted,true);assert.equal(r.ready,false);assert.equal(r.socket,null);assert.equal(r.resumeHandle,null)
  assert.equal(events.filter(x=>x==='closed').length,1)
  assert.ok(events.includes('mic'));assert.ok(events.includes('interval'));assert.ok(events.includes('pacer'))
  assert.equal(events.includes('ended'),!playing)
 }
 assert.match(native,/onEnd:\(\)=>\{if\(current\(\)\)\{if\(r\.earlyCompleted\)\{stop\(r\);return\}/)
 assert.match(native,/const tick=\(\)=>\{if\(current\(\)&&!r\.earlyCompleted\)/)
 assert.match(native,/function reconnect\(r\)\{\s*if\(r\.earlyCompleted\)return/)
 assert.match(native,/nativeMiniFarewell\(captionRows,r\.locale\)\)\{finishMiniFarewell\(r\);return\}\s*if\(packet\.goAway\)reconnect\(r\)/)
})
