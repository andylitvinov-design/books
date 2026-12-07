import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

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


test('native Express end modal reuses the next coach portrait card and flushes before continuation',()=>{
 const card=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 assert.match(native,/nextLessonCoachId=phase==='ended'&&mini&&spec\?\.compactExpress===true&&spec\.protocolCourseId==='express-relax'&&spec\.coachId===personaId&&expressRelaxCompletionTarget\(locale,personaId\)\?personaId:null/)
 assert.match(native,/nativeEnd nextLessonCoachId=\{nextLessonCoachId\}/)
 assert.match(modal,/!canContinue&&nextLessonCoachId&&<ExpressRelaxNextLesson[^\n]+busy=\{saving\} onContinue=\{\(\)=>onChoice\('next-lesson'\)\}/)
 assert.match(native,/action==='next-lesson'\?\(nextLessonCoachId\?expressRelaxCompletionTarget\(lang,nextLessonCoachId\)\?\.href:null\)/)
 const choose=native.slice(native.indexOf('async function chooseEndAction'),native.indexOf('useImperativeHandle(ref,()=>'))
 assert.ok(choose.indexOf('await flushNativeReviewedScope(accountId,spec)')<choose.indexOf('window.location.assign(href)'))
 assert.match(card,/const continueButton=.*<button type="button"[^\n]+disabled=\{busy\}[^\n]+onClick=\{onContinue\}/)
 assert.match(card,/onContinue\?continueButton\(t\.next/)
 assert.match(card,/target\.kind==='results'\)return onContinue\?continueButton\(t\.results/)
})
