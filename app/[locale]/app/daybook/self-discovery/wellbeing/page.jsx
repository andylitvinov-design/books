import {notFound} from 'next/navigation'
import WellbeingGolden from '@/components/app/wellbeing-golden'
export const dynamic='force-dynamic'
export const metadata={title:'Моё самочувствие | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
export default async function WellbeingPage({params}){
 const {locale}=await params
 if(locale!=='ru')notFound()
 return <WellbeingGolden/>
}
