import {notFound} from 'next/navigation'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import V16OwnerEditor from '@/components/app/personality-v16-owner-editor'
export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'Самопознание V16 · редактор курса',robots:{index:false,follow:false}}
export default async function V16EditorPage(){
 if(!await requireAdminRequest())notFound()
 return <V16OwnerEditor/>
}
