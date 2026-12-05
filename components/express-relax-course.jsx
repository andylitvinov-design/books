import {EXPRESS_RELAX_LESSONS} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
 en:{title:'Basic Anti-Stress',badge:'Free course',tagline:'Find your way back to calm',description:'Seven guided practices with seven AI coaches. Just three minutes at a time.',program:'Meet your coaches',subtitle:'Seven different ways to relax',start:'Start free course',open:'Open coach',archive:'My relaxation notes & progress',steps:[{title:'Check in',description:'If you wish, rate your current tension privately on a scale from 0 to 10.'},{title:'Relax',description:'A short guided practice in a live dialogue with your AI coach.'},{title:'Check out',description:'Rate your tension again and notice any change.'}]},
 ru:{title:'Базовый антистресс',badge:'Бесплатный курс',tagline:'Найди путь к спокойствию',description:'Семь практик с семью ИИ-коучами. Всего три минуты на сессию.',program:'Ваши коучи',subtitle:'Семь разных способов расслабиться',start:'Начать бесплатно',open:'Открыть коуча',archive:'Мои записи и прогресс релакса',steps:[{title:'До практики',description:'По желанию оцени напряжение в личной форме по шкале от 0 до 10.'},{title:'Расслабление',description:'Короткая практика в живом диалоге с ИИ-коучем.'},{title:'После практики',description:'Оцени напряжение ещё раз и отметь изменения.'}]},
 es:{title:'Antiestrés básico',badge:'Curso gratuito',tagline:'Encuentra tu camino hacia la calma',description:'Siete prácticas guiadas con siete coaches de IA. Solo tres minutos por sesión.',program:'Conoce a tus coaches',subtitle:'Siete formas diferentes de relajarte',start:'Empezar gratis',open:'Abrir coach',archive:'Mis notas y progreso',steps:[{title:'Antes',description:'Si lo deseas, valora tu tensión de forma privada en una escala de 0 a 10.'},{title:'Relajación',description:'Una práctica breve en diálogo en directo con tu coach de IA.'},{title:'Después',description:'Valora tu tensión de nuevo y observa los cambios.'}]}
}
export default function ExpressRelaxCourse({locale='en'}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const offer=getVisibleCoachPrograms(lang).programs.find(p=>p.id==='express-relax')
 const rows=EXPRESS_RELAX_LESSONS.map(row=>{
  const persona=getCoachPersona(row.coachId)
  return {id:row.id,coachId:row.coachId,methodId:row.methodId,coachName:localCoachText(persona.name,lang),title:row.title[lang],description:row.description[lang],href:expressRelaxSessionHref(lang,row.coachId),actionLabel:t.open}
 })
 return <CourseLanding lang={lang} id="express-relax" title={offer.title} badge={t.badge} tagline={t.tagline} description={t.description} price={offer.price} count={rows.length} minutes={EXPRESS_RELAX_LESSONS[0].durationSeconds/60} rows={rows} programTitle={t.program} programSubtitle={t.subtitle} startHref={rows[0].href} startLabel={t.start} steps={t.steps} showExample archiveHref={'/'+lang+'/app/daybook?program=express-relax'} archiveLabel={t.archive}/>
}
