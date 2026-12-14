import { redirect } from 'next/navigation'
import { requireAdminRequest } from '@/lib/prescriptions/admin'
import ProtocolStudio from './protocol-studio'
import ProtocolCoverage from './protocol-coverage'
import PracticeSourceInventory from './practice-source-inventory'
import styles from '../learning.module.css'

export const dynamic='force-dynamic'
export const metadata={title:'Protocol Studio · Learning Studio',robots:{index:false,follow:false}}
export default async function Page(){
  if(!await requireAdminRequest())redirect('/admin/login')
  return <main className={styles.page}><h1>Protocol Studio</h1><ProtocolStudio/><ProtocolCoverage/><PracticeSourceInventory/></main>
}
