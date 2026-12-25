
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const file=readFileSync('components/anti-stress-native-rehearsal.jsx','utf8')
const css=readFileSync('components/my-coach-greeting-gate.module.css','utf8')
const start=file.indexOf(' const returnToPortrait='),end=file.indexOf(' const firstScreenHint=',start)
const source=file.slice(start,end)
function navigation({hasRating=true}={}){
 const calls=[],p={current:11}
 const node=target=>({focus:args=>calls.push([target,args])})
 const wave={current:{querySelector:()=>node('dock')}},ratingReturnRef={current:hasRating?node('rating'):null}
 const fn=new Function('cancelAnimationFrame','setChatOpen','requestAnimationFrame','waveRef','chatFrame','ratingReturnRef','endBusyRef','deferredSessionSwitchRef','cancelSessionTypeSwitch',source+'\nreturn returnToPortrait')(id=>calls.push(['cancel',id]),value=>calls.push(['open',value]),callback=>{callback();return 12},wave,p,ratingReturnRef,{current:false},{current:null},()=>assert.fail('no deferred switch'))
 return {fn,calls,p}
}
test('only an active rating offers a transcript action, with one mounted form in the visible surface',()=>{
 assert.match(file,/\{liveRating\?<button[^>]*data-native-chat-rate onClick=\{\(\)=>returnToPortrait\(true\)\}/u)
 assert.match(file,/\{liveRating&&!chatOpen&&<div[^>]*data-native-rating-return-target tabIndex=\{-1\}[^>]*>\{renderLiveRating\('portrait',true\)\}/u)
 assert.match(file,/\{chatOpen&&createPortal\(<dialog[\s\S]*?\{liveRating&&[^\n]+renderLiveRating\('chat',true\)\}/u)
 assert.equal([...file.matchAll(/renderLiveRating\('/g)].length,2)
 assert.match(css,/\.nativeChatScreen \.nativeChatRatingAction\{[^}]*min-height:44px/u)
})
for(const [label,arg,hasRating,target] of [['rating action',true,true,'rating'],['checkpoint ended',true,false,'dock'],['Back button event',{},true,'dock'],['Escape',undefined,true,'dock']])test(label+' restores focus without scrolling',()=>{
 const {fn,calls,p}=navigation({hasRating});fn(arg)
 assert.deepEqual(calls,[['cancel',11],['open',false],[target,{preventScroll:true}]])
 assert.equal(p.current,12)
})
