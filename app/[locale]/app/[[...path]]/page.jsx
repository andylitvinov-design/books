import { notFound, redirect } from 'next/navigation'
import { englishCabinetTarget } from '@/lib/app/spanish-cabinet-bridge.mjs'
import { AppWorkspaceNavigator } from '@/components/app/app-workspace'
import './workspace.css'
import './assessment-dashboard.css'
import './insights-compact.css'
import '@/components/app/psi-monitoring.css'
import '@/components/app/refinements.css'
import '@/components/app/test-runner-cards.css'
export const dynamic = 'force-dynamic'
export const revalidate = 0
export async function generateMetadata({ params, searchParams }) {
  const { locale, path = [] } = await params
  const query = await searchParams || {}
  // Only the dedicated OPORA stress entry should offer a separate OPORA install.
  // Other course/consultation screens all install the SAME Holistic House app.
  const oporaInstall = path[0] === 'course' && query.program === 'stress'
  const titles = {
    portrait: locale === 'ru' ? 'Моё пространство' : 'My Space',
    tests: locale === 'ru' ? 'Мои тесты' : 'My tests',
    portfolio: locale === 'ru' ? 'Мои результаты' : 'My results',
    progress: locale === 'ru' ? 'Мой прогресс' : locale === 'es' ? 'Mi progreso' : 'My Progress',
    'my-coaching-plan': locale === 'ru' ? 'Мой план коучинга' : locale === 'es' ? 'Mi plan de coaching' : 'My Coaching Plan',
    course: locale === 'ru' ? 'Мои курсы' : 'My courses',
    business: locale === 'ru' ? 'Мой бизнес-курс на 90 дней' : 'My 90-day business programme',
    coaching: path[1] === 'egyptian'
      ? (locale === 'ru' ? 'Египетский коучинг' : 'Egyptian Goal Planning')
      : path[1] === 'greek'
        ? (locale === 'ru' ? 'Греческий коучинг' : 'Greek Goal Planning')
        : (locale === 'ru' ? 'Личная коуч-сессия' : 'Personal Coaching Session'),
    labs: locale === 'ru' ? 'Мои лабораторные анализы' : 'My laboratory results',
    videos: locale === 'ru' ? 'Мои видео' : 'My Videos',
    wallet: locale === 'ru' ? 'Мой баланс' : 'My balance',
  }
  return {
  title: `${titles[path[0] || 'portrait'] || (locale === 'ru' ? 'Мой кабинет' : 'My cabinet')} | Holistic House`,
  manifest: oporaInstall ? (locale === 'ru' ? '/opora-antistress-ru.webmanifest' : '/opora-antistress-en.webmanifest') : (locale === 'ru' ? '/holistic-house-app-ru.webmanifest' : locale === 'es' ? '/holistic-house-app-es.webmanifest' : '/holistic-house-app.webmanifest'),
  icons: { icon: '/icons/holistic-house-teal.svg', apple: '/holistic-house-icon/180' },
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
  }
}
export default async function AppPage({ params, searchParams }) {
  const { locale, path = [] } = await params
  // Spanish Home Screen shortcuts use one verified EN/RU account until ES
  // account/OAuth parity is ready. Keep the Spanish Messages route intact.
  if (locale === 'es') {
    const target = englishCabinetTarget(path, await searchParams)
    if (!target) notFound()
    redirect(target)
  }
  if (!['en', 'ru'].includes(locale)) notFound()
  // Personal reports are the first stop in the signed-in Cabinet.
  if (path.length === 0) redirect('/' + locale + '/app/portrait')
  // A plain Practice tab/bookmark opens the approved practitioner dashboard,
  // not the legacy personal Cabinet sign-in. Explicit editor panels keep their
  // existing server-verified account scope, ownership and moderation checks.
  if (path[0] === 'practice' && path.length === 1) {
    const query = (await searchParams) || {}
    const privateEditorIntent = ['panel','materialTab','create','starter','meditation','requestId']
      .some(key => Object.hasOwn(query, key))
    if (!privateEditorIntent) redirect('/' + locale + '/practice')
  }
  // Backward-compatible saved-document links now open the exact original
  // report renderer, rather than an abbreviated dashboard item.
  if (path[0] === 'documents') {
    if (path.length === 1) redirect('/' + locale + '/app/portrait?space=reports#personal-reports')
    if (path.length === 2) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(path[1])) notFound()
      redirect('/' + locale + '/app/document-view/' + path[1])
    }
  }
  if (path[0] === 'coaching' && path.length === 2 && !['egyptian','greek'].includes(path[1])) notFound()
  if (path.length > 2 || (!['portrait','monitoring','tests','runs','results','history','consultations','settings','continue','reports','portfolio','progress','my-coaching-plan','practice','analysis','documents','course','business','coaching','labs','videos','wallet'].includes(path[0]) && path.length)) notFound()
  // Existing Analysis bookmarks are permanently useful: open the merged report archive.
  if (path[0] === 'analysis' && path.length === 1) redirect('/' + locale + '/app/portrait?space=reports#personal-reports')
  // A tab-specific workspace cannot briefly render full screens with a
  // previous tab's reduced Profile data while the next bootstrap is loading.
  return <AppWorkspaceNavigator locale={locale} path={path} />
}
