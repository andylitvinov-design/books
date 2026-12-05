// Gate a single owner gesture without allocating a provider session.
export function captureStartGuard({allowed, checked, archiveReady, archived, attempted, running, visible, unsupported, hydrationFailed}) {
 if(!allowed)return 'ACCESS_DENIED'
 if(hydrationFailed)return 'ARCHIVE_UNAVAILABLE'
 if(!checked||!archiveReady)return 'CHECKING'
 if(archived)return 'ARCHIVE_EXISTS'
 if(attempted)return 'ATTEMPT_LOCKED'
 if(running)return 'ALREADY_RUNNING'
 if(!visible)return 'PAGE_HIDDEN'
 if(unsupported)return 'UNSUPPORTED'
 return null
}
export const captureStartMessages={CHECKING:'Проверяем устройство и закрытое хранилище…',ARCHIVE_UNAVAILABLE:'Закрытое хранилище недоступно. Запись не запускалась. Можно повторить проверку.',ARCHIVE_AUTH_REQUIRED:'Сессия администратора истекла. Войдите заново; запись не запускалась.',LOCAL_ARCHIVE_BLOCKED:'Браузер заблокировал локальное хранилище. Откройте страницу в Safari или повторите проверку. Запись не запускалась.',LOCAL_ARCHIVE_TIMEOUT:'Локальное хранилище не ответило. Откройте страницу в Safari или повторите проверку. Запись не запускалась.',LOCAL_ARCHIVE_UNAVAILABLE:'Локальное хранилище браузера недоступно. Откройте страницу в Safari. Запись не запускалась.',ARCHIVE_EXISTS:'Запись уже находится в архиве. Новый запуск не выполнялся.',ATTEMPT_LOCKED:'Попытка уже начата. Не запускайте запись повторно.',ALREADY_RUNNING:'Проверка или запись уже выполняется.',PAGE_HIDDEN:'Вернитесь на страницу, чтобы начать запись.',ACCESS_DENIED:'Сервер не разрешил бесплатную запись.',UNSUPPORTED:'Браузер не поддерживает необходимую запись MP4.'}
export async function awaitCaptureHydration(hydration, signal, current) {
 if(signal.aborted)throw Error('STOPPED')
 const result=await new Promise((resolve,reject)=>{
  const stop=()=>reject(Error('STOPPED'))
  signal.addEventListener('abort',stop,{once:true})
  Promise.resolve(hydration).then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop))
 })
 const blocked=captureStartGuard({...current(),archiveReady:!result?.failed,hydrationFailed:!result||result.failed,archived:Boolean(result?.archived)})
 if(blocked)throw Error(blocked)
}
