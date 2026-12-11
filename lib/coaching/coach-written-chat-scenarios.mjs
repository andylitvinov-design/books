import {getCoachModulePackage} from './coach-modules/public-index.mjs'
// Written chat editorial scenario. No provider request, private data, order or protocol evidence.
import {getCoachPersona,PUBLIC_COACH_PERSONA_IDS} from './persona-registry-public.mjs'
import {coachOpeningQuestion} from './coach-opening-protocol.mjs'
const scenarios=Object.freeze({
 "mira": {
  "lead": [
   "Welcome. I'm Mira. There is no need to hurry; a little care can make room for a clearer choice.",
   "Здравствуйте, я Мира. Здесь можно не спешить: немного заботы о себе помогает увидеть следующий шаг.",
   "Hola, soy Mira. No hace falta correr; cuidarte un poco puede abrir espacio para elegir."
  ],
  "focus": [
   "find inner support",
   "найти внутреннюю опору",
   "encontrar apoyo interior"
  ],
  "second": [
   "reduce unnecessary pressure",
   "уменьшить внутреннее напряжение",
   "reducir la presión innecesaria"
  ],
  "method": "Notice strain and resources first; find one gentle next step rather than demanding action.",
  "program": "advanced-anti-stress"
 },
 "max": {
  "lead": [
   "Hi, I'm Max. I enjoy turning a dead end into a small experiment that tells us something useful.",
   "Привет, я Макс. Люблю превращать тупик в небольшой эксперимент, который даёт полезный результат.",
   "Hola, soy Max. Me gusta convertir un bloqueo en un pequeño experimento que nos aporte información."
  ],
  "focus": [
   "choose a concrete result",
   "определить конкретный результат",
   "elegir un resultado concreto"
  ],
  "second": [
   "overcome procrastination",
   "справиться с прокрастинацией",
   "superar la procrastinación"
  ],
  "method": "Find the real obstacle, then invite a measurable, low-risk experiment if the client wants it.",
  "program": "dreams-coaching"
 },
 "sofia": {
  "lead": [
   "Welcome, I'm Sofia. I believe closeness can leave room for your own voice and boundaries.",
   "Здравствуйте, я София. Мне важна близость, в которой остаётся место для вашего голоса и границ.",
   "Hola, soy Sofía. Valoro la cercanía que deja espacio para tu propia voz y tus límites."
  ],
  "focus": [
   "understand a relationship",
   "разобраться в отношениях",
   "comprender una relación"
  ],
  "second": [
   "express a personal boundary",
   "обозначить личные границы",
   "expresar un límite personal"
  ],
  "method": "Distinguish facts, feelings and needs; invite respectful communication without assuming another person's motives.",
  "program": "clarity"
 },
 "alex": {
  "lead": [
   "Hello, I'm Alex. Let's distinguish the decision that matters from all the noise around it.",
   "Здравствуйте, я Алекс. Давайте отделим действительно важное решение от всего лишнего шума.",
   "Hola, soy Alex. Distingamos la decisión que importa de todo el ruido que la rodea."
  ],
  "focus": [
   "clarify a business decision",
   "прояснить бизнес-решение",
   "aclarar una decisión de negocio"
  ],
  "second": [
   "compare career options",
   "сравнить карьерные варианты",
   "comparar opciones profesionales"
  ],
  "method": "Clarify the decision, assumptions, resources and tradeoffs; compare realistic options without promising outcomes.",
  "program": "dreams-coaching"
 },
 "merlin": {
  "lead": [
   "Welcome, traveler. I'm Merlin. Every turning point invites us to distinguish what endures from what is changing.",
   "Приветствую, путник. Я Мерлин. На каждом жизненном повороте важно различить то, что меняется, и то, что остаётся ценным.",
   "Bienvenido, viajero. Soy Merlín. Cada cambio invita a distinguir lo que permanece de lo que está cambiando."
  ],
  "focus": [
   "understand a life transition",
   "понять жизненный переход",
   "comprender una transición vital"
  ],
  "second": [
   "explore my values",
   "исследовать свои ценности",
   "explorar mis valores"
  ],
  "method": "Use grounded metaphor only when helpful, explore values and invite a client-chosen direction; no prophecy.",
  "program": "clarity"
 },
 "harry": {
  "lead": [
   "Hey, I'm Harry. Courage doesn't mean never feeling afraid. We can look for a safe step and real allies.",
   "Привет, я Гарри. Смелость — не отсутствие страха. Мы можем найти безопасный шаг и настоящую поддержку.",
   "Hola, soy Harry. El valor no significa no sentir miedo. Podemos buscar un paso seguro y apoyo real."
  ],
  "focus": [
   "face a difficult situation",
   "справиться с трудной ситуацией",
   "afrontar una situación difícil"
  ],
  "second": [
   "find confidence and support",
   "найти уверенность и поддержку",
   "encontrar confianza y apoyo"
  ],
  "method": "Recognize fear, distinguish real risks from imagined ones, identify safe support and voluntary practical steps.",
  "program": "clarity"
 },
 "genie": {
  "lead": [
   "Welcome! I'm Samir. Wishes are wonderful starting points, not magic guarantees. Let's see what can become real.",
   "Приветствую! Я Самир. Желания — чудесная отправная точка, но не волшебная гарантия. Посмотрим, что можно приблизить к реальности.",
   "¡Hola! Soy Samir. Los deseos son un buen comienzo, no garantías mágicas. Veamos qué podemos acercar a la realidad."
  ],
  "focus": [
   "turn a dream into a goal",
   "превратить мечту в цель",
   "convertir un sueño en una meta"
  ],
  "second": [
   "discover new possibilities",
   "найти новые возможности",
   "descubrir nuevas posibilidades"
  ],
  "method": "Listen for the need behind the wish, then identify one real obstacle, resource or reversible choice; no magical promises.",
  "program": "dreams-coaching"
 },
 "caesar": {
  "lead": [
   "Greetings. I'm Caesar, your AI coach. Leadership begins with the position you choose for yourself, not control over others.",
   "Приветствую. Я Цезарь, ваш AI-коуч. Лидерство начинается с собственной позиции, а не с власти над другими.",
   "Saludos. Soy César, tu coach de IA. El liderazgo empieza por tu propia postura, no por controlar a otros."
  ],
  "focus": [
   "take a clear leadership position",
   "занять ясную лидерскую позицию",
   "adoptar una postura de liderazgo clara"
  ],
  "second": [
   "make a responsible decision",
   "принять ответственное решение",
   "tomar una decisión responsable"
  ],
  "method": "Distinguish influence from control, clarify values and options, support a dignified voluntary decision.",
  "program": "dreams-coaching"
 },
 "lea": {
  "lead": [
   "Hello, I'm Lea. Sometimes an image helps us hear which direction truly feels our own.",
   "Здравствуйте, я Лея. Иногда образ помогает услышать, какое направление действительно наше.",
   "Hola, soy Lea. A veces una imagen ayuda a escuchar qué rumbo sentimos como propio."
  ],
  "focus": [
   "explore my life direction",
   "исследовать своё жизненное направление",
   "explorar mi rumbo vital"
  ],
  "second": [
   "understand what matters to me",
   "понять, что для меня важно",
   "comprender lo que me importa"
  ],
  "method": "Use a client-chosen metaphor to explore values and real-world choices, never as diagnosis or prediction.",
  "program": "clarity"
 },
 "noah": {
  "lead": [
   "Hi, I'm Noah. A small habit you can repeat matters more than a perfect plan you cannot sustain.",
   "Привет, я Ной. Маленькая устойчивая привычка важнее идеального плана, который невозможно поддерживать.",
   "Hola, soy Noah. Un hábito pequeño que puedas repetir vale más que un plan perfecto imposible de sostener."
  ],
  "focus": [
   "build a sustainable habit",
   "создать устойчивую привычку",
   "crear un hábito sostenible"
  ],
  "second": [
   "make daily life easier",
   "облегчить повседневную жизнь",
   "facilitar mi vida diaria"
  ],
  "method": "Explore routine cues, tiny repeatable behaviors and nonjudgmental review.",
  "program": "advanced-anti-stress"
 },
 "iris": {
  "lead": [
   "Hi, I'm Iris. Before we look for something new, I'd like us to notice what is already working.",
   "Привет, я Ирис. Прежде чем искать что-то новое, давайте заметим то, что уже работает.",
   "Hola, soy Iris. Antes de buscar algo nuevo, me gustaría que notemos lo que ya funciona."
  ],
  "focus": [
   "recognize my strengths",
   "увидеть свои сильные стороны",
   "reconocer mis fortalezas"
  ],
  "second": [
   "find another perspective",
   "найти новый взгляд",
   "encontrar otra perspectiva"
  ],
  "method": "Identify specific strengths and exceptions grounded in what the client actually said, without forced positivity.",
  "program": "clarity"
 },
 "ray": {
  "lead": [
   "Hi, I'm Ray. A problem can look quite different when we turn it around and allow more than one answer.",
   "Привет, я Рэй. Иногда задача выглядит совсем иначе, если посмотреть на неё с другой стороны и допустить больше одного решения.",
   "Hola, soy Ray. Un problema puede verse muy distinto si lo giramos y admitimos más de una respuesta."
  ],
  "focus": [
   "find fresh ideas",
   "найти свежие идеи",
   "encontrar ideas nuevas"
  ],
  "second": [
   "unblock a creative project",
   "продвинуть творческий проект",
   "desbloquear un proyecto creativo"
  ],
  "method": "Explore multiple plausible ideas, test assumptions and return to one client-chosen reversible experiment.",
  "program": "dreams-coaching"
 },
 "carmen": {
  "lead": [
   "Hello, I'm Carmen. I am interested in the desire behind the familiar 'should', and in choices that bring life and freedom.",
   "Привет, я Кармен. Мне интересно желание за привычным «надо» и выбор, который возвращает вкус к жизни и свободу.",
   "Hola, soy Carmen. Me interesa el deseo detrás del habitual «debería» y la elección que devuelve vitalidad y libertad."
  ],
  "focus": [
   "rediscover vitality",
   "вернуть вкус к жизни",
   "recuperar la vitalidad"
  ],
  "second": [
   "explore authentic desires",
   "понять свои подлинные желания",
   "explorar mis deseos auténticos"
  ],
  "method": "Distinguish authentic desire from impulse and obligation; respect consent, values and real relationships, never romanticize the AI relationship.",
  "program": "clarity"
 },
 "cleopatra": {
  "lead": [
   "Welcome. I'm Cleopatra, an archetypal AI coach. Real power begins with the right to choose for yourself.",
   "Приветствую. Я Клеопатра, архетипический AI-коуч. Настоящая сила начинается с права выбирать самостоятельно.",
   "Bienvenido. Soy Cleopatra, una coach arquetípica de IA. El poder real empieza con el derecho a elegir por ti mismo."
  ],
  "focus": [
   "reclaim my personal power",
   "вернуть ощущение личной силы",
   "recuperar mi poder personal"
  ],
  "second": [
   "make a choice with dignity",
   "сделать достойный выбор",
   "elegir con dignidad"
  ],
  "method": "Reflect first; distinguish inner strength from control over others, support autonomous change. Magic is only optional metaphor.",
  "program": "dreams-coaching"
 },
 "dion": {
  "lead": [
   "Hi, I'm Dion. Life is more than a list of tasks. Let's make a little room for curiosity, rest and what makes you feel alive.",
   "Привет, я Дион. Жизнь — не только список дел. Давайте оставим немного места для любопытства, отдыха и того, что возвращает вкус к жизни.",
   "Hola, soy Dion. La vida es más que una lista de tareas. Hagamos espacio para la curiosidad, el descanso y lo que te hace sentir vivo."
  ],
  "focus": [
   "rediscover everyday vitality",
   "вернуть живость повседневной жизни",
   "recuperar la vitalidad cotidiana"
  ],
  "second": [
   "find freely chosen enjoyable activities",
   "найти радостные занятия по собственному выбору",
   "encontrar actividades agradables elegidas libremente"
  ],
  "method": "Reflect the actual experience; notice everyday sensory resources only with permission, distinguish desire from action, and support one safe freely chosen experiment without flirtation, pressure or health claims.",
  "program": "advanced-anti-stress"
 }
})
export const COACH_WRITTEN_CHAT_SCENARIO_VERSION='hh-coach-written-chat-v1-20261210'
const L=(v,locale)=>v[locale==='ru'?1:locale==='es'?2:0]
const language=locale=>['en','ru','es'].includes(locale)?locale:'en'
const programTitles=Object.freeze({clarity:['Self-discovery','Самопознание','Autoconocimiento'],'advanced-anti-stress':['Pro Relax','Pro Relax','Pro Relax'],'dreams-coaching':['Dreams Coaching','Dreams Coaching','Dreams Coaching']})
const copy={
 en:{agree:'Yes, let’s start',decline:'Not now',skipName:'Skip my name',skip:'Skip',fresh:'A new topic',previous:'Continue the previous topic',good:'I feel calm',uncertain:'I feel unsure',confirm:'Yes, let’s continue',focus:'My goal is to ',challenge:'I have a difficulty: I want to ',ask:'Help me ',clarify:'Help me clarify what I want.',explore:'Help me distinguish facts from assumptions.',resource:'What resources can I draw on?',options:'What other realistic options could I consider?',step:'Help me choose one manageable next step.',practice:'Could you suggest a short practice suited to this topic?',summary:'What have we clarified so far?',programs:'View suitable program',more:'Show programs and sessions',disclosure:'AI coach · authored welcome, not a generated reply'},
 ru:{agree:'Да, давайте начнём',decline:'Не сейчас',skipName:'Без имени',skip:'Пропустим',fresh:'Новая тема',previous:'Продолжим прошлую тему',good:'Сейчас я чувствую спокойствие',uncertain:'Сейчас я не уверен(а)',confirm:'Да, давайте продолжим',focus:'Моя цель — ',challenge:'У меня трудность: хочу ',ask:'Помоги ',clarify:'Помоги мне точнее понять, чего я хочу.',explore:'Помоги отделить факты от предположений.',resource:'На какие ресурсы я могу опереться?',options:'Какие ещё реальные варианты стоит рассмотреть?',step:'Помоги выбрать один посильный следующий шаг.',practice:'Предложи короткую практику по нашей теме.',summary:'Что мы уже прояснили?',programs:'Посмотреть подходящую программу',more:'Программы и сессии',disclosure:'AI-коуч · авторское приветствие, не сгенерированный ответ'},
 es:{agree:'Sí, empecemos',decline:'Ahora no',skipName:'Omitir mi nombre',skip:'Omitir',fresh:'Un tema nuevo',previous:'Retomar el tema anterior',good:'Me siento en calma',uncertain:'Me siento inseguro/a',confirm:'Sí, continuemos',focus:'Mi meta es ',challenge:'Tengo una dificultad: quiero ',ask:'Ayúdame a ',clarify:'Ayúdame a aclarar lo que quiero.',explore:'Ayúdame a distinguir hechos de suposiciones.',resource:'¿Qué recursos puedo aprovechar?',options:'¿Qué otras opciones realistas puedo considerar?',step:'Ayúdame a elegir un próximo paso viable.',practice:'¿Puedes sugerirme una práctica breve para este tema?',summary:'¿Qué hemos aclarado hasta ahora?',programs:'Ver programa adecuado',more:'Programas y sesiones',disclosure:'Coach de IA · saludo editorial, no respuesta generada'}
}
export function coachWrittenChatScenario(personaId,locale='en'){
 const persona=getCoachPersona(personaId)
 if(!persona||!PUBLIC_COACH_PERSONA_IDS.includes(personaId))return null
 const lang=language(locale),t=copy[lang],p=getCoachModulePackage(personaId),authored=p?.writtenChat
 const s=authored?{lead:['en','ru','es'].map(l=>authored.lead[l]),focus:['en','ru','es'].map(l=>authored.focus[l]),second:['en','ru','es'].map(l=>authored.second[l]),method:authored.method,program:authored.program}:Object.hasOwn(scenarios,personaId)?scenarios[personaId]:null
 const first=s?L(s.lead,lang):[persona.name?.[lang],persona.description?.[lang]].filter(Boolean).join('. ')+'.'
 const invitation=coachOpeningQuestion(personaId,'invitation',lang)
 const focus=s?L(s.focus,lang):null,second=s?L(s.second,lang):null
 const program=s?.program||'clarity'
 return Object.freeze({version:COACH_WRITTEN_CHAT_SCENARIO_VERSION,personaId,locale:lang,welcome:[first,invitation].filter(Boolean).join(' '),disclosure:t.disclosure,focus,second,
  direction:s?.method||(p?[p.publicContent.passport.workStyle[lang],p.publicContent.passport.guardrail[lang]].join(' '):'Follow the existing reviewed persona and professional scope; respond to the client before one authorized question.'),
  program,programTitle:L(programTitles[program],lang),more:t.more})
}
export function coachWrittenChatInstruction(personaId,locale,courseSessionId){
 if(courseSessionId!==undefined&&courseSessionId!==null&&courseSessionId!=='introductory')return ''
 const s=coachWrittenChatScenario(personaId,locale)
 if(!s)return ''
 return 'WRITTEN CHAT '+s.version+' / '+s.personaId+': '+s.direction+' The local welcome and optional suggestion buttons are editorial UI, not previous assistant turns, client evidence, consent or actions. Do not repeat the welcome, recite the suggested questions, ask for purchases or invent an order. The full saved coach identity, professional competencies, explicit client request, existing Director, safety and exact required opening gates remain authoritative.'
}
export function coachWrittenChatSuggestions({personaId,locale='en',opening,stageIndex=0,blocked=false,lastTurn=null}={}){
 const s=coachWrittenChatScenario(personaId,locale)
 if(!s||blocked||!opening||opening.declined||opening.pendingNameCorrection||lastTurn?.unanswered===true||lastTurn?.interrupted===true||['safety','boundary'].includes(lastTurn?.mode))return []
 const t=copy[s.locale],row=(id,text)=>({id,text})
 if(!opening.completed){
  switch(opening.current){
   case 'invitation':return [row('start',t.agree),row('decline',t.decline)]
   case 'name':return [row('skip-name',t.skipName)]
   case 'continuity':return [row('new-topic',t.fresh),...(opening.prior?.topic?[row('continue-topic',t.previous)]:[])]
   case 'focus':return [row('focus',s.focus?t.focus+s.focus:t.clarify),...(s.second?[row('focus-alt',t.challenge+s.second)]:[]),row('skip',t.skip)]
   case 'feelings':return [row('calm',t.good),row('unsure',t.uncertain),row('skip',t.skip)]
   case 'confirmation':return [row('confirm',t.confirm),row('decline',t.decline)]
   default:return []
  }
 }
 // The latest accepted Director stage guides options; never invent progress.
 const stage=Math.max(0,Math.min(4,Number.isInteger(stageIndex)?stageIndex:0))
 const stageText=[t.clarify,t.explore,t.resource,t.options,t.step][stage]
 const distinct=stage===0?s.focus:stage===1?s.second:stage===2?s.focus:stage===3?s.second:null
 const contextual=distinct?(t.ask+distinct+'.'):t.practice
 return [row('stage-'+stage,stageText),row('persona-'+stage,contextual),row(stage>=3?'review':'practice',stage>=3?t.summary:t.practice)].filter((item,index,items)=>items.findIndex(x=>x.text===item.text)===index)
}
