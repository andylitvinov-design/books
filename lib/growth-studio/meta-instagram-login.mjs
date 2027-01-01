// Server-only Instagram Login. Keep this credential/provider contract separate
// from the existing Facebook Login plus linked Page integration.
// https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
// https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started
export const INSTAGRAM_LOGIN_PROVIDER='instagram_login'
export const INSTAGRAM_LOGIN_SCOPES=Object.freeze([
  'instagram_business_basic','instagram_business_content_publish',
])
const TARGET=/^[a-z][a-z0-9_]{0,79}$/
const HANDLE=/^[a-z0-9_.]{1,30}$/
const META_ID=/^\d{5,40}$/
const STATE=/^[a-zA-Z0-9_-]{32,256}$/
const TOKEN=/^[\x21-\x7e]{1,8192}$/
const DAY=86_400_000
const REFRESH_WINDOW_MS=10*DAY
const MAX_TOKEN_LIFETIME=61*DAY

export class InstagramLoginError extends Error {
  constructor(code){super(code);this.name='InstagramLoginError';this.code=code}
}
const fail=code=>{throw new InstagramLoginError(code)}
const server=()=>{if(typeof window!=='undefined')fail('instagram_login_server_only')}
const time=value=>Number.isSafeInteger(value)&&value>=0&&value<=8_640_000_000_000_000-61*DAY
const token=value=>typeof value==='string'&&TOKEN.test(value)
const id=value=>{
  if(typeof value==='number'&&Number.isSafeInteger(value))value=String(value)
  return typeof value==='string'&&META_ID.test(value)?value:null
}
function handle(value) {
  const name=typeof value==='string'?value.replace(/^@/,'').toLowerCase():''
  return HANDLE.test(name)?name:null
}
function accountType(value){
  const normalized=typeof value==='string'?value.toUpperCase():''
  if(normalized==='BUSINESS')return 'BUSINESS'
  if(normalized==='MEDIA_CREATOR'||normalized==='CREATOR')return 'MEDIA_CREATOR'
  return null
}
const configKeys=['META_INSTAGRAM_APP_ID','META_INSTAGRAM_APP_SECRET',
  'META_INSTAGRAM_REDIRECT_URI','META_GRAPH_API_VERSION']
