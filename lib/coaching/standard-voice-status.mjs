const relayReasons=new Set(['session_not_admitted','allowance_busy','allowance_unavailable','provider_setup_failed','provider_disconnected','processing_unavailable'])

export function standardVoiceRelayReason(reason){
  return relayReasons.has(reason)?reason:null
}

const notices={
  connection:['Связь прервалась. Повторите голосовое подключение.','The voice connection was interrupted. Retry the connection.'],
  owner_required:['Голосовая практика доступна только в подтверждённом аккаунте владельца.','Voice practice requires the verified owner account.'],
  protocol_registry_unavailable:['Сервер не включил реестр протоколов.','The server has not enabled the protocol registry.'],
  allowance_unavailable:['Сервер не смог предоставить время для голосовой практики.','The server could not allocate time for voice practice.'],
  allowance_busy:['Предыдущее голосовое подключение ещё освобождается. Повторите чуть позже.','The previous voice connection is still being released. Retry shortly.'],
  feature_disabled:['Разрешённый режим Gemini Live Free для этой практики не включён.','The approved Gemini Live Free mode for this practice is disabled.'],
  free_tier_unconfirmed:['Бесплатный режим Gemini Live ещё не подтверждён.','Gemini Live Free tier has not been confirmed.'],
  audio_processing_unapproved:['Режим обработки аудио в Gemini Live Free ещё не утверждён.','Gemini Live Free audio processing has not been approved.'],
  processing_unavailable:['Сервер не подтвердил разрешённый режим обработки аудио.','The server could not confirm the approved audio processing mode.'],
  free_key_unavailable:['Сервер не настроил доступ к Gemini Live Free.','The server has not configured Gemini Live Free access.'],
  free_key_conflict:['Сервер не подтвердил отдельный доступ к Gemini Live Free.','The server could not verify separate Gemini Live Free access.'],
  free_model_unavailable:['Настроенная модель недоступна для Gemini Live Free.','The configured model is unavailable for Gemini Live Free.'],
  region_unknown:['Сервер не смог определить, разрешён ли голос в вашем регионе.','The server could not verify that voice is permitted in your region.'],
  region_unavailable:['Этот режим обработки голосового аудио недоступен в вашем регионе.','This audio processing mode is unavailable in your region.'],
  session_not_admitted:['Сервер не подтвердил голосовой запуск выбранного сеанса.','The server did not admit voice for the selected session.'],
  provider_setup_failed:['Не удалось запустить диалог в Gemini Live.','The Gemini Live dialogue could not start.'],
  provider_disconnected:['Связь с Gemini Live прервалась.','The Gemini Live connection was interrupted.'],
  login:['Для проверки голосовой связи снова войдите в аккаунт.','Sign in again to check voice access.'],
  unavailable:['Не удалось проверить доступ к голосовой связи.','Voice access could not be checked.'],
}

export function standardVoiceNotice(reason,locale){
  return Object.hasOwn(notices,reason)?notices[reason][locale==='ru'?0:1]:null
}
