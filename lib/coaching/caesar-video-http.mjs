// Fixed first-party path: no arbitrary destinations, tokens in URLs, or user content.
export const CAESAR_VIDEO_ENDPOINT='/api/app/my-coach/caesar-video'
export const CAESAR_VIDEO_CONSENT_VERSION='caesar-video-v1'
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
const denied=new Set(['AUTH_REQUIRED','CONSENT_REQUIRED','BUSY','DAILY_QUOTA_EXHAUSTED','PERSONAL_QUOTA_EXHAUSTED','GLOBAL_QUOTA_EXHAUSTED','UNAVAILABLE','INVALID_REQUEST','ACCESS_DENIED','NOT_FOUND'])
const REQUEST_TIMEOUT_MS=Object.freeze({status:10000,start:35000,end:25000})
export function createCaesarVideoHttp(fetcher=fetch){
  async function post(body){
    // Independent bounded HTTP lifetime, including decoding the response body.
    // UI cancellation does not abort a pending mint; its eventual session ID
    // can still be settled. A network timeout is never proof of no allocation.
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),REQUEST_TIMEOUT_MS[body.action])
    let response,data
    try{
      response=await fetcher(CAESAR_VIDEO_ENDPOINT,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:body.action==='end',signal:controller.signal})
      data=await response.json()
      if(controller.signal.aborted)throw Error('CAESAR_VIDEO_RESPONSE_UNCERTAIN')
    }catch{throw Error('CAESAR_VIDEO_RESPONSE_UNCERTAIN')}
    finally{clearTimeout(timer)}
    // Only an explicitly classified first-party denial is certain. An arbitrary
    // gateway/transport failure may have allocated a token before losing the response.
    if(data?.allowed===false&&denied.has(data.code)&&(body.action!=='start'||(data.code!=='NOT_FOUND'&&data.allocation==='none')))return {allowed:false,code:data.code}
    if(!response.ok||data?.allowed!==true)throw Error('CAESAR_VIDEO_RESPONSE_UNCERTAIN')
    return data
  }
  return {
    requestStatus(){return post({action:'status'})},
    requestStart(body){
      if(body?.action!=='start'||body.nonSensitiveConsent!==true||body.privacyConsentVersion!==CAESAR_VIDEO_CONSENT_VERSION||Object.keys(body).length!==3)throw Error('INVALID_CAESAR_CONSENT')
      return post({action:'start',nonSensitiveConsent:true,privacyConsentVersion:CAESAR_VIDEO_CONSENT_VERSION})
    },
    requestEnd(body){
      if(body?.action!=='end'||!uuid(body.sessionId)||Object.keys(body).length!==2)throw Error('INVALID_CAESAR_END')
      return post({action:'end',sessionId:body.sessionId})
    }
  }
}
