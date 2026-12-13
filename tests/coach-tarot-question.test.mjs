import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {TAROT_SESSION_ID,TAROT_REQUEST_FIELD_ID,TAROT_SELECTION_FIELD_ID} from '../lib/coaching/coach-tarot-session-id.mjs'
import {coachOpeningProgress,coachOpeningProtocolSnapshot} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachCourseGateTransition,coachCourseGateView} from '../lib/coaching/coach-course-gate-draft.mjs'
import {courseStageFocus,coachCourseProtocolRows,coachExpandedGateReadbackMatches,exactCourseConfirmationQuestion} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {protocolAnswerClass,validateCoachProtocolFieldAnswer} from '../lib/coaching/coach-protocol-validation-gate.mjs'
import {coachProtocolEvidenceVeto} from '../lib/coaching/coach-protocol-relevance.mjs'
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {tarotGateReading,tarotQuestionForPicker,tarotOfflineReply} from '../lib/coaching/coach-tarot-reading.mjs'
import {tarotPickerMessage,tarotPickerEcho,readTarotCheckpointAnswer,TAROT_DECKS,TAROT_CARDS,tarotCheckpointAnswer,tarotDiscussionDraft,readTarotDiscussion,validateTarotDeck} from '../lib/coaching/coach-tarot-catalog.mjs'
import {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart,geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {deriveCoachDraftReview} from '../lib/personal-coaching/protocol-draft.mjs'

const template=JSON.parse(readFileSync(new URL('../docs/coaching/tarot-session-v1.template.json',import.meta.url)))
const deck=JSON.parse(readFileSync(new URL('../lib/coaching/coach-tarot-rws-1909.json',import.meta.url)))
const ids=['tarot.moon','tarot.swords-two','tarot.star','tarot.wands-ace','tarot.sun']
const fixtures={
 ru:['Как мне сменить работу?',['Да','Меня зовут Анна','Новая тема','Хочу поработать над целью','Спокойно','Да']],
 en:['How can I change jobs?',['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']],
 es:['¿Cómo puedo cambiar de trabajo?',['Sí','Me llamo Ana','Un tema nuevo','Quiero trabajar en una meta','Tranquila','Sí']]
}
const field={id:TAROT_REQUEST_FIELD_ID,kind:'text'}
for(const [locale,[question,history]] of Object.entries(fixtures)){
 test('Tarot '+locale+' retains the literal question only after a bound echo and explicit confirmation',()=>{
  const personaId='mira',courseSessionId=TAROT_SESSION_ID,courseScenarioVersion=template.schemaVersion
  const time='2026-12-13T12:00:00.000Z'
  const opening=coachOpeningProtocolSnapshot(coachOpeningProgress({turns:history,locale,personaId}))
  let value={courseSessionId,revision:1,protocol:{id:randomUUID(),locale,personaId,courseSessionId,courseScenarioVersion,
   opening,turnLayout:'chronological',startedAt:time,completedAt:time,turns:history.map(content=>({role:'user',content}))}}
  const step=content=>{
   const input={id:value.protocol.id,revision:value.revision,requestId:randomUUID(),consent:true,
    ...(content?{action:'course-gate-answer',promptId:value.courseGate.prompt.id,content}:{action:'course-gate-start'})}
   const result=coachCourseGateTransition(value,input,time,template)
   value={...value,...result,revision:value.revision+1}
   const view=coachCourseGateView(value,template)
   assert.ok(coachExpandedGateReadbackMatches(courseSessionId,locale,value.protocol.turns,view,template))
   return view
  }
  const issued=step().prompt
  assert.equal(issued.fieldId,TAROT_REQUEST_FIELD_ID)
  const pending=step(question)
  assert.equal(pending.prompt.kind,'confirm')
  assert.equal(pending.acceptedCount,0)
  const echo=checkpointConfirmation(issued.text,question,locale)
  assert.equal(pending.prompt.text,echo)
  const input={locale,courseSessionId,courseScenarioVersion,courseTemplate:template,
   message:question,turns:[{role:'assistant',content:issued.text}]}
  assert.equal(exactCourseConfirmationQuestion(input,echo),issued.text)
  assert.equal(exactCourseConfirmationQuestion(input,echo.replace(question,'...')),null)
  // A fresh confirmation can arrive before the server saves the review.
  // Suppress a repeat while keeping the request stage open for the real save.
  const delayed=(content,answer)=>courseStageFocus({...input,decidedFieldIds:[],message:answer,
   turns:[...input.turns,{role:'user',content:question},{role:'assistant',content}]})
  const fresh=delayed(echo,history.at(-1))
  assert.equal(fresh?.fieldId,TAROT_REQUEST_FIELD_ID)
  assert.equal(fresh?.recentReply,true)
  assert.ok(!delayed(echo.replace(question,'...'),history.at(-1))?.recentReply)
  assert.ok(!delayed(echo,question)?.recentReply)
  const live={personaId,locale,message:question,settings:{},consent:true,voiceConsent:true,trainingUseConsent:true,
   openingHistory:history,elapsedSeconds:135,courseSessionId,courseScenarioVersion,turns:[{role:'user',content:history.at(-1)},...input.turns]}
  const hint=decidedFieldIds=>geminiFreeLiveCheckpoint(live,{courseTemplate:template,decidedFieldIds}).guidance
  const pendingHint=hint([])
  assert.ok(pendingHint.includes(echo)&&pendingHint.length<=620)
  assert.ok(!hint([TAROT_REQUEST_FIELD_ID]).includes(echo))
  const accepted=step(history.at(-1))
  assert.equal(accepted.acceptedCount,1)
  const {protocol}=value
  const rows=coachCourseProtocolRows(courseSessionId,protocol.turns,accepted.review,locale,{scenarioVersion:courseScenarioVersion,template})
  assert.equal(rows[0].status,'confirmed')
  assert.equal(rows[0].quote,question)
  assert.equal(tarotQuestionForPicker(rows,protocol.turns,history.length-1),question)
  const check=(view,id)=>assert.equal(view.prompt.fieldId,courseSessionId+'_'+id)
  const next=text=>{
   assert.equal(step(text).prompt.kind,'confirm')
   return step(history.at(-1))
  }
  check(next({ru:'Хочу понять свои приоритеты',en:'To understand my priorities',es:'Entender mis prioridades'}[locale]),'spread')
  check(next({ru:'Три карты',en:'Three cards',es:'Tres cartas'}[locale]),'cards')
  const beforeCards=structuredClone(value)
  const quote=tarotCheckpointAnswer({deck,selected:ids.slice(0,3),locale,count:3})
  const view=next(quote)
  check(view,'card_reflections')
  const verified=coachCourseProtocolRows(courseSessionId,value.protocol.turns,view.review,locale,{scenarioVersion:courseScenarioVersion,template})
  const guide=tarotGateReading(verified,view.prompt,locale)
  assert.equal(guide.available,true)
  assert.ok(guide.text.includes(question))
  assert.equal(verified[3].quote,quote)
  assert.equal(verified[4].status,'not_explored')
  let before=-1
  for(const id of ids.slice(0,3)){
   const card=TAROT_CARDS.find(c=>c.id===id),pos=guide.text.indexOf(card.title[locale])
   assert.ok(pos>before)
   before=pos
  }
  assert.ok(!guide.text.includes('tarot.'))
  assert.equal(tarotGateReading(verified,{...view.prompt,kind:'confirm'},locale),null)
  for(const index of [0,3])for(const status of ['skipped_by_client','needs_confirmation']){
   const partial=verified.map((r,i)=>i===index?{...r,status}:r)
   assert.equal(tarotGateReading(partial,view.prompt,locale).available,false)
  }
  // The same spread can come from a voice conversation or the review form.
  // Exercise actual transitions and encrypted-draft replay in both cases.
  for(const checkpoint of [false,true]){
   value=structuredClone(beforeCards)
   const raw=tarotPickerMessage({deck,selected:ids.slice(0,3),count:3,locale,question},checkpoint)
   const confirm=step(raw).prompt
   assert.equal(confirm.kind,'confirm')
   assert.equal(confirm.text,tarotPickerEcho(raw,locale))
   assert.doesNotMatch(confirm.text,/tarot\.|rws-1909|@1/)
   const reflection=step(history.at(-1))
   check(reflection,'card_reflections')
   const rows=coachCourseProtocolRows(courseSessionId,value.protocol.turns,reflection.review,locale,{scenarioVersion:courseScenarioVersion,template})
   assert.equal(rows[3].quote,raw)
   assert.equal(tarotGateReading(rows,reflection.prompt,locale).text,guide.text)
   const events=turns=>deriveCoachDraftReview({...value.protocol,turns},courseSessionId,template)?.events||[]
   const turns=value.protocol.turns
   assert.equal(events(turns).find(e=>e.fieldId===TAROT_SELECTION_FIELD_ID)?.quote,raw)
   for(const changed of [turns.slice(0,-2),turns.map(t=>t.content===confirm.text?{...t,content:confirm.text.replace(TAROT_CARDS[18].title[locale],'...')}:t)]){
    assert.ok(!events(changed).some(e=>e.fieldId===TAROT_SELECTION_FIELD_ID))
   }
   const initial={...input,message:raw,turns:[{role:'assistant',content:turns.at(-5).content}]}
   assert.equal(exactCourseConfirmationQuestion(initial,confirm.text),initial.turns[0].content)
   assert.equal(exactCourseConfirmationQuestion({...initial,turns:input.turns},confirm.text),null)
   const h=geminiFreeLiveCheckpoint({...live,message:raw,turns:[live.turns[0],...initial.turns]},
    {courseTemplate:template,decidedFieldIds:rows.slice(0,3).map(row=>row.id)}).guidance
   assert.ok(h.includes(confirm.text)&&h.length<=620,h)
  }
  for(const typed of [tarotPickerMessage,tarotDiscussionDraft]){
   const draft=topic=>typed({deck,selected:ids.slice(0,3),count:3,locale,question:topic},false)
   const withTopic=topic=>verified.map(r=>r.id===TAROT_SELECTION_FIELD_ID?{...r,quote:draft(topic)}:r)
   assert.equal(tarotGateReading(withTopic(question),view.prompt,locale).text,guide.text)
   assert.equal(tarotGateReading(withTopic('Another question'),view.prompt,locale).available,false)
  }
  const replay=turns=>deriveCoachDraftReview({...protocol,turns},courseSessionId,template)?.events||[]
  assert.equal(replay(protocol.turns)[0]?.quote,question)
  for(const altered of [{recognitionUncertain:true},{interim:true},{unanswered:true}]){
   const turns=protocol.turns.map(t=>t.content===question?{...t,...altered}:t)
   assert.equal(replay(turns).length,0)
  }
  assert.equal(replay(protocol.turns.slice(0,-2)).length,0)
  assert.equal(replay(protocol.turns.map(t=>t.content===echo?{...t,content:'...'}:t)).length,0)
 })
}

test('Tarot questions stay out of generic facts, consent and other checkpoints',()=>{
 for(const [question] of Object.values(fixtures)){
  assert.equal(protocolAnswerClass(question),'control')
  assert.equal(coachProtocolEvidenceVeto(question),true)
  assert.equal(validateCoachProtocolFieldAnswer(field,question).status,'candidate')
  for(const id of ['request','goal',TAROT_SELECTION_FIELD_ID])assert.equal(validateCoachProtocolFieldAnswer({id,kind:'text'},question).status,'repair')
  for(const options of [{confirmation:true},{recognitionUncertain:true},{relevance:'mismatch'},{explicitFieldEntry:true}]){
   assert.equal(validateCoachProtocolFieldAnswer(field,question,options).status,'repair')
  }
 }
 for(const text of ['Повторите вопрос?','Что вы имеете в виду?','What did you say?','¿Puedes repetir?','¿Qué quieres decir?',
  'Can I think for a moment?','Что изменить? Куда пойти?','Да?','Он сказал, как мне сменить работу?','Как мне сменить работу'+'.'.repeat(1200)+'?']){
  assert.equal(validateCoachProtocolFieldAnswer(field,text).status,'repair',text)
 }
})

test('all 78 illustrated faces are distinct and match the release manifest',()=>{
 assert.ok(validateTarotDeck(deck))
 const sql=readFileSync(new URL('../supabase/migrations/20261213165820_hh_tarot_rws_1909_illustrated_edition.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(sql.split('$deck$')[1]),deck)
 assert.match(sql,/AS RESTRICTIVE FOR SELECT TO hh_app_backend/)
 assert.match(sql,/current_setting\('hh.tarot_rws_1909',true\) = 'ready'/)
 const hashes=new Set()
 for(const card of TAROT_CARDS){
  const {asset,sha256}=deck.artwork[card.id]
  assert.equal(asset,'/images/holistic-house/coach-cards/published/rws1909/'+card.id.slice(6)+'.webp')
  const bytes=readFileSync(new URL('../public'+asset,import.meta.url))
  assert.equal(bytes.toString('ascii',8,12),'WEBP')
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256)
  hashes.add(sha256)
 }
 assert.equal(hashes.size,78)
})

test('1/3/5-card requests keep the exact order and topic without leaking a prior session or accepting a partial spread',()=>{
 for(const [locale,[question]] of Object.entries(fixtures)){
  const row={id:TAROT_REQUEST_FIELD_ID,quote:question,turnIndex:2,status:'needs_confirmation'}
  const turns=[{role:'user',content:'old'},{role:'assistant',content:'…'},{role:'user',content:question},{role:'user',content:'3'}]
  assert.equal(tarotQuestionForPicker([row],turns,0),question)
  assert.equal(tarotQuestionForPicker([row],turns,2),'')
  for(const prop of ['interim','recognitionUncertain','unanswered']){
   assert.equal(tarotQuestionForPicker([row],turns.map((t,i)=>i===2?{...t,[prop]:true}:t),0),'')
  }
  for(const count of [1,3,5]){
   const selected=ids.slice(0,count),input={deck,selected,locale,count,question}
   const draft=tarotDiscussionDraft(input)
   assert.ok(draft.length<=1200)
   assert.ok(draft.includes(question.replace(/^¿|\?$/gu,'')))
   assert.deepEqual(readTarotDiscussion(draft,locale).selection.cards.map(c=>c.id),selected)
   assert.ok(tarotOfflineReply(draft,locale).reflection.includes(TAROT_CARDS.find(c=>c.id===selected.at(-1)).title[locale]))
   assert.equal(tarotOfflineReply(draft.replace('tarot.moon','tarot.star'),locale),null)
   assert.equal(tarotDiscussionDraft({...input,question:'x'.repeat(1200)}),null)
  }
 }
})

test('real Gemini Live setup carries question-first reading through every admitted Tarot voice',t=>{
 let count=0
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of Object.keys(fixtures)){
  const voiceName=lockedCoachSessionVoice(personaId,locale)
  if(!voiceName)continue
  const start=normalizeGeminiFreeLiveStart({personaId,locale,voiceName,settings:{},consent:true,voiceConsent:true,
   trainingUseConsent:true,courseSessionId:TAROT_SESSION_ID,courseScenarioVersion:template.schemaVersion})
  const setup=geminiFreeLiveSetup({...start,courseTemplate:template})
  const text=setup.systemInstruction.parts[0].text
  assert.match(text,/TAROT READING/)
  assert.match(text,/BEFORE asking about associations/)
  assert.match(text,/applied specifically to that question/)
  assert.ok(text.includes({ru:'Карты Таро',en:'Tarot cards',es:'Cartas del Tarot'}[locale]))
  assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voiceName)
  count++
 }
 assert.ok(count>0)
 t.diagnostic(count+' approved Tarot coach/locale combinations')
})

