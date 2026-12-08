import test from 'node:test'
import assert from 'node:assert/strict'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from '../lib/app/personality-assessment-v13.mjs'
import {v13LibraryHref,v13OwnedHistory,v13RetakeHref,v13SourceQuery} from '../lib/app/personality-v13-journey.mjs'
import {discoveryNavigation} from '../lib/app/self-discovery-themes.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {readFileSync} from 'node:fs'
const slot=slots.find(s=>s.definitionKey==='gad-7'),pin=slot.pins.find(p=>p.locale==='ru')
const entry={key:slot.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition:getDefinitionById(pin.id)}
test('available canonical test uses exact source, explicit language and return to original programme locale',()=>{
 const href=v13LibraryHref(slot,pin,'es',[entry]);assert.ok(href?.startsWith('/ru/app/tests?'))
 const query=new URL(href,'https://example.test').searchParams
 assert.equal(query.get('test'),'gad-7')
 assert.equal(discoveryNavigation(query,'ru').href,'/es/app/daybook/self-discovery?version=13')
 assert.equal(v13RetakeHref(pin.id,'ru',{ru:[entry]}),v13LibraryHref(slot,pin,'ru',[entry]))
 for(const changed of [{free:false},{selectable:false},{rightsStatus:'review_required'},{managedSafety:true},{explicitOptIn:true},{definition:{...entry.definition,contentHash:'wrong'}}])assert.equal(v13LibraryHref(slot,pin,'ru',[{...entry,...changed}]),null)
 assert.equal(v13LibraryHref({...slot,registryStatus:'candidate-existing'},pin,'ru',[entry]),null)
})
test('history never crosses account or source version or includes unverified results',()=>{
 const r={accountId:'owner',definitionKey:slot.definitionKey,definitionId:pin.id,definitionVersion:pin.version,instrumentLocale:pin.locale,contentHash:pin.contentHash,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion}
 const rows=[r,{...r,accountId:'other'},{...r,contentHash:'old'},{...r,instrumentLocale:'en'},{...r,rejected:true}]
 assert.deepEqual(v13OwnedHistory([slot],rows,'owner',x=>!x.rejected),[r])
 assert.deepEqual(v13OwnedHistory([slot],rows,null,()=>true),[])
})
test('return navigation is fixed and rejects duplicates and arbitrary locales',()=>{
 for(const locale of ['ru','en','es'])assert.equal(discoveryNavigation(new URLSearchParams(v13SourceQuery(locale)),'en').href,'/'+locale+'/app/daybook/self-discovery?version=13')
 for(const tail of ['&discoveryLocale=en','&discoveryVersion=13','&discoverySession=bad','&discoveryExercise=3'])assert.equal(discoveryNavigation(new URLSearchParams(v13SourceQuery('ru')+tail),'ru'),null)
 assert.equal(discoveryNavigation(new URLSearchParams('from=self-discovery&discoveryVersion=13&discoveryLocale=evil'),'ru'),null)
})
test('native first lesson, old course, V13 hub and private history remain separate',()=>{
 const landing=readFileSync(new URL('../components/self-discovery-course.jsx',import.meta.url),'utf8')
 const hub=readFileSync(new URL('../components/app/personality-assessment-v13-hub.jsx',import.meta.url),'utf8')
 assert.match(landing,/data-assessment-v13-first-start/)
 assert.match(landing,/data-assessment-v13-hub/)
 assert.match(hub,/state.phase==='ready'/)
 assert.match(hub,/v13OwnedHistory\(slots,state.results,state.id,verifiedHistoryResult\)/)
 assert.match(landing,/\/ru\/app\/daybook\/self-discovery\/wellbeing/)
 assert.doesNotMatch(hub,/\/ru\/app\/daybook\/self-discovery\/wellbeing/)
 assert.doesNotMatch(hub,/localStorage|sessionStorage|appFetch\('runs'/)
})

test('only the two pinned non-managed account-only additions can be opened by explicit course choice',()=>{
 for(const key of ['ipip-ipc-32','brief-maia-2']){
  const s=slots.find(s=>s.definitionKey===key),p=s.pins[0]
  const e={key,selectable:true,free:true,rightsStatus:'cleared',definition:getDefinitionById(p.id),explicitOptIn:true,guestEligible:false,starterEligible:false}
  assert.ok(v13LibraryHref(s,p,'ru',[e])?.startsWith('/en/app/tests?'))
  for(const change of [{guestEligible:true},{starterEligible:true},{managedSafety:true},{rightsStatus:'review_required'},{selectable:false}])assert.equal(v13LibraryHref(s,p,'ru',[{...e,...change}]),null)
 }
})

test('only exact account-only PHQ-9 pin may use canonical managed safety runner',()=>{
 const s=slots.find(x=>x.definitionKey==='phq-9'),p=s.pins[0]
 const e={key:s.definitionKey,selectable:true,free:true,rightsStatus:'cleared',managedSafety:true,guestEligible:false,definition:getDefinitionById(p.id)}
 assert.ok(v13LibraryHref(s,p,'ru',[e])?.startsWith('/en/app/tests?'))
 for(const patch of [{guestEligible:true},{selectable:false},{rightsStatus:'review_required'},{definition:{...e.definition,contentHash:'wrong'}}])assert.equal(v13LibraryHref(s,p,'ru',[{...e,...patch}]),null)
 assert.equal(v13LibraryHref({...s,slotId:'another'},p,'ru',[e]),null)
})
