import {compileStandardScenario} from './standard-scenario-contract.mjs'

const blank = () => ({ru:'', en:'', es:''})
export function studioSource(row) {
  const stages = ['situation','method','insight','support','integration']
  return {
    slug:'', edition:1, published:false,
    title:row?.title ?? blank(), description:row?.description ?? blank(),
    stages: stages.map((id,i) => {
      const stage = row?.stages[i+1]
      return {id, label:stage?.label ?? blank(), fields:stage
        ? stage.fields.map(f => ({key:f.id.slice(row.id.length+1),label:f.label,question:f.question}))
        : [{key:id,label:blank(),question:blank()}]}
    }),
    ...(row?.interactions?.length ? {interactions:row.interactions.map(x =>
      ({kind:x.kind,field:x.fieldId.slice(row.id.length+1)}))} : {})
  }
}

export function checkStudioSource(source, existing) {
  if (source?.published !== false) throw Error('draft')
  const row = compileStandardScenario(source)
  if (existing.some(item => item.id === row.id || (item.slug===row.slug && item.edition>=row.edition))) throw Error('version')
  return row
}
