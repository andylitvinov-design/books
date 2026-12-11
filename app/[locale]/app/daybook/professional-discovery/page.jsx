import {notFound} from 'next/navigation'
import BusinessEffectivenessAccount from '@/components/business-effectiveness-account'
import {COPY} from '@/lib/app/professional-discovery.mjs'
import {storageEnabled} from '@/lib/app/professional-discovery-storage-contract.mjs'
import '@/app/holistic-light-tokens.css'
export const dynamic='force-dynamic'
export const revalidate=0
export async function generateMetadata({params}){
 const {locale}=await params
 return {title:(COPY[locale]?.title||'Business Effectiveness')+' | Holistic House',robots:{index:false,follow:false,noarchive:true},referrer:'no-referrer'}
}
export default async function WorkHistoryPage({params}){
 const {locale}=await params
 if(!['en','ru','es'].includes(locale)||!storageEnabled())notFound()
 return <BusinessEffectivenessAccount key={locale} locale={locale}/>
}
