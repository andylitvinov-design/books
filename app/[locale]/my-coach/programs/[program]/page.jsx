import BrightMindCourse from '@/components/bright-mind-course'
import {coachFormatCurriculum} from '@/lib/coaching/coach-format-curriculum.mjs'
import CourseLanding from '@/components/course-landing'
import {NEW_COACH_OFFER_IDS,publicCoachOfferCopy,publicCoachVariantSummary} from '@/lib/coaching/public-coach-offers.mjs'
import {coachCourseEntryHref} from '@/lib/coaching/course-catalog.mjs'
import InnerPowerCourse from '@/components/inner-power-course'
import SelfDiscoveryCourse from '@/components/self-discovery-course'
import PsychosomaticsCoursePreview from '@/components/psychosomatics-course-preview'
import ExpressRelaxCourse from '@/components/express-relax-course'
import {notFound,permanentRedirect} from 'next/navigation'
import {metadataBaseFor} from '@/data/site-metadata'
import {COACH_LAUNCH_IDS,COACH_COMPARISON_LOCALES} from '@/lib/coach-program-comparison.mjs'
import {getCoachCourseLaunch,normalizeLaunchCoach,coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import MyCoachCourseLaunch from '@/components/my-coach-course-launch'

export function generateStaticParams(){return COACH_COMPARISON_LOCALES.flatMap(locale=>COACH_LAUNCH_IDS.map(program=>({locale,program})))}
export async function generateMetadata({params}){
 const {locale,program}=await params
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)return {title:'Not found',robots:{index:false}}
 return {metadataBase:metadataBaseFor(),title:launch.course.title+' | Holistic House',description:launch.intro,
  alternates:{canonical:coachCourseLaunchHref(locale,program),languages:Object.fromEntries(COACH_COMPARISON_LOCALES.map(lang=>[lang,coachCourseLaunchHref(lang,program)]))}}
}
export default async function CoachCourseLaunchPage({params,searchParams}){
 const {locale,program}=await params
 const launch=getCoachCourseLaunch(locale,program)
 if(!launch)notFound()
 const query=await searchParams
 if(program==='bright-mind-coaching')return <BrightMindCourse locale={locale} tradition={query?.tradition} course={launch.course}/>
 if(program==='personality-assessment')return <SelfDiscoveryCourse locale={locale} publicId="personality-assessment"/>
 if(NEW_COACH_OFFER_IDS.includes(program)){
 const course=launch.course,t=publicCoachOfferCopy(locale),coach=normalizeLaunchCoach(query?.coach)
 const startHref=program==='basic-coaching'?coachCourseEntryHref(locale,'clarity',coach):program==='personality-assessment'?coachCourseEntryHref(locale,'self-discovery',coach):null
 const curriculum=coachFormatCurriculum(program,locale)
 const timingWords=({en:{timing:'Session timing',lessons:'lessons',legacyCoach:'Open existing free coaching session',legacyAssessment:'Open existing self-discovery exercises',legacyNote:'The new curriculum is shown here. The available free entry currently opens the existing course, not a newly bound session.',minutes:'min'},ru:{timing:'Тайминг сессии',lessons:'занятий',legacyCoach:'Открыть действующую бесплатную сессию',legacyAssessment:'Открыть действующие упражнения самопознания',legacyNote:'Здесь показана новая программа. Доступный бесплатный вход пока открывает действующий курс, а не новый отдельный протокол.',minutes:'мин'},es:{timing:'Duración de la sesión',lessons:'lecciones',legacyCoach:'Abrir sesión gratuita existente',legacyAssessment:'Abrir ejercicios de autoconocimiento existentes',legacyNote:'Aquí se muestra el nuevo programa. El acceso gratuito disponible aún abre el curso existente, no una sesión nueva vinculada.',minutes:'min'}})[locale]
 const note=program==='personality-assessment'?({en:'Reflective self-assessment, not a clinical diagnosis.',ru:'Самопознание и самооценка, не клиническая диагностика.',es:'Autoevaluación reflexiva, no diagnóstico clínico.'})[locale]:null
 return <CourseLanding lang={locale} id={program} title={course.title} description={course.description} price={course.price} count={course.count} countLabel={curriculum.modules?timingWords.lessons:undefined} minutes={course.durationMinutes} rows={course.rows} startHref={startHref} startLabel={program==='personality-assessment'?timingWords.legacyAssessment:timingWords.legacyCoach} preview={!startHref} unavailableLabel={!startHref?t.soon:undefined} footer={<>{startHref&&<p>{timingWords.legacyNote}</p>}{course.variants?.map(v=><p key={v.id}>{publicCoachVariantSummary(locale,v)}</p>)}{note&&<p>{note}</p>}{curriculum.modules?.map(m=><p key={m.id}><strong>{m.title}</strong> · {m.lessons.length} {timingWords.lessons}</p>)}{curriculum.phases&&<details><summary>{timingWords.timing} · {curriculum.durationSeconds/60} {timingWords.minutes}</summary><ol>{curriculum.phases.map(p=><li key={p.id}>{Math.floor(p.from/60)}:{String(p.from%60).padStart(2,'0')}–{Math.floor(p.to/60)}:{String(p.to%60).padStart(2,'0')} · {p.title}</li>)}</ol></details>}{course.variants?.map(v=>{const relaxed=coachFormatCurriculum(program,locale,v.id);return <details key={v.id}><summary>{v.title} · {v.durationMinutes} {timingWords.minutes}</summary><ol>{relaxed.phases.map(p=><li key={p.id}>{Math.floor(p.from/60)}:{String(p.from%60).padStart(2,'0')}–{Math.floor(p.to/60)}:{String(p.to%60).padStart(2,'0')} · {p.title}</li>)}</ol></details>})}</>}/>
 }
 if(program==='inner-power')return <InnerPowerCourse locale={locale}/>
 if(launch.course.previewOnly)return <PsychosomaticsCoursePreview locale={locale}/>
 if(program==='express-relax')return <ExpressRelaxCourse locale={locale}/>
 if(program==='self-discovery')return <SelfDiscoveryCourse locale={locale}/>
 if(launch.course.id!==program)permanentRedirect(coachCourseLaunchHref(locale,launch.course.id,query?.coach))
 return <MyCoachCourseLaunch key={locale+':'+program+':'+normalizeLaunchCoach(query?.coach)} launch={launch} initialCoach={normalizeLaunchCoach(query?.coach)}/>
}
