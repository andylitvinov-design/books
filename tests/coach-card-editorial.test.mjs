import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validateCardDeck} from '../lib/coaching/coach-card-catalog.mjs'
const draft=JSON.parse(readFileSync(new URL('../content/coaching/cards-oracle-editorial-v1.draft.json',import.meta.url),'utf8'))
const local=v=>v&&['ru','en','es'].every(k=>typeof v[k]==='string'&&v[k].trim())
test('150 editorial candidates, complete Tarot ranks and locales, never runtime-admitted',()=>{
 assert.equal(draft.status,'editorial_draft_not_runtime')
 assert.equal(draft.artwork.status,'not_created')
 assert.deepEqual(draft.decks.map(d=>d.cards.length),[78,36,36])
 const cards=draft.decks.flatMap(d=>d.cards);assert.equal(new Set(cards.map(c=>c.id)).size,150)
 const tarot=draft.decks[0];assert.equal(tarot.cards.filter(c=>c.arcana==='major').length,22)
 for(const suit of ['wands','cups','swords','pentacles'])assert.equal(new Set(tarot.cards.filter(c=>c.suit===suit).map(c=>c.rank)).size,14)
 for(const d of draft.decks){assert.equal(validateCardDeck(d),false);for(const c of d.cards){assert.ok(local(c.title));assert.equal(c.asset,undefined);if(d.kind==='metaphoric'){assert.ok(local(c.visualBrief));assert.equal(c.meaning,null)}else if(d.kind==='oracle')assert.ok(local(c.reflectionQuestion));else assert.ok(local(c.meaning))}}
})
