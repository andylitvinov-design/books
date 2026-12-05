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
