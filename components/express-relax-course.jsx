import {expressRelaxSessionHref,expressRelaxLandingStart} from '@/lib/coaching/express-relax-completion.mjs'
import {getVisibleCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'

const copy={
  "en": {
    "badge": "Free course",
    "tagline": "The Art of Relaxation",
    "description": "Each AI coach offers a different way to rest. A session begins with a brief conversation, then continues with a two-part guided practice and a check-in in the middle. The coach explains the practice and waits for your permission to begin. You can stop at any time.",
    "program": "The Art of Relaxation",
    "subtitle": "Choose a coach and a way to rest.",
    "start": "Start free course",
    "startStandalone": "Start free session",
    "unavailable": "This coach’s relaxation session is not available in this language. Choose another coach below.",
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
    "tagline": "Искусство расслабления",
    "description": "У каждого ИИ-коуча свой способ помочь вам отдохнуть. Сессия начинается с короткой беседы, затем коуч ведёт практику в два этапа и спрашивает о вашем состоянии между ними. Коуч объяснит практику и дождётся вашего согласия. Остановиться можно в любой момент.",
    "program": "Искусство расслабления",
    "subtitle": "Выберите коуча и подходящий способ отдохнуть.",
    "start": "Начать бесплатно",
    "startStandalone": "Начать бесплатную сессию",
    "unavailable": "Сессия расслабления с этим коучем пока недоступна на этом языке. Выберите другого коуча ниже.",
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
    "startStandalone": "Iniciar sesión gratis",
    "unavailable": "La sesión de relajación con este coach no está disponible en este idioma. Elige otro coach abajo.",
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
 const rows=offer.rows.map(row=>{
  const persona=getCoachPersona(row.coachId)
  return {...row,id:'express_relax_'+row.coachId,coachName:localCoachText(persona.name,lang),href:expressRelaxSessionHref(lang,row.coachId),actionLabel:t.open}
 })
 const start=expressRelaxLandingStart(lang,coach,rows)
 return <CourseLanding lang={lang} id="express-relax" title={offer.title} badge={t.badge} tagline={t.tagline} description={t.description} price={offer.price} count={rows.length} minutes={offer.durationMinutes} rows={rows} programTitle={t.program} programSubtitle={t.subtitle} startHref={start?.href} startLabel={start?(start.standalone?t.startStandalone:t.start)+' · '+start.coachName:undefined} unavailableLabel={!start?t.unavailable:null} steps={t.steps} showExample archiveHref={'/'+lang+'/app/daybook?program=express-relax'} archiveLabel={t.archive}/>
}
