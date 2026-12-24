import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {expressRelaxSessionHref} from '../lib/coaching/express-relax-completion.mjs'
import {PUBLIC_COACH_PERSONA_IDS,coachSessionHref} from '../lib/coaching/persona-registry-public.mjs'
import {coachChannelHref,coachChannelEntry} from '../lib/coaching/goal-entry-link.mjs'
import {coachOpeningQuestion,coachOpeningProgress} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachWrittenChatScenario,coachWrittenChatInstruction,coachWrittenChatSuggestions} from '../lib/coaching/coach-written-chat-scenarios.mjs'
const locs=['ru','en','es']
test('every admitted persona has its own localized welcome and immutable professional direction',()=>{
 for(const lang of locs){
  const seen=new Set()
  for(const personaId of PUBLIC_COACH_PERSONA_IDS){
   const s=coachWrittenChatScenario(personaId,lang)
   assert.equal(s.personaId,personaId)
   assert.ok(s.welcome.endsWith(coachOpeningQuestion(personaId,'invitation',lang)))
   assert.ok(s.disclosure&&s.direction&&s.program&&s.programTitle)
   assert.equal(seen.has(s.welcome),false);seen.add(s.welcome)
   assert.match(coachWrittenChatInstruction(personaId,lang,'introductory'),/Director/)
   assert.equal(coachWrittenChatInstruction(personaId,lang,'clarity_day_1'),'')
  }
 }
 assert.equal(coachWrittenChatScenario('not-admitted','ru'),null)
 for(const id of ['carmen','cleopatra','dion','lea','noah','iris','ray'])if(!PUBLIC_COACH_PERSONA_IDS.includes(id))assert.equal(coachWrittenChatScenario(id,'ru'),null)
})
test('opening suggestions follow actual gate and do not manufacture progress',()=>{
 for(const locale of locs)for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const opening=coachOpeningProgress({personaId,locale,turns:[]})
  const args={personaId,locale,opening}
  const choices=coachWrittenChatSuggestions(args)
  assert.deepEqual(choices.map(x=>x.id),['start','decline'])
  assert.equal(coachOpeningProgress({personaId,locale,turns:[]}).checkmarks.invitation,false)
  assert.equal(coachOpeningProgress({personaId,locale,turns:[choices[0].text]}).checkmarks.invitation,true)
  for(const current of ['name','continuity','focus','feelings','confirmation']){
   const rows=coachWrittenChatSuggestions({...args,opening:{current,completed:false}})
   assert.ok(rows.length>0&&rows.length<=3)
   assert.ok(rows.every(row=>typeof row.text==='string'&&row.text.length<=160))
  }
 }
})
test('suggestions vary by stage and are suppressed in unsafe/pending/declined cases',()=>{
 const base={personaId:'merlin',locale:'ru',opening:{completed:true,current:'complete'},stageIndex:0}
 assert.notDeepEqual(coachWrittenChatSuggestions(base),coachWrittenChatSuggestions({...base,stageIndex:3}))
 assert.notDeepEqual(coachWrittenChatSuggestions(base),coachWrittenChatSuggestions({...base,personaId:'genie'}))
 for(const extra of [{blocked:true},{opening:{declined:true}},{opening:{pendingNameCorrection:true}},{lastTurn:{unanswered:true}},{lastTurn:{interrupted:true}},{lastTurn:{mode:'safety'}},{lastTurn:{mode:'boundary'}}])assert.deepEqual(coachWrittenChatSuggestions({...base,...extra}),[])
})
test('real channel entry and optional UI preserve send, recovery and purchase boundaries',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const host=read('components/my-coach-live-dialogue.jsx'),css=read('components/my-coach-live-dialogue.module.css'),ui=read('components/my-coach-written-chat-assist.jsx'),prompt=read('lib/coaching/conversational-persona.mjs')
 assert.match(host,/writtenChatEntry&&!exactChannelDraftId&&<CoachWrittenChatWelcome/)
 assert.match(host,/writtenChatEntry&&!restoredDraft&&!exactChannelDraftId/)
 assert.match(host,/onSend=\{queueWrittenSend\}/)
 const queue=host.slice(host.indexOf('function queueWrittenSend('),host.indexOf('async function send(event)'))
 assert.match(queue,/!message\|\|!owner\|\|!protocolOwnerReady/)
 assert.match(queue,/writtenChatSendDecision\(queued,\{scope,draft,ready:writtenChannelReady/)
 assert.match(queue,/if\(decision==='consent'\)\{[\s\S]*?return\s+\}\s+writtenSendRef\.current=null\s+void sendMessage\(queued\.message\)/)
 assert.match(ui,/onClick=\{\(\)=>onSend\(item.text\)\}/)
 assert.doesNotMatch(ui,/fetch\(|sendMessage\(|localStorage|sessionStorage|charge\(/)
 assert.match(ui,/onClick=\{onNavigate\}/)
 assert.match(css,/data-coach-greeting-stage="introduction"\] > \[data-coach-open-written-chat\]/)
 assert.match(css,/\.root\[data-my-coach-immersive-session\]:has\(> \[data-my-coach-greeting-gate\] \[data-coach-native-entry-panel\] \[data-native-hero-back\]\) > \[data-coach-open-written-chat\]\{\s*display:none!important;/)
 assert.match(css,/data-coach-greeting-stage="introduction"\] > \[data-coach-channel-entry\]/)
 assert.match(prompt,/geminiText\?\[coachWrittenChatInstruction\(persona.personaId,input.locale,input.courseSessionId\)\]/)
})

test('profile chat uses a document link to the same coach, independent of the selected course',()=>{
 const host=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const shortcut=host.split('\n').find(line=>line.includes('data-coach-open-written-chat aria-label='))
 assert.ok(shortcut)
 assert.ok(shortcut.includes("<a className={styles.chooseCoach} href={channelHref('written-chat')}"))
 assert.ok(shortcut.includes('</a>'))
 assert.doesNotMatch(shortcut,/onClick=|prefetch=|<Link|intake|quickHref/)
 for(const locale of locs)for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const url=new URL(coachChannelHref(coachSessionHref(locale,personaId),'written-chat'),'https://holistichouse.vercel.app')
  assert.equal(url.pathname,'/'+locale+'/coaching/sessions')
  assert.equal(url.searchParams.get('coach'),personaId)
  assert.deepEqual(coachChannelEntry(Object.fromEntries(url.searchParams)),{kind:'written-chat',draftId:null})
  for(const key of ['express','goalCourse','clarityDay','courseRunId','greetingProgram','greetingTopic','chatDraft'])assert.equal(url.searchParams.has(key),false)
 }
})

test('written chat has an editable entry composer and a single real active composer with suggestions above',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const host=read('components/my-coach-live-dialogue.jsx'),css=read('components/my-coach-live-dialogue.module.css'),assist=read('components/my-coach-written-chat-assist.jsx'),telegram=read('components/coach-chat-telegram.jsx')
 assert.match(host,/resumeList\.items\.length===1\?\(writtenChatEntry\?null:<button/)
 assert.match(host,/data-coach-chat-footer="entry"[\s\S]*?<MyCoachWrittenChatAssist[\s\S]*?data-coach-entry-composer[^\n]*queueWrittenSend\(draft\)[\s\S]*?data-coach-entry-message[^\n]*value=\{draft\}/)
 assert.match(host,/if\(exactChannelDraftId\)\{\s*if\(!resumeError&&resumeList\?\.owner===owner&&resumeList\.items\.length===1\)void restorePrivateDraft\(resumeList\.items\[0\]\)/)
 assert.match(host,/setDraft\(previous=>writtenChatEntry&&ordinaryVoice&&item\.id===exactChannelDraftId/)
 assert.match(host,/data-coach-chat-footer="active"[\s\S]*?<MyCoachWrittenChatAssist[\s\S]*?\{messageComposer\}/)
 assert.match(host,/data-coach-chat-active-composer=\{writtenChatEntry\?'true':undefined\}/)
 assert.match(host,/if\(writtenChatEntry\)\{\s*if\(!writtenChannelReady\)/)
 assert.match(assist,/aria-expanded=\{enabled\}/)
 assert.match(telegram,/Continue chat in Telegram/)
 assert.match(css,/writtenChatFooter\{[^}]*position:sticky;bottom:0/)
})

test('written chat uses the canonical relax suggestion and no duplicate portrait or global header',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const host=read('components/my-coach-live-dialogue.jsx'),ui=read('components/my-coach-written-chat-assist.jsx'),css=read('components/my-coach-written-chat-assist.module.css'),history=read('components/app/coach-chat-history.jsx')
 for(const locale of locs)for(const coach of PUBLIC_COACH_PERSONA_IDS){
  const href=expressRelaxSessionHref(locale,coach)
  if(href)assert.equal(href,coachSessionHref(locale,coach)+'&expressRelax='+encodeURIComponent(coach))
 }
 assert.equal(expressRelaxSessionHref('ru','not-admitted'),null)
 assert.match(ui,/const relaxHref=!blocked&&!disabled\?expressRelaxSessionHref\(scenario.locale,personaId\):null/)
 assert.match(ui,/data-coach-chat-relax-suggestion/)
 assert.equal(ui.match(/data-coach-chat-relax-suggestion/g)?.length,1)
 assert.match(ui,/href=\{relaxHref\} onClick=\{onNavigate\} prefetch=\{false\}/)
 assert.match(host,/writtenChatEntry\?<header[\s\S]*?data-written-chat-header[\s\S]*?<CoachChatPortrait/)
 assert.match(host,/!writtenChatEntry&&<section className=\{styles.sessionHero\}/)
 assert.match(host,/embeddedHeader onNavigate=\{navigateBackToCoaches\}/)
 assert.match(history,/!compact&&!embeddedHeader/)
 assert.match(history,/archives.length>0&&\(embeddedHeader\|\|compact\|\|archives.length>1\)/)
 assert.match(css,/relaxSuggestion::after/)
 assert.match(css,/relaxSuggestion\{[^}]*min-height:44px/)
})
test('actual written navigation refuses discard when the user cancels and retains existing voice navigation',async()=>{
 const host=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const part=host.slice(host.indexOf('async function navigateBackToCoaches('),host.indexOf('  async function leaveCoachSession('))
 const calls=[]
 const context={writtenChatEntry:true,draft:'unsent',lang:'ru',headerBackPendingRef:{current:false},profileV3BusyRef:{current:false},courseGateBusyRef:{current:false},window:{confirm:()=>false},leaveCoachSession:href=>calls.push(href)}
 const navigate=runInNewContext(part+'\nnavigateBackToCoaches',context)
 const event=()=>({button:0,preventDefault(){this.defaultPrevented=true},currentTarget:{href:'https://example.invalid/relax'}})
 let e=event();await navigate(e);assert.equal(e.defaultPrevented,true);assert.deepEqual(calls,[])
 context.window.confirm=()=>true;await navigate(event());assert.deepEqual(calls,['https://example.invalid/relax'])
 context.writtenChatEntry=false;context.window.confirm=()=>assert.fail('voice must not ask the written draft question');await navigate(event());assert.equal(calls.length,2)
 e={...event(),ctrlKey:true};await navigate(e);assert.equal(e.defaultPrevented,undefined);assert.equal(calls.length,2)
})
