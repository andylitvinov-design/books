import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms,getDiscoverableCoachPrograms,getCoachProgramComparison} from '../lib/coach-program-comparison.mjs'
import {getMyCoachCatalogData,compactCoachOverrides,compactCoachHrefs,indexFirstCoachMenuRows} from '../lib/my-coach-catalog-data.mjs'
import {catalogCourseHref,magicCatalogOptions} from '../lib/my-coach-catalog-view.mjs'
import {coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {publicCoachVariantSummary,publicCoachOffer} from '../lib/coaching/public-coach-offers.mjs'
import {EXPRESS_RELAX_LIVE_COACH_IDS,EXPRESS_RELAX_LIVE_TIMING,expressTimingForCoach} from '../lib/coaching/express-dialogue-timing.mjs'
import {ANTI_STRESS_MINI_SECONDS} from '../lib/coaching/anti-stress-course.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {coachCourseSessionSummary} from '../lib/coaching/course-session-display.mjs'
import {COACH_MENU_IDS,coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {compactCoachMenuDisplay} from '../lib/coaching/my-coach-compact-menu-display.mjs'

const expected={
 en:{'express-relax':'8 sessions · 8 min each','basic-coaching':'1 session · 20 min','dreams-coaching':'6 sessions · 20 min each','bright-mind-coaching':'4 sessions · 30 min each · per module','advanced-anti-stress':'8 sessions · 20 min each','personality-assessment':'4 modules · 16 lessons','erotic-fantasies':'8 sessions · 25 min each'},
 ru:{'express-relax':'8 сессий · по 8 мин','basic-coaching':'1 сессия · 20 мин','dreams-coaching':'6 сессий · по 20 мин','bright-mind-coaching':'4 сессии · по 30 мин · за модуль','advanced-anti-stress':'8 сессий · по 20 мин','personality-assessment':'4 модуля · 16 занятий','erotic-fantasies':'8 сессий · по 25 мин'},
 es:{'express-relax':'7 sesiones · 5 min por sesión','basic-coaching':'1 sesión · 20 min','dreams-coaching':'6 sesiones · 20 min por sesión','bright-mind-coaching':'4 sesiones · 30 min por sesión · por módulo','advanced-anti-stress':'8 sesiones · 20 min por sesión','personality-assessment':'4 módulos · 16 lecciones','erotic-fantasies':'8 sesiones · 25 min por sesión'}
}
test('each visible course has accurate localized count and per-session duration, without claiming fixed self-study sessions',()=>{
 for(const lang of ['en','ru','es']){
  const programs=getVisibleCoachPrograms(lang).programs
  for(const p of programs)assert.equal(coachCourseSessionSummary(lang,p),expected[lang][p.id],lang+': '+p.id)
  // Express Relax is staged separately; the dropdown must be ready once its registered course is visible.
  assert.equal(coachCourseSessionSummary(lang,{id:'express-relax',count:lang==='es'?7:8}),expected[lang]['express-relax'])
 }
})
test('unconfigured future courses never inherit a generic coach timer',()=>{
 assert.equal(coachCourseSessionSummary('ru',{id:'new',count:2}),'2 сессии · длительность уточняется')
 assert.equal(coachCourseSessionSummary('en',{id:'new',count:null}),'Session count pending · duration pending')
})
test('catalog card displays the canonical session metadata under its localized title',()=>{
 const source=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 const menu=source.slice(source.indexOf('data-my-coach-program-panel'),source.indexOf('data-my-coach-open-feed'))
 assert.match(menu,/<strong>\{label\}<\/strong><small>\{href\?p\.sessionSummary:p\.coachStatuses\?\.\[selected\.id\]\|\|p\.status\|\|courseCopy\.soon\}<\/small>/)
 assert.match(menu,/aria-label=\{label\+' · '\+p\.sessionSummary\}/)
})

test('localized server projection preserves every visible and validated legacy card, price and exact launch route',()=>{
 for(const lang of ['en','ru','es']){
  const expected=getDiscoverableCoachPrograms(lang).programs.filter(p=>p.id!=='acquaintance')
  const plain=getMyCoachCatalogData(lang)
  assert.deepEqual(plain.legacyOptions,[])
  assert.deepEqual(plain.courseOptions.map(p=>p.id),expected.map(p=>p.id))
  const check=(row,original)=>{
   const compact=Array.isArray(row.coachRouteIds)
   assert.deepEqual(Object.keys(row).sort(),['id','title','description','price','available','artId','publicFormat','previewOnly','promotion','sessionSummary','variants','href',compact?'coachRouteIds':'coachHrefs',...(Object.hasOwn(row,'coachHrefPrefix')?['coachHrefPrefix']:[]),...(original.standardSession===true?['selectable']:[])].sort())
   if(Object.hasOwn(row,'coachHrefPrefix'))assert.ok(!compact&&row.coachHrefPrefix.startsWith('/'+lang+'/'))
   if(compact){assert.deepEqual(row.coachRouteIds,[...PUBLIC_COACH_PERSONA_IDS]);assert.ok(row.coachRouteIds.every(coach=>coachCourseLaunchHref(lang,original.id,coach)===row.href+'?coach='+encodeURIComponent(coach)), 'compact only exact canonical routes')}
   else assert.deepEqual(Object.keys(row.coachHrefs),[...PUBLIC_COACH_PERSONA_IDS])
   if(original.standardSession===true)assert.equal(row.selectable,false)
   assert.equal(row.title,original.title)
   assert.equal(row.description,original.description??'')
   assert.equal(row.price,original.price??null)
   assert.equal(row.available,Boolean(original.available))
   assert.equal(row.artId,original.artId??null)
   assert.equal(row.publicFormat,Boolean(original.publicFormat))
   assert.equal(row.previewOnly,Boolean(original.previewOnly))
   assert.equal(row.promotion,Boolean(original.promotion))
   assert.equal(row.sessionSummary,coachCourseSessionSummary(lang,original))
   assert.deepEqual(row.variants,(original.variants??[]).map(v=>({id:v.id,summary:publicCoachVariantSummary(lang,v)})))
   for(const coach of [null,...PUBLIC_COACH_PERSONA_IDS,'invalid','constructor','__proto__']){
    assert.equal(catalogCourseHref(row,coach),coachCourseLaunchHref(lang,original.id,coach))
   }
   assert.deepEqual(JSON.parse(JSON.stringify(row)),row)
   assert.ok(!('rows' in row)&&!('traditions' in row))
  }
  plain.courseOptions.forEach((row,i)=>check(row,expected[i]))
  for(const id of ['clarity','goal']){
   const resumed=getMyCoachCatalogData(lang,id)
   assert.equal(resumed.legacyOptions.length,1)
   assert.deepEqual(resumed.courseOptions,plain.courseOptions)
   check(resumed.legacyOptions[0],getCoachProgramComparison(lang).programs.find(p=>p.id===id))
  }
  assert.deepEqual(getMyCoachCatalogData(lang,'business').legacyOptions,[])
 }
})

test('fresh public course includes Caesar in RU/EN without changing legacy Mini timing',()=>{
 assert.equal(EXPRESS_RELAX_LIVE_COACH_IDS.length,7)
 assert.equal(EXPRESS_RELAX_LIVE_TIMING.durationSeconds,300)
 for(const id of EXPRESS_RELAX_LIVE_COACH_IDS)assert.equal(expressTimingForCoach(id).durationSeconds,300)
 assert.equal(expressTimingForCoach('caesar').durationSeconds,180)
 assert.equal(ANTI_STRESS_MINI_SECONDS,180)
 for(const locale of ['en','ru','es']){
  const offer=publicCoachOffer(locale,'express-relax')
  assert.equal(offer.count,locale==='es'?7:8)
  assert.equal(offer.durationMinutes,locale==='es'?5:8)
  assert.equal(offer.count*offer.durationMinutes,locale==='es'?35:64)
  assert.equal(coachCourseSessionSummary(locale,offer),expected[locale]['express-relax'])
  assert.equal(coachCourseSessionSummary(locale,{id:'express-relax',count:locale==='es'?7:8}),expected[locale]['express-relax'])
 }
})


test('both compact session selectors show localized catalog prices without opening closed or unreleased programs',()=>{
 for(const lang of ['en','ru','es']){
  const programs=getVisibleCoachPrograms(lang).programs
  const rows=coachCourseMenuEntries(lang,'harry',programs)
  const free={en:'Free',ru:'Бесплатно',es:'Gratis'}[lang]
  const planned={en:'planned',ru:'план',es:'prev.'}[lang]
  assert.deepEqual(rows.slice(0,COACH_MENU_IDS.length).map(row=>row.id),COACH_MENU_IDS)
  assert.equal(rows[0].priceLabel,free)
  assert.equal(rows[0].duration,'20 '+({ru:'мин',en:'min',es:'min'}[lang]))
  assert.equal(rows[1].priceLabel,programs.find(p=>p.id==='express-relax').price)
  assert.equal(rows[2].priceLabel,free)
  assert.equal(rows[2].href,'/'+lang+'/my-coach/programs/new-year-dream-session?coach=harry')
  assert.equal(rows[3].priceLabel,programs.find(p=>p.id==='basic-coaching').price)
  for(const row of rows.slice(4,COACH_MENU_IDS.length)){
   const p=programs.find(p=>p.id===row.id)
   assert.equal(row.price,p.price)
   assert.equal(row.priceLabel,p.available?p.price:planned+' '+p.price)
   if(!p.available)assert.ok(row.status)
  }
  assert.equal(coachCourseMenuEntries(lang,'caesar',programs)[0].priceLabel,free)
  assert.equal(coachCourseMenuEntries(lang,'harry',[])[4].priceLabel,null)
 }
 const picker=readFileSync(new URL('../components/my-coach-session-menu.jsx',import.meta.url),'utf8')
 const sheet=readFileSync(new URL('../components/my-coach-course-sheet.jsx',import.meta.url),'utf8')
 assert.match(picker,/data-coach-session-option-summary>\{display\.duration\}/)
 assert.match(picker,/data-coach-session-option-price[^>]*>\{display\.price\}/)
 assert.ok(picker.indexOf('data-coach-session-option-summary')<picker.indexOf('data-coach-session-option-price'))
 assert.ok(picker.indexOf('data-coach-session-option-price')<picker.indexOf('data-coach-session-option-choose'))
 assert.match(picker,/<strong>\{entry\.title\}<\/strong><span[^>]*data-coach-session-details-label>\{t\.details\}/)
 assert.match(picker,/data-coach-session-option-choose[^>]*>\s*<span className=\{styles\.choosePill\}>\{t\.choose\}/)
 assert.match(sheet,/data-coach-course-menu-summary>\{entry\.summary\}/)
 assert.match(picker,/data-coach-session-option-choose[^>]*disabled=\{!href\}/)
})

test('portrait picker shows localized whole-course pricing without enabling held programs in three locales',()=>{
 for(const lang of ['en','ru','es']){
  const rows=coachCourseMenuEntries(lang,'harry',getVisibleCoachPrograms(lang).programs)
  const displays=rows.map(row=>compactCoachMenuDisplay(lang,row))
  for(const i of [0,1,3,4]){
   assert.equal(displays[i].estimated,false)
   assert.equal(displays[i].price,({en:'Free',ru:'Бесплатно',es:'Gratis'})[lang])
   assert.equal(displays[i].duration,rows[i].summary.split(' · ').slice(0,2).join(' · '))
  }
  assert.equal(displays[2].estimated,false)
  assert.equal(displays[2].price,displays[1].price)
  assert.equal(rows[2].status,null)
  assert.equal(rows[2].href,'/'+lang+'/my-coach/programs/new-year-dream-session?coach=harry')
  for(const i of [5]){
   assert.equal(displays[i].estimated,true)
   assert.equal(displays[i].price,rows[i].program.price)
   const amount=20
   assert.equal(displays[i].price,new Intl.NumberFormat(lang==='en'?'en-IE':lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(amount))
   assert.doesNotMatch(displays[i].priceNote,/[$€]/)
   assert.ok(rows[i].status)
   assert.equal(displays[i].duration,rows[i].summary.split(' · ').slice(0,2).join(' · '))
  }
  const formattedVariant=new Intl.NumberFormat(lang==='en'?'en-IE':lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(30)
  assert.ok(rows[5].variants[0].summary.includes(formattedVariant))
  assert.equal(compactCoachMenuDisplay(lang,{id:'new-paid',count:1,program:{id:'new-paid',amount:15}}).estimated,false)
  for(const display of displays)assert.doesNotMatch(display.price+' '+display.priceNote,/credits|кредит|créditos/i)
  assert.equal(compactCoachMenuDisplay(lang,{id:'unknown',count:1}).estimated,false)
  assert.equal(compactCoachMenuDisplay(lang,coachCourseMenuEntries(lang,'caesar',getVisibleCoachPrograms(lang).programs)[0]).price,displays[1].price)
 }
 const css=readFileSync(new URL('../components/my-coach-session-menu.module.css',import.meta.url),'utf8')
 assert.match(css,/\.panel\{[^}]*bottom:calc\(100% \+ 10px\);left:0;width:min\(360px,174%,calc\(100vw - 40px\)\)/)
 assert.match(css,/\.option\{[^}]*grid-template-columns:minmax\(0,1fr\) minmax\(76px,26%\)/)
 assert.match(css,/\.choose\{[^}]*min-height:44px/)
 assert.match(css,/\.choosePill\{[^}]*white-space:nowrap/)
 assert.match(css,/\.panel\{[^}]*-webkit-text-size-adjust:100%;text-size-adjust:100%/)
 assert.match(css,/\.scroll\{[^}]*max-height:min\(54dvh,365px\);overflow:auto/)
})

test('compact overrides preserve explicit null, zero, empty and missing-coach values',()=>{
 const rows=[['mira',{price:'€50'}],['harry',{price:0}],['caesar',{price:null}],['dion',{price:''}],['carmen',undefined]]
 assert.deepEqual(compactCoachOverrides(rows,'price','€50'),{harry:0,caesar:null,dion:'',carmen:null})
 assert.deepEqual(compactCoachOverrides(rows,'price',null),{mira:'€50',harry:0,dion:''})
})

test('indexed coach menus retain the original first-match semantics and missing entries',()=>{
 const first={id:'repeat',href:null},second={id:'repeat',href:'/different'},single={id:'single',href:'/session'}
 const rows=[first,second,single],index=indexFirstCoachMenuRows(rows)
 for(const id of ['repeat','single','absent','constructor','__proto__'])assert.equal(index.get(id),rows.find(row=>row.id===id))
 assert.equal(index.get('repeat'),first)
})

test('featured catalog wire data removes repeated defaults without changing any coach-specific route, status or price',()=>{
 for(const lang of ['en','ru','es']){
  const {programs}=getDiscoverableCoachPrograms(lang)
  const ids=[...new Set(['mira',...PUBLIC_COACH_PERSONA_IDS])]
  const menus=new Map(ids.map(id=>[id,coachCourseMenuEntries(lang,id,programs,null)]))
  const data=JSON.parse(JSON.stringify(getMyCoachCatalogData(lang)))
  let before=0,after=0
  for(const row of data.featuredOptions){
   const densePrices={},denseStatuses={}
   for(const id of ids){
    const item=menus.get(id).find(p=>p.id===row.menuId)
    densePrices[id]=item?.price??null
    denseStatuses[id]=item?.status??null
    assert.ok(Object.hasOwn(row.coachHrefs,id),'each original coach admission remains explicit')
    assert.equal(catalogCourseHref(row,id),item?.href??null)
    assert.equal(Object.hasOwn(row.coachPrices,id)?row.coachPrices[id]:row.price,densePrices[id])
    assert.equal(Object.hasOwn(row.coachStatuses,id)?row.coachStatuses[id]:row.status,denseStatuses[id])
   }
   before+=Buffer.byteLength(JSON.stringify({coachPrices:densePrices,coachStatuses:denseStatuses}))
   after+=Buffer.byteLength(JSON.stringify({coachPrices:row.coachPrices,coachStatuses:row.coachStatuses}))
  }
  assert.ok(after<before,lang+' override serialization must shrink')
 }
})

test('catalog route compaction round-trips literal URLs without admitting missing or blocked coaches',()=>{
 const prefix='/en/coaching/sessions?coach='
 const fixtures=[
  {mira:prefix+'mira&goalCourse=one',harry:prefix+'harry&goalCourse=one',caesar:null},
  {mira:prefix+'mira',harry:prefix+'harry&special=1',dion:''},
  {mira:'/same-public-profile',harry:'/same-public-profile',cleopatra:null},
  {mira:null,harry:null},
  {mira:'/only-one-route'},
  {mira:'/a',harry:'/b'},
  Object.fromEntries([['mira',prefix+'mira'],['__proto__',null],['constructor',prefix+'constructor']]),
 ]
 for(const hrefs of fixtures){
  const before=JSON.stringify(hrefs),packed=JSON.parse(JSON.stringify(compactCoachHrefs(hrefs)))
  const row={...packed,href:'/existing-default'}
  assert.deepEqual(Object.keys(packed.coachHrefs),Object.keys(hrefs))
  for(const coach of new Set([...Object.keys(hrefs),'absent','__proto__','constructor',null])){
   const own=typeof coach==='string'&&Object.hasOwn(hrefs,coach)
   assert.equal(catalogCourseHref(row,coach),own?hrefs[coach]:row.href)
   if(typeof coach==='string')assert.equal(catalogCourseHref({...row,fixedCoachId:coach},'mira'),own?hrefs[coach]:null)
  }
  assert.equal(JSON.stringify(hrefs),before,'serialization cannot modify the canonical route map')
  assert.ok(JSON.stringify(packed).length<=JSON.stringify({coachHrefs:hrefs}).length)
 }
 const undefinedRoute={href:'/existing-default',...compactCoachHrefs({mira:prefix+'mira',harry:prefix+'harry',cleopatra:undefined})}
 assert.equal(catalogCourseHref(undefinedRoute,'cleopatra'),undefined)
 assert.equal(catalogCourseHref({...undefinedRoute,fixedCoachId:'cleopatra'},'mira'),null)
 const egyptian={id:'fixture-egyptian',fixedCoachId:'harry',href:'/unrelated-default',sessionSummary:'fixture',
  ...compactCoachHrefs({cleopatra:null,harry:'/en/my-coach/programs/fixture?coach=harry',mira:'/en/my-coach/programs/fixture?coach=mira'})}
 const [blocked]=magicCatalogOptions('en',[egyptian],[],[{id:egyptian.id,slug:'egyptian-practices'}])
 assert.equal(blocked.available,false,'another fixed coach cannot admit Cleopatra')
 assert.equal(catalogCourseHref(blocked,'harry'),null)
})

test('public catalog payload stays bounded in all locales and shares equal Flight route maps',()=>{
 for(const lang of ['en','ru','es']){
  const data=getMyCoachCatalogData(lang)
  const bytes=Buffer.byteLength(JSON.stringify(data))
  assert.ok(bytes<=18000,lang+' public catalog JSON budget: '+bytes+' > 18000 bytes')
  let packedBytes=0,denseBytes=0
  const shared=new Map()
  for(const row of [...data.courseOptions,...data.featuredOptions,...data.magicOptions]){
   const dense=Object.fromEntries((row.coachRouteIds??Object.keys(row.coachHrefs)).map(id=>[id,catalogCourseHref({...row,fixedCoachId:undefined},id)]))
   packedBytes+=Buffer.byteLength(JSON.stringify({coachRouteIds:row.coachRouteIds,coachHrefs:row.coachHrefs,coachHrefPrefix:row.coachHrefPrefix}))
   denseBytes+=Buffer.byteLength(JSON.stringify({coachHrefs:dense}))
   const key=JSON.stringify(row.coachRouteIds??dense)
   if(shared.has(key))assert.equal(row.coachRouteIds??row.coachHrefs,shared.get(key),'equal maps reuse a Flight object')
   else shared.set(key,row.coachRouteIds??row.coachHrefs)
  }
  assert.ok(packedBytes<denseBytes*0.6,lang+' route serialization saves at least 40%')
  const tarot=data.featuredOptions.find(row=>row.menuId==='module_tarot_session_v1')
  if(tarot)assert.equal(data.magicOptions.find(row=>row.id===tarot.id),tarot,'same card reuses a Flight object')
 }
})
