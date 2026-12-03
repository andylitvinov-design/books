import {parseTensionRating} from './relax-tension-rating.mjs'
// Exact first-party evidence adapter for the Therapy protocol. No fuzzy
// matching, provider tool claim, guessed consent, or automatic clinical fact.
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,antiStressMiniScenario,antiStressScenario,MY_GROUND_TEMPLATE_VERSION} from './anti-stress-course.mjs'
import {bindVerbatimTopicEvidence,coachProtocolEvidenceVeto} from './coach-protocol-relevance.mjs'
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLocaleLowerCase().replace(/[¿¡“”«»]/gu,'').replace(/[.!?…:]+$/u,'').replace(/\s+/gu,' ').trim():''
const yes=new Set(['yes','correct','yes that is correct','да','верно','да верно','sí','correcto','sí es correcto'].map(norm))
const skip=new Set(['skip','skip it','пропустить','пропустим','omitir','omítelo'].map(norm))
const aliases={
 accepted:['accepted','try','adapt','i want to try','попробовать','изменить','согласен','согласна','probar','adaptar','acepto'],
 declined:['declined','no','skip','decline','отказ','нет','пропустить','rechazo','omitir'],
 imagery:['imagery','image','образ','imagen'],
 nonvisual:['nonvisual','nonvisual anchor','невизуальная опора','anclaje no visual'],
 comfortable:['comfortable','комфортно','комфортным','cómodo','cómoda'],
 neutral:['neutral','нейтрально','нейтральным','neutro','neutra'],
 uncomfortable:['uncomfortable','некомфортно','некомфортным','incómodo','incómoda'],
 not_tried:['not tried','не пробовал','не пробовала','no probado','no probé'],
 attempted:['attempted','i tried','попробовал','попробовала','probé'],
 adapted:['adapted','i adapted','изменил','изменила','adapté'],
 stopped:['stopped','i stopped','остановился','остановилась','detuve'],
 not_attempted:['not attempted','не делал','не делала','no lo intenté']
}
export function antiStressReviewEcho(answer,locale='en'){
 return ({en:'I recorded: ',ru:'Я записал: ',es:'He anotado: '}[locale]||'I recorded: ')+answer+({en:'. Is that correct?',ru:'. Верно?',es:'. ¿Es correcto?'}[locale]||'. Is that correct?')
}
function valueFor(field,answer,locale){
 const v=norm(answer)
 if(!v||answer.length>2000)return null
 if(skip.has(v))return {status:'skipped',value:null}
 if(field.kind==='rating'){
  const value=['stress_before','stress_after'].includes(field.id)?parseTensionRating(answer,locale):/^(?:10|[0-9])$/.test(v)?Number(v):null
  return value===null?null:{status:'confirmed',value}
 }
 // Use the same conservative evidence veto as the batch-review path. A
 // confirmed echo of a repeat request, process command, question or reported
 // speech must not turn it into a personal protocol fact.
 if(field.kind==='text')return !yes.has(v)&&!['no','нет'].includes(v)&&!coachProtocolEvidenceVeto(answer)?{status:'confirmed',value:answer.trim()}:null
 if(field.kind!=='choice')return null
 // The try/adapt/skip question is not a yes/no question. A bare yes cannot
 // establish practice permission. Meditation has its own yes/no question.
 if(field.id==='meditation_consent'&&yes.has(v))return {status:'confirmed',value:'accepted'}
 const matches=field.choices.filter(x=>[x.replaceAll('_',' '),...(aliases[x]||[])].map(norm).includes(v))
 return matches.length===1?{status:'confirmed',value:matches[0]}:null
}
export function antiStressExactObservedReview({sessionId,turns,locale='en',scenarioVersion,template}={}){
 const mini=sessionId===ANTI_STRESS_MINI_SESSION_ID
 if(mini&&scenarioVersion!==undefined&&scenarioVersion!==ANTI_STRESS_MINI_VERSION)return null
 const scenario=mini?antiStressMiniScenario(locale,template):antiStressScenario(sessionId,locale,{version:scenarioVersion,template})
 if(!scenario||!Array.isArray(turns)||turns.length<4)return null
 const [q,a,echo,ack]=turns.slice(-4)
 if([q,a,echo,ack].some(t=>t?.kind!=='turn'||t.proof!=='server_observed_final_turn'||typeof t.turnId!=='string'||t.scenarioVersion!==scenario.version||t.sessionId!==sessionId||
  t.courseRunId!==ack.courseRunId||t.protocolId!==ack.protocolId||t.segmentId!==ack.segmentId||t.connectionId!==ack.connectionId||t.coachId!==ack.coachId)||
  new Set([q,a,echo,ack].map(t=>t.turnId)).size!==4||q.role!=='coach'||a.role!=='client'||echo.role!=='coach'||ack.role!=='client'||
  !(q.atMs<=a.atMs&&a.atMs<=echo.atMs&&echo.atMs<=ack.atMs)||!yes.has(norm(ack.text))||
  norm(echo.text)!==norm(antiStressReviewEcho(a.text,locale)))return null
 const field=scenario.fields.find(f=>norm(f.question)===norm(q.text))
 if(!field)return null
 const answer=valueFor(field,a.text,locale)
 if(!answer)return null
 return {kind:'review',proof:'server_observed_explicit_field_review',role:'client',fieldId:field.id,...answer,
  questionTurnId:q.turnId,answerTurnId:a.turnId,confirmationTurnId:ack.turnId,
  courseRunId:ack.courseRunId,sessionId,protocolId:ack.protocolId,scenarioVersion:scenario.version,segmentId:ack.segmentId,connectionId:ack.connectionId,coachId:ack.coachId,atMs:ack.atMs}
}

