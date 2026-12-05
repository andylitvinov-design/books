import test from 'node:test'
import assert from 'node:assert/strict'
import {newAnalysisProtocol,appendAnalysisTurn,analysisQuestionField,provisionalAnalysisAnswers,reviewAnalysisProtocol,analysisJournalDraft,readAnalysisJournal,analysisVoiceInstruction} from '../lib/coaching/express-analysis-voice.mjs'
import {createAnalysisRecorder,findAnalysisDraft} from '../lib/coaching/express-analysis-recording.mjs'
import {EXPRESS_ANALYSIS_COPY} from '../lib/coaching/express-analysis-intake.mjs'
const id='11111111-1111-4111-8111-111111111111'
const base=()=>newAnalysisProtocol({id,personaId:'merlin',locale:'ru'})
const turn=(id,text,field=null)=>({id,role:'client',text,field,final:true})
const day={timezone:'America/Toronto',localDay:'2026-12-05'}
test('all completed actual turns remain, ambiguous fields stay unassigned, no interim or invented completion',()=>{
 let p=base()
 assert.equal(analysisQuestionField(EXPRESS_ANALYSIS_COPY.ru.questions[0],'ru'),'request')
 assert.equal(analysisQuestionField('unrelated','ru'),null)
 assert.throws(()=>appendAnalysisTurn(p,{...turn('x','нет'),final:false}))
 p=appendAnalysisTurn(p,turn('1','Хочу разобраться','request'))
 p=appendAnalysisTurn(p,turn('2','Ещё важная деталь'))
 p=appendAnalysisTurn(p,turn('3','Другой результат','idealOutcome'))
 assert.equal(p.turns.length,3)
 assert.equal(appendAnalysisTurn(p,turn('2','Ещё важная деталь')).turns.length,3)
 assert.throws(()=>appendAnalysisTurn(p,turn('2','изменено')))
 assert.deepEqual(provisionalAnalysisAnswers(p),{request:'Хочу разобраться',idealOutcome:'Другой результат'})
 assert.throws(()=>reviewAnalysisProtocol(p,{request:'x'},true))
 const reviewed=reviewAnalysisProtocol(p,{request:'x',idealOutcome:'y',priorityQuestion:'z'},true)
 assert.equal(reviewed.turns.length,3)
 assert.equal(reviewed.status,'reviewed')
 assert.throws(()=>appendAnalysisTurn(reviewed,turn('4','x')))
 const row=analysisJournalDraft(reviewed,{...day,revision:1})
 assert.equal(readAnalysisJournal(row,{personaId:'merlin',locale:'ru'}).protocol.status,'reviewed')
 assert.equal(readAnalysisJournal(row,{personaId:'mira'}),null)
 assert.equal(readAnalysisJournal({...row,locale:'en'}),null)
 assert.ok(analysisVoiceInstruction('merlin','ru',p).includes('NOT a diagnosis'))
})
test('serialized save, readback, retry and recovery preserve every reply and original identity',async()=>{
 let saved=null,fail=true,attempts=0
 const recorder=createAnalysisRecorder({protocol:base(),...day,save:async draft=>{
  attempts++
  if(fail){fail=false;throw Error('offline')}
  saved={...draft,revision:draft.revision+1};return saved
 }})
 recorder.append(turn('1','первый','request'))
 await assert.rejects(recorder.flush())
 recorder.append(turn('2','второй'))
 await recorder.flush()
 assert.equal(attempts,3)
 assert.equal(recorder.state().saved,true)
 assert.equal(saved.revision,2)
 assert.equal(readAnalysisJournal(saved).protocol.turns.length,2)
 const found=await findAnalysisDraft({fetcher:async()=>({entries:[saved],nextCursor:null}),accountId:'owner',personaId:'merlin',locale:'ru'})
 assert.equal(found.protocol.id,id)
 assert.equal(found.revision,2)
})
