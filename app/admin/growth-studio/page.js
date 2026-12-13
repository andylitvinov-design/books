import {createUnifiedReelDraftAction,previewUnifiedReelQueueAction} from './actions'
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
import {PINNED_INSTAGRAM_TARGETS,pinnedInstagramReady,eligibleCarmenEditorialAssets,pinnedInstagramDestination} from '@/lib/growth-studio/carmen-instagram-campaign.mjs'
import {UNIFIED_ACCOUNT_TARGETS,UNIFIED_ROUTE} from '@/lib/growth-studio/meta-instagram-unified.mjs'
import {createUnifiedStore,unifiedReady} from '@/lib/growth-studio/instagram-unified-store.mjs'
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
  const notices=await searchParams
  const notice=notices?.instagram
  const ru=locale==='ru'
  if(instagramConfig.authorizationReady){
    try{
      const instagramStore=createInstagramLoginStore()
      instagramAccounts=await Promise.all(Object.keys(META_ACCOUNT_TARGETS).map(id=>instagramStore.status(id)))
    }catch{instagramStatusError=true}
  }
  const unified=unifiedReady()
  let unifiedAccounts=[], unifiedStorageError=false
  if(unified){
    try{
      const store=createUnifiedStore()
      unifiedAccounts=await Promise.all(Object.keys(UNIFIED_ACCOUNT_TARGETS).map(id=>store.status(id)))
    }catch{unifiedStorageError=true}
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
    <section id="social-publisher-unified" aria-labelledby="instagram-unified-title">
      <h2 id="instagram-unified-title">Social Publisher · Unified Login</h2>
      <p>{ru?'Выбери ровно тот аккаунт Instagram, который указан ниже. Права на Direct обязательны для Meta, но Social Publisher не читает и не отправляет сообщения. Подключение ничего не публикует.':'Choose the matching Instagram account. Meta requires Direct permission, but Social Publisher never reads or sends messages. Connecting does not publish.'}</p>
      {typeof notices?.instagram_unified==='string'&&notices.instagram_unified.startsWith('instagram_unified_')&&
        <p role="status">{notices.instagram_unified==='instagram_unified_connected'?(ru?'Аккаунт подтверждён.':'Account verified.'):
          notices.instagram_unified==='instagram_unified_disconnected'?(ru?'Локальное подключение удалено.':'Local connection removed.'):
          (ru?'Не удалось подтвердить действие.':'The action could not be verified.')}</p>}
      {!unified?<p>{ru?'Unified Login ещё не включён. Подготовленные аккаунты:':'Unified Login is not active. Planned accounts:'}{' '}
        {Object.values(PINNED_INSTAGRAM_TARGETS).map(account=>'@'+account.handle).join(', ')}.</p>:
      unifiedStorageError?<p role="status">{ru?'Хранилище подключений недоступно.':'Connection storage unavailable.'}</p>:
        <ul>{unifiedAccounts.map(account=><li key={account.targetId}>
          <b>@{UNIFIED_ACCOUNT_TARGETS[account.targetId].handle}</b>{' '}
          {account.expiresAt?<time dateTime={account.expiresAt}>{account.expiresAt.slice(0,10)}</time>:<span>{ru?'Не подключён':'Not connected'}</span>}
          {pinnedInstagramReady(account.targetId)?<form method="post" action={UNIFIED_ROUTE+'/connect'}>
            <input name="account" type="hidden" value={account.targetId}/>
            <button type="submit">{account.expiresAt?(ru?'Переподключить':'Reconnect'):(ru?'Подключить':'Connect')}</button>
          </form>:<span>{' '}{ru?'Сначала подтвердите аккаунт в Meta.':'Verify this account in Meta first.'}</span>}
          {account.expiresAt&&<form method="post" action={UNIFIED_ROUTE+'/disconnect'}>
            <input name="account" type="hidden" value={account.targetId}/>
            <label><input type="checkbox" name="confirm" value="yes" required/>{ru?'Удалить локальное подключение. Доступ Meta можно отозвать в настройках Meta.':'Remove local connection. Revoke the app grant in Meta settings.'}</label>
            <button type="submit">{ru?'Отключить':'Disconnect'}</button>
          </form>}
        </li>)}</ul>}
    </section>
    <section id="native-reel-editor" aria-labelledby="native-reel-title">
      <h2 id="native-reel-title">{ru?'Reels · черновик и проверка':'Reels · draft and preflight'}</h2>
      <p>{ru?'Этот раздел не отправляет и не ставит ролики в очередь. Для @mylife.aicoach пока нет утверждённого видео.':'This section does not send or enqueue posts. @mylife.aicoach does not yet have an approved video.'}</p>
      {notices?.native_reel==='draft_saved'&&<p role="status">{ru?'Черновик сохранён. Утвердите его в списке ниже.':'Draft saved. Approve it in the list below.'}</p>}
      {notices?.native_reel==='draft_rejected'&&<p role="status">{ru?'Черновик не сохранён. Проверьте поля и доступность хранилища.':'Draft not saved. Check the fields and storage availability.'}</p>}
      {notices?.native_reel==='connect_first'&&<p role="status">{ru?'Сначала подтвердите подключение в Meta.':'Verify the Meta connection first.'}</p>}
      {notices?.native_reel==='preview_ready'&&<p role="status">{ru?'Ролик и подключение прошли проверку. Ничего не отправлено.':'Media and connection passed preflight. Nothing was sent.'}</p>}
      {notices?.native_reel==='preview_rejected'&&<p role="status">{ru?'Проверка не пройдена. Проверьте утверждение и время публикации.':'Preflight failed. Check approval and publication time.'}</p>}
      {storageReady&&<form action={createUnifiedReelDraftAction}>
        <label>Reel <select name="selection" required defaultValue="">
          <option value="">{ru?'Выберите ролик и профиль':'Choose media and account'}</option>
          {Object.entries(PINNED_INSTAGRAM_TARGETS).flatMap(([target,channel])=>
            eligibleCarmenEditorialAssets(target).map(asset=><option key={target+':'+asset.id} value={target+':'+asset.id}>@{channel.handle} · {asset.id}</option>))}
        </select></label>
        <label>{ru?'Название':'Title'} <input name="title" required maxLength={120}/></label>
        <label>{ru?'Подпись':'Caption'} <textarea name="caption" required maxLength={2200}/></label>
        <label>{ru?'Время публикации (UTC)':'Publication time (UTC)'} <input name="scheduledAt" placeholder="2026-12-20T16:00:00.000Z" maxLength={35}/></label>
        <button type="submit">{ru?'Сохранить черновик':'Save draft'}</button>
      </form>}
      {initialRecords.filter(post=>post.status==='approved'&&pinnedInstagramDestination(post.socialAccountId)).map(post=>
        <form key={post.id} action={previewUnifiedReelQueueAction}>
          <input type="hidden" name="id" value={post.id}/>
          <input type="hidden" name="revision" value={post.revision}/>
          <button type="submit">{ru?'Проверить без отправки':'Check without sending'} · {post.title}</button>
        </form>)}
    </section>
    <GrowthStudio initialLocale={locale} initialRecords={initialRecords} storageReady={storageReady}
      telegram={telegramPublicStatus()}/>
  </main>
}