// A private provider may suggest labels, but every value must be a separate
// literal span from the same finalized client turn. Only the client can accept.
export function antiStressBatchReviewEcho(fields,locale='en'){
 return antiStressReviewEcho(fields.map(field=>field.label+': '+field.quote).join('; '),locale)
}
export function antiStressObservedBatch({sessionId,turns,locale='en',scenarioVersion,template,decision=false}={}){
 // The original unpinned My Ground v1 never offered batch review. Additional
 // sessions use it only when their exact immutable editorial edition is bound.
 const pinned=template?.sessionId===sessionId&&template?.schemaVersion===scenarioVersion&&template?.programType==='therapy'
 if((scenarioVersion!==MY_GROUND_TEMPLATE_VERSION&&!pinned)||!['en','ru','es'].includes(locale)||!Array.isArray(turns))return null
 const scenario=antiStressScenario(sessionId,locale,{version:scenarioVersion,template})
 const window=turns.slice(decision?-4:-3)
 if(!scenario||window.length!==(decision?4:3))return null
 const [q,answer,echo,ack]=window
 if(window.some((turn,i)=>turn?.kind!=='turn'||turn.proof!=='server_observed_final_turn'||
   typeof turn.turnId!=='string'||turn.sessionId!==sessionId||turn.scenarioVersion!==scenarioVersion||
   turn.courseRunId!==q.courseRunId||turn.protocolId!==q.protocolId||turn.segmentId!==q.segmentId||
   turn.connectionId!==q.connectionId||turn.coachId!==q.coachId||i>0&&turn.atMs<window[i-1].atMs)||
   new Set(window.map(t=>t.turnId)).size!==window.length||q.role!=='coach'||answer.role!=='client'||echo.role!=='coach'||
   decision&&(ack.role!=='client'||!yes.has(norm(ack.text))&&!skip.has(norm(ack.text)))||
   coachProtocolEvidenceVeto(answer.text)||typeof echo.text!=='string')return null
 const fields=scenario.fields.filter(field=>field.kind==='text')
 if(!fields.some(field=>norm(field.question)===norm(q.text)))return null
 const marker=antiStressReviewEcho('',locale)
 const boundary=marker.indexOf('.')
 const prefix=marker.slice(0,boundary),suffix=marker.slice(boundary)
 const spoken=echo.text.trim()
 if(!spoken.startsWith(prefix)||!spoken.endsWith(suffix))return null
 const body=spoken.slice(prefix.length,-suffix.length).trim()
 const clauses=body.split(/[;\n]+|(?<=[.!])\s+(?=\p{Lu})/u)
 if(clauses.length<2||clauses.length>3)return null
 const {answers}=bindVerbatimTopicEvidence(fields,body)
 if(answers.length!==clauses.length)return null
 const clientClauses=answer.text.split(/[;\n]+|(?<=[.!])\s+(?=\p{Lu})/u)
  .map(clause=>clause.trim().replace(/[.!]+$/u,''))
 if(new Set(answers.map(item=>item.quote)).size!==answers.length||
   answers.some(item=>clientClauses.filter(clause=>clause===item.quote).length!==1||coachProtocolEvidenceVeto(item.quote)))return null
 const skipped=decision&&skip.has(norm(ack.text))
 return {kind:'review_batch',proof:'server_observed_explicit_batch_review',role:'client',locale,
  fields:answers.map(({fieldId,quote})=>({fieldId,value:skipped?null:quote,status:skipped?'skipped':'confirmed'})),
  questionTurnId:q.turnId,answerTurnId:answer.turnId,echoTurnId:echo.turnId,confirmationTurnId:ack?.turnId,
  courseRunId:q.courseRunId,sessionId,protocolId:q.protocolId,scenarioVersion,segmentId:q.segmentId,
  connectionId:q.connectionId,coachId:q.coachId,atMs:(ack??echo).atMs}
}

export function antiStressPendingBatch(log,template){
 if(!Array.isArray(log?.pendingFieldIds)||!log.pendingFieldIds.length||!Array.isArray(log.turns))return null
 const echoIndex=log.pendingEchoTurnId===undefined?log.turns.length-1:log.turns.findIndex(turn=>turn.turnId===log.pendingEchoTurnId)
 if(echoIndex<2)return null
 const turns=log.turns.slice(echoIndex-2,echoIndex+1)
 for(const locale of ['en','ru','es']){
  const batch=antiStressObservedBatch({sessionId:log.sessionId,scenarioVersion:log.scenarioVersion,template,turns,locale})
  if(batch&&batch.courseRunId===log.courseRunId&&batch.protocolId===log.protocolId&&
    batch.fields.length===log.pendingFieldIds.length&&batch.fields.every((field,index)=>field.fieldId===log.pendingFieldIds[index]))return batch
 }
 return null
}
