import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../components/app/development-program.jsx',import.meta.url),'utf8')
const code=src.slice(src.indexOf('  async function saveGoals()'),src.indexOf('  return <section id="hh-development-program"'))
function harness(){
 const events=[],lifetime={current:true},saveLock={current:false}
 let complete,count=0
 const pending=new Promise(r=>complete=r)
 const scope={
  busy:false,loaded:true,lifetime,saveLock,accountId:'owner-a',
  GOAL_RATING_KEYS:['a','b','c'],goalDraft:{a:'',b:'',c:''},goalDraftDirty:false,goals:{targets:{}},revision:3,
  goalCopy:{missing:'missing'},t:{saved:'saved',conflict:'conflict',saveError:'error'},
  setError:v=>events.push(['error',v]),setBusy:v=>events.push(['busy',v]),setSavedMessage:v=>events.push(['message',v]),
  setGoals:v=>events.push(['goals',v]),setGoalDraft:v=>events.push(['ratings',v]),setGoalDraftDirty:v=>events.push(['rating-dirty',v]),
  setRevision:v=>events.push(['revision',v]),setDirty:v=>events.push(['dirty',v]),setActivePanel:v=>events.push(['panel',v]),
  appFetch:async(...args)=>{count++;assert.equal(args[3].accountId,'owner-a');return pending},
  window:{dispatchEvent:event=>events.push(['event',event.type])},Event:class {constructor(type){this.type=type}},
 }
 const save=new Function(...Object.keys(scope),code+';return saveGoals')(...Object.values(scope))
 return {save,lifetime,complete,count:()=>count,events}
}
test('development goal state and requests are bound to the mounted owner',()=>{
 assert.match(src,/<DevelopmentProgramForAccount key=\{accountId\}/)
 assert.match(src,/useLayoutEffect\(\(\)=>\{lifetime.current=true;return \(\)=>\{lifetime.current=false\}\},\[\]\)/)
})
test('two rapid saves produce only one write; a departed owner cannot emit a global event',async()=>{
 const h=harness(),first=h.save(),second=h.save()
 h.lifetime.current=false
 const before=h.events.length
 h.complete({goals:{targets:{}},revision:4})
 await Promise.all([first,second])
 assert.equal(h.count(),1)
 assert.equal(h.events.length,before)
})
test('a successful current owner save retains goal revision and local refresh event',async()=>{
 const h=harness(),p=h.save()
 h.complete({goals:{targets:{}},revision:4})
 await p
 assert.equal(h.count(),1)
 assert.deepEqual(h.events.filter(e=>e[0]==='revision'),[['revision',4]])
 assert.deepEqual(h.events.filter(e=>e[0]==='event'),[['event','hh:goal-checkin-saved']])
 assert.deepEqual(h.events.at(-1),['busy',false])
})
