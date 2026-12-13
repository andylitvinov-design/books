// SERVER ONLY by dependency (node:crypto). No client import, no provider I/O.
// Adapters must derive auth/session/evidence server-side and persist atomically if consent permits.
import {randomInt,randomUUID} from 'node:crypto'
import {CARD_LOCALES,validateCardDeck,validateCardSpread} from './coach-card-catalog.mjs'
const ID=/^[a-zA-Z0-9_.:-]{1,120}$/
const fail=code=>{throw new Error('CARD_'+code)}
const clone=value=>structuredClone(value)
const live=s=>!['completed','cancelled','declined','expired'].includes(s.status)
const id=value=>typeof value==='string'&&ID.test(value)
function authorized(state,actor){
 if(!actor||actor.accountId!==state.accountId||actor.sessionId!==state.sessionId||actor.personaId!==state.personaId||actor.locale!==state.locale||actor.allowed!==true||actor.active!==true)fail('ACCESS_DENIED')
}
export function cardActionSignature(action){return canonical(action)}
function evidence(state,actor,action){
 const e=actor.evidence
 if(!e||e.sessionId!==state.sessionId||e.spreadInstanceId!==state.id||e.actionId!==action.actionId||e.action!==action.type||!['explicit_ui','final_human'].includes(e.kind)||e.verified!==true||e.signature!==canonical(action))fail('EVIDENCE_REQUIRED')
}
function shuffle(items,draw){
 const result=[...items]
 for(let i=result.length-1;i>0;i--){const j=draw(i+1);if(!Number.isInteger(j)||j<0||j>i)fail('RANDOM_INVALID');[result[i],result[j]]=[result[j],result[i]]}
 return result
}
export function createCardPractice({actor,deck,spread,strategy='closed',draw=randomInt,uuid=randomUUID,fixture=false}){
 if(!actor||!id(actor.accountId)||!id(actor.sessionId)||!id(actor.personaId)||!CARD_LOCALES.includes(actor.locale)||actor.allowed!==true||actor.active!==true)fail('ACCESS_DENIED')
 if(!validateCardDeck(deck)||!validateCardSpread(spread)||!spread.kinds.includes(deck.kind)||deck.cards.length<spread.positions.length||(!fixture&&deck.status!=='approved'))fail('CONTENT_UNAVAILABLE')
 if(!['closed','open'].includes(strategy))fail('STRATEGY_INVALID')
 const order=shuffle(deck.cards.map(c=>c.id),draw)
 const slots=order.map(cardId=>({slotId:uuid(),cardId}))
 const practiceId=uuid()
 if(!id(practiceId)||slots.some(s=>!id(s.slotId)||s.slotId===practiceId)||new Set(slots.map(s=>s.slotId)).size!==slots.length)fail('ID_INVALID')
 return {schema:1,id:practiceId,accountId:actor.accountId,sessionId:actor.sessionId,personaId:actor.personaId,locale:actor.locale,deck:clone(deck),spread:clone(spread),strategy,status:'offered',revision:0,slots,selection:[],revealed:[],focus:null,receipts:[]}
}
const fields={accept:[],decline:[],cancel:[],select:['slotId'],selectMany:['slotIds'],deselect:['slotId'],drawForMe:[],reveal:[],focus:['index'],clarifyCard:[],complete:[]}
function canonical(action){
 if(!action||!Object.hasOwn(fields,action.type)||!id(action.actionId)||!Number.isSafeInteger(action.expectedRevision)||action.expectedRevision<0)fail('ACTION_INVALID')
 const allowed=['actionId','expectedRevision','type',...fields[action.type]]
 if(Object.keys(action).some(k=>!allowed.includes(k))||allowed.some(k=>!Object.hasOwn(action,k)))fail('ACTION_INVALID')
 if(fields[action.type].includes('slotId')&&!id(action.slotId))fail('ACTION_INVALID')
 if(fields[action.type].includes('slotIds')&&(!Array.isArray(action.slotIds)||!action.slotIds.length||action.slotIds.length>5||!action.slotIds.every(id)||new Set(action.slotIds).size!==action.slotIds.length))fail('ACTION_INVALID')
 if(fields[action.type].includes('index')&&(!Number.isSafeInteger(action.index)||action.index<0))fail('ACTION_INVALID')
 return JSON.stringify(allowed.map(k=>action[k]))
}
export function applyCardAction(state,actor,action){
 authorized(state,actor)
 const signature=canonical(action)
 const seen=state.receipts.find(r=>r.actionId===action.actionId)
 if(seen){if(seen.signature!==signature)fail('ACTION_ID_CONFLICT');evidence(state,actor,action);return {state,duplicate:true,receipt:{actionId:seen.actionId,revision:seen.revision}}}
 if(action.expectedRevision!==state.revision)fail('REVISION_CONFLICT')
 if(!live(state))fail('TERMINAL')
 if(state.receipts.length>=127&&action.type!=='cancel')fail('ACTION_LIMIT')
 evidence(state,actor,action)
 const next=clone(state),n=next.spread.positions.length,slot=next.slots.find(s=>s.slotId===action.slotId)
 switch(action.type){
 case 'accept':if(next.status!=='offered')fail('STATE_INVALID');next.status='selecting';break
 case 'decline':if(next.status!=='offered')fail('STATE_INVALID');next.status='declined';break
 case 'cancel':next.status='cancelled';break
 case 'select':
  if(next.status!=='selecting'||!slot||next.selection.length>=n||next.selection.includes(slot.slotId))fail('SELECTION_INVALID')
  next.selection.push(slot.slotId);break
 case 'selectMany':
  if(next.status!=='selecting'||next.selection.length+action.slotIds.length>n||action.slotIds.some(slotId=>next.selection.includes(slotId)||!next.slots.some(s=>s.slotId===slotId)))fail('SELECTION_INVALID')
  next.selection.push(...action.slotIds);break
 case 'deselect':
  if(next.status!=='selecting'||!next.selection.includes(action.slotId))fail('SELECTION_INVALID')
  next.selection=next.selection.filter(s=>s!==action.slotId);break
 case 'drawForMe':
  if(next.status!=='selecting')fail('STATE_INVALID')
  next.selection=[...next.selection,...next.slots.filter(s=>!next.selection.includes(s.slotId)).slice(0,n-next.selection.length).map(s=>s.slotId)];break
 case 'reveal':
  if(next.status!=='selecting'||next.selection.length!==n)fail('REVEAL_INVALID')
  next.revealed=next.selection.map((s,i)=>({cardId:next.slots.find(x=>x.slotId===s).cardId,positionId:next.spread.positions[i].id,orientation:'upright'}));next.focus=0;next.status='revealed';break
 case 'focus':
  if(next.status!=='revealed'||action.index>=next.revealed.length)fail('FOCUS_INVALID')
  next.focus=action.index;break
 case 'clarifyCard':{
  if(next.status!=='revealed'||!next.spread.allowClarifier||next.revealed.length!==n)fail('CLARIFIER_INVALID')
  const remaining=next.slots.find(s=>!next.selection.includes(s.slotId));if(!remaining)fail('DECK_EXHAUSTED')
  next.selection.push(remaining.slotId);next.revealed.push({cardId:remaining.cardId,positionId:'clarifier',orientation:'upright'});next.focus=next.revealed.length-1;break}
 case 'complete':if(next.status!=='revealed')fail('STATE_INVALID');next.status='completed';break
 default:fail('ACTION_INVALID')
 }
 next.revision++
 next.receipts.push({actionId:action.actionId,signature,revision:next.revision})
 return {state:next,duplicate:false,receipt:{actionId:action.actionId,revision:next.revision}}
}
function localCard(state,cardId){
 const c=state.deck.cards.find(c=>c.id===cardId);if(!c)fail('CONTENT_MISMATCH')
 return {id:c.id,title:c.title[state.locale],alt:c.alt[state.locale],asset:c.asset,meaning:c.meaning?.[state.locale]??null}
}
const clarifier={ru:'Уточнение',en:'Clarifier',es:'Aclaración'}
export function publicCardState(state,actor){
 authorized(state,actor)
 const revealAllowed=['revealed','completed'].includes(state.status)
 const selecting=state.status==='selecting'
 return {id:state.id,revision:state.revision,status:state.status,kind:state.deck.kind,deckId:state.deck.id,deckVersion:state.deck.version,spreadId:state.spread.id,spreadVersion:state.spread.version,strategy:state.strategy,count:state.spread.positions.length,positions:state.spread.positions.map(p=>({id:p.id,label:p.label[state.locale]})),selection:selecting?[...state.selection]:[],slots:selecting?state.slots.map((s,i)=>({slotId:s.slotId,number:i+1,...(state.strategy==='open'?{card:localCard(state,s.cardId)}:{})})):[],revealed:revealAllowed?state.revealed.map(r=>({positionId:r.positionId,position:state.spread.positions.find(p=>p.id===r.positionId)?.label[state.locale]||clarifier[state.locale],orientation:r.orientation,card:localCard(state,r.cardId)})):[],focus:revealAllowed?state.focus:null,canClarify:state.status==='revealed'&&state.spread.allowClarifier&&state.revealed.length===state.spread.positions.length&&state.selection.length<state.slots.length}
}
export function cardInterpretationContext(state,actor){
 authorized(state,actor)
 if(state.status!=='revealed')return null
 const visible=publicCardState(state,actor)
 // Caller sends this bounded data only through an already-authorized provider route.
 return {kind:'card_reveal',practiceId:visible.id,revision:visible.revision,mode:visible.kind,spreadId:visible.spreadId,spreadVersion:visible.spreadVersion,deckId:visible.deckId,deckVersion:visible.deckVersion,focus:visible.focus,cards:visible.revealed.map(r=>({position:r.position,positionId:r.positionId,cardId:r.card.id,name:r.card.title,visual:r.card.alt,meaning:r.card.meaning,orientation:r.orientation}))}
}

