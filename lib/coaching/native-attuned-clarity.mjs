// An explicit, separately versioned spoken edition of the existing native
// nonpersonal Clarity rehearsal. Not a new evidence schema or provider grant.
// The browser selects this edition for fresh Clarity attempts; prior attempts keep their exact edition.
import {ATTUNED_COACHING_EDITION,attunedCoachingScenario,attunedCoachingInstruction} from './coach-attuned-session-20261205.mjs'
export const NATIVE_ATTUNED_CLARITY_EDITION=ATTUNED_COACHING_EDITION+'-native-clarity'
export const NATIVE_ATTUNED_CLARITY_BODY='clarity-20261130-timing'
export const NATIVE_ATTUNED_CLARITY_TAG='native-dialogue-attuned-20261205-v1'
export function nativeAttunedClarityNoteEdition(tags){
 if(!Array.isArray(tags))invalid()
 const markers=tags.filter(tag=>typeof tag==='string'&&tag.startsWith('native-dialogue-'))
 if(!markers.length)return null
 if(markers.length!==1||markers[0]!==NATIVE_ATTUNED_CLARITY_TAG)invalid()
 return NATIVE_ATTUNED_CLARITY_EDITION
}
export function nativeAttunedClarityNewEdition(program,sessionId,coachId,locale){
 return nativeAttunedClaritySupported(program,sessionId,coachId,locale,NATIVE_ATTUNED_CLARITY_EDITION)?NATIVE_ATTUNED_CLARITY_EDITION:null
}
const pairs={
  "situation": [
    "What general aspect of this topic would be interesting to explore a little further?",
    "Какую сторону этой темы было бы интересно рассмотреть чуть подробнее?"
  ],
  "feelings": [
    "If it is relevant to this example, what feeling might arise in such a situation?",
    "Если это уместно в данном примере, какое чувство может возникнуть в такой ситуации?"
  ],
  "impact": [
    "What might this situation change in everyday life in general?",
    "Как такая ситуация может отражаться на повседневной жизни в целом?"
  ],
  "priority": [
    "Which area of life could be given more attention in this example?",
    "Какой области жизни в этом примере можно было бы уделить больше внимания?"
  ],
  "needs": [
    "What might be especially important or needed in such a situation?",
    "Что в такой ситуации может быть особенно важно или необходимо?"
  ],
  "why": [
    "What meaning could that have in this example?",
    "Какое значение это могло бы иметь в данном примере?"
  ],
  "resources": [
    "What or who might offer support in such a situation?",
    "Что или кто мог бы стать опорой в подобной ситуации?"
  ],
  "next": [
    "What small optional step might be worth considering in this example?",
    "Какой небольшой необязательный шаг можно было бы рассмотреть в этом примере?"
  ],
  "learning": [
    "What general idea has become a little clearer through this example?",
    "Какая общая мысль стала немного яснее благодаря этому примеру?"
  ],
  "review_homework": [
    "What could be explored between two such meetings, in general?",
    "Что в целом можно было бы исследовать между такими встречами?"
  ],
  "episode": [
    "What kind of everyday situation might call for support, in general?",
    "В какой обычной ситуации в целом может понадобиться поддержка?"
  ],
  "limits": [
    "Which boundaries would be important to respect in this example?",
    "Какие границы важно было бы учесть в данном примере?"
  ],
  "development_focus": [
    "Which direction of personal development seems worth exploring in this example?",
    "Какое направление развития в этом примере было бы интересно исследовать?"
  ],
  "development_reason": [
    "What could developing that direction change in everyday life in general?",
    "Что в целом может измениться в повседневной жизни с развитием этого направления?"
  ],
  "optional_scale_before": [
    "What sample support-availability rating from 0 to 10 could be used before a practice?",
    "Какую условную оценку доступности опоры от 0 до 10 можно взять для примера до практики?"
  ],
  "exception_example": [
    "In what circumstances might things become a little easier in this example?",
    "При каких обстоятельствах в этом примере могло бы стать немного легче?"
  ],
  "strengths": [
    "What general strength might be useful in such a situation?",
    "Какая способность могла бы пригодиться в такой ситуации?"
  ],
  "selected_support": [
    "Which form of support could be chosen for this example?",
    "Какую форму поддержки можно было бы выбрать для этого примера?"
  ],
  "test_status": [
    "What would fit this example: a trial, a plan, stopping, declining or discussion only?",
    "Что подходит для этого примера: проба, план, остановка, отказ или только обсуждение?"
  ],
  "test_observation": [
    "What might be noticed if a step were tried in this example?",
    "Что можно было бы заметить, если попробовать такой шаг в данном примере?"
  ],
  "optional_scale_after": [
    "What sample support-availability rating from 0 to 10 could be used after the practice?",
    "Какую условную оценку доступности опоры от 0 до 10 можно взять для примера после практики?"
  ],
  "transfer_action": [
    "What ordinary support action might be realistic in such a situation?",
    "Какое обычное действие для поддержки было бы реалистично в такой ситуации?"
  ],
  "timing_or_condition": [
    "When might that supportive action be useful in general?",
    "Когда такое действие для поддержки могло бы пригодиться в целом?"
  ],
  "helpfulness_indicator": [
    "What sign might indicate that this general approach is useful?",
    "По какому признаку можно было бы понять, что этот общий подход полезен?"
  ],
  "stop_or_fallback": [
    "When would it make sense to stop or consider a different approach?",
    "Когда имело бы смысл остановиться или рассмотреть другой подход?"
  ],
  "changes": [
    "What might help or not help between such meetings in general?",
    "Что в целом могло бы помочь или не сработать между такими встречами?"
  ],
  "goal": [
    "What concrete outcome might be relevant in this example, if one is wanted?",
    "Какой конкретный результат мог бы иметь смысл в этом примере, если он нужен?"
  ],
  "controllable_scope": [
    "Which part of such a goal could reasonably be influenced?",
    "На какую часть такой цели можно было бы реально повлиять?"
  ],
  "baseline": [
    "What might be a neutral starting point for this example?",
    "Какую нейтральную исходную точку можно было бы выбрать для этого примера?"
  ],
  "success": [
    "What observable sign might indicate progress in this example?",
    "Какой наблюдаемый признак мог бы показать продвижение в этом примере?"
  ],
  "horizon": [
    "What time horizon might be realistic in such a case?",
    "Какой срок мог бы быть реалистичным в подобном случае?"
  ],
  "options": [
    "What possible first actions could be considered in general?",
    "Какие первые действия в целом можно было бы рассмотреть?"
  ],
  "timing": [
    "When or under what condition might such a step make sense?",
    "Когда или при каком условии такой шаг мог бы иметь смысл?"
  ],
  "confidence": [
    "What sample rating from 0 to 10 might describe the feasibility of this step?",
    "Какую условную оценку выполнимости этого шага от 0 до 10 можно взять для примера?"
  ],
  "obstacle": [
    "Only if useful now, what general circumstance might make such a step harder?",
    "Если это сейчас уместно, какое общее обстоятельство могло бы затруднить такой шаг?"
  ],
  "if_then": [
    "What realistic alternative might be considered if such a difficulty arises?",
    "Какой реалистичный альтернативный вариант можно было бы рассмотреть при такой трудности?"
  ],
  "dream_image": [
    "What image of a possible future might inspire reflection without creating an obligation?",
    "Какой образ возможного будущего мог бы вдохновлять на размышление, не становясь обязательством?"
  ],
  "route_choice": [
    "What general direction might be worth exploring after this course?",
    "Какое общее направление могло бы быть интересно исследовать после курса?"
  ]
}
const axes={
  "body_health": [
    "body and health",
    "тело и здоровье"
  ],
  "emotional_wellbeing": [
    "emotional wellbeing",
    "эмоциональное благополучие"
  ],
  "relationships": [
    "relationships",
    "отношения"
  ],
  "career_business": [
    "career and business",
    "работа и карьера"
  ],
  "finance": [
    "finances",
    "финансы"
  ],
  "personal_growth": [
    "personal growth",
    "личностное развитие"
  ],
  "lifestyle": [
    "lifestyle",
    "образ жизни"
  ],
  "meaning_purpose": [
    "meaning and purpose",
    "смысл и направление жизни"
  ]
}
const normalize=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[«»“”"']/gu,'').replace(/[.,:;!?…]+/gu,' ').replace(/\s+/gu,' ').trim():''
const invalid=()=>{throw Error('NATIVE_ATTUNED_CLARITY_INVALID')}
export function nativeAttunedClaritySupported(program,sessionId,coachId,locale,edition){
 return edition===NATIVE_ATTUNED_CLARITY_EDITION&&program==='clarity'&&['clarity_day_1','clarity_day_2','clarity_day_3'].includes(sessionId)&&['ru','en'].includes(locale)&&Boolean(attunedCoachingScenario(coachId,locale,'nonpersonal'))
}
export function nativeAttunedClarityQuestion(field,locale){
 const i=locale==='ru'?1:locale==='en'?0:-1
 if(i<0||typeof field?.id!=='string')invalid()
 if(field.id.startsWith('outer_')){
  const axis=axes[field.id.slice(6)]?.[i];if(!axis)invalid()
  return i===1?'Какую условную оценку от 0 до 10 можно взять для сферы «'+axis+'» в примере колеса баланса?':'What sample rating from 0 to 10 could represent the “'+axis+'” area in a life-balance example?'
 }
 if(field.id.startsWith('inner_')&&typeof field.label==='string'&&field.label.trim()&&!/[?？¿]/u.test(field.label)){
  return i===1?field.label+': какие условные текущая и желаемая оценки от 0 до 10 подойдут для примера?':field.label+': what sample current and desired ratings from 0 to 10 could fit this example?'
 }
 const question=pairs[field.id]?.[i]
 if(!question)invalid()
 return question
}
export function compileNativeAttunedClaritySpec(legacy,coachId,edition){
 if(!nativeAttunedClaritySupported(legacy?.program,legacy?.courseSessionId,coachId,legacy?.locale,edition)||legacy.releaseId!==NATIVE_ATTUNED_CLARITY_BODY||!Array.isArray(legacy.fields)||!legacy.fields.length||legacy.fields.length>64)invalid()
 const fields=legacy.fields.map(field=>Object.freeze({...field,question:nativeAttunedClarityQuestion(field,legacy.locale)}))
 if(new Set(fields.map(f=>normalize(f.question))).size!==fields.length)invalid()
 return Object.freeze({...legacy,releaseId:edition,fields:Object.freeze(fields)})
}
export function nativeAttunedClarityInstruction(spec,coachId){
 if(!nativeAttunedClaritySupported(spec?.program,spec?.courseSessionId,coachId,spec?.locale,spec?.releaseId))invalid()
 const opening=attunedCoachingInstruction(coachId,spec.locale,'nonpersonal',{registeredCourse:true})
 return opening+'\nNATIVE COURSE CHECKPOINTS: do not ask any exact sample question until separate work permission is affirmatively answered. Explain the actual authored stage plan if asked. Cover the registered stage objectives in order; respond to the actual reply before asking one relevant question. Use the exact neutral question where capture requires it, with natural transitions and clarifications. Return to unresolved eligible objectives; never force a premature or refused field. Do not treat an opening reply as evidence. Respect skips and no personal scores or private details. Authored course stages: '+spec.stages.map(stage=>stage.label).join(' → ')+'. Questions (internal field identifiers are not spoken): '+spec.fields.map(f=>f.id+' = '+f.question).join(' | ')
}
// Opening captions are advisory and untrusted; this gate only prevents local
// sample capture before a separately observed affirmative work invitation.
// It is not a pre-playback guard, actual provider consent or verified credit.
export function createNativeAttunedOpeningGate(coachId,locale,{resumedIntro=false}={}){
 const s=attunedCoachingScenario(coachId,locale,'nonpersonal');if(!s)invalid()
 const yes=locale==='ru'?/^(?:да|давайте|конечно|хорошо|согласен|согласна|готов|готова|да с удовольствием|да давайте|да конечно|да пожалуйста|с удовольствием|хочу попробовать|попробуем|пойд[её]м|да хочу|да хочу попробовать|да готов|да готова)$/u:/^(?:yes|yes please|yes of course|yes gladly|yes let s try|sure|of course|okay|ok|i agree|i am ready|i would like to try|let s try|lets try|let[ ’]s go|lets go|sounds good)$/u
 const no=locale==='ru'?/^(?:нет|нет спасибо|не хочу|не сейчас|не готов|не готова|давайте не будем)$/u:/^(?:no|no thanks|not now|not ready|i don t want to)$/u
 // Count the observed work invitations only; the resumed intro has already
 // used one opening question for navigation. Never treat an old welcome,
 // worldview reply, topic, provisional caption or cursor as work permission.
 const limit=resumedIntro?1:2,q=normalize(s.permission)
 let invitations=0,pending=false,declined=false,ready=false
 function observe(turn){
  if(ready||declined)return
  if(turn?.interrupted||turn?.rejected||typeof turn?.text!=='string'){pending=false;return}
  const text=normalize(turn.text)
  if(turn.role==='coach'){
   pending=false
   if((text===q||text.endsWith(' '+q))&&(turn.text.match(/\?/g)||[]).length<=1){
    invitations++
    pending=invitations<=limit
   }
   return
  }
  if(turn.role!=='client'||!pending||!text)return
  pending=false
  // Preserve the distinction between a direct affirmative and a question,
  // quotation, conditional, or mixed answer.
  // Keep quote delimiters after fillers such as "ну"; only in-word
  // apostrophes belong to ordinary contractions, not quoted permission.
  if(/[?？¿«»“”"„'‘’]/u.test(turn.text.normalize('NFKC').replace(/(\p{L})['’](?=\p{L})/gu,'$1')))return
  const answer=locale==='ru'?text.replace(/^ну\s+/u,''):text
  if(no.test(answer)){declined=true;return}
  if(yes.test(answer)||(locale==='ru'&&/^(?:ок|окей|давайте начнем|давайте начнём|начнем|начнём|да окей)$/u.test(answer)))ready=true
 }
 return Object.freeze({observe,ready:()=>ready&&!declined,declined:()=>declined,resetBoundary:()=>{pending=false}})
}
