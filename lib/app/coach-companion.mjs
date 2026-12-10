// Local editorial support only. No provider calls or persistent messages.
const LOCALES=["ru","en","es"]
export const COMPANION_TOPICS=["energy","relationships","work","meaning"]
const TOPICS=COMPANION_TOPICS
const COPY={
  "ru": {
    "energy": "Вам не нужно решать всё сразу. Выберите один небольшой способ дать себе больше отдыха и опоры сегодня.",
    "relationships": "Ваши потребности имеют значение. Можно сделать один небольшой шаг к более ясному и уважительному общению.",
    "work": "Разрешите себе выбрать одну выполнимую задачу. Маленькие последовательные шаги тоже имеют значение.",
    "meaning": "Не обязательно знать все ответы. Можно начать с того, что важно именно вам сегодня.",
    "complete": "Поздравляем с завершением курса! Заметьте, сколько шагов вы уже сделали, и выберите то, что хочется сохранить в повседневной жизни.",
    "reflection": "Вы завершили тест. Его результаты — повод для наблюдения, а не оценка вашей личности.",
    "practice": [
      "Устройтесь удобно. Можно оставить глаза открытыми. Если практика неприятна, остановитесь.",
      "Заметьте контакт тела с поверхностью. Позвольте дыханию оставаться естественным.",
      "Вернитесь вниманием к окружающей обстановке. Выберите один небольшой посильный шаг."
    ]
  },
  "en": {
    "energy": "You do not need to solve everything at once. Choose one small way to give yourself more rest and support today.",
    "relationships": "Your needs matter. You can take one small step towards clearer, more respectful communication.",
    "work": "Give yourself permission to choose one manageable task. Small, steady steps count too.",
    "meaning": "You do not need every answer. Start with what matters to you today.",
    "complete": "Congratulations on completing your course! Notice the steps you have taken and choose what you want to carry into everyday life.",
    "reflection": "You completed a test. Its results are an opportunity for reflection, not a judgment of your worth.",
    "practice": [
      "Make yourself comfortable. You may keep your eyes open. Stop if this feels uncomfortable.",
      "Notice the surface supporting you. Let your breathing remain natural.",
      "Bring attention back to your surroundings. Choose one small, manageable next step."
    ]
  },
  "es": {
    "energy": "No hace falta resolverlo todo a la vez. Elige una pequeña forma de darte más descanso y apoyo hoy.",
    "relationships": "Tus necesidades importan. Puedes dar un pequeño paso hacia una comunicación más clara y respetuosa.",
    "work": "Permítete elegir una tarea manejable. Los pasos pequeños y constantes también cuentan.",
    "meaning": "No necesitas tener todas las respuestas. Empieza por lo que te importa hoy.",
    "complete": "¡Enhorabuena por completar el curso! Reconoce los pasos que has dado y elige qué quieres llevar a tu vida cotidiana.",
    "reflection": "Has completado una prueba. Sus resultados invitan a reflexionar, no determinan tu valor.",
    "practice": [
      "Adopta una postura cómoda. Puedes mantener los ojos abiertos. Detente si te resulta incómodo.",
      "Observa el contacto con la superficie que te sostiene. Deja que tu respiración siga su ritmo natural.",
      "Vuelve a prestar atención a tu entorno. Elige un pequeño paso que puedas dar."
    ]
  }
}

export function normalizeCompanionRequest(value,allowedIds){
 if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).some(k=>!["consent","locale","coachId"].includes(k))||value.consent!==true||!LOCALES.includes(value.locale)||!(value.coachId===null||allowedIds.includes(value.coachId)))return null
 return {locale:value.locale,coachId:value.coachId}
}

export function selectCompanionCoach(protocols,allowedIds,now){
 if(!Number.isFinite(now))return null
 const counts=new Map(),seen=new Set(),cutoff=now-90*86400000
 for(const p of Array.isArray(protocols)?protocols:[]){
  const at=Date.parse(p?.savedAt)
  if(p?.provenance!=="client_reviewed_dialogue"||typeof p.id!=="string"||!p.id||seen.has(p.id)||!Number.isFinite(at)||at<cutoff||at>now||!Array.isArray(p.turns))continue
  seen.add(p.id)
  const users=new Set(),coaches=new Set()
  for(const t of p.turns){
   if(typeof t?.content!=="string"||!t.content.trim())continue
   const id=t.role==="assistant"?(t.authorPersonaId||t.coachId||p.personaId):(t.coachId||p.personaId)
   if(!allowedIds.includes(id))continue
   if(t.role==="user"&&!t.unanswered)users.add(id)
   if(t.role==="assistant"&&!t.interrupted)coaches.add(id)
  }
  for(const id of coaches)if(users.has(id)){
   const current=counts.get(id)||{id,count:0,last:0}
   counts.set(id,{id,count:current.count+1,last:Math.max(current.last,at)})
  }
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||b.last-a.last||a.id.localeCompare(b.id))[0]?.id||null
}

