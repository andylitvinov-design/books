import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxJourneyStage} from '@/lib/coaching/express-relax-journey.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
  "en": {
    "title": "Basic Anti-Stress",
    "badge": "Free course",
    "tagline": "Seven Arts of Relaxation",
    "description": "Seven AI coaches, seven facets of rest. Enter a welcoming space, set down the armor of the day, rediscover carefree lightness and sensory pleasure, then ease into clarity, tenderness and inner stillness. Three minutes at a time. Listen, feel and follow your coach at your own pace.",
    "program": "Seven Arts of Relaxation",
    "subtitle": "A gentle journey from vivid playful images to deep contemplative rest.",
    "start": "Start free course",
    "open": "Open coach",
    "archive": "My relaxation notes & progress",
    "steps": [
      {
        "title": "Settle in",
        "description": "Make yourself comfortable. If you wish, privately rate your tension from 0 to 10."
      },
      {
        "title": "Listen and feel",
        "description": "Follow a distinctive guided practice at your own pace, with gentle invitations and quiet moments."
      },
      {
        "title": "Return gently",
        "description": "Notice how you feel. No particular result or change is required."
      }
    ]
  },
  "ru": {
    "title": "Базовый антистресс",
    "badge": "Бесплатный курс",
    "tagline": "Семь искусств расслабления",
    "description": "Семь ИИ-коучей — семь граней отдыха. Откройте пространство уюта, снимите невидимые доспехи дня, верните лёгкость и беззаботность, погрузитесь в мир приятных ощущений, ясности, нежности и внутреннего покоя. Всего три минуты на занятие. Меньше думайте, больше чувствуйте и мягко следуйте за коучем в своём ритме.",
    "program": "Семь искусств расслабления",
    "subtitle": "От ярких игровых образов к тонким переживаниям и глубокому созерцательному покою.",
    "start": "Начать бесплатно",
    "open": "Открыть коуча",
    "archive": "Мои записи и прогресс релакса",
    "steps": [
      {
        "title": "Устройтесь удобно",
        "description": "Найдите комфортное положение. При желании отметьте уровень напряжения в личной форме от 0 до 10."
      },
      {
        "title": "Слушайте и чувствуйте",
        "description": "Коуч мягко ведёт вас через уникальную практику с естественными паузами, в вашем ритме."
      },
      {
        "title": "Мягко возвращайтесь",
        "description": "Заметьте своё состояние. Не нужно добиваться определённого результата или изменения."
      }
    ]
  },
  "es": {
    "title": "Antiestrés básico",
    "badge": "Curso gratuito",
    "tagline": "Siete artes de la relajación",
    "description": "Siete coaches de IA, siete facetas del descanso. Encuentra un espacio acogedor, deja la armadura del día, recupera la ligereza y el disfrute sensorial, y pasa suavemente a la claridad, la ternura y la quietud interior. Tres minutos por sesión. Escucha, siente y sigue a tu coach a tu ritmo.",
    "program": "Siete artes de la relajación",
    "subtitle": "Un recorrido suave desde las imágenes lúdicas y vivas hasta el descanso contemplativo.",
    "start": "Empezar gratis",
    "open": "Abrir coach",
    "archive": "Mis notas y progreso",
    "steps": [
      {
        "title": "Acomódate",
        "description": "Busca una postura cómoda. Si quieres, valora tu tensión en privado del 0 al 10."
      },
      {
        "title": "Escucha y siente",
        "description": "Sigue una práctica guiada a tu ritmo, con invitaciones suaves y momentos de silencio."
      },
      {
        "title": "Regresa suavemente",
        "description": "Nota cómo te sientes. No hace falta alcanzar un resultado ni notar un cambio."
      }
    ]
  }
}
export default function ExpressRelaxCourse({locale='en'}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const offer=getCoachProgramComparison(lang).programs.find(p=>p.id==='express-relax')
 const rows=EXPRESS_RELAX_LESSONS.map(row=>{
  const persona=getCoachPersona(row.coachId),stage=expressRelaxJourneyStage(row.coachId)
  return {id:row.id,coachId:row.coachId,methodId:row.methodId,coachName:localCoachText(persona.name,lang),title:stage?.label[lang]||row.title[lang],description:stage?.description[lang]||row.description[lang],href:expressRelaxSessionHref(lang,row.coachId),actionLabel:t.open}
 })
 return <CourseLanding lang={lang} id="express-relax" title={t.title} badge={t.badge} tagline={t.tagline} description={t.description} price={offer.price} count={rows.length} minutes={EXPRESS_RELAX_LESSONS[0].durationSeconds/60} rows={rows} programTitle={t.program} programSubtitle={t.subtitle} startHref={rows[0].href} startLabel={t.start} steps={t.steps} showExample archiveHref={'/'+lang+'/app/daybook?program=express-relax'} archiveLabel={t.archive}/>
}
