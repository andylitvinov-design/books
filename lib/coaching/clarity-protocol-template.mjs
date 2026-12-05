import { clarityPlaybackRelease } from './clarity-dialogue-scope.mjs'
import { validateProtocolTemplate } from './protocol-template-contract.mjs'

// Resolve only the edition authorized by the owner-scoped preflight or restored draft.
export function claritySessionTemplate(sessionId, template, dialogueRelease, scenarioVersion) {
  const release = clarityPlaybackRelease(sessionId, dialogueRelease)
  if (!release || !template || template.sessionId !== sessionId || template.releaseId !== release.id ||
      template.programType !== 'coaching' || template.durationSeconds !== 1200 ||
      template.schemaVersion !== release.scenarioVersion ||
      (scenarioVersion != null && template.schemaVersion !== scenarioVersion)) return null
  try { return validateProtocolTemplate(template) } catch { return null }
}

// Read-only preparation for the selected public card. The existing owner-scoped
// draft endpoint supplies the template; no session, clock, consent or provider
// is started here. The full private archive list remains owned by the host.
export function createClarityGreetingPreflight({readScope,onState=()=>{},fetcher=fetch,schedule=setTimeout,cancelTimer=clearTimeout}){
  let active=null,state=null
  const scopeKey=scope=>scope&&typeof scope.accountId==='string'&&scope.accountId&&
    typeof scope.personaId==='string'&&scope.personaId&&['en','ru','es'].includes(scope.locale)
      ?JSON.stringify([scope.accountId,scope.personaId,scope.locale]):null
  const currentKey=()=>scopeKey(readScope())
  const publish=next=>{state=next;onState(next)}
  function cancel(notify=true){
    const request=active,changed=Boolean(active||state);active=null
    if(request){cancelTimer(request.timer);request.controller.abort()}
    if(notify&&changed)publish(null);else state=null
  }
  function read(){
    return state&&state.scope===currentKey()?state:null
  }
  function syncScope(){
    const key=currentKey()
    if((active&&active.scope!==key)||(state&&state.scope!==key))cancel()
  }
  async function prepare(sessionId,{retry=false}={}){
    const scope=readScope(),key=scopeKey(scope)
    if(!key||!clarityPlaybackRelease(sessionId,undefined)){cancel();return null}
    syncScope()
    if(!retry&&state?.scope===key&&state.sessionId===sessionId)return state
    cancel(false)
    const controller=new AbortController()
    const request={scope:key,sessionId,controller,timer:null}
    active=request
    const owns=()=>active===request&&currentKey()===key
    publish({scope:key,sessionId,status:'loading'})
    request.timer=schedule(()=>{
      if(!owns())return
      active=null;controller.abort()
      publish({scope:key,sessionId,status:'error'})
    },10000)
    try{
      const query=new URLSearchParams({view:'summary',personaId:scope.personaId,courseSessionId:sessionId})
      const response=await fetcher('/api/app/my-coach/draft?'+query,{
        signal:controller.signal,credentials:'same-origin',cache:'no-store',
        headers:{'X-HH-Account-ID':scope.accountId},
      })
      const result=await response.json()
      if(!owns()||controller.signal.aborted)return null
      const template=claritySessionTemplate(sessionId,result?.clarityProtocolTemplate,undefined)
      if(!response.ok||!Array.isArray(result?.drafts)||typeof result.clarityRegistryRequired!=='boolean'||
        (!template&&(result.clarityProtocolTemplate!=null||result.clarityRegistryRequired!==false)))
        throw Error('CLARITY_PREFLIGHT_UNAVAILABLE')
      const next={scope:key,sessionId,status:'ready',template,registryRequired:result.clarityRegistryRequired}
      active=null;publish(next)
      return next
    }catch{
      if(owns()){active=null;publish({scope:key,sessionId,status:'error'})}
      return null
    }finally{cancelTimer(request.timer)}
  }
  return {prepare,read,syncScope,cancel}
}
