import CourseLanding from './course-landing'
import {EROTIC_FANTASIES_TRACK} from '@/lib/coaching/erotic-fantasies-curriculum.mjs'
import {sexGuidedHref} from '@/lib/coaching/sex-coaching-guided-catalog.mjs'

const COPY={
 en:{title:'Love Coaching',tagline:'Erotic Fantasies · Imagination, wellbeing and self-knowledge',action:'Open free individual exercise',price:'Planned full voice course price',notice:'Individual educational exercises are free now. AI voice dialogue and paid enrollment are not open. Every exercise is optional, adults only, not therapy or diagnosis.',subtitle:'From simple imaginative choices to personal values, communication and boundaries.'},
 ru:{title:'Коучинг любви',tagline:'Эротические фантазии · Воображение, благополучие и самопознание',action:'Открыть бесплатное упражнение',price:'Плановая цена полного голосового курса',notice:'Самостоятельные образовательные упражнения сейчас бесплатны. Голосовой AI-диалог и платная запись пока не открыты. Все упражнения добровольны, только для взрослых; это не лечение и не диагностика.',subtitle:'От простых образных игр к личным ценностям, общению и границам.'},
 es:{title:'Coaching de amor',tagline:'Fantasías eróticas · Imaginación, bienestar y autoconocimiento',action:'Abrir ejercicio individual gratuito',price:'Precio previsto del curso de voz',notice:'Los ejercicios educativos individuales son gratis ahora. El diálogo de voz con IA y la inscripción de pago aún no están abiertos. Todos los ejercicios son opcionales, solo para adultos; no son terapia ni diagnóstico.',subtitle:'De elecciones imaginativas sencillas a valores personales, comunicación y límites.'}
}
export default function EroticFantasiesLanding({locale='en',course}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const rows=EROTIC_FANTASIES_TRACK.sessions.map(s=>({id:s.id,title:s.title[lang],description:s.focus[lang],result:s.outcome[lang],minutes:EROTIC_FANTASIES_TRACK.minutes,href:sexGuidedHref(lang,s.id),actionLabel:t.action}))
 return <CourseLanding lang={lang} id="erotic-fantasies" art="relax" badge="18+" title={t.title} tagline={t.tagline} description={course.description} count={course.count} minutes={course.durationMinutes} price={course.price} priceLabel={t.price} rows={rows} startHref={rows[0].href} startLabel={t.action} unavailableLabel={t.notice} programSubtitle={t.subtitle} backHref={'/'+lang+'/my-coach'}/>
}
