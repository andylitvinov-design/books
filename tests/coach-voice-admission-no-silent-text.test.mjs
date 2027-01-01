import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {usableSmartStartPlayback} from '../lib/coaching/smart-start-playback-grant.mjs'
const base=new URL('../lib/coaching/',import.meta.url).href
const {smartStartCatalog}=await import(base+'smart-start-guide.mjs')
const {standardScenarioTopic,DREAMS_PROGRAM}=await import(base+'standard-scenario-public.mjs')
const {PUBLIC_COACH_PERSONA_IDS}=await import(base+'public-persona-ids.mjs')
const {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID}=await import(base+'new-year-dream-session.mjs')
const {TAROT_SESSION_ID}=await import(base+'coach-tarot-session-id.mjs')
const src=readFileSync(new URL('../lib/coaching/meditation-live-entry.mjs',import.meta.url),'utf8').replace(/^import .+$/gm,'').replace(/^export /gm,'')
const api=runInNewContext(src+'\n({standardVoicePracticeEntry,meditationLiveEntry,hasVoicePracticeEntry})',{TAROT_SESSION_ID,NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID,DREAMS_PROGRAM,standardScenarioTopic,PUBLIC_COACH_PERSONA_IDS,URLSearchParams})
const source=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
const body=source.slice(source.indexOf(' function navigateSmartStart('),source.indexOf('\n }',source.indexOf(' function navigateSmartStart('))+3)
const page=readFileSync(new URL('../app/[locale]/my-coach/programs/[program]/page.jsx',import.meta.url),'utf8')

for(const lang of ['ru','en']) for(const coach of ['mira','merlin','caesar']) {
 test(lang+' '+coach+' registers both routed voice entries, not audio recordings',()=>{
  for(const [alias,id] of [[NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID],['tarot-session',TAROT_SESSION_ID]]) {
    const value=api.standardVoicePracticeEntry(alias,lang,coach)
    assert.equal(value.target,id)
    assert.equal(value.href,'/'+lang+'/coaching/sessions?coach='+coach+'&goalCourse='+id)
    assert.equal(api.standardVoicePracticeEntry(id,lang,coach).href,value.href)
  }
 })
 test(lang+' '+coach+' Smart Start moves both exact selections to the trusted admission page',()=>{
  const {choices}=smartStartCatalog(lang,coach,null,{nativeOwner:true});
  for(const id of [NEW_YEAR_DREAM_LIVE_ID,TAROT_SESSION_ID,...DREAMS_PROGRAM.sessions.map(session=>session.id)]) {
    const choice=choices.find(row=>row.sessionId===id)
    assert.ok(choice,'existing catalog '+id)
    const effects=[];const scope={key:'s'}
    const context={lang,personaId:coach,resumeBusy:false,smartStartAllowed:true,smartStartScope:scope,smartStartKey:'s',smartStartVisit:{current:scope},entryPending:false,entryRecoveryVisible:false,gate:{busy:false},chosen:{current:false},switching:{current:false},relaxBusy:false,accountSaving:true,accountId:'fixture',resumeLookupReady:true,resumeError:false,
     smartStartChoices:[choice],standardVoicePracticeEntry:api.standardVoicePracticeEntry,usableSmartStartPlayback,
     dismissSmartStart:()=>effects.push('closed'),router:{push:href=>effects.push(href)},onStart:()=>assert.fail('do not create a text-only session')}
    const f=runInNewContext(body+'\nnavigateSmartStart',context)
    assert.equal(f(choice.id,id,false),false)
    assert.equal(f(choice.id,id,true,true),false)
    assert.equal(f(choice.id,id,true),true)
    assert.deepEqual(effects,['closed',api.standardVoicePracticeEntry(id,lang,coach).href])
    effects.length=0
    context.smartStartChoices=[{...choice,href:'https://outside.example'}]
    assert.equal(f(choice.id,id,true),false);assert.deepEqual(effects,[])
  }
 })
}
test('unsupported locale, fabricated module, and unknown coach do not claim voice',()=>{
 assert.equal(api.standardVoicePracticeEntry('tarot-session','es','mira').href,null)
 assert.equal(api.standardVoicePracticeEntry('tarot-session','ru','not-real'),null)
 assert.equal(api.standardVoicePracticeEntry('module_tarot_session_v999','en','mira'),null)
 assert.match(page,/standardScenarioTopic\(program\)\|\|hasVoicePracticeEntry\(program\)/)
 assert.match(page,/query\?\.view!=='archive'/)
})
test('the portrait only starts disclosed Smart Start voice on an admitted trusted tap',()=>{
 assert.doesNotMatch(source,/smartStartVoice\.current/)
 const open=source.slice(source.indexOf(' function openSmartStart('),source.indexOf(' function dismissSmartStart('))
 assert.match(open,/if\(trusted!==true\|\|!smartStartAllowed/)
 assert.match(open,/if\(smartStartVoiceAllowed&&standardVoiceNoticeVisible\(document.getElementById\('hh-profile-smart-start-voice'\)\)\)\{\s*flushSync\(\(\)=>setSmartStartScope\(visit\)\)\s*smartStartRef\.current\?\.start\(true\)\s*\}else setSmartStartScope\(visit\)/)
 assert.equal(open.match(/\.start\(/g)?.length,1)
 assert.doesNotMatch(open,/standardVoiceTap|liveConsent/)
})
test('Basic Interview keeps voice and storage consent, and written entry is explicit',()=>{
 const s=readFileSync(new URL('../components/express-analysis-voice-panel.jsx',import.meta.url),'utf8')
 assert.match(s,/!ready\|\|!voice\|\|!voiceConsent\|\|!storageConsent/)
 assert.match(s,/data-express-analysis-recheck-voice/)
 assert.match(s,/<details data-express-analysis-written-alternative>/)
 assert.match(s,/onClick=\{onTextFallback\}/)
})

test('every admitted coach keeps each published standard voice route through Smart Start without a text hop',()=>{
 const coaches=PUBLIC_COACH_PERSONA_IDS
 assert.ok(['dion','carmen','cleopatra'].every(id=>coaches.includes(id)))
 const ids=[NEW_YEAR_DREAM_LIVE_ID,TAROT_SESSION_ID,...DREAMS_PROGRAM.sessions.map(session=>session.id)]
 for(const lang of ['ru','en'])for(const coach of coaches)for(const id of ids){
  const href='/'+lang+'/coaching/sessions?coach='+coach+'&goalCourse='+id
  const value=api.standardVoicePracticeEntry(id,lang,coach)
  assert.equal(value?.href,href,lang+' '+coach+' '+id)
  const scope={key:'fixture-scope'},effects=[]
  const context={lang,personaId:coach,resumeBusy:false,smartStartAllowed:true,smartStartScope:scope,smartStartKey:scope.key,smartStartVisit:{current:scope},entryPending:false,entryRecoveryVisible:false,gate:{busy:false},chosen:{current:false},switching:{current:false},relaxBusy:false,accountSaving:true,accountId:'fixture',resumeLookupReady:true,resumeError:false,
   smartStartChoices:[{id,sessionId:id,href,credits:0}],standardVoicePracticeEntry:api.standardVoicePracticeEntry,usableSmartStartPlayback,
   dismissSmartStart:()=>effects.push('closed'),router:{push:href=>effects.push(href)},onStart:()=>assert.fail('Voice-first handoff must not open a text session')}
  const launch=runInNewContext(body+'\nnavigateSmartStart',context)
  assert.equal(launch(id,id,false),false)
  assert.equal(launch(id,id,true),true)
  assert.deepEqual(effects,['closed',href])
 }
})
