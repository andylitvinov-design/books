export function validGoogleProjectIdentity(projectId, projectNumber) {
  return typeof projectId === 'string' && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) &&
    typeof projectNumber === 'string' && /^\d{6,20}$/.test(projectNumber)
}

// Recheck key ownership, project state and billing before every Gemini connection.
// The lookup URL contains a credential. Only a boolean may leave this boundary.
export async function confirmsUnbilledGoogleKey({apiKey, projectId, projectNumber, getAccessToken, fetcher, signal}) {
  try {
    signal.throwIfAborted()
    const token = await getAccessToken({signal})
    if (typeof token !== 'string' || !token || /\s/.test(token)) return false
    const get = async url => {
      signal.throwIfAborted()
      const response = await fetcher(url, {
        method: 'GET', headers: {Authorization: 'Bearer ' + token},
        redirect: 'error', cache: 'no-store', signal
      })
      if (!response.ok) throw Error()
      return response.json()
    }
    const project = 'projects/' + projectNumber
    const parent = project + '/locations/global'
    const lookup = new URL('https://apikeys.googleapis.com/v2/keys:lookupKey')
    lookup.searchParams.set('keyString', apiKey)
    const key = await get(lookup)
    const prefix = parent + '/keys/'
    if (key.parent !== parent || typeof key.name !== 'string' || !key.name.startsWith(prefix) ||
        !/^[A-Za-z0-9_-]+$/.test(key.name.slice(prefix.length))) return false

    const metadata = await get('https://cloudresourcemanager.googleapis.com/v3/' + project)
    if (metadata.name !== project || metadata.projectId !== projectId || metadata.state !== 'ACTIVE') return false
    const billingName = 'projects/' + projectId + '/billingInfo'
    const billing = await get('https://cloudbilling.googleapis.com/v1/' + billingName)
    return !signal.aborted && billing.name === billingName && billing.projectId === projectId &&
      billing.billingEnabled === false && (billing.billingAccountName === undefined || billing.billingAccountName === '')
  } catch {
    return false
  }
}

 // Obtain the number from the actual key, then apply the original exact, strict verifier.
 // Used only after an explicit authenticated owner Google read-only OAuth grant.
export async function discoverUnbilledGoogleKeyProject({apiKey,projectId,getAccessToken,fetcher=globalThis.fetch,signal}){
 try{
  if(typeof apiKey!=='string'||!apiKey||typeof projectId!=='string'||!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId))return null
  signal.throwIfAborted()
  const token=await getAccessToken({signal})
  if(typeof token!=='string'||!token||/\s/.test(token))return null
  const lookup=new URL('https://apikeys.googleapis.com/v2/keys:lookupKey')
  lookup.searchParams.set('keyString',apiKey)
  const response=await fetcher(lookup,{method:'GET',headers:{Authorization:'Bearer '+token},redirect:'error',cache:'no-store',signal})
  if(!response.ok)return null
  const key=await response.json()
  const number=typeof key.parent==='string'?/^projects\/(\d{6,20})\/locations\/global$/.exec(key.parent)?.[1]:null
  if(!validGoogleProjectIdentity(projectId,number))return null
  return await confirmsUnbilledGoogleKey({apiKey,projectId,projectNumber:number,getAccessToken:async()=>token,fetcher,signal})?number:null
 }catch{return null}
}
