import {variedRestCourseCard} from '../lib/coaching/express-relax-varied-practices.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {expressRelaxCompletion,expressRelaxSessionHref,expressRelaxExercisesHref,expressRelaxCompletionTarget,expressRelaxRussianCoachName,validCoachRating} from '../lib/coaching/express-relax-completion.mjs'
import {EXPRESS_RELAX_LESSONS} from '../lib/coaching/express-relax.mjs'
import {nativeRehearsalProtocolSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeReviewedAutosave} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
test('ordered session links, final session, exact coach and locale',()=>{
 for(const [i,lesson] of EXPRESS_RELAX_LESSONS.entries()){
  const value=expressRelaxCompletion(lesson.coachId)
  assert.equal(value.position,i+1);assert.equal(value.total,7);assert.equal(value.next,EXPRESS_RELAX_LESSONS[i+1]||null)
  for(const locale of ['en','ru','es']){
   const url=new URL(expressRelaxSessionHref(locale,lesson.coachId),'https://example.test')
   assert.equal(url.searchParams.get('coach'),lesson.coachId);assert.equal(url.searchParams.get('expressRelax'),lesson.coachId)
   assert.equal(expressRelaxExercisesHref(locale,lesson.coachId),'/'+locale+'/app/daybook/practice/'+lesson.coachId)
  }
 }
 assert.equal(expressRelaxCompletion('caesar'),null);assert.equal(expressRelaxSessionHref('bad','mira'),null)
 for(const v of [0,6,1.5,'5',null,undefined])assert.equal(validCoachRating(v),false)
 for(const v of [1,2,3,4,5])assert.equal(validCoachRating(v),true)
})
test('explicit stars use same revisioned journal without inventing tension or review',async()=>{
 const spec=nativeRehearsalProtocolSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'harry'})
 const id='00000000-0000-4000-8000-000000000001',writes=[]
 const snapshot={id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,coachId:spec.coachId,rows:[]}
 const controller=createNativeReviewedAutosave({sessionId:id,accountId:'owner',spec,timezone:'UTC',localDay:'2026-12-03',save:async draft=>{writes.push(draft);return {id,revision:draft.revision+1}}})
 assert.equal(controller.setCoachRating({...snapshot,coachId:'mira'},5),false)
 assert.equal(controller.setCoachRating(snapshot,0),false)
 assert.equal(controller.setCoachRating(snapshot,4),true);assert.equal(await controller.flush(),true)
 assert.equal(controller.status().savedCoachRating,4);assert.ok(writes[0].tags.includes('coach-rating-4'));assert.ok(!writes[0].tags.includes('express-relax-reviewed'));assert.ok(!writes[0].tags.includes('relax-tension-v1'))
 assert.equal(controller.setCoachRating(snapshot,2),true);await controller.flush();assert.equal(writes[1].revision,1);assert.ok(writes[1].tags.includes('coach-rating-2'));assert.ok(!writes[1].tags.includes('coach-rating-4'))
 controller.close();assert.equal(controller.setCoachRating(snapshot,5),false)
})