// Stable compact checkpoint. All card contents are re-resolved from the exact
// approved release on recovery; no hidden slot mapping is sent to a client.
export function cardCheckpoint(state,actor){
 authorized(state,actor)
 return {schema:1,id:state.id,accountId:state.accountId,sessionId:state.sessionId,personaId:state.personaId,locale:state.locale,deckId:state.deck.id,deckVersion:state.deck.version,deckHash:state.deck.contentHash??null,spreadId:state.spread.id,spreadVersion:state.spread.version,strategy:state.strategy,slots:clone(state.slots),revision:state.revision,receipts:clone(state.receipts)}
}
export function restoreCardPractice(checkpoint,{actor,deck,spread,fixture=false}={}){
 const c=checkpoint
 if(!c||c.schema!==1||!id(c.id)||!id(c.accountId)||!id(c.sessionId)||!id(c.personaId)||!CARD_LOCALES.includes(c.locale)||!Number.isSafeInteger(c.revision)||c.revision<0||c.revision>128||!Array.isArray(c.receipts)||c.receipts.length!==c.revision||!Array.isArray(c.slots)||!['open','closed'].includes(c.strategy))fail('CHECKPOINT_INVALID')
 authorized(c,actor)
 if(!validateCardDeck(deck)||!validateCardSpread(spread)||deck.id!==c.deckId||deck.version!==c.deckVersion||(deck.contentHash??null)!==c.deckHash||spread.id!==c.spreadId||spread.version!==c.spreadVersion||!spread.kinds.includes(deck.kind)||deck.cards.length<spread.positions.length||(!fixture&&deck.status!=='approved'))fail('CONTENT_UNAVAILABLE')
 if(c.slots.length!==deck.cards.length||new Set(c.slots.map(s=>s?.cardId)).size!==c.slots.length||new Set(c.slots.map(s=>s?.slotId)).size!==c.slots.length||c.slots.some(s=>!s||Object.keys(s).length!==2||!id(s.slotId)||s.slotId===c.id||!deck.cards.some(card=>card.id===s.cardId)))fail('CHECKPOINT_INVALID')
 let state={schema:1,id:c.id,accountId:c.accountId,sessionId:c.sessionId,personaId:c.personaId,locale:c.locale,deck:clone(deck),spread:clone(spread),strategy:c.strategy,status:'offered',revision:0,slots:clone(c.slots),selection:[],revealed:[],focus:null,receipts:[]}
 for(const receipt of c.receipts){
  if(!receipt||Object.keys(receipt).length!==3||!id(receipt.actionId)||receipt.revision!==state.revision+1||typeof receipt.signature!=='string'||receipt.signature.length>2048)fail('CHECKPOINT_INVALID')
  let a;try{a=JSON.parse(receipt.signature)}catch{fail('CHECKPOINT_INVALID')}
  if(!Array.isArray(a)||!Object.hasOwn(fields,a[2])||a.length!==3+fields[a[2]].length||a[0]!==receipt.actionId||a[1]!==state.revision)fail('CHECKPOINT_INVALID')
  const action=Object.fromEntries(['actionId','expectedRevision','type',...fields[a[2]]].map((k,i)=>[k,a[i]]))
  if(canonical(action)!==receipt.signature)fail('CHECKPOINT_INVALID')
  // Replay authenticated, already committed receipts only. This is not a new
  // human consent or permission to start another practice or model call.
  const trusted={...actor,evidence:{sessionId:c.sessionId,spreadInstanceId:c.id,actionId:action.actionId,action:action.type,signature:receipt.signature,kind:'explicit_ui',verified:true}}
  const next=applyCardAction(state,trusted,action)
  if(next.duplicate)fail('CHECKPOINT_INVALID')
  state=next.state
 }
 return state
}
export function cardCommandAction(snapshot,candidate,actionId){
 if(!snapshot||!candidate||!id(actionId)||!Number.isSafeInteger(snapshot.revision))return null
 const base={actionId,expectedRevision:snapshot.revision}
 if(candidate.type==='selectSlots'){
  if(snapshot.status!=='selecting'||!Array.isArray(candidate.numbers)||!Array.isArray(snapshot.slots))return null
  const slotIds=candidate.numbers.map(n=>snapshot.slots.find(s=>s.number===n)?.slotId)
  if(slotIds.some(s=>!id(s))||new Set(slotIds).size!==slotIds.length||slotIds.some(s=>snapshot.selection.includes(s))||snapshot.selection.length+slotIds.length>snapshot.count)return null
  return {...base,type:'selectMany',slotIds}
 }
 if(candidate.type==='focus'&&snapshot.status==='revealed'&&Number.isInteger(candidate.index)&&candidate.index>=0&&candidate.index<snapshot.revealed.length)return {...base,type:'focus',index:candidate.index}
 const allowed=snapshot.status==='offered'?['accept','decline','cancel']:snapshot.status==='selecting'?['drawForMe','reveal','cancel']:snapshot.status==='revealed'?['clarifyCard','complete','cancel']:[]
 return allowed.includes(candidate.type)?{...base,type:candidate.type}:null
}
