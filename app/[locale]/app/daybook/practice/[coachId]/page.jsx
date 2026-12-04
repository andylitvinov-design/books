import {notFound} from 'next/navigation'
import DaybookJournal from '@/components/app/daybook-journal'
import {expressSessionPractice} from '@/lib/coaching/express-relax-practice.mjs'
import '@/app/holistic-light-tokens.css'

export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'Express Anti-Stress | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function ExpressSessionPracticePage({params}){
 const {locale,coachId}=await params
 if(!expressSessionPractice(locale,coachId))notFound()
 return <DaybookJournal key={locale+':'+coachId} locale={locale} initialProgram="express-relax" initialPracticeCoach={coachId}/>
}
