export const scopes=Object.freeze(["https://www.googleapis.com/auth/cloud-platform.read-only","https://www.googleapis.com/auth/cloud-billing.readonly"])
export function nativeGoogleTokenExpiry(info,now=Date.now()){
 const required=scopes;
 const allowed=new Set([...required,'openid','email','profile','https://www.googleapis.com/auth/userinfo.email','https://www.googleapis.com/auth/userinfo.profile']);
 const granted=String(info?.scope||'').split(/\s+/).filter(Boolean);
 const seconds=Number(info?.expires_in);
 if(!required.every(scope=>granted.includes(scope))||granted.some(scope=>!allowed.has(scope))||
  !Number.isSafeInteger(seconds)||seconds<300||!Number.isSafeInteger(now))return null;
 return now+Math.min(seconds,3600)*1000-30000;
}
export function nativeGoogleGrantValid(grant,actor,id,now=Date.now()){
 return Boolean(grant&&actor?.id&&actor?.claims?.session_id&&grant.owner===actor.id&&grant.session===actor.claims.session_id&&
  grant.projectId===id&&/^\d{6,20}$/.test(grant.projectNumber)&&typeof grant.accessToken==='string'&&
  grant.accessToken.length>=20&&grant.accessToken.length<=1500&&!/\s/.test(grant.accessToken)&&
  Number.isSafeInteger(grant.expiresAt)&&grant.expiresAt>now+240000&&grant.expiresAt<=now+3600000);
}
export function challengeMatches(challenge,nonce,actor,now=Date.now()){
 return Boolean(challenge&&actor?.id&&actor?.claims?.session_id&&challenge.owner===actor.id&&challenge.session===actor.claims.session_id&&
  typeof nonce==='string'&&/^[A-Za-z0-9_-]{43}$/.test(nonce)&&challenge.nonce===nonce&&
  Number.isSafeInteger(challenge.time)&&challenge.time<=now&&now-challenge.time<=600000);
}

// Optional pre-existing owner-approved OAuth grant, provisioned only in a server-side secret store.
// Never infer a refresh grant from a screenshot or from a regular sign-in session.
export function nativeGoogleRenewableConfig(raw,expectedProjectId) {
  if(typeof raw!=='string'||raw.length>12000||typeof expectedProjectId!=='string'||!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(expectedProjectId))return null
  try {
    const row=JSON.parse(raw)
    if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(key=>!['clientId','clientSecret','refreshToken','projectId','projectNumber'].includes(key))||
       row.projectId!==expectedProjectId||typeof row.projectNumber!=='string'||!/^\d{6,20}$/.test(row.projectNumber)||
       typeof row.clientId!=='string'||!/^[A-Za-z0-9_-]{10,200}\.apps\.googleusercontent\.com$/.test(row.clientId)||
       typeof row.clientSecret!=='string'||row.clientSecret.length<10||row.clientSecret.length>500||/\s/.test(row.clientSecret)||
       typeof row.refreshToken!=='string'||row.refreshToken.length<20||row.refreshToken.length>4096||/\s/.test(row.refreshToken))return null
    return Object.freeze({clientId:row.clientId,clientSecret:row.clientSecret,refreshToken:row.refreshToken,projectId:row.projectId,projectNumber:row.projectNumber})
  }catch{return null}
}
export function createNativeGoogleRenewableReader(credentials,{fetcher=globalThis.fetch,now=Date.now}={}) {
  let cached=null
  return async ({signal}={})=>{
    if(signal?.aborted)throw Error('MINI_FREE_PROJECT_UNVERIFIED')
    if(cached&&cached.expiresAt>now()+60000)return cached.accessToken
    try{
      const body=new URLSearchParams({grant_type:'refresh_token',client_id:credentials.clientId,client_secret:credentials.clientSecret,refresh_token:credentials.refreshToken,scope:scopes.join(' ')})
      const response=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',body,redirect:'error',cache:'no-store',signal})
      if(!response.ok||signal?.aborted)throw Error()
      const data=await response.json()
      const expiry=nativeGoogleTokenExpiry(data,now())
      if(!expiry||String(data.token_type).toLowerCase()!=='bearer'||typeof data.access_token!=='string'||data.access_token.length<20||data.access_token.length>1500||/\s/.test(data.access_token)||signal?.aborted)throw Error()
      // No secret, provider response, or refresh token is returned to the browser.
      cached={accessToken:data.access_token,expiresAt:expiry}
      return cached.accessToken
    }catch{cached=null;throw Error('MINI_FREE_PROJECT_UNVERIFIED')}
  }
}


