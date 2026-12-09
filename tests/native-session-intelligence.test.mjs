import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeCleanTranscript,nativeSavedRecap} from '../lib/coaching/native-session-intelligence.mjs'
import {projectNativeDraftAttempts} from '../lib/coaching/native-draft-attempts.mjs'
const part=(events,{chunkIndex=0,coachId='mira',id='part-a',first=1}={})=>({id,revision:3,nativeDraft:{chunkIndex,coachId,events:events.map((event,index)=>({sequence:first+index,atMs:1000+index,...event}))}})
const speech=rows=>rows.filter(row=>row.kind==='speech')
const spec={fields:[{id:'first',question:'Question?'},{id:'next',question:'Next question?'}]}
const attemptsFor=history=>projectNativeDraftAttempts(history,spec,(_,text)=>spec.fields.find(field=>field.question===text))
const clean=history=>nativeCleanTranscript(history,attemptsFor(history))
test('exact adjacent provisional pair is collapsed with both sources; real repetitions remain',()=>{
 const history=[part([{coach:'Question?'},{client:'Same',inputFinal:true},{client:'Same',coach:'Thanks'},{client:'Same'},{client:'Same'}])]
 const before=structuredClone(history),attempts=attemptsFor(history),beforeAttempts=structuredClone(attempts),rows=speech(nativeCleanTranscript(history,attempts))
 assert.deepEqual(rows.map(row=>row.text),['Question?','Same','Thanks','Same','Same'])
 assert.deepEqual(rows[1].sources.map(x=>x.sequence),[2,3]);assert.equal(rows[1].state,'settled')
 assert.deepEqual(history,before)
 assert.deepEqual(attempts,beforeAttempts)
})
test('rejected, changed, interrupted and unresolved words remain distinct and literal',()=>{
 const rows=clean([part([{client:'Не хочу',inputFinal:true},{inputRejected:true},{client:'Quiero',inputFinal:true},{client:'No quiero',coach:'Entiendo',coachInterrupted:true},{client:'I am not sure',inputFinal:true}])])
 assert.deepEqual(speech(rows).map(x=>[x.text,x.state]),[['Не хочу','recognition_uncertain'],['Quiero','provisional'],['No quiero','provisional'],['Entiendo','interrupted'],['I am not sure','provisional']])
 assert.equal(rows.filter(x=>x.kind==='rejected').length,1)
})
test('exact pair may cross adjacent chunks, but never a missing chunk, sequence gap or coach change',()=>{
 const a=part([{client:'Same',inputFinal:true}])
 const b=part([{client:'Same'}],{chunkIndex:1,id:'part-b',first:2})
 assert.equal(speech(clean([a,b])).length,1)
 assert.equal(speech(clean([a,b]))[0].state,'settled')
 for(const opts of [{chunkIndex:2,first:2},{chunkIndex:1,first:4},{chunkIndex:1,first:2,coachId:'merlin'}]){
  const history=[a,part([{client:'Same'}],{id:'part-b',...opts})],before=structuredClone(history),rows=clean(history)
  assert.equal(speech(rows).length,2);assert.equal(rows[0].state,'provisional')
  assert.equal(rows.some(x=>x.kind==='gap'),opts.coachId===undefined)
  assert.deepEqual(history,before)
 }
})
test('initial missing prefix and rejection without a preceding caption stay visible',()=>{
 const rows=clean([part([{inputRejected:true},{coach:'Incomplete',coachInterrupted:true}],{chunkIndex:2,first:5})])
 assert.deepEqual(rows.map(x=>x.kind),['gap','rejected','speech'])
 assert.equal(rows[2].state,'interrupted')
})
test('incomplete microphone words remain uncertain and separate from an identical earlier final',()=>{
 const history=[part([{coach:'Question?'},{client:'Unfinished words',inputFinal:true},{client:'Unfinished words',inputIncomplete:true}])]
 const rows=speech(clean(history)).filter(row=>row.role==='client')
 assert.deepEqual(rows.map(row=>[row.sequence,row.text,row.state]),[[2,'Unfinished words','recognition_uncertain'],[3,'Unfinished words','recognition_uncertain']])
 assert.deepEqual(rows.map(row=>row.sources.map(source=>source.sequence)),[[2],[3]])
 const alone=speech(nativeCleanTranscript([part([{client:'Unfinished words',inputIncomplete:true}])]))
 assert.equal(alone[0].state,'recognition_uncertain','missing review metadata cannot turn incomplete words into completion')
})
test('late rejection invalidates the exact completed source without dropping the literal pair or rejection boundary',()=>{
 const history=[part([{coach:'Question?'},{client:'A',inputFinal:true},{client:'A'},{inputRejected:true}])]
 const before=structuredClone(history),rows=clean(history),client=speech(rows).find(row=>row.role==='client')
 assert.equal(client.text,'A')
 assert.equal(client.sequence,2)
 assert.equal(client.state,'recognition_uncertain')
 assert.deepEqual(client.sources.map(source=>source.sequence),[2,3])
 assert.equal(rows.at(-1).kind,'rejected')
 assert.equal(rows.at(-1).sources[0].sequence,4)
 assert.deepEqual(history,before)
})
test('rejection at a newly delivered question never invalidates the previous completed answer',()=>{
 const history=[part([{coach:'Question?'},{client:'A',inputFinal:true},{client:'A'},{coach:'Next question?'},{inputRejected:true}])]
 const rows=clean(history),client=speech(rows).find(row=>row.role==='client')
 assert.equal(client.state,'settled')
 assert.deepEqual(client.sources.map(source=>source.sequence),[2,3])
 assert.equal(rows.at(-1).kind,'rejected')
})
test('an exact client pair with interrupted coach output retains both sources but cannot claim completion',()=>{
 const rows=speech(clean([part([{coach:'Question?'},{client:'A',inputFinal:true},{client:'A',coach:'Part of response',coachInterrupted:true}])]))
 const clients=rows.filter(row=>row.role==='client')
 assert.equal(clients.length,1)
 assert.equal(clients[0].state,'provisional')
 assert.deepEqual(clients[0].sources.map(source=>source.sequence),[2,3])
 assert.equal(rows.at(-1).state,'interrupted')
})
test('completion metadata belongs to one source sequence and missing or mismatched proof stays provisional',()=>{
 const history=[part([{client:'Same'},{client:'Same'}])],attempts=attemptsFor(history)
 const partial=speech(nativeCleanTranscript(history,attempts.slice(0,1)))
 assert.deepEqual(partial.map(row=>row.state),['settled','provisional'],'identical words at another sequence are not proof')
 const mismatched=speech(nativeCleanTranscript(history,[{...attempts[0],text:'Different words'}]))
 assert.ok(mismatched.every(row=>row.state==='provisional'))
 const missing=speech(nativeCleanTranscript(history))
 assert.ok(missing.every(row=>row.state==='provisional'))
 assert.deepEqual(missing.map(row=>row.text),['Same','Same'])
 assert.deepEqual(missing.map(row=>row.sources[0].sequence),[1,2])
})
test('recap contains only canonical nonempty saved values and exact settled same-field hints',()=>{
 const saved=[{fieldId:'goal',label:'Цель',status:'candidate',value:'Не хочу спешить'},{fieldId:'missing',label:'Missing',status:'skipped',value:''},{fieldId:'empty',label:'Empty',status:'candidate',value:' '},{fieldId:'manual',label:'Manual',status:'candidate',value:'Client edit'}]
 const attempts=[{fieldId:'goal',text:'Не хочу спешить',sequence:2,settled:true,state:'candidate'},{fieldId:'goal',text:'Не хочу спешить',sequence:3,settled:false,state:'candidate'},{fieldId:'goal',text:'Не хочу спешить',sequence:4,settled:true,state:'recognition_uncertain'},{fieldId:'other',text:'Не хочу спешить',sequence:5,settled:true,state:'candidate'},{fieldId:'goal',text:'Хочу спешить',sequence:6,settled:true,state:'candidate'},{fieldId:'new',text:'Never saved',sequence:7,settled:true,state:'candidate'}]
 assert.deepEqual(nativeSavedRecap(saved,attempts),[{fieldId:'goal',label:'Цель',value:'Не хочу спешить',matchingSequences:[2]},{fieldId:'manual',label:'Manual',value:'Client edit',matchingSequences:[]}])
 assert.deepEqual(nativeSavedRecap([],attempts),[])
})
