import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as completion from '../lib/coaching/express-relax-completion.mjs'
import {expressRelaxCatalogIds} from '../lib/coaching/express-relax-catalog.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {getCoachPersona,localCoachText} from '../lib/coaching/persona-registry.mjs'
const rows=locale=>expressRelaxCatalogIds(locale).map(coachId=>Object.freeze({coachId,href:completion.expressRelaxSessionHref(locale,coachId),coachName:localCoachText(getCoachPersona(coachId).name,locale)}))
for(const locale of ['en','ru'])for(const coach of ['carmen','cleopatra','dion'])test(locale+' '+coach+' starts its own admitted standalone, not Mira',()=>{
 const catalogue=Object.freeze(rows(locale)),start=completion.expressRelaxLandingStart(locale,coach,catalogue)
 assert.equal(catalogue.length,8);assert.equal(catalogue.some(r=>r.coachId===coach),false)
 assert.equal(start.coachId,coach);assert.equal(start.standalone,true)
 assert.equal(start.coachName,localCoachText(getCoachPersona(coach).name,locale))
 assert.equal(start.href,completion.expressRelaxSessionHref(locale,coach))
 const u=new URL(start.href,'https://example.test');assert.equal(u.searchParams.get('coach'),coach);assert.equal(u.searchParams.get('expressRelax'),coach)
 const signed=completion.expressRelaxCompletion(coach,locale,FRESH_EXPRESS_SCENARIO_RELEASE)
 assert.equal(signed.standalone,true);assert.equal(signed.next,null);assert.equal(signed.total,null)
})
for(const locale of ['ru','en','es'])test(locale+' preserves catalogue order and exact existing CTA',()=>{
 const catalogue=Object.freeze(rows(locale))
 assert.equal(catalogue.length,locale==='es'?7:8)
 for(const row of catalogue)assert.equal(completion.expressRelaxLandingStart(locale,row.coachId,catalogue),row)
 assert.equal(completion.expressRelaxLandingStart(locale,undefined,catalogue),catalogue[0])
 for(const held of ['diana','not-a-coach'])assert.equal(completion.expressRelaxLandingStart(locale,held,catalogue),null)
})
test('Spanish standalone previews never grant a microphone or switch to Mira',()=>{
 for(const coach of ['carmen','cleopatra','dion','caesar'])assert.equal(completion.expressRelaxLandingStart('es',coach,rows('es')),null)
})
test('actual landing uses selected start, labels standalone separately and preserves document-link gate',()=>{
 const source=readFileSync(new URL('../components/express-relax-course.jsx',import.meta.url),'utf8')
 assert.match(source,/const start=expressRelaxLandingStart\(lang,coach,rows\)/)
 assert.match(source,/startHref=\{start\?\.href\}/)
 assert.match(source,/start\.standalone\?t\.startStandalone:t\.start/)
 assert.match(source,/unavailableLabel=\{!start\?t\.unavailable:null\}/)
 assert.match(source,/count=\{rows\.length\}/)
})
