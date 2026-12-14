import {coachPersonalExampleRequest} from './coach-personal-example.mjs'
/**
 * Pure shared Coach Mind policy: no provider, personal storage, account access or inference.
 * The calling channel remains responsible for safety, consent, rate limiting and authorization.
 */
import {mindRoleInstruction} from '../holistic-support/mind-role-router.mjs'
import {understandCoachingTurn} from '../personal-coaching/coaching-turn-understanding.mjs'
import {analyzeCoachingProtocol} from '../personal-coaching/coaching-session-protocol.mjs'
import {readCoachConversationNeeds} from './coach-conversation-needs.mjs'
import {coachQuestionOnlyDelivery} from '../personal-coaching/coach-quality-rubric.mjs'
export const UNIFIED_COACH_POLICY_VERSION='hh-unified-coach-policy-v1'
const norm=v=>typeof v==='string'?v.toLowerCase().normalize('NFKC')
  .replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/gu,' ').trim():''
const lastQuestion=v=>{
  const hits=[...(typeof v==='string'?v:'').matchAll(/(?:^|[.!。\n])\s*([^?？.!。\n]{5,250}[?？])/gu)]
  return hits.length?hits.at(-1)[1].trim():''
}
const tokens=v=>new Set(norm(v).split(' ').filter(x=>x.length>2))
const similar=(a,b)=>{
  const x=norm(a),y=norm(b)
  if(!x||!y)return false
  if(x===y)return true
  const xs=tokens(x),ys=tokens(y)
  if(xs.size<2||ys.size<2)return false
  const common=[...xs].filter(t=>ys.has(t)).length
  return common>=2&&common/(xs.size+ys.size-common)>=.78
}
export function repeatedCoachQuestion(text,turns=[]){
  const q=lastQuestion(text)
  return Boolean(q)&&(Array.isArray(turns)?turns:[]).filter(t=>t?.role==='assistant')
    .slice(-4).some(t=>similar(q,lastQuestion(t.content)))
}
export function coachDialoguePolicy(input={}){
  const locale=['ru','en','es'].includes(input.locale)?input.locale:'en'
  const understanding=understandCoachingTurn(input)
  const phase=analyzeCoachingProtocol(input).phase
  const a=(Array.isArray(input.turns)?input.turns:[])
    .filter(t=>t?.role==='assistant'&&typeof t.content==='string').slice(-2)
  // Stop a run of bare questions, not a responsive exchange on the same
  // checkpoint. The same detector recognizes stock acknowledgements in RU/EN/ES.
  const questionStreak=a.length===2&&a.every(t=>coachQuestionOnlyDelivery(t.content))
  const personalExample=!['greeting','correction','topic_shift','negation','gratitude'].includes(understanding.act)&&coachPersonalExampleRequest(input)
  const requested=readCoachConversationNeeds(input)
  // Server-owned delivery preferences survive a bounded browser history.
  // These flags never authorize facts, practice, actions or provider use.
  const trusted=(key,fallback)=>input.authoritativeEvidence&&typeof input[key]==='boolean'?input[key]:fallback
  const noAdvice=trusted('authoritativeNoAdvice',requested.noAdvice)
  const noQuestions=trusted('authoritativeNoQuestions',requested.noQuestions)
  const listeningRequested=trusted('authoritativeListeningRequested',requested.listeningRequested)
  const act=understanding.act==='topic_shift'?'topic_shift':requested.repairRequested?'correction':personalExample?'question_to_coach':understanding.act
  const nextMove=act==='greeting'?'respond_socially':
    act==='correction'?'accept_correction':
    act==='topic_shift'?'reset_topic':
    act==='question_to_coach'?'answer_first':
    act==='clarification_request'?'explain_previous_question':
    act==='negation'?'respect_no':
    listeningRequested?'listen_without_advice':
    noQuestions?'reflect_without_question':
    act==='gratitude'?'close_gently':
    act==='uncertainty'||act==='hesitation'?'reduce_scope':
    act==='option_reference'?'confirm_option_context':
    act==='affirmation'?'acknowledge_without_commitment':
    noAdvice?'listen_without_advice':
    phase==='review'?'summarize_confirmed':
    phase==='action'?'invite_client_owned_step':'reflect_then_explore'
  return Object.freeze({version:UNIFIED_COACH_POLICY_VERSION,role:'coach',
    locale,conversationAct:act,phase,nextMove,noAdvice,noQuestions,listeningRequested,questionStreak,personalExample,
    allowQuestion:!noQuestions&&!listeningRequested&&!personalExample&&!questionStreak&&act!=='gratitude',
    reasonCode:understanding.needsClarification?'short_reply_without_context':
      questionStreak?'question_streak':act==='correction'?'current_correction_wins':'client_evidence_only'})
}
const unsupportedGreetingProbe=/(?:\b(?:measure (?:the |your )?(?:result|success|progress|outcome)|measurable outcome|desired outcome|define your goals?|what (?:is|are) your goals?|what would (?:success|a successful outcome) look like|how (?:would|will) you (?:measure|know)|what are your constraints)\b|(?:измерит|оценит)[^.!?]{0,85}(?:результат|успех|прогресс|эффективност)|(?:результат|успех)[^.!?]{0,50}(?:измерит|оценит)|(?:желаемый результат|какова ваша цель|какая у вас цель|какую цель хотите|по чему вы сможете измерить|каковы ограничения)|(?:objetivo medible|resultado deseado|medir (?:el |tu )?(?:resultado|exito|progreso)|cu[aá]l es tu objetivo|cu[aá]les son tus objetivos))/iu
// This is an output validation gate, not a psychological assessment.
export function prematureGoalProbe(reply,input={}){
  return coachDialoguePolicy(input).conversationAct==='greeting'&&unsupportedGreetingProbe.test(reply||'')
}
export function sharedCoachMindInstruction(locale){
  return locale==='ru'||locale==='en'?mindRoleInstruction('coach',locale):''
}
export function coachDialogueGuidance(p){
  return ['Unified Holistic Intelligence Coach Mind, not a separate model; channel authorization is unchanged.',
    'Latest client act='+p.conversationAct+'; evidence-led phase='+p.phase+
      '; next move='+p.nextMove+'; reason='+p.reasonCode+'.',
    'Current client correction or new topic supersedes earlier assumptions. Answer direct questions first.',
    'Bare yes/no is not an agreement or authorization. Never fabricate diagnoses, insights or plans.',
    p.conversationAct==='greeting'?'Greeting only: respond socially, never with measurable outcomes, success metrics, constraints, goal intake or coaching pressure. Do not fabricate human experiences. No question is required.':'',
    p.noAdvice?'Client requested no advice: listen without suggestions or sales.':'',
    p.noQuestions?'Client requested no questions: respond without adding a question. This remains active until explicitly changed by the client.':'',
    p.listeningRequested?'Client asked to be heard: stay with their meaning, leave room, and do not turn listening into goal intake or an action plan. Short replies and thanks do not revoke this request.':'',
    p.questionStreak?'Two bare questions in a row. Break that pattern with a specific response and no new question this turn.':'',
    COACH_FORWARD_DIALOGUE_RULE,
    'At most one new, non-repeated question; often zero. Partial outcomes are valid.']
    .filter(Boolean).join(' ')
}
export const COACH_FORWARD_DIALOGUE_RULE='FORWARD DIALOGUE INVARIANT: ordinary fatigue, sadness, anxiety, a brief answer, hesitation, gratitude, silence or unclear transcription do not mean the client wants to end. Never offer a break, pause, stop, postponement, ending or return later on your own, including in a choice or an empathetic response. Respond to the actual meaning. Ask zero or one relevant authorized question only when useful and permitted by the client request. A specific reflection or listening turn continues the conversation without ending it. If hearing is unclear, acknowledge uncertainty; clarify only within the question permission. Do not ask repeated questions or force consent. Honor an explicit client request to pause, stop, skip or decline immediately, actual safety needs and authorized session completion. A quiet moment or a pause in speech is not an offer to suspend the session.'
// High-confidence unsolicited session-exit offers only; not a general safety classifier.
export function unsolicitedCoachExitOffer(text){
 return /(?:\b(?:we (?:can|could|may) (?:take a break|pause|stop here|end (?:the|this) session|continue another day|come back later)|(?:would you like|do you want|would you prefer) to (?:pause|stop here|take a break|end (?:the|this) session)|continue or (?:pause|stop|take a break))\b|(?:мож(?:но|ем|ете)\s+(?:сделать паузу|остановиться|прерваться|закончить сессию|отложить (?:разговор|сессию)|вернуться (?:к (?:этому|разговору) )?позже)|(?:хотите|предпочитаете)\s+(?:сделать паузу|остановиться|прервать сессию)|продолжить или[^.!?]{0,55}(?:сделать паузу|остановиться|прерваться))|\b(?:podemos (?:pausar|hacer una pausa|terminar la sesi[oó]n|dejarlo para (?:m[aá]s tarde|otro d[ií]a))|(?:prefieres|quieres) (?:pausar|hacer una pausa|terminar la sesi[oó]n)|continuar o (?:pausar|hacer una pausa))\b)/iu.test(String(text||''))
}
const reflection={en:'I am listening to what matters to you.',
  ru:'Я внимательно слушаю то, что для вас важно.',
  es:'Escucho con atención lo que te importa.'}
const alternatives={
  en:['Which detail would be most useful to clarify?', 'What part of this matters most to you?', 'What would you like to understand about this?'],
  ru:['Какую деталь было бы полезно прояснить?', 'Какая часть ситуации для вас сейчас важнее всего?', 'Что вам хотелось бы понять в этой ситуации?'],
  es:['¿Qué detalle ayudaría a aclararlo?', '¿Qué parte de esto te importa más ahora?', '¿Qué te gustaría comprender de esta situación?']
}
export function nonRepeatingOfflineCoachText(input,question,p=coachDialoguePolicy(input)){
  if(!p.allowQuestion)return reflection[p.locale]
  if(!unsolicitedCoachExitOffer(question)&&!repeatedCoachQuestion(question,input.turns))return question
  return alternatives[p.locale].find(q=>!repeatedCoachQuestion(q,input.turns))||reflection[p.locale]
}
