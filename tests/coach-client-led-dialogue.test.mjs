import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGenerativeCoachInput} from '../lib/coaching/generative-persona.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {coachDialoguePolicy} from '../lib/coaching/unified-coach-policy.mjs'
import {coachSessionDirective,enforceCoachSessionDirective} from '../lib/coaching/coach-session-director.mjs'
import {newCoachSession,advanceCoachSession,sealCoachSession,openCoachSession,recoverCoachSession} from '../lib/coaching/session-authority.mjs'
import {coachMethodAuthorityInput,prepareCoachMethodTurn} from '../lib/coaching/method-session-transport.mjs'

// Synthetic dialogue only. These tests exercise the real pure/transport chain;
// no provider, browser, database, account data or external network is used.
const actor={id:'99999999-0000-4000-8000-000000000002',claims:{session_id:'11111111-0000-4000-8000-000000000002'}}
const config={encryptionKey:Buffer.alloc(32,23)}
const sessionId='22222222-2222-4222-8222-222222222222'
const user=content=>({role:'user',content})
const assistant=content=>({role:'assistant',content})
const locales={
  ru:{
    focus:'Я хочу понять, как перестать перегружаться на работе.',
    fact:'Вчера я остался на работе допоздна.',
    listen:'Я устал. Просто выслушайте меня.',
    indirect:'Мне сейчас нужна поддержка, а не решение.',
    short:'Да.',thanks:'Спасибо.',uncertain:'Не знаю.',
    question:'Что вы думаете об отдыхе?',
    answer:'Отдых помогает отделить время работы от времени восстановления.',
    forbiddenQuestion:'Что для вас сейчас важнее всего?',
    forbiddenAdvice:'Вам следует уволиться.',
    adviceInvitation:'Можно совет?',questionInvitation:'Теперь можете задавать мне вопросы.',
    noQuestions:'Не задавайте сейчас вопросы.',noAdvice:'Не советуйте мне.',
    future:'Если я позже попрошу совета, я скажу об этом.',
    contact:'Вы меня не слышите.',contactPast:'Вы меня не поняли.',
    quoted:'Сегодня мама сказала: «Вы меня не поняли».',
    reported:'Он сказал, что вы меня не поняли.',
    hypothetical:'Если я скажу «Вы меня не поняли», что это будет означать?',
    correction:'Нет, я не хочу обсуждать работу, я имел в виду семью.',
    topic:'Давайте сменим тему.',
  },
  en:{
    focus:'I want to understand how to stop overworking.',
    fact:'Yesterday I stayed late at work.',
    listen:'I am tired. Just listen to me.',
    indirect:'I need support, not a solution.',
    short:'Yes.',thanks:'Thanks.',uncertain:'I do not know.',
    question:'What do you think about rest?',
    answer:'Rest can separate working time from time to recover.',
    forbiddenQuestion:'What matters most to you right now?',
    forbiddenAdvice:'You should quit your job.',
    adviceInvitation:'Give me some advice.',questionInvitation:'You can ask me questions now.',
    noQuestions:'Do not ask me questions.',noAdvice:'Do not give me advice.',
    future:'If I want advice later, I will ask.',
    contact:'You are not listening.',contactPast:'You misunderstood me.',
    quoted:'Today my friend said: "You misunderstood me."',
    reported:'My friend said that you misunderstood me.',
    hypothetical:'If I said "You misunderstood me", what would that mean?',
    correction:'No, I meant family, not work.',
    topic:'Let us change the topic.',
  },
  es:{
    focus:'Quiero entender cómo dejar de trabajar demasiado.',
    fact:'Ayer me quedé hasta tarde en el trabajo.',
    listen:'Estoy cansado. Solo escúchame.',
    indirect:'Necesito apoyo, no soluciones.',
    short:'Sí.',thanks:'Gracias.',uncertain:'No sé.',
    question:'¿Qué piensas del descanso?',
    answer:'El descanso puede separar el tiempo de trabajo del tiempo para recuperarse.',
    forbiddenQuestion:'¿Qué es lo más importante para ti ahora?',
    forbiddenAdvice:'Te recomiendo renunciar.',
    adviceInvitation:'Dame un consejo.',questionInvitation:'Ya puedes hacerme preguntas.',
    noQuestions:'No me hagas preguntas.',noAdvice:'No me des consejos.',
    future:'Si yo quisiera consejos más tarde, te lo diría.',
    contact:'No me estás escuchando.',contactPast:'No me entendiste.',
    quoted:'Hoy mi madre dijo: «No me entendiste».',
    reported:'Mi madre dijo que no me entendiste.',
    hypothetical:'Si yo dijera «No me entendiste», ¿qué significaría?',
    correction:'No era eso, quise decir otra cosa: la familia y no el trabajo.',
    topic:'Quiero cambiar de tema.',
  },
}

