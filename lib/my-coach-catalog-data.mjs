// Server-rendered catalog model. Do not import from a client component.
// Keep canonical course definitions, prices, durations, routes and entitlement
// policy in their original modules; only public presentation crosses Flight.
import {getDiscoverableCoachPrograms,getCoachProgramComparison} from './coach-program-comparison.mjs'
import {publicCoachVariantSummary} from './coaching/public-coach-offers.mjs'
import {coachCourseSessionSummary} from './coaching/course-session-display.mjs'
import {coachCourseLaunchHref} from './coach-course-launch.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './coaching/public-persona-ids.mjs'
import {projectCatalogCourse,magicCatalogOptions,egyptianMagicPracticePreview} from './my-coach-catalog-view.mjs'
import {profileMeditations} from './coaching/coach-profile-meditations.mjs'
import {coachProfileHref} from './coaching/coach-profile-navigation.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS} from './coaching/standard-scenario-public.mjs'
import {editorialCoachPreviews} from './coaching/editorial-coach-previews.mjs'
import {coachCourseMenuEntries} from './coaching/my-coach-course-menu.mjs'

// Missing keys deliberately mean "use the card default" in both selectors.
// Keep explicit null/zero/empty overrides when they differ from that default.
export function compactCoachOverrides(rows,field,defaultValue){
 return Object.fromEntries(rows.map(([coach,item])=>[coach,item?.[field]??null])
  .filter(([,value])=>!Object.is(value,defaultValue)))
}

export function indexFirstCoachMenuRows(rows){
 const index=new Map()
 // The old Array.find selected the first match, even for repeated IDs.
 for(const row of rows)if(!index.has(row.id))index.set(row.id,row)
 return index
}

// Every URL still comes from the canonical launch/menu functions. Send only
// the common literal prefix once; retain every original coach key, null and
// differing suffix. This never infers admission from a coach ID or template.
export function compactCoachHrefs(coachHrefs){
 const entries=Object.entries(coachHrefs)
 const hrefs=entries.map(([,href])=>href).filter(href=>typeof href==='string')
 if(hrefs.length<2)return {coachHrefs}
 let prefix=hrefs[0]
 for(const href of hrefs){
  let end=0
  while(end<prefix.length&&prefix[end]===href[end])end++
  prefix=prefix.slice(0,end)
  if(!prefix)return {coachHrefs}
 }
 const compact={coachHrefPrefix:prefix,coachHrefs:Object.fromEntries(entries.map(([coach,href])=>
  [coach,typeof href==='string'?href.slice(prefix.length):href]))}
 return JSON.stringify(compact).length<JSON.stringify({coachHrefs}).length?compact:{coachHrefs}
}

export function getMyCoachCatalogData(locale,legacyCourseId=null,newYearEntryForCoach=null){
 const {lang,programs}=getDiscoverableCoachPrograms(locale)
 const projections=new WeakMap()
 const project=course=>{
  if(!projections.has(course))projections.set(course,projectCatalogCourse(course,{
  sessionSummary:p=>coachCourseSessionSummary(lang,p),
  variantSummary:v=>publicCoachVariantSummary(lang,v),
  launchHref:(id,coach)=>coachCourseLaunchHref(lang,id,coach),
  coachIds:PUBLIC_COACH_PERSONA_IDS
  }))
  return projections.get(course)
 }
 const courseOptions=programs.filter(p=>p.id!=='acquaintance').map(project)
 // One ordered public discovery projection, shared with the portrait menu.
 // Keep the full canonical catalogue for preferences, history and All courses.
 // No projected card grants entitlement, changes product identity, or guesses a route.
 const menuFor=coach=>coachCourseMenuEntries(lang,coach,programs,newYearEntryForCoach?.(coach)??null)
 const menus=new Map([...new Set(['mira',...PUBLIC_COACH_PERSONA_IDS])].map(coach=>[coach,menuFor(coach)]))
 // Index each coach once instead of scanning its menu for every featured card.
 const menuIndexes=new Map([...menus].map(([coach,rows])=>[coach,indexFirstCoachMenuRows(rows)]))
 const featuredOptions=menus.get('mira').map(row=>{
  const canonical=row.program?{...project(row.program)}:null
  // Featured runtime rows replace the canonical route map with their exact
  // per-coach live availability. Do not carry a stale compact route index.
  if(canonical)delete canonical.coachRouteIds
  const coachRows=[...menuIndexes].map(([coach,index])=>[coach,index.get(row.id)])
  return {...(canonical??{id:row.id,publicFormat:false,previewOnly:false,promotion:false,variants:[],available:Boolean(row.href),artId:row.art}),
   menuId:row.id,title:row.title,description:row.description,price:row.price,status:row.status,
   selectable:Boolean(canonical),sessionSummary:row.summary.split(' · ').slice(0,2).join(' · '),
   href:row.href,coachHrefs:Object.fromEntries(coachRows.map(([coach,item])=>[coach,item?.href??null])),
   coachStatuses:compactCoachOverrides(coachRows,'status',row.status),
   coachPrices:compactCoachOverrides(coachRows,'price',row.price)}
 })
 // Direct validated Clarity/Goal resume routes retain their historical cards;
 // no other hidden course is serialized into the ordinary guest document.
 const legacyOptions=['clarity','goal'].includes(legacyCourseId)
  ? getCoachProgramComparison(lang).programs.filter(p=>p.id===legacyCourseId).map(project)
  : []
 const editorialPreviews=editorialCoachPreviews(lang)
 const cleopatraProfile=PUBLIC_COACH_PERSONA_IDS.includes('cleopatra')||editorialPreviews.some(row=>row.id==='cleopatra')
 const practicePreview=cleopatraProfile?egyptianMagicPracticePreview(lang,coachProfileHref(lang,'cleopatra'),profileMeditations(lang,'cleopatra')):null
 const magicOptions=magicCatalogOptions(lang,featuredOptions,STANDARD_SCENARIO_GROUP.sessions,STANDARD_PROGRAM_GROUPS,practicePreview)
 // Reuse equal maps and repeated cards so React Flight can send references,
 // too. All caches are request-local and contain public catalog data only.
 const hrefMaps=new Map(),routeIds=new Map(),cards=new WeakMap()
 const compact=card=>{
  if(cards.has(card))return cards.get(card)
  if(card.coachRouteIds){
   const key=JSON.stringify(card.coachRouteIds)
   if(!routeIds.has(key))routeIds.set(key,card.coachRouteIds)
   cards.set(card,{...card,coachRouteIds:routeIds.get(key)})
  }else if(card.coachHrefs){
   const key=JSON.stringify(card.coachHrefs)
   if(!hrefMaps.has(key))hrefMaps.set(key,compactCoachHrefs(card.coachHrefs))
   cards.set(card,{...card,...hrefMaps.get(key)})
  }
  return cards.get(card)??card
 }
 return {courseOptions:courseOptions.map(compact),featuredOptions:featuredOptions.map(compact),
  magicOptions:magicOptions.map(compact),legacyOptions:legacyOptions.map(compact),editorialPreviews}
}
