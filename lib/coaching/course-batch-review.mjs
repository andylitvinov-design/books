import { checkpointVolunteeredEvidence, checkpointLiveAnswerMismatch } from './coach-course-question-binding.mjs'
import { resolveClarityDialogueRelease } from './clarity-scenario-releases.mjs'
import { clarityReleaseGateFields } from './clarity-scenario-releases-content.mjs'
import { bindVerbatimTopicEvidence, coachProtocolEvidenceVeto } from './coach-protocol-relevance.mjs'
import { protocolAnswerClass } from './coach-protocol-validation-gate.mjs'

const copy = {
  en: { prompt: 'Please review these statements from your answer.', accept: 'Confirm these statements', decline: 'Review individually' },
  ru: { prompt: 'Проверьте эти высказывания из вашего ответа.', accept: 'Подтверждаю эти высказывания', decline: 'Проверить по отдельности' },
  es: { prompt: 'Revisa estas afirmaciones de tu respuesta.', accept: 'Confirmo estas afirmaciones', decline: 'Revisar por separado' },
}
const decisionLabels={en:['Confirmed','Corrected','Skipped'],ru:['Подтверждено','Исправлено','Пропущено'],es:['Confirmado','Corregido','Omitido']}
export function courseBatchCopy(locale) { return copy[locale] }

// Use the same literal clause binder as the existing single-question flow. Each
// candidate belongs to one field and never answers a permission, rating or practice.
export function courseBatchFacts(template, locale, content, issuedQuestion) {
  if (!Object.hasOwn(copy, locale) || template?.programType !== 'coaching' ||
      !Array.isArray(template.fields) || typeof content !== 'string' || content.length > 900 ||
      !content.trim()) return []
  const fields = template.fields.map(field => ({...field, label: field.label[locale], question: field.question[locale]}))
  let answers, currentFieldId
  if(template.releaseId===''){
    if(protocolAnswerClass(content)!=='candidate'||coachProtocolEvidenceVeto(content))return []
    answers=checkpointVolunteeredEvidence(fields,content).answers
  }else{
    const release=resolveClarityDialogueRelease(template.sessionId,template.releaseId)
    if(!release||release.id!==template.releaseId||release.scenarioVersion!==template.schemaVersion)return []
    const gates=clarityReleaseGateFields(template.sessionId,release.id)
    const matching=fields.filter(field=>field.question===issuedQuestion)
    if(matching.length!==1)return []
    const current=matching[0]
    const start=gates.findIndex(gate=>gate.id===current.id)
    if(start<0)return []
    currentFieldId=current.id
    // Only exact, named statements for the pending part of this stage can be reviewed together.
    // The released gate definitions own consent, ratings, practice dependencies and the ordering.
    const eligible=[]
    for(const gate of gates.slice(start)){
      const field=fields.find(row=>row.id===gate.id)
      if(!field||field.stageId!==current.stageId||gate.kind!=='text'||gate.requiresConsent||
         field.kind!=='text'||field.requiresSeparateReview||field.separate||field.metric)break
      eligible.push(field)
    }
    const clauses=content.split(/[;\n]+/u).map(clause=>clause.trim())
    if(clauses.length<2||clauses.length>3)return []
    answers=bindVerbatimTopicEvidence(fields,content,{separator:/[;\n]+/u}).answers
    // A released field label can itself be a question. Apply the evidence veto to every literal answer.
    if(answers.length!==clauses.length||answers.some(f=>!eligible.some(row=>row.id===f.fieldId)||
       protocolAnswerClass(f.quote)!=='candidate'||coachProtocolEvidenceVeto(f.quote)))return []

  }
  const facts = answers.filter(({fieldId, quote}) => {
    const field = fields.find(row => row.id === fieldId)
    return typeof field.label === 'string' && field.label.length<=100 && field.kind === 'text' && !field.requiresConsent && !field.requiresSeparateReview &&
      !/(?:consent|rating|score|metric|practice|exercise|trial|observation|review|symptom|diagnos|medication|safety|^outer_|^inner_)/u.test(fieldId) &&
      protocolAnswerClass(quote) === 'candidate' && !coachProtocolEvidenceVeto(quote) &&
      !checkpointLiveAnswerMismatch(fieldId, quote, field.question) && content.includes(quote)
  }).map(fact => ({ ...fact, label: fields.find(field => field.id === fact.fieldId).label }))
  if(currentFieldId&&!facts.some(fact=>fact.fieldId===currentFieldId))return []
  return facts.length >= 2 && facts.length <= 3 && new Set(facts.map(f => f.quote)).size === facts.length ? facts : []
}
export function courseBatchPrompt(facts, locale) {
  return [copy[locale].prompt, ...facts.map(({label, quote}) => label + ' — «' + quote + '»')].join('\n')
}
export function courseBatchEvidence(template, turns, sourceIndex, locale, choices) {
  const source = turns[sourceIndex], prompt = turns[sourceIndex + 1], confirmation = turns[sourceIndex + 2]
  if (!Number.isInteger(sourceIndex) || sourceIndex < 1 || turns[sourceIndex - 1]?.role !== 'assistant' ||
      source?.role !== 'user' || source.unanswered === true || source.interim === true || source.recognitionUncertain === true ||
      prompt?.role !== 'assistant' || prompt.interrupted === true || confirmation?.role !== 'user' ||
      confirmation.unanswered === true || confirmation.interim === true || confirmation.recognitionUncertain === true || !Object.hasOwn(copy,locale)) return []
  const facts = courseBatchFacts(template, locale, source.content, turns[sourceIndex - 1].content)
  if (!facts.length || prompt.content!==courseBatchPrompt(facts,locale)) return []
  if(!choices)return confirmation.content===copy[locale].accept?facts:[]
  const decisions=courseBatchDecisions(facts,choices)
  if(confirmation.content!==courseBatchDecisionText(facts,decisions,locale))return []
  return facts.map((fact,i)=>({...fact,decision:decisions[i].decision,reviewedValue:decisions[i].value??fact.quote}))
}