function config(environment) {
  server()
  const missingSettings=configKeys.filter(key=>typeof environment?.[key]!=='string'||!environment[key].trim())
  const invalid=key=>{if(!missingSettings.includes(key))missingSettings.push(key)}
  const {META_INSTAGRAM_APP_ID:appId,META_INSTAGRAM_APP_SECRET:appSecret,
    META_INSTAGRAM_REDIRECT_URI:redirectUri,META_GRAPH_API_VERSION:version}=environment||{}
  if(!id(appId))invalid('META_INSTAGRAM_APP_ID')
  if(!token(appSecret))invalid('META_INSTAGRAM_APP_SECRET')
  if(!/^v\d{1,3}\.\d{1,3}$/.test(version||''))invalid('META_GRAPH_API_VERSION')
  try {
    const url=new URL(redirectUri)
    if(url.href!==redirectUri||url.protocol!=='https:'||url.username||url.password||url.search||
      url.hash||url.port||url.pathname==='/'||/^\/?\//.test(url.pathname.slice(1)))invalid('META_INSTAGRAM_REDIRECT_URI')
  }catch{invalid('META_INSTAGRAM_REDIRECT_URI')}
  return {appId,appSecret,redirectUri,version,missingSettings}
}
export function instagramLoginConfigurationStatus(environment=process.env){
  const {missingSettings}=config(environment)
  return {authorizationReady:missingSettings.length===0,missingSettings}
}
function configured(environment){
  const cfg=config(environment)
  if(cfg.missingSettings.length)fail('instagram_login_not_configured')
  return cfg
}
export function buildInstagramLoginAuthorizationUrl({state,environment=process.env,forceReauth=true}={}){
  const cfg=configured(environment)
  if(typeof state!=='string'||!STATE.test(state))fail('instagram_login_invalid_state')
  const url=new URL('https://www.instagram.com/oauth/authorize')
  url.search=new URLSearchParams({client_id:cfg.appId,redirect_uri:cfg.redirectUri,
    enable_fb_login:'false',force_reauth:forceReauth===false?'false':'true',
    response_type:'code',scope:INSTAGRAM_LOGIN_SCOPES.join(','),state}).toString()
  return url.toString()
}
const providerAuthError=body=>[190,102,463,467].includes(Number(body?.error?.code))
const providerPermissionError=body=>[10,200,294].includes(Number(body?.error?.code))
async function providerJson(url,options,fetchFn,fallback){
  let response,body
  try{
    response=await fetchFn(url,{...options,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
    // Meta occasionally serializes 17-digit IDs as JSON numbers. The reviver's
    // source lexeme preserves their decimal value without IEEE754 truncation.
    const raw=await response.text()
    if(raw.length>128*1024)fail(fallback)
    body=JSON.parse(raw,(key,value,ctx)=>
      (key==='user_id'||key==='id')&&typeof value==='number'&&/^\d{5,40}$/.test(ctx?.source||'')
        ? ctx.source : value)
  }catch{fail(fallback)}
  if(response.redirected)fail(fallback)
  if(providerAuthError(body))fail('instagram_login_reauthorization_required')
  if(providerPermissionError(body))fail('instagram_login_permissions_missing')
  if(response.status===429||Number(body?.error?.code)===4||Number(body?.error?.code)===613)
    fail('instagram_login_rate_limited')
  if(!response.ok||!body||typeof body!=='object'||Array.isArray(body)||body.error||body.error_type)fail(fallback)
  if(Object.hasOwn(body,'data')){
    if(!Array.isArray(body.data)||body.data.length!==1||!body.data[0]||
      typeof body.data[0]!=='object'||Array.isArray(body.data[0]))fail(fallback)
    return body.data[0]
  }
  return body
}
function strictGrants(value){
  const list=typeof value==='string'?value.split(/[\s,]+/):Array.isArray(value)?value:[]
  const grants=INSTAGRAM_LOGIN_SCOPES.filter(scope=>list.includes(scope))
  if(grants.length!==INSTAGRAM_LOGIN_SCOPES.length)fail('instagram_login_permissions_missing')
  return grants
}
function longToken(body,now,fallback){
  if(!token(body.access_token)||!(body.token_type===undefined||
      (typeof body.token_type==='string'&&body.token_type.toLowerCase()==='bearer'))||
      !Number.isSafeInteger(body.expires_in)||body.expires_in<1||body.expires_in*1000>MAX_TOKEN_LIFETIME)
    fail(fallback)
  return {accessToken:body.access_token,issuedAt:now,expiresAt:now+body.expires_in*1000}
}
async function profile(cfg,accessToken,fetchFn){
  const url=new URL('https://graph.instagram.com/'+cfg.version+'/me')
  url.searchParams.set('fields','id,user_id,username,account_type')
  // The Meta example uses the access_token query parameter, but Graph OAuth
  // authenticates a bearer header as well; avoid putting tokens on this URL.
  const body=await providerJson(url,{method:'GET',headers:{Authorization:'Bearer '+accessToken}},
    fetchFn,'instagram_login_profile_failed')
  const instagramAccountId=id(body.user_id), scoped=id(body.id), username=handle(body.username)
  if(!instagramAccountId||!username)fail('instagram_login_identity_mismatch')
  const type=accountType(body.account_type)
  if(!type)fail('instagram_login_professional_required')
  return {instagramAccountId,instagramScopedId:scoped,username,accountType:type}
}
export async function exchangeInstagramLoginCode({
  code,targetId,expectedUsername,environment=process.env,fetchFn=fetch,now=Date.now(),
}={}){
  const cfg=configured(environment)
  const selected=handle(expectedUsername)
  if(typeof targetId!=='string'||!TARGET.test(targetId)||!selected||!time(now)||
    !token(code)||code.includes('#'))fail('instagram_login_invalid_exchange')
  const form=new FormData()
  for(const [key,value] of Object.entries({client_id:cfg.appId,client_secret:cfg.appSecret,
    grant_type:'authorization_code',redirect_uri:cfg.redirectUri,code}))form.set(key,value)
  const short=await providerJson(new URL('https://api.instagram.com/oauth/access_token'),
    {method:'POST',body:form},fetchFn,'instagram_login_exchange_failed')
  const shortId=id(short.user_id)
  if(!token(short.access_token)||!shortId)fail('instagram_login_exchange_failed')
  const scopes=strictGrants(short.permissions)
  const url=new URL('https://graph.instagram.com/access_token')
  url.search=new URLSearchParams({grant_type:'ig_exchange_token',
    client_secret:cfg.appSecret,access_token:short.access_token}).toString()
  const exchanged=longToken(await providerJson(url,{method:'GET'},fetchFn,
    'instagram_login_extension_failed'),now,'instagram_login_extension_failed')
  const verified=await profile(cfg,exchanged.accessToken,fetchFn)
  if(!(shortId===verified.instagramScopedId||shortId===verified.instagramAccountId)
    ||verified.username!==selected)fail('instagram_login_identity_mismatch')
  return {provider:INSTAGRAM_LOGIN_PROVIDER,targetId,...verified,instagramScopedId:shortId,scopes,...exchanged}
}
function checkRecord(record){
  if(!record||record.provider!==INSTAGRAM_LOGIN_PROVIDER||typeof record.targetId!=='string'||
    !TARGET.test(record.targetId)||!id(record.instagramAccountId)||!id(record.instagramScopedId)||
    handle(record.username)!==record.username||!accountType(record.accountType)||
    !time(record.issuedAt)||!time(record.expiresAt)||record.expiresAt<=record.issuedAt||
    record.expiresAt-record.issuedAt>MAX_TOKEN_LIFETIME||!token(record.accessToken))
    fail('instagram_login_credential_invalid')
  strictGrants(record.scopes)
}
export function instagramLoginRefreshPlan(record,now=Date.now()){
  server()
  checkRecord(record)
  if(!time(now)||now<record.issuedAt)fail('instagram_login_credential_invalid')
  if(now>=record.expiresAt)return 'reauthorization_required'
  if(now-record.issuedAt<DAY)return 'not_eligible'
  return record.expiresAt-now<=REFRESH_WINDOW_MS?'refresh_due':'current'
}
export function instagramLoginPublicStatus(record,now=Date.now()){
  const refresh=instagramLoginRefreshPlan(record,now)
  return {provider:INSTAGRAM_LOGIN_PROVIDER,targetId:record.targetId,
    instagramAccountId:record.instagramAccountId,handle:record.username,
    accountType:accountType(record.accountType),scopes:[...INSTAGRAM_LOGIN_SCOPES],
    expiresAt:new Date(record.expiresAt).toISOString(),refresh,
    connectionState:refresh==='reauthorization_required'?'reauthorization_required':'configured_unverified'}
}
function ensureSameIdentity(verified,record){
  if(verified.instagramAccountId!==record.instagramAccountId||verified.username!==record.username)
    fail('instagram_login_identity_mismatch')
  // /me's "id" is app-scoped and "user_id" is the professional account ID.
  // Some provider responses use the professional ID during code exchange.
  if(verified.instagramScopedId&&record.instagramScopedId!==record.instagramAccountId&&
    verified.instagramScopedId!==record.instagramScopedId)fail('instagram_login_identity_mismatch')
}
export async function verifyInstagramLoginIdentity({
  record,environment=process.env,fetchFn=fetch,now=Date.now(),
}={}){
  const cfg=configured(environment)
  if(instagramLoginRefreshPlan(record,now)==='reauthorization_required')
    fail('instagram_login_reauthorization_required')
  const verified=await profile(cfg,record.accessToken,fetchFn)
  ensureSameIdentity(verified,record)
  return {provider:INSTAGRAM_LOGIN_PROVIDER,targetId:record.targetId,
    instagramAccountId:verified.instagramAccountId,handle:verified.username,accountType:verified.accountType,
    verifiedAt:new Date(now).toISOString()}
}
export async function refreshInstagramLoginCredentials({
  record,environment=process.env,fetchFn=fetch,now=Date.now(),
}={}){
  const cfg=configured(environment)
  const plan=instagramLoginRefreshPlan(record,now)
  if(plan==='reauthorization_required')fail('instagram_login_reauthorization_required')
  if(plan!=='refresh_due')return record
  const url=new URL('https://graph.instagram.com/refresh_access_token')
  url.search=new URLSearchParams({grant_type:'ig_refresh_token',access_token:record.accessToken}).toString()
  const renewed=longToken(await providerJson(url,{method:'GET'},fetchFn,
    'instagram_login_refresh_failed'),now,'instagram_login_refresh_failed')
  if(renewed.expiresAt<=record.expiresAt)fail('instagram_login_refresh_failed')
  const verified=await profile(cfg,renewed.accessToken,fetchFn)
  ensureSameIdentity(verified,record)
  // The caller must persist this result via atomic, exact old-record CAS
  // (otherwise a concurrent disconnect/reconnect could be undone).
  return {...record,...renewed,accountType:verified.accountType}
}

const mediaId=value=>id(value)||fail('instagram_login_bad_media_id')
const contentText=(value,max)=>{
  if(typeof value!=='string'||[...value].length>max||
    /[\u0000-\u0008\u000b-\u001f\u007f]/.test(value))fail('instagram_login_invalid_media')
  return value
}
function disclosure(value) {
  if(typeof value!=='boolean')fail('instagram_login_ai_disclosure_required')
  return value?{is_ai_generated:true}:{}
}
function clearedMediaUrl(value, kind, allowMediaUrl){
  let url
  try{url=new URL(value)}catch{fail('instagram_login_invalid_media')}
  const extension=kind==='image'?/\.jpe?g$/i:/\.mp4$/i
  if(typeof allowMediaUrl!=='function'||typeof value!=='string'||url.href!==value||
    url.protocol!=='https:'||url.username||url.password||url.port||url.hash||url.search||
    /[%\\]/.test(url.pathname)||url.pathname.includes('//')||!extension.test(url.pathname)||
    allowMediaUrl(value,kind)!==true)fail('instagram_login_invalid_media')
  return value
}

// Low-level fixed-host client. Never use it from a request based just on a
// caller-owned URL or review flag: resolved immutable owner-approved media,
// provider limit, CAS claim, and per-container checkpoints belong to the caller.
export async function createInstagramLoginPublisherClient({
  record,expectedTargetId,expectedUsername,environment=process.env,fetchFn=fetch,allowMediaUrl,now=Date.now(),
}={}){
  const cfg=configured(environment)
  checkRecord(record)
  if(record.targetId!==expectedTargetId||record.username!==handle(expectedUsername))
    fail('instagram_login_identity_mismatch')
  const verified=await verifyInstagramLoginIdentity({record,environment,fetchFn,now})
  // Snapshot token and target so later mutation of the passed record cannot
  // accidentally route a media write through a different account.
  const auth='Bearer '+record.accessToken
  const account=verified.instagramAccountId
  const mediaUrl=(value,kind)=>clearedMediaUrl(value,kind,allowMediaUrl)
  function call(path,{fields,body}={}){
    const url=new URL('https://graph.instagram.com/'+cfg.version+'/'+path)
    if(fields)url.searchParams.set('fields',fields)
    const headers={Authorization:auth}
    if(body)headers['Content-Type']='application/json'
    return providerJson(url,{method:body?'POST':'GET',headers,
      ...(body?{body:JSON.stringify(body)}:{})},fetchFn,
    body?'instagram_login_provider_write_unconfirmed':'instagram_login_provider_read_failed')
  }
  async function create(body){
    const result=await call(account+'/media',{body})
    return {id:mediaId(result.id)}
  }
  return {
    provider:INSTAGRAM_LOGIN_PROVIDER,targetId:verified.targetId,username:verified.handle,
    instagramAccountId:account,accountType:verified.accountType,
    createImageContainer({imageUrl,caption='',altText='',isAiGenerated}={}){
      return create({image_url:mediaUrl(imageUrl,'image'),caption:contentText(caption,2200),
        ...(altText?{alt_text:contentText(altText,1000)}:{}),...disclosure(isAiGenerated)})
    },
    createReelContainer({videoUrl,caption='',coverUrl,shareToFeed=true,isAiGenerated}={}){
      if(typeof shareToFeed!=='boolean')fail('instagram_login_invalid_media')
      return create({media_type:'REELS',video_url:mediaUrl(videoUrl,'video'),
        caption:contentText(caption,2200),share_to_feed:shareToFeed,
        ...(coverUrl?{cover_url:mediaUrl(coverUrl,'image')}:{}),...disclosure(isAiGenerated)})
    },
    createStoryContainer({videoUrl,imageUrl,isAiGenerated}={}){
      if(verified.accountType!=='BUSINESS')fail('instagram_login_story_business_required')
      if(Boolean(videoUrl)===Boolean(imageUrl))fail('instagram_login_invalid_media')
      return create({media_type:'STORIES',...(videoUrl?
        {video_url:mediaUrl(videoUrl,'video')}:{image_url:mediaUrl(imageUrl,'image')}),
      ...disclosure(isAiGenerated)})
    },
    createCarouselChild({videoUrl,imageUrl}={}){
      if(Boolean(videoUrl)===Boolean(imageUrl))fail('instagram_login_invalid_media')
      return create({is_carousel_item:true,...(videoUrl?
        {media_type:'VIDEO',video_url:mediaUrl(videoUrl,'video')}:{image_url:mediaUrl(imageUrl,'image')})})
    },
    createCarouselContainer({childIds,caption='',isAiGenerated}={}){
      if(!Array.isArray(childIds)||childIds.length<2||childIds.length>20)fail('instagram_login_invalid_media')
      const children=childIds.map(mediaId)
      if(new Set(children).size!==children.length)fail('instagram_login_invalid_media')
      return create({media_type:'CAROUSEL',children:children.join(','),caption:contentText(caption,2200),
        ...disclosure(isAiGenerated)})
    },
    async getContainerStatus(containerId){
      const result=await call(mediaId(containerId),{fields:'id,status_code'})
      return {id:mediaId(result.id),status_code:typeof result.status_code==='string'?result.status_code:''}
    },
    async publishContainer(containerId){
      const result=await call(account+'/media_publish',{body:{creation_id:mediaId(containerId)}})
      return {id:mediaId(result.id)}
    },
    async getPublishedMedia(postId){
      const result=await call(mediaId(postId),{fields:'id,media_type,media_product_type,permalink,timestamp,username'})
      return {id:mediaId(result.id),media_type:result.media_type,media_product_type:result.media_product_type,
        permalink:result.permalink,timestamp:result.timestamp,username:result.username}
    },
    async getPublishingLimit(){
      const result=await call(account+'/content_publishing_limit',{fields:'quota_usage,config'})
      const usage=result.quota_usage,total=result.config?.quota_total,duration=result.config?.quota_duration
      if(![usage,total,duration].every(Number.isSafeInteger)||usage<0||total<1||duration<1)
        fail('instagram_login_publishing_limit_unknown')
      return {usage,total,duration}
    },
  }
}
