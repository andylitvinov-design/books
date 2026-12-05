import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'

const packet=(value={})=>({audio:[],output:null,turnComplete:false,interrupted:false,...value})
const gate=()=>new NativeCoachInputGate({tailMs:650})
const question=(g,now=1000)=>g.noteCompletedRows([{role:'coach',text:'Как вам такой взгляд?'}],now)
const voiced=g=>g.noteSentFrame(.02,64)

test('silence and unsolicited provider output cannot become a second coach turn',()=>{
 const g=gate()
 question(g)
 assert.equal(g.rejectUnsolicited(packet({audio:['pcm'],output:'Понял вас. Готовы продолжить?'})),true)
 assert.equal(g.rejectUnsolicited(packet({output:'Готовы продолжить?'})),true)
 assert.equal(g.rejectUnsolicited(packet({turnComplete:true})),true)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),false)
 assert.equal(g.canSend(2000),true)
 assert.equal(g.nextQuestionReminder(15999),null)
 assert.match(g.nextQuestionReminder(16000).realtimeInput.text,/last unanswered question/)
 assert.equal(g.nextQuestionReminder(50000),null)
})

test('wait 15 seconds after playback, repeat at most once, and unlock on actual answer',()=>{
 const g=gate()
 question(g)
 g.playbackStart()
 assert.equal(g.nextQuestionReminder(30000),null)
 g.playbackEnd(5000)
 assert.equal(g.nextQuestionReminder(20649),null)
 assert.ok(g.nextQuestionReminder(20650))
 g.noteCompletedRows([{role:'coach',text:'Как вы относитесь к этой мысли?'}],21000)
 assert.equal(g.nextQuestionReminder(50000),null)
 g.noteCompletedRows([{role:'client',text:'Мне близка эта мысль.'}],50001)
 assert.equal(g.waitingForAnswer(),false)
 question(g,50002)
 assert.ok(g.nextQuestionReminder(65002))
})

test('VAD noise and unfinished ASR do not unlock any output or protocol answer',()=>{
 const g=gate()
 question(g);voiced(g)
 const held=g.filterHumanReply({interimInputTranscription:{text:'Эм'},outputTranscription:{text:'Понял вас.'}},['pcm1'],2000)
 assert.deepEqual(held.audio,[])
 assert.equal(held.content.outputTranscription,undefined)
 const result=g.filterHumanReply({turnComplete:true,outputTranscription:{text:'Готовы продолжить?'}},['pcm2'],3000)
 assert.deepEqual(result.audio,[])
 assert.equal(result.content.outputTranscription,undefined)
 assert.equal(result.content.inputRejected,true)
 g.noteCompletedRows([{role:'client',rejected:true,text:''}],3000)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),true)
})

test('late final real speech releases queued audio in order and preserves coach caption',()=>{
 const g=gate();voiced(g)
 assert.deepEqual(g.filterHumanReply({outputTranscription:{text:'Благодарю.'}},['a'],1000).audio,[])
 const result=g.filterHumanReply({inputTranscription:{text:'Да, мне близко.',finished:true},outputTranscription:{text:'Как вы сейчас?'},turnComplete:true},['b'],2000)
 assert.deepEqual(result.audio,['a','b'])
 assert.equal(result.content.outputTranscription.text,'Благодарю. Как вы сейчас?')
})

test('an app greeting is permitted and a direct repeat request retains the question',()=>{
 const g=gate();g.beginCoachTurn()
 assert.equal(g.rejectUnsolicited(packet({audio:['a']})),false)
 g.finishCoachTurn();question(g)
 g.noteCompletedRows([{role:'client',text:'Повторите вопрос'}],2000)
 assert.equal(g.waitingForAnswer(),true)
 assert.equal(g.mayRepairQuestion(),true)
})

test('shared native UI gates output, captures only permitted captions, and blocks pacing while waiting',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.ok(panel.includes('r.inputGate.rejectUnsolicited(packet)'))
 assert.ok(panel.includes('r.inputGate.filterHumanReply(inputObserved,packet.audio,Date.now())'))
 assert.ok(panel.includes('r.inputGate.noteCompletedRows(captionRows,performance.now())'))
 assert.ok(panel.includes('for(const data of reply.audio)'))
 assert.ok(panel.includes('!r.inputGate.waitingForAnswer()'))
 assert.ok(panel.includes('r.inputGate.nextQuestionReminder(performance.now())'))
})
