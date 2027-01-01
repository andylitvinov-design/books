// Exact current CDC HRQOL-4 equation checks shared by code and the stored renderer.
// They are necessary consistency conditions, not a diagnosis or proof of entered answers.
export function consistentCdcHealthyDaysResult(result,dimension) {
  if (result?.definitionKey !== 'cdc-hrqol-4' || result.scoringKey !== 'configured' ||
      result.scoringVersion !== 'v1' || result.resultVersion !== 'v1') return true
  if (!Array.isArray(result.dimensions)) return false
  const byKey = new Map(result.dimensions.map(row => [row?.key,row?.value]))
  const physical = byKey.get('symptoms.hrqol4.physically_unhealthy_days')
  const mental = byKey.get('symptoms.hrqol4.mentally_unhealthy_days')
  const limited = byKey.get('function.hrqol4.activity_limitation_days')
  const unhealthy = Math.min(30, physical + mental)
  return [physical,mental,limited].every(Number.isInteger) &&
    byKey.get('symptoms.hrqol4.unhealthy_days_index') === unhealthy &&
    byKey.get('resources.hrqol4.healthy_days_index') === 30 - unhealthy &&
    (physical !== 0 || mental !== 0 || limited === 0) &&
    (!dimension || byKey.get(dimension.key) === dimension.value)
}
