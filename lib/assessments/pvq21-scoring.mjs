import { fail, deepFreeze } from './contracts.js'

// ESS8 / PVQ21: the 21 raw answer codes run from 1 (very much like me)
// to 6 (not like me at all). Importance is 7 - response. A reported value
// is its item mean minus the mean of all 21 importance scores.
// These are ten relative priorities; neither a sum nor an overall wellbeing
// score is part of this instrument.
export const PVQ21_ESS8_ITEMS = Object.freeze(Array.from({length:21}, (_,i) => `pvq21.${String(i+1).padStart(2,'0')}`))
export const PVQ21_ESS8_KEYS = deepFreeze([
  ['self_direction', [1,11]], ['stimulation', [6,15]], ['hedonism', [10,21]],
  ['achievement', [4,13]], ['power', [2,17]], ['security', [5,14]],
  ['conformity', [7,16]], ['tradition', [9,20]], ['benevolence', [12,18]],
  ['universalism', [3,8,19]],
])
const sameList = (a,b) => Array.isArray(a) && a.length === b.length && a.every((x,i) => x === b[i])
const rounded = x => {
  const value = Math.round(x * 100) / 100
  return value === 0 ? 0 : value
}
function expectedBounds(count) {
  const max = rounded(5 * (21-count) / 21)
  return [-max, max]
}
export function assertPvq21Ess8Definition(definition) {
  if (definition?.key !== 'pvq-21' || definition?.scoringKey !== 'pvq21-ess8-centered' ||
      definition.scoringVersion !== 'v1' || definition.version !== 'v1' ||
      definition.answerScale?.min !== 1 || definition.answerScale?.max !== 6 ||
      !sameList(definition.questions?.map(q => q.id), PVQ21_ESS8_ITEMS) ||
      definition.questions.some(q => (q.min ?? 1) !== 1 || (q.max ?? 6) !== 6 || q.required === false) ||
      definition.scoring?.dimensions?.length !== 10) fail('INVALID_INSTRUMENT')
  for (let index=0;index<PVQ21_ESS8_KEYS.length;index++) {
    const [key, numbers] = PVQ21_ESS8_KEYS[index]
    const spec = definition.scoring.dimensions[index]
    const items = numbers.map(n => PVQ21_ESS8_ITEMS[n-1])
    const [min,max] = expectedBounds(items.length)
    if (spec?.key !== `values.pvq21.${key}` || spec.method !== 'person-mean-centered' ||
        spec.responseRecode !== '7-minus-response' || !sameList(spec.items, items) ||
        !sameList(spec.centeringItems, PVQ21_ESS8_ITEMS) || spec.min !== min || spec.max !== max ||
        spec.direction !== 'non-normative' || spec.dimensionClass !== 'values' ||
        spec.multiplier !== undefined || spec.reverseItems !== undefined)
      fail('INVALID_INSTRUMENT')
  }
  return definition
}

export function scorePvq21Ess8(definition, answers) {
  assertPvq21Ess8Definition(definition)
  if (!answers || typeof answers !== 'object' || Array.isArray(answers) ||
      !sameList(Object.keys(answers).sort(), [...PVQ21_ESS8_ITEMS].sort()) ||
      PVQ21_ESS8_ITEMS.some(id => !Number.isInteger(answers[id]) || answers[id] < 1 || answers[id] > 6))
    fail('INVALID_ANSWERS')
  const recoded = Object.fromEntries(PVQ21_ESS8_ITEMS.map(id => [id, 7-answers[id]]))
  const recodedTotal = PVQ21_ESS8_ITEMS.reduce((sum,id) => sum+recoded[id],0)
  const personMean = recodedTotal / 21
  const rawMeans = {}
  const dimensions = definition.scoring.dimensions.map(spec => {
    const itemSum = spec.items.reduce((sum,id) => sum+recoded[id],0)
    const rawMean = itemSum / spec.items.length
    rawMeans[spec.key] = rawMean
    const value = rounded(rawMean - personMean)
    if (!Number.isFinite(value) || value < spec.min || value > spec.max) fail('INVALID_INSTRUMENT')
    return {
      key:spec.key, value, min:spec.min, max:spec.max, unit:'points',
      timeframe:definition.timeframe, direction:'non-normative', dimensionClass:'values',
      sourceConstruct:spec.sourceConstruct,
    }
  })
  // Raw means are computation evidence only, not extra report dimensions.
  return deepFreeze({dimensions, computation:{recodedTotal, personMean, rawMeans,
    formula:'mean(7-response for value items) - mean(7-response for all 21 items)',
    rounding:'final difference only, two decimal places'}})
}

const domains = new Map()
export function pvq21AttainableValues(definition, dimensionOrSpec) {
  assertPvq21Ess8Definition(definition)
  const spec = definition.scoring.dimensions.find(row => row.key === dimensionOrSpec?.key)
  if (!spec) fail('INVALID_INSTRUMENT')
  const n = spec.items.length
  if (!domains.has(n)) {
    const rest = 21-n, values = new Set()
    // Every integer sum between n and 6n is attainable by n integer choices
    // 1..6. Enumerate selected and remaining sums independently: 1,056 pairs
    // for n=2, 1,456 for n=3. This is the exact domain, not a uniform decimal
    // grid and not a sample from 6^21 response vectors.
    for (let selected=n;selected<=6*n;selected++)
      for (let other=rest;other<=6*rest;other++)
        values.add(rounded(selected/n - (selected+other)/21))
    domains.set(n, Object.freeze([...values].sort((a,b)=>a-b)))
  }
  return domains.get(n)
}

export function isAttainablePvq21Value(definition, dimension) {
  if (!Number.isFinite(dimension?.value)) return false
  try { return pvq21AttainableValues(definition, dimension).includes(dimension.value) }
  catch { return false }
}
