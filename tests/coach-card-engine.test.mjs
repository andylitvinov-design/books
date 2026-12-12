import test from 'node:test'
import assert from 'node:assert/strict'
import {CARD_FIXTURE_DECKS,CARD_SPREADS,validateCardDeck,validateCardSpread,cardSpread} from '../lib/coaching/coach-card-catalog.mjs'
import {createCardPractice,applyCardAction,publicCardState,cardInterpretationContext,cardActionSignature,cardCheckpoint,restoreCardPractice,cardCommandAction} from '../lib/coaching/coach-card-state.mjs'
import {parseCardCommand} from '../lib/coaching/coach-card-commands.mjs'
import {cardHomography,mapCardPoint,cardCoverQuad,cardTrackAt,cardCssMatrix} from '../lib/coaching/coach-card-overlay.mjs'
const actor={accountId:'account-a',sessionId:'session-a',personaId:'alex',locale:'ru',allowed:true,active:true}
const deck=CARD_FIXTURE_DECKS[2],spread=cardSpread('situation-obstacle-advice')
function make(strategy='closed',overrides={}){let i=0;return createCardPractice({actor,deck,spread,strategy,fixture:true,draw:n=>n-1,uuid:()=>String(++i),...overrides})}
function act(s,type,extra={},actionId='a'+s.revision){const a={type,actionId,expectedRevision:s.revision,...extra};return applyCardAction(s,{...actor,evidence:{sessionId:s.sessionId,spreadInstanceId:s.id,actionId,action:type,signature:cardActionSignature(a),kind:'explicit_ui',verified:true}},a).state}
test('every fixture deck and spread validates, no fixture is admitted as approved',()=>{assert.equal(CARD_FIXTURE_DECKS.length,3);assert.ok(CARD_FIXTURE_DECKS.every(validateCardDeck));assert.ok(CARD_SPREADS.every(validateCardSpread));assert.throws(()=>make('closed',{fixture:false}),/CONTENT_UNAVAILABLE/)})
test('closed selection reveals only ordered, unique cards after explicit reveal',()=>{let s=make();assert.equal(publicCardState(s,actor).slots.length,0);s=act(s,'accept');const p=publicCardState(s,actor);assert.equal(p.slots.length,6);assert.ok(!JSON.stringify(p).includes('tarot.moon'));assert.ok(!JSON.stringify(p).includes('account-a'));for(const i of [0,3,5])s=act(s,'select',{slotId:p.slots[i].slotId});assert.equal(cardInterpretationContext(s,actor),null);s=act(s,'reveal');const r=publicCardState(s,actor);assert.deepEqual(r.revealed.map(x=>x.card.id),['tarot.moon','tarot.hermit','tarot.fool']);assert.equal(r.slots.length,0);assert.equal(cardInterpretationContext(s,actor).cards.length,3);s=act(s,'clarifyCard');assert.equal(new Set(s.revealed.map(x=>x.cardId)).size,4);assert.throws(()=>act(s,'clarifyCard'),/CLARIFIER_INVALID/);s=act(s,'complete');assert.throws(()=>act(s,'focus',{index:0}),/TERMINAL/)})
test('open choice, deselect, draw remainder and early reveal reject',()=>{let s=act(make('open'),'accept');const p=publicCardState(s,actor);assert.equal(p.slots[0].card.id,'tarot.moon');assert.throws(()=>act(s,'reveal'),/REVEAL_INVALID/);s=act(s,'select',{slotId:p.slots[2].slotId});assert.throws(()=>act(s,'select',{slotId:p.slots[2].slotId}),/SELECTION_INVALID/);s=act(s,'deselect',{slotId:p.slots[2].slotId});s=act(s,'drawForMe');assert.equal(s.selection.length,3);assert.equal(publicCardState(act(s,'reveal'),actor).revealed.length,3)})
test('actor binding, consent evidence, stale revision and replay',()=>{const s=make(),a={type:'accept',actionId:'one',expectedRevision:0},trusted={...actor,evidence:{sessionId:s.sessionId,spreadInstanceId:s.id,actionId:'one',action:'accept',signature:cardActionSignature(a),kind:'final_human',verified:true}};assert.throws(()=>applyCardAction(s,actor,a),/EVIDENCE_REQUIRED/);assert.throws(()=>publicCardState(s,{...actor,accountId:'other'}),/ACCESS_DENIED/);assert.throws(()=>applyCardAction(s,{...trusted,sessionId:'other'},a),/ACCESS_DENIED/);const n=applyCardAction(s,trusted,a);const retry=applyCardAction(n.state,trusted,a);assert.equal(retry.duplicate,true);assert.equal(retry.state,n.state);assert.throws(()=>applyCardAction(n.state,trusted,{...a,type:'cancel'}),/ACTION_ID_CONFLICT/);assert.throws(()=>applyCardAction(n.state,trusted,{...a,actionId:'stale'}),/REVISION_CONFLICT/);assert.equal(publicCardState(act(n.state,'cancel'),actor).revealed.length,0)})
test('each mode supports 1,3,5 positions and never duplicates the draw',()=>{for(const d of CARD_FIXTURE_DECKS)for(const p of CARD_SPREADS.filter(s=>s.kinds.includes(d.kind))){let s=make('closed',{deck:d,spread:p});s=act(s,'accept');s=act(s,'drawForMe');s=act(s,'reveal');assert.equal(s.revealed.length,p.positions.length);assert.equal(new Set(s.revealed.map(r=>r.cardId)).size,p.positions.length)}})
test('final verified human candidates only; no yes or quoted command',()=>{const o={locale:'ru',final:true,speaker:'user',verifiedHuman:true,status:'selecting',slotCount:6};assert.deepEqual(parseCardCommand('Первую, четвёртую и шестую',o),{type:'selectSlots',numbers:[1,4,6]});assert.equal(parseCardCommand('первую, первую',o),null);assert.equal(parseCardCommand('да',o),null);assert.equal(parseCardCommand('«открой»',o),null);assert.equal(parseCardCommand('открой',{...o,final:false}),null);assert.equal(parseCardCommand('открой',{...o,speaker:'coach'}),null);assert.equal(parseCardCommand('открой',{...o,verifiedHuman:false}),null);assert.deepEqual(parseCardCommand('first and third',{...o,locale:'en'}),{type:'selectSlots',numbers:[1,3]});assert.deepEqual(parseCardCommand('primera y tercera',{...o,locale:'es'}),{type:'selectSlots',numbers:[1,3]});assert.deepEqual(parseCardCommand('покажи вторую',{...o,status:'revealed',cardCount:3}),{type:'focus',index:1})})
test('projective overlay maps all four corners, handles cover crop and fails closed',()=>{const q=[[10,20],[130,30],[120,170],[20,180]],h=cardHomography(120,180,q);assert.ok(h);for(const [i,p] of [[0,0],[120,0],[120,180],[0,180]].entries()){assert.ok(mapCardPoint(h,...p).every((x,j)=>Math.abs(x-q[i][j])<1e-7))}assert.match(cardCssMatrix(h),/^matrix3d\(/);assert.equal(cardHomography(120,180,[[0,0],[1,1],[0,1],[1,0]]),null);const a=[[.2,.2],[.8,.2],[.8,.8],[.2,.8]],b=[[.3,.2],[.9,.2],[.9,.8],[.3,.8]];assert.ok(cardTrackAt([{t:0,visible:true,quad:a},{t:1,visible:true,quad:b}],.5));assert.equal(cardTrackAt([{t:0,visible:false},{t:1,visible:true,quad:b}],.5),null);assert.deepEqual(cardCoverQuad(a,{sourceWidth:100,sourceHeight:200,viewportWidth:100,viewportHeight:100}),[[20,-10],[80,-10],[80,110],[20,110]])})

import {reviewedCardArtifact} from '../lib/coaching/coach-card-protocol.mjs'
import {createCardRuntime,cardVoiceAction} from '../lib/coaching/coach-card-runtime.mjs'
test('verified multi-select is one atomic revision, evidence binds exact ordered payload',()=>{
 let s=act(make(),'accept'),p=publicCardState(s,actor)
 const command=cardCommandAction(p,{type:'selectSlots',numbers:[1,4,6]},'multi')
 assert.deepEqual(command.slotIds,[p.slots[0].slotId,p.slots[3].slotId,p.slots[5].slotId])
 const bound={...actor,evidence:{sessionId:s.sessionId,spreadInstanceId:s.id,actionId:'multi',action:'selectMany',signature:cardActionSignature(command),kind:'final_human',verified:true}}
 assert.throws(()=>applyCardAction(s,bound,{...command,slotIds:[...command.slotIds].reverse()}),/EVIDENCE_REQUIRED/)
 const result=applyCardAction(s,bound,command)
 assert.equal(result.state.revision,s.revision+1);assert.equal(result.state.selection.length,3)
 assert.equal(applyCardAction(result.state,bound,command).duplicate,true)
 assert.equal(cardCommandAction(p,{type:'selectSlots',numbers:[1,1]},'dupe'),null)
 assert.equal(cardVoiceAction('Первую, четвёртую и шестую',{locale:'ru',final:true,speaker:'user',verifiedHuman:true},p,'voice').type,'selectMany')
})
test('checkpoint restores exact hidden mapping and committed selection, no new shuffle or stale replay',()=>{
 let s=act(make(),'accept');s=act(s,'drawForMe');s=act(s,'reveal')
 const checkpoint=cardCheckpoint(s,actor)
 assert.deepEqual(restoreCardPractice(checkpoint,{actor,deck,spread,fixture:true}),s)
 assert.throws(()=>restoreCardPractice(checkpoint,{actor:{...actor,accountId:'different'},deck,spread,fixture:true}),/ACCESS_DENIED/)
 assert.throws(()=>restoreCardPractice({...checkpoint,slots:[checkpoint.slots[0],...checkpoint.slots.slice(0,-1)]},{actor,deck,spread,fixture:true}),/CHECKPOINT_INVALID/)
 assert.throws(()=>restoreCardPractice({...checkpoint,deckVersion:999},{actor,deck,spread,fixture:true}),/CONTENT_UNAVAILABLE/)
 const receipts=checkpoint.receipts.map(r=>({...r}));receipts[1].revision=99
 assert.throws(()=>restoreCardPractice({...checkpoint,receipts},{actor,deck,spread,fixture:true}),/CHECKPOINT_INVALID/)
})
test('artifact requires completed exact reviewed revision and permission; no hidden data or coach claims',()=>{
 let s=act(make(),'accept');s=act(s,'drawForMe');s=act(s,'reveal');s=act(s,'complete')
 const review={confirmed:true,practiceId:s.id,revision:s.revision,reflection:'Моя опора',nextStep:'Подумаю'}
 assert.equal(reviewedCardArtifact(s,actor,{review}),null)
 assert.equal(reviewedCardArtifact(s,actor,{allowSave:true,review:{...review,revision:0}}),null)
 const a=reviewedCardArtifact(s,actor,{allowSave:true,review})
 assert.equal(a.cards.length,3);assert.equal(a.provenance,'client_reviewed_symbolic_reflection');assert.ok(!JSON.stringify(a).includes('slotId'));assert.ok(!JSON.stringify(a).includes('account-a'))
})
test('runtime rejects fixture releases, missing consent, wrong evidence and unacknowledged persistence',async()=>{
 let permission={allowed:true,active:true,practiceAllowed:true,storageConsent:true,providerContextAllowed:true},cp=null,write=true,verified=true
 const store={read:async()=>cp,insert:async value=>{if(write)cp=value;return true},compareAndSwap:async(rev,value)=>{if(cp.revision!==rev)return false;if(write)cp=value;return true},isDeleted:async()=>false}
 const api=createCardRuntime({transaction:async(_scope,fn)=>fn(store),authorize:async()=>permission,resolveDeck:async()=>deck,resolveSpread:async()=>spread,verifyEvidence:async()=>verified})
 const request={deckId:deck.id,deckVersion:deck.version,spreadId:spread.id,spreadVersion:spread.version,strategy:'closed',requestId:'test-spread'}
 await assert.rejects(()=>api.offer(actor,request),/CONTENT_UNAVAILABLE/)
 const reviewed={...deck,status:'approved',contentHash:'a'.repeat(64),licenseRef:'test-only',cards:deck.cards.map(c=>({...c,asset:'/images/holistic-house/coach-cards/approved/'+c.id.replace('.','-')+'.svg',imageSha256:'b'.repeat(64),licenseRef:'test-only'}))}
 const ready=createCardRuntime({transaction:async(_scope,fn)=>fn(store),authorize:async()=>permission,resolveDeck:async()=>reviewed,resolveSpread:async()=>spread,verifyEvidence:async()=>verified})
 permission={...permission,storageConsent:false};await assert.rejects(()=>ready.offer(actor,request),/NOT_ADMITTED/)
 permission={...permission,storageConsent:true};write=false;await assert.rejects(()=>ready.offer(actor,request),/READBACK/)
 write=true;const offered=await ready.offer(actor,request);assert.equal(offered.saved,true);assert.equal((await ready.offer(actor,request)).replayed,true)
 verified=false;const accept={type:'accept',actionId:'accept',expectedRevision:0};await assert.rejects(()=>ready.action(actor,{action:accept,source:{}}),/EVIDENCE/)
 verified=true;const selecting=await ready.action(actor,{action:accept,source:{}});assert.equal(selecting.snapshot.status,'selecting')
 const draw=await ready.action(actor,{action:{type:'drawForMe',actionId:'draw',expectedRevision:1},source:{}})
 assert.equal(draw.snapshot.selection.length,3)
 const reveal={type:'reveal',actionId:'reveal',expectedRevision:2};const result=await ready.action(actor,{action:reveal,source:{}})
 assert.equal(result.context.cards.length,3);assert.equal((await ready.action(actor,{action:reveal,source:{}})).context,undefined)
 assert.deepEqual((await ready.restore(actor)).snapshot,result.snapshot)
})
