import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isCoachSessionDocumentHref} from '../lib/coaching/coach-session-document.mjs'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('only exact same-origin localized coach session documents force navigation',()=>{
 for(const locale of ['ru','en','es']){
  for(const url of ['/'+locale+'/coaching/sessions','/'+locale+'/coaching/sessions/?coach=dion','/'+locale+'/coaching/sessions?coach=carmen&expressRelax=carmen','/'+locale+'/coaching/sessions#intro'])assert.equal(isCoachSessionDocumentHref(url),true,url)
  for(const url of ['/'+locale+'/app/daybook','/'+locale+'/my-coach','/'+locale+'/coaching/sessions-other','/'+locale+'/coaching/sessions/extra','https://example.test/'+locale+'/coaching/sessions','//example.test/'+locale+'/coaching/sessions'])assert.equal(isCoachSessionDocumentHref(url),false,url)
 }
 for(const invalid of [null,undefined,{},'/fr/coaching/sessions',''])assert.equal(isCoachSessionDocumentHref(invalid),false)
 const link=read('components/app/coach-session-document-link.jsx')
 assert.match(link,/isCoachSessionDocumentHref\(href\)\s*\?<a href=\{href\}/)
 assert.match(link,/:<Link href=\{href\} prefetch=\{false\}/)
})
test('My Page starts available live courses without holding the cabinet CSP',()=>{
 const courses=read('components/app/my-page-courses.jsx'),catalog=read('lib/coaching/course-catalog.mjs')
 assert.match(courses,/href:coachCourseEntryHref\(lang,id\)/)
 assert.match(courses,/<CoachSessionDocumentLink className=\{styles.resume\} href=\{item.href\}/)
 assert.match(catalog,/const dialogue = root \+ '\/coaching\/sessions\?coach='/)
 assert.match(catalog,/case 'acquaintance': return dialogue/)
 assert.match(catalog,/case 'clarity': return dialogue/)
 assert.match(catalog,/case 'goal': return dialogue/)
})
test('Daybook main resume selects actual session URL and preserves ordinary course routes',()=>{
 const day=read('components/app/my-page-daybook.jsx'),mapping=read('lib/app/my-page-daybook.mjs'),express=read('lib/coaching/express-relax-completion.mjs')
 assert.match(day,/const sessionHref=session\?\.sessionHref\|\|course\?\.sessionHref\|\|course\?\.href/)
 assert.match(day,/<CoachSessionDocumentLink[^>]*data-daybook-resume[^>]*href=\{sessionHref\}/)
 assert.match(mapping,/sessionHref:expressRelaxSessionHref\(lang,lesson.coachId\)/)
 assert.match(express,/const href=coachSessionHref\(locale,coachId\)/)
})
test('Coach Companion opens selected published coach with native navigation',()=>{
 const s=read('components/app/coach-companion.jsx')
 assert.match(s,/PUBLIC_COACH_PERSONA_IDS.includes\(coach\)&&<a href=\{'\/'\+lang\+'\/coaching\/sessions\?coach='\+encodeURIComponent\(coach\)\}/)
 assert.match(s,/<Link href=\{'\/'\+lang\+'\/meditations'\}/)
})
