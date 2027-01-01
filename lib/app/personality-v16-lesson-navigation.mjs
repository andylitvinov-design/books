// One named rail shared by the V16 introduction and canonical inline runner.
// The caller must supply the server-assigned compiled revision and server-admitted availability; this is not an authorization boundary.
import {v13LessonRail} from './personality-v13-lesson-rail.mjs'
import {lessonV16Coverage,matchesV16Measurement} from './personality-v16-modular.mjs'
import {v16MethodTitle} from './personality-v16-russian-labels.mjs'
export function v16LessonNavigation(course,lessonNumber,locale,{assignedRevision,welcomed=false,activePlacementId=null,showResults=false,owner=null,results=[],verify,availablePlacementIds=[],navigationLocked=false}={}){
 if(!Number.isSafeInteger(assignedRevision)||course?.number!==assignedRevision)throw Error('V16_RAIL_REVISION_MISMATCH')
 const lesson=course.modules.flatMap(module=>module.lessons).find(item=>item.number===lessonNumber)
 if(!lesson)throw Error('V16_RAIL_UNKNOWN_LESSON')
 if(activePlacementId!==null&&!lesson.tests.some(p=>p.id===activePlacementId))throw Error('V16_RAIL_UNKNOWN_PLACEMENT')
 const available=owner?lesson.tests.filter(p=>availablePlacementIds.includes(p.id)).map(p=>p.id):[]
 const measured=lesson.tests.filter(p=>results.some(row=>matchesV16Measurement(p,row,owner,verify))).map(p=>p.id)
 const core={tests:lesson.tests.filter(p=>p.tier==='A')}
 const coverage=lessonV16Coverage(lesson,measured,available)
 const basicCoverage=lessonV16Coverage(core,measured,available)
 const next=core.tests.find(p=>available.includes(p.id)&&!measured.includes(p.id))
 const active=welcomed?(activePlacementId??(showResults&&basicCoverage.canAdvance?null:next?.id??null)):null
 const rail=v13LessonRail({tests:lesson.tests.map(p=>({slotId:p.id,name:v16MethodTitle(p.method,locale)}))},locale,{welcomed,activeSlotId:active,completedSlotIds:measured})
 const steps=[{kind:'welcome',stage:1},...lesson.tests.map((p,i)=>({kind:'test',stage:i+2,placementId:p.id,title:v16MethodTitle(p.method,locale),tier:p.tier,available:available.includes(p.id),measured:measured.includes(p.id)})),{kind:'results',stage:rail.labels.length}]
 const selectableStages=navigationLocked||!owner?[]:[1,...(welcomed?steps.filter(s=>s.kind==='test'&&s.available).map(s=>s.stage):[]),...(welcomed&&basicCoverage.canAdvance?[rail.labels.length]:[])]
 return {revision:assignedRevision,lessonId:lesson.id,lessonNumber,activePlacementId:active,labels:rail.labels,stage:rail.stage,completed:rail.completed,steps,selectableStages,coverage,basicCoverage}
}
export function v16NavigationTarget(navigation,stage){
 if(!navigation.selectableStages.includes(stage))return null
 const step=navigation.steps.find(s=>s.stage===stage)
 if(!step)return null
 return step.kind==='test'?{kind:'test',placementId:step.placementId,revision:navigation.revision}:{kind:step.kind,revision:navigation.revision}
}