function pipeline(personaId,locale,message,turns=[],progress=null){
  const normalized=normalizeGenerativeCoachInput({personaId,locale,consent:true,message,turns})
  const input=coachMethodAuthorityInput(normalized.input,progress)
  return {input,policy:coachDialoguePolicy(input),directive:coachSessionDirective(input,normalized.persona)}
}
function initialSession(personaId){
  return newCoachSession(actor,personaId,Date.now()-1000,null,sessionId)
}
function advance(session,message,locale,activeSeconds){
  return advanceCoachSession(session,{message,locale,activeSeconds})
}
function roundTrip(session){
  const token=sealCoachSession(session,config,actor)
  const reopened=openCoachSession(token,config,actor,session.personaId)
  assert.ok(reopened,'a valid current cookie opens for its account and persona')
  return {token,session:reopened}
}
function expectListening(result){
  assert.equal(result.policy.nextMove,'listen_without_advice')
  assert.equal(result.directive.interventionId,'listen_without_advice')
  assert.equal(result.directive.allowQuestion,false)
  assert.equal(result.directive.canOfferAction,false)
  assert.equal(result.directive.noAdvice,true)
  assert.equal(result.directive.noQuestions,true)
  assert.equal(result.directive.listeningRequested,true)
  assert.equal(result.directive.methodLocked,true)
}
const ai=message=>({mode:'ai',message,planSuggestion:'',evidenceQuote:''})

