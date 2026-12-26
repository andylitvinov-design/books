import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {projectCatalogCourse,catalogCourseHref} from '../lib/my-coach-catalog-view.mjs'
import {readCoachCatalogPreferences,nextCoachCatalogPreferences,guestCatalogPreferences} from '../lib/personal-coaching/coach-catalog-preferences.mjs'
import {createCatalogPreferenceSession} from '../lib/personal-coaching/coach-catalog-preference-session.mjs'
const v1='10000000-0000-4000-8000-000000000001',v2='10000000-0000-4000-8000-000000000002'
const favorite=(personaId,expectedVersion=null,selected=true)=>({action:'set-favorite',personaId,selected,expectedVersion})
test('owner preference record accepts explicit choices, rejects stale or invalid writes',()=>{
 assert.deepEqual(readCoachCatalogPreferences(),{version:null,favorites:[],courseId:null})
 const first=nextCoachCatalogPreferences(undefined,favorite('mira'),v1)
 const second=nextCoachCatalogPreferences(first,{action:'select-course',courseId:'dreams-coaching',expectedVersion:v1},v2)
 assert.deepEqual(readCoachCatalogPreferences(second),{version:v2,favorites:['mira'],courseId:'dreams-coaching'})
 assert.throws(()=>nextCoachCatalogPreferences(first,favorite('max'),v2),/CONFLICT/)
 assert.throws(()=>nextCoachCatalogPreferences(first,favorite('unknown',v1),v2),/INVALID/)
 assert.throws(()=>nextCoachCatalogPreferences(first,{...favorite('mira',v1),consent:true},v2),/INVALID/)
 assert.deepEqual(guestCatalogPreferences(['mira','mira','unknown'],'../evil'),{version:null,favorites:['mira'],courseId:null})
})
test('signed-in choices never access guest storage; suspended account cannot restore a late response',async()=>{
 let view,reads=0,writes=0,resolveWrite
 const c=createCatalogPreferenceSession({publish:v=>{view=v},readGuest:()=>{reads++;return guestCatalogPreferences(['max'],null)},writeGuest:()=>{writes++},
 request:(body,owner)=>body?new Promise(resolve=>{assert.equal(owner,'A');resolveWrite=resolve}):Promise.resolve({accountId:'A',version:null,favorites:[],courseId:null})})
 await c.refresh();assert.deepEqual(view.favorites,[])
 const pending=c.write({action:'set-favorite',personaId:'mira',selected:true})
 assert.equal(view.status,'saving');c.suspend();assert.deepEqual(view.favorites,[])
 resolveWrite({saved:true,accountId:'A',version:v1,favorites:['mira'],courseId:null})
 assert.equal(await pending,false);assert.equal(reads,0);assert.equal(writes,0);c.dispose()
})
test('guest choices stay local; only verified signed-out response enables guest mode',async()=>{
 let view,written
 const c=createCatalogPreferenceSession({publish:v=>{view=v},request:async()=>({guest:true}),readGuest:()=>guestCatalogPreferences(['mira'],null),writeGuest:v=>{written=v}})
 await c.refresh();assert.equal(view.status,'guest')
 assert.equal(await c.write({action:'set-favorite',personaId:'max',selected:true}),true)
 assert.deepEqual(written.favorites,['mira','max']);c.dispose()
 for(const [status,code] of [[401,'ACCOUNT_REQUIRED'],[401,'SIGN_IN_REQUIRED'],[503,'APP_UNAVAILABLE'],[403,'ORIGIN_DENIED']]){
  const denied=createCatalogPreferenceSession({publish:v=>{view=v},request:async()=>{throw Object.assign(Error(code),{status,code})},readGuest:()=>assert.fail('not a guest'),writeGuest:()=>assert.fail('no write')})
  await denied.refresh();assert.equal(view.status,'error');denied.dispose()
 }
 const malformed=createCatalogPreferenceSession({publish:v=>{view=v},request:async()=>({guest:true,accountId:'A'}),readGuest:()=>assert.fail('not a guest'),writeGuest:()=>assert.fail('no write')})
 await malformed.refresh();assert.equal(view.status,'error');malformed.dispose()
})
test('account preference save rejects a wrong owner',async()=>{
 let view
 const c=createCatalogPreferenceSession({publish:v=>{view=v},readGuest:()=>assert.fail(),writeGuest:()=>assert.fail(),
 request:async body=>body?{saved:true,accountId:'B',version:v1,favorites:['mira'],courseId:null}:{accountId:'A',version:null,favorites:[],courseId:null}})
 await c.refresh();assert.equal(await c.write({action:'set-favorite',personaId:'mira',selected:true}),false)
 assert.equal(view.status,'error');assert.deepEqual(view.favorites,[]);c.dispose()
})
test('endpoint is private, owner-bound and uses existing encrypted repository',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const route=read('app/api/app/my-coach/catalog-preferences/route.js'),repo=read('lib/app/personal-coaching.js')
 assert.match(route,/auth\.verified\(\)/)
 assert.match(route,/\(write\|\|expected!==null\)&&expected!==actor\.id/)
 assert.match(route,/PRIVATE_HEADERS/)
 assert.match(route,/requireSameOrigin/)
 assert.match(repo,/envelope\.myCoachCatalogPreferences=nextCoachCatalogPreferences/)
 assert.match(repo,/PUBLIC_COACH_OFFER_IDS\.includes\(input\.courseId\)/)
 assert.match(repo,/lockActiveMiniAccount\(db,actor\)/)
})

