import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxJourneyStage} from '@/lib/coaching/express-relax-journey.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
  "en": {
    "title": "Basic Anti-Stress",
    "badge": "Free course",
    "tagline": "Seven Arts of Relaxation",
    "description": "Seven AI coaches invite you to discover seven arts of relaxation. A warm conversation, gentle guidance and vivid images help you make room for rest — from comfort and playful lightness to tenderness and inner stillness. Each session takes just three minutes. There is nothing you have to achieve.",
    "program": "Seven Arts of Relaxation",
    "subtitle": "A gentle journey from vivid playful images to deep contemplative rest.",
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
        "description": "Allow yourself to be guided at your own pace, with sensory images and genuine quiet."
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
    "description": "Семь ИИ-коучей приглашают вас открыть семь искусств расслабления. Тёплый диалог, мягкое голосовое сопровождение и яркие образы помогут найти пространство для отдыха — от уюта и беззаботной лёгкости до нежности и внутреннего покоя. Всего три минуты на занятие. Здесь не нужно ничего достигать: можно просто слушать и чувствовать.",
    "program": "Семь искусств расслабления",
    "subtitle": "От ярких игровых образов к тонким переживаниям и глубокому созерцательному покою.",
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
        "description": "Когда вы будете готовы, коуч мягко проведёт вас через образную или созерцательную практику с естественными паузами."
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
    "description": "Siete coaches de IA te invitan a descubrir siete artes de la relajación. Una conversación cálida, una guía suave e imágenes vivas dejan espacio para el descanso: del confort y la ligereza a la ternura y la quietud interior. Solo tres minutos por sesión. No tienes que alcanzar ningún resultado.",
    "program": "Siete artes de la relajación",
    "subtitle": "Un recorrido suave desde las imágenes lúdicas y vivas hasta el descanso contemplativo.",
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
        "description": "Cuando estés listo, sigue una práctica sensorial o contemplativa con momentos de silencio, a tu ritmo."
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
  const persona=getCoachPersona(row.coachId),stage=expressRelaxJourneyStage(row.coachId)
  return {id:row.id,coachId:row.coachId,methodId:row.methodId,coachName:localCoachText(persona.name,lang),title:stage?.label[lang]||row.title[lang],description:stage?.description[lang]||row.description[lang],href:expressRelaxSessionHref(lang,row.coachId),actionLabel:t.open}
 })
 return <CourseLanding lang={lang} id="express-relax" title={offer.title} badge={t.badge} tagline={t.tagline} description={t.description} price={offer.price} count={rows.length} minutes={EXPRESS_RELAX_LESSONS[0].durationSeconds/60} rows={rows} programTitle={t.program} programSubtitle={t.subtitle} startHref={rows[0].href} startLabel={t.start} steps={t.steps} showExample archiveHref={'/'+lang+'/app/daybook?program=express-relax'} archiveLabel={t.archive}/>
}
