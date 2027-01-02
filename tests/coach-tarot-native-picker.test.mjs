import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {TAROT_CARDS,TAROT_DECKS,tarotSelection,tarotPickerMessage,readTarotDiscussion} from '../lib/coaching/coach-tarot-catalog.mjs'
const dialogue=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
const picker=readFileSync(new URL('../components/coach-tarot-picker.jsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../components/coach-tarot-picker.module.css',import.meta.url),'utf8')
const anchor=dialogue.slice(dialogue.indexOf('  const nativeTarotPresentation='),dialogue.indexOf('  const insertTarotDraft='))
assert.ok(anchor.includes('const tarotCanInsert'))
function state(overrides={}){
 const scope={
  tarotInteraction:{fieldId:'module_tarot_session_v1_cards'},standardLiveTranscriptReview:true,
  voiceState:{phase:'listening'},speechRef:{current:{isConnected:()=>true}},protocolOwnerReady:true,
  protocolOwnerRef:{current:'owner'},greetingAccepted:true,openingProgress:{completed:false,declined:false},
  selectedCourseId:'module_tarot_session_v1',INTRODUCTORY_COACH_SESSION_ID:'intro',
  courseUnavailable:false,acquaintanceEntry:false,privateTextOnly:true,standardModuleVoiceAdmitted:true,
  geminiLiveConsent:true,liveVoiceReady:true,resumePending:false,entryRecoveryVisible:false,paused:false,
  voicePaused:false,protocolOpen:false,protocolSaved:false,protocolSaving:false,earlyExit:false,
  ratingOpen:false,courseGateRequired:false,courseGate:null,courseGateBusy:false,courseGateAttemptRef:{current:null},
  freshPrivateProfile:false,freshProfileAwaiting:false,profileV3Active:false,profileV3Busy:false,profileV3Fault:false,
  nameCorrectionRef:{current:null},writtenChatEntry:false,writtenChannelReady:false,busy:false,authRequired:false,draft:'',
  ...overrides
 }
 const result=runInNewContext(anchor+';\n({nativeTarotPicker,tarotAvailable,tarotCanChoose,tarotCanInsert})',scope)
 return JSON.parse(JSON.stringify(result))
}
test('Tarot card presentation no longer requires formal intro, but cannot submit before the agreed opening',()=>{
 for(const phase of ['listening','thinking','speaking']){
  assert.deepEqual(state({voiceState:{phase}}),{nativeTarotPicker:true,tarotAvailable:true,tarotCanChoose:true,tarotCanInsert:false})
 }
 assert.equal(state({openingProgress:{completed:true,declined:false}}).tarotCanInsert,true)
 assert.equal(state({openingProgress:{completed:true,declined:false},draft:'existing typed note'}).tarotCanInsert,false)
})
test('admission, recovery, refusal, privacy, and structured review holds remain authoritative',()=>{
 const cases=[
  {tarotInteraction:null},{standardLiveTranscriptReview:false},{voiceState:{phase:'idle'}},{voiceState:{phase:'paused'}},
  {speechRef:{current:{isConnected:()=>false}}},{protocolOwnerReady:false},{protocolOwnerRef:{current:null}},
  {greetingAccepted:false},{openingProgress:{completed:false,declined:true}},{courseUnavailable:true},
  {privateTextOnly:true,standardModuleVoiceAdmitted:false},{privateTextOnly:true,geminiLiveConsent:false},
  {privateTextOnly:true,liveVoiceReady:false},{resumePending:true},{entryRecoveryVisible:true},
  {paused:true},{voicePaused:true},{protocolOpen:true},{protocolSaved:true},{protocolSaving:true},
  {earlyExit:true},{ratingOpen:true},{courseGateRequired:true},{courseGate:{}},{courseGateBusy:true},
  {courseGateAttemptRef:{current:{}}},{freshPrivateProfile:true},{freshProfileAwaiting:true},{profileV3Active:true},
  {profileV3Busy:true},{profileV3Fault:true},{nameCorrectionRef:{current:'pending'}},{writtenChatEntry:true},
 ]
 for(const flags of cases){const result=state(flags);assert.equal(result.tarotCanChoose,false,JSON.stringify(flags));assert.equal(result.tarotCanInsert,false,JSON.stringify(flags))}
 for(const flags of [{busy:true},{authRequired:true}])assert.equal(state(flags).tarotCanChoose,false)
})
test('native meditation picker is in-flow, opened once, and reveals only the chosen faces',()=>{
 assert.match(dialogue,/placement=\{nativeTarotPresentation\?'meditation':'dock'\} initialOpen=\{nativeTarotPicker\} revealOnPick=\{nativeTarotPresentation\}/)
 assert.match(picker,/useState\(!revealOnPick\)/)
 assert.match(picker,/revealed=showFaces\|\|index>=0/)
 assert.match(picker,/revealed\?<CardFace card=\{c\} deck=\{deck\}\/>:<CardBack\/>/)
 assert.match(picker,/aria-label=\{revealed\?c\.title\[locale\]:m\.reveal\+' '\+\(i\+1\)\}/)
 assert.match(picker,/initialOpen&&!firstAdmission\.current/)
 assert.match(picker,/disabled=\{disabled\|\|submitDisabled\|\|!message\}/)
 assert.match(css,/\.panel\[data-placement=meditation\]\{position:relative/)
 assert.match(dialogue,/if\(!tarotCanInsert\|\|typeof text/)
})
test('tapping and turning the same card cannot invent, reorder, or submit any other card',()=>{
 for(const count of [1,3,5])for(const locale of ['ru','en','es']){
  let selection=[]
  const chosen=TAROT_CARDS.slice(5,5+count).map(x=>x.id)
  for(const id of chosen)selection=tarotSelection(selection,id,count)
  assert.deepEqual(selection,chosen)
  assert.equal(tarotSelection(selection,'unknown-card',count),null)
  const message=tarotPickerMessage({deck:TAROT_DECKS[0],selected:selection,count,locale,question:'Symbolic reflection'},false)
  assert.ok(message)
  assert.deepEqual(readTarotDiscussion(message,locale)?.selection.cards.map(c=>c.id),chosen)
  selection=tarotSelection(selection,chosen[0],count)
  assert.deepEqual(selection,chosen.slice(1))
  assert.equal(tarotPickerMessage({deck:TAROT_DECKS[0],selected:selection,count,locale,question:'Symbolic reflection'},false),null)
 }
})
