// Immutable six-gate wording used by the November Clarity releases.
import {COACH_PERSONALITY_OPENING_QUESTIONS} from './personas.mjs'
import {GENIE_OPENING_QUESTIONS} from './genie.mjs'
export {COACH_PERSONALITY_OPENING_QUESTIONS,GENIE_OPENING_QUESTIONS}
export const COACH_OPENING_IDS=Object.freeze(['invitation','name','continuity','focus','feelings','confirmation'])
const C=(en,ru,es)=>Object.freeze({en,ru,es})
export const base=Object.freeze({
 invitation:C([
  'Would you like to have a coaching session with me today?',
  'Shall we spend some time in a coaching session together today?',
  'Would you be comfortable trying a session together now?',
  'Do you want to begin a coaching conversation with me today?'
 ],[
  'Хотите сегодня провести со мной коучинговую сессию?',
  'Давайте проведём сегодня небольшую коучинговую сессию?',
  'Хотите попробовать сессию вместе со мной прямо сейчас?',
  'Вы согласны начать сегодня нашу коучинговую беседу?'
 ],[
  '¿Te gustaría tener una sesión de coaching conmigo hoy?',
  '¿Te apetece dedicar un rato a una sesión juntos?',
  '¿Te sentirías cómodo probando una sesión ahora?',
  '¿Quieres comenzar nuestra conversación de coaching hoy?'
 ]),
 name:C([
  'What name would you like me to use for you?',
  'How may I address you?',
  'What should I call you during our conversation?',
  'Would you prefer a first name, nickname, or another way to address you?'
 ],[
  'Как мне вас называть?',
  'Как я могу к вам обращаться?',
  'Какое имя вам комфортно слышать в нашем разговоре?',
  'Предпочитаете имя, псевдоним или другое обращение?'
 ],[
  '¿Cómo te gustaría que te llamara?',
  '¿Cómo puedo dirigirme a ti?',
  '¿Qué nombre prefieres que use en nuestra conversación?',
  '¿Prefieres tu nombre, un apodo u otra forma de llamarte?'
 ]),
 continuity:C([
  'Would you like to continue the topic from last time, or begin a new one?',
  'Shall we pick up our previous conversation, or start fresh today?',
  'Does our earlier topic still matter, or would you rather choose a new subject?',
  'Do you prefer to revisit the previous session or explore something new?'
 ],[
  'Продолжим тему прошлой сессии или начнём новую?',
  'Вернёмся к прошлому разговору или сегодня начнём с чистого листа?',
  'Прежняя тема ещё актуальна или вы хотите выбрать новую?',
  'Что предпочтительнее: продолжить прошлую сессию или исследовать новую тему?'
 ],[
  '¿Quieres retomar el tema de la sesión anterior o empezar uno nuevo?',
  '¿Seguimos nuestra conversación pasada o comenzamos de cero hoy?',
  '¿Sigue importando el tema anterior o prefieres otro?',
  '¿Te gustaría volver a la última sesión o explorar algo nuevo?'
 ]),
 focus:C([
  'Do you already have a specific goal, a difficulty you would like to overcome, or would you like to understand yourself and what you want better?',
  'Do you have a goal in mind, a difficulty to explore, or would you like to understand yourself better?',
  'Would you like to start from a goal, a difficulty, or getting to know yourself better?',
  'What is your starting point: a goal, a difficulty, or understanding yourself?'
 ],[
  'У вас уже есть конкретная цель, есть трудность, которую хотелось бы преодолеть, или вам пока хочется лучше разобраться в себе и понять, чего вы хотите?',
  'У вас есть цель, трудность, с которой хочется разобраться, или желание лучше понять себя?',
  'С чего вам ближе начать: с цели, с трудности или с того, чтобы разобраться в себе?',
  'Что сейчас ближе: конкретная цель, трудность или желание лучше понять себя?'
 ],[
  '¿Ya tienes una meta concreta, una dificultad que te gustaría superar o prefieres conocerte mejor y entender qué quieres?',
  '¿Tienes una meta, una dificultad que explorar o ganas de conocerte mejor?',
  '¿Prefieres partir de una meta, una dificultad o conocerte mejor?',
  '¿Qué te resulta más cercano: una meta, una dificultad o entenderte mejor?'
 ]),
 feelings:C([
  'How are you feeling today, in your own words?',
  'What emotions or energy are you bringing into this conversation?',
  'How does today feel for you, if you wish to share?',
  'Before we begin, how are you doing emotionally? You may skip this.'
 ],[
  'Как вы себя сегодня чувствуете?',
  'С какими чувствами и настроением вы пришли сегодня?',
  'Как вам сегодня внутри, если хочется поделиться?',
  'Прежде чем начнём: как ваше эмоциональное состояние? Можно пропустить.'
 ],[
  '¿Cómo te sientes hoy, con tus propias palabras?',
  '¿Qué emociones o energía traes a esta conversación?',
  '¿Cómo estás viviendo este día, si quieres compartirlo?',
  'Antes de empezar, ¿cómo estás emocionalmente? Puedes omitirlo.'
 ]),
 confirmation:C([
  'Shall we begin exploring the topic you chose?',
  'Are you ready to start working with your focus now?',
  'Would you like us to begin the session itself?',
  'Does it feel right to move into our main coaching work?'
 ],[
  'Ну что, приступим к выбранной теме?',
  'Вы готовы начать работу с нашим фокусом?',
  'Хотите теперь перейти к самой коучинговой сессии?',
  'Подходит ли вам сейчас перейти к основной работе?'
 ],[
  '¿Empezamos a explorar el tema que elegiste?',
  '¿Estás listo para trabajar en lo que elegiste?',
  '¿Quieres comenzar ahora la sesión propiamente dicha?',
  '¿Te parece bien pasar al trabajo principal?'
 ])
})
// Four distinct editorial phrasings for every step and for each persona.
const styles=Object.freeze({
 mira:C(['Gently: ','At your pace: ','With attention to your topic: ','Without any rush: '],
         ['Бережно спрошу: ','Без спешки: ','С вниманием к вашей теме: ','Мягко уточню: '],
         ['Con delicadeza: ','A tu ritmo: ','Con atención a tu tema: ','Sin ninguna prisa: ']),
 max:C(['Straight to the point: ','Let us make it practical: ','One clear choice: ','Quick check: '],
        ['Коротко и по делу: ','Практический вопрос: ','Один ясный выбор: ','Быстро уточню: '],
        ['Al grano: ','De forma práctica: ','Una elección clara: ','Pregunta rápida: ']),
 sofia:C(['With respect for your boundaries: ','Only if it feels right: ','Let us stay attentive: ','You choose what to share: '],
          ['С уважением к вашим границам: ','Только если комфортно: ','С вниманием к чувствам: ','Вы сами решаете, чем делиться: '],
          ['Respetando tus límites: ','Solo si te parece bien: ','Con atención a tus emociones: ','Tú decides qué compartir: ']),
 alex:C(['For a clear structure: ','To set our direction: ','Let us define the choice: ','One point before we proceed: '],
         ['Для ясной структуры: ','Чтобы определить направление: ','Уточним выбор: ','Один пункт перед началом: '],
         ['Para dar estructura: ','Para definir el rumbo: ','Aclaremos la elección: ','Un punto antes de seguir: ']),
 merlin:C(['At this turning point: ','As we open this chapter: ','With quiet curiosity: ','Before the journey unfolds: '],
           ['На этом повороте пути: ','Открывая новую главу: ','С тихим любопытством: ','Перед началом путешествия: '],
           ['En este cruce de caminos: ','Al abrir este capítulo: ','Con curiosidad serena: ','Antes del camino: ']),
 harry:C(['One brave little step: ','No magic required: ','As teammates: ','With a bit of courage: '],
          ['Первый маленький смелый шаг: ','Без всякого волшебства: ','Как одна команда: ','Чуть-чуть смелости: '],
          ['Un pequeño paso valiente: ','Sin magia de por medio: ','Como compañeros: ','Con un poco de valor: ']),
 genie:C(['One wish at a time: ','With a playful spark: ','Let us explore a real possibility: ','No magic needed: '],
         ['Одно желание за раз: ','С искрой любопытства: ','Посмотрим на земные возможности: ','Без чудес, зато по-настоящему: '],
         ['Un deseo a la vez: ','Con una chispa de curiosidad: ','Exploremos algo posible: ','Sin magia, con opciones reales: ']),
 caesar:C(['With your choice in mind: ','Before deciding: ','With respect for your position: ','One thing to clarify: '],['С уважением к вашему выбору: ','Прежде чем решать: ','С уважением к вашей позиции: ','Уточним один момент: '],['Respetando tu elección: ','Antes de decidir: ','Respetando tu postura: ','Aclaremos un punto: ']),
 lea:C(['With your values in mind: ','Gently finding meaning: ','With curiosity for your story: ','Without forcing a meaning: '],
        ['С опорой на ваши ценности: ','Мягко исследуя смысл: ','С интересом к вашей истории: ','Не навязывая значения: '],
        ['Con tus valores presentes: ','Explorando el sentido: ','Con interés por tu historia: ','Sin imponer significado: ']),
 noah:C(['As a small experiment: ','Without perfectionism: ','One easy start: ','To keep this doable: '],
         ['Как небольшой эксперимент: ','Без перфекционизма: ','Простой первый шаг: ','Чтобы было посильно: '],
         ['Como un pequeño experimento: ','Sin perfeccionismo: ','Un comienzo sencillo: ','Para hacerlo posible: ']),
 iris:C(['Looking for what already helps: ','With your strengths in mind: ','Without forced positivity: ','With curiosity for your resources: '],
         ['Замечая то, что уже помогает: ','С опорой на ваши сильные стороны: ','Без искусственного оптимизма: ','С интересом к вашим ресурсам: '],
         ['Observando lo que ayuda: ','Apoyándonos en tus fortalezas: ','Sin positividad forzada: ','Con curiosidad por tus recursos: ']),
 ray:C(['Trying a fresh angle: ','As a creative experiment: ','With no need to get it right: ','Let us play with possibilities: '],
        ['С нового ракурса: ','Как творческая проба: ','Без боязни ошибиться: ','Поиграем с возможностями: '],
        ['Desde otra perspectiva: ','Como experimento creativo: ','Sin miedo a equivocarnos: ','Jugando con posibilidades: '])
})
export const COACH_OPENING_QUESTION_BANK=Object.freeze(Object.fromEntries(
 Object.entries(styles).map(([persona,tone])=>[persona,Object.freeze(Object.fromEntries(
  COACH_OPENING_IDS.map(stage=>[stage,Object.freeze(Object.fromEntries(
   ['en','ru','es'].map(lang=>[lang,stage==='focus'?Object.freeze(base.focus[lang].map((question,index)=>tone[lang][index]+question)):persona==='genie'?GENIE_OPENING_QUESTIONS[stage][lang]:(COACH_PERSONALITY_OPENING_QUESTIONS[persona]?.[stage]?.[lang]||Object.freeze(base[stage][lang].map((question,index)=>tone[lang][index]+question)))])
  ))])
 ))])
))
