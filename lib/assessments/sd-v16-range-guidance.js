import {SD_V16_RANGE_GUIDANCE} from '../../data/assessments/sd-v16-range-guidance-20261210.js'

// Call only after exactInterpretationDefinition has verified the complete scorer result.
// This is an editorial reading aid, never a new clinical band or admission rule.
const byIdentity = new Map()
for(const [id,hash,key,locale,min,max,values,ranges] of SD_V16_RANGE_GUIDANCE){
 const identity=JSON.stringify([id,hash,key,locale])
 if(byIdentity.has(identity))throw Error('SD_V16_DUPLICATE_RANGE_IDENTITY')
 byIdentity.set(identity,{min,max,values:new Set(values),ranges})
}
export function selfDiscoveryRangeGuidance(definition,dimension,locale){
 if(!definition||!dimension||!['ru','en'].includes(locale)||!Number.isFinite(dimension.value))return null
 const row=byIdentity.get(JSON.stringify([definition.id,definition.contentHash,dimension.key,locale]))
 if(!row||row.min!==dimension.min||row.max!==dimension.max||!row.values.has(dimension.value))return null
 const matched=row.ranges.filter(r=>dimension.value>=r.min&&dimension.value<=r.max)
 if(matched.length!==1)return null
 const {meaning,action}=matched[0]
 if(!meaning?.trim()||!action?.trim())return null
 return {meaning,action}
}

// Keep the established two-action contract: first is score-linked, second
// contains the existing source-specific guidance. Add range copy within the
// second slot, preserving both original actions and avoiding duplicate advice.
export function withSelfDiscoveryRangeAction(canonicalActions, rangeCopy) {
 const action=rangeCopy?.action
 if(typeof action!=='string'||!action.trim()||!Array.isArray(canonicalActions)||
    canonicalActions.length!==2||canonicalActions.some(a=>typeof a!=='string'||!a.trim())||
    canonicalActions.some(a=>a.includes(action)))return canonicalActions
 return [canonicalActions[0], canonicalActions[1]+' '+action]
}
