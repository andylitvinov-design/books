import test from 'node:test'
import assert from 'node:assert/strict'
import {TAROT_CARDS,TAROT_DECKS,validateTarotDeck,normalizeTarotDeckRows,tarotDeckKey,bundledTarotDecks,tarotSelection,tarotCardMatches,tarotDiscussionDraft,tarotPositions,tarotCheckpointAnswer,readTarotCheckpointAnswer} from '../lib/coaching/coach-tarot-catalog.mjs'
test('78 canonical cards and two versioned graphic editions',()=>{
 assert.equal(TAROT_CARDS.length,78);assert.equal(new Set(TAROT_CARDS.map(c=>c.id)).size,78)
 assert.equal(TAROT_CARDS.filter(c=>c.arcana==='major').length,22)
 for(const suit of ['wands','cups','swords','pentacles'])assert.equal(TAROT_CARDS.filter(c=>c.suit===suit).length,14)
 assert.equal(TAROT_DECKS.length,2);assert.ok(TAROT_DECKS.every(validateTarotDeck))
 assert.notEqual(tarotDeckKey(TAROT_DECKS[0]),tarotDeckKey(TAROT_DECKS[1]))
 assert.equal(bundledTarotDecks().defaultKey,tarotDeckKey(TAROT_DECKS[0]))
})
test('database default, withdrawal and strict manifest',()=>{
 const rows=TAROT_DECKS.map((d,i)=>({deck_id:d.id,release_version:d.version,is_default:i===1,manifest:d}))
 assert.equal(normalizeTarotDeckRows(rows).defaultKey,tarotDeckKey(TAROT_DECKS[1]))
 assert.deepEqual(normalizeTarotDeckRows([]),{decks:[],defaultKey:null,source:'database'})
 assert.equal(normalizeTarotDeckRows([rows[0],rows[0]]),null)
 assert.equal(normalizeTarotDeckRows([{...rows[0],deck_id:'wrong'}]),null)
 assert.equal(normalizeTarotDeckRows(rows.map(r=>({...r,is_default:true}))),null)
 const d={...TAROT_DECKS[0],id:'custom',style:'image',artwork:Object.fromEntries(TAROT_CARDS.map(c=>[c.id,{asset:'/images/holistic-house/coach-cards/published/'+c.id.replace('.','-')+'.webp',sha256:'a'.repeat(64)}]))}
 assert.ok(validateTarotDeck(d));assert.equal(validateTarotDeck({...d,artwork:{}}),false)
 d.artwork[TAROT_CARDS[0].id].asset='https://example.com/card.png';assert.equal(validateTarotDeck(d),false)
})
test('direct choice, ordered localized positions and no duplicate or invented card',()=>{
 const ids=['tarot.moon','tarot.swords-two','tarot.star']
 let s=[];for(const id of ids)s=tarotSelection(s,id,3)
 assert.deepEqual(s,ids);assert.equal(tarotSelection(s,'tarot.sun',3),null)
 assert.deepEqual(tarotSelection(s,ids[1],3),[ids[0],ids[2]])
 assert.equal(tarotSelection(s,'fake',3),null)
 for(const locale of ['ru','en','es']){const text=tarotDiscussionDraft({deck:TAROT_DECKS[0],selected:ids,count:3,locale});assert.ok(text&&text.length<=1200);assert.ok(text.includes(tarotPositions(locale,3)[0]));assert.ok(text.indexOf(ids[0])<text.indexOf(ids[1]));assert.ok(text.indexOf(ids[1])<text.indexOf(ids[2]));assert.ok(text.includes('hh-symbolic-light@1'))}
 assert.equal(tarotDiscussionDraft({deck:TAROT_DECKS[0],selected:[ids[0],ids[0],ids[2]],count:3,locale:'ru'}),null)
 assert.ok(tarotCardMatches(TAROT_CARDS.find(c=>c.id==='tarot.moon'),'луна','ru'))
})

test('literal ordered checkpoint selection round trips without claiming card meanings as client evidence',()=>{
 const cards=['tarot.moon','tarot.swords-two','tarot.star']
 for(const locale of ['ru','en','es']){
  const answer=tarotCheckpointAnswer({deck:TAROT_DECKS[1],selected:cards,count:3,locale})
  assert.ok(answer&&answer.length<=900)
  assert.ok(answer.includes('hh-symbolic-night@1'))
  assert.ok(!answer.includes(TAROT_CARDS.find(c=>c.id===cards[0]).meaning[locale]))
  const projection=readTarotCheckpointAnswer(answer,locale)
  assert.deepEqual(projection.cards.map(c=>c.id),cards)
  assert.equal(projection.deckVersion,1)
  assert.equal(readTarotCheckpointAnswer(answer.replace('tarot.moon','tarot.sun'),locale),null)
  assert.equal(readTarotCheckpointAnswer(answer+'; '+answer.split('; ')[1],locale),null)
  assert.equal(tarotCheckpointAnswer({deck:TAROT_DECKS[1],selected:[cards[0],cards[0],cards[2]],count:3,locale}),null)
 }
})
