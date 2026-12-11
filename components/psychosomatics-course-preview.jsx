import {psychosomaticsPreview} from '@/lib/coaching/psychosomatics-product.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import CourseLanding from './course-landing'
import {MyCoachPaidCourseIntroButton} from './my-coach-course-purchase-modal'

const steps={
 en:[['Observe','Notice sensations and everyday situations without assuming their cause.'],['Reflect','Explore emotions, needs and available support at your own pace.'],['Integrate','Review your observations and choose a manageable next step.']],
 ru:[['Наблюдение','Замечайте ощущения и повседневные ситуации, не предполагая их причину.'],['Самоисследование','Исследуйте эмоции, потребности и доступную поддержку в своём темпе.'],['Интеграция','Обобщите наблюдения и выберите посильный следующий шаг.']],
 es:[['Observa','Nota las sensaciones y situaciones cotidianas sin asumir su causa.'],['Reflexiona','Explora emociones, necesidades y apoyos a tu ritmo.'],['Integra','Revisa tus observaciones y elige un próximo paso alcanzable.']]
}

export default function PsychosomaticsCoursePreview({locale='en'}){
 const lang=['en','ru','es'].includes(locale)?locale:'en',course=psychosomaticsPreview(lang)
 const rows=course.rows.map(s=>{const persona=getCoachPersona(s.coachId);return {...s,coachName:persona?localCoachText(persona.name,lang):s.coachId}})
 return <CourseLanding lang={lang} preview  id={course.id} title={course.title} description={course.description} badge={course.planned} price={course.price} count={course.count} minutes={course.durationMinutes} rows={rows} steps={steps[lang].map(([title,description])=>({title,description}))} art="body" heroExtras={<MyCoachPaidCourseIntroButton course={course} lang={lang}/>} backHref={'/'+lang+'/my-coach/programs'} footer={<><h2>{course.report}</h2><p>{course.reportDescription}</p><p role="note">{course.note}</p></>}/>
}
