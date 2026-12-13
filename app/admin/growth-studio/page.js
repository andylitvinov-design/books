import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {PrescriptionAdminHeader} from '@/components/prescription-admin-header'
import GrowthStudio from '@/components/growth-studio'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {getGrowthStudioStore} from '@/lib/growth-studio/store'
import {telegramPublicStatus} from '@/lib/growth-studio/telegram.mjs'
import {uiLocaleCookie} from '@/lib/ui-locale'
import {META_ACCOUNT_TARGETS} from '@/lib/growth-studio/meta-instagram.mjs'
import {createInstagramLoginStore,growthInstagramLoginStatus,IG_ROUTE} from '@/lib/growth-studio/instagram-login-store.mjs'
export const dynamic = 'force-dynamic'
export const metadata = {title:'Growth Studio · Holistic House',robots:{index:false,follow:false}}

export default async function GrowthStudioPage({searchParams}) {
  if (!await requireAdminRequest()) redirect('/admin/login?destination=growth')
  const locale = (await cookies()).get(uiLocaleCookie)?.value === 'ru' ? 'ru' : 'en'
  let initialRecords = [], storageReady = false
  try {
    const store = getGrowthStudioStore()
    if (store) {initialRecords = await store.list(); storageReady = true}
  } catch {
    // Never present unsaved browser-only data as durable editorial records.
  }
  const instagramConfig=growthInstagramLoginStatus()
  let instagramAccounts=[]
  let instagramStatusError=false
  const notice=(await searchParams)?.instagram
  const ru=locale==='ru'
  if(instagramConfig.authorizationReady){
    try{
      const instagramStore=createInstagramLoginStore()
      instagramAccounts=await Promise.all(Object.keys(META_ACCOUNT_TARGETS).map(id=>instagramStore.status(id)))
    }catch{instagramStatusError=true}
  }
  return <main className="prescription-admin-shell">
    <PrescriptionAdminHeader initialLocale={locale} compactMarketing
      title={{en:'Growth Studio',ru:'Центр продвижения'}}
      description={{
        en:'Prepare and plan posts across your brands. External publishing is not activated.',
        ru:'Готовьте публикации разных проектов. Автопубликация пока не подключена.',
      }}
    />
    <section id="social-publisher" aria-labelledby="instagram-login-title">
      <h2 id="instagram-login-title">Social Publisher · Instagram Login</h2>
      <p>{ru?'Прямое подключение Instagram. Здесь подключаются аккаунты; соединение само по себе ничего не публикует.':'Connect Instagram directly. Connecting an account does not publish anything.'}</p>
      {typeof notice==='string'&&notice.startsWith('instagram_login_')&&
        <p role="status">{notice==='instagram_login_connected'?(ru?'Аккаунт подтверждён при подключении.':'Account identity verified at connection.'):
          notice==='instagram_login_disconnected'?(ru?'Локальное подключение отключено.':'Local connection removed.'):
          (ru?'Действие не выполнено. Откройте статус подключения, чтобы проверить состояние.':'Action not completed. Check connection status.')}</p>}
      {!instagramConfig.authorizationReady?<p>{ru?'Сначала нужен настроенный продукт Instagram в Meta Developers.':'Configure the Instagram product in Meta Developers first.'}</p>:
        instagramStatusError?<p role="status">{ru?'Хранилище недоступно.':'Connection storage unavailable.'}</p>:
        <ul>{instagramAccounts.map(account=><li key={account.targetId}>
          <b>@{META_ACCOUNT_TARGETS[account.targetId].handle}</b>{' '}
          {account.expiresAt?<span>{ru?'Авторизация сохранена до':'Authorization saved until'}{' '}<time dateTime={account.expiresAt}>{account.expiresAt.slice(0,10)}</time></span>:
            <span>{ru?'Не подключён':'Not connected'}</span>}
          <form method="post" action={IG_ROUTE+'/connect'}>
            <input name="account" type="hidden" value={account.targetId}/>
            <button type="submit">{account.expiresAt?(ru?'Переподключить':'Reconnect'):(ru?'Подключить':'Connect')}</button>
          </form>
          {account.expiresAt&&<form method="post" action={IG_ROUTE+'/disconnect'}>
            <input name="account" type="hidden" value={account.targetId}/>
            <label><input type="checkbox" name="confirm" value="yes" required/>{ru?'Подтверждаю отключение здесь':'Confirm local disconnect'}</label>
            <button type="submit">{ru?'Отключить':'Disconnect'}</button>
          </form>}
        </li>)}</ul>}
    </section>
    <GrowthStudio initialLocale={locale} initialRecords={initialRecords} storageReady={storageReady}
      telegram={telegramPublicStatus()}/>
  </main>
}
