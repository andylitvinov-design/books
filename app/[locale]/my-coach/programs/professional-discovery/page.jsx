import {notFound} from 'next/navigation'
import View from '@/components/professional-discovery'
import {COPY} from '@/lib/app/professional-discovery.mjs'
import '@/app/holistic-light-tokens.css'
const locales=['en','ru','es']
export function generateStaticParams(){return locales.map(locale=>({locale}))}
export async function generateMetadata({params}){
 const {locale}=await params
 return {title:(COPY[locale]?.title||'Business Effectiveness')+' | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
}
export default async function Page({params}){
 const {locale}=await params
 if(!locales.includes(locale))notFound()
 return <View key={locale} locale={locale} accountStorageAvailable={process.env.HH_BUSINESS_EFFECTIVENESS_STORAGE_APPROVED==='true'}/>
}
