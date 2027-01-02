import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalizeLaunchCoach} from '../lib/coach-course-launch.mjs'
import * as completion from '../lib/coaching/express-relax-completion.mjs'
import {expressRelaxCatalogIds} from '../lib/coaching/express-relax-catalog.mjs'
import {getCoachPersona,localCoachText} from '../lib/coaching/persona-registry.mjs'
const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')
const expr=page.match(/if\(program==='express-relax'\)return <ExpressRelaxCourse locale=\{locale\} coach=\{(.+)\}\/>/)[1]
const route=Function('query','normalizeLaunchCoach','return '+expr)
const rows=locale=>expressRelaxCatalogIds(locale).map(coachId=>({coachId,href:completion.expressRelaxSessionHref(locale,coachId),coachName:localCoachText(getCoachPersona(coachId).name,locale)}))
for(const locale of ['en','ru','es']){
 const get=q=>completion.expressRelaxLandingStart(locale,route(q,normalizeLaunchCoach),rows(locale))
 test(locale+' shared bare link keeps default',()=>assert.equal(get({}).coachId,'mira'))
 for(const coach of ['diana','unknown','', ['caesar','diana']])test(locale+' explicit unavailable '+JSON.stringify(coach)+' cannot switch to Mira',()=>assert.equal(get({coach}),null))
 for(const coach of ['mira','caesar','carmen','cleopatra','dion'])test(locale+' explicit '+coach+' keeps exact supported route or unavailable',()=>{const entry=get({coach});if(locale==='es'&&coach!=='mira')assert.equal(entry,null);else assert.equal(entry.coachId,coach)})
}
