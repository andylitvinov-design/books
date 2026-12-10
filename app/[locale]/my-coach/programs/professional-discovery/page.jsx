import {notFound} from 'next/navigation'
import ProfessionalDiscovery from '@/components/professional-discovery'
import {PROFESSIONAL_DISCOVERY_COPY as COPY} from '@/lib/app/professional-discovery.mjs'
import '@/app/holistic-light-tokens.css'
const locales=['en','ru','es']
export function generateStaticParams(){return locales.map(locale=>({locale}))}
export async function generateMetadata({params}){
 const {locale}=await params
 return {title:(COPY[locale]?.title||'Professional Discovery')+' | Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
}
export default async function ProfessionalDiscoveryPage({params}){
 const {locale}=await params
 if(!locales.includes(locale))notFound()
 return <ProfessionalDiscovery key={locale} locale={locale}/>
}
