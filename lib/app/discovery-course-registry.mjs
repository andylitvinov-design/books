// Only explicitly registered course IDs resolve. Never accept a browser manifest.
import {BUSINESS_EFFICIENCY_CATALOG} from '../../data/discovery/business-efficiency-v1.mjs'
import {V16_CATALOG,compileV16Course} from './personality-v16-modular.mjs'
import {compileCourseRevision} from './discovery-course-engine.mjs'
import {businessCourseReflection} from './business-effectiveness-module-tests.mjs'

const legacy={courseId:'self-discovery',title:{ru:'Самопознание',en:'Self Discovery',es:'Autoconocimiento'},legacy:true}
const modern=new Map([[BUSINESS_EFFICIENCY_CATALOG.courseId,BUSINESS_EFFICIENCY_CATALOG]])
export const DISCOVERY_COURSE_IDS=Object.freeze([legacy.courseId,...modern.keys()])
export function discoveryCourseCatalog(id){return modern.get(id)||null}
export function discoveryCourseDefinition(id){return id===legacy.courseId?legacy:discoveryCourseCatalog(id)}
export function compileDiscoveryCourse(id,revision){
 if(id===legacy.courseId)return compileV16Course(revision??V16_CATALOG.defaultRevision)
 const catalog=discoveryCourseCatalog(id)
 if(!catalog)throw Error('DISCOVERY_UNKNOWN_COURSE')
 return compileCourseRevision(revision??catalog.defaultRevision,catalog)
}
export function discoveryCourseHref(locale,id){
 if(!['ru','en','es'].includes(locale)||!DISCOVERY_COURSE_IDS.includes(id))return null
 return '/'+locale+'/app/daybook/courses/'+id
}
export function discoveryCourseReleased(catalog,environment){
 return Boolean(catalog&&typeof environment?.HH_DISCOVERY_COURSE_RELEASES==='string'&&environment.HH_DISCOVERY_COURSE_RELEASES.split(',').map(s=>s.trim()).includes(catalog.release))
}
// Public metadata only. Never send source review definitions, answer keys or admission claims.
export function discoveryCourseOutline(id,locale,revision){
 if(!['ru','en','es'].includes(locale))throw Error('DISCOVERY_INVALID_LOCALE')
 const catalog=discoveryCourseCatalog(id),course=compileDiscoveryCourse(id,revision)
 if(!catalog)throw Error('DISCOVERY_LEGACY_OUTLINE')
 return {courseId:id,title:catalog.title[locale],release:catalog.release,revision:course.number,totals:course.totals,modules:course.modules.map(m=>({id:m.id,title:m.title[locale],lessons:m.lessons.map(l=>({id:l.id,number:l.number,title:l.title[locale],activities:l.activities.map(p=>({id:p.id,key:p.key,title:p.method.labels[locale],kind:p.method.kind,tier:p.tier,questionCount:p.method.questionCount||null,hasLocalePin:p.method.pins?.some(pin=>pin.locale===locale)===true,held:p.method.sourceReview==='held',reflection:businessCourseReflection(p.key,locale),instructions:p.method.instructions?.[locale]??null}))}))}))}
}
