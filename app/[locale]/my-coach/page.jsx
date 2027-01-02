import {clarityResumeRunId} from '@/lib/coaching/clarity-resume-scope.mjs'
import {goalTopicById} from '@/lib/coaching/coach-program-topics.mjs'
import {clarityDay} from '@/lib/coaching/clarity-entry-link.mjs'
import { notFound } from 'next/navigation'
import MyCoachCatalog from '@/components/my-coach-catalog'
import {coachStudioCardsApproved} from '@/lib/app/my-coach-studio-public'
import {getMyCoachCatalogData} from '@/lib/my-coach-catalog-data.mjs'
import { metadataBaseFor } from '@/data/site-metadata'
import styles from './page.module.css'

const locales = ['en', 'ru', 'es']
const metadata = {
  en: { title: 'My Coach · AI coaches & real practitioners | Holistic House',
    description: 'Explore AI coaches and real human practitioners, and request a personal psychotherapy session.' },
  ru: { title: 'My Coach · AI-коучи и реальные специалисты | Holistic House',
    description: 'Выберите AI-коуча или реального терапевта для индивидуальной сессии.' },
  es: { title: 'My Coach · Coaches IA y profesionales reales | Holistic House',
    description: 'Elige un coach de IA o un profesional real y solicita una sesión de terapia individual.' },
}
export function generateStaticParams() { return locales.map(locale => ({ locale })) }
export async function generateMetadata({ params }) {
  const { locale } = await params
  if (!locales.includes(locale)) return { title: 'Not found', robots: { index: false } }
  return {
    metadataBase: metadataBaseFor(), ...metadata[locale],
    alternates: {
      canonical: '/' + locale + '/my-coach',
      languages: { en: '/en/my-coach', ru: '/ru/my-coach', es: '/es/my-coach', 'x-default': '/en/my-coach' },
    },
  }
}
export default async function MyCoachPage({ params, searchParams }) {
  const { locale } = await params
  if (!locales.includes(locale)) notFound()
  const query=await searchParams
  const day=clarityDay(query?.clarityDay)
  const goalCourseId=goalTopicById(query?.goalCourse)?.id??null
  if((query?.clarityDay!==undefined&&!day)||(query?.goalCourse!==undefined&&(!goalCourseId||day)))notFound()
  if(query?.courseRunId!==undefined&&(!day||!clarityResumeRunId(query.courseRunId)))notFound()
  return <div className={styles.page} lang={locale} data-my-coach-page>
    <MyCoachCatalog studioCardsEnabled={coachStudioCardsApproved()} clientCoachEnabled={process.env.HH_CLIENT_COACH_DRAFTS_ENABLED==='true'&&['ru','en'].includes(locale)} locale={locale} goalCourseId={goalCourseId} clarityDay={day} courseRunId={clarityResumeRunId(query?.courseRunId)}
      catalogData={getMyCoachCatalogData(locale,goalCourseId?'goal':day?'clarity':null)} />
    <nav className={styles.header} aria-label={{en:'Free self-checks',ru:'Бесплатные тесты',es:'Pruebas gratuitas'}[locale]}>
      <a href={'/'+locale+'/tests'} data-my-coach-test-guide style={{display:'inline-flex',alignItems:'center',minHeight:44,padding:'0 6px'}}>{{en:'How free self-checks work',ru:'Как работают бесплатные тесты',es:'Cómo funcionan las pruebas gratuitas'}[locale]}</a>
    </nav>
  </div>
}