// The browser sends IDs and explicit owner choices. Original quotations always
// come from the encrypted source turn and are rederived inside the gate.
export function courseBatchDecisions(facts, choices) {
  if (!Array.isArray(choices) || choices.length !== facts.length) throw Error('COACH_COURSE_GATE_INVALID')
  return facts.map((fact,i) => {
    const choice=choices[i]
    if (choice?.fieldId !== fact.fieldId || !['confirm','correct','skip'].includes(choice.decision) ||
        Object.keys(choice).sort().join(',') !== (choice.decision==='correct'?'decision,fieldId,value':'decision,fieldId')) throw Error('COACH_COURSE_GATE_INVALID')
    if(choice.decision==='correct' && (typeof choice.value!=='string' || choice.value!==choice.value.trim() ||
      choice.value===fact.quote || choice.value.length>300 || protocolAnswerClass(choice.value)!=='candidate' ||
      coachProtocolEvidenceVeto(choice.value))) throw Error('COACH_COURSE_GATE_INVALID')
    return {fieldId:fact.fieldId,decision:choice.decision,...(choice.decision==='correct'?{value:choice.value}:{})}
  })
}
export function courseBatchDecisionText(facts, choices, locale) {
  const labels=decisionLabels[locale]
  return choices.map((choice,i)=>labels[['confirm','correct','skip'].indexOf(choice.decision)]+' · '+facts[i].label+
    (choice.decision==='skip'?'':' — «'+(choice.value??facts[i].quote)+'»')).join('\n')
}
function sameClarityVisit(first,...rest){
  return Boolean(first?.visitId&&first.coachId&&[first,...rest].every(t=>t?.visitId===first.visitId&&t.coachId===first.coachId&&
    (t.role!=='assistant'||t.authorPersonaId===first.coachId)))
}

// Both the mounted review and the encrypted draft reader use the same issued question and finalized source turn.
export function clarityCourseBatchPending(template,turns,locale,review,sourceTurnIndex=(turns?.length??0)-1){
  if(!template?.releaseId||!Array.isArray(turns)||!Number.isInteger(sourceTurnIndex)||sourceTurnIndex<1)return null
  const question=turns[sourceTurnIndex-1],source=turns[sourceTurnIndex]
  if(question?.role!=='assistant'||question.interrupted||source?.role!=='user'||(source.unanswered&&sourceTurnIndex!==turns.length-1)||source.interim||source.recognitionUncertain===true||!sameClarityVisit(question,source))return null
  const fields=courseBatchFacts(template,locale,source.content,question.content)
  if(!fields.length||fields.some(f=>{
    const previous=review?.events?.findLast(e=>e.fieldId===f.fieldId)
    return previous&&previous.status!=='not_explored'
  }))return null
  const fieldId=template.fields.find(field=>field.question[locale]===question.content)?.id
  return {kind:'batch',id:'clarity-batch:'+sourceTurnIndex,sourceTurnIndex,fields,text:courseBatchPrompt(fields,locale),fieldId}
}

export function clarityCourseBatchReceipt(template,turns,locale,review,source){
  const echo=turns[source+1],owner=turns[source+2]
  if(echo?.role!=='assistant'||echo.interrupted||typeof echo.content!=='string'||!echo.content.startsWith(copy[locale]?.prompt+'\n')||
     owner?.role!=='user'||owner.unanswered||owner.interim||owner.recognitionUncertain===true||typeof owner.content!=='string'||!sameClarityVisit(turns[source-1],turns[source],echo,owner))return null
  const pending=clarityCourseBatchPending(template,turns,locale,review,source)
  if(!pending||pending.text!==echo.content)return null
  let decisions
  if(owner.content!==copy[locale].accept){
    const lines=owner.content.split('\n')
    if(lines.length!==pending.fields.length)return null
    const choices=pending.fields.map((fact,i)=>{
      const fieldId=fact.fieldId,line=lines[i]
      for(const decision of ['confirm','skip']){
        const choice={fieldId,decision}
        if(line===courseBatchDecisionText([fact],[choice],locale))return choice
      }
      const prefix=decisionLabels[locale][1]+' · '+fact.label+' — «'
      return line.startsWith(prefix)&&line.endsWith('»')?{fieldId,decision:'correct',value:line.slice(prefix.length,-1)}:null
    })
    try{decisions=courseBatchDecisions(pending.fields,choices)}catch{return null}
    if(courseBatchDecisionText(pending.fields,decisions,locale)!==owner.content)return null
  }
  return {fields:pending.fields,decisions}
}
export function pendingCourseBatchRows(rows,prompt) {
  if(prompt?.kind!=='batch')return rows
  return rows.map(row=>{
    const fact=prompt.fields.find(field=>field.fieldId===row.id)
    return fact?{...row,status:'needs_confirmation',quote:fact.quote,turnIndex:prompt.sourceTurnIndex,source:'visible_prompt_capture'}:row
  })
}
