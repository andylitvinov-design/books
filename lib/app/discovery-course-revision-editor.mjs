import {compileCourseRevision,editCourseRevision} from './discovery-course-engine.mjs'
import {discoveryCourseCatalog,discoveryCourseOutline} from './discovery-course-registry.mjs'

// The manifest is server-owned. Editing changes placements, never definitions,
// content hashes, scoring rules or translations. A published revision is immutable.
export function prepareDiscoveryPublishedRevision(courseId,current,expected,changes){
 const catalog=discoveryCourseCatalog(courseId)
 if(!catalog)throw Error('DISCOVERY_UNKNOWN_COURSE')
 if(!Number.isSafeInteger(expected)||expected>=2147483647)throw Error('DISCOVERY_STALE_REVISION')
 const next=editCourseRevision(current,expected,changes,catalog)
 const old=new Map(current.placements.map(p=>[p.id,p]))
 const compiled=compileCourseRevision(next,catalog)
 if(!compiled.active.some(p=>p.tier==='A'))throw Error('DISCOVERY_EMPTY_COURSE')
 for(const p of compiled.active){
  if(!old.get(p.id)?.enabled&&p.method.kind==='assessment'&&(p.method.sourceReview==='held'||!p.method.pins?.length))throw Error('DISCOVERY_METHOD_HELD')
 }
 return next
}
export function discoveryRevisionEditorView(courseId,revision){
 const catalog=discoveryCourseCatalog(courseId)
 if(!catalog)throw Error('DISCOVERY_UNKNOWN_COURSE')
 const c=compileCourseRevision(revision,catalog)
 return {courseId,release:catalog.release,title:catalog.title.ru,revision,totals:c.totals,
  lessons:catalog.modules.flatMap(m=>m.lessons.map(l=>({number:l.number,title:m.title.ru+' · '+l.title.ru}))),
  methods:catalog.methods.map(m=>({key:m.key,title:m.labels.ru,kind:m.kind,questionCount:m.questionCount||null,held:m.sourceReview==='held',locales:(m.pins||[]).map(p=>p.locale)})),
  outline:discoveryCourseOutline(courseId,'ru',revision)}
}