import {expressSessionPractice,initialExpressPractice,moveExpressPractice} from '../lib/coaching/express-relax-practice.mjs'
import {expressIndependentModule} from '../lib/coaching/express-relax-independent-practices.mjs'
test('one self-guided session URL contains every authored step, localized and ordered',()=>{
 const links=new Set()
 for(const locale of ['en','ru','es'])for(const [i,lesson] of EXPRESS_RELAX_LESSONS.entries()){
  const practice=expressSessionPractice(locale,lesson.coachId)
  assert.equal(practice.number,i+1)
  assert.equal(practice.totalSessions,7)
  assert.equal(practice.id,lesson.id)
  assert.equal(practice.coachId,lesson.coachId)
  assert.deepEqual(practice.slides.map(s=>s.instruction),expressIndependentModule(lesson.coachId,locale).exercises.map(exercise=>exercise.instruction))
  assert.equal(practice.slides.length,3)
  assert.equal(new Set(practice.slides.map(s=>s.id)).size,practice.slides.length)
  assert.ok(practice.title&&practice.description)
  assert.equal(practice.returnHref,'/'+locale+'/app/daybook?program=express-relax#exercise-'+lesson.coachId)
  links.add(expressRelaxExercisesHref(locale,lesson.coachId))
 }
 assert.equal(links.size,21)
 for(const bad of ['caesar','mira/harry','Mira',null,undefined])assert.equal(expressSessionPractice('en',bad),null)
 assert.equal(expressSessionPractice('bad','mira'),null)
})
test('practice player advances only on deliberate clicks, supports back, stop and restart',()=>{
 let state=initialExpressPractice()
 assert.deepEqual(moveExpressPractice(state,'previous',3),state)
 state=moveExpressPractice(state,'next',3)
 assert.deepEqual(state,{index:1,phase:'active'})
 state=moveExpressPractice(state,'previous',3)
 assert.deepEqual(state,initialExpressPractice())
 state=moveExpressPractice(state,'stop',3)
 assert.equal(state.phase,'stopped')
 assert.equal(moveExpressPractice(state,'next',3),state)
 state=moveExpressPractice(state,'restart',3)
 for(let n=0;n<2;n++){state=moveExpressPractice(state,'next',3);assert.equal(state.phase,'active')}
 state=moveExpressPractice(state,'next',3)
 assert.deepEqual(state,{index:2,phase:'finished'})
 assert.equal(moveExpressPractice(state,'next',3),state)
 assert.deepEqual(moveExpressPractice(state,'restart',3),initialExpressPractice())
})

