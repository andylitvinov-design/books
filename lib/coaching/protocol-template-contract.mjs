import { AppError } from '../assessments/contracts.js'

export const protocolLocales = Object.freeze(['en', 'ru', 'es'])
const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,160}$/.test(value)
const localized = value => value && Object.keys(value).length === 3 && protocolLocales.every(
  locale => typeof value[locale] === 'string' && value[locale].trim() && value[locale].length <= 4096,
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
  for (const stage of template.stages) {
    if (!identifier(stage.id) || !localized(stage.label) || stages.has(stage.id)) reject()
    stages.add(stage.id)
  }
  for (const field of template.fields) {
    if (!identifier(field.id) || !identifier(field.questionId) || fields.has(field.id) || questions.has(field.questionId)
      || !stages.has(field.stageId) || !localized(field.label) || !localized(field.question)
      || !identifier(field.kind)) reject()
    fields.add(field.id)
    questions.add(field.questionId)
    for(const alternate of field.additionalQuestions || []) {
      if(!identifier(alternate.id)||questions.has(alternate.id)||!localized(alternate.text))reject()
      questions.add(alternate.id)
    }
  }
  for (const artifact of template.artifacts || []) {
    if (!identifier(artifact.id) || !stages.has(artifact.stageId) || fields.has(artifact.id)
      || !fields.has(artifact.confirmationFieldId) || !localized(artifact.label)) reject()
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
