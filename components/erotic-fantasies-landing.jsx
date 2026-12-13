import CourseLanding from './course-landing'
import LoveStoriesTrialPreview from './love-stories-trial-preview'
import {loveStoriesTrialPreview} from '@/lib/coaching/love-stories-trial-preview.mjs'
import {coachFeedProfileHref} from '@/lib/coaching/coach-feed-navigation.mjs'
import {EROTIC_FANTASIES_TRACK} from '@/lib/coaching/erotic-fantasies-curriculum.mjs'

// Decorative local editorial imagery keyed by stable session IDs, shared across locales.
const CHAPTER_PHOTOS={
  "erotic_fantasies_01": "/images/holistic-house/hero-olive-incense.webp",
  "erotic_fantasies_02": "/images/holistic-house/my-page-dew-leaves.webp",
  "erotic_fantasies_03": "/images/holistic-house/reiki-week-lotus-approved.webp",
  "erotic_fantasies_04": "/images/holistic-house/reiki-week-world-tree-approved.webp",
  "erotic_fantasies_05": "/images/holistic-house/my-page-course-stones.webp",
  "erotic_fantasies_06": "/images/holistic-house/books-library.webp",
  "erotic_fantasies_07": "/images/holistic-house/support-therapy-cabinet.webp",
  "erotic_fantasies_08": "/images/holistic-house/support-mock-hero.webp"
}

const COPY={
 en:{title:'Love Coaching',tagline:'The art of intimacy and enjoyment',description:'Discover what makes you feel alive, what brings you closer to others, and what helps you express your desires and boundaries with confidence.',action:'Choose your coach',price:'Planned course price',notice:'Meet your coach now. AI voice dialogue and paid enrollment for this course are not open yet. Adults only; participation is optional.',subtitle:'Eight chapters of self-discovery, from enjoyment and imagination to trust and emotional closeness.',program:'Your journey',steps:[['Connect','Find a coach whose personality and approach feel right for you.'],['Explore','The planned sessions combine conversation, imaginative reflection and personal choices at your own pace.'],['Integrate','Bring a meaningful insight and a small, self-chosen step into everyday life.']]},
 ru:{title:'Коучинг любви',tagline:'Искусство близости и наслаждения',description:'Откройте, что наполняет вас жизнью, помогает чувствовать близость и уверенно выражать свои желания и личные границы.',action:'Выбери своего коуча',price:'Плановая цена курса',notice:'Познакомиться с коучем можно сейчас. Голосовые AI-сессии и платная запись на этот курс пока не открыты. Только для взрослых; участие добровольное.',subtitle:'Восемь глав самопознания: от наслаждения и воображения до доверия и эмоциональной близости.',program:'Ваш путь',steps:[['Знакомство','Найдите коуча, чей характер и подход вам близки.'],['Исследование','В планируемых сессиях — диалог, образная рефлексия и личный выбор в вашем темпе.'],['Интеграция','Возьмите важное открытие и небольшой выбранный вами шаг в повседневную жизнь.']]},
 es:{title:'Coaching de amor',tagline:'El arte de la intimidad y el disfrute',description:'Descubre qué te hace sentir vital, qué te acerca a otras personas y qué te ayuda a expresar tus deseos y límites con confianza.',action:'Elige a tu coach',price:'Precio previsto del curso',notice:'Conoce a tu coach ahora. Las sesiones de voz con IA y la inscripción de pago de este curso aún no están abiertas. Solo para adultos; participación voluntaria.',subtitle:'Ocho capítulos de autoconocimiento: del disfrute y la imaginación a la confianza y la cercanía emocional.',program:'Tu recorrido',steps:[['Conectar','Encuentra un coach cuya personalidad y enfoque encajen contigo.'],['Explorar','Las sesiones previstas combinan diálogo, reflexión imaginativa y elecciones personales a tu ritmo.'],['Integrar','Lleva un descubrimiento significativo y un pequeño paso elegido por ti a tu vida cotidiana.']]}
}
export default function EroticFantasiesLanding({locale='en',course,coach='mira'}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 // Discovery only: never route a course selection into the separate private guest questionnaire.
 // Open the existing unbound coach portrait feed directly, not the catalogue's scroll anchor.
 // The page supplies a normalized public coach ID; no course, voice or checkout admission is inferred.
 const chooserHref=coachFeedProfileHref('/'+lang+'/coaching/sessions?coach='+encodeURIComponent(coach))
 const rows=EROTIC_FANTASIES_TRACK.sessions.map(s=>({id:s.id,photo:CHAPTER_PHOTOS[s.id],title:s.title[lang],description:s.focus[lang],result:s.outcome[lang],minutes:EROTIC_FANTASIES_TRACK.minutes}))
 return <CourseLanding lang={lang} id="erotic-fantasies" art="love" badge="18+" title={t.title} tagline={t.tagline} description={t.description} count={course.count} minutes={course.durationMinutes} price={course.price} priceLabel={t.price} rows={rows} beforeProgram={<LoveStoriesTrialPreview model={loveStoriesTrialPreview(lang)}/>} startHref={chooserHref} startLabel={t.action} unavailableLabel={t.notice} programTitle={t.program} programSubtitle={t.subtitle} steps={t.steps.map(([title,description])=>({title,description}))} backHref={'/'+lang+'/my-coach'}/>
}
