import { AppError } from '../assessments/contracts.js'

export const protocolLocales = Object.freeze(['en', 'ru', 'es'])
const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(value)
const fieldKinds = new Set(['text','rating','consent','choice','review'])
const localized = (value,maxLength=4096) => value && Object.keys(value).length === 3 && protocolLocales.every(
  locale => typeof value[locale] === 'string' && value[locale].trim() && value[locale].length <= maxLength,
)

export function validateProtocolTemplate(template) {
  const reject = () => { throw new AppError('INVALID_PROTOCOL_TEMPLATE', 422) }
  if (!template || !identifier(template.sessionId) || !identifier(template.templateVersion)
    || !identifier(template.schemaVersion) || (template.releaseId !== '' && !identifier(template.releaseId))
    || !['therapy','coaching'].includes(template.programType)
    || !Number.isInteger(template.durationSeconds) || template.durationSeconds <= 0
    || !Array.isArray(template.stages) || !template.stages.length || template.stages.length > 80
    || !Array.isArray(template.fields) || !template.fields.length || template.fields.length > 300) reject()
  const stages = new Set(), fields = new Set(), questions = new Set()
  const timed=template.stages.some(stage=>stage.from!==undefined||stage.to!==undefined)
  let stageStart=0
  for (const stage of template.stages) {
    if (!identifier(stage.id) || !localized(stage.label) || stages.has(stage.id)) reject()
    if(timed){
      if(stage.from!==stageStart||!Number.isInteger(stage.to)||stage.to<=stage.from||stage.to>template.durationSeconds)reject()
      stageStart=stage.to
    }
    stages.add(stage.id)
  }
  if(timed&&stageStart!==template.durationSeconds)reject()
  // Acquaintance uses the existing 1200-character transcript turn limit.
  const questionLimit=template.sessionId==='acquaintance'?1200:4096
  for (const field of template.fields) {
    if (!identifier(field.id) || !identifier(field.questionId) || fields.has(field.id) || questions.has(field.questionId)
      || !stages.has(field.stageId) || !localized(field.label) || !localized(field.question,questionLimit)
      || !fieldKinds.has(field.kind)) reject()
    if(field.kind==='choice'||field.choices!==undefined){
      if(field.kind!=='choice'||!Array.isArray(field.choices)||!field.choices.length||
        !field.choices.every(identifier)||new Set(field.choices).size!==field.choices.length)reject()
    }
    if(field.additionalQuestions!==undefined&&!Array.isArray(field.additionalQuestions))reject()
    fields.add(field.id)
    questions.add(field.questionId)
    for(const alternate of field.additionalQuestions || []) {
      if(!identifier(alternate.id)||questions.has(alternate.id)||!localized(alternate.text,questionLimit))reject()
      questions.add(alternate.id)
    }
  }
  const consentFields=new Set(template.fields.filter(field=>field.kind==='consent').map(field=>field.id))
  if(template.fields.some(field=>field.requiresConsent!==undefined&&!consentFields.has(field.requiresConsent)))reject()
  const artifactIds=new Set()
  if(template.artifacts!==undefined&&!Array.isArray(template.artifacts))reject()
  for (const artifact of template.artifacts || []) {
    if (!identifier(artifact.id) || !stages.has(artifact.stageId) || fields.has(artifact.id)
      || artifactIds.has(artifact.id) || !fields.has(artifact.confirmationFieldId) || !localized(artifact.label)) reject()
    artifactIds.add(artifact.id)
  }
  return template
}

// Editors can change localized copy. Identity, eligibility, clocks and consent contracts come from the authored base.
export function editProtocolCopy(template, edits) {
  if (!Array.isArray(edits) || edits.length > 2200) throw new AppError('INVALID_PROTOCOL_COPY', 422)
  const next = structuredClone(template)
  for (const {collection,id,property,locale,text} of edits) {
    if (!protocolLocales.includes(locale)
      || !((property === 'label' && ['stages','fields'].includes(collection))
        || (property === 'question' && collection === 'fields') || (property === 'text' && collection === 'alternates'))
      || typeof text !== 'string' || !text.trim() || text.length > 4096) throw new AppError('INVALID_PROTOCOL_COPY',422)
    const rows = collection === 'alternates' ? next.fields.flatMap(field=>field.additionalQuestions||[]) : next[collection]
    const row = rows.find(item => item.id === id)
    if (!row) throw new AppError('INVALID_PROTOCOL_COPY',422)
    row[property][locale] = text.trim()
  }
  return validateProtocolTemplate(next)
}
