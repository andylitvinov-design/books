import {FRESH_EXPRESS_SCENARIO_RELEASE,resolveExpressScenarioRelease} from '../lib/coaching/express-scenario-releases.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {STANDARD_SCENARIO_GROUP,ADDITIONAL_PROGRAM_GROUPS} from '../lib/coaching/standard-scenario-public.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,getCoachProgramComparison,COACH_VISIBLE_PROGRAM_IDS} from '../lib/coach-program-comparison.mjs'
import {expressRelaxSessionHref,expressRelaxLandingStart} from '../lib/coaching/express-relax-completion.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch,normalizeLaunchCoach} from '../lib/coach-course-launch.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'
import {getMyCoachCatalogData} from '../lib/my-coach-catalog-data.mjs'
import {catalogCourseHref,magicCatalogOptions,egyptianMagicPracticePreview} from '../lib/my-coach-catalog-view.mjs'
import {profileMeditations} from '../lib/coaching/coach-profile-meditations.mjs'
import {COACH_MENU_IDS,coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {scenarioModuleIds} from '../lib/coaching/scenario-module-catalog.mjs'
const additionalGuidedIds=scenarioModuleIds.filter(id=>!COACH_MENU_IDS.includes(id))

// Execute the actual catalog definitions and filtering expression with public
// course data. These checks protect discoverability and entitlement independently
// of the approved visual move of the cards from above to below the portrait.
function catalogDirections(){
 const jsx=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 const groupSource=jsx.match(/const landingCourseGroups = (\{[\s\S]*?\n\})/)?.[1]
 const nameSource=jsx.match(/const landingCourseNames = (\{[\s\S]*?\n\})/)?.[1]
 const selection=jsx.match(/const directionCourses=(.+)\n/)?.[1]
 assert.ok(groupSource&&nameSource&&selection,'Existing catalog direction definitions are present')
 const groups=new Function('return ('+groupSource+')')()
 const names=new Function('return ('+nameSource+')')()
 const select=new Function('featuredOptions','courseDirection','landingCourseGroups','magicOptions','return '+selection)
 return {jsx,groups,names,select:(courses,direction,magic=[])=>select(courses,direction,groups,magic)}
}

test('seven public products show owner-approved formats, preserve historical routes and do not grant paid enrollment',()=>{
 assert.deepEqual(COACH_VISIBLE_PROGRAM_IDS,['express-relax','basic-coaching','dreams-coaching','bright-mind-coaching','advanced-anti-stress','personality-assessment','erotic-fantasies'])
 for(const lang of ['en','ru','es']){
  const {programs}=getVisibleCoachPrograms(lang)
  assert.deepEqual(programs.map(p=>p.id),COACH_VISIBLE_PROGRAM_IDS)
  assert.deepEqual(programs.map(p=>p.count),[lang==='es'?7:8,1,6,4,8,16,8])
  assert.deepEqual(programs.map(p=>p.rows.length),[lang==='es'?7:8,1,6,4,8,16,8])
  assert.deepEqual(programs.map(p=>p.durationMinutes),[lang==='es'?5:8,20,20,30,20,null,25])
  assert.deepEqual(programs.map(p=>p.amount),[0,0,0,50,20,0,40])
  assert.deepEqual(programs.map(p=>p.available),[true,true,true,false,false,true,false])
  assert.equal(programs[0].title,({en:'Express Relax',ru:'Экспресс-релакс',es:'Relax exprés'})[lang])
  assert.equal(programs[0].price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
  assert.equal(programs[1].price,programs[0].price)
  assert.equal(programs[5].price,programs[0].price)
  assert.equal(programs[5].title,({ru:'Самопознание',en:'Self-discovery',es:'Autoconocimiento'})[lang])
  const money=new Intl.NumberFormat(lang==='en'?'en-IE':lang,{style:'currency',currency:'EUR',maximumFractionDigits:0})
  assert.equal(programs[2].price,programs[0].price)
  assert.equal(programs[3].price,money.format(50))
  assert.equal(programs[4].price,money.format(20))
  assert.equal(programs[4].variants[0].price,money.format(30))
  assert.equal(programs[6].price,'US$40')
  assert.deepEqual(programs[4].variants.map(v=>[v.id,v.count,v.durationMinutes,v.amount]),[['relaxed-style',8,30,30]])
  for(const p of programs){
   assert.equal(coachCourseOffer(p.id,lang),null)
   assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/'+p.id)
   assert.equal(getCoachCourseLaunch(lang,p.id).course.title,p.title)
  }
  assert.equal(getCoachProgramComparison(lang).programs.length,7)
  for(const id of ['acquaintance','clarity','goal','anti-stress','anti-stress-skills','self-discovery','psychosomatics','inner-power','business','love','health'])assert.ok(getCoachCourseLaunch(lang,id))
 }
})
test('Express Relax preserves the chosen lesson through both start links without reordering the course',()=>{
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 const course=readFileSync(new URL('../components/express-relax-course.jsx',import.meta.url),'utf8')
 const shared=readFileSync(new URL('../components/course-landing.jsx',import.meta.url),'utf8')
 assert.ok(page.includes("<ExpressRelaxCourse locale={locale} coach={query?.coach===undefined?undefined:typeof query.coach==='string'?query.coach:''}/>"))
 assert.match(shared,/<SessionLink href=\{startHref\}[^>]*data-course-landing-start/)
 assert.ok(shared.includes('data-express-landing-finish><SessionLink href={startHref}'))
 const routeExpression=page.match(/if\(program==='express-relax'\)return <ExpressRelaxCourse locale=\{locale\} coach=\{(.+)\}\/>/)?.[1]
 assert.ok(routeExpression)
 const routeCoach=Function('query','normalizeLaunchCoach','return '+routeExpression)
 const expression=course.match(/ const start=([^\n]+)/)?.[1]
 assert.ok(expression)
 const select=Function('rows','coach','lang','expressRelaxLandingStart','return '+expression)
 for(const lang of ['ru','en','es']){
  const {programs}=getVisibleCoachPrograms(lang)
  const lessons=programs.find(p=>p.id==='express-relax').rows.map(({coachId})=>({coachId,href:expressRelaxSessionHref(lang,coachId)}))
  const order=lessons.map(row=>row.coachId)
  for(const coach of order){
   const item=coachCourseMenuEntries(lang,coach,programs).find(row=>row.id==='express-relax')
   const query=new URL(item.href,'https://example.test').searchParams
   const start=select(lessons,routeCoach({coach:query.get('coach')},normalizeLaunchCoach),lang,expressRelaxLandingStart)
   const href=new URL(start.href,'https://example.test')
   assert.equal(href.searchParams.get('coach'),coach)
   assert.equal(href.searchParams.get('expressRelax'),coach)
   assert.ok(href.pathname.startsWith('/'+lang+'/'))
  }
  assert.equal(order.includes('caesar'),lang!=='es')
  assert.equal(select(lessons,routeCoach({},normalizeLaunchCoach),lang,expressRelaxLandingStart),lessons[0])
  for(const coach of ['diana','not-a-coach','',['harry','mira']])
   assert.equal(select(lessons,routeCoach({coach},normalizeLaunchCoach),lang,expressRelaxLandingStart),null)
  // Other course routes still retain their existing generic default.
  for(const coach of [undefined,'not-a-coach',['harry','mira']])
   assert.equal(normalizeLaunchCoach(coach),'mira')
  for(const coach of ['carmen','cleopatra','dion']){
   const selected=select(lessons,coach,lang,expressRelaxLandingStart)
   if(lang==='es'){assert.equal(selected,null);continue}
   assert.equal(selected.standalone,true)
   assert.equal(selected.coachId,coach)
   assert.equal(selected.href,expressRelaxSessionHref(lang,coach))
   assert.equal(order.includes(coach),false)
  }
  assert.equal(select(lessons,'diana',lang,expressRelaxLandingStart),null)
  assert.deepEqual(lessons.map(row=>row.coachId),order)
 }
})

test('every catalog card is a direct keyboard-accessible localized course link',()=>{
 const jsx=readFileSync(new URL('../components/my-coach-program-comparison.jsx',import.meta.url),'utf8')
 assert.match(jsx,/<CoachSessionDocumentLink href=\{coachCourseLaunchHref\(lang,p\.id,coach\)\}[^>]+data-coach-comparison-launch=\{p\.id\}/)
 assert.doesNotMatch(jsx,/useState|onSelect/)
})

test('relaxation and psychosomatics courses reuse one mobile landing without changing access or session routes',()=>{
 const read=name=>readFileSync(new URL('../components/'+name,import.meta.url),'utf8')
 const shared=read('course-landing.jsx'), css=read('course-landing.module.css')
 const express=read('express-relax-course.jsx'), deep=read('my-coach-course-launch.jsx'), psycho=read('psychosomatics-course-preview.jsx')
 for(const source of [express,deep,psycho,read('self-discovery-course.jsx'),read('inner-power-course.jsx')])assert.match(source,/<CourseLanding /)
 assert.ok(express.includes('offer.rows.map'))
 assert.ok(express.includes('expressRelaxSessionHref(lang,row.coachId)'))
 assert.ok(express.includes('startHref={start?.href}'))
 assert.ok(express.includes("startLabel={start?(start.standalone?t.startStandalone:t.start)+' · '+start.coachName:undefined}"))
 assert.ok(express.includes("unavailableLabel={!start?t.unavailable:null}"))
 assert.ok(deep.includes('if(deep)return <CourseLanding'))
 assert.ok(deep.includes('startHref={startHref}'))
 assert.match(psycho,/<CourseLanding[^>]+ preview /)
 assert.ok(shared.includes('startHref&&!preview'))
 assert.ok(shared.includes('row.href&&!preview'))
 assert.ok(shared.includes('data-express-relax-method'))
 assert.ok(shared.includes('Illustrative example'))
 assert.doesNotMatch(shared,/<audio|<video|PlayCircle/)
 assert.match(css,/\.cta\{[^}]+min-height:60px/)
 assert.match(css,/\.lesson\{[^}]+grid-template-columns:104px minmax\(0,1fr\)/)
 assert.match(css,/@media\(min-width:700px\)/)
})

test('compact course direction cards preserve canonical landing links and access',()=>{
 const {jsx,groups,names,select}=catalogDirections()
 const css=readFileSync(new URL('../components/my-coach-mira-landing.module.css',import.meta.url),'utf8')
 assert.deepEqual(groups,{relax:['express-relax','advanced-anti-stress'],business:['basic-coaching','dreams-coaching'],love:['express-relax','erotic-fantasies'],magic:[]})
 for(const [locale,title] of [['en','Basic Interview'],['ru','Basic Interview'],['es','Basic Interview']]){
  const {courseOptions,featuredOptions}=getMyCoachCatalogData(locale), before=JSON.stringify(featuredOptions)
  assert.equal(featuredOptions[0].title,title)
  assert.equal(catalogCourseHref(featuredOptions[0],'harry'),'/'+locale+'/coaching/intake?express=1&coach=harry')
  assert.ok(select(featuredOptions,'business').some(p=>p.id==='express-coaching'),'Basic Interview remains discoverable without All')
  assert.ok(select(featuredOptions,'relax').some(p=>p.id==='new-year-dream-session'),'New Year remains discoverable without All')
  assert.deepEqual(featuredOptions.map(p=>p.menuId),[...COACH_MENU_IDS,...additionalGuidedIds,...STANDARD_SCENARIO_GROUP.sessions.map(s=>s.id),...ADDITIONAL_PROGRAM_GROUPS.map(g=>g.id)])
  assert.ok(courseOptions.some(p=>p.id==='personality-assessment')&&courseOptions.some(p=>p.id==='bright-mind-coaching'),'Full canonical catalog is retained')
  for(const mode of ['relax','business','love']){
   const visible=select(featuredOptions,mode)
   assert.deepEqual(visible.map(p=>p.id),featuredOptions.filter(p=>groups[mode].includes(p.id)||(mode==='relax'&&p.id==='new-year-dream-session')||(mode==='business'&&p.id==='express-coaching')).map(p=>p.id))
   for(const p of visible){
    assert.equal(p,featuredOptions.find(original=>original.id===p.id),'Filtering cannot replace availability or session metadata')
    if(groups[mode].includes(p.id))assert.equal(catalogCourseHref(p,'harry'),coachCourseLaunchHref(locale,p.id,'harry'))
    assert.equal(coachCourseOffer(p.id,locale),null,'A discovery filter cannot grant paid enrollment')
   }
  }
  assert.equal(JSON.stringify(featuredOptions),before,'Switching directions does not mutate course data')
 }
 assert.ok(jsx.includes('data-my-coach-course-link={id} href={href}'))
 assert.ok(jsx.includes('courses={directionCourses}'))
 assert.ok(css.includes('.compactCourseRow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'))
 assert.match(css,/\.compactCourseCard\{[^}]*min-height:44px/)
})

test('self-discovery remains in the existing full course catalog and localized V14.1 landing',()=>{
 const {jsx,select}=catalogDirections()
 assert.ok(jsx.includes("const [courseDirection, setCourseDirection] = useState('relax')"))
 assert.ok(jsx.includes('courses={directionCourses}'))
 for(const lang of ['en','ru','es']){
  const {courseOptions,featuredOptions}=getMyCoachCatalogData(lang)
  assert.ok(courseOptions.some(p=>p.id==='personality-assessment'),lang+' full catalogue retains self-discovery')
  assert.ok(!featuredOptions.some(p=>p.id==='personality-assessment'),lang+' featured list is not the complete catalogue')
  assert.equal(coachCourseLaunchHref(lang,'personality-assessment'),'/'+lang+'/my-coach/programs/personality-assessment')
  assert.equal(coachCourseLaunchHref(lang,'personality-assessment','harry'),'/'+lang+'/my-coach/programs/personality-assessment?coach=harry')
 }
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 assert.ok(page.includes("if(program==='personality-assessment')return <SelfDiscoveryCourse"))
 const landing=readFileSync(new URL('../components/self-discovery-course.jsx',import.meta.url),'utf8')
 assert.match(landing,/data-assessment-v13-lesson/)
 assert.match(landing,/startHref=\{.*self-discovery\?version=13/)
})

test('homepage discovery derives all seven current titles and exact coach links from the session menu',()=>{
 for(const lang of ['en','ru','es']){
  const {featuredOptions}=getMyCoachCatalogData(lang)
  const {programs}=getVisibleCoachPrograms(lang)
  assert.deepEqual(featuredOptions.map(p=>p.menuId),[...COACH_MENU_IDS,...additionalGuidedIds,...STANDARD_SCENARIO_GROUP.sessions.map(s=>s.id),...ADDITIONAL_PROGRAM_GROUPS.map(g=>g.id)])
  for(const coach of PUBLIC_COACH_PERSONA_IDS){
   const rows=coachCourseMenuEntries(lang,coach,programs)
   for(const p of featuredOptions){
    const row=rows.find(item=>item.id===p.menuId)
    assert.ok(row)
    assert.equal(p.title,row.title)
    assert.equal(p.coachPrices[coach],row.price)
    if(coach==='mira')assert.equal(p.price,row.price)
    assert.equal(p.sessionSummary,row.summary.split(' · ').slice(0,2).join(' · '))
    assert.equal(catalogCourseHref(p,coach),row.href)
    assert.equal(p.coachStatuses[coach],row.status)
   }
  }
  const [express,,meditation,life]=featuredOptions
  assert.equal(express.selectable,false)
  assert.equal(catalogCourseHref(express,'dion'),'/'+lang+'/coaching/intake?express=1&coach=dion')
  assert.equal(express.coachPrices.dion,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
  const tarot=featuredOptions.find(p=>p.menuId==='module_tarot_session_v1')
  assert.ok(tarot)
  assert.equal(tarot.selectable,false)
  assert.equal(catalogCourseHref(tarot,'alex'),'/'+lang+'/coaching/sessions?coach=alex&goalCourse=module_tarot_session_v1')
  assert.equal(featuredOptions.filter(p=>p.id===tarot.id).length,1)
  assert.equal(meditation.href,'/'+lang+'/my-coach/programs/new-year-dream-session?coach=mira')
  assert.equal(meditation.selectable,false)
  assert.equal(meditation.status,null)
  assert.equal(life.id,'basic-coaching')
  assert.notEqual(express.href,life.href)
  assert.equal(getMyCoachCatalogData(lang,null,()=>({id:'new-year-dream-session',href:'https://example.com'})).featuredOptions[2].href,null)
 }
 const feature=readFileSync(new URL('../components/my-coach-featured-courses.jsx',import.meta.url),'utf8')
 assert.match(feature,/disabled data-my-coach-featured-unavailable/)
 assert.match(feature,/data-my-coach-featured-direct/)
})

test('coach course sheet has the seven owner-approved compact offers and fail-closed routes',()=>{
 const expected=['express-coaching','express-relax','new-year-dream-session','life-coaching','dreams-coaching','advanced-anti-stress','erotic-fantasies']
 assert.deepEqual(COACH_MENU_IDS,expected)
 for(const lang of ['en','ru','es']) {
  const {programs}=getVisibleCoachPrograms(lang)
  for(const coach of PUBLIC_COACH_PERSONA_IDS){
   const rows=coachCourseMenuEntries(lang,coach,programs)
   assert.deepEqual(rows.map(r=>r.id),[...expected,...additionalGuidedIds,...STANDARD_SCENARIO_GROUP.sessions.map(s=>s.id),...ADDITIONAL_PROGRAM_GROUPS.map(g=>g.id)])
   assert.ok(rows.every(r=>r.title&&r.description&&r.art))
   assert.match(rows[0].duration,/^20 /)
   const release=resolveExpressScenarioRelease(coach,lang,FRESH_EXPRESS_SCENARIO_RELEASE)
   assert.match(rows[1].duration,lang==='es'||!release?/^5 /:/^8 /)
   assert.equal(rows[1].title,programs.find(p=>p.id==='express-relax').title)
   assert.deepEqual(rows.map(r=>r.count),[1,lang==='es'?7:8,1,1,6,8,8,...additionalGuidedIds.map(()=>1),...STANDARD_SCENARIO_GROUP.sessions.map(()=>1),...ADDITIONAL_PROGRAM_GROUPS.map(g=>g.sessions.length)])
   assert.ok(rows.every(r=>r.summary.split(' · ').length===3))
   assert.match(rows[2].duration,/^10–15 /)
   assert.equal(rows[2].price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
   assert.match(rows[4].duration,/^20 /)
   assert.match(rows[5].duration,/^20 /)
   assert.equal(rows[4].price,programs.find(p=>p.id==='dreams-coaching').price)
   assert.equal(rows[5].price,programs.find(p=>p.id==='advanced-anti-stress').price)
   assert.equal(rows[5].variants[0].count,8)
   assert.equal(rows[5].variants[0].durationMinutes,30)
   assert.match(rows[5].variants[0].summary,/30/)
   assert.equal(rows[0].href,'/'+lang+'/coaching/intake?express=1&coach='+coach)
   const expressAvailable=lang==='es'||Boolean(release)
   assert.equal(rows[1].href,expressAvailable?coachCourseLaunchHref(lang,'express-relax',coach):null)
   assert.equal(Boolean(rows[1].status),!expressAvailable)
   assert.equal(rows[2].href,'/'+lang+'/my-coach/programs/new-year-dream-session?coach='+coach)
   assert.equal(rows[2].status,null)
   assert.match(rows[3].duration,/^20 /)
   assert.equal(rows[3].href,coachCourseLaunchHref(lang,'basic-coaching',coach))
   for(const [index,id] of [[4,'dreams-coaching'],[5,'advanced-anti-stress']]){
    assert.equal(rows[index].href,coachCourseLaunchHref(lang,id,coach))
    assert.equal(rows[index].program.available,index===4)
    assert.equal(Boolean(rows[index].status),index!==4)
   }
   assert.equal(coachCourseMenuEntries(lang,coach,programs,{id:'new-year-dream-session',href:'https://example.com'})[2].href,null)
   const released='/'+lang+'/my-coach/programs/new-year-dream-session?coach='+coach
   assert.equal(coachCourseMenuEntries(lang,coach,programs,{id:'new-year-dream-session',href:released})[2].href,released)
  }
  assert.equal(coachCourseMenuEntries(lang,'unknown',programs)[0].href,null)
 }
 const sheet=readFileSync(new URL('../components/my-coach-course-sheet.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-course-sheet.module.css',import.meta.url),'utf8')
 assert.match(sheet,/coachCourseMenuEntries\(lang,personaId,programs,newYearEntry\)/)
 assert.equal((sheet.match(/data-coach-course-express-analysis/g)||[]).length,1)
 assert.match(sheet,/getCoachProgramComparison\(lang\)\.programs\.find/)
 assert.match(sheet,/isPaidCoursePreview\(course,lang\)/)
 assert.match(sheet,/data-coach-course-menu-details aria-label/)
 assert.match(sheet,/data-coach-course-menu-choose disabled/)
 assert.match(sheet,/data-coach-course-menu-summary/)
 assert.match(sheet,/data-coach-course-menu-variant/)
 assert.match(sheet,/aria-expanded=\{isExpanded\}/)
 assert.match(css,/\.catalogRow \.catalogChoose,\.catalogRow \.topics\{[^}]*min-height:44px/)
 assert.match(css,/\.catalogRow \.catalogAction,\.catalogRow \.topics\{[^}]*min-height:44px/)
})


test('four course tabs and canonical Magic cards preserve launch admission',()=>{
 const {jsx,groups,select}=catalogDirections()
 const labels=jsx.match(/const landingCoachKinds = (\{[\s\S]*?\n\})/)?.[1]
 assert.ok(labels)
 for(const [locale,expected] of [['en',['Relax','Business','Love','Magic']],['ru',['Релакс','Бизнес','Любовь','Магия']],['es',['Relax','Negocio','Amor','Magia']]]){
  const localized=new Function('return ('+labels+')')()[locale]
  assert.deepEqual(Object.keys(localized),['relax','business','love','magic'])
  assert.deepEqual(Object.values(localized),expected)
  assert.deepEqual(Object.keys(groups),['relax','business','love','magic'])
  const {featuredOptions,magicOptions}=getMyCoachCatalogData(locale)
  const tarot=featuredOptions.find(p=>p.id==='module_tarot_session_v1')
  assert.equal(magicOptions[0],tarot)
  assert.equal(select(featuredOptions,'magic',magicOptions),magicOptions)
  assert.equal(catalogCourseHref(magicOptions[0],'harry'),'/'+locale+'/coaching/sessions?coach=harry&goalCourse=module_tarot_session_v1')
  assert.equal(magicOptions.length,2)
  const held=magicCatalogOptions(locale,featuredOptions,STANDARD_SCENARIO_GROUP.sessions,[])[1]
  assert.equal(held.fixedCoachId,'cleopatra')
  if(held.id==='egyptian-magic'){assert.equal(held.available,false);assert.equal(catalogCourseHref(held,'harry'),null);assert.equal(held.price,null)}
  const registered={id:'synthetic_egyptian',coachHrefs:{cleopatra:'/canonical-egyptian-entry',harry:'/wrong-coach'},sessionSummary:'fixture',price:null}
  const admitted=magicCatalogOptions(locale,[tarot,registered],STANDARD_SCENARIO_GROUP.sessions,[{id:registered.id,slug:'egyptian_magic'}])[1]
  assert.equal(catalogCourseHref(admitted,'harry'),'/canonical-egyptian-entry')
  assert.equal(catalogCourseHref({...admitted,coachHrefs:{harry:'/wrong-coach'}},'harry'),null)
 }
})


test('Egyptian Magic opens only a complete published Cleopatra practice library and never implies live admission',()=>{
 const ids=['temple-ra','temple-isis','temple-hathor','temple-osiris','temple-thoth','temple-amun-ra']
 for(const locale of ['en','ru','es']){
  const path='/'+locale+'/my-coach/profile/cleopatra',target=path+'#coach-profile-meditations'
  const tracks=ids.map(id=>({id,title:id,segments:['fixture'],temple:{edition:'egyptian-practices-v1'}}))
  const preview=egyptianMagicPracticePreview(locale,path,tracks)
  assert.deepEqual(preview,{href:target,count:6})
  assert.equal(egyptianMagicPracticePreview(locale,path,tracks.slice(0,5)),null)
  assert.equal(egyptianMagicPracticePreview(locale,path,[...tracks,tracks[0]]),null)
  assert.equal(egyptianMagicPracticePreview(locale,path,tracks.map(row=>({...row,segments:[]}))),null)
  assert.equal(egyptianMagicPracticePreview(locale,path.replace('cleopatra','harry'),tracks),null)
  const {featuredOptions,magicOptions}=getMyCoachCatalogData(locale)
  const projected=magicCatalogOptions(locale,featuredOptions,STANDARD_SCENARIO_GROUP.sessions,[],preview)[1]
  assert.equal(catalogCourseHref(projected,'harry'),target)
  assert.equal(catalogCourseHref(projected,null),target)
  assert.equal(projected.available,false)
  assert.equal(projected.practicePreview,true)
  assert.equal(projected.price,null)
  assert.equal(projected.selectable,false)
  assert.equal(catalogCourseHref(magicCatalogOptions(locale,featuredOptions,STANDARD_SCENARIO_GROUP.sessions,[],{href:'https://example.com',count:6})[1],'harry'),null)
  const actual=egyptianMagicPracticePreview(locale,path,profileMeditations(locale,'cleopatra'))
  if(magicOptions[1].practicePreview){assert.ok(actual);assert.equal(catalogCourseHref(magicOptions[1],'mira'),actual.href)}
  else if(!actual&&!magicOptions[1].available)assert.equal(catalogCourseHref(magicOptions[1],'mira'),null)
 }
})
