import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
  "en": {
    "badge": "Free course",
    "tagline": "Seven Arts of Relaxation",
    "description": "Each of the seven AI coaches offers a different way to rest. A five-minute session begins with a brief conversation. The coach explains the practice and waits for your permission to begin. You can stop at any time.",
    "program": "Seven Arts of Relaxation",
    "subtitle": "Seven practical ways to rest, each with its own coach and technique.",
    "start": "Start free course",
    "open": "Open coach",
    "archive": "My relaxation notes & progress",
    "steps": [
      {
        "title": "A warm welcome",
        "description": "Meet your coach. Share as much or as little as feels comfortable."
      },
      {
        "title": "Listen and feel",
        "description": "Follow the coach’s voice at your own pace. There is time for quiet, and you can keep your eyes open."
      },
      {
        "title": "Return gently",
        "description": "Return gently. If you wish, privately notice and compare how you feel. No particular change is required."
      }
    ]
  },
  "ru": {
    "badge": "Бесплатный курс",
    "tagline": "Семь искусств расслабления",
    "description": "У каждого из семи ИИ-коучей свой способ помочь вам отдохнуть. Пятиминутная сессия начинается с короткой беседы. Коуч объяснит практику и дождётся вашего согласия. Остановиться можно в любой момент.",
    "program": "Семь искусств расслабления",
    "subtitle": "Семь способов отдохнуть — у каждого свой коуч и своя техника.",
    "start": "Начать бесплатно",
    "open": "Открыть коуча",
    "archive": "Мои записи и прогресс релакса",
    "steps": [
      {
        "title": "Тёплая встреча",
        "description": "Познакомьтесь с коучем. Можно поделиться настроением или просто настроиться на отдых."
      },
      {
        "title": "Слушайте и чувствуйте",
        "description": "Следуйте за голосом коуча в своём темпе. В паузах можно просто отдохнуть. Глаза можно оставить открытыми."
      },
      {
        "title": "Мягко возвращайтесь",
        "description": "Мягко возвращайтесь. При желании сравните своё состояние до и после. Не нужно добиваться определённого результата."
      }
    ]
  },
  "es": {
    "badge": "Curso gratuito",
    "tagline": "Siete artes de la relajación",
    "description": "Cada uno de los siete coaches de IA propone una forma distinta de descansar. La sesión de cinco minutos empieza con una breve conversación. El coach explica la práctica y espera tu consentimiento. Puedes parar en cualquier momento. La voz en directo está disponible en ruso e inglés.",
    "program": "Siete artes de la relajación",
    "subtitle": "Siete formas de descansar, cada una con su coach y su técnica.",
    "start": "Empezar gratis",
    "open": "Abrir coach",
    "archive": "Mis notas y progreso",
    "steps": [
      {
        "title": "Una bienvenida cálida",
        "description": "Conoce a tu coach. Comparte solo lo que te resulte cómodo."
      },
      {
        "title": "Escucha y siente",
        "description": "Sigue la voz del coach a tu ritmo. Puedes descansar en las pausas y mantener los ojos abiertos."
      },
      {
        "title": "Regresa suavemente",
        "description": "Regresa suavemente. Si quieres, compara cómo te sientes antes y después. No hace falta notar un cambio."
      }
    ]
  }
}
export default function ExpressRelaxCourse({locale='en',coach}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const offer=getVisibleCoachPrograms(lang).programs.find(p=>p.id==='express-relax')
 const rows=EXPRESS_RELAX_LESSONS.map(row=>{
  const persona=getCoachPersona(row.coachId),card=offer.rows.find(item=>item.coachId===row.coachId)
  return {id:row.id,coachId:row.coachId,methodId:card?.methodId||row.methodId,coachName:localCoachText(persona.name,lang),title:card?.title||row.title[lang],description:card?.description||row.description[lang],href:expressRelaxSessionHref(lang,row.coachId),actionLabel:t.open}
 })
 const start=rows.find(row=>row.coachId===coach)??rows[0]
 return <CourseLanding lang={lang} id="express-relax" title={offer.title} badge={t.badge} tagline={t.tagline} description={t.description} price={offer.price} count={rows.length} minutes={EXPRESS_RELAX_LESSONS[0].durationSeconds/60} rows={rows} programTitle={t.program} programSubtitle={t.subtitle} startHref={start.href} startLabel={t.start+' · '+start.coachName} steps={t.steps} showExample archiveHref={'/'+lang+'/app/daybook?program=express-relax'} archiveLabel={t.archive}/>
}