test('continuation has the next canonical coach, a real portrait, and a final results link in every locale',()=>{
 for(const locale of ['ru','en','es'])for(const [i,lesson] of EXPRESS_RELAX_LESSONS.entries()){
  const target=expressRelaxCompletionTarget(locale,lesson.coachId),next=EXPRESS_RELAX_LESSONS[i+1]
  if(!next){assert.deepEqual(target,{kind:'results',href:'/'+locale+'/app/daybook?program=express-relax'});continue}
  assert.equal(target.kind,'next')
  assert.equal(target.coachId,next.coachId);assert.equal(target.position,i+2);assert.equal(target.total,7)
  assert.equal(target.minutes,next.durationSeconds/60);assert.equal(target.title,variedRestCourseCard(next.coachId,locale).title);assert.equal(target.description,variedRestCourseCard(next.coachId,locale).description);assert.ok(target.name)
  assert.equal(target.href,expressRelaxSessionHref(locale,next.coachId))
  assert.ok(existsSync(new URL('../public'+target.portrait,import.meta.url)),target.portrait)
  if(next.coachId==='genie')assert.ok(target.portrait.endsWith('/genie-calm-loop-poster.webp'))
 }
 assert.equal(expressRelaxCompletionTarget('bad','mira'),null)
 assert.equal(expressRelaxCompletionTarget('ru','caesar'),null)
})
test('next lesson stays inside feedback and is reused only on terminal Express private results',()=>{
 const ui=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 const privateLive=readFileSync(new URL('../components/anti-stress-mini-live.jsx',import.meta.url),'utf8')
 const result=readFileSync(new URL('../components/anti-stress-result.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('href:busy?undefined:target.href'))
 const feedback=ui.slice(ui.indexOf('export default function ExpressRelaxCompletion'))
 assert.ok(feedback.indexOf('className={styles.rating}')>=0)
 assert.ok(feedback.indexOf('<ExpressRelaxNextLesson coachId={current.coachId}')>feedback.indexOf('className={styles.rating}'))
 assert.ok(feedback.includes('compact&&!attuned?<>{continuation}'))
 assert.ok(feedback.includes('releaseId={spec.releaseId}'))
 assert.ok(feedback.includes('(!compact||attuned)&&continuation'))
 assert.ok(feedback.indexOf('(!compact||attuned)&&continuation')>feedback.indexOf('className={styles.rating}'))
 assert.ok(privateLive.includes("completionCoachId={terminal&&searchParams?.get('expressRelax')===personaId?personaId:undefined}"))
 assert.ok(result.includes("busy={status==='busy'||status==='error'}"))
})

test('native handoff keeps course position, next portrait, named continuation and real save-gated switch',()=>{
 const ui=readFileSync(new URL('../components/express-relax-completion.jsx',import.meta.url),'utf8')
 const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')
 const compact=ui.slice(ui.indexOf(' if(compact){'),ui.indexOf(" if(target.kind==='results')return onContinue?"))
 assert.ok(compact.includes('model.position')&&compact.includes('model.total'))
 assert.ok(compact.includes('target.position')&&compact.includes('target.total'))
 assert.equal((compact.match(/src=\{target\.portrait\}/g)||[]).length,2)
 assert.ok(compact.includes('h.continue(')&&compact.includes('disabled={busy}'))
 assert.ok(compact.includes('data-express-relax-results-link'))
 assert.ok(modal.includes('expressModal?<><button')&&modal.includes("onClick={()=>onChoice('switch')} data-native-end-switch"))
 assert.ok(modal.includes('!expressModal&&<><div className={styles.art}'))
 assert.ok(modal.includes('expressModal=!canContinue&&Boolean(nextLessonCoachId)'))
})

test('Russian continuation uses the current full Samir identity in the instrumental case',()=>{
 const expected={max:'Максом',harry:'Гарри',genie:'Джинном Самиром',alex:'Алексом',sofia:'Софией',merlin:'Мерлином'}
 for(const lesson of EXPRESS_RELAX_LESSONS){
  const target=expressRelaxCompletionTarget('ru',lesson.coachId)
  if(target.kind==='next')assert.equal(expressRelaxRussianCoachName(target.coachId,target.name),expected[target.coachId])
 }
 assert.equal(expressRelaxRussianCoachName('mira','Мира'),'Мирой')
 assert.equal(expressRelaxRussianCoachName('genie','Джинн'),'Джинном')
 assert.equal(expressRelaxRussianCoachName('genie','Джин'),'Джином')
 assert.equal(expressRelaxRussianCoachName('genie','Самир'),'Самир')
 assert.equal(expressRelaxRussianCoachName('unknown','Другой'),'Другой')
})
test('short narrow handoff keeps the compact geometry scoped to this card',()=>{
 const css=readFileSync(new URL('../components/express-relax-completion.module.css',import.meta.url),'utf8')
 assert.ok(css.includes('@media(max-width:340px) and (max-height:650px){.handoff{gap:8px}.handoffHero[data-has-next=true]{min-height:230px}.handoffText{gap:5px;padding-top:10px;padding-bottom:10px}}'))
})

test('standard native end actions match approved labels in every locale, with red exit and existing handlers',()=>{
 const modal=readFileSync(new URL('../components/my-coach-early-exit.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-early-exit.module.css',import.meta.url),'utf8')
 const words=modal.slice(modal.indexOf('const nativeFinalActions='),modal.indexOf('const nativePauseCopy='))
 for(const label of ['Continue with another coach','Check my practical exercise','Close chat, go to homepage','Продолжить с другим коучем','Посмотреть моё практическое упражнение','Закрыть чат и перейти на главную','Continuar con otro coach','Consultar mi ejercicio práctico','Cerrar el chat e ir al inicio'])assert.ok(words.includes(label),label)
 for(const [action,selector] of [['switch','switch'],['daybook','daybook'],['exit','home']]){
  const line=modal.split('\n').find(line=>line.includes('data-native-end-'+selector+' aria-label={finalActions.'+action+'}'))
  assert.ok(line,action)
  assert.ok(line.includes("onClick={()=>onChoice('"+action+"')}")&&line.includes('disabled={saving}')&&line.includes('{finalActions.'+action+'}'))
  if(action==='exit')assert.ok(line.includes('className={styles.closeChat}'))
 }
 assert.ok(css.includes('.closeChat{')&&css.includes('color:#fff;background:linear-gradient(160deg,#d7192b,#b51020)'))
 assert.ok(css.includes('[data-coach-native-end-actions][data-completion=true]:not([data-express-relax-modal])'))
 assert.ok(modal.includes("onClick={()=>onChoice('switch')} data-native-end-switch><UsersRound size={23}/>{d.switch}"))
 assert.ok(modal.includes("onClick={()=>onChoice('exit')} data-native-end-home aria-label={d.exit}><LogOut size={21}/>{short.exit}"))
})

import {expressPracticeItems} from '../lib/coaching/express-relax-independent-practices.mjs'
import {expressRelaxPracticeCourseHref} from '../lib/coaching/express-relax-completion.mjs'
import {progressEvent,expressPracticeProgressLabel} from '../lib/app/personal-progress-events.mjs'
test('coach timeline has 28 individually addressable practices; history remains separate',()=>{
 for(const locale of ['ru','en','es']){
  const ids=new Set()
  for(const lesson of EXPRESS_RELAX_LESSONS){
   const coach=lesson.coachId,items=expressPracticeItems(coach,locale)
   assert.equal(items.length,4)
   for(let n=1;n<=4;n++){
    const item=items[n-1],model=expressSessionPractice(locale,coach,n),url=new URL(expressRelaxPracticeCourseHref(locale,coach,n),'https://example.test')
    assert.equal(model.slides.length,1);assert.equal(model.practiceId,item.id);assert.equal(url.searchParams.get('coachId'),coach);assert.equal(url.searchParams.get('start'),'practice-'+n);assert.ok(item.instruction&&item.title);ids.add(item.id)
    const data={type:'practice',coachId:coach,practiceEdition:item.edition,practiceId:item.id,minutes:null,usefulness:null}
    assert.equal(progressEvent(data).practiceId,item.id);assert.equal(expressPracticeProgressLabel(data,locale),item.title);assert.equal(progressEvent({...data,practiceId:'other'}),null)
    if(n===4||locale==='es')assert.equal(item.recorded,false)
   }
   assert.equal(expressSessionPractice(locale,coach).slides.length,3);assert.equal(expressSessionPractice(locale,coach,5),null)
   assert.equal(expressRelaxPracticeCourseHref(locale,coach,5),null)
  }
  assert.equal(ids.size,28)
 }
 assert.equal(expressRelaxPracticeCourseHref('ru','caesar',1),null)
 assert.equal(expressRelaxPracticeCourseHref('xx','mira',1),null)
})
test('express practice handoff bypasses generic goal Daybook without granting session credit',()=>{
 const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const hub=readFileSync(new URL('../components/app/express-relax-daybook.jsx',import.meta.url),'utf8')
 assert.ok(native.includes("spec?.protocolCourseId==='express-relax'&&spec.coachId===personaId?expressRelaxPracticeCourseHref"))
 assert.ok(native.includes("action==='exercises'?expressPracticeHref"));assert.ok(hub.includes('data-express-practice-node'));assert.ok(hub.includes('data-express-practice-start'));assert.ok(hub.includes('practiceNumber={number}'))
})

import {FRESH_EXPRESS_SCENARIO_RELEASE as fresh} from '../lib/coaching/express-scenario-releases.mjs'
import {guidedImmersionPractice} from '../lib/coaching/express-relax-guided-immersion.mjs'

test('the current guided course follows the same coach from landing to the final handoff, independently of archived lessons',()=>{
 const order=[...EXPRESS_RELAX_LESSONS.map(lesson=>lesson.coachId),'caesar']
 for(const locale of ['ru','en'])for(const [i,coachId] of order.entries()){
  const model=expressRelaxCompletion(coachId,locale,fresh)
  assert.equal(model.position,i+1)
  assert.equal(model.total,8)
  assert.equal(model.current.title[locale],guidedImmersionPractice(coachId,locale).title)
  assert.equal(model.current.durationSeconds,480)
  const target=expressRelaxCompletionTarget(locale,coachId,fresh)
  if(coachId==='caesar'){
   assert.equal(model.current.id,'express_relax_caesar')
   assert.equal(model.next,null)
   assert.deepEqual(target,{kind:'results',href:'/'+locale+'/app/daybook?program=express-relax'})
   assert.equal(expressRelaxExercisesHref(locale,coachId),null)
   continue
  }
  const next=order[i+1]
  assert.equal(target.coachId,next)
  assert.equal(target.href,expressRelaxSessionHref(locale,next))
  assert.equal(target.position,i+2)
  assert.equal(target.total,8)
  assert.equal(target.title,guidedImmersionPractice(next,locale).title)
  assert.equal(target.minutes,8)
  if(next==='caesar')assert.ok(target.portrait.endsWith('/caesar-emblem.svg'))
 }
 assert.equal(expressRelaxRussianCoachName('caesar','Цезарь'),'Цезарем')
 assert.equal(expressRelaxSessionHref('es','caesar'),null)
 assert.equal(expressRelaxCompletionTarget('es','caesar',fresh),null)
 assert.equal(expressRelaxCompletionTarget('ru','merlin').kind,'results')
 assert.equal(expressRelaxCompletionTarget('ru','caesar','unknown'),null)
})
