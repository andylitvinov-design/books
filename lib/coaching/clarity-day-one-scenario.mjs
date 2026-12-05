/** Basic Coaching measured goal outcome, 5 Dec 2026. Preserve pinned historic editions.
 * Method policy, not proof of delivery, consent, durable save or time.
 * Existing archived protocol IDs and six-gate opening remain compatible.
 */
export const CLARITY_DAY_ONE_VERSION='hh-clarity-day-one-v8-measured'
export const CLARITY_DAY_ONE_REVIEW_VERSION='hh-coach-course-review-day-one-v8-measured'
const L=(en,ru,es)=>Object.freeze({en,ru,es})
const F=(id,stage,question,alternative,capture,priority='optional')=>Object.freeze({id,stage,question,alternative,capture:Object.freeze(capture),priority,progressStage:stage==='verification'?'balance':stage})
const axes=Object.freeze({
 body_health:L('body and health','телом и здоровьем','tu cuerpo y salud'),
 emotional_wellbeing:L('emotional wellbeing','эмоциональным состоянием','tu bienestar emocional'),
 relationships:L('relationships','отношениями','tus relaciones'),
 career_business:L('career and business','работой и карьерой','tu carrera y trabajo'),
 finance:L('finances','финансовым положением','tus finanzas'),
 personal_growth:L('personal growth','личностным развитием','tu desarrollo personal'),
 lifestyle:L('lifestyle','образом жизни','tu estilo de vida'),
 meaning_purpose:L('meaning and purpose','смыслом и направлением жизни','el sentido y rumbo de tu vida')
})
export const CLARITY_DAY_ONE_AXES=Object.freeze(Object.keys(axes))
export const CLARITY_DAY_ONE_STAGES=Object.freeze([
 ['contact',L('Contact and continuity','Контакт и преемственность','Contacto y continuidad')],
 ['situation',L('Purpose and focus','Цель сессии и фокус','Propósito y enfoque')],
 ['balance',L('Life balance & verification','Баланс и перепроверка','Equilibrio y verificación')],
 ['needs',L('Priority, vision and goal','Приоритет, образ будущего и цель','Prioridad, visión y meta')],
 ['support',L('Paths, people and action','Пути, люди и действия','Caminos, personas y acción')],
 ['integration',L('Integration','Итоги','Integración')]
].map(([id,label])=>Object.freeze({id,label})))
export const CLARITY_DAY_ONE_BUDGETS=Object.freeze({
 short:Object.freeze([2.5,3,.5,4.5,7,2,.5]),
 normal:Object.freeze([2.5,3,.5,4.5,7,2,.5]),
 long:Object.freeze([2.5,3,.5,4.5,7,2,.5])
})
// These six optional ratings use identical targets and anchors in both phases.
// They are session self-reports, not diagnosis, achieved goals or life-balance changes.
const M=(id,stage,label,question)=>Object.freeze({...F(id,stage,question,question,['clientRating0to10'],'optional'),label,metric:true})
export const CLARITY_DAY_ONE_FIELDS=Object.freeze([
 F('invitation','contact',L('Would you like to have a coaching conversation?','Хотите, мы посвятим немного времени вам и тому, что сейчас важно?','¿Te gustaría conversar sobre lo que te importa?'),L('Would coaching be useful today?','Хотите сегодня немного поработать с коучем?','¿Te serviría una sesión hoy?'),['sessionConsent'],'core'),
 F('name','contact',L('How may I address you?','Как мне лучше к вам обращаться?','¿Cómo prefieres que te llame?'),L('What name feels comfortable?','Какое обращение вам комфортно?','¿Qué nombre te resulta cómodo?'),['preferredName']),
 F('continuity','contact',L('May I check our saved sessions so we do not start over?','Могу я обратиться к данным предыдущих встреч, чтобы не начинать сначала?','¿Puedo consultar las sesiones guardadas para no empezar de cero?'),L('Would you like to continue or discuss something new?','Хотите продолжить с прошлого пункта или обсудить новое?','¿Quieres continuar o hablar de algo nuevo?'),['historyConsent','providerConsent','previousOrNew','lastVerifiedFieldId','pendingFieldId','oldAnswers','revision','remainingSeconds'],'core'),
 F('confirmation','contact',L('Shall we begin?','Можем начать?','¿Empezamos?'),L('Are you ready to begin?','Готовы начать нашу коучинговую сессию?','¿Quieres comenzar?'),['startConsent'],'core'),
 F("situation","situation",L("Today we will clarify your goal through the life balance wheel and choose a real first step. What would you especially like to get from this conversation?","Сегодня мы проясним вашу цель через колесо жизненного баланса и найдём реальный первый шаг. Что вам особенно хотелось бы получить от этого разговора?","Hoy aclararemos tu meta a través de la rueda del equilibrio vital y elegiremos un primer paso real. ¿Qué te gustaría llevarte de esta conversación?"),L("Is there already a direction you want to explore?","Есть ли направление, которое вам уже хочется исследовать?","¿Hay algún rumbo que ya quieras explorar?"),["sessionIntent","existingGoal"],"optional"),
 M("goal_clarity_score_before","situation",L("Goal clarity before","Ясность цели до","Claridad de la meta inicial"),L("Before we explore your goal: How clearly do you understand what you want in your life right now (0 = not at all, 10 = completely)?","В начале нашей сессии: Насколько ясно вы сейчас понимаете, чего хотите в своей жизни (0 — совсем нет, 10 — полностью)?","Al inicio de la sesión: Cuánta claridad tienes ahora sobre lo que quieres en tu vida (0 = nada, 10 = por completo)?")),
 M("path_clarity_score_before","situation",L("Path clarity before","Ясность пути до","Claridad del camino inicial"),L("Before we explore your goal: How clearly do you understand how to move toward what you want (0 = not at all, 10 = completely)?","В начале нашей сессии: Насколько ясно вы сейчас понимаете, как приблизиться к желаемому (0 — совсем нет, 10 — полностью)?","Al inicio de la sesión: Cuánta claridad tienes ahora sobre cómo acercarte a lo que deseas (0 = nada, 10 = por completo)?")),
 M("action_readiness_score_before","situation",L("Readiness to act before","Готовность действовать до","Disposición a actuar inicial"),L("Before we explore your goal: How ready do you feel to take a first concrete step toward what you want (0 = not at all, 10 = completely)?","В начале нашей сессии: Насколько вы сейчас готовы сделать первый конкретный шаг к желаемому (0 — совсем нет, 10 — полностью)?","Al inicio de la sesión: Qué tan dispuesto te sientes ahora a dar un primer paso concreto hacia lo que deseas (0 = nada, 10 = por completo)?")),
 F('balance_consent','balance',L('Shall we look more broadly at your life and make a life balance map?','Предлагаю немного шире посмотреть на вашу жизнь и составить карту жизненного баланса. Хотите попробовать?','¿Te gustaría mirar tu vida más ampliamente y crear un mapa de equilibrio vital?'),L('Would a short life balance check-in be useful?','Хотите сделать короткий обзор жизненного баланса?','¿Te serviría una revisión breve de tu equilibrio vital?'),['methodConsent'],'core'),
 ...CLARITY_DAY_ONE_AXES.map(id=>F('outer_'+id,'balance',L('How satisfied are you with '+axes[id].en+' right now, from 0 to 10?','Насколько вы сейчас довольны '+axes[id].ru+' по шкале от 0 до 10?','¿Qué satisfacción tienes con '+axes[id].es+' del 0 al 10?'),L('What current rating would you give this area?','Какую текущую оценку вы бы поставили этой сфере?','¿Qué valoración actual darías a esta área?'),['axisId','current','source','observedAt','recorded','verified'],'profile')),
 F('balance_review','verification',L('Does this map reflect how you see your life?','Эта карта отражает ваше ощущение своей жизни или что-то стоит поправить?','¿Este mapa refleja cómo ves tu vida?'),L('Did I record this rating correctly?','Правильно ли я записал эту оценку?','¿Anoté correctamente esta valoración?'),['corrections','missingFields','verificationStatus'],'profile'),
 F("priority","needs",L("Looking at your life, which area would you most like to develop?","Если посмотреть на вашу жизнь в целом, какой её стороне вам сейчас хотелось бы уделить больше внимания?","Al mirar tu vida en conjunto, ¿qué área te gustaría desarrollar más?"),L("Which direction feels meaningful to you?","Какое направление вам сейчас особенно близко?","¿Qué rumbo te resulta especialmente significativo?"),["priorityId","clientObservation"],"core"),
 F("needs","needs",L("What would you most like to change in that area?","А каких изменений вам особенно хотелось бы в этой сфере?","¿Qué te gustaría cambiar especialmente en esa área?"),L("What would you like to have more room for?","Чему вам хотелось бы дать больше места?","¿A qué te gustaría dar más espacio?"),["desiredChange"],"core"),
 F("vision","needs",L("If you imagine a year has passed and things have developed well, what would you like your life to look like?","Если представить, что прошёл год и здесь произошли хорошие изменения, какой вам хотелось бы увидеть свою жизнь?","Si imaginas que ha pasado un año y las cosas han ido bien, ¿cómo te gustaría que fuera tu vida?"),L("Describe the future in words if imagining it is uncomfortable.","Если так удобнее, каким вы хотели бы видеть своё будущее в этой сфере?","Si te resulta más cómodo, ¿cómo describirías con palabras ese futuro?"),["desiredFuture"],"core"),
 F("why","needs",L("What matters most to you in that picture?","Что в этой картине для вас особенно ценно?","¿Qué es lo más valioso para ti en esa imagen?"),L("What makes that personally meaningful?","Почему это важно именно для вас?","¿Por qué es importante para ti?"),["meaning"],"optional"),
 F("goal","needs",L("What goal would bring you closer to that future?","Какую цель вам хотелось бы поставить, чтобы приблизиться к этой жизни?","¿Qué meta te acercaría a ese futuro?"),L("How would you phrase the goal in your own words?","Как бы вы сформулировали эту цель своими словами?","¿Cómo formularías esa meta con tus propias palabras?"),["goal"],"core"),
 F("success","needs",L("How will you know you are moving toward this goal?","По каким признакам вы поймёте, что приближаетесь к этой цели?","¿Cómo sabrás que te estás acercando a esa meta?"),L("What observable change would matter?","Какое заметное изменение будет для вас важным?","¿Qué cambio observable sería importante?"),["successCriterion"],"optional"),
 F("options","support",L("What possible ways of reaching your goal do you see?","Какие пути к этой цели вы уже сейчас видите?","¿Qué caminos posibles hacia esa meta ves?"),L("If you had more time and resources, what other possibilities might open up?","А если представить, что у вас больше времени и возможностей, какие ещё пути могли бы открыться?","Si tuvieras más tiempo y recursos, ¿qué otras posibilidades podrían abrirse?"),["pathways"],"core"),
 F("chosen_path","support",L("Which of these paths feels most realistic and attractive to you?","Какой из этих путей вам сейчас кажется наиболее привлекательным и реальным?","¿Cuál de esos caminos te parece más atractivo y realista?"),L("Which would you like to explore first?","Какой путь вам хотелось бы попробовать первым?","¿Cuál te gustaría explorar primero?"),["chosenPath"],"core"),
 F("people","support",L("Who might be able to help or support you along the way?","Есть ли люди, которые могли бы помочь вам на этом пути?","¿Hay personas que podrían apoyarte en ese camino?"),L("Is there someone you might ask for advice or support?","К кому вы могли бы обратиться за советом или поддержкой?","¿A quién podrías pedir consejo o apoyo?"),["supportPeople"],"core"),
 F("resources","support",L("What resources, knowledge or skills do you already have?","Какие знания, навыки или возможности у вас уже есть?","¿Qué recursos, conocimientos o habilidades tienes ya?"),L("What is already available to you?","На что вы уже можете опереться?","¿Con qué cuentas ya?"),["resources"],"optional"),
 F("obstacle","support",L("What might make this path more difficult?","Что может затруднить движение к этой цели?","¿Qué podría dificultar ese camino?"),L("What would you want to prepare for?","К чему вам стоит подготовиться?","¿Para qué te gustaría prepararte?"),["obstacles"],"optional"),
 F("next","support",L("What small, real action would you like to start with?","С какого небольшого, но реального действия вам хотелось бы начать?","¿Con qué acción pequeña y real te gustaría empezar?"),L("What could you do in the next few days?","Что вы могли бы сделать в ближайшие дни?","¿Qué podrías hacer en los próximos días?"),["firstAction"],"core"),
 F("timing","support",L("When would you like to take that step?","Когда вам было бы удобно сделать этот шаг?","¿Cuándo te gustaría dar ese paso?"),L("What day or condition would make that realistic?","Какой день или условие сделают это реальным?","¿Qué día o condición lo haría realista?"),["actionTime"],"core"),
 M("goal_clarity_score_after","integration",L("Goal clarity after","Ясность цели после","Claridad de la meta final"),L("After our conversation: How clearly do you understand what you want in your life right now (0 = not at all, 10 = completely)?","В конце нашей сессии: Насколько ясно вы сейчас понимаете, чего хотите в своей жизни (0 — совсем нет, 10 — полностью)?","Al final de la sesión: Cuánta claridad tienes ahora sobre lo que quieres en tu vida (0 = nada, 10 = por completo)?")),
 M("path_clarity_score_after","integration",L("Path clarity after","Ясность пути после","Claridad del camino final"),L("After our conversation: How clearly do you understand how to move toward what you want (0 = not at all, 10 = completely)?","В конце нашей сессии: Насколько ясно вы сейчас понимаете, как приблизиться к желаемому (0 — совсем нет, 10 — полностью)?","Al final de la sesión: Cuánta claridad tienes ahora sobre cómo acercarte a lo que deseas (0 = nada, 10 = por completo)?")),
 M("action_readiness_score_after","integration",L("Readiness to act after","Готовность действовать после","Disposición a actuar final"),L("After our conversation: How ready do you feel to take a first concrete step toward what you want (0 = not at all, 10 = completely)?","В конце нашей сессии: Насколько вы сейчас готовы сделать первый конкретный шаг к желаемому (0 — совсем нет, 10 — полностью)?","Al final de la sesión: Qué tan dispuesto te sientes ahora a dar un primer paso concreto hacia lo que deseas (0 = nada, 10 = por completo)?")),
 F("learning","integration",L("What became clearer for you today?","Что вам сегодня стало яснее?","¿Qué te ha quedado más claro hoy?"),L("What are you taking from this conversation?","Что вы забираете из сегодняшнего разговора?","¿Qué te llevas de esta conversación?"),["clientInsight"],"optional"),
 F("reviewed_summary","integration",L("Does this accurately reflect your own goal, chosen path and next step?","Это точно отражает вашу цель, выбранный путь и первый шаг?","¿Esto refleja fielmente tu meta, el camino elegido y el primer paso?"),L("What would you correct or add?","Что вам хотелось бы поправить или дополнить?","¿Qué corregirías o añadirías?"),["reviewed_summary","corrections","openFields"],"core"),
 F('homework_consent','integration',L('Would you like to explore the remaining questions in Daybook?','Хотите самостоятельно исследовать оставшиеся вопросы в Daybook?','¿Te gustaría explorar las preguntas pendientes en Daybook?'),L('Would you rather leave them for another session?','Предпочитаете оставить их для следующей встречи?','¿Prefieres dejarlas para otra sesión?'),['homeworkConsent','pendingFieldIds'])
])
const lang=l=>['en','ru','es'].includes(l)?l:'en'
export function clarityDayOneScenario(locale='en'){
 const k=lang(locale)
 return {version:CLARITY_DAY_ONE_VERSION,stages:CLARITY_DAY_ONE_STAGES.map(s=>({id:s.id,label:s.label[k]})),fields:CLARITY_DAY_ONE_FIELDS.map(f=>({...f,question:f.question[k],alternative:f.alternative[k],...(f.label?{label:f.label[k]}:{})}))}
}
// Review questions use actual accepted content. Homework remains separate,
// after a trusted timed ending. No additional provider grant.
export function clarityDayOneReviewOf(id){
 if(id==='balance_review')return CLARITY_DAY_ONE_AXES.map(axis=>'outer_'+axis)
 if(id==='reviewed_summary')return ['priority','needs','vision','why','goal','success','options','chosen_path','people','resources','obstacle','next','timing']
 return []
}
export function clarityDayOneGateFields(){
 return CLARITY_DAY_ONE_FIELDS.filter(f=>f.stage!=='contact'&&f.id!=='homework_consent').map(f=>{
  const reviewOf=clarityDayOneReviewOf(f.id)
  return {id:f.id,kind:reviewOf.length?'review':f.id==='balance_consent'?'consent':'text',
   ...(f.id.startsWith('outer_')||f.id==='balance_review'?{requiresConsent:'balance_consent'}:{}),
   ...(reviewOf.length?{reviewOf}:{})}
 });
}
// Exact owner-approved active-time navigation. Keep six existing progress groups
// so old renderers can display the new version without reinterpreting old runs.
const windows=Object.freeze([
 ['purpose','situation',150],['balance','balance',330],['verification','verification',360],
 ['priority','needs',450],['vision','needs',630],['paths','support',780],
 ['people','support',930],['action','support',1050],['measurement','integration',1140],['integration','integration',1170],['reserve','reserve',1200]
])
export function clarityDayOneTimebox(elapsedSeconds){
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0)return {stage:'contact',progressStage:'contact',window:'contact',remaining:null,close:false,noNewTopic:false}
 const [window,stage]=windows.find(([, ,end])=>elapsedSeconds<end)||['ended','ended']
 return {stage,window,progressStage:stage==='verification'?'balance':stage==='reserve'||stage==='ended'?'integration':stage,remaining:Math.max(0,1200-elapsedSeconds),close:elapsedSeconds>=1050,noNewTopic:elapsedSeconds>=1050}
}
const terminal=new Set(['confirmed','skipped_by_client'])
const core=['priority','needs','goal','success','options','chosen_path','people','next','timing','reviewed_summary']
// Accept only trusted server-projected rows in future ledger integration.
// History alone never establishes method consent for a new logical session.
export function clarityDayOneGapPlan({rows=[],elapsedSeconds=null,methodConsent='unknown',pace='normal',timedEnd=false}={}){
 const map=new Map((Array.isArray(rows)?rows:[]).filter(r=>r&&typeof r.id==='string').map(r=>[r.id,r]))
 const fields=CLARITY_DAY_ONE_FIELDS.filter(f=>f.stage!=='contact')
 const status=id=>map.get(id)?.status||'not_explored'
 const open=fields.filter(f=>!terminal.has(status(f.id)))
 const t=clarityDayOneTimebox(elapsedSeconds,pace)
 const consent=methodConsent==='accepted'&&status('balance_consent')==='confirmed'?'accepted':['declined','deferred'].includes(methodConsent)?methodConsent:'unknown'
 const allowed=f=>f.id!=='homework_consent'&&(f.stage==='verification'||f.id.startsWith('outer_')?consent==='accepted':true)&&(f.id==='balance_consent'?consent==='unknown':true)
 const choose=ids=>ids.map(id=>open.find(f=>f.id===id&&allowed(f))).find(Boolean)||null
 let next=null
 if(t.stage!=='contact'&&t.stage!=='ended'){
  if(t.window==='measurement')next=choose(['goal_clarity_score_after','path_clarity_score_after','action_readiness_score_after','reviewed_summary'])
  else if(t.close)next=choose(['reviewed_summary','learning'])
  else if(['balance','verification'].includes(t.window)&&consent==='unknown')next=choose(['balance_consent'])
  else if(t.window==='balance'&&consent==='accepted')next=open.find(f=>f.id.startsWith('outer_')&&allowed(f))||choose(['balance_review'])
  else if(t.window==='verification'&&consent==='accepted')next=open.find(f=>f.id.startsWith('outer_')&&status(f.id)==='needs_confirmation')||choose(['balance_review'])
  const priorities={
   purpose:['situation','goal_clarity_score_before','path_clarity_score_before','action_readiness_score_before','balance_consent'],balance:['priority','needs'],verification:['priority','needs'],
   priority:['priority','needs','vision'],vision:['vision','goal','success','why'],
   paths:['options','chosen_path'],people:['people','resources','obstacle'],
   action:['next','timing']
  }
  if(!next&&!t.close)next=choose(priorities[t.window]||[])
 }
 // No homework from an elapsed-time hint, pause or disconnected client.
 const homework=timedEnd===true?open.filter(f=>allowed(f)&&!f.metric&&!['balance_consent','balance_review','reviewed_summary'].includes(f.id)).map(f=>f.id):[]
 return {version:CLARITY_DAY_ONE_VERSION,...t,nextFieldId:next?.id||null,confirmed:fields.filter(f=>status(f.id)==='confirmed').map(f=>f.id),unresolved:open.map(f=>f.id),coreMissing:core.filter(id=>status(id)!=='confirmed'),homeworkCandidates:homework}
}
export function clarityDayOneBalanceSummary(rows=[]){
 const known=CLARITY_DAY_ONE_AXES.flatMap(axis=>{
  const n=rows.find(r=>r.id==='outer_'+axis&&r.status==='confirmed')?.current
  return Number.isInteger(n)&&n>=0&&n<=10?[{axis,current:n}]:[]
 })
 const min=known.length?Math.min(...known.map(x=>x.current)):null,max=known.length?Math.max(...known.map(x=>x.current)):null
 return {coverage:known.length,total:8,known,lowest:known.filter(x=>x.current===min).map(x=>x.axis),highest:known.filter(x=>x.current===max).map(x=>x.axis),priority:null}
}
export const COACH_SHARED_SESSION_FLOW='Shared flow: consented continuity, intelligent missing-data interview, explicit permission before proposed method, method execution, verification of unclear or incomplete data, client-owned insight, available support, integration. Never repeat confirmed current facts, force every field, or treat prior memory, model answers, skipped fields or time as proof of completion. Use the selected course method. Follow the live dialogue first and the session timecodes as a navigation plan, not a questionnaire or proof of progress. Acknowledge the latest answer or answer the client’s question first; then, when natural, bridge to one still-relevant unanswered checkpoint in the current time window. If the client already answered a later checkpoint, retain it for verification and do not ask it again unnecessarily. When a window is ending, shorten optional exploration and gently transition to the next priority; carry unfinished fields forward as open, never rush, interrupt or fabricate evidence. Safety, refusal, correction and consent take precedence over the clock. Use cumulative active time only, never wall time, estimated turns or a reset on coach change. If time is unknown, follow the approved sequence without asserting a minute. Pauses and disconnection are not completion.'
const goalIntro=L('Today our aim is to clarify a goal that matters to you. We will look at your life balance and find a real first step.','Сегодня наша задача — прояснить цель, которая действительно важна для вас. Мы посмотрим на колесо жизненного баланса и найдём реальный первый шаг.','Hoy nuestra meta es aclarar un objetivo que te importe. Miraremos el equilibrio de tu vida y encontraremos un primer paso real.')
const dreamsBridge=L('If you would like to explore this direction more deeply, Dreams Coaching is a six-session program for imagining and designing your future. You can explore its details.','Если вам захочется глубже исследовать это направление, у нас есть Dreams Coaching — шесть сессий по визуализации и проектированию будущего. Можно познакомиться с программой подробнее.','Si quieres explorar este rumbo más a fondo, Dreams Coaching es un programa de seis sesiones para imaginar y diseñar tu futuro. Puedes consultar sus detalles.')
export function clarityDayOneModelGuidance(locale='en'){
 const p=clarityDayOneScenario(locale),k=lang(locale)
 return [
  'Basic Coaching / Clarity Day 1 measured goal edition, 20 active minutes. Say the purpose in the first session turn before asking a question: '+goalIntro[k]+' Preserve authoritative opening gates and separate permission; do not repeat already answered questions or start the clock from AI speech.',
  'Nine phases: 0–2:30 purpose, focus and three optional baseline scores; 2:30–6:00 wheel (last 30 sec verification only if needed); 6–7:30 priority; 7:30–10:30 vision, goal and observable criterion; 10:30–13 pathways and choice; 13–15:30 people/resources/obstacles; 15:30–17:30 concrete next action and date; 17:30–19 same three optional scores after; 19–20 reviewed outcome and optional Dreams Coaching. These are navigation hints, not proof or a questionnaire. Client speaks most. Acknowledge the actual answer warmly, then ask ONE question and wait. On silence clarify the same question; do not move on or invent an answer. Reflect back only verified facts. If behind shorten optional detail, never omit a feasible path and first action merely to promote a course.',
  'Explain the three brief self-ratings as optional, not a test or diagnosis. Ask each exact authored before question once during the opening active window, one at a time; wait and record only an explicit confirmed integer 0–10. Never reconstruct a baseline after exploration. At 17:30 ask the corresponding exact after questions with the same anchors; missing baseline stays missing. A lower or equal score is valid. Do not ask all eight life areas again. Do not coach toward a high score or infer improvement from tone, time, or the plan. If a rating is unclear ask once, accept skip; preserve time for a useful review.',
  'Before any balance questions ask permission and wait for a clear yes. Reuse only authorized, confirmed current scores; ask one 0–10 rating per unknown canonical axis, never infer or require all eight. No/later or a partial wheel is valid. The lowest score is not automatically the priority. Choose the client\'s desired area; if the client already has a goal, use it as a starting point.',
  'Invite the client to describe a possible future in words or imagine an ordinary future day only if comfortable. Distinguish dream, personally meaningful goal, observable success and real-world limits. Explore multiple paths where possible; if stuck, use the hypothetical more time/resources question. Choose a path, identify actual people/support and available resources, and agree a concrete feasible action and when. Do not invent helpers, commitments, plans or outcomes. A client may defer or skip any item.',
  'At 19:00 summarize the client-confirmed priority, goal, success criterion, chosen path, people/support and action/date; ask whether the summary is accurate and wait. A confirmed first step is a plan, not an action already completed. If the goal remains unclear, offer an exploratory next step without forcing a goal. Never treat positive score changes as proof of achievement. Only after a useful result and its confirmation, offer an optional, non-pressuring bridge: '+dreamsBridge[k]+' Do not imply enrollment, payment, availability or transfer of private data. If the goal or action remains open, honestly name it as open and do not substitute a sales pitch. Homework requires trusted timed end and separate consent. No new deep topic after 17:30.',
  'Scenario checkpoints, one at a time: '+p.fields.filter(f=>f.stage!=='contact'&&f.id!=='homework_consent').map(f=>f.id+' ['+f.stage+']: '+f.question+' (capture '+f.capture.join(', ')+')').join(' | ')
 ].join('\n')
}
export function clarityDayOneTimeGuidance(elapsedSeconds){
 const t=clarityDayOneTimebox(elapsedSeconds)
 if(t.stage==='contact')return ' Basic Coaching: state the goal-clarification purpose and wait for explicit start.'
 if(t.stage==='ended')return ' Basic Coaching: time limit reached; use trusted closing, never mark an unfinished field complete.'
 const guidance={
  purpose:'0–2:30 purpose, focus and three optional baseline scores; ask the exact before questions before the wheel and never backfill.',
  balance:'2:30–5:30 wheel; ask permission and wait before any score. Reuse confirmed scores; one unknown axis at a time.',
  verification:'5:30–6:00 verify only unclear ratings; respect a partial wheel.',
  priority:'6–7:30 min: choose the client-owned priority and desired change, not the lowest score automatically.',
  vision:'7:30–10:30 min: desired future, client-owned goal and observable success criterion.',
  paths:'10:30–13 min: explore alternative pathways and choose one feasible path.',
  people:'13–15:30: people and available support, resources, obstacle if useful.',
  action:'15:30–17:30: first concrete action and when; prioritize this over optional detail.',
  measurement:'17:30–19:00: ask the three exact after scores individually; never invent or backfill a before score. Leave gaps open and preserve summary time.',
  integration:'19:00–19:30: summarize actual goal, path, people and action/date; wait for confirmation.',
  reserve:'19:30–20:00: after useful confirmed results only, optionally mention six-session Dreams Coaching; no pressure.'
 }
 return ' Basic Coaching: '+guidance[t.window]+' Acknowledge the last answer; ask one question and wait. Time hint only.'
}
