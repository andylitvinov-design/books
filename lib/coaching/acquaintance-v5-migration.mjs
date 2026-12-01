import {ACQUAINTANCE_QUESTIONS} from './coach-acquaintance.mjs'

// Map the meaning of the legacy field, never its ordinal. A binding is not
// evidence of coverage: the caller must still verify source, status and consent.
const bindings = new Map([
  ['preferred_name', ['T01', 'equivalent']],
  ['self_description', ['T02', 'equivalent']],
  ['address_style', ['T03', 'partial']],
  ['preferred_language', ['T03', 'partial']],
  ['occupation', ['T04', 'equivalent']],
  ['life_context', ['T05', 'partial']],
  ['life_stage', ['T07', 'equivalent']],
  ['current_feelings', ['T08', 'equivalent']],
  ['current_challenges', ['T10', 'equivalent']],
  ['priorities', ['T12', 'equivalent']],
  ['values', ['T15', 'equivalent']],
  ['strengths', ['T18', 'partial']],
  ['social_support', ['T19', 'partial']],
  ['expectations', ['T20', 'equivalent']],
  ['support_preferences', ['T21', 'equivalent']],
  ['conversation_style', ['T21', 'partial']],
  ['boundaries', ['T22', 'equivalent']],
])

export function acquaintanceV5LegacyBindings() {
  return ACQUAINTANCE_QUESTIONS.map(({id, field}) => {
    const [topicId, coverage] = bindings.get(field) ?? [null, 'historical']
    return {questionId: id, field, topicId, coverage}
  })
}
