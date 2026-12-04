import {notFound} from 'next/navigation'
import ExpressSessionPractice from '@/components/app/express-session-practice'
import {expressSessionPractice} from '@/lib/coaching/express-relax-practice.mjs'
import '@/app/holistic-light-tokens.css'

export const metadata={title:'Express Anti-Stress | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function ExpressSessionPracticePage({params}){
 const {locale,coachId}=await params
 const practice=expressSessionPractice(locale,coachId)
 if(!practice)notFound()
 return <ExpressSessionPractice key={locale+':'+coachId} locale={locale} practice={practice}/>
}
