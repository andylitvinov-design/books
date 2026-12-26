import Image from 'next/image'
import Link from 'next/link'
import {notFound} from 'next/navigation'
import {readCoachStudioPublicCard} from '@/lib/app/my-coach-studio-public'
import styles from './page.module.css'

export const dynamic = 'force-dynamic'
export const metadata = {title:'My Coach · Holistic House', robots:{index:false,follow:true}}

const copy = {
 ru:{back:'Все коучи', approach:'Как работает коуч', available:'Пока доступна презентация. Живой голос ещё не подключён.'},
 en:{back:'All coaches', approach:'Coaching approach', available:'The introduction is available. Live voice is not enabled yet.'},
 es:{back:'Todos los coaches', approach:'Enfoque', available:'La presentación está disponible. La voz en directo aún no está habilitada.'},
}

export default async function StudioPublicCoachPage({params}) {
 const {locale,slug} = await params
 if (!Object.hasOwn(copy,locale)) notFound()
 const card=await readCoachStudioPublicCard(slug,locale)
 if (!card) notFound()
 const t=copy[locale]
 return <main className={styles.main} lang={locale}>
   <Link href={'/'+locale+'/my-coach'}>{t.back}</Link>
   <article className={styles.card} aria-labelledby="studio-public-coach-name">
     <Image className={styles.photo} unoptimized src={card.portrait} width={640} height={800}
       alt={card.alt} sizes="(max-width: 650px) 100vw, 320px" />
     <div>
       <h1 id="studio-public-coach-name">{card.name}</h1>
       <p>{card.role}</p>
       <p>{card.description}</p>
       {card.approach && <><h2>{t.approach}</h2><p>{card.approach}</p></>}
       <p className={styles.status}>{t.available}</p>
     </div>
   </article>
 </main>
}
