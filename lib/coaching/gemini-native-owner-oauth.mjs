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