export function completedCompanionCourses(courses){
 const unique=new Map()
 for(const c of Array.isArray(courses)?courses:[]){
  if(!c||typeof c.key!=="string"||!c.key||!["growth","reiki","business","clarity","therapy"].includes(c.kind)||c.state!=="completed"||!Number.isSafeInteger(c.total)||c.total<1||c.done!==c.total||c.percent!==100)continue
  if(c.kind==="clarity"&&c.total!==3600000||c.kind==="therapy"&&c.total!==2700000||c.kind==="business"&&c.total!==90)continue
  if(!unique.has(c.key))unique.set(c.key,{kind:c.kind,courseId:c.kind==="growth"&&c.courseId==="anti-stress-skills"?"anti-stress-skills":null})
 }
 return [...unique.values()].slice(0,6)
}

export function companionTestTopic(definition,report,discussion){
 // Suppress clinical/safety-capable instruments and any professional-support notice.
 if(!Array.isArray(definition?.questions)||!definition.questions.length||definition.questions.some(q=>q?.safety)||report?.verified!==true||report.seekSupport||!Array.isArray(report.sections)||!report.sections.length||report.sections.some(s=>!s||s.recommendedReview===true||["screening","published-reference","unavailable"].includes(s.bandBasis)||s.presentationDirection==="difficulty")||discussion?.verified!==true||discussion.needsProfessional!==false)return null
 const topic=discussion.highlights?.[0]?.topic||discussion.topic
 return TOPICS.includes(topic)?topic:null
}

export function companionSupportText(locale,topic){
 return LOCALES.includes(locale)&&TOPICS.includes(topic)?COPY[locale][topic]:null
}

export function companionPractice(locale,topic){
 const phrase=companionSupportText(locale,topic)
 return phrase?[COPY[locale].practice[0],COPY[locale].practice[1],phrase,COPY[locale].practice[2]]:null
}

export function companionPreview({locale,coachId,protocols,allowedIds,now,courses,testTopic,partial}){
 if(!LOCALES.includes(locale))return null
 const chosen=allowedIds.includes(coachId)?coachId:selectCompanionCoach(protocols,allowedIds,now)
 return {coachId:chosen,selection:coachId&&chosen===coachId?"chosen":chosen?"recent_reviewed":null,partial:partial===true,
  completed:completedCompanionCourses(courses).map(c=>({...c,text:COPY[locale].complete})),
  test:TOPICS.includes(testTopic)?{topic:testTopic,text:COPY[locale].reflection+" "+COPY[locale][testTopic]}:null}
}

// Original editorial templates, not a generated utterance or a clinical interpretation.
const COMPANION_SIGNATURES=Object.freeze({
 mira:{ru:'Можно продолжить в своём темпе.',en:'Continue at a pace that suits you.',es:'Continúa a tu propio ritmo.'},
 max:{ru:'Выберите один конкретный следующий шаг.',en:'Choose one concrete next step.',es:'Elige un próximo paso concreto.'},
 sofia:{ru:'Прислушайтесь к тому, что сейчас важно для вас.',en:'Notice what matters to you right now.',es:'Escucha lo que te importa ahora.'},
 alex:{ru:'Определите, что из этого можно применить на практике.',en:'Identify what you can put into practice.',es:'Identifica qué puedes llevar a la práctica.'},
 merlin:{ru:'Дайте себе немного времени, чтобы осмыслить пройденное.',en:'Give yourself a little time to reflect.',es:'Date un poco de tiempo para reflexionar.'},
 harry:{ru:'Заметьте, что даёт вам ощущение устойчивости.',en:'Notice what gives you a sense of steadiness.',es:'Observa qué te da estabilidad.'},
 genie:{ru:'Попробуйте заметить один ресурс, который уже доступен.',en:'Notice one resource already available to you.',es:'Observa un recurso que ya tienes a tu alcance.'},
 caesar:{ru:'Отметьте результат и решите, что хотите делать дальше.',en:'Acknowledge the result and decide what to do next.',es:'Reconoce el resultado y decide tu próximo paso.'}
})
export function companionEditorialEventText(locale,kind,topic,coachId){
 if(!LOCALES.includes(locale)||!['course','test'].includes(kind))return null
 const base=kind==='course'?COPY[locale].complete:TOPICS.includes(topic)?COPY[locale].reflection+' '+COPY[locale][topic]:null
 if(!base)return null
 const signature=Object.hasOwn(COMPANION_SIGNATURES,coachId)?COMPANION_SIGNATURES[coachId][locale]:''
 return signature?base+' '+signature:base
}
