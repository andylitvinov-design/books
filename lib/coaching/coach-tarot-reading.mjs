import {tarotTopic,TAROT_CARDS,readTarotCheckpointAnswer,readTarotDiscussion} from './coach-tarot-catalog.mjs'
import {TAROT_REQUEST_FIELD_ID,TAROT_SELECTION_FIELD_ID,TAROT_REFLECTION_FIELD_ID} from './coach-tarot-session-id.mjs'

const rowFor=(rows,id)=>Array.isArray(rows)?rows.find(r=>r?.id===id):null
// These are visible draft suggestions only. Never take the last utterance
// (often the spread count or "yes") as the question.
export function tarotQuestionForPicker(rows,turns,openingEnd){
 const row=rowFor(rows,TAROT_REQUEST_FIELD_ID)
 if(!row||!['confirmed','needs_confirmation'].includes(row.status)||row.pending||
    !Number.isInteger(row.turnIndex)||row.turnIndex<=openingEnd)return ''
 const turn=turns?.[row.turnIndex]
 if(turn?.role!=='user'||turn.interim||turn.unanswered||turn.recognitionUncertain||
    typeof turn.content!=='string'||turn.content.trim()!==row.quote)return ''
 return row.quote
}

// The action depends on the actual guidance card (fourth in a five-card spread).
// These are invitations, not additional facts collected from the client.
const options={
 fool:['Попробуйте что-то в небольшом масштабе.','Try a small experiment.','Haz una pequeña prueba.'],
 magician:['Начните с инструмента, которым уже владеете.','Start with a skill you already have.','Empieza con una habilidad que ya tienes.'],
 'high-priestess':['Дайте себе время услышать то, что пока трудно выразить словами.','Give yourself time to notice what is still hard to put into words.','Date tiempo para notar lo que aún cuesta expresar.'],
 empress:['Выберите одну идею, которую хочется вырастить.','Choose an idea you would like to nurture.','Elige una idea que te gustaría cultivar.'],
 emperor:['Обозначьте одну важную для вас границу.','Name one boundary that matters to you.','Define un límite importante para ti.'],
 hierophant:['Вспомните, чей опыт может вам помочь.','Consider whose experience could help you.','Piensa en alguien cuya experiencia te ayude.'],
 lovers:['Сверьте выбор с тем, что вам особенно дорого.','Check your choice against what you value most.','Compara tu elección con lo que más valoras.'],
 chariot:['Наметьте ближайшую цель, которая зависит от вас.','Pick a near-term goal within your control.','Fija una meta cercana que dependa de ti.'],
 strength:['Попробуйте двигаться мягче, сохраняя свою позицию.','Try a gentler approach while holding your ground.','Prueba un enfoque más suave sin ceder tu posición.'],
 hermit:['Дайте себе немного тишины для собственного ответа.','Make space for your own answer in a moment of quiet.','Busca un momento de silencio para escuchar tu respuesta.'],
 'wheel-of-fortune':['Отделите то, что можно изменить, от внешних обстоятельств.','Separate what you can change from what is outside your control.','Distingue lo que puedes cambiar de las circunstancias externas.'],
 justice:['Взвесьте последствия для обеих сторон.','Consider the consequences for both sides.','Considera las consecuencias para ambas partes.'],
 'hanged-man':['Попробуйте посмотреть на ситуацию глазами другого человека.','Consider how someone else might see the situation.','Mira la situación desde el punto de vista de otra persona.'],
 death:['Подумайте, что уже исчерпало себя и что хочется сохранить.','Notice what has run its course and what you want to keep.','Piensa en lo que ha llegado a su fin y en lo que quieres conservar.'],
 temperance:['Поищите промежуточный вариант, который можно проверить.','Look for a middle ground you can test.','Busca una opción intermedia que puedas probar.'],
 devil:['Проверьте, где привычка сужает выбор.','Notice where a habit might narrow your choices.','Observa si una costumbre limita tus opciones.'],
 tower:['Проверьте одно допущение, на котором держится решение.','Test one assumption behind your decision.','Revisa una suposición en la que basas tu decisión.'],
 star:['Назовите один признак того, что вы движетесь в желанную сторону.','Name one sign of progress toward what you hope for.','Identifica una señal de avance hacia lo que deseas.'],
 moon:['Разделите то, что точно знаете, и то, что пока предполагаете.','Separate what you know from what you are imagining.','Separa lo que sabes de lo que imaginas.'],
 sun:['Заметьте, что приносит вам радость и ясность.','Notice what brings you joy and clarity.','Observa qué te aporta alegría y claridad.'],
 judgement:['Вспомните, чему научила вас похожая ситуация.','Recall what a similar experience taught you.','Recuerda qué aprendiste en una situación parecida.'],
 world:['Определите, что для вас будет означать завершение этого этапа.','Define what would bring this chapter to a close.','Define qué daría cierre a esta etapa.'],
 wands:['Проверьте, на что у вас сейчас есть силы.','Notice where you have energy to act.','Observa para qué tienes energía ahora.'],
 cups:['Попробуйте назвать своё чувство и стоящую за ним потребность.','Try naming your feeling and the need behind it.','Intenta nombrar tu emoción y la necesidad que hay detrás.'],
 swords:['Проверьте одну мысль, которая влияет на ваш выбор.','Examine one thought influencing your choice.','Examina una idea que influye en tu elección.'],
 pentacles:['Оцените, сколько времени и ресурсов вы готовы вложить.','Consider how much time and effort you want to invest.','Valora el tiempo y los recursos que puedes dedicar.']
}
const copy={
 ru:{
  start:'Посмотрим на ваш вопрос',lead:'Одна из возможных трактовок.',
  step:'Можно выбрать одно небольшое действие, которое даст вам больше ясности.',
  work:'Можно проверить эту мысль в деле, например обсудить одну конкретную задачу до принятия решения.',
  bond:'Можно начать с разговора о своих потребностях и услышать ответ другого человека.',
  choice:'Можно сравнить два варианта и выбрать маленький обратимый шаг.',
  ask:'Что из этого ближе всего к вашей ситуации?',
  missing:'Без подтверждённых вопроса и карт оставим трактовку открытой. Вы можете уточнить ответ или пропустить этот пункт.'
 },
 en:{
  start:'Let’s look at your question',lead:'Here is one possible reading.',
  step:'You could choose one small action that would give you more clarity.',
  work:'You could test this idea by discussing one specific responsibility before committing.',
  bond:'You could start by naming a need and making room for the other person’s response.',
  choice:'You could compare two options and try one small reversible step.',
  ask:'Which part feels closest to your situation?',
  missing:'Without a confirmed question and cards, the reading stays open. You can correct an answer or skip this step.'
 },
 es:{
  start:'Volvamos a tu pregunta',lead:'Esta es una posible lectura.',
  step:'Puedes elegir una pequeña acción que te ayude a ver la situación con más claridad.',
  work:'Puedes poner a prueba esta idea hablando sobre una tarea concreta antes de decidir.',
  bond:'Puedes empezar expresando una necesidad y escuchando la respuesta de la otra persona.',
  choice:'Puedes comparar dos opciones y probar un paso pequeño y reversible.',
  ask:'¿Qué parte refleja mejor tu situación?',
  missing:'Sin una pregunta y cartas confirmadas, dejamos abierta la lectura. Puedes corregir una respuesta u omitir este paso.'
 }
}
// Local-only support for the reviewed form and the existing offline path.
// This interpretation never becomes a quoted client answer or proof of delivery.
function reading(topic,selection,locale){
 const t=copy[locale]
 const guidance=selection.cards[selection.cards.length===5?3:selection.cards.length-1]
 const card=TAROT_CARDS.find(c=>c.id===guidance.id)
 const suggestion=options[card.suit||card.id.slice(6)]?.[{ru:0,en:1,es:2}[locale]]||t.step
 const lines=selection.cards.map(({id,title,position})=>{
  const meaning=TAROT_CARDS.find(c=>c.id===id).meaning[locale]
  return position+' · '+title+'. '+meaning
 })
 const step=/(работ|карьер|бизнес|ваканси|професси|проект|\b(?:jobs?|work|career|business|projects?|trabajo|empleo|carrera|negocio|proyecto)\b)/iu.test(topic)?t.work:
  /(отношени|партн[её]р|любов|семь|\b(?:partner|love|relationship|family|amor|pareja|familia)\b|relación)/iu.test(topic)?t.bond:
  /(выб|решить|решени|\b(?:choose|choice|decide|decision|elegir|decidir)\b|decisión)/iu.test(topic)?t.choice:''
 return [t.start+' «'+topic+'»',t.lead,...lines,suggestion,step].filter(Boolean).join('\n')
}
export function tarotGateReading(rows,prompt,locale){
 if(prompt?.kind!=='answer'||prompt.fieldId!==TAROT_REFLECTION_FIELD_ID||!Object.hasOwn(copy,locale))return null
 const question=rowFor(rows,TAROT_REQUEST_FIELD_ID),cards=rowFor(rows,TAROT_SELECTION_FIELD_ID)
 const quote=cards?.status==='confirmed'?cards.quote:null
 const dialogue=readTarotDiscussion(quote,locale)
 const sameTopic=dialogue?.topic&&question?.quote&&tarotTopic(question.quote)===dialogue.topic
 const selection=readTarotCheckpointAnswer(quote,locale)||(sameTopic&&dialogue.selection)
 if(question?.status!=='confirmed'||!question.quote?.trim()||!selection)return {text:copy[locale].missing,available:false}
 return {text:reading(question.quote,selection,locale),available:true}
}
export function tarotOfflineReply(message,locale){
 const draft=readTarotDiscussion(message,locale)
 if(!draft?.topic)return null
 let reflection=reading(draft.topic,draft.selection,locale)
 // Keep every card and the closing question within the offline reply budget.
 if(reflection.length+copy[locale].ask.length+1>900)reflection=reading(draft.topic.slice(0,100)+'…',draft.selection,locale)
 return {reflection,question:copy[locale].ask,mode:'offline'}
}
