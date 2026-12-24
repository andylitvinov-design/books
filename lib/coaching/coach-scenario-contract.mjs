const locales = ['en', 'ru', 'es']
const validText = value => typeof value === 'string' && value.trim().length > 0
const localized = value => locales.every(locale => validText(value?.[locale]))
const numberedId = (prefix, index) => prefix + String(index + 1).padStart(2, '0')

function requireDefinition(valid, detail) {
  if (!valid) throw new Error('COACH_SCENARIO_INVALID: ' + detail)
}

// Validate authored definitions at import time, without inspecting client data.
export function defineCoachScenario(definition) {
  const {id, version, continuityStageId, maxSeconds, reviewFromSeconds, stages} = definition
  requireDefinition(validText(id) && validText(version), 'id and version')
  requireDefinition(continuityStageId === 'S00', 'continuity stage')
  requireDefinition(Number.isSafeInteger(maxSeconds) && Number.isSafeInteger(reviewFromSeconds) &&
    reviewFromSeconds > 0 && reviewFromSeconds < maxSeconds, 'time budget')
  requireDefinition(Array.isArray(stages) && stages.length > 0, 'content stages')

  let stageStart = 0
  let topicIndex = 0
  for (const [index, stage] of stages.entries()) {
    requireDefinition(stage.id === numberedId('S', index) && localized(stage.title), 'stage ' + index)
    requireDefinition(stage.startSeconds === stageStart && Number.isSafeInteger(stage.endSeconds) &&
      stage.endSeconds > stageStart, 'time range for ' + stage.id)
    requireDefinition(Array.isArray(stage.topics), 'topics for ' + stage.id)
    stageStart = stage.endSeconds
    for (const topic of stage.topics) {
      requireDefinition(topic.id === numberedId('T', topicIndex) && localized(topic.label) &&
        localized(topic.extractionTarget), 'topic ' + topic.id)
      requireDefinition(Array.isArray(topic.questions) && topic.questions.length === 3, 'questions for ' + topic.id)
      for (const [index, question] of topic.questions.entries()) {
        requireDefinition(question.id === numberedId('Q', topicIndex) + '.' + (index + 1) &&
          localized(question.text), 'question ' + question.id)
      }
      for (const locale of locales) {
        requireDefinition(new Set(topic.questions.map(question => question.text[locale].trim())).size === 3,
          'distinct questions for ' + topic.id + ' in ' + locale)
      }
      topicIndex++
    }
  }
  requireDefinition(stageStart === maxSeconds && topicIndex > 0, 'scenario coverage')
  return definition
}

export function localizeCoachScenario(definition, locale) {
  const lang = locales.includes(locale) ? locale : 'en'
  return {
    ...definition,
    stages: definition.stages.map(stage => ({
      ...stage,
      title: stage.title[lang],
      topics: stage.topics.map(topic => ({
        ...topic,
        label: topic.label[lang],
        extractionTarget: topic.extractionTarget[lang],
        questions: topic.questions.map(question => ({id: question.id, text: question.text[lang]})),
      })),
    })),
  }
}
