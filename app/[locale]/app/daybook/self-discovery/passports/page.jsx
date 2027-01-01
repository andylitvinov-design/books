import {notFound} from 'next/navigation'
import PersonalityV16Passports from '@/components/app/personality-v16-passports'
export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'Мои паспорта самопознания | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function Page({params}){
 const {locale}=await params
 if(locale!=='ru')notFound()
 return <PersonalityV16Passports/>
}
