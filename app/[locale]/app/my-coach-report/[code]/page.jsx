import Link from 'next/link'
import {cookies} from 'next/headers'
import {notFound} from 'next/navigation'
import {getAppConfig} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {readMyCoachProtocol} from '@/lib/app/personal-coaching'
import {readBasicGoalReportCode} from '@/lib/app/basic-goal-telegram-code.mjs'
import {basicGoalSavedReport,basicGoalReportPdfOptions} from '@/lib/coaching/basic-goal-saved-report.mjs'
import MyCoachResultPreview from '@/components/my-coach-result-preview'
import BasicGoalReportDownload from '@/components/basic-goal-report-download'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const metadata={title:'Private session report · Holistic House',robots:{index:false,follow:false},referrer:'no-referrer'}
const copy={
 ru:{title:'Протокол-отчёт по вашей сессии',sign:'Войдите в тот же личный кабинет, в котором проходили сессию. Затем откройте эту ссылку из Telegram ещё раз.',login:'Войти в личный кабинет',archive:'Мои отчёты'},
 en:{title:'Your private session report',sign:'Sign in to the same account used for the session, then reopen this Telegram link.',login:'Sign in to your account',archive:'My reports'},
 es:{title:'Tu informe privado de sesión',sign:'Entra en la misma cuenta de la sesión y vuelve a abrir este enlace de Telegram.',login:'Entrar en mi cuenta',archive:'Mis informes'}
}
export default async function BasicGoalReportPage({params}){
 const {locale,code}=await params
 if(!Object.hasOwn(copy,locale))notFound()
 const t=copy[locale],config=getAppConfig(),ref=readBasicGoalReportCode(code,config,'view')
 if(!ref||ref.locale!==locale)notFound()
 let actor
 try{actor=await createRequestAuth({cookies:await cookies()},config).verified()}
 catch(error){
  if(error?.code!=='SIGN_IN_REQUIRED')throw error
  return <main lang={locale} style={{maxWidth:680,margin:'24px auto',padding:20}}><h1>{t.title}</h1><p>{t.sign}</p><Link prefetch={false} href={'/'+locale+'/app/my-coaching-plan?tab=reports'}>{t.login}</Link></main>
 }
 let protocol
 try{protocol=await readMyCoachProtocol(config,actor,ref.id)}
 catch(error){if(error?.code==='MY_COACH_PROTOCOL_NOT_FOUND')notFound();throw error}
 const result=basicGoalSavedReport(protocol)
 if(!result||result.locale!==locale)notFound()
 return <main lang={locale} data-basic-goal-private-report style={{maxWidth:760,margin:'24px auto',padding:20,display:'grid',gap:18,overflowWrap:'anywhere'}}>
  <h1>{t.title}</h1>
  <MyCoachResultPreview locale={locale} courseSessionId={result.courseSessionId} title={t.title} rows={result.rows} summary={result.summary} nextStep={result.nextStep}/>
  <BasicGoalReportDownload options={basicGoalReportPdfOptions(result)} locale={locale}/>
  <Link prefetch={false} href={'/'+locale+'/app/my-coaching-plan?tab=reports'}>{t.archive}</Link>
 </main>
}
