import test from 'node:test'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {getCoachCompactProfile} from '../lib/coaching/coach-compact-profiles.mjs'

test('one concise localized profile for every admitted public coach',()=>{
  assert.deepEqual(PUBLIC_COACH_PERSONA_IDS,['mira','max','sofia','alex','merlin','harry','genie','caesar',...COACH_MODULE_REGISTRY.admittedIds])
  for(const locale of ['ru','en','es']){
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      const profile=getCoachCompactProfile(id,locale)
      assert.ok(profile,'profile '+id+' '+locale)
      for(const field of ['name','role','character','model','quote'])
        assert.ok(profile[field]?.length>2,field+' '+id+' '+locale)
      assert.equal(profile.tags.length,3)
      assert.ok(profile.tags.every(tag=>tag.length>1))
      assert.equal(profile.focus.length,3)
      assert.equal(profile.features.length,3)
      assert.ok(profile.steps.length>=5)
      assert.ok(profile.steps.length<=6)
      assert.ok(profile.availableMethods.includes(profile.methodId))
      assert.ok(profile.steps.every(step=>step.length>1))
    }
  }
  assert.equal(getCoachCompactProfile('unknown','ru'),null)
  assert.equal(getCoachCompactProfile('lea','ru'),null)
})
test('coaching model follows persona allowlist, never a forged method',()=>{
  for(const id of PUBLIC_COACH_PERSONA_IDS){
    const original=getCoachCompactProfile(id,'en')
    const alternate=original.availableMethods[1]
    assert.ok(alternate)
    assert.equal(getCoachCompactProfile(id,'ru',alternate).methodId,alternate)
    assert.equal(getCoachCompactProfile(id,'en','forged_method').methodId,original.methodId)
    assert.equal(getCoachCompactProfile(id,'ru','grow').methodId,
      original.availableMethods.includes('grow')?'grow':original.methodId)
  }
})
test('profile is available before session entry with user-invoked Back',()=>{
  const live=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const component=readFileSync(new URL('../components/my-coach-compact-profile.jsx',import.meta.url),'utf8')
  const css=readFileSync(new URL('../components/my-coach-compact-profile.module.css',import.meta.url),'utf8')
  assert.match(live,/data-my-coach-immersive-session/)
  assert.match(live,/MyCoachCompactProfile/)
  assert.match(live,/setCoachProfileOpen\(true\)/)
  assert.match(live,/setCoachProfileOpen\(false\)/)
  // The profile action is available only before accepted session entry.
  assert.match(live,/\{showCoachProfile&&<button[^>]*data-coach-profile-open/)
  assert.match(live,/\{showCoachProfile&&coachProfileOpen&&<MyCoachCompactProfile/)
  assert.match(live,/className=\{styles\.headerProfileControl\}/)
  const voiceHeaderStart=live.indexOf('<header className={styles.sessionTopbar}>')
  assert.ok(voiceHeaderStart>live.indexOf('data-written-chat-header'))
  const header=live.slice(voiceHeaderStart,live.indexOf('</header>',voiceHeaderStart))
  assert.ok(header.indexOf('headerProfileControl')<header.indexOf('data-coach-language-control'))
  assert.ok(header.indexOf('data-coach-language-control')<header.indexOf('className={styles.chooseCoach}'))
  assert.match(component,/dialog\.showModal\(\)/)
  assert.match(component,/onCancel=\{event=>/)
  assert.match(component,/data-coach-profile-screen/)
  assert.match(component,/onClick=\{onBack\}/)
  assert.match(css,/height:100dvh/)
  assert.match(css,/max-width:355px/)
  assert.match(css,/max-height:735px/)
})

test('approved profile has separate large cards, a clear lighthouse photo and no session rate',()=>{
  const component=readFileSync(new URL('../components/my-coach-compact-profile.jsx',import.meta.url),'utf8')
  const css=readFileSync(new URL('../components/my-coach-compact-profile.module.css',import.meta.url),'utf8')
  let i=-1
  for(const key of ['styles.characterCard','styles.archetypeCard','styles.styleCard','styles.workCard',
    'styles.modelCard','styles.focusCard','styles.featuresCard']){
    const j=component.indexOf(key,i+1)
    assert.ok(j>i,'separate large section '+key);i=j
  }
  assert.doesNotMatch(component,/data-coach-session-price|100 XP/)
  assert.match(component,/data-coach-style-passport=\{personaId\}/)
  assert.doesNotMatch(component,/styles\.quoteArt/)
  assert.match(css,/report-lighthouse-coast\.avif/)
  assert.match(css,/\.inlineProfile \.card h2/)
  assert.match(css,/\.inlineProfile \.card p/)
  assert.match(css,/\.page \.hero\{flex:0 0 auto;min-height:clamp\(310px/)
  assert.match(css,/\.inlineProfile \.quote/)
  assert.match(css,/@media\(max-width:355px\)/)
})

test('coach profile stays on greeting; selected courses show authored stages before voice',()=>{
  const live=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
  const greeting=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
  const compact=readFileSync(new URL('../components/my-coach-compact-profile.jsx',import.meta.url),'utf8')
  const css=readFileSync(new URL('../components/my-coach-live-dialogue.module.css',import.meta.url),'utf8')
  const profileCss=readFileSync(new URL('../components/my-coach-compact-profile.module.css',import.meta.url),'utf8')
  assert.match(live,/const sessionHasStarted=sessionClockStarted\|\|voiceState\.phase!=='idle'\|\|turns\.length>0/)
  assert.match(live,/const showCoachProfile=!greetingAccepted&&!sessionHasStarted/)
  assert.match(live,/data-coach-prestart-profile=\{showCoachProfile\?'true':'false'\}/)
  assert.match(greeting,/<MyCoachInlineProfile personaId=/)
  assert.doesNotMatch(live,/MyCoachInlineProfile/)
  assert.match(live,/\{!greetingAccepted&&!expressOpen&&!channelEntry&&!\(businessRunId&&resumeList\?\.owner===protocolOwnerRef\.current&&resumeList\?\.businessCompleted\)&&<MyCoachGreetingGate/)
  assert.match(live,/\{expressOpen&&<CoachExpressPanel key=\{personaId\+'-'\+conversationLang\}/)
  const lamps=live.indexOf('{(acquaintanceProgress||((greetingAccepted&&selectedCourseProtocol||sessionHasStarted)&&!courseUnavailable&&!gateConflict))&&<details className={styles.sessionProgress}')
  assert.ok(lamps>0,'authored course rail remains available in accepted dialogue')
  assert.match(live,/const stagePosition=acquaintanceProgress\?\.position\|\|approvedClarity\?\.position\|\|groupedSessionPosition\(openingPosition,detailPosition/)
  assert.match(live,/methodStagePosition\(stageIds,stageChecklistTitles,\s*Math\.max\(0,Math\.min\(stageIds\.length-1,visibleStageIndex\)\),progressValid,/)
  assert.match(live,/<SessionProgressRail/)
  assert.match(live,/stagePosition:detailPosition,\s*progressMode,stageGroups:stagePosition\.rows/)
  assert.match(live,/onSessionStart=\{\(\)=>\{\s*tarotLivePromptRef\.current=null\s*if\(reviewVoiceStart\)\{setResumePending\(false\);setPaused\(false\)\}\s*setLastSpeechReviewModel\(''\);setGeminiLiveConsent\(true\);setSessionClockStarted\(true\);setIntroComplete\(true\)\s*\}\}/)
  assert.match(compact,/export function MyCoachInlineProfile/)
  assert.match(compact,/function CoachProfileSections/)
  assert.equal((compact.match(/<CoachProfileSections profile=\{profile\} personaId=\{personaId\} t=\{t\}\/>/g)||[]).length,2)
  assert.match(compact,/data-coach-inline-profile=\{personaId\}/)
  assert.match(profileCss,/\.inlineProfile\{/)
  assert.match(css,/data-coach-prestart-profile='true'\][\s\S]*?overflow-y:auto/)
  assert.match(css,/data-coach-prestart-profile='true'\] \.voiceWorkspace\{[\s\S]*?overflow:visible/)
  for(const id of PUBLIC_COACH_PERSONA_IDS){
    for(const locale of ['ru','en','es'])assert.ok(getCoachCompactProfile(id,locale),'inline profile '+id+' '+locale)
  }
})


test('private call portrait retains name without profile description, protocol and chat remain',()=>{
 const live=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const hero=live.slice(live.indexOf('<div className={styles.sessionHeroCopy}>'),live.indexOf('<div className={styles.sessionAvatar}>'))
 assert.match(hero,/<h1>\{name\}<\/h1>/)
 assert.doesNotMatch(hero,/persona\?\.(role|approach|description)|coachStyleChip/)
 const protocol=live.search(/<details\b[^>]*\bdata-coach-progress-accordion\b/)
 const transcript=live.search(/<section\b[^>]*\bdata-coach-live-transcript\b/)
 assert.ok(protocol>=0&&transcript>protocol,'render the protocol before the transcript')
})