test('picker answers use unique human-readable names for each edition and reject changed roles and duplicate cards',()=>{
 for(const locale of Object.keys(fixtures))for(const edition of [deck,...TAROT_DECKS])for(const count of [1,3,5]){
  for(let i=0;i<78;i++){
   const selected=Array.from({length:count},(_,k)=>TAROT_CARDS[(i+k)%78].id)
   const data={deck:edition,locale,selected,count,question:fixtures[locale][0]}
   const normal=tarotPickerMessage(data,true),dialogue=tarotPickerMessage(data,false)
   const read=readTarotDiscussion(dialogue,locale)
   assert.deepEqual(read.selection,readTarotCheckpointAnswer(normal,locale))
   assert.deepEqual(read.selection.cards.map(c=>c.id),selected)
   assert.equal(read.selection.deckId,edition.id)
   assert.equal(read.selection.deckVersion,edition.version)
   assert.ok(tarotPickerEcho(dialogue,locale).length<=275)
   assert.equal(tarotPickerEcho(dialogue+'!',locale),null)
   assert.equal(tarotPickerEcho(dialogue.replace(read.selection.cards[0].position+' — ','...'),locale),null)
   if(count>1){
    const [first,second]=read.selection.cards
    assert.equal(tarotPickerEcho(dialogue.replace(second.position+' — '+second.title,second.position+' — '+first.title),locale),null)
   }
  }
 }
})
