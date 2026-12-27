import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {egyptianGoalReportPdf} from '../lib/goal-program-pdf.mjs'
const require=createRequire(import.meta.url),read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const source=read('components/app/profile-program-request.jsx')
const compile=(text,mocks={})=>{
 const compiled=ts.transpileModule(text,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 const exports={},compiledModule={exports}
 runInNewContext(compiled,{exports,module:compiledModule,require:id=>mocks[id]??require(id)})
 return compiledModule.exports
}
const mockIcon=()=>React.createElement('svg',{'aria-hidden':true})
const Request=compile(source,{
 '@/lib/coaching/course-catalog.mjs':{coachCourseTitle:()=>''},
 '@/lib/goal-program-pdf.mjs':{egyptianGoalReportPdf},
 'lucide-react':{ChevronDown:mockIcon,FileText:mockIcon},
 '@/components/mandatory-messenger-actions':{MandatoryMessengerActions:()=>React.createElement('button',null,'Messenger')},
 '@/lib/whatsapp-enquiry':{whatsappEnquiryUrl:()=>''},
 '@/lib/assist/telegram-business-request.mjs':{telegramBusinessServiceTitle:()=>'',telegramServiceRequestUrl:()=>''},
 './profile-program-request.module.css':{default:{root:'root',trigger:'trigger',options:'options',brochure:'brochure'}}
}).default
test('personal hero exposes exact locale brochure beside yellow trigger and preserves expanded contact options',()=>{
 for(const [locale,asset,label] of [['ru','ru','Скачать PDF'],['en','en','Download PDF'],['es','en','PDF (EN)']]){
  const html=renderToStaticMarkup(React.createElement(Request,{locale,program:'goal',downloadPersonalGoal:true,open:true}))
  assert.ok(html.includes('href="'+egyptianGoalReportPdf(asset)+'"'))
  assert.ok(html.includes('hrefLang="'+asset+'"')||html.includes('hreflang="'+asset+'"'))
  assert.ok(html.includes(label))
  assert.ok(html.indexOf('data-program-request-trigger')<html.indexOf('data-personal-goal-report-pdf'))
  assert.ok(html.indexOf('data-personal-goal-report-pdf')<html.indexOf('data-program-contact-options'))
  assert.match(html,/Messenger/)
 }
})
test('no unrelated tradition or service receives the Egyptian brochure',()=>{
 for(const props of [{program:'business',downloadPersonalGoal:true},{program:'goal',downloadPersonalGoal:false},{program:'goal',downloadPersonalGoal:true,showTrigger:false,open:true}]){
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(Request,props)),/data-personal-goal-report-pdf/)
 }
 const goal=read('components/app/profile-goal-console.jsx')
 assert.match(goal,/downloadPersonalGoal=\{Boolean\(personalAbout\|\|\(compactLanding&&guided\?\.tradition==='egyptian'\)\)\}/)
})
test('business summary and details share the same current brochure link; embedded behavior unchanged',()=>{
 const dashboard=read('components/app/profile-space-dashboard.jsx')
 assert.match(dashboard,/businessStandalone && businessFormat==='basic' && <a href=\{businessReportPdf\(selected\)\} hrefLang=\{selected==='ru'\?'ru':'en'\} download data-business-details data-business-report-pdf/)
 assert.doesNotMatch(dashboard,/businessFormat==='basic' && !businessSummary && <a href=\{businessReportPdf/)
 const css=read('app/[locale]/business/page.module.css')
 assert.match(css,/\[data-business-view="summary"\] \[data-business-format-hero="basic"\] \[data-business-hero-actions\]\{grid-template-columns:minmax\(0,1.65fr\) minmax\(0,1fr\)/)
})
test('both layouts retain two-column buttons and full-width contact disclosure',()=>{
 const css=read('components/app/profile-program-request.module.css')
 assert.match(css,/data-personal-goal-pdf=true\]\{grid-template-columns:minmax\(0,1.65fr\) minmax\(0,1fr\)/)
 assert.match(css,/data-personal-goal-pdf=true\] \.options\{grid-column:1\/-1\}/)
})
test('all four approved assets are actual six-page A4 PDFs',()=>{
 for(const p of ['egyptian-goal-program/ru-a4-20261227.pdf','egyptian-goal-program/en-a4-20261227.pdf','business-program/ru-a4-20261215.pdf','business-program/en-a4-20261215.pdf']){
  const buf=readFileSync(new URL('../public/reports/'+p,import.meta.url));const pdf=buf.toString('latin1')
  assert.ok(pdf.startsWith('%PDF-'));assert.equal((pdf.match(/\/Type\s*\/Page\b/g)||[]).length,6);assert.ok(buf.length<600000)
 }
})

test('new header edition is shared by hero and Egyptian detail links, without replacing old URLs',()=>{
 assert.equal(egyptianGoalReportPdf('ru'),'/reports/egyptian-goal-program/ru-a4-20261227.pdf')
 assert.equal(egyptianGoalReportPdf('es'),egyptianGoalReportPdf('en'))
 assert.match(read('components/goal-landing-sections.jsx'),/href=\{egyptianGoalReportPdf\(lang\)\}/)
})
test('the channel-corrected decorative-header edition has the exact fixed RU and EN bytes',()=>{
 const hashes={ru:'7770492d266ef8ac143760cc6e6ab29ce8e53147d73a7c71c5871da9ff1864ee',en:'8687288a9e082ee8760ce6aa2df3132d27435df4d02e46d19c7cde3760579f91'}
 for(const [locale,hash] of Object.entries(hashes)){
  const bytes=readFileSync(new URL('../public'+egyptianGoalReportPdf(locale),import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash)
 }
})

test('previous approved PDF edition stays byte-for-byte immutable',()=>{
 const hashes={ru:'40adea1079a02127202761c5f1b63e6deebc995af20aacc3683da5e3ad83e34f',en:'10eec5ff54c3bced3869f632abee0c6273106e1da36877be8c4d4249edd35443'}
 for(const [locale,hash] of Object.entries(hashes)){
  const bytes=readFileSync(new URL('../public/reports/egyptian-goal-program/'+locale+'-a4-20261225.pdf',import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash)
 }
})
