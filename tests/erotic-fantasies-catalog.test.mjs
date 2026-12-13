import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
import {coachCourseLaunchHref,getCoachCourseLaunch} from '../lib/coach-course-launch.mjs'
import {coachCourseMenuEntries} from '../lib/coaching/my-coach-course-menu.mjs'
import {sexGuidedHref,sexGuidedEntry,sexGuidedSchemeKey} from '../lib/coaching/sex-coaching-guided-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {coachFeedProfileHref,isCoachFeedOrigin} from '../lib/coaching/coach-feed-navigation.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'
import {isSexCoachingReservedSession} from '../lib/coaching/sex-coaching-protocol-drafts.mjs'
test('first-class localized listing and eight legacy direct guest exercises preserve held paid and AI admission',()=>{
 for(const lang of ['en','ru','es']){
  const programs=getVisibleCoachPrograms(lang).programs
  const p=programs.find(p=>p.id==='erotic-fantasies')
  assert.equal(p.count,8);assert.equal(p.durationMinutes,25);assert.equal(p.amount,40);assert.equal(p.currency,'USD');assert.equal(p.available,false)
  assert.equal(p.price,({en:'80 credits / $8',ru:'80 кредитов / $8',es:'80 créditos / $8'})[lang])
  assert.equal(getCoachCourseLaunch(lang,p.id).course.title,p.title)
  assert.equal(coachCourseOffer(p.id,lang),null)
  for(const coach of PUBLIC_COACH_PERSONA_IDS){
   const menu=coachCourseMenuEntries(lang,coach,programs).find(r=>r.id===p.id)
   assert.equal(menu.href,coachCourseLaunchHref(lang,p.id,coach))
   assert.ok(menu.href.endsWith('?coach='+encodeURIComponent(coach)))
   assert.equal(menu.title,({en:'Love Coaching · 18+',ru:'Коучинг любви · 18+',es:'Coaching de amor · 18+'})[lang])
   assert.equal(menu.count,8);assert.match(menu.summary,/25/)
   assert.equal(menu.price,p.price)
   assert.equal(menu.summary.split(' · ').at(-1),({en:'planned ',ru:'план ',es:'prev. '})[lang]+p.price)
  }
  for(const row of p.rows){
   const key=sexGuidedSchemeKey(row.id)
   assert.equal(sexGuidedHref(lang,row.id),'/'+lang+'/coaching/sessions?start='+key)
   assert.equal(sexGuidedEntry({start:key}).scheme.minutes,25)
   assert.equal(sexGuidedEntry({start:key,coach:'mira'}),null)
   assert.ok(isSexCoachingReservedSession(row.id))
  }
 }
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 assert.match(page,/if\(program==='erotic-fantasies'\)return <EroticFantasiesLanding/)
})

test('Love replaces Pro, keeps all coaches and links the portrait CTA to the same program as the compact card',()=>{
 const catalog=readFileSync(new URL('../components/my-coach-catalog.jsx',import.meta.url),'utf8')
 const groups=new Function('return ('+catalog.match(/const landingCourseGroups = (\{[\s\S]*?\n\})/)[1]+')')()
 const topics=new Function('return ('+catalog.match(/const landingTopics=(\{[^\n]+\})/)[1]+')')()
 assert.deepEqual(groups.love,['express-relax','erotic-fantasies'])
 assert.equal(groups.pro,undefined);assert.equal(topics.love,undefined)
 assert.ok(catalog.includes('data-my-coach-love-landing'))
 assert.ok(catalog.includes('href={catalogCourseHref(loveCourse,selected.id)}'))
 assert.ok(catalog.includes('love:Heart'))
 const landing=readFileSync(new URL('../components/erotic-fantasies-landing.jsx',import.meta.url),'utf8')
 assert.ok(landing.includes("title:'Love Coaching'"))
 assert.ok(landing.includes('title={t.title}'))
 assert.ok(landing.includes('AI voice dialogue and paid enrollment for this course are not open yet. Adults only'))
 assert.ok(landing.includes('unavailableLabel={t.notice}'))
})

test('Love landing only offers coach discovery, not guest exercises or unreleased AI/payment',()=>{
 const landing=readFileSync(new URL('../components/erotic-fantasies-landing.jsx',import.meta.url),'utf8')
 const shared=readFileSync(new URL('../components/course-landing.jsx',import.meta.url),'utf8')
 const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/course-landing.module.css',import.meta.url),'utf8')
 const copy=new Function('return ('+landing.match(/const COPY=([\s\S]*?)\nexport default/)[1]+')')()
 assert.equal(copy.en.action,'Choose your coach')
 assert.equal(copy.ru.action,'Выбери своего коуча')
 assert.equal(copy.es.action,'Elige a tu coach')
 const chooser=new Function('lang','coach','coachFeedProfileHref','return '+landing.match(/const chooserHref=([^\n]+)/)[1])
 for(const lang of ['en','ru','es'])for(const coach of PUBLIC_COACH_PERSONA_IDS){
  const href=chooser(lang,coach,coachFeedProfileHref)
  assert.equal(href,'/'+lang+'/coaching/sessions?coach='+encodeURIComponent(coach)+'#coach-feed')
  assert.equal(isCoachFeedOrigin(href),true)
  const url=new URL(href,'https://example.invalid')
  assert.deepEqual([...url.searchParams.keys()],['coach'])
 }
 assert.ok(!landing.includes('#all-coaches'))
 assert.ok(page.includes('coach={normalizeLaunchCoach(query?.coach)}'))
 assert.ok(landing.includes('startHref={chooserHref}'))
 assert.ok(landing.includes('art="love"'))
 assert.ok(landing.includes('EROTIC_FANTASIES_TRACK.sessions.map'))
 assert.ok(!/sexGuidedHref|actionLabel:|href:/.test(landing))
 assert.ok(shared.includes("const SessionLink=editorial||portraitFeed?'a':Link"))
 assert.ok(shared.includes("const portraitFeed=id==='erotic-fantasies'"))
 assert.ok(shared.includes("'advanced-anti-stress','erotic-fantasies'].includes(id)"))
 assert.ok(css.includes('.hero[data-art="love"]'))
})


test('Love chapter photographs cover all eight stable lesson IDs and use existing local assets',()=>{
 const landing=readFileSync(new URL('../components/erotic-fantasies-landing.jsx',import.meta.url),'utf8')
 const shared=readFileSync(new URL('../components/course-landing.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/course-landing.module.css',import.meta.url),'utf8')
 const photos=JSON.parse(landing.match(/const CHAPTER_PHOTOS=(\{[\s\S]*?\})\n/)[1])
 const ids=getVisibleCoachPrograms('en').programs.find(p=>p.id==='erotic-fantasies').rows.map(row=>row.id)
 assert.deepEqual(Object.keys(photos),ids)
 assert.equal(new Set(Object.values(photos)).size,8)
 for(const src of Object.values(photos)){
  assert.match(src,/^\/images\/holistic-house\/[\w-]+\.webp$/)
  assert.ok(readFileSync(new URL('../public'+src,import.meta.url)).length>0)
 }
 assert.ok(landing.includes('photo:CHAPTER_PHOTOS[s.id]'))
 assert.ok(shared.includes('src={row.photo} alt="" width={160} height={216} loading="lazy" decoding="async"'))
 assert.ok(shared.includes('styles.chapterNumber'))
 assert.ok(css.includes('.page[data-course-landing="erotic-fantasies"] .lesson:has(.lessonArt)'))
})
