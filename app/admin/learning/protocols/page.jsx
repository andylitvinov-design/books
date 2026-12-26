import {studioLaunchCatalog} from '@/lib/coaching/coach-studio-launch.mjs'
import {stagedCoachAuditionChoices} from '@/lib/coaching/staged-coach-audition.mjs'
import {stagedAuditionHref} from '@/lib/coaching/staged-audition-navigation.mjs'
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
  const auditions=['ru','en'].flatMap(lang=>stagedCoachAuditionChoices(lang).map(choice=>({
    name:choice.name,lang,href:stagedAuditionHref(lang,choice.personaId)
  })))
  return <main className={styles.page}><h1>Protocol Studio</h1>
    <p><a href="/admin/my-coach/coaches">My Coach Studio</a></p>
    {auditions.length>0 && <section>
      <h2>Закрытая проба голоса</h2>
      <p>Только для владельца. Используйте вымышленный пример без личных данных.</p>
      {auditions.map(item=><p key={item.href}><a target="_blank" rel="noopener noreferrer" href={item.href}>
        {item.name} · {item.lang.toUpperCase()}
      </a></p>)}
    </section>}
    <ProtocolCoverage catalog={studioLaunchCatalog()}/><ProtocolStudio/><PracticeSourceInventory/></main>
}
