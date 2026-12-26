import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const lineWith=needle=>source.split('\n').find(line=>line.includes(needle))?.trim()

test('native stop modal is owned by the call even if transcript dialog was never opened',()=>{
 const transcriptStart=source.indexOf('{chatOpen&&createPortal(<dialog ref={chatScreenRef}')
 assert.ok(transcriptStart>=0)
 const transcriptEnd=source.indexOf('</dialog>,document.body)}',transcriptStart)
 assert.ok(transcriptEnd>transcriptStart)
 const modalStart=source.indexOf('&&endActionsOpen&&createPortal(<MyCoachEarlyExit')
 assert.ok(modalStart>transcriptEnd,'the call-level terminal modal must be outside the optional transcript portal')
 assert.equal(source.match(/<MyCoachEarlyExit\b/g)?.length,1,'only one terminal modal owns focus and actions')
 assert.ok(!source.slice(transcriptStart,transcriptEnd).includes('<MyCoachEarlyExit'))
 const modal=lineWith('&&endActionsOpen&&createPortal(<MyCoachEarlyExit')
 assert.ok(modal.endsWith('/>,document.body)}'))
 const guard=modal.slice(1,modal.indexOf('&&createPortal'))
 const visible=new Function('phase','endActionsOpen','chatOpen','return '+guard)
 for(const chat of [false,true])for(const ended of ['ended','paused','error']){
  assert.equal(visible(ended,true,chat),true,ended+' with chatOpen='+chat)
  assert.equal(visible(ended,false,chat),false,'dismissed')
 }
 for(const phase of ['idle','listening','speaking','thinking','connecting','reconnecting'])
  assert.equal(visible(phase,true,false),false,'no completion dialog during '+phase)
 for(const prop of ['onChoice={chooseEndAction}','onReviewProtocol={reviewPausedProtocol}','nativePaused={paused}','nativeInterrupted={phase===\'error\'}','saving={endSaving}','error={endError}'])
  assert.ok(modal.includes(prop),prop+' retains existing review/save/unfinished semantics')
})

test('the same end actions can be reopened directly from the portrait after dismissal',()=>{
 const reopen=lineWith('!chatOpen&&!endActionsOpen&&(phase===')
 assert.ok(reopen)
 const guard=reopen.slice(1,reopen.indexOf('&&<button'))
 const visible=new Function('phase','paused','chatOpen','endActionsOpen','return '+guard)
 assert.equal(visible('ended',false,false,false),true)
 assert.equal(visible('error',false,false,false),true)
 assert.equal(visible('paused',true,false,false),true)
 assert.equal(visible('ended',false,false,true),false)
 assert.equal(visible('ended',false,true,false),false)
 assert.equal(visible('listening',false,false,false),false)
 assert.ok(reopen.includes('disabled={endSaving}'))
 assert.ok(source.indexOf(reopen)<source.indexOf('</CoachCallPortrait>'),'reopen accessible without mounting transcript')
 const click=reopen.match(/onClick=\{(\(\)=>setEndActionsOpen\(true\))\}/)[1]
 const modal=lineWith('&&endActionsOpen&&createPortal(<MyCoachEarlyExit')
 const dismiss=modal.match(/onDismiss=\{(\(\)=>\{if\(!endBusyRef\.current\)setEndActionsOpen\(false\)\})\}/)[1]
 let open=false
 const setOpen=value=>{open=value}
 new Function('setEndActionsOpen','return '+click)(setOpen)()
 assert.equal(open,true)
 const onDismiss=new Function('setEndActionsOpen','endBusyRef','return '+dismiss)(setOpen,{current:false})
 onDismiss()
 assert.equal(open,false)
 setOpen(true)
 new Function('setEndActionsOpen','endBusyRef','return '+dismiss)(setOpen,{current:true})()
 assert.equal(open,true,'a pending private save must not be discarded by closing')
})
