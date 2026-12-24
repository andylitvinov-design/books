import {notFound} from 'next/navigation'
import MyCoachProtocolPage from '@/components/app/my-coach-protocol-page'
import {protocolPageId,protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'Session protocol | Holistic House',robots:{index:false,follow:false,noarchive:true},referrer:'no-referrer'}
export default async function Page({params}){
 const {locale,protocolId}=await params
 const id=protocolPageId(protocolId)
 if(!id||!protocolPageHref(locale,id))notFound()
 return <MyCoachProtocolPage key={locale+':'+id} locale={locale} protocolId={id}/>
}
