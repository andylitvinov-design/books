// Server-side structural persistence guard. No clinical, provider or ASR provenance claims.
import {isAnalysisJournalSource} from './express-analysis-journal-identity.mjs'
import {readAnalysisJournal,analysisReviewProblems} from './express-analysis-voice.mjs'
const fail=()=>{throw Error('ANALYSIS_JOURNAL_SCOPE_INVALID')}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function assertAnalysisJournalWrite(previous,next){
 const prior=isAnalysisJournalSource(previous),current=isAnalysisJournalSource(next)
 if(!prior&&!current)return
 if(previous&&prior!==current||!current||next.material!==undefined)fail()
 const value=readAnalysisJournal({...next,revision:Math.max(1,next.revision+1)})
 if(!value)fail()
 const p=value.protocol
 if(p.status==='reviewed'&&analysisReviewProblems(p.answers,p.locale).length)fail()
 if(!previous){if(p.status!=='draft'||Object.keys(p.answers).length)fail();return}
 const old=readAnalysisJournal(previous)
 if(!old||old.protocol.status==='reviewed'||old.protocol.id!==p.id||old.protocol.personaId!==p.personaId||old.protocol.locale!==p.locale||
    old.timezone!==value.timezone||old.localDay!==value.localDay||old.protocol.turns.length>p.turns.length||
    !same(old.protocol.turns,p.turns.slice(0,old.protocol.turns.length))||
    p.status==='draft'&&!same(old.protocol.answers,p.answers))fail()
}
