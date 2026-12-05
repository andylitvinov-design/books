import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxJourneyStage} from '@/lib/coaching/express-relax-journey.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
 en:{title:'Basic Anti-Stress',badge:'Free course',tagline:'Find your way back to calm',description:'A gentle journey through seven stages of rest, with seven AI coaches. Three minutes at a time.',program:'Seven stages of relaxation',subtitle:'From support and body rest to inner silence and freedom from effort.',start:'Start free course',open:'Open coach',archive:'My relaxation notes & progress',steps:[{title:'Check in',description:'If you wish, privately notice and rate your tension from 0 to 10.'},{title:'Relax',description:'A short guided practice in a live dialogue with your AI coach.'},{title:'Check out',description:'If you wish, notice how you feel now; no change is required.'}]},
 ru:{title:'Базовый антистресс',badge:'Бесплатный курс',tagline:'Найди путь к спокойствию',description:'Мягкое путешествие через семь граней расслабления с семью ИИ-коучами. Три минуты на занятие.',program:'Семь этапов расслабления',subtitle:'От ощущения опоры и отдыха тела к внутренней тишине и свободе от усилия.',start:'Начать бесплатно',open:'Открыть коуча',archive:'Мои записи и прогресс релакса',steps:[{title:'До практики',description:'Если хочется, оцени своё напряжение в личной форме по шкале от 0 до 10.'},{title:'Расслабление',description:'Короткая практика в живом диалоге с ИИ-коучем.'},{title:'После практики',description:'Если хочется, заметь своё состояние. Необязательно чувствовать изменение.'}]},
 es:{title:'Antiestrés básico',badge:'Curso gratuito',tagline:'Encuentra tu camino hacia la calma',description:'Un recorrido suave por siete etapas de descanso con siete coaches de IA. Tres minutos por sesión.',program:'Siete etapas de relajación',subtitle:'Del apoyo y el descanso corporal al silencio interior y la libertad del esfuerzo.',start:'Empezar gratis',open:'Abrir coach',archive:'Mis notas y progreso',steps:[{title:'Antes',description:'Si quieres, valora tu tensión en privado del 0 al 10.'},{title:'Relajación',description:'Una práctica breve en diálogo en directo con tu coach de IA.'},{title:'Después',description:'Si quieres, nota cómo te sientes ahora; no es necesario notar un cambio.'}]}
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
