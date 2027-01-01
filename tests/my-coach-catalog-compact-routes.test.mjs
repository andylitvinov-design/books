import test from 'node:test'
import assert from 'node:assert/strict'
import {projectCatalogCourse,catalogCourseHref,magicCatalogOptions} from '../lib/my-coach-catalog-view.mjs'
import {getMyCoachCatalogData} from '../lib/my-coach-catalog-data.mjs'
import {coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'

const project=(launchHref,coachIds=['mira','max','cleopatra'])=>projectCatalogCourse({id:'course',title:'Course',standardSession:true},{sessionSummary:()=>'',variantSummary:()=>'',launchHref,coachIds})

test('regular catalog URLs round trip losslessly with a compact approved coach set',()=>{
 const href='/ru/my-coach/programs/course',launch=(_id,coach)=>coach?href+'?coach='+encodeURIComponent(coach):href
 const row=JSON.parse(JSON.stringify(project(launch)))
 assert.deepEqual(row.coachRouteIds,['mira','max','cleopatra']);assert.equal(Object.hasOwn(row,'coachHrefs'),false)
 assert.equal(row.selectable,false)
 for(const id of ['mira','max','cleopatra','unknown','constructor',null])assert.equal(catalogCourseHref(row,id),['mira','max','cleopatra'].includes(id)?launch('course',id):href)
 assert.equal(catalogCourseHref({...row,fixedCoachId:'cleopatra'},'mira'),launch('course','cleopatra'))
 assert.equal(catalogCourseHref({...row,fixedCoachId:'unknown'},'mira'),null)
 const full={...row,coachHrefs:Object.fromEntries(row.coachRouteIds.map(id=>[id,launch('course',id)]))};delete full.coachRouteIds
 assert.ok(JSON.stringify(row).length<JSON.stringify(full).length)
})
test('exceptions preserve the exact map: null, query, hash, nonuniform paths and fixed-coach admission',()=>{
 for(const [base,overrides] of [['/ru/course',{max:null}],['/ru/course?legacy=1',{}],['/ru/course#section',{}],['/ru/course',{max:'/ru/other?coach=max'}],['//example.invalid/course',{}]]){
  const launch=(_id,coach)=>coach?(Object.hasOwn(overrides,coach)?overrides[coach]:base+'?coach='+coach):base
  const row=JSON.parse(JSON.stringify(project(launch)))
  assert.ok(row.coachHrefs);assert.equal(row.coachRouteIds,undefined)
  for(const id of ['mira','max','cleopatra'])assert.equal(catalogCourseHref(row,id),launch('course',id))
  assert.equal(catalogCourseHref(row,'unknown'),base)
 }
 const canonical=project((_id,coach)=>coach?'/ru/course?coach='+coach:'/ru/course',['mira'])
 assert.equal(catalogCourseHref({...canonical,coachHrefs:{},fixedCoachId:'mira'},'max'),null,'a dynamic map must not inherit the compact static route')
 const egypt=magicCatalogOptions('ru',[{...canonical,id:'egypt'}],[],[{slug:'egyptian_magic',id:'egypt'}])[0]
 assert.equal(egypt.available,false,'generic href cannot admit Cleopatra')
 const withCoach=project((_id,coach)=>coach?'/ru/course?coach='+coach:'/ru/course',['cleopatra'])
 const available=magicCatalogOptions('ru',[{...withCoach,id:'egypt'}],[],[{slug:'egyptian_magic',id:'egypt'}])[0]
 assert.equal(available.available,true)
 assert.equal(catalogCourseHref(available,'mira'),'/ru/course?coach=cleopatra')
})
test('real public course data preserves every canonical route in RU EN ES',()=>{
 let compared=0,saved=0
 for(const locale of ['en','ru','es'])for(const legacy of [null,'clarity','goal']){
  const data=JSON.parse(JSON.stringify(getMyCoachCatalogData(locale,legacy)))
  assert.ok(data.featuredOptions.every(row=>row.coachRouteIds===undefined),'featured runtime rows retain only their own exact route map')
  for(const row of [...data.courseOptions,...data.legacyOptions]){
   if(!row.coachRouteIds)continue
   const full={...row,coachHrefs:Object.fromEntries(row.coachRouteIds.map(id=>[id,coachCourseLaunchHref(locale,row.id,id)]))};delete full.coachRouteIds
   for(const id of [...PUBLIC_COACH_PERSONA_IDS,'unknown',null]){
    assert.equal(catalogCourseHref(row,id),catalogCourseHref(full,id),[locale,row.id,id].join('/'));compared++
   }
   saved+=JSON.stringify(full).length-JSON.stringify(row).length
  }
 }
 assert.ok(compared>0&&saved>0,`Compared ${compared}, saved ${saved} bytes`)
})
