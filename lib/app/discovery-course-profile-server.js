import 'server-only'
import {interpretationBandModel,interpretationForDimension} from '../assessments/interpretation-registry.js'
import {withResultInterpretations} from './result-interpretations.js'
import {validateResult} from '../profile/history.js'
import {compileDiscoveryCourse} from './discovery-course-registry.mjs'
import {discoveryAssignedRevision} from './discovery-course-state.mjs'
import {buildDiscoveryCourseProfile} from './discovery-course-profile.mjs'
function verify(result){try{validateResult(result);return true}catch{return false}}
function resolve(result,dimension,locale){
 // Existing interpretation registry has verified RU/EN renderers; do not
 // silently substitute English prose for a Spanish report.
 if(!['ru','en'].includes(locale))return null
 const model=interpretationBandModel(result,dimension,locale)
 if(!model?.verified)return null
 if(model.registrySource==='database')return model
 return {...model,...interpretationForDimension(result,dimension,locale)}
}
export async function readDiscoveryCourseProfile(db,state,battery,evidence){
 const ids=new Set(evidence.progress.flatMap(p=>p.linkedResult?[p.linkedResult.id]:[]))
 // The evidence reader already owner-scopes rows and verifies canonical result
 // provenance. Only linked results are eligible for interpretation reads.
 const selected=evidence.results.filter(r=>ids.has(r.id)&&r.accountId===state.accountId&&verify(r))
 const enriched=await withResultInterpretations(db,selected,{reportLocales:[state.locale]})
 return buildDiscoveryCourseProfile({course:compileDiscoveryCourse(state.courseId,discoveryAssignedRevision(state)),courseId:state.courseId,release:state.release,locale:state.locale,owner:state.accountId,progress:evidence.progress,results:enriched,battery,verifyResult:verify,resolveInterpretation:resolve})
}