// Only fixed diagnostic codes and text, never provider payloads or credentials.
const proofCopy=Object.freeze({
 verified:['Google Free project verified. Return to My Coach and reload. This permission is temporary.','Бесплатный проект Google подтверждён. Вернитесь в My Coach и обновите страницу. Разрешение временное.'],
 start_from_site:['Continue from this page to Google.','Продолжите подключение Google с этой страницы.'],
 owner_required:['Sign in to Holistic House as the owner in this browser.','Войдите в Holistic House как владелец в этом браузере.'],
 origin_denied:['Use the main Holistic House website.','Используйте основной сайт Holistic House.'],
 disabled:['Google verification is not configured.','Проверка Google не настроена.'],
 oauth_start:['Could not start Google authorization.','Не удалось начать авторизацию Google.'],
 state_invalid:['The authorization session expired or changed.','Сессия авторизации истекла или изменилась.'],
 oauth_cancelled:['Google authorization was not completed.','Авторизация Google не завершена.'],
 exchange_failed:['The Google sign-in exchange failed.','Не удалось завершить вход Google.'],
 owner_changed:['The authorized account does not match the owner.','Аккаунт Google не совпадает с аккаунтом владельца.'],
 provider_token_missing:['Google did not return the required access token.','Google не вернул необходимый токен доступа.'],
 token_info_failed:['Google could not verify the access token.','Google не смог проверить токен доступа.'],
 scope_invalid:['Google did not grant the exact required read-only scopes.','Google не предоставил точные разрешения только на чтение.'],
 key_configuration:['The existing free Gemini key is not configured correctly.','Существующий бесплатный ключ Gemini настроен некорректно.'],
 key_lookup_denied:['API Keys API lookup failed. Check the API and lookup permission.','Не прошла проверка ключа. Проверьте API Keys API и разрешение lookup.'],
 key_identity_mismatch:['The API key could not be matched to a project.','Не удалось сопоставить API-ключ с проектом.'],
 project_read_denied:['Google project metadata could not be read.','Не удалось прочитать метаданные проекта Google.'],
 project_identity_mismatch:['The expected active project was not confirmed.','Не подтверждён ожидаемый активный проект.'],
 billing_read_denied:['Google billing status could not be read.','Не удалось прочитать состояние биллинга Google.'],
 billing_not_free:['Disabled and unlinked billing was not confirmed.','Не подтверждён отключённый и непривязанный биллинг.'],
 grant_invalid:['The temporary permission could not be saved safely.','Не удалось безопасно сохранить временное разрешение.'],
 verification_failed:['Google project verification could not be completed.','Не удалось завершить проверку проекта Google.']
})
export function nativeGoogleProofView(reason,language='en'){
 const safe=typeof reason==='string'&&Object.hasOwn(proofCopy,reason)?reason:'verification_failed'
 const ru=/^ru(?:[-,;_]|$)/i.test(String(language).slice(0,64)),ok=safe==='verified',start=safe==='start_from_site'
 const title=ru?'Подключение Google · My Coach':'Google connection · My Coach'
 const msg=proofCopy[safe][ru?1:0]
 const action=start?(ru?'Подключить Google (только чтение)':'Connect Google (read-only)'):(ru?'Вернуться в My Coach':'Return to My Coach')
 const href=start?'/api/app/my-coach/google-free-proof':(ru?'/ru/my-coach':'/en/my-coach')
 const note=ok||start?'':(ru?'Gemini не подключён. Платный режим не включён.':'No Gemini connection was opened. No paid fallback.')
 return {reason:safe,ok,start,status:ok||start?200:403,html:'<!doctype html><html lang="'+(ru?'ru':'en')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title></head><body style="font:18px system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1rem"><main><h1 style="font-size:24px">'+title+'</h1><p>'+msg+'</p><p>'+note+'</p><p><small>Code: '+safe+'</small></p><p><a href="'+href+'">'+action+'</a></p></main></body></html>'}
}
