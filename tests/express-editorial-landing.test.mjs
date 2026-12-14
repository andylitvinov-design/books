import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('Express editorial v2 is scoped, preserves live links and renders reference sections',()=>{
 const jsx=read('components/course-landing.jsx'),css=read('components/course-landing.module.css'),course=read('components/express-relax-course.jsx')
 assert.ok(jsx.includes("const editorial=id==='express-relax'"))
 for(const marker of ['data-express-landing-edition','data-express-landing-about','data-express-landing-finish','expressBenefits','data-course-landing-start','data-express-relax-coach'])assert.ok(jsx.includes(marker),marker)
 assert.ok(jsx.includes('href={row.href}'))
 assert.ok(course.includes('expressRelaxSessionHref(lang,row.coachId)'))
 assert.ok(course.includes('const start=rows.find(row=>row.coachId===coach)??rows[0]'))
 assert.ok(course.includes('startHref={start.href}'))
 assert.ok(css.includes('.expressEditorial .lessons{grid-template-columns:1fr'))
 assert.ok(css.includes('.expressEditorial .lessonLink'))
 assert.ok(jsx.includes('Illustrative example'))
 for(const asset of ['my-coach-mira-hires.webp','reiki-week-lotus-approved.webp','my-page-mountain-sunrise.webp'])assert.ok(readFileSync(new URL('../public/images/holistic-house/'+asset,import.meta.url)).length>0)
})
