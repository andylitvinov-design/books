// Trusted adapter contract. Does not create a database, provider session or
// grant. Caller must bind the actual existing Session Director/owner/consent
// and supply a transaction that holds its owner/protocol lock throughout.
import {cardCheckpoint,restoreCardPractice,createCardPractice,applyCardAction,publicCardState,cardInterpretationContext,cardActionSignature,cardCommandAction} from './coach-card-state.mjs'
import {parseCardCommand} from './coach-card-commands.mjs'
const fail=code=>{throw Error('CARD_RUNTIME_'+code)}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function scope(binding){
 if(!binding||!['accountId','sessionId','personaId','locale'].every(k=>typeof binding[k]==='string'&&binding[k].length>0&&binding[k].length<=120))fail('SCOPE')
 return {accountId:binding.accountId,sessionId:binding.sessionId,personaId:binding.personaId,locale:binding.locale}
}
function actorFor(binding,permission){
 if(!permission||permission.allowed!==true||permission.active!==true||permission.practiceAllowed!==true||permission.storageConsent!==true)fail('NOT_ADMITTED')
 return {...scope(binding),allowed:true,active:true}
}
// A source record must belong to this exact bound session. No fallback
// to a "most recent" spread or reusing a different persona's hidden draw.
export function createCardRuntime({transaction,authorize,resolveDeck,resolveSpread,verifyEvidence}={}){
 if(![transaction,authorize,resolveDeck,resolveSpread,verifyEvidence].every(f=>typeof f==='function'))fail('ADAPTER')
 async function inside(binding,fn){
  const bound=scope(binding)
  return transaction(bound,async store=>{
   if(!store||!['read','insert','compareAndSwap','isDeleted'].every(k=>typeof store[k]==='function'))fail('STORE')
   const permission=await authorize(store,bound)
   const actor=actorFor(bound,permission)
   return fn(store,actor,permission)
  })
 }
 async function load(store,actor){
  const checkpoint=await store.read()
  if(!checkpoint)return null
  if(await store.isDeleted(checkpoint.id))fail('DELETED')
  const deck=await resolveDeck(checkpoint.deckId,checkpoint.deckVersion),spread=await resolveSpread(checkpoint.spreadId,checkpoint.spreadVersion)
  return restoreCardPractice(checkpoint,{actor,deck,spread})
 }
 async function confirmed(store,actor,expected){
  const saved=await load(store,actor)
  if(!saved||!same(cardCheckpoint(saved,actor),expected))fail('READBACK')
  return {snapshot:publicCardState(saved,actor),saved:true,revision:saved.revision}
 }
 return {
  async offer(binding,{deckId,deckVersion,spreadId,spreadVersion,strategy,requestId}){
   return inside(binding,async(store,actor)=>{
    if(typeof requestId!=='string'||!requestId||requestId.length>120)fail('REQUEST')
    const existing=await load(store,actor)
    if(existing){
     if(existing.id!==requestId||existing.deck.id!==deckId||existing.deck.version!==deckVersion||existing.spread.id!==spreadId||existing.spread.version!==spreadVersion||existing.strategy!==strategy)fail('ALREADY_EXISTS')
     return {snapshot:publicCardState(existing,actor),saved:true,revision:existing.revision,replayed:true}
    }
    if(await store.isDeleted(requestId))fail('DELETED')
    const [deck,spread]=await Promise.all([resolveDeck(deckId,deckVersion),resolveSpread(spreadId,spreadVersion)])
    const next=createCardPractice({actor,deck,spread,strategy})
    // Stable request ID is bound by the server adapter and must be unique to
    // this existing session. It is not an authorization credential.
    if(!/^[a-zA-Z0-9_.:-]{1,120}$/.test(requestId)||next.slots.some(s=>s.slotId===requestId))fail('REQUEST')
    next.id=requestId
    const cp=cardCheckpoint(next,actor)
    if(await store.insert(cp)!==true)fail('CONFLICT')
    return confirmed(store,actor,cp)
   })
  },
  async restore(binding){return inside(binding,async(store,actor)=>{const s=await load(store,actor);return s?{snapshot:publicCardState(s,actor),saved:true,revision:s.revision}:null})},
  async action(binding,{action,source}){
   return inside(binding,async(store,actor,permission)=>{
    const s=await load(store,actor);if(!s)fail('NOT_FOUND')
    // Evidence adapter must derive verified human/UI action from its trusted
    // transport receipt, never from an actor/verified flag supplied by browser.
    if(await verifyEvidence(store,{binding:scope(binding),practiceId:s.id,signature:cardActionSignature(action),source,permission})!==true)fail('EVIDENCE')
    const trusted={...actor,evidence:{sessionId:s.sessionId,spreadInstanceId:s.id,actionId:action.actionId,action:action.type,signature:cardActionSignature(action),kind:'explicit_ui',verified:true}}
    const result=applyCardAction(s,trusted,action)
    if(result.duplicate)return {snapshot:publicCardState(s,actor),saved:true,revision:s.revision,receipt:result.receipt,replayed:true}
    const cp=cardCheckpoint(result.state,actor)
    if(await store.isDeleted(cp.id)||await store.compareAndSwap(s.revision,cp)!==true)fail('CONFLICT')
    const ack=await confirmed(store,actor,cp)
    // Only committed, revealed content is eligible for the permitted native
    // provider. No I/O to a provider here, and never replay a prior model cue.
    return {...ack,receipt:result.receipt,replayed:false,context:['reveal','clarifyCard','focus'].includes(action.type)&&permission.providerContextAllowed===true?cardInterpretationContext(result.state,actor):null}
   })
  }
 }
}
// Pure candidate translation. The host must still prove the final voice
// event and call the same runtime action path. No provisional ASR shortcut.
export function cardVoiceAction(text,source,snapshot,actionId){
 const candidate=parseCardCommand(text,{...source,status:snapshot?.status,slotCount:snapshot?.slots?.length??0,cardCount:snapshot?.revealed?.length??0})
 return candidate?cardCommandAction(snapshot,candidate,actionId):null
}
