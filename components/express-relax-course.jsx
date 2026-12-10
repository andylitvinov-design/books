import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {variedRestCourseCard} from '@/lib/coaching/express-relax-varied-practices.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
  "en": {
    "title": "Basic Anti-Stress",
    "badge": "Free course",
    "tagline": "Seven Arts of Relaxation",
    "description": "Seven AI coaches guide seven different five-minute relaxation practices: physical support, muscle release, playful attention, sensory savoring, a cognitive pause, regal centering and contemplative stillness. Imagery is optional. There is nothing you have to achieve.",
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
        "description": "Choose a comfortable variation of the coach’s technique, with genuine quiet and optional imagery."
      },
      {
        "title": "Return gently",
        "description": "Return gently. If you wish, privately notice and compare how you feel. No particular change is required."
      }
    ]
  },
  "ru": {
    "title": "Базовый антистресс",
    "badge": "Бесплатный курс",
    "tagline": "Семь искусств расслабления",
    "description": "Семь ИИ-коучей проведут вас через семь разных пятиминутных практик: телесная опора, мышечное расслабление, игровое переключение внимания, наслаждение чувствами, когнитивная пауза, королевское центрирование и созерцательный покой. Образы необязательны. Здесь не нужно ничего достигать.",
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
        "description": "Когда вы будете готовы, коуч проведёт вас через выбранный вариант своей техники с естественными паузами. Воображаемые образы необязательны."
      },
      {
        "title": "Мягко возвращайтесь",
        "description": "Мягко возвращайтесь. При желании сравните своё состояние до и после. Не нужно добиваться определённого результата."
      }
    ]
  },
  "es": {
    "title": "Antiestrés básico",
    "badge": "Curso gratuito",
    "tagline": "Siete artes de la relajación",
    "description": "Siete prácticas diferentes de cinco minutos: apoyo corporal, relajación muscular, atención lúdica, disfrute sensorial, pausa cognitiva, centrado regio y quietud contemplativa. Las imágenes son opcionales. La voz en directo de esta edición está disponible en ruso e inglés; la versión española está preparada, pero aún no habilitada.",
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
        "description": "Elige una variante cómoda de la técnica, con momentos de silencio e imágenes opcionales."
      },
      {
        "title": "Regresa suavemente",
        "description": "Regresa suavemente. Si quieres, compara cómo te sientes antes y después. No hace falta notar un cambio."
      }
    ]
  }
}
export default function ExpressRelaxCourse({locale='en'}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const offer=getVisibleCoachPrograms(lang).programs.find(p=>p.id==='express-relax')
 const rows=EXPRESS_RELAX_LESSONS.map(row=>{
  const persona=getCoachPersona(row.coachId),card=variedRestCourseCard(row.coachId,lang)
  return {id:row.id,coachId:row.coachId,methodId:card?.methodId||row.methodId,coachName:localCoachText(persona.name,lang),title:card?.title||row.title[lang],description:card?.description||row.description[lang],href:expressRelaxSessionHref(lang,row.coachId),actionLabel:t.open}
 })
 return <CourseLanding lang={lang} id="express-relax" title={offer.title} badge={t.badge} tagline={t.tagline} description={t.description} price={offer.price} count={rows.length} minutes={EXPRESS_RELAX_LESSONS[0].durationSeconds/60} rows={rows} programTitle={t.program} programSubtitle={t.subtitle} startHref={rows[0].href} startLabel={t.start} steps={t.steps} showExample archiveHref={'/'+lang+'/app/daybook?program=express-relax'} archiveLabel={t.archive}/>
}
