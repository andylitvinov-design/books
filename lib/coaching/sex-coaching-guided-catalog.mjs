import {SEX_COACHING_CURRICULUM_VERSION,SEX_COACHING_TRACKS,SEX_COACHING_AXES,SEX_COACHING_RESOURCE_OUTLINES} from './sex-coaching-curriculum.mjs'
import {SEX_GUIDED_PREFIX} from './sex-coaching-guided-flow.mjs'
import {eroticFantasiesPracticum,EROTIC_FANTASIES_PRACTICUM_VERSION} from './erotic-fantasies-practicums.mjs'
// Bundled author-owned reference content, ONLY for the explicit guest route.
// It is never added to the DB/private coaching catalog, AI course registry,
// generic recommendations, saved protocol or provider admission.
export const SEX_GUIDED_VERSION='hh-sex-guest-guided-v1-20261210'
const L=(en,ru,es)=>({en,ru,es})
const langs=['en','ru','es']
const label=(id,en,ru,es)=>({id,label:L(en,ru,es)})
const tags=['sexuality','intimacy','consent','boundaries']
const modelKey='hh_sex_guided_guest_reference_v1'
const copy={
 reflection:L('Private reflection','Личная рефлексия','Reflexión privada'),
 before:L('Before the session · optional','До занятия · добровольно','Antes de la sesión · opcional'),
 after:L('After the session · optional','После занятия · добровольно','Después de la sesión · opcional'),
 permission:L('Your choice · optional practice','Ваш выбор · добровольная практика','Tu elección · práctica opcional'),
 permissionQuestion:L('Would you like to try the optional neutral practice? You can stop at any time.','Хотите попробовать добровольную нейтральную практику? Остановиться можно в любой момент.','¿Quieres probar la práctica neutra opcional? Puedes parar en cualquier momento.'),
 practice:L('Practice and reflection','Практика и рефлексия','Práctica y reflexión'),
 practiceQuestion:L('Take your time. After the practice, if you choose, mark how it felt.','Не спешите. После практики при желании отметьте, как она ощущалась.','Tómate tu tiempo. Tras la práctica, si quieres, indica cómo te sentiste.'),
 review:L('Integration','Интеграция','Integración'),
 reviewQuestion:L('Would you prefer a small self-chosen next step, more reflection, or a pause?','Что вы предпочтёте: небольшой выбранный вами шаг, дальнейшее размышление или паузу?','¿Prefieres un pequeño paso elegido por ti, más reflexión o una pausa?'),
 clarity:L('Clarity about this topic','Ясность в этой теме','Claridad sobre este tema'),
 comfort:L('Present comfort','Текущий комфорт','Comodidad actual'),
 ratingClarity:L('How clear is your understanding of this topic now? 0 — not clear at all, 10 — fully clear.','Насколько вам сейчас ясна эта тема? 0 — совсем не ясна, 10 — полностью ясна.','¿Qué tan claro tienes este tema ahora? 0 — nada claro, 10 — totalmente claro.'),
 ratingComfort:L('How comfortable do you feel right now? 0 — not comfortable, 10 — fully comfortable.','Насколько комфортно вы чувствуете себя сейчас? 0 — совсем некомфортно, 10 — полностью комфортно.','¿Qué tan cómodo/a te sientes ahora? 0 — nada cómodo/a, 10 — totalmente cómodo/a.'),
 ratingAxis:L('How satisfied are you with this area? 0 — not satisfied, 10 — fully satisfied.','Насколько вас устраивает эта сфера? 0 — совсем не устраивает, 10 — полностью устраивает.','¿Qué tan satisfecho/a estás con esta área? 0 — nada satisfecho/a, 10 — totalmente satisfecho/a.'),
 resourceOpen:L('Find a comfortable ordinary position, or simply look at a neutral object. Keep breathing normally. You may leave your eyes open.','Найдите удобное обычное положение или просто посмотрите на нейтральный предмет. Дышите естественно. Глаза можно оставить открытыми.','Busca una postura cotidiana cómoda o mira un objeto neutro. Respira con naturalidad. Puedes mantener los ojos abiertos.'),
 resourcePause:L('Pause for as long as feels comfortable. There is no need to achieve a special state. If discomfort increases, stop.','Сделайте паузу на столько, на сколько вам удобно. Особого состояния достигать не нужно. Если дискомфорт растёт, остановитесь.','Haz una pausa mientras te resulte cómodo. No necesitas alcanzar un estado especial. Si aumenta el malestar, detente.'),
 resourceClose:L('Return attention to the room, notice one ordinary detail, and choose whether to finish now.','Верните внимание к окружающему пространству, заметьте одну обычную деталь и решите, хотите ли закончить.','Vuelve a prestar atención a la habitación, observa un detalle cotidiano y decide si quieres terminar.'),
 resourceOutcome:L('Optional neutral resource practice; no required outcome.','Добровольная нейтральная ресурсная практика; обязательного результата нет.','Práctica neutra de recursos opcional; sin resultado obligatorio.'),
}
const reflectionChoices=[label('reflected','I reflected privately','Я обдумал(а) это для себя','Lo he reflexionado en privado'),label('unsure','I need more time','Мне нужно больше времени','Necesito más tiempo')]
const permissionChoices=[label('allow','Yes, I choose this practice','Да, я выбираю эту практику','Sí, elijo esta práctica'),label('decline','No, continue without it','Нет, продолжить без неё','No, continuar sin ella')]
const practiceChoices=[label('comfortable','Comfortable','Комфортно','Cómodo/a'),label('neutral','No particular change','Без заметных изменений','Sin cambios destacables'),label('stopped','I stopped the practice','Я остановил(а) практику','He detenido la práctica')]
const reviewChoices=[label('step','A small step','Небольшой шаг','Un pequeño paso'),label('reflect','More reflection','Ещё поразмышлять','Más reflexión'),label('pause','A pause','Пауза','Una pausa')]
const model={modelKey,name:L('Sex Coaching · individual self-reflection 18+','Sex Coaching · индивидуальная саморефлексия 18+','Sex Coaching · reflexión individual 18+'),focus:L('Private, non-explicit educational reflections without an AI or microphone.','Приватные образовательные размышления без интимных подробностей, AI и микрофона.','Reflexión educativa privada, sin detalles explícitos, IA ni micrófono.'),selectionComment:copy.resourceOutcome,caution:copy.resourceOutcome}
function question(id,stepKey,prompt,stageTitle,choices,extra={}){
 return {id,stepKey,prompt,stageTitle,reflection:null,type:'single_choice',required:false,choices,...extra}
}
function scale(id,metricId,metricLabel,phase,prompt){
 return question(id,'scale',prompt,copy[phase],null,{type:'scale_0_10',guidedKind:'measure',metric:{id:metricId,label:metricLabel,phase}})
}
function paired(id,metricId,metricLabel,prompt,phase){
 return scale(id+'_'+metricId+'_'+phase,metricId,metricLabel,phase,prompt)
}
function axisRating(axis){
 return Object.fromEntries(langs.map(lang=>[lang,axis.label[lang]+'. '+copy.ratingAxis[lang]]))
}
function lessonMeasures(item,phase){
 if(item.id==='sex_express_01')return SEX_COACHING_AXES.map(a=>paired(item.id,a.id,a.label,axisRating(a),phase))
 const resource=item.kind==='resource'
 return [paired(item.id,resource?'comfort':'clarity',resource?copy.comfort:copy.clarity,resource?copy.ratingComfort:copy.ratingClarity,phase)]
}
const items=[
 ...SEX_COACHING_TRACKS.flatMap(track=>track.sessions.map(s=>({...s,minutes:track.minutes,kind:'lesson',trackId:track.id}))),
 ...SEX_COACHING_RESOURCE_OUTLINES.map(r=>({...r,kind:'resource',trackId:'sex_resources',focus:copy.resourceOutcome,questions:[],outcome:copy.resourceOutcome,
   practice:Object.fromEntries(langs.map(lang=>[lang,[copy.resourceOpen[lang],r.practice[lang],copy.resourcePause[lang],copy.resourceClose[lang]].join('\n\n')]))}))
]
const byId=new Map(items.map(i=>[i.id,i]))
export const SEX_GUIDED_IDS=Object.freeze(items.map(i=>i.id))
export function sexGuidedSchemeKey(id){
 return byId.has(id)?SEX_GUIDED_PREFIX+id+'_v1':null
}
export function sexGuidedHref(locale,id){
 const key=sexGuidedSchemeKey(id)
 return key&&langs.includes(locale)?'/'+locale+'/coaching/sessions?start='+key:null
}
function project(item){
 const id=item.id,consentId=id+'_practice_consent'
 const original=item.questions.map(q=>question(q.id,'reflection',q.text,copy.reflection,
  q.id==='sex_express_01_q3'?SEX_COACHING_AXES.map(a=>({id:a.id,label:a.label})):reflectionChoices,
  {guidedKind:'reflection'}))
 const practicum=item.trackId==='erotic_fantasies'?eroticFantasiesPracticum(id):null
 const review=question(id+'_integration','review',copy.reviewQuestion,copy.review,reviewChoices,{guidedKind:'review'})
 return {schemeKey:sexGuidedSchemeKey(id),modelKey,name:item.title,result:item.outcome,style:'reflective',minutes:item.minutes,tags,
  requiredCustomPlan:false,guidedVersion:SEX_GUIDED_VERSION,curriculumVersion:SEX_COACHING_CURRICULUM_VERSION,
  scenarioId:id,trackId:item.trackId,questions:[
   ...lessonMeasures(item,'before'),...original,
   question(consentId,'consent',copy.permissionQuestion,copy.permission,permissionChoices,{guidedKind:'consent'}),
   question(id+'_practice','practice',copy.practiceQuestion,copy.practice,practiceChoices,{guidedKind:'practice',requiresConsent:consentId,guidedPractice:practicum||item.practice,...(practicum?{practicumVersion:EROTIC_FANTASIES_PRACTICUM_VERSION}:{})}),
   review,...lessonMeasures(item,'after')
  ]}
}
export function sexGuidedEntry(query){
 // No account, coach, external provider, prior context, or free-form question
 // can be smuggled into this direct educational launch.
 if(!query||Object.keys(query).length!==1||typeof query.start!=='string')return null
 const item=items.find(i=>sexGuidedSchemeKey(i.id)===query.start)
 if(!item)return null
 const scheme=project(item)
 return {scheme,catalog:{version:SEX_GUIDED_VERSION,models:[model],schemes:[scheme],signals:[]}}
}