test('catalog guest mode does not confer authority, and revalidation isolates a changed owner',async()=>{
 let view,owner='A',reads=0
 const c=createCatalogPreferenceSession({publish:v=>{view=v},request:async()=>owner==='guest'?{guest:true}:{accountId:owner,version:v1,favorites:owner==='A'?['mira']:['max'],courseId:null},readGuest:()=>{reads++;return guestCatalogPreferences(['sofia'],null)},writeGuest:()=>assert.fail()})
 await c.refresh();assert.deepEqual(view.favorites,['mira'])
 owner='B';await c.refresh();assert.equal(view.accountId,'B');assert.deepEqual(view.favorites,['max']);assert.equal(reads,0)
 owner='guest';await c.refresh();assert.equal(view.status,'guest');assert.deepEqual(view.favorites,['sofia']);assert.equal(reads,1)
 c.dispose()
})
test('guest fast path bypasses only missing session credentials; writes and owner claims fail closed',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const source=read('app/api/app/my-coach/catalog-preferences/route.js')
 assert.match(source,/if\(!hasAppSessionCookie\(request\.cookies\.getAll\(\)\)\)/)
 assert.match(source,/if\(write\|\|expected!==null\)throw new AppError\('SIGN_IN_REQUIRED',401\)/)
 assert.match(source,/NextResponse\.json\(\{guest:true\},\{headers:PRIVATE_HEADERS\}\)/)
 assert.ok(source.indexOf('if(!hasAppSessionCookie')<source.indexOf('const config=getAppConfig()'))
 assert.ok(source.indexOf('const actor=await auth.verified()')<source.indexOf('writeMyCoachCatalogPreferences(config,actor,await readBody'))
})

test('standalone modular scenarios launch directly rather than attempting a product preference write',()=>{
 const id='module_tarot_session_v1',input={id,title:'Tarot',standardSession:true,publicFormat:true,available:true}
 const opts={sessionSummary:()=> '20 min',variantSummary:()=>'',launchHref:(id,coach)=>coach?'/ru/coaching/sessions?coach='+coach+'&goalCourse='+id:'/ru/my-coach?goalCourse='+id,coachIds:['alex']}
 const row=projectCatalogCourse(input,opts)
 assert.equal(row.selectable,false)
 assert.equal(catalogCourseHref(row,'alex'),'/ru/coaching/sessions?coach=alex&goalCourse='+id)
 assert.notEqual(projectCatalogCourse({...input,standardSession:false},opts).selectable,false)
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 assert.match(read('components/my-coach-featured-courses.jsx'),/p\.selectable===false\?<CoachSessionDocumentLink/)
 assert.match(read('components/my-coach-catalog.jsx'),/p\.id === id&&p\.selectable!==false/)
})
