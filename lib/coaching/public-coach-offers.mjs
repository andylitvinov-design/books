import {expressRelaxCatalogIds} from './express-relax-catalog.mjs'
import {coachCourseTitle} from './course-catalog.mjs'
import {applyCoachCreditCatalogPricing} from './coach-credit-tariff.mjs'
import {EROTIC_FANTASIES_TRACK} from './erotic-fantasies-curriculum.mjs'
import {PERSONALITY_ASSESSMENT_V8,PERSONALITY_MODULES} from '../app/personality-assessment-v8.mjs'
import {BRIGHT_MIND_MODULE_PRICE_EUR,brightMindModules} from './bright-mind-coaching.mjs'
import {coachFormatLandingRows} from './coach-format-curriculum.mjs'
import {EXPRESS_RELAX_LIVE_TIMING} from './express-dialogue-timing.mjs'
// Owner's My Coach product formats, 2026-12-04.
// Public offers are independent of stored course runs and checkout SKUs.
export const PUBLIC_COACH_OFFER_IDS=Object.freeze(['express-relax','basic-coaching','dreams-coaching','bright-mind-coaching','advanced-anti-stress','personality-assessment','erotic-fantasies'])
export const NEW_COACH_OFFER_IDS=Object.freeze(PUBLIC_COACH_OFFER_IDS.slice(1))
const COPY={
 en:{free:'Free',assessment:'4 modules · 16 lessons',soon:'Enrollment not yet open',start:'Start free session',open:'Open self-assessment',relaxed:'Relaxed Style',each:'min each',basic:['Basic Anti-Stress','Short guided relaxation practices.'],coaching:['Basic Coaching','One guided session to clarify your goal through the life balance wheel and choose a practical first step.'],dreams:['Dreams Coaching','Explore your aspirations and turn them into a meaningful direction.'],bright:['Bright Mind Coaching','Cultivate clarity, attention and creative thinking through guided imagery and active practice. Choose a tradition; each module is a separate course.'],advanced:['Relax Pro','Eight guided resource meditations for rest, protection, stability, vitality and inner support.'],personality:['Self-discovery','Four independent life-area modules, private passports and development plans. Self-assessment, not a clinical diagnosis.']},
 ru:{free:'Бесплатно',assessment:'4 модуля · 16 занятий',soon:'Запись пока не открыта',start:'Начать бесплатную сессию',open:'Открыть самопознание',relaxed:'Relaxed Style',each:'мин',basic:['Базовый антистресс','Короткие практики расслабления с коучем.'],coaching:['Базовый коучинг','Одна сессия для прояснения цели через колесо жизненного баланса и выбора реального первого шага.'],dreams:['Коучинг мечты','Исследуйте свои стремления и найдите значимое направление.'],bright:['Bright Mind Coaching','Развивайте ясность, внимание и творческое мышление через образное погружение и активные практики. Каждая традиция — отдельный курс.'],advanced:['Relax Pro','Восемь глубоких ресурсных медитаций для отдыха, защищённости, устойчивости, жизненных сил и внутренней поддержки.'],personality:['Самопознание','Четыре самостоятельных модуля, личные паспорта и программы развития. Самооценка, не клиническая диагностика.']},
 es:{free:'Gratis',assessment:'4 módulos · 16 lecciones',soon:'Inscripción aún no disponible',start:'Iniciar sesión gratis',open:'Abrir autoevaluación',relaxed:'Relaxed Style',each:'min por sesión',basic:['Antiestrés básico','Siete prácticas breves de relajación guiada.'],coaching:['Coaching básico','Una sesión para aclarar tu meta con la rueda del equilibrio vital y elegir un primer paso real.'],dreams:['Coaching de sueños','Explora tus aspiraciones y encuentra una dirección significativa.'],bright:['Bright Mind Coaching','Cultiva claridad, atención y creatividad mediante imaginación guiada y práctica activa. Cada tradición es un curso independiente.'],advanced:['Relax Pro','Ocho meditaciones guiadas de recursos para descansar, cultivar protección, estabilidad, vitalidad y apoyo interior.'],personality:['Autoconocimiento','Cuatro módulos independientes, pasaportes privados y planes de desarrollo. Autoevaluación, no diagnóstico clínico.']}
}
export function publicCoachOfferCopy(locale='en'){return COPY[locale]||COPY.en}
export function publicCoachOffers(locale='en',express){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const money=n=>new Intl.NumberFormat(lang==='en'?'en-IE':lang,{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n)
 // Prefer the canonical catalog title for shared IDs. Offer-only formats keep their own copy.
 const make=(id,key,count,durationMinutes,amount,available,artId)=>({id,title:coachCourseTitle(id,lang)||t[key][0],description:t[key][1],count,durationMinutes,amount,price:amount===0?t.free:money(amount),available,artId,publicFormat:true,rows:coachFormatLandingRows(id,lang),planned:available?null:t.soon})
 return [
  {...express,...make('express-relax','basic',expressRelaxCatalogIds(lang).length,EXPRESS_RELAX_LIVE_TIMING.durationSeconds/60,0,true,'express-relax'),rows:express?.rows||[],promotion:express?.promotion||null},
  make('basic-coaching','coaching',1,20,0,true,'clarity'),
  make('dreams-coaching','dreams',6,20,10,false,'goal'),
  {...make('bright-mind-coaching','bright',4,30,BRIGHT_MIND_MODULE_PRICE_EUR,false,'bright-mind-coaching'),traditions:brightMindModules(lang),summary:({en:'4 sessions · 30 min each · per module',ru:'4 сессии · по 30 мин · за модуль',es:'4 sesiones · 30 min por sesión · por módulo'})[lang]},
  {...make('advanced-anti-stress','advanced',8,20,20,false,'anti-stress'),variants:[{id:'relaxed-style',title:t.relaxed,count:8,durationMinutes:30,amount:30,price:money(30)}]},
  {...make('personality-assessment','personality',PERSONALITY_ASSESSMENT_V8.length,null,0,true,'self-discovery'),summary:t.assessment,rows:PERSONALITY_ASSESSMENT_V8.map(row=>({id:row.id,title:row.title[lang],module:PERSONALITY_MODULES[row.module-1].title[lang],description:row.stages.map(s=>s.title[lang]).join(' · ')}))},
  {id:'erotic-fantasies',title:EROTIC_FANTASIES_TRACK.title[lang],description:({en:'18+ · Eight imaginative exercises for sensual self-awareness, emotional wellbeing and personal boundaries.',ru:'18+ · Восемь образных игр для чувственного самопознания, эмоционального благополучия и личных границ.',es:'18+ · Ocho juegos de imaginación para el autoconocimiento sensorial, el bienestar emocional y los límites personales.'})[lang],count:EROTIC_FANTASIES_TRACK.sessions.length,durationMinutes:EROTIC_FANTASIES_TRACK.minutes,amount:EROTIC_FANTASIES_TRACK.plannedPriceUsd,currency:'USD',price:'US$'+EROTIC_FANTASIES_TRACK.plannedPriceUsd,available:false,publicFormat:true,artId:'love',rows:EROTIC_FANTASIES_TRACK.sessions.map(s=>({id:s.id,title:s.title[lang],description:s.focus[lang],result:s.outcome[lang]})),planned:({en:'Free self-guided exercises · paid voice course not yet open',ru:'Самостоятельные упражнения бесплатно · голосовой курс пока закрыт',es:'Ejercicios autónomos gratis · curso de voz aún cerrado'})[lang]}
 ].map(product=>applyCoachCreditCatalogPricing(product,lang))
}
export function publicCoachOffer(locale,id){return publicCoachOffers(locale).find(p=>p.id===id)||null}
export function publicCoachVariantSummary(locale,variant){
 const t=publicCoachOfferCopy(locale)
 return variant.title+' · '+variant.count+' × '+variant.durationMinutes+' '+t.each+' · '+variant.price
}
