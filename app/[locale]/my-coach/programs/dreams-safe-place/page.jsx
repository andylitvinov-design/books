import {notFound} from 'next/navigation'
import DreamsSafePlacePractice from '@/components/dreams-safe-place-practice'
import {safePlaceScenario,safePlaceHref} from '@/lib/coaching/dreams-safe-place.mjs'
export function generateStaticParams(){return ['ru','en','es'].map(locale=>({locale}))}
export async function generateMetadata({params}){
 const {locale}=await params
 const scenario=safePlaceScenario(locale)
 if(!scenario)return {robots:{index:false}}
 return {title:scenario.title+' | Holistic House',description:scenario.description,robots:{index:false,follow:true},alternates:{canonical:safePlaceHref(locale),languages:Object.fromEntries(['ru','en','es'].map(l=>[l,safePlaceHref(l)]))}}
}
export default async function Page({params}){
 const {locale}=await params
 if(!safePlaceScenario(locale))notFound()
 return <DreamsSafePlacePractice locale={locale}/>
}
