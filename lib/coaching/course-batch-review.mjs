import { checkpointVolunteeredEvidence, checkpointLiveAnswerMismatch } from './coach-course-question-binding.mjs'
import { coachProtocolEvidenceVeto } from './coach-protocol-relevance.mjs'
import { protocolAnswerClass } from './coach-protocol-validation-gate.mjs'

const copy = {
  en: { prompt: 'Please review these statements from your answer.', accept: 'Confirm these statements', decline: 'Review individually' },
  ru: { prompt: 'Проверьте эти высказывания из вашего ответа.', accept: 'Подтверждаю эти высказывания', decline: 'Проверить по отдельности' },
  es: { prompt: 'Revisa estas afirmaciones de tu respuesta.', accept: 'Confirmo estas afirmaciones', decline: 'Revisar por separado' },
}
export function courseBatchCopy(locale) { return copy[locale] }

// Use the same literal clause binder as the existing single-question flow. Each
// candidate belongs to one field and never answers a permission, rating or practice.
export function courseBatchFacts(template, locale, content) {
  if (!Object.hasOwn(copy, locale) || template?.programType !== 'coaching' || template.releaseId !== '' ||
      !Array.isArray(template.fields) || typeof content !== 'string' || content.length > 900 ||
      protocolAnswerClass(content) !== 'candidate' || coachProtocolEvidenceVeto(content)) return []
  const fields = template.fields.map(field => ({...field, label: field.label[locale], question: field.question[locale]}))
  const { answers } = checkpointVolunteeredEvidence(fields, content)
  const facts = answers.filter(({fieldId, quote}) => {
    const field = fields.find(row => row.id === fieldId)
    return typeof field.label === 'string' && field.label.length<=100 && field.kind === 'text' && !field.requiresConsent && !field.requiresSeparateReview &&
      !/(?:consent|rating|score|metric|practice|exercise|trial|observation|review|symptom|diagnos|medication|safety|^outer_|^inner_)/u.test(fieldId) &&
      protocolAnswerClass(quote) === 'candidate' && !coachProtocolEvidenceVeto(quote) &&
      !checkpointLiveAnswerMismatch(fieldId, quote, field.question) && content.includes(quote)
  }).map(fact => ({ ...fact, label: fields.find(field => field.id === fact.fieldId).label }))
  return facts.length >= 2 && facts.length <= 3 && new Set(facts.map(f => f.quote)).size === facts.length ? facts : []
}
export function courseBatchPrompt(facts, locale) {
  return [copy[locale].prompt, ...facts.map(({label, quote}) => label + ' — «' + quote + '»')].join('\n')
}
export function courseBatchEvidence(template, turns, sourceIndex, locale, choices) {
  const source = turns[sourceIndex], prompt = turns[sourceIndex + 1], confirmation = turns[sourceIndex + 2]
  if (!Number.isInteger(sourceIndex) || sourceIndex < 1 || turns[sourceIndex - 1]?.role !== 'assistant' ||
      source?.role !== 'user' || source.unanswered === true || source.interim === true ||
      prompt?.role !== 'assistant' || prompt.interrupted === true || confirmation?.role !== 'user' ||
      confirmation.unanswered === true || confirmation.interim === true || !Object.hasOwn(copy,locale)) return []
  const facts = courseBatchFacts(template, locale, source.content)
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
  const labels={en:['Confirmed','Corrected','Skipped'],ru:['Подтверждено','Исправлено','Пропущено'],es:['Confirmado','Corregido','Omitido']}[locale]
  return choices.map((choice,i)=>labels[['confirm','correct','skip'].indexOf(choice.decision)]+' · '+facts[i].label+
    (choice.decision==='skip'?'':' — «'+(choice.value??facts[i].quote)+'»')).join('\n')
}
export function pendingCourseBatchRows(rows,prompt) {
  if(prompt?.kind!=='batch')return rows
  return rows.map(row=>{
    const fact=prompt.fields.find(field=>field.fieldId===row.id)
    return fact?{...row,status:'needs_confirmation',quote:fact.quote,turnIndex:prompt.sourceTurnIndex,source:'visible_prompt_capture'}:row
  })
}
