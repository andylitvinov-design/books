import test from 'node:test'
import assert from 'node:assert/strict'
import {packs,formats,normalizeOrder,paidAvailable,approvedPair,productGate} from '../lib/coaching/coach-video-commerce.mjs'
const input={action:'order',operationId:'12345678-1234-4123-8123-123456789abc',coachId:'mira',format:'support',locale:'ru',topic:'rest',consent:true}
test('fixed price and duration; no arbitrary customer prompt or forged price',()=>{
 assert.equal(normalizeOrder(input,['mira']).credits,30)
 assert.equal(normalizeOrder({...input,format:'reaction'},['mira']).text,null)
 for(const change of [{price:1},{format:'practice'},{consent:false},{coachId:'other'},{topic:'custom'},{locale:'xx'},{operationId:'no'},{format:['support']},{topic:['rest']},{locale:['ru']}])assert.throws(()=>normalizeOrder({...input,...change},['mira']),/COACH_VIDEO_INVALID_ORDER/)
})
test('pack denominations, protected paid balance and launch gates',()=>{
 assert.deepEqual(Object.values(packs).map(p=>p.credits),[300,650,1400])
 assert.equal(formats.personal.mode,null);assert.equal(formats.practice.mode,null)
 assert.equal(paidAvailable(300,30),270);assert.equal(paidAvailable(0,30),0)
 assert.throws(()=>paidAvailable(300,-1))
 assert.equal(productGate({}),false)
 assert.equal(approvedPair({HH_COACH_VIDEO_APPROVED_PAIRS:'mira:i2v'},'mira','s2v'),false)
 assert.equal(approvedPair({HH_COACH_VIDEO_APPROVED_PAIRS:'mira:i2v'},'mira','i2v'),true)
})

import {readFileSync} from 'node:fs'
test('credit-card selection does not purchase until explicit enabled checkout',()=>{
 const view=readFileSync(new URL('../components/app/coach-video-orders.jsx',import.meta.url),'utf8')
 assert.ok(view.includes('aria-pressed={packChoice===id}'))
 assert.ok(view.includes('onClick={()=>setPackChoice(id)}'))
 assert.ok(view.includes('data?.enabled===true&&data?.checkoutReady===true'))
 assert.ok(view.includes('Object.hasOwn(packs,packChoice)'))
 assert.ok(view.includes('{checkoutReady&&<div className={payment.packChoices}'))
 assert.ok(view.includes("disabled={busy||!checkoutReady||!selectedPack}"))
 assert.ok(view.includes("if(checkoutReady&&selectedPack)void send('buy',{pack:packChoice,locale:lang})"))
 assert.equal(view.match(/send\('buy'/g)?.length,1)
 assert.ok(view.includes('money(selectedPack.cadMinor)'))
})