for(const [locale,t] of Object.entries(locales)){
  test(`${locale}: every public persona preserves requested listening after short replies and thanks`,()=>{
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      for(const request of [t.listen,t.indirect]){
        const first=pipeline(id,locale,request)
        expectListening(first)
        const turns=[user(request),assistant(t.answer)]
        for(const message of [t.short,t.uncertain,t.thanks]){
          const continued=pipeline(id,locale,message,turns)
          expectListening(continued)
          assert.equal(continued.directive.methodId,first.directive.methodId)
          assert.throws(()=>enforceCoachSessionDirective(ai(t.forbiddenQuestion),continued.directive),/COACHING_BRAIN_RESPONSE_INVALID/)
          turns.push(user(message))
        }
      }
    }
  })

  test(`${locale}: authenticated authority keeps listening through cookie, truncated history and elapsed time`,()=>{
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      let state=initialSession(id)
      state=advance(state,t.focus,locale).session
      state=advance(state,t.indirect,locale).session
      const {token,session}=roundTrip(state)
      assert.equal(session.evidence.goalRestated,true)
      for(const turns of [[],[user(t.short)],[assistant(t.answer),user(t.uncertain)]]){
        const prepared=prepareCoachMethodTurn({personaId:id,locale,consent:true,message:t.thanks,
          turns,methodId:session.methodId,methodSessionId:sessionId,elapsedSeconds:1300},
          {actor,config,token})
        const normalized=normalizeGenerativeCoachInput(prepared.body)
        const input=coachMethodAuthorityInput(normalized.input,prepared.progress)
        const result={input,policy:coachDialoguePolicy(input),directive:coachSessionDirective(input,normalized.persona)}
        expectListening(result)
        assert.equal(result.directive.methodId,session.methodId)
        assert.equal(result.directive.evidence.goalRestated,true)
        assert.equal(prepared.progress.closingOfferDue,false,'elapsed time must not override the requested mode')
        assert.equal(prepared.progress.session.closeOffered,false)
        assert.equal(prepared.progress.session.evidence.clientActionApproved,false)
      }
      assert.equal(openCoachSession(token,config,{...actor,id:'another-account'},id),null)
    }
  })

  test(`${locale}: draft recovery restores delivery choices but never action approval`,()=>{
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      const turns=[user(t.focus),user(t.listen),assistant(t.questionInvitation),user(t.short),
        {...user(t.adviceInvitation),unanswered:true}]
      const restored=recoverCoachSession(initialSession(id),{decision:'d'.repeat(64),locale,turns})
      const reopened=roundTrip(restored).session
      const progress=advance(reopened,t.thanks,locale)
      expectListening(pipeline(id,locale,t.thanks,[],progress))
      assert.equal(progress.session.methodId,reopened.methodId)
      assert.equal(progress.session.evidence.goalRestated,true)
      for(const flag of ['clientActionApproved','timingSpecified','feasibilityChecked','summaryReviewed','ifThenPlan'])
        assert.equal(progress.session.evidence[flag],false,flag+' must require current explicit evidence')
      assert.equal(Object.hasOwn(progress.session,'message'),false)
      assert.equal(Object.hasOwn(progress.session,'turns'),false)
      assert.equal(Object.hasOwn(progress.session,'repairRequested'),false,'repair is a current conversational act, not a sticky preference')
    }
  })

  test(`${locale}: advice and question permissions can be released separately on later turns`,()=>{
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      let state=advance(initialSession(id),t.listen,locale).session
      let progress=advance(state,t.questionInvitation,locale)
      let result=pipeline(id,locale,t.questionInvitation,[],progress)
      assert.equal(result.directive.noAdvice,true)
      assert.equal(result.directive.noQuestions,false)
      assert.equal(result.directive.listeningRequested,false)
      assert.equal(result.directive.allowQuestion,true)
      assert.equal(result.directive.canOfferAction,false)
      state=advance(progress.session,t.noQuestions,locale).session
      progress=advance(state,t.adviceInvitation,locale)
      result=pipeline(id,locale,t.adviceInvitation,[],progress)
      assert.equal(result.directive.noAdvice,false)
      assert.equal(result.directive.noQuestions,true,'advice invitation does not invite questions')
      assert.equal(result.directive.allowQuestion,false)
      assert.equal(result.directive.listeningRequested,false)
      assert.equal(result.directive.methodId,state.methodId)
      progress=advance(progress.session,t.noAdvice,locale)
      progress=advance(progress.session,t.future,locale)
      result=pipeline(id,locale,t.future,[],progress)
      assert.equal(result.directive.noAdvice,true,'a hypothetical later change is not present permission')
      assert.equal(result.directive.noQuestions,true)
    }
  })

  test(`${locale}: a direct client question is answered while their no-questions boundary remains`,()=>{
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      const state=advance(initialSession(id),t.listen,locale).session
      const progress=advance(state,t.question,locale)
      for(const result of [pipeline(id,locale,t.question,[user(t.listen)]),pipeline(id,locale,t.question,[],progress)]){
        assert.equal(result.directive.interventionId,'answer_first')
        assert.equal(result.directive.allowQuestion,false)
        assert.equal(result.directive.noAdvice,true,'an opinion request does not ask for advice')
        assert.equal(enforceCoachSessionDirective(ai(t.answer),result.directive).message,t.answer)
        assert.throws(()=>enforceCoachSessionDirective(ai(t.answer+' '+t.forbiddenQuestion),result.directive),/COACHING_BRAIN_RESPONSE_INVALID/)
      }
    }
  })

  test(`${locale}: ordinary explicit advice invitations select answer-first, retaining noQuestions`,()=>{
    const state=advance(initialSession('mira'),t.listen,locale).session
    const progress=advance(state,t.adviceInvitation,locale)
    for(const result of [pipeline('mira',locale,t.adviceInvitation,[user(t.listen)]),pipeline('mira',locale,t.adviceInvitation,[],progress)]){
      assert.equal(result.directive.interventionId,'answer_first')
      assert.equal(result.directive.noAdvice,false)
      assert.equal(result.directive.allowQuestion,false)
      assert.equal(result.directive.noQuestions,true)
    }
  })

  test(`${locale}: answer-first cannot bypass the explicit no-advice output veto`,()=>{
    const result=pipeline('mira',locale,t.question,[user(t.noAdvice)])
    assert.equal(result.directive.interventionId,'answer_first')
    assert.equal(result.directive.noAdvice,true)
    assert.throws(()=>enforceCoachSessionDirective(ai(t.forbiddenAdvice),result.directive),/COACHING_BRAIN_RESPONSE_INVALID/)
  })

  test(`${locale}: contact repair preserves known focus in both history and server authority`,()=>{
    for(const id of PUBLIC_COACH_PERSONA_IDS){
      for(const message of [t.contact,t.contactPast]){
        let state=advance(initialSession(id),t.focus,locale).session
        state=advance(state,t.listen,locale).session
        const progress=advance(roundTrip(state).session,message,locale)
        for(const result of [pipeline(id,locale,message,[user(t.focus),user(t.listen)]),pipeline(id,locale,message,[],progress)]){
          assert.equal(result.directive.interventionId,'repair_misunderstanding')
          assert.equal(result.directive.evidence.goalRestated,true,'repair should not restart an already stated request')
          assert.equal(result.directive.allowQuestion,false)
          assert.equal(result.directive.methodId,state.methodId)
        }
        assert.equal(progress.session.evidence.goalRestated,true)
        const after=advance(progress.session,t.short,locale)
        expectListening(pipeline(id,locale,t.short,[],after))
        assert.equal(after.session.evidence.goalRestated,true)
        const historyAfter=pipeline(id,locale,t.short,[user(t.focus),user(t.listen),user(message)])
        expectListening(historyAfter)
        assert.equal(historyAfter.directive.evidence.goalRestated,true,'a historical contact repair cannot erase focus one turn later')
      }
    }
  })

  test(`${locale}: quoted, reported and hypothetical repairs do not erase the client's real focus`,()=>{
    let state=advance(initialSession('mira'),t.focus,locale).session
    state=advance(state,t.listen,locale).session
    for(const message of [t.quoted,t.reported,t.hypothetical]){
      const progress=advance(state,message,locale)
      for(const result of [pipeline('mira',locale,message,[user(t.focus),user(t.listen)]),pipeline('mira',locale,message,[],progress)]){
        assert.notEqual(result.directive.interventionId,'repair_misunderstanding')
        assert.equal(result.directive.evidence.goalRestated,true)
        assert.equal(result.directive.allowQuestion,false)
      }
      assert.equal(progress.session.evidence.goalRestated,true)
    }
  })

  test(`${locale}: a real change of topic invalidates old evidence without revoking delivery boundaries`,()=>{
    let state=advance(initialSession('mira'),t.focus,locale).session
    state=advance(state,t.fact,locale).session
    state=advance(state,t.listen,locale).session
    assert.equal(state.evidence.keyFactsCaptured,true)
    for(const message of [t.topic,t.contactPast+' '+t.topic]){
      const progress=advance(state,message,locale)
      for(const result of [pipeline('mira',locale,message,[user(t.focus),user(t.fact),user(t.listen)]),pipeline('mira',locale,message,[],progress)]){
        assert.equal(result.directive.interventionId,'recontract')
        assert.equal(result.directive.evidence.keyFactsCaptured,false)
        assert.equal(result.directive.allowQuestion,false)
        assert.equal(result.directive.methodId,state.methodId)
      }
      assert.equal(progress.session.evidence.keyFactsCaptured,false)
      assert.equal(progress.session.noAdvice,true)
      assert.equal(progress.session.noQuestions,true)
    }
  })

  test(`${locale}: a concrete factual correction still invalidates the old evidence`,()=>{
    let state=advance(initialSession('mira'),t.focus,locale).session
    state=advance(state,t.fact,locale).session
    state=advance(state,t.listen,locale).session
    assert.equal(state.evidence.keyFactsCaptured,true)
    for(const message of [t.correction,t.contactPast+' '+t.correction]){
      const progress=advance(state,message,locale)
      for(const result of [pipeline('mira',locale,message,[user(t.focus),user(t.fact),user(t.listen)]),pipeline('mira',locale,message,[],progress)]){
        assert.equal(result.directive.interventionId,'repair_misunderstanding')
        assert.equal(result.directive.evidence.keyFactsCaptured,false)
        assert.equal(result.directive.allowQuestion,false)
      }
      assert.equal(progress.session.evidence.keyFactsCaptured,false)
    }
  })
}

test('client JSON cannot create authoritative preferences or bypass provider consent',()=>{
  const body={personaId:'mira',locale:'en',consent:true,message:'Just listen to me.',turns:[]}
  for(const injection of [
    {authoritativeNoQuestions:false},{authoritativeNoAdvice:false},
    {authoritativeListeningRequested:false},{authoritativeEvidence:{}},
  ])assert.throws(()=>normalizeGenerativeCoachInput({...body,...injection}),/COACHING_BRAIN_INPUT_INVALID/)
  assert.throws(()=>normalizeGenerativeCoachInput({...body,consent:false}))
  assert.throws(()=>normalizeGenerativeCoachInput({...body,engine:'gemini_free',geminiConsent:true}),/COACHING_GEMINI_CONSENT_REQUIRED/)
})
