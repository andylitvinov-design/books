import {notFound} from 'next/navigation'
import ClientCoachWorkspace from '@/components/app/client-coach-workspace'
export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'My personal coach | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function PersonalCoachPage({params}){
 const {locale}=await params
 if(!['ru','en'].includes(locale)||process.env.HH_CLIENT_COACH_DRAFTS_ENABLED!=='true')notFound()
 return <ClientCoachWorkspace locale={locale}/>
}
