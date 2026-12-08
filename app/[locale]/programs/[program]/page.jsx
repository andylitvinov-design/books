import {notFound, permanentRedirect} from 'next/navigation'
import ProgramOverview from '@/components/public-program-overview'
import {getProgramOverview,PUBLIC_PROGRAMS,PROGRAM_LOCALES} from '@/lib/public-coaching-programs.mjs'

import {coachCourseDetailsHref} from '@/lib/coaching/course-catalog.mjs'

function catalogDestination(locale,program,coach){
 return ['clarity','goal','business'].includes(program) ? coachCourseDetailsHref(locale,program==='business'?'goal':program,coach) : null
}

export function generateStaticParams(){
 return PROGRAM_LOCALES.flatMap(locale=>PUBLIC_PROGRAMS.map(program=>({locale,program})))
}
export async function generateMetadata({params}){
 const {locale,program}=await params
 const p=getProgramOverview(locale,program)
 return p?{title:p.title+' | Holistic House',description:p.subtitle,alternates:{canonical:catalogDestination(locale,program)||'/'+locale+'/programs/'+program,languages:Object.fromEntries(PROGRAM_LOCALES.map(lang=>[lang,catalogDestination(lang,program)||'/'+lang+'/programs/'+program]))}}:{title:'Not found',robots:{index:false,follow:false}}
}
export default async function PublicProgramPage({params,searchParams}){
 const {locale,program}=await params
 const p=getProgramOverview(locale,program)
 if(!p)notFound()
 const destination=catalogDestination(locale,program,(await searchParams)?.coach)
 if(destination)permanentRedirect(destination)
 return <ProgramOverview program={p}/>
}
